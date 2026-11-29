import {prepararAlumno} from './fixtures/preparar-alumno.js';
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Usamos otra base para no tocar lo que se prueba manualmente en la aplicación.
const carpeta = mkdtempSync(join(tmpdir(),'upao-s2-'));
process.env.DB_PATH=join(carpeta,'pruebas.sqlite');
let servidor, direccion, db;
const sesiones={};
let nuevoLibro, nuevaSolicitud, prestamoCreado, estudianteNuevo;

before(async()=>{
  const mod=await import('../server/app.js');
  db=(await import('../server/db.js')).db;
  servidor=mod.crearApp().listen(0,'127.0.0.1');
  await new Promise(ok=>servidor.once('listening',ok));
  direccion=`http://127.0.0.1:${servidor.address().port}`;
});
after(async()=>{if(servidor)await new Promise(ok=>servidor.close(ok));db?.close();rmSync(carpeta,{recursive:true,force:true});});

async function llamar(ruta,{metodo='GET',datos,rol}={}){
  const ses=sesiones[rol];
  const res=await fetch(direccion+'/api'+ruta,{method:metodo,headers:{
    'Content-Type':'application/json',...(ses?{'Cookie':ses.cookie,'X-CSRF-Token':ses.csrf}:{})},
    ...(datos!==undefined?{body:JSON.stringify(datos)}:{})
  });
  const salida=await res.json();
  return {status:res.status,datos:salida, cookie:res.headers.get('set-cookie')};
}
async function entrar(rol,correo){
  const r=await llamar('/login',{metodo:'POST',datos:{usuario:correo,clave:'12345678'}});
  assert.equal(r.status,200);
  sesiones[rol]={cookie:r.cookie.split(';')[0],csrf:r.datos.csrf};
  return r;
}

test('HU-01: entrar, contraseñas protegidas y prohibición de otra función', async()=>{
  await entrar('alumno','000900003');
  await entrar('otro','000900004');
  await entrar('biblio','000900002');
  await entrar('admin','000900001');
  assert.equal((await llamar('/me',{rol:'alumno'})).datos.usuario.rol,'estudiante');
  assert.equal((await llamar('/me')).status,401);
  assert.equal((await llamar('/login',{metodo:'POST',datos:{usuario:'000900003',clave:'mala1111'}})).status,401);
  assert.equal((await llamar('/libros',{metodo:'POST',rol:'alumno',datos:{}})).status,403);
  assert.equal((await llamar('/estudiantes',{rol:'alumno'})).status,403);
});

test('HU-02: padrón, consulta y bloqueo de edición individual',async()=>{
  const base={codigo:'000900102',nombres:'María',apellidos:'Fernández Soto',correo:'mfernandezs102@upao.edu.pe',carrera_id:2,ciclo:12,clave:'Abc12345'};
  estudianteNuevo=prepararAlumno(db,base);
  for(const rol of ['admin','biblio']){assert.equal((await llamar('/estudiantes',{metodo:'POST',rol,datos:base})).status,403);assert.equal((await llamar(`/estudiantes/${estudianteNuevo}`,{metodo:'PUT',rol,datos:{ciclo:13}})).status,403);}
  const lista=await llamar('/estudiantes',{rol:'biblio'});assert.equal(lista.datos.find(s=>s.codigo==='000900102').ciclo,12);
});

test('HU-03/04: libro, copias únicas, búsqueda y disponibilidad',async()=>{
  const base={codigo:'LIB-900',titulo:'Algoritmos de prueba',autor:'Ana Torres',categoria:'Ingeniería',anio:2024,descripcion:'Texto para una prueba',cantidad:3};
  assert.equal((await llamar('/libros',{metodo:'POST',rol:'biblio',datos:{...base,cantidad:1.5}})).status,400);
  const r=await llamar('/libros',{metodo:'POST',rol:'biblio',datos:base});assert.equal(r.status,200);nuevoLibro=r.datos.id;
  assert.equal((await llamar('/libros',{metodo:'POST',rol:'biblio',datos:base})).status,409);
  const libros=(await llamar('/libros?buscar=ALGORITMOS&categoria=Ingenier%C3%ADa',{rol:'alumno'})).datos;
  assert.equal(libros.length,1);assert.equal(libros[0].total,3);assert.equal(libros[0].disponibles,3);
  assert.equal(new Set(libros[0].ejemplares.map(e=>e.codigo)).size,3);
});

