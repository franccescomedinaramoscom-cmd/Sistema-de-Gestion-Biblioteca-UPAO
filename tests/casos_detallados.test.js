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

async function errorExacto(p,estado,mensaje){const x=await p;eq(x.status,estado,JSON.stringify(x.data));eq(x.data.error,mensaje);return x;}
caso("CP-01-09", "ID vacío enviado al servidor", async()=>{
 
 await errorExacto(login('', '12345678'),400,"Escribe tu ID de usuario.");
 eq(count("sesiones"),0);
});
caso("CP-01-10", "Contraseña vacía", async()=>{
 
 await errorExacto(login("000900003",""),401,"ID o contraseña incorrectos.");
 eq(count("sesiones"),0);
});
caso("CP-01-11", "ID inexistente", async()=>{
 
 await errorExacto(login("000999999","12345678"),401,"ID o contraseña incorrectos.");
 eq(count("sesiones"),0);
});
caso("CP-01-12", "ID sin ceros iniciales", async()=>{
 
 await errorExacto(login("900003","12345678"),401,"ID o contraseña incorrectos.");
 eq(count("sesiones"),0);
});
caso("CP-01-13", "ID con letras", async()=>{
 
 await errorExacto(login("00090000A","12345678"),401,"ID o contraseña incorrectos.");
 eq(count("sesiones"),0);
});
caso("CP-01-14", "ID numérico en lugar de texto", async()=>{
 
 await errorExacto(login(900003,"12345678"),401,"ID o contraseña incorrectos.");
 eq(count("sesiones"),0);
});
caso("CP-01-15", "Cuenta académica antigua", async()=>{
 db.prepare('UPDATE usuarios SET vigente=0 WHERE id=3').run();
 await errorExacto(login("000900003","12345678"),401,"ID o contraseña incorrectos.");
 eq(count("sesiones"),0);
});
caso("CP-01-16", "Perfil sin sesión", async()=>{
 
 await errorExacto(http('/me'),401,"Tu sesión terminó. Ingresa de nuevo.");
 
});
caso("CP-01-17", "Sesión caducada", async()=>{
 await call('e','/me');db.prepare('UPDATE sesiones SET vence=?').run('2000-01-01T00:00:00Z');
 await errorExacto(call('e','/me'),401,"Tu sesión terminó. Ingresa de nuevo.");
 
});
caso("CP-01-18", "Petición sin token CSRF", async()=>{
 await call('e','/me');
 await errorExacto(http('/logout','POST',{}, {...sessions.e,csrf:''}),403,"Recarga la página e inicia sesión de nuevo.");
 
});
caso("CP-01-19", "Mensaje de bloqueo por exceso de intentos", async()=>{
 for(let i=0;i<12;i++)eq((await login('000999999','Incorrect1')).status,401);
 await errorExacto(login('000900003'),429,"Muchos intentos. Intenta nuevamente en unos minutos.");
 
});
caso("CP-02-10", "Período inválido", async()=>{
 const P={excel:fixture('padron_nuevo.xlsx'),periodo:'2027-I'};
 await errorExacto(call("b","/padron/aplicar","POST",{...P,periodo:'2027-4'}),400,"Usa un período válido como 2027-I.");
 eq(count("padron_lotes"),0);
});
caso("CP-02-11", "Modalidad inválida", async()=>{
 const P={excel:fixture('padron_nuevo.xlsx'),periodo:'2027-I'};
 await errorExacto(call("b","/padron/aplicar","POST",{...P,modo:'otro'}),400,"Selecciona el tipo de padrón.");
 eq(count("padron_lotes"),0);
});
caso("CP-02-12", "Padrón completo sin confirmación", async()=>{
 const P={excel:fixture('padron_nuevo.xlsx'),periodo:'2027-I'};
 await errorExacto(call("b","/padron/aplicar","POST",{...P,modo:'completo'}),400,"Confirma que el padrón oficial incluye a todos los estudiantes.");
 eq(count("padron_lotes"),0);
});
caso("CP-02-13", "Archivo no seleccionado", async()=>{
 const P={excel:fixture('padron_nuevo.xlsx'),periodo:'2027-I'};
 await errorExacto(call("b","/padron/aplicar","POST",{...P,excel:''}),400,"Debes seleccionar un archivo Excel .xlsx válido.");
 eq(count("padron_lotes"),0);
});
caso("CP-02-14", "CSV renombrado como XLSX", async()=>{
 const P={excel:fixture('padron_nuevo.xlsx'),periodo:'2027-I'};
 await errorExacto(call("b","/padron/aplicar","POST",{...P,excel:Buffer.from('codigo,nombres,apellidos,correo,carrera,ciclo').toString('base64')}),400,"Se requiere un archivo Excel .xlsx auténtico, no CSV renombrado.");
 eq(count("padron_lotes"),0);
});
caso("CP-02-15", "XLSX corrupto sin directorio", async()=>{
 const P={excel:fixture('padron_nuevo.xlsx'),periodo:'2027-I'};
 await errorExacto(call("b","/padron/aplicar","POST",{...P,excel:Buffer.concat([Buffer.from('PK'),Buffer.alloc(200)]).toString('base64')}),400,"Excel inválido: no se encontró el directorio del archivo XLSX.");
 eq(count("padron_lotes"),0);
});
caso("CP-02-16", "Importación repetida del mismo período", async()=>{
 const P={excel:fixture('padron_nuevo.xlsx'),periodo:'2027-I'};ok(await call('a','/padron/aplicar','POST',P));
 await errorExacto(call("a","/padron/aplicar","POST",P),409,"Este mismo archivo ya se aplicó para el período indicado.");
 eq(count("padron_lotes"),1);
});
caso("CP-02-17", "Importar período anterior al vigente", async()=>{
 const P={excel:fixture('padron_nuevo.xlsx'),periodo:'2027-I'};ok(await call('a','/padron/aplicar','POST',{...P,periodo:'2027-II',modo:'completo',confirmar_completo:true}));
 await errorExacto(call("a","/padron/aplicar","POST",P),409,"El período es anterior al padrón vigente.");
 eq(count("padron_lotes"),1);
});
caso("CP-02-18", "Alta manual por personal", async()=>{
 
 await errorExacto(call("a","/estudiantes","POST",{}),403,"Registra estudiantes importando el padrón académico.");
 
});
caso("CP-02-19", "Editar estudiante manualmente", async()=>{
 
 await errorExacto(call("a","/estudiantes/3","PUT",{}),403,"Actualiza los datos académicos mediante el padrón.");
 
});
caso("CP-02-20", "Estado de cuenta no booleano", async()=>{
 
 await errorExacto(call("a","/estudiantes/3/estado","PATCH",{activo:'sí'}),400,"El estado debe ser activo o inactivo.");
 
});
caso("CP-02-21", "Cambiar estado de alumno inexistente", async()=>{
 
 await errorExacto(call("a","/estudiantes/999999/estado","PATCH",{activo:false}),404,"Estudiante no encontrado.");
 
});
caso("CP-02-22", "Bloqueo manual con préstamo abierto", async()=>{
 await direct(3,await book());
 await errorExacto(call("a","/estudiantes/3/estado","PATCH",{activo:false}),409,"No puedes desactivar a alguien con un préstamo sin devolver.");
 eq(one("SELECT activo FROM usuarios WHERE id=3").activo,1);
});
caso("CP-03-09", "Código de libro corto", async()=>{
 const n=count("libros"),c=count("ejemplares");
 await errorExacto(call("b","/libros","POST",{...libro(),...{codigo:'X'}}),400,"El código del libro debe tener entre 3 y 30 letras, números o guiones.");
 eq(count("libros"),n);eq(count("ejemplares"),c);
});
caso("CP-03-10", "Código de libro demasiado largo", async()=>{
 const n=count("libros"),c=count("ejemplares");
 await errorExacto(call("b","/libros","POST",{...libro(),...{codigo:'A'.repeat(25)}}),400,"El código del libro no debe pasar de 24 caracteres.");
 eq(count("libros"),n);eq(count("ejemplares"),c);
});
caso("CP-03-11", "Título vacío", async()=>{
 const n=count("libros"),c=count("ejemplares");
 await errorExacto(call("b","/libros","POST",{...libro(),...{titulo:''}}),400,"Revisa el título: debe tener entre 2 y 200 caracteres.");
 eq(count("libros"),n);eq(count("ejemplares"),c);
});
caso("CP-03-12", "Título demasiado largo", async()=>{
 const n=count("libros"),c=count("ejemplares");
 await errorExacto(call("b","/libros","POST",{...libro(),...{titulo:'A'.repeat(201)}}),400,"Revisa el título: debe tener entre 2 y 200 caracteres.");
 eq(count("libros"),n);eq(count("ejemplares"),c);
});
caso("CP-03-13", "Sin autores", async()=>{
 const n=count("libros"),c=count("ejemplares");
 await errorExacto(call("b","/libros","POST",{...libro(),...{autores:[]}}),400,"Ingresa entre 1 y 20 autores.");
 eq(count("libros"),n);eq(count("ejemplares"),c);
});
caso("CP-03-14", "Más de 20 autores", async()=>{
 const n=count("libros"),c=count("ejemplares");
 await errorExacto(call("b","/libros","POST",{...libro(),...{autores:Array.from({length:21},(_,i)=>'Autor '+i)}}),400,"Ingresa entre 1 y 20 autores.");
 eq(count("libros"),n);eq(count("ejemplares"),c);
});
caso("CP-03-15", "Autor vacío", async()=>{
 const n=count("libros"),c=count("ejemplares");
 await errorExacto(call("b","/libros","POST",{...libro(),...{autores:['']}}),400,"Revisa el autor 1: debe tener entre 2 y 120 caracteres.");
 eq(count("libros"),n);eq(count("ejemplares"),c);
});
caso("CP-03-16", "Autores repetidos sin distinguir mayúsculas", async()=>{
 const n=count("libros"),c=count("ejemplares");
 await errorExacto(call("b","/libros","POST",{...libro(),...{autores:['Ana Pérez','ana pérez']}}),400,"No repitas un mismo autor en el libro.");
 eq(count("libros"),n);eq(count("ejemplares"),c);
});
caso("CP-03-17", "Categoría no válida", async()=>{
 const n=count("libros"),c=count("ejemplares");
 await errorExacto(call("b","/libros","POST",{...libro(),...{categoria:'Falsa'}}),400,"Selecciona una categoría válida.");
 eq(count("libros"),n);eq(count("ejemplares"),c);
});
caso("CP-03-18", "Año no entero", async()=>{
 const n=count("libros"),c=count("ejemplares");
 await errorExacto(call("b","/libros","POST",{...libro(),...{anio:2018.5}}),400,"Año: ingresa un número entero.");
 eq(count("libros"),n);eq(count("ejemplares"),c);
});
caso("CP-03-19", "Descripción supera 500 caracteres", async()=>{
 const n=count("libros"),c=count("ejemplares");
 await errorExacto(call("b","/libros","POST",{...libro(),...{descripcion:'X'.repeat(501)}}),400,"Revisa la descripción: debe tener entre 1 y 500 caracteres.");
 eq(count("libros"),n);eq(count("ejemplares"),c);
});
caso("CP-03-20", "Cantidad decimal", async()=>{
 const n=count("libros"),c=count("ejemplares");
 await errorExacto(call("b","/libros","POST",{...libro(),...{cantidad:1.5}}),400,"Cantidad de ejemplares: ingresa un número entero.");
 eq(count("libros"),n);eq(count("ejemplares"),c);
});
caso("CP-03-21", "Cantidad cero", async()=>{
 const n=count("libros"),c=count("ejemplares");
 await errorExacto(call("b","/libros","POST",{...libro(),...{cantidad:0}}),400,"Cantidad de ejemplares: permitido de 1 a 100.");
 eq(count("libros"),n);eq(count("ejemplares"),c);
});
caso("CP-03-22", "Cantidad superior a 100", async()=>{
 const n=count("libros"),c=count("ejemplares");
 await errorExacto(call("b","/libros","POST",{...libro(),...{cantidad:101}}),400,"Cantidad de ejemplares: permitido de 1 a 100.");
 eq(count("libros"),n);eq(count("ejemplares"),c);
});
caso("CP-03-23", "Cantidad negativa", async()=>{
 const n=count("libros"),c=count("ejemplares");
 await errorExacto(call("b","/libros","POST",{...libro(),...{cantidad:-1}}),400,"Cantidad de ejemplares: permitido de 1 a 100.");
 eq(count("libros"),n);eq(count("ejemplares"),c);
});
caso("CP-03-24", "Editar libro con código de otro título", async()=>{
 await book();const id=await book({codigo:'LIB-QA-02'});
 await errorExacto(call("b",`/libros/${id}`,"PUT",libro()),409,"Ya existe otro libro con ese código.");
 eq(one("SELECT codigo FROM libros WHERE id=?",id).codigo,"LIB-QA-02");
});
caso("CP-03-25", "Editar libro inexistente", async()=>{
 
 await errorExacto(call("b","/libros/999999","PUT",libro()),404,"Libro no encontrado.");
 
});
caso("CP-03-26", "Agregar copia a libro inexistente", async()=>{
 
 await errorExacto(call("b","/libros/999999/ejemplares","POST",{codigo:'EJ-999'}),404,"Libro no encontrado.");
 
});
caso("CP-03-27", "Editar código de copia inexistente", async()=>{
 
 await errorExacto(call("b","/ejemplares/999999","PUT",{codigo:'EJ-999'}),404,"Ejemplar no encontrado.");
 
});
caso("CP-03-28", "Cambiar estado de copia inexistente", async()=>{
 
 await errorExacto(call("b","/ejemplares/999999/estado","PATCH",{estado:'baja'}),404,"Ejemplar no encontrado.");
 
});
caso("CP-03-29", "Ubicar copia inexistente", async()=>{
 
 await errorExacto(call("b","/ejemplares/999999/ubicacion","PATCH",{sala:'Sala A',estante:'E',fila:'F'}),404,"Ejemplar no encontrado.");
 
});
caso("CP-03-30", "Código de copia inválido", async()=>{
 const l=await book();const e=one('SELECT id,codigo FROM ejemplares WHERE libro_id=? ORDER BY id',l);
 await errorExacto(call("b",`/libros/${l}/ejemplares`,"POST",{codigo:'mal código'}),400,"El código de ejemplar debe tener entre 3 y 30 letras, números o guiones.");
 
});
caso("CP-03-31", "Agregar copia con código repetido", async()=>{
 const l=await book();const e=one('SELECT id,codigo FROM ejemplares WHERE libro_id=? ORDER BY id',l);
 await errorExacto(call("b",`/libros/${l}/ejemplares`,"POST",{codigo:e.codigo}),409,"Ese código de ejemplar ya existe.");
 
});
caso("CP-03-32", "Estado inválido de ejemplar", async()=>{
 const l=await book();const e=one('SELECT id,codigo FROM ejemplares WHERE libro_id=? ORDER BY id',l);
 await errorExacto(call("b",`/ejemplares/${e.id}/estado`,"PATCH",{estado:'falso'}),400,"Elige un estado válido.");
 
});
caso("CP-03-33", "Sala demasiado corta", async()=>{
 const l=await book();const e=one('SELECT id,codigo FROM ejemplares WHERE libro_id=? ORDER BY id',l);
 await errorExacto(call("b",`/ejemplares/${e.id}/ubicacion`,"PATCH",{sala:'A',estante:'E',fila:'F'}),400,"Revisa sala: debe tener entre 2 y 70 caracteres.");
 
});
caso("CP-03-34", "Estante vacío", async()=>{
 const l=await book();const e=one('SELECT id,codigo FROM ejemplares WHERE libro_id=? ORDER BY id',l);
 await errorExacto(call("b",`/ejemplares/${e.id}/ubicacion`,"PATCH",{sala:'Sala A',estante:'',fila:'F'}),400,"Revisa estante: debe tener entre 1 y 30 caracteres.");
 
});
caso("CP-03-35", "Fila vacía", async()=>{
 const l=await book();const e=one('SELECT id,codigo FROM ejemplares WHERE libro_id=? ORDER BY id',l);
 await errorExacto(call("b",`/ejemplares/${e.id}/ubicacion`,"PATCH",{sala:'Sala A',estante:'E',fila:''}),400,"Revisa fila: debe tener entre 1 y 30 caracteres.");
 
});
caso("CP-03-36", "Editar código de copia reservada", async()=>{
 const l=await book(),s=await request('e',l);await approve(s);const e=one('SELECT ejemplar_id FROM solicitudes WHERE id=?',s).ejemplar_id;
 await errorExacto(call("b",`/ejemplares/${e}`,"PUT",{codigo:'EJ-CAMBIO'}),409,"No se puede modificar el código de una copia prestada o reservada.");
 
});
caso("CP-03-37", "Cambiar estado de copia prestada", async()=>{
 const p=await direct(3,await book());const e=one('SELECT ejemplar_id FROM prestamos WHERE id=?',p).ejemplar_id;
 await errorExacto(call("b",`/ejemplares/${e}/estado`,"PATCH",{estado:'baja'}),409,"No se puede cambiar un ejemplar reservado o prestado.");
 
});
caso("CP-03-38", "Cambiar ubicación de copia dada de baja", async()=>{
 const l=await book();const e=one('SELECT id,codigo FROM ejemplares WHERE libro_id=? ORDER BY id',l);ok(await call('b',`/ejemplares/${e.id}/estado`,'PATCH',{estado:'baja'}));
 await errorExacto(call("b",`/ejemplares/${e.id}/ubicacion`,"PATCH",{sala:'Sala A',estante:'E',fila:'F'}),409,"No se puede modificar la ubicación de un ejemplar dado de baja.");
 
});
caso("CP-03-39", "Guardar ubicación sin cambios", async()=>{
 const l=await book();const e=one('SELECT id,codigo FROM ejemplares WHERE libro_id=? ORDER BY id',l);const d={sala:'Sala A',estante:'E',fila:'F'};const antes=count('ejemplares_ubicaciones');for(let i=0;i<2;i++)ok(await call('b',`/ejemplares/${e.id}/ubicacion`,'PATCH',d));eq(count('ejemplares_ubicaciones'),antes+1);
});
caso("CP-04-04", "Consulta supera 200 caracteres", async()=>{
 
 await errorExacto(call("e",`/libros?buscar=${"X".repeat(201)}`,"GET"),400,"La búsqueda admite hasta 200 caracteres.");
 
});
caso("CP-04-05", "Filtro categoría inexistente", async()=>{
 
 await errorExacto(call("e","/libros?categoria=Falsa","GET"),400,"Selecciona una categoría válida.");
 
});
caso("CP-04-06", "Buscar segundo autor sin acentos", async()=>{
 const id=await book({autores:['Ana Pérez','Luis Rojas']});for(const b of ['ANA PEREZ','Rojas'])eq(ok(await call('e','/libros?buscar='+encodeURIComponent(b))).data.filter(x=>x.id===id).length,1);
});
caso("CP-05-05", "Solicitar libro inexistente", async()=>{
 
 await errorExacto(call("e","/solicitudes","POST",{libro_id:999}),404,"Libro no encontrado.");
 
});
caso("CP-05-06", "Solicitar título sin existencias", async()=>{
 const l=await book({cantidad:1});await direct(4,l);
 await errorExacto(call("e","/solicitudes","POST",{libro_id:l}),409,"No hay ejemplares disponibles para solicitar.");
 
});
caso("CP-05-07", "Solicitud duplicada abierta", async()=>{
 const l=await book();await request('e',l);
 await errorExacto(call("e","/solicitudes","POST",{libro_id:l}),409,"Ya tienes una solicitud abierta de este libro.");
 
});
caso("CP-05-08", "Cancelar solicitud ajena", async()=>{
 const s=await request('e',await book());
 await errorExacto(call("o",`/solicitudes/${s}/cancelar`,"PATCH",{}),404,"Solicitud no encontrada.");
 
});
caso("CP-05-09", "Cancelar solicitud ya cancelada", async()=>{
 const s=await request('e',await book());ok(await call('e',`/solicitudes/${s}/cancelar`,'PATCH',{}));
 await errorExacto(call("e",`/solicitudes/${s}/cancelar`,"PATCH",{}),409,"Ya no se puede cancelar esta solicitud.");
 
});
caso("CP-05-10", "Superar cupo con solicitudes pendientes", async()=>{
 for(let i=0;i<3;i++)await request('e',await book({codigo:'CUP-QA-'+i}));const l=await book({codigo:'CUP-QA-3'});
 await errorExacto(call("e","/solicitudes","POST",{libro_id:l}),409,"Solo puedes tener 3 libros entre préstamos y solicitudes en proceso. Cancela una solicitud o devuelve un libro para pedir otro.");
 
});
caso("CP-06-05", "Resolver solicitud inexistente", async()=>{
 
 await errorExacto(call("b","/solicitudes/999999/resolver","PATCH",{accion:'aprobar'}),404,"Solicitud no encontrada.");
 
});
caso("CP-06-06", "Acción de decisión inválida", async()=>{
 const s=await request('e',await book());
 await errorExacto(call("b",`/solicitudes/${s}/resolver`,"PATCH",{accion:'otra'}),400,"Selecciona aprobar o rechazar.");
 
});
caso("CP-06-07", "Rechazar sin motivo válido", async()=>{
 const s=await request('e',await book());
 await errorExacto(call("b",`/solicitudes/${s}/resolver`,"PATCH",{accion:'rechazar',motivo:''}),400,"Revisa el motivo: debe tener entre 3 y 300 caracteres.");
 
});
caso("CP-06-08", "Resolver solicitud ya aprobada", async()=>{
 const s=await request('e',await book());await approve(s);
 await errorExacto(call("b",`/solicitudes/${s}/resolver`,"PATCH",{accion:'aprobar'}),409,"Esta solicitud ya fue atendida.");
 
});
caso("CP-06-09", "Aprobar cuando se agotó la última copia", async()=>{
 const l=await book({cantidad:1});const a=await request('e',l),s=await request('o',l);await approve(a);
 await errorExacto(call("b",`/solicitudes/${s}/resolver`,"PATCH",{accion:'aprobar'}),409,"Ya no quedan copias disponibles.");
 
});
caso("CP-06-10", "Aprobar solicitud de alumno no vigente", async()=>{
 const s=await request('e',await book());db.prepare('UPDATE usuarios SET vigente=0 WHERE id=3').run();
 await errorExacto(call("b",`/solicitudes/${s}/resolver`,"PATCH",{accion:'aprobar'}),409,"Este estudiante está inactivo o no vigente.");
 
});
caso("CP-07-07", "Entregar solicitud inexistente", async()=>{
 
 await errorExacto(call("b","/solicitudes/999999/entregar","POST",{}),404,"Solicitud no encontrada.");
 
});
caso("CP-07-08", "Entregar sin aprobar", async()=>{
 const s=await request('e',await book());
 await errorExacto(call("b",`/solicitudes/${s}/entregar`,"POST",{}),409,"Primero se debe aprobar la solicitud.");
 
});
caso("CP-07-09", "Entregar a alumno no vigente", async()=>{
 const s=await request('e',await book());await approve(s);db.prepare('UPDATE usuarios SET vigente=0 WHERE id=3').run();
 await errorExacto(call("b",`/solicitudes/${s}/entregar`,"POST",{}),409,"El estudiante está inactivo o no vigente.");
 
});
caso("CP-07-10", "Entregar ejemplar que dejó de estar reservado", async()=>{
 const s=await request('e',await book());await approve(s);db.prepare("UPDATE ejemplares SET estado='disponible' WHERE id=(SELECT ejemplar_id FROM solicitudes WHERE id=?)").run(s);
 await errorExacto(call("b",`/solicitudes/${s}/entregar`,"POST",{}),409,"El ejemplar ya no está reservado.");
 
});
caso("CP-07-11", "Fecha anterior a hoy", async()=>{
 const s=await request('e',await book());await approve(s);
 await errorExacto(call("b",`/solicitudes/${s}/entregar`,"POST",{vence:masDias(hoy(),-1)}),400,"La fecha de devolución debe estar entre hoy y los próximos 7 días.");
 eq(count("prestamos"),0);
});
caso("CP-07-12", "Fecha superior a siete días", async()=>{
 const s=await request('e',await book());await approve(s);
 await errorExacto(call("b",`/solicitudes/${s}/entregar`,"POST",{vence:masDias(hoy(),8)}),400,"La fecha de devolución debe estar entre hoy y los próximos 7 días.");
 eq(count("prestamos"),0);
});
caso("CP-07-13", "Fecha inexistente", async()=>{
 const s=await request('e',await book());await approve(s);
 await errorExacto(call("b",`/solicitudes/${s}/entregar`,"POST",{vence:'2027-02-30'}),400,"La fecha de devolución debe estar entre hoy y los próximos 7 días.");
 eq(count("prestamos"),0);
});
caso("CP-07-14", "Préstamo presencial a estudiante inexistente", async()=>{
 const l=await book();
 await errorExacto(call("b","/prestamos/directo","POST",{estudiante_id:999,libro_id:l}),409,"El estudiante no está activo.");
 
});
caso("CP-07-15", "Préstamo presencial sin copias", async()=>{
 const l=await book({cantidad:1});await direct(4,l);
 await errorExacto(call("b","/prestamos/directo","POST",{estudiante_id:3,libro_id:l}),409,"No queda ningún ejemplar disponible.");
 
});
caso("CP-07-16", "Elegir copia distinta de una reserva", async()=>{
 const l=await book(),s=await request('e',l);await approve(s);const e=one("SELECT id FROM ejemplares WHERE libro_id=? AND estado='disponible' LIMIT 1",l).id;
 await errorExacto(call("b","/prestamos/directo","POST",{estudiante_id:3,libro_id:l,ejemplar_id:e}),409,"La solicitud ya tiene otra copia reservada.");
 
});
caso("CP-07-17", "Préstamo directo al superar tres préstamos", async()=>{
 for(let i=0;i<3;i++)await direct(3,await book({codigo:'PRE-QA-'+i}));const l=await book({codigo:'PRE-QA-3'});
 await errorExacto(call("b","/prestamos/directo","POST",{estudiante_id:3,libro_id:l}),409,"Solo puedes realizar 3 préstamos al mismo tiempo. Devuelve un libro antes de pedir otro.");
 
});
caso("CP-08-05", "Devolver préstamo inexistente", async()=>{
 
 await errorExacto(call("b","/prestamos/999999/devolver","POST",{condicion:'bueno'}),404,"Préstamo no encontrado.");
 
});
caso("CP-08-06", "Condición de devolución inválida", async()=>{
 const p=await direct(3,await book());
 await errorExacto(call("b",`/prestamos/${p}/devolver`,"POST",{condicion:'otra'}),400,"Indica si el libro está bien o necesita mantenimiento.");
 eq(one("SELECT devolucion FROM prestamos WHERE id=?",p).devolucion,null);
});
caso("CP-08-07", "Segunda devolución del mismo préstamo", async()=>{
 const p=await direct(3,await book());ok(await devolver(p));
 await errorExacto(call("b",`/prestamos/${p}/devolver`,"POST",{condicion:'bueno'}),409,"Este préstamo ya fue devuelto.");
 
});
caso("CP-08-08", "Devolver libro con pérdida pendiente", async()=>{
 const p=await direct(3,await book());await lose(p);
 await errorExacto(call("b",`/prestamos/${p}/devolver`,"POST",{condicion:'bueno'}),409,"Primero registra la recuperación de la pérdida.");
 
});
caso("CP-09-05", "Contraseña actual incorrecta", async()=>{
 
 await errorExacto(call("e","/cuenta/cambiar-clave","POST",{actual:'Incorrect1',nueva:'Nueva123',confirmar:'Nueva123'}),400,"La contraseña actual no es correcta.");
 assert.ok(verificar("12345678",one("SELECT clave FROM usuarios WHERE id=3").clave));
});
caso("CP-09-06", "Nueva contraseña corta", async()=>{
 
 await errorExacto(call("e","/cuenta/cambiar-clave","POST",{actual:'12345678',nueva:'Abc1234',confirmar:'Abc1234'}),400,"La contraseña debe tener de 8 a 10 caracteres, solo letras o números (sin espacios ni símbolos).");
 assert.ok(verificar("12345678",one("SELECT clave FROM usuarios WHERE id=3").clave));
});
caso("CP-09-07", "Nueva contraseña con símbolo", async()=>{
 
 await errorExacto(call("e","/cuenta/cambiar-clave","POST",{actual:'12345678',nueva:'Abc1234!',confirmar:'Abc1234!'}),400,"La contraseña debe tener de 8 a 10 caracteres, solo letras o números (sin espacios ni símbolos).");
 assert.ok(verificar("12345678",one("SELECT clave FROM usuarios WHERE id=3").clave));
});
caso("CP-09-08", "Confirmación diferente", async()=>{
 
 await errorExacto(call("e","/cuenta/cambiar-clave","POST",{actual:'12345678',nueva:'Nueva123',confirmar:'Otra1234'}),400,"Las contraseñas nuevas no coinciden.");
 assert.ok(verificar("12345678",one("SELECT clave FROM usuarios WHERE id=3").clave));
});
caso("CP-09-09", "Reutilizar contraseña anterior", async()=>{
 
 await errorExacto(call("e","/cuenta/cambiar-clave","POST",{actual:'12345678',nueva:'12345678',confirmar:'12345678'}),400,"La contraseña nueva debe ser diferente a la anterior.");
 assert.ok(verificar("12345678",one("SELECT clave FROM usuarios WHERE id=3").clave));
});
caso("CP-09-10", "Restablecer cuenta inexistente", async()=>{
 
 await errorExacto(call("a","/usuarios/999999/restablecer","POST",{nueva:'Nueva123',confirmar:'Nueva123',identidad_verificada:true}),404,"No existe esa cuenta.");
 
});
caso("CP-09-11", "Restablecer sin verificar identidad", async()=>{
 
 await errorExacto(call("a","/usuarios/3/restablecer","POST",{nueva:'Nueva123',confirmar:'Nueva123',identidad_verificada:false}),400,"Antes debes comprobar la identidad del usuario.");
 
});
caso("CP-09-12", "Restablecer con confirmación distinta", async()=>{
 
 await errorExacto(call("a","/usuarios/3/restablecer","POST",{nueva:'Nueva123',confirmar:'Otra1234',identidad_verificada:true}),400,"Las contraseñas no coinciden.");
 
});
caso("CP-10-05", "Historial de otra persona", async()=>{
 
 await errorExacto(call("e","/historial?codigo=000900004","GET"),403,"No puedes consultar el historial de otra persona.");
 
});
caso("CP-10-06", "Personal consulta sin código", async()=>{
 
 await errorExacto(call("b","/historial","GET"),400,"Escribe el código del estudiante.");
 
});
caso("CP-10-07", "Historial de estudiante inexistente", async()=>{
 
 await errorExacto(call("b","/historial?codigo=000999999","GET"),404,"No se encontró al estudiante.");
 
});
caso("CP-10-08", "Fecha inicial inválida en /historial", async()=>{
 
 await errorExacto(call("e","/historial?desde=2027-02-30","GET"),400,"Revisa la fecha inicial: usa una fecha válida.");
 
});
caso("CP-10-09", "Fecha final inválida en /historial", async()=>{
 
 await errorExacto(call("e","/historial?hasta=2027-02-30","GET"),400,"Revisa la fecha final: usa una fecha válida.");
 
});
caso("CP-10-10", "Rango de fechas invertido en /historial", async()=>{
 
 await errorExacto(call("e","/historial?desde=2027-02-03&hasta=2027-02-01","GET"),400,"La fecha inicial no puede ser posterior a la final.");
 
});
caso("CP-18-04", "Fecha inicial inválida en /reportes", async()=>{
 
 await errorExacto(call("b","/reportes?desde=2027-02-30","GET"),400,"Revisa la fecha inicial: usa una fecha válida.");
 
});
caso("CP-18-05", "Fecha final inválida en /reportes", async()=>{
 
 await errorExacto(call("b","/reportes?hasta=2027-02-30","GET"),400,"Revisa la fecha final: usa una fecha válida.");
 
});
caso("CP-18-06", "Rango de fechas invertido en /reportes", async()=>{
 
 await errorExacto(call("b","/reportes?desde=2027-02-03&hasta=2027-02-01","GET"),400,"La fecha inicial no puede ser posterior a la final.");
 
});
caso("CP-19-04", "Fecha inicial inválida en /reportes/xlsx", async()=>{
 
 await errorExacto(call("b","/reportes/xlsx?desde=2027-02-30","GET"),400,"Revisa la fecha inicial: usa una fecha válida.");
 
});
caso("CP-19-05", "Fecha final inválida en /reportes/xlsx", async()=>{
 
 await errorExacto(call("b","/reportes/xlsx?hasta=2027-02-30","GET"),400,"Revisa la fecha final: usa una fecha válida.");
 
});
caso("CP-19-06", "Rango de fechas invertido en /reportes/xlsx", async()=>{
 
 await errorExacto(call("b","/reportes/xlsx?desde=2027-02-03&hasta=2027-02-01","GET"),400,"La fecha inicial no puede ser posterior a la final.");
 
});
caso("CP-20-04", "Fecha inicial inválida en /indicadores", async()=>{
 
 await errorExacto(call("a","/indicadores?desde=2027-02-30","GET"),400,"Revisa la fecha inicial: usa una fecha válida.");
 
});
caso("CP-20-05", "Fecha final inválida en /indicadores", async()=>{
 
 await errorExacto(call("a","/indicadores?hasta=2027-02-30","GET"),400,"Revisa la fecha final: usa una fecha válida.");
 
});
caso("CP-20-06", "Rango de fechas invertido en /indicadores", async()=>{
 
 await errorExacto(call("a","/indicadores?desde=2027-02-03&hasta=2027-02-01","GET"),400,"La fecha inicial no puede ser posterior a la final.");
 
});
caso("CP-11-05", "Sancionar estudiante inexistente", async()=>{
 
 await errorExacto(call("b","/sanciones","POST",{estudiante_id:999,motivo:'Atraso',hasta:hoy()}),404,"Estudiante no encontrado.");
 
});
caso("CP-11-06", "Sanción sin motivo", async()=>{
 
 await errorExacto(call("b","/sanciones","POST",{estudiante_id:3,motivo:'',hasta:hoy()}),400,"Revisa el motivo: debe tener entre 3 y 300 caracteres.");
 
});
caso("CP-11-07", "Fecha de sanción inválida", async()=>{
 
 await errorExacto(call("b","/sanciones","POST",{estudiante_id:3,motivo:'Atraso',hasta:'2027-02-30'}),400,"Revisa fecha final: usa una fecha válida.");
 
});
caso("CP-11-08", "Fecha de sanción anterior", async()=>{
 
 await errorExacto(call("b","/sanciones","POST",{estudiante_id:3,motivo:'Atraso',hasta:masDias(hoy(),-1)}),400,"La sanción no puede terminar antes de hoy.");
 
});
caso("CP-11-09", "Sanción vigente duplicada", async()=>{
 await sanction(3);
 await errorExacto(call("b","/sanciones","POST",{estudiante_id:3,motivo:'Otra sanción',hasta:hoy()}),409,"Ya tiene una sanción vigente.");
 
});
caso("CP-11-10", "Solicitud estando sancionado", async()=>{
 const l=await book();await sanction(3);
 await errorExacto(call("e","/solicitudes","POST",{libro_id:l}),409,"El estudiante tiene una sanción vigente.");
 
});
caso("CP-11-11", "Sanción inexistente al levantar", async()=>{
 
 await errorExacto(call("a","/sanciones/999999/levantar","POST",{motivo:'Motivo suficiente'}),404,"Sanción no encontrada.");
 
});
caso("CP-11-12", "Motivo corto de levantamiento", async()=>{
 const s=await sanction(3);
 await errorExacto(call("a",`/sanciones/${s}/levantar`,"POST",{motivo:'abc'}),400,"Revisa motivo del levantamiento: debe tener entre 8 y 400 caracteres.");
 
});
caso("CP-11-13", "Repetir levantamiento", async()=>{
 const s=await sanction(3);ok(await call('a',`/sanciones/${s}/levantar`,'POST',{motivo:'Motivo suficiente'}));
 await errorExacto(call("a",`/sanciones/${s}/levantar`,"POST",{motivo:'Motivo suficiente'}),409,"La sanción ya fue levantada.");
 
});
caso("CP-11-14", "Sanción inexistente al corregir", async()=>{
 
 await errorExacto(call("a","/sanciones/999999/corregir","POST",{motivo:'Motivo suficiente'}),404,"Sanción no encontrada.");
 
});
caso("CP-11-15", "Motivo corto de corrección", async()=>{
 const s=await sanction(3);
 await errorExacto(call("a",`/sanciones/${s}/corregir`,"POST",{motivo:'abc'}),400,"Revisa motivo de la corrección: debe tener entre 8 y 400 caracteres.");
 
});
caso("CP-11-16", "Repetir corrección", async()=>{
 const s=await sanction(3);ok(await call('a',`/sanciones/${s}/corregir`,'POST',{motivo:'Motivo suficiente'}));
 await errorExacto(call("a",`/sanciones/${s}/corregir`,"POST",{motivo:'Motivo suficiente'}),409,"Esta sanción ya fue levantada.");
 
});
caso("CP-12-04", "Renovar préstamo inexistente", async()=>{
 const p=999999;
 await errorExacto(call("b",`/prestamos/${p}/renovar`,"POST",{}),409,"Se necesita un préstamo abierto.");
 
});
caso("CP-12-05", "Renovar préstamo devuelto", async()=>{
 const p=await direct(3,await book());ok(await devolver(p));
 await errorExacto(call("b",`/prestamos/${p}/renovar`,"POST",{}),409,"Se necesita un préstamo abierto.");
 
});
caso("CP-12-06", "Renovar préstamo vencido", async()=>{
 const p=await direct(3,await book());setDue(p,-1);
 await errorExacto(call("b",`/prestamos/${p}/renovar`,"POST",{}),409,"No se puede renovar un préstamo vencido.");
 
});
caso("CP-12-07", "Renovar préstamo de alumno antiguo", async()=>{
 const p=await direct(3,await book());db.prepare('UPDATE usuarios SET vigente=0 WHERE id=3').run();
 await errorExacto(call("b",`/prestamos/${p}/renovar`,"POST",{}),409,"El estudiante está inactivo o no vigente.");
 
});
caso("CP-12-08", "Renovar con otro alumno esperando", async()=>{
 const l=await book(),p=await direct(3,l);await request('o',l);
 await errorExacto(call("b",`/prestamos/${p}/renovar`,"POST",{}),409,"Otro estudiante está esperando ese libro.");
 
});
caso("CP-12-09", "Renovar por encima del límite", async()=>{
 const p=await direct(3,await book());ok(await call('b',`/prestamos/${p}/renovar`,'POST',{}));
 await errorExacto(call("b",`/prestamos/${p}/renovar`,"POST",{}),409,"Este préstamo ya llegó al límite de renovaciones.");
 
});
caso("CP-13-04", "Registrar pérdida de préstamo cerrado", async()=>{
 const p=await direct(3,await book());ok(await devolver(p));
 await errorExacto(call("b",`/prestamos/${p}/perdida`,"POST",{motivo:'Libro extraviado'}),409,"Se necesita un préstamo abierto.");
 
});
caso("CP-13-05", "Registrar pérdida duplicada", async()=>{
 const p=await direct(3,await book());await lose(p);
 await errorExacto(call("b",`/prestamos/${p}/perdida`,"POST",{motivo:'Libro extraviado'}),409,"Ya existe una incidencia de pérdida.");
 
});
caso("CP-13-06", "Pérdida sin motivo", async()=>{
 const p=await direct(3,await book());
 await errorExacto(call("b",`/prestamos/${p}/perdida`,"POST",{motivo:''}),400,"Revisa el motivo: debe tener entre 3 y 300 caracteres.");
 
});
caso("CP-13-07", "Recuperar pérdida inexistente", async()=>{
 
 await errorExacto(call("b","/perdidas/999999/recuperar","POST",{condicion:'bueno'}),409,"No existe una pérdida pendiente.");
 
});
caso("CP-13-08", "Recuperación con condición inválida", async()=>{
 const d=await lose(await direct(3,await book()));
 await errorExacto(call("b",`/perdidas/${d}/recuperar`,"POST",{condicion:'otra'}),400,"Indica el estado del ejemplar.");
 
});
caso("CP-13-09", "Solicitud con pérdida no resuelta", async()=>{
 await lose(await direct(3,await book()));const l=await book({codigo:'LIB-QA-02'});
 await errorExacto(call("e","/solicitudes","POST",{libro_id:l}),409,"El estudiante tiene una pérdida de libro sin resolver.");
 
});
caso("CP-14-04", "Nombres vacíos", async()=>{
 
 await errorExacto(call("a","/personal","POST",{...staff(),...{nombres:''}}),400,"Revisa los nombres: debe tener entre 2 y 80 caracteres.");
 
});
caso("CP-14-05", "Apellidos vacíos", async()=>{
 
 await errorExacto(call("a","/personal","POST",{...staff(),...{apellidos:''}}),400,"Revisa los apellidos: debe tener entre 2 y 80 caracteres.");
 
});
caso("CP-14-06", "ID inválido", async()=>{
 
 await errorExacto(call("a","/personal","POST",{...staff(),...{codigo:'900001'}}),400,"El ID debe tener 9 dígitos y comenzar con 000.");
 
});
caso("CP-14-07", "Correo no institucional", async()=>{
 
 await errorExacto(call("a","/personal","POST",{...staff(),...{correo:'laura@example.invalid'}}),400,"Usa un correo institucional @upao.edu.pe.");
 
});
caso("CP-14-08", "Rol de estudiante no permitido", async()=>{
 
 await errorExacto(call("a","/personal","POST",{...staff(),...{rol:'estudiante'}}),400,"Elige un rol del personal.");
 
});
caso("CP-14-09", "Confirmación de clave distinta", async()=>{
 
 await errorExacto(call("a","/personal","POST",{...staff(),...{confirmar:'Otra1234'}}),400,"Las contraseñas no coinciden.");
 
});
caso("CP-14-10", "Código del personal duplicado", async()=>{
 
 await errorExacto(call("a","/personal","POST",{...staff(),codigo:'000900001'}),409,"El correo o código ya está registrado.");
 
});
caso("CP-14-11", "Editar cuenta inexistente", async()=>{
 
 await errorExacto(call("a","/personal/999999","PUT",staff()),404,"Cuenta no encontrada.");
 
});
caso("CP-14-12", "Estado de personal inválido", async()=>{
 
 await errorExacto(call("a","/personal/2/estado","PATCH",{activo:'no'}),400,"Indica el estado activo o inactivo.");
 
});
caso("CP-14-13", "Desactivar último administrador", async()=>{
 
 await errorExacto(call("a","/personal/1/estado","PATCH",{activo:false}),409,"No se puede desactivar al último administrador.");
 
});
caso("CP-15-04", "Nombre demasiado corto", async()=>{
 
 await errorExacto(call("a","/carreras","POST",{nombre:'A',ciclos:10}),400,"Revisa el nombre de la carrera: debe tener entre 3 y 120 caracteres.");
 
});
caso("CP-15-05", "Ciclos decimales", async()=>{
 
 await errorExacto(call("a","/carreras","POST",{nombre:'Carrera QA',ciclos:2.5}),400,"Ciclos: ingresa un número entero.");
 
});
caso("CP-15-06", "Cero ciclos", async()=>{
 
 await errorExacto(call("a","/carreras","POST",{nombre:'Carrera QA',ciclos:0}),400,"Ciclos: permitido de 1 a 20.");
 
});
caso("CP-15-07", "Más de veinte ciclos", async()=>{
 
 await errorExacto(call("a","/carreras","POST",{nombre:'Carrera QA',ciclos:21}),400,"Ciclos: permitido de 1 a 20.");
 
});
caso("CP-15-08", "Carrera duplicada", async()=>{
 ok(await call('a','/carreras','POST',{nombre:'Carrera QA',ciclos:10}));
 await errorExacto(call("a","/carreras","POST",{nombre:'carrera qa',ciclos:10}),409,"La carrera ya existe.");
 
});
caso("CP-15-09", "Editar carrera inexistente", async()=>{
 
 await errorExacto(call("a","/carreras/999999","PATCH",{nombre:'Carrera QA',ciclos:10}),404,"Carrera no encontrada.");
 
});
caso("CP-15-10", "Guardar carrera sin modificaciones", async()=>{
 const d={nombre:'Carrera QA',ciclos:10};const id=ok(await call('a','/carreras','POST',d)).data.id;const n=count('carreras_cambios');eq(ok(await call('a',`/carreras/${id}`,'PATCH',d)).data.sinCambios,true);eq(count('carreras_cambios'),n);
});
caso("CP-02-23", "Acceso no autorizado a /padron/lotes", async()=>{
 
 await errorExacto(call("e","/padron/lotes","GET"),403,"No tienes permiso para hacer eso.");
 
});
caso("CP-06-11", "Acceso no autorizado a /solicitudes/999999/resolver", async()=>{
 
 await errorExacto(call("e","/solicitudes/999999/resolver","PATCH",{}),403,"No tienes permiso para hacer eso.");
 
});
caso("CP-07-18", "Acceso no autorizado a /prestamos", async()=>{
 
 await errorExacto(call("e","/prestamos","GET"),403,"No tienes permiso para hacer eso.");
 
});
caso("CP-08-09", "Acceso no autorizado a /prestamos/999999/devolver", async()=>{
 
 await errorExacto(call("e","/prestamos/999999/devolver","POST",{}),403,"No tienes permiso para hacer eso.");
 
});
caso("CP-11-17", "Acceso no autorizado a /sanciones", async()=>{
 
 await errorExacto(call("e","/sanciones","GET"),403,"No tienes permiso para hacer eso.");
 
});
caso("CP-12-10", "Acceso no autorizado a /renovaciones", async()=>{
 
 await errorExacto(call("e","/renovaciones","GET"),403,"No tienes permiso para hacer eso.");
 
});
caso("CP-13-10", "Acceso no autorizado a /perdidas", async()=>{
 
 await errorExacto(call("e","/perdidas","GET"),403,"No tienes permiso para hacer eso.");
 
});
caso("CP-14-14", "Acceso no autorizado a /personal", async()=>{
 
 await errorExacto(call("e","/personal","GET"),403,"No tienes permiso para hacer eso.");
 
});
caso("CP-15-11", "Acceso no autorizado a /carreras/gestion", async()=>{
 
 await errorExacto(call("e","/carreras/gestion","GET"),403,"No tienes permiso para hacer eso.");
 
});
caso("CP-16-04", "Acceso no autorizado a /inventario", async()=>{
 
 await errorExacto(call("e","/inventario","GET"),403,"No tienes permiso para hacer eso.");
 
});
caso("CP-17-04", "Acceso no autorizado a /vencidos", async()=>{
 
 await errorExacto(call("e","/vencidos","GET"),403,"No tienes permiso para hacer eso.");
 
});
caso("CP-18-07", "Acceso no autorizado a /reportes", async()=>{
 
 await errorExacto(call("e","/reportes","GET"),403,"No tienes permiso para hacer eso.");
 
});
caso("CP-19-07", "Acceso no autorizado a /reportes/xlsx", async()=>{
 
 await errorExacto(call("e","/reportes/xlsx","GET"),403,"No tienes permiso para hacer eso.");
 
});
caso("CP-20-07", "Acceso no autorizado a /indicadores", async()=>{
 
 await errorExacto(call("e","/indicadores","GET"),403,"No tienes permiso para hacer eso.");
 
});
caso("CP-12-11", "Máximo de renovaciones negativo", async()=>{
 
 await errorExacto(call("a","/ajustes","PUT",{renovaciones_max:-1,perdida_dias:30,perdida_auto:false}),400,"Renovaciones: permitido de 0 a 5.");
 
});
caso("CP-12-12", "Máximo de renovaciones superior a cinco", async()=>{
 
 await errorExacto(call("a","/ajustes","PUT",{renovaciones_max:6,perdida_dias:30,perdida_auto:false}),400,"Renovaciones: permitido de 0 a 5.");
 
});
caso("CP-13-11", "Días para pérdida igual a cero", async()=>{
 
 await errorExacto(call("a","/ajustes","PUT",{renovaciones_max:1,perdida_dias:0,perdida_auto:false}),400,"Días: permitido de 1 a 365.");
 
});
caso("CP-13-12", "Días para pérdida superior a 365", async()=>{
 
 await errorExacto(call("a","/ajustes","PUT",{renovaciones_max:1,perdida_dias:366,perdida_auto:false}),400,"Días: permitido de 1 a 365.");
 
});
caso("CP-13-13", "Detección de pérdida no booleana", async()=>{
 
 await errorExacto(call("a","/ajustes","PUT",{renovaciones_max:1,perdida_dias:30,perdida_auto:'sí'}),400,"Selecciona si se activará la detección.");
 
});
caso("CP-16-05", "Inventario de un libro con baja y mantenimiento", async()=>{
 const l=await book();const es=db.prepare('SELECT id FROM ejemplares WHERE libro_id=? ORDER BY id').all(l);for(const [i,estado] of ['baja','mantenimiento'].entries())ok(await call('b',`/ejemplares/${es[i].id}/estado`,'PATCH',{estado}));const r=ok(await call('b','/inventario')).data.resumen.find(x=>x.libro_id===l);eq(r.total,3);eq(r.disponible,1);eq(r.baja,1);eq(r.mantenimiento,1);
});
caso("CP-17-05", "Vencimiento de hoy no es atraso", async()=>{
 const p=await direct(3,await book());setDue(p,0);assert.ok(!ok(await call('b','/vencidos')).data.some(x=>x.id===p));
});
caso("CP-18-08", "Reporte de rango sin solicitudes", async()=>{
 const r=ok(await call('b','/reportes?desde=2000-01-01&hasta=2000-01-02')).data;eq(r.total,0);assert.deepEqual(r.datos,[]);
});
caso("CP-19-08", "Exportar Excel sin resultados", async()=>{
 const r=ok(await call('b','/reportes/xlsx?desde=2000-01-01&hasta=2000-01-02','GET',undefined,true));eq(r.data.subarray(0,2).toString(),'PK');
});
caso("CP-20-08", "Indicadores: vencido forma parte de abiertos", async()=>{
 const p=await direct(3,await book());setDue(p,-1);const r=ok(await call('a','/indicadores')).data;eq(r.abiertos,1);eq(r.vencidos,1);eq(r.nota,'Los vencidos están incluidos en los préstamos abiertos.');
});

