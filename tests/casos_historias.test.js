import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
const dir=mkdtempSync(join(tmpdir(),'upao-casos-'));
const dbPath=join(dir,'qa.sqlite');
process.env.DB_PATH=dbPath;
const {db}=await import('../server/db.js');
const {crearApp}=await import('../server/app.js');
const {hoy,masDias,verificar,cifrar}=await import('../server/util.js');
const eq=assert.equal,neq=assert.notEqual;
const one=(sql,...args)=>db.prepare(sql).get(...args);
const count=table=>one(`SELECT COUNT(*) AS n FROM ${table}`).n;
const fixture=name=>readFileSync(new URL('./fixtures/'+name,import.meta.url)).toString('base64');
let base,sessions;
const roles={a:'000900001',b:'000900002',e:'000900003',o:'000900004'};
function ok(x){eq(x.status,200,JSON.stringify(x.data));return x;}
function reset(){
 db.exec(`DELETE FROM sanciones_revision; DELETE FROM ejemplares_ubicaciones;
 DELETE FROM estudiantes_cambios; DELETE FROM padron_lotes; DELETE FROM carreras_cambios;
 DELETE FROM renovaciones; DELETE FROM perdidas; DELETE FROM sanciones; DELETE FROM sesiones;
 DELETE FROM prestamos; DELETE FROM solicitudes; DELETE FROM ejemplares; DELETE FROM libro_autores;
 DELETE FROM libros; DELETE FROM usuarios; DELETE FROM carreras; DELETE FROM sqlite_sequence;
 UPDATE ajustes SET valor='1' WHERE clave='renovaciones_max';
 UPDATE ajustes SET valor='0' WHERE clave='perdida_auto';
 UPDATE ajustes SET valor='30' WHERE clave='perdida_dias';`);
}
async function http(path,method='GET',body,sess,raw=false){
 const r=await fetch(base+'/api'+path,{method,headers:{'Content-Type':'application/json',...(sess?{Cookie:sess.cookie,'X-CSRF-Token':sess.csrf}:{})},...(body!==undefined?{body:JSON.stringify(body)}:{})});
 return {status:r.status,data:raw?Buffer.from(await r.arrayBuffer()):await r.json(),cookie:r.headers.get('set-cookie')};
}
async function login(usuario,clave='12345678'){return http('/login','POST',{usuario,clave});}
async function call(role,path,method='GET',body,raw=false){
 if(!sessions[role]){const x=ok(await login(roles[role]));sessions[role]={cookie:x.cookie.split(';')[0],csrf:x.data.csrf};}
 return http(path,method,body,sessions[role],raw);
}
const importar=async(nombre,periodo='2027-I')=>ok(await call('a','/padron/aplicar','POST',{excel:fixture(nombre),periodo}));
const prepararAlumno=()=>Number(db.prepare("INSERT INTO usuarios(codigo,nombres,apellidos,correo,clave,rol,carrera_id,ciclo) VALUES(?,?,?,?,?,'estudiante',?,?)").run('000900901','María','Quispe Rojas','mquisper901@upao.edu.pe',cifrar('Abc12345'),2,12).lastInsertRowid);
const libro=()=>({codigo:'LIB-QA-01',titulo:'Algoritmos QA',autor:'Ana Pérez',categoria:'Ingeniería',cantidad:3});
const staff=()=>({codigo:'000902001',nombres:'Laura',apellidos:'Flores',correo:'lauraqa@upao.edu.pe',clave:'Bibli123',confirmar:'Bibli123',rol:'bibliotecario'});
const book=async(d={})=>ok(await call('b','/libros','POST',{...libro(),...d})).data.id;
const catalog=async(code)=>ok(await call('e','/libros?buscar='+encodeURIComponent(code))).data.find(b=>b.codigo===code);
const request=async(r,id)=>ok(await call(r,'/solicitudes','POST',{libro_id:id})).data.id;
const approve=async(id)=>ok(await call('b',`/solicitudes/${id}/resolver`,'PATCH',{accion:'aprobar'}));
const direct=async(estudiante_id,libro_id)=>ok(await call('b','/prestamos/directo','POST',{estudiante_id,libro_id})).data.id;
const devolver=(p,condicion='bueno')=>call('b',`/prestamos/${p}/devolver`,'POST',{condicion});
const sanction=async(estudiante_id,hasta=masDias(hoy(),3))=>ok(await call('b','/sanciones','POST',{estudiante_id,hasta,motivo:'Sanción de prueba'})).data.id;
const lose=async(p)=>ok(await call('b',`/prestamos/${p}/perdida`,'POST',{motivo:'Pérdida informada'})).data.id;
const setDue=(id,n)=>db.prepare('UPDATE prestamos SET vence=? WHERE id=?').run(masDias(hoy(),n),id);
function caso(id,title,fn){test(`${id} | ${title}`,{concurrency:false,timeout:20000},async()=>{
 reset();sessions={};let srv;
 try {srv=crearApp().listen(0,'127.0.0.1');await new Promise((resolve,reject)=>{srv.once('listening',resolve);srv.once('error',reject)});base='http://127.0.0.1:'+srv.address().port;await fn();}
 finally {if(srv){srv.closeAllConnections?.();await new Promise(resolve=>srv.close(resolve));}}
});}
after(()=>{db.close();rmSync(dir,{recursive:true,force:true});});
caso("CP-01-01","Ingreso con ID de los tres roles",async()=>{
  for(const [r,rol] of [['a','administrador'],['b','bibliotecario'],['e','estudiante']]){let x=await call(r,'/me');ok(x);eq(x.data.usuario.rol,rol);eq('clave' in x.data.usuario,false)};eq((await login('fmedinar903@upao.edu.pe')).status,401); for(const invalido of ['900003','00090003','0009000030','001900003','00090000A',' 000900003','EST001',900003]) eq((await login(invalido)).status,401)
});
caso("CP-01-02","Credenciales incorrectas o cuenta inactiva",async()=>{
  ok(await call('a','/estudiantes/4/estado','PATCH',{activo:false}));for(const u of ['000900003','000999999','000900004']){let x=await login(u,u==='000900004'?'12345678':'Incorrect1');eq(x.status,401);eq(x.data.error,'ID o contraseña incorrectos.');eq(x.cookie,null)}
});
caso("CP-01-03","Campos vacíos",async()=>{
  for(const [u,k,s] of [['','12345678',400],['000900003','',401]]){let x=await login(u,k);eq(x.status,s);eq(x.cookie,null)}
});
caso("CP-01-04","Permisos y cierre de sesión",async()=>{
  eq((await call('e','/libros','POST',{})).status,403);ok(await call('e','/logout','POST'));eq((await call('e','/me')).status,401)
});
caso("CP-01-05","Límite de intentos fallidos",async()=>{
  for(let i=0;i<12;i++)eq((await login('000999999','Incorrect1')).status,401);eq((await login('000900003','12345678')).status,429)
});
caso("CP-01-06","Caducidad y hash de credenciales",async()=>{
  ok(await call('e','/me'));let u=one('SELECT clave FROM usuarios WHERE id=?',3);neq(u.clave,'12345678');assert.ok(verificar('12345678',u.clave));db.prepare('UPDATE sesiones SET vence=?').run('2000-01-01T00:00:00.000Z');eq((await call('e','/me')).status,401)
});
caso("CP-02-01","Importar un estudiante nuevo",async()=>{
  ok(await call('b','/padron/aplicar','POST',{excel:fixture('padron_nuevo.xlsx'),periodo:'2027-I'}));eq((await call('b','/padron/lotes')).data[0].responsable,'000900002');let other=new DatabaseSync(dbPath);try{let u=other.prepare('SELECT ciclo,activo FROM usuarios WHERE codigo=?').get('000900050');eq(u.ciclo,6);eq(u.activo,1)}finally{other.close()}
});
caso("CP-02-02","Impedir registro y edición manual",async()=>{
  let n=count('usuarios'),antes=one('SELECT nombres,ciclo FROM usuarios WHERE id=3');for(const r of ['a','b','e']){eq((await call(r,'/estudiantes','POST',{codigo:'000900901'})).status,403);eq((await call(r,'/estudiantes/3','PUT',{nombres:'Cambio',ciclo:8})).status,403)}eq(count('usuarios'),n);assert.deepEqual(one('SELECT nombres,ciclo FROM usuarios WHERE id=3'),antes);
});
caso("CP-02-03","Desactivar y reactivar por administrador",async()=>{
  await call('o','/me');eq((await call('b','/estudiantes/4/estado','PATCH',{activo:false})).status,403);ok(await call('a','/estudiantes/4/estado','PATCH',{activo:false}));eq(one('SELECT activo FROM usuarios WHERE id=4').activo,0);eq((await call('o','/me')).status,401);eq((await login('000900004')).status,401);ok(await call('a','/estudiantes/4/estado','PATCH',{activo:true}));ok(await login('000900004'));
});
caso("CP-02-04","Importar el padrón académico",async()=>{
  let body={excel:fixture('padron_entregado.xlsx'),periodo:'2027-I'};let x=await call('a','/padron/aplicar','POST',body);ok(x);assert.deepEqual(x.data.resumen,{total:4,nuevos:2,actualizar:2,sin_cambios:0,errores:0});eq(count('padron_lotes'),1);eq(count('estudiantes_cambios'),4);eq((await call('a','/padron/aplicar','POST',body)).status,409)
});
caso("CP-02-05","Rechazar archivos incorrectos y accesos sin permiso",async()=>{
  let n=count('usuarios');for(const f of ['padron_duplicados.xlsx','padron_carrera_inexistente.xlsx','padron_ciclo_invalido.xlsx','padron_id_invalido.xlsx'])eq((await call('a','/padron/aplicar','POST',{excel:fixture(f),periodo:'2027-I'})).status,409);for(const r of ['e'])eq((await call(r,'/padron/aplicar','POST',{excel:fixture('padron_nuevo.xlsx'),periodo:'2027-I'})).status,403);eq(count('usuarios'),n);eq(count('padron_lotes'),0);eq((await call('e','/padron/lotes')).status,403);eq((await call('e','/padron/vista-previa','POST',{excel:fixture('padron_nuevo.xlsx'),periodo:'2027-I'})).status,403)
});
caso("CP-02-06","Conservar estados al importar otro padrón",async()=>{
  let antes=one('SELECT ciclo,activo,clave FROM usuarios WHERE codigo=?','000900004');await importar('padron_actualizar.xlsx');assert.deepEqual(one('SELECT ciclo,activo,clave FROM usuarios WHERE codigo=?','000900004'),antes);
  ok(await call('a','/estudiantes/4/estado','PATCH',{activo:false}));await importar('padron_entregado.xlsx','2027-II');let u=one('SELECT ciclo,activo,clave FROM usuarios WHERE codigo=?','000900004');eq(u.activo,0);eq(u.ciclo,5);eq(u.clave,antes.clave);
  let nuevo=one('SELECT id,activo FROM usuarios WHERE codigo=?','000900050');eq(nuevo.activo,1);eq((await login('000900050','12345678')).status,401);
});
caso("CP-03-01","Crear título con autores y copias",async()=>{
  let id=await book({autores:['Ana Pérez','Luis Rojas']});let b=await catalog('LIB-QA-01');eq(b.id,id);eq(b.total,3);eq(b.disponibles,3);eq(new Set(b.ejemplares.map(e=>e.codigo)).size,3);assert.deepEqual(b.autores,['Ana Pérez','Luis Rojas'])
});
caso("CP-03-02","Rechazar datos de libro inválidos",async()=>{
  const data={codigo:'LIB-QA-INVALIDO',titulo:'Libro QA',autores:['Ana Pérez'],categoria:'Ingeniería',cantidad:3};const n=one('SELECT COUNT(*) n FROM libros').n,e=one('SELECT COUNT(*) n FROM ejemplares').n;for(const d of [{cantidad:-1},{cantidad:1.5},{cantidad:0},{titulo:''},{autores:[]},{autores:['Ana Pérez','ana pérez']},{categoria:'Falsa'}])eq((await call('b','/libros','POST',{...data,...d})).status,400);eq(one('SELECT COUNT(*) n FROM libros').n,n);eq(one('SELECT COUNT(*) n FROM ejemplares').n,e);
});
caso("CP-03-03","Ubicación e historial",async()=>{
  let e=one('SELECT id FROM ejemplares WHERE codigo=?','LIB-101-001').id;for(const d of [{sala:'Sala A',estante:'E-2',fila:'F-1'},{sala:'Sala B',estante:'E-5',fila:'F-3'}])ok(await call('b',`/ejemplares/${e}/ubicacion`,'PATCH',d));let x=await call('b',`/ejemplares/${e}/ubicaciones`);ok(x);eq(x.data.length,2);eq(x.data[0].sala_anterior,'Sala A');eq(x.data[0].sala_nueva,'Sala B');eq(x.data[0].responsable,'000900002');eq((await catalog('LIB-101')).disponibles,3)
});
caso("CP-03-04","Baja conserva el registro",async()=>{
  let e=one('SELECT id FROM ejemplares WHERE codigo=?','LIB-101-001').id;ok(await call('b',`/ejemplares/${e}/estado`,'PATCH',{estado:'baja'}));let x=await catalog('LIB-101');eq(x.total,3);eq(x.disponibles,2);eq(one('SELECT estado FROM ejemplares WHERE id=?',e).estado,'baja');assert.ok((await call('b',`/ejemplares/${e}/ubicacion`,'PATCH',{sala:'Sala A',estante:'E-2',fila:'F-1'})).status>=400)
});
caso("CP-04-01","Búsqueda por título, código y segundo autor",async()=>{
  for(const q of ['LIB-104','Inteligencia artificial','Peter Norvig','  INTELIGENCIA   ARTIFICIAL  ','péter norvig']){let x=await call('e','/libros?buscar='+encodeURIComponent(q)+'&categoria='+encodeURIComponent('Ingeniería'));ok(x);eq(x.data.length,1);eq(x.data[0].codigo,'LIB-104')}
});
caso("CP-04-02","Sin resultados y sin copias disponibles",async()=>{
  let x=await call('e','/libros?buscar=ZZ-NO-EXISTE');ok(x);eq(x.data.length,0);let id=await book({cantidad:1});await direct(3,id);eq((await catalog('LIB-QA-01')).disponibles,0)
});
caso("CP-04-03","Actualizar disponibilidad y solo lectura",async()=>{
  eq((await catalog('LIB-101')).disponibles,3);await direct(3,1);eq((await catalog('LIB-101')).disponibles,2);eq((await call('e','/libros/1','PUT',libro())).status,403)
});
caso("CP-05-01","Solicitud pendiente y privacidad",async()=>{
  let id=await request('e',1);eq(one('SELECT estado FROM solicitudes WHERE id=?',id).estado,'pendiente');eq((await catalog('LIB-101')).disponibles,3);let x=await call('o','/solicitudes');ok(x);eq(x.data.some(s=>s.id===id),false)
});
caso("CP-05-02","Duplicado y cancelación de reserva",async()=>{
  let id=await request('e',1);eq((await call('e','/solicitudes','POST',{libro_id:1})).status,409);await approve(id);eq((await catalog('LIB-101')).disponibles,2);ok(await call('e',`/solicitudes/${id}/cancelar`,'PATCH',{}));eq((await call('e',`/solicitudes/${id}/cancelar`,'PATCH',{})).status,409);eq((await catalog('LIB-101')).disponibles,3)
});
caso("CP-05-03","Límite de tres operaciones abiertas",async()=>{
  for(const id of [1,2,3])await request('e',id);eq((await call('e','/solicitudes','POST',{libro_id:4})).status,409);let x=await call('e','/cupo');ok(x);eq(x.data.ocupados,3)
});
caso("CP-05-04","No solicitar sin disponibilidad",async()=>{
  let b=await book({cantidad:1});await direct(3,b);let n=count('solicitudes');eq((await call('o','/solicitudes','POST',{libro_id:b})).status,409);eq(count('solicitudes'),n)
});
caso("CP-06-01","Aprobar reserva sin entregar",async()=>{
  let e=one('SELECT id FROM ejemplares WHERE codigo=?','LIB-101-001').id;ok(await call('b',`/ejemplares/${e}/ubicacion`,'PATCH',{sala:'Sala A',estante:'E-2',fila:'F-1'}));let id=await request('e',1);await approve(id);let s=one('SELECT * FROM solicitudes WHERE id=?',id);eq(s.estado,'aprobada');eq(s.decidido_por,2);eq(s.ejemplar_id,e);eq(count('prestamos'),0);let x=await call('b','/solicitudes');eq(x.data.find(y=>y.id===id).ejemplar_sala,'Sala A')
});
caso("CP-06-02","Competencia por última copia",async()=>{
  let l=await book({cantidad:1});let a=await request('e',l),b=await request('o',l);await call('b','/me');let r=await Promise.all([a,b].map(id=>call('b',`/solicitudes/${id}/resolver`,'PATCH',{accion:'aprobar'})));assert.deepEqual(r.map(x=>x.status).sort(),[200,409]);eq((await catalog('LIB-QA-01')).ejemplares.filter(e=>e.estado==='reservado').length,1)
});
caso("CP-06-03","Rechazo justificado",async()=>{
  let id=await request('e',1);let p=`/solicitudes/${id}/resolver`;eq((await call('b',p,'PATCH',{accion:'rechazar',motivo:''})).status,400);ok(await call('b',p,'PATCH',{accion:'rechazar',motivo:'No disponible'}));eq((await call('b',p,'PATCH',{accion:'rechazar',motivo:'Otro motivo'})).status,409);eq((await catalog('LIB-101')).disponibles,3);let x=await call('e','/solicitudes');eq(x.data.find(s=>s.id===id).motivo,'No disponible')
});
caso("CP-07-01","Entrega aprobada y no duplicada",async()=>{
  let id=await request('e',1);await approve(id);let x=await call('b',`/solicitudes/${id}/entregar`,'POST',{});ok(x);eq((await call('b',`/solicitudes/${id}/entregar`,'POST',{})).status,409);eq(count('prestamos'),1);let p=one('SELECT * FROM prestamos WHERE id=?',x.data.id);eq(p.vence,masDias(hoy(),7));eq(p.entregado_por,2);eq(one('SELECT estado FROM ejemplares WHERE id=?',p.ejemplar_id).estado,'prestado')
});
caso("CP-07-02","Préstamo presencial reutiliza solicitud",async()=>{
  let s=await request('e',1);let p=await direct(3,1);eq(one('SELECT solicitud_id FROM prestamos WHERE id=?',p).solicitud_id,s);eq(count('solicitudes'),1);eq(count('prestamos'),1)
});
caso("CP-07-03","Fecha y estudiante inactivo",async()=>{
  let s=await request('e',1);await approve(s);
  const fecha=hoy(), copia=one('SELECT ejemplar_id FROM solicitudes WHERE id=?',s).ejemplar_id;
  const disponiblesAntes=(await catalog('LIB-102')).disponibles;
  for(const d of [-1,8,90]){
    const vence=masDias(fecha,d);
    eq((await call('b',`/solicitudes/${s}/entregar`,'POST',{vence})).status,400);
    eq((await call('b','/prestamos/directo','POST',{estudiante_id:4,libro_id:2,vence})).status,400);
    eq(count('prestamos'),0);eq(count('solicitudes'),1);
    eq(one('SELECT estado FROM solicitudes WHERE id=?',s).estado,'aprobada');
    eq(one('SELECT estado FROM ejemplares WHERE id=?',copia).estado,'reservado');
    eq((await catalog('LIB-102')).disponibles,disponiblesAntes);
  }
  db.prepare('UPDATE usuarios SET activo=0 WHERE id=4').run();
  eq((await call('b','/prestamos/directo','POST',{estudiante_id:4,libro_id:2})).status,409);eq(count('prestamos'),0);
  db.prepare('UPDATE usuarios SET activo=1 WHERE id=4').run();
  const vence=masDias(fecha,7);
  const a=ok(await call('b',`/solicitudes/${s}/entregar`,'POST',{vence}));
  const b=ok(await call('b','/prestamos/directo','POST',{estudiante_id:4,libro_id:2,vence}));
  eq(one('SELECT vence FROM prestamos WHERE id=?',a.data.id).vence,vence);
  eq(one('SELECT vence FROM prestamos WHERE id=?',b.data.id).vence,vence);eq(count('prestamos'),2);
});
caso("CP-07-04","Protecciones de copia y alumno",async()=>{
  let p=await direct(3,1);let e=one('SELECT ejemplar_id FROM prestamos WHERE id=?',p).ejemplar_id;eq((await call('b',`/ejemplares/${e}/estado`,'PATCH',{estado:'baja'})).status,409);eq((await call('a','/estudiantes/3/estado','PATCH',{activo:false})).status,409);eq(one('SELECT estado FROM ejemplares WHERE id=?',e).estado,'prestado');eq(one('SELECT devolucion FROM prestamos WHERE id=?',p).devolucion,null)
});
caso("CP-07-05","Cupo en préstamo presencial",async()=>{
  for(const l of [1,2,3])await direct(3,l);eq((await call('b','/prestamos/directo','POST',{estudiante_id:3,libro_id:4})).status,409);eq(count('prestamos'),3)
});
caso("CP-08-01","Devolución en buen estado",async()=>{
  let p=await direct(3,1);eq((await catalog('LIB-101')).disponibles,2);ok(await devolver(p));let a=one('SELECT devolucion,recibido_por FROM prestamos WHERE id=?',p);eq(a.devolucion,hoy());eq(a.recibido_por,2);eq((await catalog('LIB-101')).disponibles,3)
});
caso("CP-08-02","Devolución con mantenimiento",async()=>{
  let p=await direct(3,1);let e=one('SELECT ejemplar_id FROM prestamos WHERE id=?',p).ejemplar_id;ok(await devolver(p,'mantenimiento'));eq(one('SELECT estado FROM ejemplares WHERE id=?',e).estado,'mantenimiento');eq((await catalog('LIB-101')).disponibles,2);let x=await call('a','/reposiciones');ok(x);let cod=one('SELECT codigo FROM ejemplares WHERE id=?',e).codigo;eq(x.data.filas.filter(f=>f.ejemplar_codigo===cod).length,1)
});
caso("CP-08-03","Doble devolución y persistencia",async()=>{
  let p=await direct(3,1);ok(await devolver(p));eq((await devolver(p)).status,409);eq((await catalog('LIB-101')).disponibles,3);let other=new DatabaseSync(dbPath);try{eq(other.prepare('SELECT devolucion FROM prestamos WHERE id=?').get(p).devolucion,hoy())}finally{other.close()}
});
caso("CP-09-01","Cambio de contraseña e invalidación",async()=>{
  ok(await call('e','/cuenta/cambiar-clave','POST',{actual:'12345678',nueva:'Nueva123',confirmar:'Nueva123'}));eq((await call('e','/me')).status,401);eq((await login('000900003','12345678')).status,401);ok(await login('000900003','Nueva123'))
});
caso("CP-09-02","Validaciones independientes de cambio",async()=>{
  for(const d of [{actual:'Incorrect1'},{confirmar:'Otra1234'},{nueva:'Nueva12!',confirmar:'Nueva12!'}])eq((await call('e','/cuenta/cambiar-clave','POST',{actual:'12345678',nueva:'Nueva123',confirmar:'Nueva123',...d})).status,400);ok(await login('000900003','12345678'))
});
caso("CP-09-03","Restablecimiento administrativo",async()=>{
  await call('o','/me');let p='/usuarios/4/restablecer',d={identidad_verificada:true,nueva:'Nueva123',confirmar:'Nueva123'};eq((await call('e',p,'POST',d)).status,403);eq((await call('a',p,'POST',{...d,identidad_verificada:false})).status,400);ok(await call('a',p,'POST',d));eq((await call('o','/me')).status,401);ok(await login('000900004','Nueva123'))
});
caso("CP-10-01","Historial privado",async()=>{
  let p=await direct(3,1);await direct(4,2);let x=await call('e','/historial');ok(x);assert.deepEqual(x.data.map(z=>z.id),[p]);eq((await call('e','/historial?codigo=000900004')).status,403)
});
caso("CP-10-02","Filtro por código y fecha",async()=>{
  let p=await direct(3,1),q=await direct(3,2);await direct(4,3);db.prepare('UPDATE prestamos SET fecha=? WHERE id=?').run(masDias(hoy(),-2),q);let x=await call('b',`/historial?codigo=000900003&desde=${hoy()}&hasta=${hoy()}`);ok(x);assert.deepEqual(x.data.map(z=>z.id),[p]);let y=await call('b','/historial?codigo=000900003&desde=2000-01-01&hasta=2000-01-01');ok(y);eq(y.data.length,0)
});
caso("CP-10-03","Historial después de devolución",async()=>{
  let p=await direct(3,1);ok(await devolver(p));let x=await call('e','/historial');ok(x);eq(x.data.length,1);eq(x.data[0].id,p);eq(x.data[0].estado_actual,'devuelto');eq(x.data[0].devolucion,hoy())
});
caso("CP-11-01","Sanción vigente bloquea nuevas operaciones",async()=>{
  let s=await request('e',1);await sanction(3,hoy());eq((await call('e','/solicitudes','POST',{libro_id:2})).status,409);eq((await call('b',`/solicitudes/${s}/resolver`,'PATCH',{accion:'aprobar'})).status,409);eq((await call('b','/prestamos/directo','POST',{estudiante_id:3,libro_id:2})).status,409);eq(count('prestamos'),0)
});
caso("CP-11-02","Devolución durante sanción",async()=>{
  let p=await direct(3,1);await sanction(3);ok(await devolver(p));let x=await call('e','/mi-estado');ok(x);eq(x.data.sancionado,true)
});
caso("CP-11-03","Corrección por administrador con motivo",async()=>{
  let id=await sanction(3);let p=`/sanciones/${id}/levantar`;eq((await call('b',p,'POST',{motivo:'Devolución verificada'})).status,403);eq((await call('a',p,'POST',{motivo:''})).status,400);ok(await call('a',p,'POST',{motivo:'Devolución verificada'}));eq(one('SELECT responsable_id FROM sanciones_revision WHERE sancion_id=?',id).responsable_id,1);let x=await call('e','/mi-estado');eq(x.data.sancionado,false)
});
caso("CP-11-04","Alerta no crea sanción",async()=>{
  let p=await direct(3,1);setDue(p,-1);let x=await call('b','/alertas/atrasos');ok(x);eq(x.data.total,1);eq(count('sanciones'),0)
});
caso("CP-12-01","Renovación y límite",async()=>{
  let p=await direct(3,1);let x=await call('b',`/prestamos/${p}/renovar`,'POST',{});ok(x);eq(x.data.vence,masDias(hoy(),14));eq((await call('b',`/prestamos/${p}/renovar`,'POST',{})).status,409);eq(count('prestamos'),1);eq(one('SELECT responsable_id FROM renovaciones WHERE prestamo_id=?',p).responsable_id,2)
});
caso("CP-12-02","Demanda de otro estudiante",async()=>{
  let p=await direct(3,1);await request('o',1);let v=one('SELECT vence FROM prestamos WHERE id=?',p).vence;eq((await call('b',`/prestamos/${p}/renovar`,'POST',{})).status,409);eq(one('SELECT vence FROM prestamos WHERE id=?',p).vence,v);eq(count('renovaciones'),0)
});
caso("CP-12-03","Vencimiento y sanción",async()=>{
  let p=await direct(3,1);setDue(p,-1);eq((await call('b',`/prestamos/${p}/renovar`,'POST',{})).status,409);setDue(p,1);await sanction(3);eq((await call('b',`/prestamos/${p}/renovar`,'POST',{})).status,409);eq(count('renovaciones'),0)
});
caso("CP-13-01","Pérdida y bloqueo",async()=>{
  let p=await direct(3,1);let d=await lose(p);eq((await call('b',`/prestamos/${p}/perdida`,'POST',{motivo:'Repetición'})).status,409);eq((await call('e','/solicitudes','POST',{libro_id:2})).status,409);eq(count('perdidas'),1);let x=await call('b','/inventario');eq(x.data.resumen.find(a=>a.libro_id===1).perdido,1)
});
caso("CP-13-02","Recuperación deteriorada y repetición",async()=>{
  let p=await direct(3,1);let id=await lose(p);ok(await call('b',`/perdidas/${id}/recuperar`,'POST',{condicion:'mantenimiento'}));eq((await call('b',`/perdidas/${id}/recuperar`,'POST',{condicion:'bueno'})).status,409);let a=one('SELECT * FROM prestamos WHERE id=?',p);eq(a.devolucion,hoy());eq(one('SELECT estado FROM ejemplares WHERE id=?',a.ejemplar_id).estado,'mantenimiento');assert.ok(one('SELECT resuelta_en FROM perdidas WHERE id=?',id).resuelta_en)
});
caso("CP-13-03","Umbral de detección opcional",async()=>{
  ok(await call('a','/ajustes','PUT',{renovaciones_max:1,perdida_auto:true,perdida_dias:30}));let p=await direct(3,1);setDue(p,-29);let x=await call('b','/perdidas');eq(x.data.length,0);setDue(p,-30);x=await call('b','/perdidas');eq(x.data.length,1);eq(x.data[0].automatica,1);eq((await call('b','/perdidas')).data.length,1)
});
caso("CP-14-01","Alta y permisos del personal",async()=>{
  let d=staff();eq((await call('a','/personal','POST',{...d,codigo:'900001'})).status,400);eq((await call('b','/personal','POST',d)).status,403);ok(await call('a','/personal','POST',d));eq((await call('a','/personal','POST',d)).status,409);let x=await login('000902001','Bibli123');ok(x);eq(x.data.usuario.rol,'bibliotecario')
});
caso("CP-14-02","Editar y desactivar cuenta con sesión",async()=>{
  let d=staff();let x=await call('a','/personal','POST',d);ok(x);let id=x.data.id;let z=await login('000902001','Bibli123');ok(z);sessions.n={cookie:z.cookie.split(';')[0],csrf:z.data.csrf};ok(await call('a',`/personal/${id}`,'PUT',{codigo:'000902002',nombres:'Laura',apellidos:'Flores',correo:'lauraqb@upao.edu.pe',rol:'administrador'}));eq(one('SELECT rol FROM usuarios WHERE id=?',id).rol,'bibliotecario');ok(await call('a',`/personal/${id}/estado`,'PATCH',{activo:false}));eq((await call('n','/me')).status,401);eq(one('SELECT activo FROM usuarios WHERE id=?',id).activo,0)
});
caso("CP-14-03","Último administrador activo",async()=>{
  eq((await call('a','/personal/1/estado','PATCH',{activo:false})).status,409);eq(one('SELECT activo FROM usuarios WHERE id=1').activo,1);ok(await call('a','/me'))
});
caso("CP-15-01","Crear carrera y auditar",async()=>{
  let d={nombre:'Carrera QA',ciclos:14};eq((await call('b','/carreras','POST',d)).status,403);let x=await call('a','/carreras','POST',d);ok(x);eq((await call('a','/carreras','POST',d)).status,409);eq(one('SELECT ciclos_nuevos FROM carreras_cambios WHERE carrera_id=?',x.data.id).ciclos_nuevos,14)
});
caso("CP-15-02","Rango de ciclos y edición protegida",async()=>{
  for(const ciclos of [0,21,2.5])eq((await call('a','/carreras','POST',{nombre:'Carrera QA',ciclos})).status,400);prepararAlumno();eq((await call('a','/carreras/2','PATCH',{nombre:'Medicina Humana',ciclos:10})).status,409);eq(one('SELECT ciclos FROM carreras WHERE id=2').ciclos,14)
});
caso("CP-15-03","Cambiar carrera mediante padrón con ciclo permitido",async()=>{
  await importar('padron_nuevo.xlsx');db.prepare('UPDATE usuarios SET carrera_id=2,ciclo=12 WHERE codigo=?').run('000900050');let antes=one('SELECT carrera_id,ciclo FROM usuarios WHERE codigo=?','000900050');eq((await call('a','/padron/aplicar','POST',{excel:fixture('padron_ciclo_invalido.xlsx'),periodo:'2027-II'})).status,409);assert.deepEqual(one('SELECT carrera_id,ciclo FROM usuarios WHERE codigo=?','000900050'),antes);await importar('padron_nuevo.xlsx','2027-II');let u=one('SELECT carrera_id,ciclo FROM usuarios WHERE codigo=?','000900050');eq(u.carrera_id,1);eq(u.ciclo,6)
});
caso("CP-16-01","Conteo por estado",async()=>{
  await direct(3,1);let s=await request('o',1);await approve(s);let x=await call('b','/inventario');ok(x);let l=x.data.resumen.find(y=>y.libro_id===1);eq(l.total,3);eq(l.disponible,1);eq(l.prestado,1);eq(l.reservado,1);eq(['disponible','prestado','reservado','perdido','mantenimiento','baja'].reduce((n,k)=>n+l[k],0),l.total)
});
caso("CP-16-02","Atraso no duplica y devolución actualiza",async()=>{
  let p=await direct(3,1);setDue(p,-1);let x=await call('b','/inventario');let l=x.data.resumen.find(a=>a.libro_id===1);eq(l.prestado,1);eq(l.total,3);ok(await devolver(p));x=await call('b','/inventario');l=x.data.resumen.find(a=>a.libro_id===1);eq(l.prestado,0);eq(l.disponible,3);eq(l.total,3)
});
caso("CP-16-03","Permisos de inventario",async()=>{
  eq((await call('e','/inventario')).status,403);ok(await call('b','/inventario'))
});
caso("CP-17-01","Ayer, hoy y mañana",async()=>{
  let p=await direct(3,1),q=await direct(3,2),r=await direct(3,3);setDue(p,-1);setDue(q,0);setDue(r,1);let x=await call('b','/vencidos');ok(x);eq(x.data.length,1);eq(x.data[0].id,p);eq(x.data[0].dias_atraso,1)
});
caso("CP-17-02","Devolución elimina vencido",async()=>{
  let p=await direct(3,1);setDue(p,-1);eq((await call('b','/vencidos')).data.length,1);ok(await devolver(p));eq((await call('b','/vencidos')).data.length,0);eq(count('sanciones'),0)
});
caso("CP-17-03","Pérdida distinguida de atraso",async()=>{
  let p=await direct(3,1),q=await direct(3,2);setDue(p,-1);setDue(q,-1);await lose(q);let x=await call('b','/vencidos');ok(x);eq(x.data.length,2);eq(x.data.find(z=>z.id===q).perdida,true);eq(x.data.find(z=>z.id===p).perdida,false);let a=await call('b','/alertas/atrasos');ok(a);eq(a.data.registros.find(z=>z.id===q).perdida,true);eq(a.data.registros.find(z=>z.id===p).perdida,false)
});
caso("CP-18-01","Demanda por libro y fechas",async()=>{
  await request('e',1);await request('o',1);await request('e',2);db.prepare('UPDATE solicitudes SET fecha=? WHERE libro_id=2').run(masDias(hoy(),-2),);for(const r of ['a','b']){let x=ok(await call(r,`/reportes?desde=${hoy()}&hasta=${hoy()}`));eq(x.data.total,2);eq(x.data.datos.length,1);eq(x.data.datos[0].codigo,'LIB-101');eq(x.data.datos[0].solicitudes,2);eq(x.data.datos[0].ejemplares,3);eq(x.data.datos[0].disponibles,3)}let z=ok(await call('a','/reportes'));assert.deepEqual(z.data.datos.map(x=>x.solicitudes),[2,1]);
});
caso("CP-18-02","Rango inválido, vacío y permisos",async()=>{
  for(const r of ['a','b']){eq((await call(r,'/reportes?desde=2026-11-05&hasta=2026-11-01')).status,400);let x=ok(await call(r,'/reportes?desde=2000-01-01&hasta=2000-01-02'));eq(x.data.total,0);eq(x.data.datos.length,0)}eq((await call('e','/reportes')).status,403)
});
caso("CP-18-03","Reposiciones sin duplicados",async()=>{
  let p=await direct(3,1);await lose(p);let q=await direct(4,2);ok(await devolver(q,'mantenimiento'));let e=one('SELECT id FROM ejemplares WHERE codigo=?','LIB-103-001').id;ok(await call('b',`/ejemplares/${e}/estado`,'PATCH',{estado:'baja'}));let x=await call('a','/reposiciones');ok(x);eq(x.data.total,3);eq(new Set(x.data.filas.map(z=>z.ejemplar_codigo)).size,3);assert.match(x.data.nota,/no se genera ninguna compra/);eq((await call('e','/reposiciones')).status,403)
});
caso("CP-19-01","Excel de demanda para ambos perfiles",async()=>{
  let l=await book({titulo:'Álgebra, "Básica"'});await request('e',l);await request('o',l);let x=ok(await call('a',`/reportes?desde=${hoy()}&hasta=${hoy()}`));eq(x.data.total,2);for(const r of ['a','b']){let y=ok(await call(r,`/reportes/xlsx?desde=${hoy()}&hasta=${hoy()}`,'GET',undefined,true));eq(y.data.subarray(0,2).toString(),'PK');let t=y.data.toString('utf8');assert.match(t,/Álgebra, &quot;Básica&quot;/);assert.match(t,/<c r="C2"><v>2<\/v>/);assert.ok(!t.includes('000900003'));}
});
caso("CP-19-02","Excel sin datos personales ni fórmulas",async()=>{
  let l=await book({titulo:'=Texto de prueba'});await request('e',l);eq((await call('e','/reportes/xlsx')).status,403);eq((await http('/reportes/xlsx')).status,401);for(const r of ['a','b']){let y=ok(await call(r,'/reportes/xlsx','GET',undefined,true));let t=y.data.toString('utf8');assert.ok(t.includes('=Texto de prueba'));assert.ok(!/<f[ >]|000900003|000900004|estudiante|contraseña|token|hash/i.test(t));assert.match(t,/t="inlineStr"/)}
});
caso("CP-19-03","Excel sin solicitudes",async()=>{
  for(const r of ['a','b']){let x=ok(await call(r,'/reportes/xlsx?desde=2000-01-01&hasta=2000-01-01','GET',undefined,true));let t=x.data.toString('utf8');assert.ok(t.includes('Solicitudes registradas'));eq((t.match(/<row r=/g)||[]).length,1)}
});
caso("CP-20-01","Indicadores con datos controlados",async()=>{
  let p=await direct(3,1),q=await direct(3,2),r=await direct(3,3),s=await direct(4,4),t=await direct(4,5);setDue(p,-1);ok(await devolver(s));ok(await devolver(t));let x=await call('a',`/indicadores?desde=${hoy()}&hasta=${hoy()}`);ok(x);for(const [k,v] of Object.entries({abiertos:3,vencidos:1,devueltos:2,disponibles:15}))eq(x.data[k],v)
});
caso("CP-20-02","Sin circulación con catálogo existente",async()=>{
  let x=await call('a','/indicadores');ok(x);for(const [k,v] of Object.entries({abiertos:0,vencidos:0,devueltos:0,disponibles:18}))eq(x.data[k],v)
});
caso("CP-20-03","Actualización y período de devolución",async()=>{
  let p=await direct(3,1);db.prepare('UPDATE prestamos SET fecha=? WHERE id=?').run(masDias(hoy(),-2),p);ok(await devolver(p));let x=await call('a',`/indicadores?desde=${hoy()}&hasta=${hoy()}`);ok(x);eq(x.data.devueltos,1);eq(x.data.abiertos,0);eq(x.data.disponibles,18);let r=await call('a',`/reportes?desde=${hoy()}&hasta=${hoy()}`);eq(r.data.total,0)
});