test('HU-05/06: solicitud pendiente no reserva, aprobar sí, cancelar libera',async()=>{
  let r=await llamar('/solicitudes',{metodo:'POST',rol:'alumno',datos:{libro_id:nuevoLibro}});
  assert.equal(r.status,200);nuevaSolicitud=r.datos.id;
  assert.equal((await llamar('/solicitudes',{metodo:'POST',rol:'alumno',datos:{libro_id:nuevoLibro}})).status,409);
  const libro=()=>llamar('/libros?buscar=LIB-900',{rol:'alumno'});
  assert.equal((await libro()).datos[0].disponibles,3);
  assert.equal((await llamar('/solicitudes',{rol:'otro'})).datos.some(s=>s.id===nuevaSolicitud),false);
  r=await llamar(`/solicitudes/${nuevaSolicitud}/resolver`,{metodo:'PATCH',rol:'biblio',datos:{accion:'aprobar'}});
  assert.equal(r.status,200);
  assert.equal((await libro()).datos[0].disponibles,2);
  assert.equal((await llamar(`/solicitudes/${nuevaSolicitud}/resolver`,{metodo:'PATCH',rol:'biblio',datos:{accion:'aprobar'}})).status,409);
  assert.equal((await llamar(`/solicitudes/${nuevaSolicitud}/cancelar`,{metodo:'PATCH',rol:'alumno',datos:{}})).status,200);
  assert.equal((await llamar(`/solicitudes/${nuevaSolicitud}/cancelar`,{metodo:'PATCH',rol:'alumno',datos:{}})).status,409);
  assert.equal((await libro()).datos[0].disponibles,3);
});

test('HU-07/08: nuevo pedido, entrega única, devolución única y mantenimiento',async()=>{
  const r=await llamar('/solicitudes',{metodo:'POST',rol:'alumno',datos:{libro_id:nuevoLibro}});
  nuevaSolicitud=r.datos.id;
  assert.equal((await llamar(`/solicitudes/${nuevaSolicitud}/resolver`,{metodo:'PATCH',rol:'biblio',datos:{accion:'aprobar'}})).status,200);
  assert.equal((await llamar(`/solicitudes/${nuevaSolicitud}/entregar`,{metodo:'POST',rol:'alumno',datos:{}})).status,403);
  assert.equal((await llamar(`/solicitudes/${nuevaSolicitud}/entregar`,{metodo:'POST',rol:'biblio',datos:{vence:'2000-01-01'}})).status,400);
  const entrega=await llamar(`/solicitudes/${nuevaSolicitud}/entregar`,{metodo:'POST',rol:'biblio',datos:{}});
  assert.equal(entrega.status,200);prestamoCreado=entrega.datos.id;
  assert.equal((await llamar(`/solicitudes/${nuevaSolicitud}/entregar`,{metodo:'POST',rol:'biblio',datos:{}})).status,409);
  const libre=()=>llamar('/libros?buscar=LIB-900',{rol:'alumno'});
  assert.equal((await libre()).datos[0].disponibles,2);
  assert.equal((await llamar(`/prestamos/${prestamoCreado}/devolver`,{metodo:'POST',rol:'biblio',datos:{condicion:'mantenimiento'}})).status,200);
  assert.equal((await llamar(`/prestamos/${prestamoCreado}/devolver`,{metodo:'POST',rol:'biblio',datos:{condicion:'bueno'}})).status,409);
  assert.equal((await libre()).datos[0].disponibles,2);
  assert.equal((await llamar('/prestamos/directo',{metodo:'POST',rol:'biblio',datos:{estudiante_id:3,libro_id:nuevoLibro}})).status,200);
  const activos=(await llamar('/prestamos',{rol:'biblio'})).datos.filter(p=>!p.devolucion);
  const pres=activos.find(p=>p.libro_codigo==='LIB-900');
  assert.ok(pres);
  assert.equal((await llamar(`/prestamos/${pres.id}/devolver`,{metodo:'POST',rol:'biblio',datos:{condicion:'bueno'}})).status,200);
  assert.equal((await libre()).datos[0].disponibles,2);
});