caso("CP-02-24", "Fila con ID sin prefijo", async()=>{
 const d={excel:fixture("padron_id_invalido.xlsx"),periodo:"2027-I"};const n=count("usuarios");const v=ok(await call("a","/padron/vista-previa","POST",d)).data;eq(v.resumen.errores,1);await errorExacto(call("a","/padron/aplicar","POST",d),409,"No se importó ningún estudiante. Corrige 1 fila(s): Fila 2: El ID debe tener 9 dígitos y comenzar con 000.");eq(count("usuarios"),n);eq(count("padron_lotes"),0);
});
caso("CP-02-25", "Fila con carrera inexistente", async()=>{
 const d={excel:fixture("padron_carrera_inexistente.xlsx"),periodo:"2027-I"};const n=count("usuarios");const v=ok(await call("a","/padron/vista-previa","POST",d)).data;eq(v.resumen.errores,1);await errorExacto(call("a","/padron/aplicar","POST",d),409,"No se importó ningún estudiante. Corrige 1 fila(s): Fila 2: La carrera «Otra Carrera» no existe en el catálogo.");eq(count("usuarios"),n);eq(count("padron_lotes"),0);
});
caso("CP-02-26", "Fila con ciclo fuera de rango", async()=>{
 const d={excel:fixture("padron_ciclo_invalido.xlsx"),periodo:"2027-I"};const n=count("usuarios");const v=ok(await call("a","/padron/vista-previa","POST",d)).data;eq(v.resumen.errores,1);await errorExacto(call("a","/padron/aplicar","POST",d),409,"No se importó ningún estudiante. Corrige 1 fila(s): Fila 2: Ciclo: permitido de 1 a 10.");eq(count("usuarios"),n);eq(count("padron_lotes"),0);
});
caso("CP-02-27", "Código y correo repetidos en archivo", async()=>{
 const d={excel:fixture("padron_duplicados.xlsx"),periodo:"2027-I"};const n=count("usuarios");const v=ok(await call("a","/padron/vista-previa","POST",d)).data;eq(v.resumen.errores,1);await errorExacto(call("a","/padron/aplicar","POST",d),409,"No se importó ningún estudiante. Corrige 1 fila(s): Fila 3: Código repetido en el archivo.; Correo repetido en el archivo.");eq(count("usuarios"),n);eq(count("padron_lotes"),0);
});
caso("CP-02-28", "Hoja Padron ausente", async()=>{
 await errorExacto(call("a","/padron/aplicar","POST",{excel:fixture("padron_sin_hoja.xlsx"),periodo:"2027-I"}),400,"El Excel debe contener una hoja llamada Padron (sin tilde).");eq(count("padron_lotes"),0);
});
caso("CP-02-29", "Cabecera código incorrecta", async()=>{
 await errorExacto(call("a","/padron/aplicar","POST",{excel:fixture("padron_cabecera_incorrecta.xlsx"),periodo:"2027-I"}),400,"En A1 debe decir «codigo». Revisa las 6 cabeceras del Excel.");eq(count("padron_lotes"),0);
});
caso("CP-02-30", "Archivo sin estudiantes", async()=>{
 await errorExacto(call("a","/padron/aplicar","POST",{excel:fixture("padron_sin_alumnos.xlsx"),periodo:"2027-I"}),400,"El Excel necesita cabeceras en la fila 1 y al menos un estudiante.");eq(count("padron_lotes"),0);
});
caso("CP-02-31", "Archivo con fórmula en F2", async()=>{
 await errorExacto(call("a","/padron/aplicar","POST",{excel:fixture("padron_formula.xlsx"),periodo:"2027-I"}),400,"Fila 2: el padrón no debe contener fórmulas. Copia sus valores antes de importarlo.");eq(count("padron_lotes"),0);
});
caso("CP-02-32", "Correo externo de estudiante", async()=>{
 await errorExacto(call("a","/padron/aplicar","POST",{excel:fixture("padron_correo_externo.xlsx"),periodo:"2027-I"}),409,"No se importó ningún estudiante. Corrige 1 fila(s): Fila 2: Usa un correo institucional @upao.edu.pe.");eq(count("padron_lotes"),0);
});
caso("CP-02-33", "Correo institucional con prefijo incorrecto", async()=>{
 await errorExacto(call("a","/padron/aplicar","POST",{excel:fixture("padron_correo_inconsistente.xlsx"),periodo:"2027-I"}),409,"No se importó ningún estudiante. Corrige 1 fila(s): Fila 2: El correo no coincide con el formato configurado: mquisper + número + @upao.edu.pe. Ingresa el correo que la UPAO le asignó realmente.");eq(count("padron_lotes"),0);
});
caso("CP-02-34", "Estudiante sin segundo apellido", async()=>{
 await errorExacto(call("a","/padron/aplicar","POST",{excel:fixture("padron_apellido_unico.xlsx"),periodo:"2027-I"}),409,"No se importó ningún estudiante. Corrige 1 fila(s): Fila 2: Ingresa ambos apellidos del estudiante para comprobar el formato del correo institucional.");eq(count("padron_lotes"),0);
});

