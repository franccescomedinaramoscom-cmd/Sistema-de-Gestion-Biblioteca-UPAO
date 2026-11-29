import {prepararAlumno} from './fixtures/preparar-alumno.js';
import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const dir=mkdtempSync(join(tmpdir(),'upao-s34-'));
process.env.DB_PATH=join(dir,'biblio.sqlite');
let srv,db,base;
const ses={};
const h=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Lima',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
function sumar(fecha,dias){const d=new Date(fecha+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+dias);return d.toISOString().slice(0,10)}
before(async()=>{
  const {crearApp}=await import('../server/app.js');db=(await import('../server/db.js')).db;
  srv=crearApp().listen(0,'127.0.0.1');await new Promise(ok=>srv.once('listening',ok));
  base='http://127.0.0.1:'+srv.address().port;
  for(const [rol,usuario] of [['alumno','000900003'],['otro','000900004'],['biblio','000900002'],['admin','000900001']]) await entrar(rol,usuario);
});
after(async()=>{if(srv)await new Promise(ok=>srv.close(ok));db?.close();rmSync(dir,{recursive:true,force:true})});
async function pedir(r,{rol,metodo='GET',datos,formato='json'}={}){
 const t=ses[rol];const res=await fetch(base+'/api'+r,{method:metodo,headers:{...(t?{Cookie:t.cookie,'X-CSRF-Token':t.csrf}:{}),...(datos?{'Content-Type':'application/json'}:{})},...(datos?{body:JSON.stringify(datos)}:{})});
 const salida=formato==='texto'?await res.text():formato==='binario'?Buffer.from(await res.arrayBuffer()):await res.json();return {status:res.status,datos:salida,cookie:res.headers.get('set-cookie')};
}
async function entrar(rol,usuario,clave='12345678'){
 const r=await pedir('/login',{metodo:'POST',datos:{usuario,clave}});assert.equal(r.status,200,`login ${rol}: ${JSON.stringify(r.datos)}`);
 ses[rol]={cookie:r.cookie.split(';')[0],csrf:r.datos.csrf};return r;
}
const post=(ruta,rol,datos)=>pedir(ruta,{rol,metodo:'POST',datos});
const patch=(ruta,rol,datos)=>pedir(ruta,{rol,metodo:'PATCH',datos});
const put=(ruta,rol,datos)=>pedir(ruta,{rol,metodo:'PUT',datos});
const idCuenta=codigo=>db.prepare('SELECT id FROM usuarios WHERE codigo=?').get(codigo).id;
let prestamo,otroPrestamo,libroId,alumnoId;

test('HU-09: cambiar clave invalida sesiones y mantiene regla 8-10',async()=>{
  assert.equal((await post('/cuenta/cambiar-clave','otro',{actual:'12345678',nueva:'Abc123!',confirmar:'Abc123!'})).status,400);
  
  const bien=await post('/cuenta/cambiar-clave','otro',{actual:'12345678',nueva:'Nueva123',confirmar:'Nueva123'});
  assert.equal(bien.status,200);assert.equal(bien.datos.reingresar,true);
  assert.equal((await pedir('/me',{rol:'otro'})).status,401);
  assert.equal((await pedir('/login',{metodo:'POST',datos:{usuario:'000900004',clave:'12345678'}})).status,401);
  await entrar('otro','000900004','Nueva123');
  assert.equal((await post('/usuarios/2/restablecer','alumno',{identidad_verificada:true,nueva:'Nueva123',confirmar:'Nueva123'})).status,403);
  assert.equal((await post('/usuarios/2/restablecer','admin',{nueva:'Nueva123',confirmar:'Nueva123'})).status,400);
});

test('Preparación: crear libro y préstamo para pruebas avanzadas',async()=>{
  const l=await post('/libros','biblio',{codigo:'LIB-S34',titulo:'Manual de control académico',autor:'Elena Castro',categoria:'Ingeniería',cantidad:3});
  assert.equal(l.status,200);libroId=l.datos.id;alumnoId=idCuenta('000900003');
  const solicitud=await post('/solicitudes','alumno',{libro_id:libroId});assert.equal(solicitud.status,200);
  assert.equal((await patch('/solicitudes/'+solicitud.datos.id+'/resolver','biblio',{accion:'aprobar'})).status,200);
  const entrega=await post('/solicitudes/'+solicitud.datos.id+'/entregar','biblio',{});assert.equal(entrega.status,200);prestamo=entrega.datos.id;
});