test('Protecciones: no baja con préstamo abierto, baja de copia reservada ni doble entrega',async()=>{
  const directo=await llamar('/prestamos/directo',{metodo:'POST',rol:'biblio',datos:{estudiante_id:estudianteNuevo,libro_id:nuevoLibro}});
  assert.equal(directo.status,200);
  assert.equal((await llamar(`/estudiantes/${estudianteNuevo}/estado`,{metodo:'PATCH',rol:'admin',datos:{activo:false}})).status,409);
  const info=(await llamar('/libros?buscar=LIB-900',{rol:'biblio'})).datos[0];
  const c=info.ejemplares.find(e=>e.estado==='prestado');assert.ok(c);
  assert.equal((await llamar(`/ejemplares/${c.id}/estado`,{metodo:'PATCH',rol:'biblio',datos:{estado:'baja'}})).status,409);
  await llamar(`/prestamos/${directo.datos.id}/devolver`,{metodo:'POST',rol:'biblio',datos:{condicion:'bueno'}});
  assert.equal((await llamar(`/estudiantes/${estudianteNuevo}/estado`,{metodo:'PATCH',rol:'admin',datos:{activo:false}})).status,200);
  assert.equal((await llamar('/login',{metodo:'POST',datos:{usuario:'000900102',clave:'Abc12345'}})).status,401);
});

test('Sprint 2: dos aprobaciones no pueden reservar el mismo ejemplar',async()=>{
  const r=await llamar('/libros',{metodo:'POST',rol:'biblio',datos:{codigo:'LIB-901',titulo:'Libro con una copia',autor:'Pedro Núñez',categoria:'Otros',cantidad:1}});
  assert.equal(r.status,200);
  const libroId=r.datos.id;
  const a=await llamar('/solicitudes',{metodo:'POST',rol:'alumno',datos:{libro_id:libroId}});
  const b=await llamar('/solicitudes',{metodo:'POST',rol:'otro',datos:{libro_id:libroId}});
  assert.equal(a.status,200);assert.equal(b.status,200);
  const result=await Promise.all([a.datos.id,b.datos.id].map(id=>llamar(`/solicitudes/${id}/resolver`,{metodo:'PATCH',rol:'biblio',datos:{accion:'aprobar'}})));
  assert.deepEqual(result.map(x=>x.status).sort(),[200,409]);
  const l=(await llamar('/libros?buscar=LIB-901',{rol:'alumno'})).datos[0];
  assert.equal(l.disponibles,0);
  assert.equal(l.ejemplares.filter(e=>e.estado==='reservado').length,1);
});

