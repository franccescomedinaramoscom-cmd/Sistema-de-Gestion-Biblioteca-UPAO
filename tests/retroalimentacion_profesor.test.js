import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Aislar estas pruebas de los datos que el equipo registró desde la interfaz.
const carpeta=mkdtempSync(join(tmpdir(),'biblioteca-retro-'));
process.env.DB_PATH=join(carpeta,'comprobaciones.sqlite');
let server,base,db;
let cookies={},token={};

before(async()=>{
  const {crearApp}=await import('../server/app.js');
  db=(await import('../server/db.js')).db;
  server=crearApp().listen(0,'127.0.0.1');
  await new Promise(done=>server.once('listening',done));
  base=`http://127.0.0.1:${server.address().port}`;
});
after(async()=>{
  if(server)await new Promise(done=>server.close(done));
  db?.close();rmSync(carpeta,{recursive:true,force:true});
});
async function api(path,method='GET',body,role){
  const response=await fetch(base+'/api'+path,{
    method,
    headers:{'Content-Type':'application/json',...(role?{'Cookie':cookies[role],'X-CSRF-Token':token[role]}:{})},
    ...(body!==undefined?{body:JSON.stringify(body)}:{})
  });
  const value=await response.json();
  return {status:response.status,value,cookie:response.headers.get('set-cookie')};
}
async function login(role,email){
  const response=await api('/login','POST',{usuario:email,clave:'12345678'});
  assert.equal(response.status,200);
  cookies[role]=response.cookie.split(';')[0];token[role]=response.value.csrf;
  return response.value.usuario;
}

test('HU-01: los tres roles acceden y el servidor mantiene sus permisos',async()=>{
  assert.equal((await login('estudiante','000900003')).rol,'estudiante');
  assert.equal((await login('bibliotecario','000900002')).rol,'bibliotecario');
  assert.equal((await login('administrador','000900001')).rol,'administrador');
  assert.equal((await api('/estudiantes','GET',undefined,'estudiante')).status,403);
  assert.equal((await api('/estudiantes','GET',undefined,'administrador')).status,200);
  assert.equal((await api('/libros','POST',{},'administrador')).status,403);
});

test('HU-03: múltiples autores quedan separados, se consultan y se buscan',async()=>{
  const entrada={codigo:'LIB-MULTI',titulo:'Introducción a la ingeniería de software',autores:['Ada Lovelace','Grace Hopper'],categoria:'Ingeniería',cantidad:2};
  const created=await api('/libros','POST',entrada,'bibliotecario');
  assert.equal(created.status,200,JSON.stringify(created.value));
  const id=created.value.id;
  let libro=(await api('/libros?buscar=Hopper','GET',undefined,'estudiante')).value.find(x=>x.id===id);
  assert.deepEqual(libro.autores,['Ada Lovelace','Grace Hopper']);
  assert.equal(libro.ejemplares.length,2);
  assert.equal(new Set(libro.ejemplares.map(x=>x.codigo)).size,2);
  const duplicado=await api('/libros','POST',{...entrada,codigo:'LIB-REPET',autores:['Ada Lovelace','ada lovelace']},'bibliotecario');
  assert.equal(duplicado.status,400);
  assert.equal((await api('/libros/'+id,'PUT',{...entrada,autores:['Ada Lovelace','Grace Hopper','Margaret Hamilton']},'bibliotecario')).status,200);
  libro=(await api('/libros?buscar=Hamilton','GET',undefined,'estudiante')).value[0];
  assert.deepEqual(libro.autores,['Ada Lovelace','Grace Hopper','Margaret Hamilton']);
  assert.equal(libro.autor,'Ada Lovelace; Grace Hopper; Margaret Hamilton');
  assert.equal((await api('/libros/'+id,'PUT',{...entrada,autores:[]},'bibliotecario')).status,400);
});

test('HU-03: edición del código de un ejemplar y control de duplicados y permisos',async()=>{
  const libros=(await api('/libros?buscar=LIB-MULTI','GET',undefined,'bibliotecario')).value;
  const [a,b]=libros[0].ejemplares;
  assert.equal((await api(`/ejemplares/${a.id}`,'PUT',{codigo:'EJ-ALFA-01'},'estudiante')).status,403);
  assert.equal((await api(`/ejemplares/${a.id}`,'PUT',{codigo:'EJ-ALFA-01'},'administrador')).status,403);
  assert.equal((await api(`/ejemplares/${a.id}`,'PUT',{codigo:'EJ-ALFA-01'},'bibliotecario')).status,200);
  assert.equal((await api(`/ejemplares/${b.id}`,'PUT',{codigo:'EJ-ALFA-01'},'bibliotecario')).status,409);
  assert.equal((await api(`/ejemplares/${a.id}`,'PUT',{codigo:'mal código'},'bibliotecario')).status,400);
  const libro=(await api('/libros?buscar=LIB-MULTI','GET',undefined,'bibliotecario')).value[0];
  assert.ok(libro.ejemplares.some(e=>e.codigo==='EJ-ALFA-01'));
});

test('HU-03/HU-07: una copia reservada o prestada no permite editar su código',async()=>{
  const libro=(await api('/libros?buscar=LIB-MULTI','GET',undefined,'bibliotecario')).value[0];
  const solicitud=await api('/solicitudes','POST',{libro_id:libro.id},'estudiante');
  assert.equal(solicitud.status,200);
  const aprobado=await api(`/solicitudes/${solicitud.value.id}/resolver`,'PATCH',{accion:'aprobar'},'bibliotecario');
  assert.equal(aprobado.status,200);
  const solicitudActual=(await api('/solicitudes','GET',undefined,'bibliotecario')).value.find(s=>s.id===solicitud.value.id);
  assert.equal((await api(`/ejemplares/${solicitudActual.ejemplar_id}`,'PUT',{codigo:'EJ-NUEVO'},'bibliotecario')).status,409);
  assert.equal((await api(`/solicitudes/${solicitud.value.id}/entregar`,'POST',{},'bibliotecario')).status,200);
  assert.equal((await api(`/ejemplares/${solicitudActual.ejemplar_id}`,'PUT',{codigo:'EJ-NUEVO'},'bibliotecario')).status,409);
});