test('HU-10: historial privado con fechas y búsqueda por código',async()=>{
  const propio=await pedir('/historial',{rol:'alumno'});assert.equal(propio.status,200);
  assert.equal(propio.datos.some(p=>p.id===prestamo),true);
  assert.equal((await pedir('/historial?codigo=000900004',{rol:'alumno'})).status,403);
  assert.equal((await pedir('/historial?codigo=000900003',{rol:'biblio'})).datos.some(p=>p.id===prestamo),true);
  assert.equal((await pedir('/historial?desde=2027-01-01&hasta=2026-01-01',{rol:'alumno'})).status,400);
  assert.equal((await pedir('/historial?desde=2020-01-01&hasta=2020-01-31',{rol:'alumno'})).datos.length,0);
});

test('HU-11: sanción bloquea solicitudes/entrega pero no devolución',async()=>{
  assert.equal((await post('/sanciones','alumno',{estudiante_id:alumnoId,motivo:'Retraso',hasta:sumar(h(),3)})).status,403);
  const r=await post('/sanciones','biblio',{estudiante_id:alumnoId,motivo:'Sanción de prueba',hasta:sumar(h(),3)});
  assert.equal(r.status,200);
  assert.equal((await post('/solicitudes','alumno',{libro_id:2})).status,409);
  const d=await post('/prestamos/'+prestamo+'/devolver','biblio',{condicion:'bueno'});
  assert.equal(d.status,200);
  assert.equal((await pedir('/mi-estado',{rol:'alumno'})).datos.sancionado,true);
  assert.equal((await post('/sanciones/'+r.datos.id+'/levantar','biblio',{motivo:'Devolución verificada'})).status,403);
  assert.equal((await post('/sanciones/'+r.datos.id+'/levantar','admin',{})).status,400);
  assert.equal((await post('/sanciones/'+r.datos.id+'/levantar','admin',{motivo:'Devolución verificada'})).status,200);
  assert.equal((await pedir('/mi-estado',{rol:'alumno'})).datos.sancionado,false);
});

test('HU-12: renovación única, rechazo por demanda de otros estudiantes',async()=>{
  const s=await post('/solicitudes','alumno',{libro_id:libroId});assert.equal(s.status,200);
  assert.equal((await patch('/solicitudes/'+s.datos.id+'/resolver','biblio',{accion:'aprobar'})).status,200);
  otroPrestamo=(await post('/solicitudes/'+s.datos.id+'/entregar','biblio',{})).datos.id;
  const tercero=await post('/solicitudes','otro',{libro_id:libroId});assert.equal(tercero.status,200);
  assert.equal((await post('/prestamos/'+otroPrestamo+'/renovar','biblio',{})).status,409);
  assert.equal((await patch('/solicitudes/'+tercero.datos.id+'/cancelar','otro',{})).status,200);
  const antes=db.prepare('SELECT vence FROM prestamos WHERE id=?').get(otroPrestamo).vence;
  const bien=await post('/prestamos/'+otroPrestamo+'/renovar','biblio',{});
  assert.equal(bien.status,200);assert.equal(bien.datos.vence,sumar(antes,7));
  assert.equal((await post('/prestamos/'+otroPrestamo+'/renovar','biblio',{})).status,409);
  assert.equal((await pedir('/renovaciones',{rol:'biblio'})).datos.filter(r=>r.prestamo_id===otroPrestamo).length,1);
});

test('HU-13: pérdida única, impide solicitudes y recuperación mantiene trazabilidad',async()=>{
  assert.equal((await post('/prestamos/'+otroPrestamo+'/perdida','alumno',{motivo:'Extraviado'})).status,403);
  const r=await post('/prestamos/'+otroPrestamo+'/perdida','biblio',{motivo:'El estudiante informó una pérdida'});
  assert.equal(r.status,200);
  assert.equal((await post('/prestamos/'+otroPrestamo+'/perdida','biblio',{motivo:'Repetir'})).status,409);
  assert.equal((await post('/solicitudes','alumno',{libro_id:3})).status,409);
  assert.equal((await post('/prestamos/'+otroPrestamo+'/devolver','biblio',{condicion:'bueno'})).status,409);
  const inventario=(await pedir('/inventario',{rol:'biblio'})).datos;
  assert.equal(inventario.resumen.find(x=>x.libro_id===libroId).perdido,1);
  assert.equal((await post('/perdidas/'+r.datos.id+'/recuperar','biblio',{condicion:'mantenimiento'})).status,200);
  assert.equal((await post('/perdidas/'+r.datos.id+'/recuperar','biblio',{condicion:'bueno'})).status,409);
  assert.equal((await pedir('/mi-estado',{rol:'alumno'})).datos.perdida,false);
  assert.equal(db.prepare('SELECT devolucion FROM prestamos WHERE id=?').get(otroPrestamo).devolucion!==null,true);
});