caso("CP-02-07","Padrón completo: vigentes y antiguos",async()=>{
  const antes=one('SELECT id,clave FROM usuarios WHERE codigo=?','000900004');await call('o','/me');const r=ok(await call('a','/padron/aplicar','POST',{excel:fixture('padron_actualizar.xlsx'),periodo:'2027-I',modo:'completo',confirmar_completo:true}));eq(r.data.vigencia.antiguos,1);eq(one('SELECT vigente FROM usuarios WHERE id=4').vigente,0);assert.deepEqual(one('SELECT id,clave FROM usuarios WHERE codigo=?','000900004'),antes);eq((await call('o','/me')).status,401);eq((await login('000900004')).status,401);eq(one('SELECT vigente FROM usuarios WHERE id=3').vigente,1);eq(one('SELECT COUNT(*) n FROM estudiantes_cambios WHERE estudiante_id=4 AND motivo LIKE ?', 'Registro antiguo%').n,1);
});
caso("CP-02-08","Reincorporación sin duplicar ni desbloquear",async()=>{
  const completo=(f,p)=>call('a','/padron/aplicar','POST',{excel:fixture(f),periodo:p,modo:'completo',confirmar_completo:true});const antes=one('SELECT id,clave FROM usuarios WHERE id=4');ok(await completo('padron_actualizar.xlsx','2027-I'));ok(await call('a','/estudiantes/4/estado','PATCH',{activo:false}));const r=ok(await completo('padron_entregado.xlsx','2027-II'));eq(r.data.vigencia.reincorporados,1);eq(one('SELECT vigente FROM usuarios WHERE id=4').vigente,1);eq(one('SELECT activo FROM usuarios WHERE id=4').activo,0);assert.deepEqual(one('SELECT id,clave FROM usuarios WHERE id=4'),antes);eq((await login('000900004')).status,401);
});
caso("CP-02-09","Validación de padrón completo y protección de cargas parciales",async()=>{
  const enviar=(f,p,modo,confirmar_completo)=>call('a','/padron/aplicar','POST',{excel:fixture(f),periodo:p,modo,confirmar_completo});eq((await enviar('padron_actualizar.xlsx','2027-I','completo',false)).status,400);ok(await enviar('padron_entregado.xlsx','2027-II','completo',true));const antes=one('SELECT vigente FROM usuarios WHERE id=4');eq((await enviar('padron_duplicados.xlsx','2027-III','completo',true)).status,409);eq((await enviar('padron_actualizar.xlsx','2027-I','completo',true)).status,409);ok(await enviar('padron_actualizar.xlsx','2027-III','incremental',false));assert.deepEqual(one('SELECT vigente FROM usuarios WHERE id=4'),antes);
});