caso("CP-11-18", "Permiso específico /alertas/atrasos", async()=>{await errorExacto(call("e","/alertas/atrasos"),403,"No tienes permiso para hacer eso.");});
caso("CP-16-07", "Permiso específico /reposiciones", async()=>{await errorExacto(call("b","/reposiciones"),403,"No tienes permiso para hacer eso.");});
caso("CP-16-08", "Permiso específico /reposiciones/csv", async()=>{await errorExacto(call("b","/reposiciones/csv"),403,"No tienes permiso para hacer eso.");});
caso("CP-09-15", "Permiso específico /usuarios/recuperacion", async()=>{await errorExacto(call("b","/usuarios/recuperacion"),403,"No tienes permiso para hacer eso.");});
caso("CP-15-12", "Permiso específico /carreras/historial", async()=>{await errorExacto(call("b","/carreras/historial"),403,"No tienes permiso para hacer eso.");});
caso("CP-20-10", "Permiso específico /indicadores", async()=>{await errorExacto(call("b","/indicadores"),403,"No tienes permiso para hacer eso.");});
caso("CP-11-19", "Alerta de atraso no crea sanción", async()=>{const p=await direct(3,await book());setDue(p,-1);const r=ok(await call('b','/alertas/atrasos')).data;eq(r.total,1);eq(r.nota,'El atraso es una alerta, no una sanción automática. Verifica las devoluciones antes de sancionar.');eq(count('sanciones'),0);});
caso("CP-16-09", "Reporte de reposición por mantenimiento", async()=>{const p=await direct(3,await book());ok(await devolver(p,'mantenimiento'));const r=ok(await call('a','/reposiciones')).data;eq(r.total,1);eq(r.filas[0].motivo,'deteriorado/mantenimiento');eq(r.nota,'Candidatos para revisión de reposición; no se genera ninguna compra automáticamente.');});
caso("CP-15-13", "Reducción de ciclos por debajo de alumno registrado", async()=>{await errorExacto(call('a','/carreras/1','PATCH',{nombre:'Ingeniería de Sistemas e Inteligencia Artificial',ciclos:4}),409,'Hay estudiantes en el ciclo 5. No puedes reducir el límite a 4.');});
caso("CP-11-20", "Corrección de sanción: nota exacta", async()=>{const s=await sanction(3);const r=ok(await call('a',`/sanciones/${s}/corregir`,'POST',{motivo:'Error de registro'})).data;eq(r.nota,'Sanción levantada; se conserva su historial y el motivo de la corrección.');eq(count('sanciones_revision'),1);});