test('HU-14: cuentas, permiso de admin, unicidad y no eliminar último administrador',async()=>{
  const base={codigo:'000902777',nombres:'Laura',apellidos:'Flores',correo:'laura777@upao.edu.pe',clave:'Bibli123',confirmar:'Bibli123',rol:'bibliotecario'};
  assert.equal((await post('/personal','biblio',base)).status,403);
  const r=await post('/personal','admin',base);assert.equal(r.status,200);
  assert.equal((await post('/personal','admin',base)).status,409);
  await entrar('nuevaBiblio',base.codigo,'Bibli123');
  assert.equal((await pedir('/personal',{rol:'nuevaBiblio'})).status,403);
  assert.equal((await put('/personal/'+r.datos.id,'admin',{codigo:'000902778',nombres:'Laura',apellidos:'Flores',correo:'laura778@upao.edu.pe'})).status,200);
  assert.equal((await patch('/personal/'+r.datos.id+'/estado','admin',{activo:false})).status,200);
  assert.equal((await pedir('/me',{rol:'nuevaBiblio'})).status,401);
  assert.equal((await patch('/personal/'+idCuenta('000900001')+'/estado','admin',{activo:false})).status,409);
  const r2=await post('/personal','admin',{...base,codigo:'000901777',correo:'admin777@upao.edu.pe',rol:'administrador'});
  assert.equal(r2.status,200);
  assert.equal((await patch('/personal/'+idCuenta('000900001')+'/estado','admin',{activo:false})).status,200);
  assert.equal((await pedir('/me',{rol:'admin'})).status,401);
  await entrar('admin','admin777@upao.edu.pe','Bibli123');
});

test('HU-15: carreras 1..20, duplicados y no bajar ciclo bajo estudiantes',async()=>{
  assert.equal((await post('/carreras','biblio',{nombre:'Ingeniería Biomédica',ciclos:12})).status,403);
  const c=await post('/carreras','admin',{nombre:'Ingeniería Biomédica',ciclos:14});assert.equal(c.status,200);
  assert.equal((await post('/carreras','admin',{nombre:'Ingeniería Biomédica',ciclos:14})).status,409);
  prepararAlumno(db,{codigo:'000900777',nombres:'Víctor',apellidos:'Gómez Salas',correo:'vgomezs777@upao.edu.pe',carrera_id:c.datos.id,ciclo:12,clave:'Nueva123',confirmar:'Nueva123'});
  assert.equal((await patch('/carreras/'+c.datos.id,'admin',{nombre:'Ingeniería Biomédica',ciclos:10})).status,409);
  assert.equal((await patch('/carreras/'+c.datos.id,'admin',{nombre:'Ingeniería Biomédica',ciclos:14})).status,200);
});

test('HU-16/17: inventario cuadra y los vencidos no incluyen hoy',async()=>{
  const a=await pedir('/inventario',{rol:'biblio'});assert.equal(a.status,200);
  for(const l of a.datos.resumen)assert.equal(l.total,['disponible','reservado','prestado','perdido','mantenimiento','baja'].reduce((n,x)=>n+l[x],0));
  const s=await post('/solicitudes','alumno',{libro_id:libroId});assert.equal(s.status,200);
  await patch('/solicitudes/'+s.datos.id+'/resolver','biblio',{accion:'aprobar'});
  const p=(await post('/solicitudes/'+s.datos.id+'/entregar','biblio',{})).datos.id;
  db.prepare('UPDATE prestamos SET vence=? WHERE id=?').run(sumar(h(),-1),p);
  let v=await pedir('/vencidos',{rol:'biblio'});
  assert.equal(v.datos.some(x=>x.id===p && x.dias_atraso===1),true);
  db.prepare('UPDATE prestamos SET vence=? WHERE id=?').run(h(),p);
  v=await pedir('/vencidos',{rol:'biblio'});assert.equal(v.datos.some(x=>x.id===p),false);
  db.prepare('UPDATE prestamos SET vence=? WHERE id=?').run(sumar(h(),-1),p);
  await post('/prestamos/'+p+'/devolver','biblio',{condicion:'bueno'});
  v=await pedir('/vencidos',{rol:'biblio'});assert.equal(v.datos.some(x=>x.id===p),false);
});