caso("CP-03-05","Editar y agregar ejemplares",async()=>{
  const datos={codigo:'LIB-QA-EDIT',titulo:'Título original',autores:['Ana Pérez'],categoria:'Ingeniería',cantidad:3};const id=ok(await call('b','/libros','POST',datos)).data.id;const e=one('SELECT id FROM ejemplares WHERE libro_id=? ORDER BY id',id).id;ok(await call('b',`/libros/${id}`,'PUT',{...datos,titulo:'Título revisado'}));ok(await call('b',`/libros/${id}/ejemplares`,'POST',{codigo:'LIB-QA-EDIT-004'}));ok(await call('b',`/ejemplares/${e}`,'PUT',{codigo:'LIB-QA-EDIT-010'}));ok(await call('b',`/ejemplares/${e}/estado`,'PATCH',{estado:'mantenimiento'}));eq(one('SELECT titulo FROM libros WHERE id=?',id).titulo,'Título revisado');eq(one('SELECT COUNT(*) n FROM ejemplares WHERE libro_id=?',id).n,4);eq(one("SELECT COUNT(*) n FROM ejemplares WHERE libro_id=? AND estado='disponible'",id).n,3);eq(one('SELECT codigo FROM ejemplares WHERE id=?',e).codigo,'LIB-QA-EDIT-010');
});
caso("CP-03-06","Rechazar código de libro duplicado",async()=>{
  const datos={codigo:'LIB-QA-DUP',titulo:'Administración QA',autores:['Stephen Robbins'],categoria:'Negocios',anio:2018,cantidad:3};const id=ok(await call('b','/libros','POST',datos)).data.id;const original=one('SELECT * FROM libros WHERE id=?',id);const n=one('SELECT COUNT(*) n FROM ejemplares WHERE libro_id=?',id).n;const r=await call('b','/libros','POST',{...datos,titulo:'Otro título',cantidad:5});eq(r.status,409);eq(r.data.error,'Ya existe un libro con ese código.');eq(one('SELECT COUNT(*) n FROM libros WHERE codigo=?',datos.codigo).n,1);eq(one('SELECT COUNT(*) n FROM ejemplares WHERE libro_id=?',id).n,n);assert.deepEqual(one('SELECT * FROM libros WHERE id=?',id),original);
});
caso("CP-03-07","Rechazar código de ejemplar duplicado",async()=>{
  const id=ok(await call('b','/libros','POST',{codigo:'LIB-QA-DUP2',titulo:'Libro QA',autores:['Ana Pérez'],categoria:'Ingeniería',cantidad:2})).data.id;const r=await call('b',`/libros/${id}/ejemplares`,'POST',{codigo:'LIB-QA-DUP2-001'});eq(r.status,409);eq(r.data.error,'Ese código de ejemplar ya existe.');eq(one('SELECT COUNT(*) n FROM ejemplares WHERE libro_id=?',id).n,2);
});
caso("CP-03-08","Impedir modificaciones no autorizadas del catálogo",async()=>{
  const data={codigo:'LIB-QA-ROL',titulo:'Libro QA',autores:['Ana Pérez'],categoria:'Ingeniería',cantidad:2};const id=ok(await call('b','/libros','POST',data)).data.id;const e=one('SELECT id FROM ejemplares WHERE libro_id=? ORDER BY id',id).id;for(const rol of ['a','e']){for(const [path,m,body] of [['/libros','POST',data],[`/libros/${id}`,'PUT',data],[`/libros/${id}/ejemplares`,'POST',{codigo:'NUEVO'}],[`/ejemplares/${e}`,'PUT',{codigo:'CAMBIO'}],[`/ejemplares/${e}/estado`,'PATCH',{estado:'baja'}],[`/ejemplares/${e}/ubicacion`,'PATCH',{sala:'Sala A',estante:'E',fila:'F'}]])eq((await call(rol,path,m,body)).status,403);}eq(one('SELECT COUNT(*) n FROM ejemplares WHERE libro_id=?',id).n,2);eq(one('SELECT estado FROM ejemplares WHERE id=?',e).estado,'disponible');
});

