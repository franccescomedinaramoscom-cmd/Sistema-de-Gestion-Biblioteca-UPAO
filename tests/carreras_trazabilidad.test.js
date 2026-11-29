import {prepararAlumno} from './fixtures/preparar-alumno.js';
import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';

const carpeta=mkdtempSync(join(tmpdir(),'biblioteca-carreras-'));
process.env.DB_PATH=join(carpeta,'test.sqlite');
let server,db,origin;
const session={};
async function request(path,{role,method='GET',body}={}) {
  const s=session[role];
  const res=await fetch(origin+'/api'+path,{method,headers:{'Content-Type':'application/json',...(s?{Cookie:s.cookie,'X-CSRF-Token':s.csrf}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
  return {status:res.status,data:await res.json(),cookie:res.headers.get('set-cookie')};
}
async function login(role,correo) {
  const r=await request('/login',{method:'POST',body:{usuario:correo,clave:'12345678'}});
  assert.equal(r.status,200);
  session[role]={cookie:r.cookie.split(';')[0],csrf:r.data.csrf};
}
before(async()=>{
  const {crearApp}=await import('../server/app.js');
  db=(await import('../server/db.js')).db;
  server=crearApp().listen(0,'127.0.0.1');
  await new Promise(resolve=>server.once('listening',resolve));
  origin='http://127.0.0.1:'+server.address().port;
  await login('admin','000900001');
  await login('biblio','000900002');
  await login('alumno','000900003');
});
after(async()=>{if(server)await new Promise(resolve=>server.close(resolve));db?.close();rmSync(carpeta,{recursive:true,force:true});});
let carreraId;
test('Carreras: solo el administrador puede consultar gestion, historial o realizar cambios',async()=>{
  for(const rol of ['alumno','biblio']) {
    assert.equal((await request('/carreras/gestion',{role:rol})).status,403);
    assert.equal((await request('/carreras/historial',{role:rol})).status,403);
    assert.equal((await request('/carreras',{role:rol,method:'POST',body:{nombre:'Carrera prohibida',ciclos:8}})).status,403);
  }
  assert.equal((await request('/carreras/gestion')).status,401);
  const admin=await request('/carreras/gestion',{role:'admin'});
  assert.equal(admin.status,200);
  assert.equal(admin.data.length,5);
});
test('Carreras: alta aumenta el total y agrega registro de auditoria con responsable',async()=>{
  const r=await request('/carreras',{role:'admin',method:'POST',body:{nombre:'Ingeniería de Pruebas',ciclos:14}});
  assert.equal(r.status,200);carreraId=r.data.id;
  const lista=(await request('/carreras/gestion',{role:'admin'})).data;
  assert.equal(lista.length,6);
  assert.equal(lista.find(c=>c.id===carreraId).estudiantes_registrados,0);
  const audit=(await request('/carreras/historial',{role:'admin'})).data;
  assert.equal(audit[0].accion,'creada');
  assert.equal(audit[0].carrera_id,carreraId);
  assert.equal(audit[0].ciclos_nuevos,14);
  assert.ok(audit[0].responsable.includes('Carlos'));
  assert.ok(audit[0].fecha);
  assert.equal((await request('/carreras',{role:'admin',method:'POST',body:{nombre:'ingeniería de pruebas',ciclos:8}})).status,409);
  assert.equal((await request('/carreras',{role:'admin',method:'POST',body:{nombre:'Carrera inválida',ciclos:21}})).status,400);
});
test('Carreras: cambios de nombre conservan estudiantes y cambios de ciclos no invalidan matrículas',async()=>{
  prepararAlumno(db,{codigo:'000900902',nombres:'Ana',apellidos:'Pérez Rojas',correo:'aperezr501@upao.edu.pe',carrera_id:carreraId,ciclo:12,clave:'Nueva123',confirmar:'Nueva123'});
  const insuficiente=await request('/carreras/'+carreraId,{role:'admin',method:'PATCH',body:{nombre:'Ingeniería de Pruebas',ciclos:10}});
  assert.equal(insuficiente.status,409);
  assert.match(insuficiente.data.error,/ciclo 12/);
  const cambiado=await request('/carreras/'+carreraId,{role:'admin',method:'PATCH',body:{nombre:'Ingeniería de Pruebas Aplicadas',ciclos:13}});
  assert.equal(cambiado.status,200);
  const lista=(await request('/carreras/gestion',{role:'admin'})).data;
  const c=lista.find(x=>x.id===carreraId);
  assert.equal(c.nombre,'Ingeniería de Pruebas Aplicadas');
  assert.equal(c.ciclos,13);
  assert.equal(c.ciclo_mayor_inscrito,12);
  assert.equal(c.estudiantes_registrados,1);
  const alumnos=(await request('/estudiantes',{role:'biblio'})).data;
  const estudiante=alumnos.find(a=>a.codigo==='000900902');
  assert.equal(estudiante.carrera_id,carreraId);
  assert.equal(estudiante.carrera,c.nombre);
  assert.equal(estudiante.ciclo,12);
  const audit=(await request('/carreras/historial',{role:'admin'})).data;
  assert.equal(audit.length,2,'No registrar el intento fallido como cambio');
  assert.equal(audit[0].nombre_anterior,'Ingeniería de Pruebas');
  assert.equal(audit[0].nombre_nuevo,'Ingeniería de Pruebas Aplicadas');
  assert.equal(audit[0].ciclos_anteriores,14);
  assert.equal(audit[0].ciclos_nuevos,13);
  const repetir=await request('/carreras/'+carreraId,{role:'admin',method:'PATCH',body:{nombre:c.nombre,ciclos:13}});
  assert.equal(repetir.status,200);
  assert.equal((await request('/carreras/historial',{role:'admin'})).data.length,2,'No registrar cambios idénticos');
});
test('Carreras: el historial persiste en SQLite y no se pierde al abrir otra conexión',async()=>{
  const otra=new DatabaseSync(process.env.DB_PATH);
  const c=otra.prepare('SELECT COUNT(*) AS total FROM carreras_cambios WHERE carrera_id=?').get(carreraId);
  assert.equal(c.total,2);
  const alumno=otra.prepare('SELECT carrera_id,ciclo FROM usuarios WHERE codigo=?').get('000900902');
  assert.equal(alumno.carrera_id,carreraId);
  otra.close();
});