test('HU-18/19/20: permisos, filtro inclusivo, Excel seguro, indicadores consistentes',async()=>{
  assert.equal((await pedir('/reportes',{rol:'alumno'})).status,403);
  assert.equal((await pedir('/reportes?desde=2026-11-01&hasta=2026-10-01',{rol:'admin'})).status,400);
  const r=await pedir('/reportes?desde='+h()+'&hasta='+h(),{rol:'admin'});assert.equal(r.status,200);
  assert.equal(r.datos.datos.reduce((n,x)=>n+x.solicitudes,0),r.datos.total);
  assert.equal((await pedir('/reportes',{rol:'biblio'})).status,200);
  const csv=await pedir('/reportes/xlsx?desde=2020-01-01&hasta=2020-01-02',{rol:'admin',formato:'binario'});
  assert.equal(csv.status,200);assert.equal(csv.datos.subarray(0,2).toString(),'PK');
  assert.equal(csv.datos.toString('utf8').includes('Código estudiante'),false);
  assert.equal((csv.datos.toString('utf8').match(/<row r=/g)||[]).length,1);
  const indicadores=await pedir('/indicadores',{rol:'admin'});assert.equal(indicadores.status,200);
  assert.ok(indicadores.datos.vencidos<=indicadores.datos.abiertos);
  const n=db.prepare('SELECT COUNT(*) AS n FROM ejemplares WHERE estado=?').get('disponible').n;
  assert.equal(indicadores.datos.disponibles,n);
});

test('HU-13 automático: 29 días no, a 30 días registra una sola vez',async()=>{
  const aj=await put('/ajustes','admin',{renovaciones_max:1,perdida_auto:true,perdida_dias:30});assert.equal(aj.status,200);
  const s=await post('/solicitudes','alumno',{libro_id:2});assert.equal(s.status,200);
  await patch('/solicitudes/'+s.datos.id+'/resolver','biblio',{accion:'aprobar'});
  const p=(await post('/solicitudes/'+s.datos.id+'/entregar','biblio',{})).datos.id;
  db.prepare('UPDATE prestamos SET vence=? WHERE id=?').run(sumar(h(),-29),p);
  const antes=(await pedir('/perdidas',{rol:'biblio'})).datos.filter(x=>x.prestamo_id===p);assert.equal(antes.length,0);
  db.prepare('UPDATE prestamos SET vence=? WHERE id=?').run(sumar(h(),-30),p);
  const despues=(await pedir('/perdidas',{rol:'biblio'})).datos.filter(x=>x.prestamo_id===p);
  assert.equal(despues.length,1);assert.equal(despues[0].automatica,1);
  assert.equal((await pedir('/perdidas',{rol:'biblio'})).datos.filter(x=>x.prestamo_id===p).length,1);
  assert.equal((await pedir('/mi-estado',{rol:'alumno'})).datos.perdida,true);
});


test('HU-19: Excel conserva tildes y neutraliza fórmulas de Excel',async()=>{
 const libro=await post('/libros','biblio',{codigo:'LIB-CSV',titulo:'=SUM(A1:A2), "Éxito"',autor:'Álvaro Núñez',categoria:'Ingeniería',cantidad:1});
 assert.equal(libro.status,200);
 const p=await post('/prestamos/directo','biblio',{estudiante_id:idCuenta('000900004'),libro_id:libro.datos.id});
 assert.equal(p.status,200);
 const csv=await pedir('/reportes/xlsx?desde='+h()+'&hasta='+h(),{rol:'admin',formato:'binario'});
 assert.equal(csv.status,200);
 const texto=csv.datos.toString('utf8');
 assert.ok(texto.includes('Álvaro')===false); // no se exportan autores ni datos personales
 assert.ok(texto.includes('=SUM(A1:A2), '));
 assert.ok(texto.includes('Éxito'));
 assert.ok(texto.includes('&quot;Éxito&quot;'));
});