caso("CP-06-04","Liberar reserva de estudiante antiguo",async()=>{
  const id=await request('o',1);await approve(id);const pendiente=await request('o',2);const copia=one('SELECT ejemplar_id FROM solicitudes WHERE id=?',id).ejemplar_id;const r=ok(await call('a','/padron/aplicar','POST',{excel:fixture('padron_actualizar.xlsx'),periodo:'2027-I',modo:'completo',confirmar_completo:true}));eq(r.data.vigencia.reservas_liberadas,1);eq(r.data.vigencia.solicitudes_canceladas,2);eq(one('SELECT estado FROM solicitudes WHERE id=?',id).estado,'cancelada');eq(one('SELECT estado FROM solicitudes WHERE id=?',pendiente).estado,'cancelada');eq(one('SELECT estado FROM ejemplares WHERE id=?',copia).estado,'disponible');eq((await call('b',`/solicitudes/${id}/entregar`,'POST',{})).status,409);
});
caso("CP-07-06","Conservar préstamo de estudiante antiguo y bloquear nuevas entregas",async()=>{
  const p=await direct(4,1);ok(await call('a','/padron/aplicar','POST',{excel:fixture('padron_actualizar.xlsx'),periodo:'2027-I',modo:'completo',confirmar_completo:true}));eq(one('SELECT devolucion FROM prestamos WHERE id=?',p).devolucion,null);eq((await call('b','/prestamos/directo','POST',{estudiante_id:4,libro_id:2})).status,409);eq((await call('b',`/prestamos/${p}/renovar`,'POST',{})).status,409);eq(one('SELECT COUNT(*) n FROM prestamos WHERE estudiante_id=4').n,1);
});
caso("CP-08-04","Devolver préstamo de estudiante antiguo atrasado y dañado",async()=>{
  const p=await direct(4,1);const e=one('SELECT ejemplar_id FROM prestamos WHERE id=?',p).ejemplar_id;setDue(p,-1);ok(await call('a','/padron/aplicar','POST',{excel:fixture('padron_actualizar.xlsx'),periodo:'2027-I',modo:'completo',confirmar_completo:true}));ok(await devolver(p,'mantenimiento'));const r=one('SELECT devolucion,vence,condicion FROM prestamos WHERE id=?',p);assert.ok(r.devolucion>r.vence);eq(r.condicion,'mantenimiento');eq(one('SELECT estado FROM ejemplares WHERE id=?',e).estado,'mantenimiento');eq((await devolver(p,'mantenimiento')).status,409);
});