test('Límite de 3: pedidos, reservas y préstamos; cancelar y devolver liberan lugar',async()=>{
  // Este alumno es nuevo para que los préstamos de las otras pruebas no le afecten.
  const alumno = {codigo:'000900555',nombres:'Luis',apellidos:'Vega Luna',correo:'lvegal555@upao.edu.pe',
    carrera_id:1,ciclo:2,clave:'12345678',confirmar:'12345678'};
  prepararAlumno(db,alumno);
  await entrar('limitado',alumno.codigo);

  const ids=[];
  for(let n=0;n<5;n++){
    const r=await llamar('/libros',{metodo:'POST',rol:'biblio',datos:{
      codigo:'LIB-95'+n,titulo:'Libro de cupo '+n,autor:'Prueba Local',categoria:'Otros',cantidad:3
    }});
    assert.equal(r.status,200);
    ids.push(r.datos.id);
  }
  const pedidos=[];
  for(const libro_id of ids.slice(0,3)){
    const r=await llamar('/solicitudes',{metodo:'POST',rol:'limitado',datos:{libro_id}});
    assert.equal(r.status,200);
    pedidos.push(r.datos.id);
  }
  let cupo=(await llamar('/cupo',{rol:'limitado'})).datos;
  assert.equal(cupo.ocupados,3);assert.equal(cupo.pendientes,3);assert.equal(cupo.disponibles,0);
  let r=await llamar('/solicitudes',{metodo:'POST',rol:'limitado',datos:{libro_id:ids[3]}});
  assert.equal(r.status,409);assert.match(r.datos.error,/3 libros/);
  // El cupo es individual; otro estudiante puede pedir el mismo título.
  assert.equal((await llamar('/solicitudes',{metodo:'POST',rol:'otro',datos:{libro_id:ids[3]}})).status,200);

  assert.equal((await llamar(`/solicitudes/${pedidos[0]}/cancelar`,{metodo:'PATCH',rol:'limitado',datos:{}})).status,200);
  r=await llamar('/solicitudes',{metodo:'POST',rol:'limitado',datos:{libro_id:ids[3]}});
  assert.equal(r.status,200);
  pedidos.shift();pedidos.push(r.datos.id);
  for(const id of pedidos){
    assert.equal((await llamar(`/solicitudes/${id}/resolver`,{metodo:'PATCH',rol:'biblio',datos:{accion:'aprobar'}})).status,200);
  }
  cupo=(await llamar('/cupo',{rol:'limitado'})).datos;
  assert.equal(cupo.aprobadas,3);assert.equal(cupo.disponibles,0);
  const prestamos=[];
  for(const id of pedidos){
    const r=await llamar(`/solicitudes/${id}/entregar`,{metodo:'POST',rol:'biblio',datos:{}});
    assert.equal(r.status,200);prestamos.push(r.datos.id);
  }
  cupo=(await llamar('/cupo',{rol:'limitado'})).datos;
  assert.equal(cupo.activos,3);assert.equal(cupo.ocupados,3);
  r=await llamar('/solicitudes',{metodo:'POST',rol:'limitado',datos:{libro_id:ids[4]}});
  assert.equal(r.status,409);assert.match(r.datos.error,/3 préstamos/);
  assert.equal((await llamar('/prestamos/directo',{metodo:'POST',rol:'biblio',datos:{estudiante_id:(await llamar('/me',{rol:'limitado'})).datos.usuario.id,libro_id:ids[4]}})).status,409);

  // Simula un pedido antiguo que ya estaba registrado antes de aplicar el límite.
  const alumnoId=(await llamar('/me',{rol:'limitado'})).datos.usuario.id;
  const a=db.prepare(`INSERT INTO solicitudes(estudiante_id,libro_id,fecha) VALUES(?,?,?)`).run(alumnoId,ids[4],new Date().toISOString());
  r=await llamar(`/solicitudes/${Number(a.lastInsertRowid)}/resolver`,{metodo:'PATCH',rol:'biblio',datos:{accion:'aprobar'}});
  assert.equal(r.status,409);
  // Al devolver un ejemplar sí puede hacer una solicitud nueva.
  assert.equal((await llamar(`/prestamos/${prestamos[0]}/devolver`,{metodo:'POST',rol:'biblio',datos:{condicion:'bueno'}})).status,200);
  assert.equal((await llamar(`/solicitudes/${Number(a.lastInsertRowid)}/cancelar`,{metodo:'PATCH',rol:'limitado',datos:{}})).status,200);
  r=await llamar('/solicitudes',{metodo:'POST',rol:'limitado',datos:{libro_id:ids[4]}});
  assert.equal(r.status,200);
  assert.equal((await llamar('/cupo',{rol:'limitado'})).datos.ocupados,3);
});

