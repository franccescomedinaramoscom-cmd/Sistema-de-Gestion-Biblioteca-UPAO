import {prepararAlumno} from './fixtures/preparar-alumno.js';
import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const dir=mkdtempSync(join(tmpdir(),'biblioteca-correo-'));
process.env.DB_PATH=join(dir,'pruebas.sqlite');
let srv,db,base,cookie,csrf;
before(async()=>{
  const {crearApp}=await import('../server/app.js');
  db=(await import('../server/db.js')).db;
  srv=crearApp().listen(0,'127.0.0.1');
  await new Promise(ok=>srv.once('listening',ok));
  base='http://127.0.0.1:'+srv.address().port;
  const res=await fetch(base+'/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({usuario:'000900002',clave:'12345678'})});
  assert.equal(res.status,200);
  cookie=res.headers.get('set-cookie').split(';')[0];
  csrf=(await res.json()).csrf;
});
after(async()=>{if(srv)await new Promise(ok=>srv.close(ok));db?.close();rmSync(dir,{recursive:true,force:true})});
const post=async (data,method='POST',id='')=>{
  const res=await fetch(base+'/api/estudiantes'+id,{method,headers:{Cookie:cookie,'X-CSRF-Token':csrf,'Content-Type':'application/json'},body:JSON.stringify(data)});
  return {status:res.status,body:await res.json()};
};
test('El padrón exige correo coherente con nombre y dos apellidos',async()=>{
  const {correoEstudiante}=await import('../server/util.js');
  assert.throws(()=>correoEstudiante('jose@upao.edu.pe','José Antonio','Pérez Ramos'));
  assert.equal(correoEstudiante('jperezr906@upao.edu.pe','José Antonio','Pérez Ramos'),'jperezr906@upao.edu.pe');
  assert.throws(()=>correoEstudiante('otro@upao.edu.pe','José Antonio','Pérez Ramos'));
  prepararAlumno(db,{codigo:'000900906',nombres:'José Antonio',apellidos:'Pérez Ramos',correo:'jperezr906@upao.edu.pe',clave:'Clave123',carrera_id:1,ciclo:2});
});

test('Migración de cuentas demo antiguas sin alterar otros registros',async()=>{
  const {datosIniciales}=await import('../server/seed.js');
  // Solo simular una cuenta demo antigua con los datos originales.
  db.prepare("UPDATE usuarios SET apellidos='Rojas', correo='admindemo@upao.edu.pe' WHERE codigo='000900001'").run();
  const antes=db.prepare("SELECT correo FROM usuarios WHERE codigo='000900906'").get().correo;
  datosIniciales();
  const administrador=db.prepare("SELECT apellidos,correo FROM usuarios WHERE codigo='000900001'").get();
  assert.equal(administrador.apellidos,'Rojas Salas');
  assert.equal(administrador.correo,'crojass901@upao.edu.pe');
  assert.equal(db.prepare("SELECT correo FROM usuarios WHERE codigo='000900906'").get().correo,antes);
});