test('SQLite conserva los registros en disco al abrir otra conexión',async()=>{
  const {DatabaseSync}=await import('node:sqlite');
  const otra=new DatabaseSync(process.env.DB_PATH);
  const l=otra.prepare("SELECT COUNT(*) AS n FROM libros WHERE codigo='LIB-900'").get();
  const prestamos=otra.prepare('SELECT COUNT(*) AS n FROM prestamos').get();
  assert.equal(l.n,1);assert.ok(prestamos.n>=2);
  otra.close();
});

test('HU-01: cerrar sesión realmente invalida el acceso anterior',async()=>{
  assert.equal((await llamar('/logout',{metodo:'POST',rol:'alumno',datos:{}})).status,200);
  assert.equal((await llamar('/me',{rol:'alumno'})).status,401);
});


test('Permisos: el administrador puede gestionar estudiantes, pero no modificar libros',async()=>{
  await entrar('alumno','000900003');
  assert.equal((await llamar('/estudiantes',{rol:'admin'})).status,200);
  assert.equal((await llamar('/libros',{metodo:'POST',rol:'admin',datos:{
    codigo:'LIB-NOA',titulo:'No autorizado',autor:'Prueba',categoria:'Otros',cantidad:1
  }})).status,403);
  assert.equal((await llamar('/prestamos',{rol:'alumno'})).status,403);
});

test('HU-06: rechazo requiere motivo, deja el libro libre y no se duplica',async()=>{
  const r=await llamar('/libros',{metodo:'POST',rol:'biblio',datos:{
    codigo:'LIB-902',titulo:'Control de rechazo',autor:'Prueba Local',categoria:'Otros',cantidad:1
  }});
  assert.equal(r.status,200);
  const pedido=await llamar('/solicitudes',{metodo:'POST',rol:'otro',datos:{libro_id:r.datos.id}});
  assert.equal(pedido.status,200);
  const ruta=`/solicitudes/${pedido.datos.id}/resolver`;
  assert.equal((await llamar(ruta,{metodo:'PATCH',rol:'biblio',datos:{accion:'rechazar',motivo:''}})).status,400);
  assert.equal((await llamar(ruta,{metodo:'PATCH',rol:'biblio',datos:{accion:'rechazar',motivo:'Libro en revisión'}})).status,200);
  assert.equal((await llamar(ruta,{metodo:'PATCH',rol:'biblio',datos:{accion:'rechazar',motivo:'Otro motivo'}})).status,409);
  const lista=(await llamar('/solicitudes',{rol:'otro'})).datos;
  const guardada=lista.find(x=>x.id===pedido.datos.id);
  assert.equal(guardada.estado,'rechazada');assert.equal(guardada.motivo,'Libro en revisión');
  const libros=(await llamar('/libros?buscar=LIB-902',{rol:'otro'})).datos;
  assert.equal(libros[0].disponibles,1);
});

test('HU-03: copia en mantenimiento o de baja no está disponible',async()=>{
  const r=await llamar('/libros',{metodo:'POST',rol:'biblio',datos:{
    codigo:'LIB-903',titulo:'Control de copias',autor:'Prueba Local',categoria:'Otros',cantidad:1
  }});
  assert.equal(r.status,200);
  const libro=()=>llamar('/libros?buscar=LIB-903',{rol:'alumno'});
  const ejemplar=(await libro()).datos[0].ejemplares[0];
  assert.equal((await llamar(`/ejemplares/${ejemplar.id}/estado`,{metodo:'PATCH',rol:'biblio',datos:{estado:'mantenimiento'}})).status,200);
  assert.equal((await libro()).datos[0].disponibles,0);
  assert.equal((await llamar(`/ejemplares/${ejemplar.id}/estado`,{metodo:'PATCH',rol:'biblio',datos:{estado:'baja'}})).status,200);
  assert.equal((await libro()).datos[0].total,1);
  assert.equal((await libro()).datos[0].disponibles,0);
});
