import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const carpeta=mkdtempSync(join(tmpdir(),'biblioteca-retro-'));
process.env.DB_PATH=join(carpeta,'biblioteca.sqlite');
const {uno,varios,ejecutar,transaccion}=await import('../server/db.js');
const {datosIniciales}=await import('../server/seed.js');
const {registrarMejoras}=await import('../server/mejoras.js');
const {leerXLSX}=await import('../server/xlsx_padron.js');
const {hoy,masDias}=await import('../server/util.js');
transaccion(datosIniciales);
const admin=uno("SELECT * FROM usuarios WHERE rol='administrador'");
const biblio=uno("SELECT * FROM usuarios WHERE rol='bibliotecario'");
const est=uno("SELECT * FROM usuarios WHERE rol='estudiante' ORDER BY id LIMIT 1");
const rutas=new Map();
const app={locals:{},post:(p,f)=>rutas.set('POST '+p,f),get:(p,f)=>rutas.set('GET '+p,f),patch:(p,f)=>rutas.set('PATCH '+p,f)};
function ruta(fn,_privada=true,roles=null){return (req,res)=>{if(roles && !roles.includes(req.u.rol)){const e=new Error('Sin permiso');e.status=403;throw e;}return fn({u:req.u},res,req)}}
registrarMejoras(app,ruta);
function invocar(metodo,path,body={},u=admin,params={}){const f=rutas.get(metodo+' '+path);assert.ok(f,'Ruta declarada '+metodo+' '+path);return f({body,params,u},{setHeader(){}})}
const excel=(nombre)=>readFileSync(new URL('./fixtures/'+nombre,import.meta.url)).toString('base64');
const excelBase=excel('padron_nuevo.xlsx');

test('libro inicial de demostración conserva autores separados',()=>{
 const libro=uno("SELECT id FROM libros WHERE codigo='LIB-104'");
 assert.deepEqual(varios('SELECT nombre FROM libro_autores WHERE libro_id=? ORDER BY posicion',libro.id).map(x=>x.nombre),['Stuart Russell','Peter Norvig']);
});
test('XLSX real contiene las seis columnas, códigos y tildes',()=>{
 const rows=leerXLSX(excelBase);
 assert.equal(rows.length,1);
 assert.equal(rows[0].nombres,'María');assert.equal(rows[0].codigo,'000900050');assert.equal(rows[0].ciclo,'6');
});
test('no acepta CSV renombrado ni texto plano por el importador',()=>{
 assert.throws(()=>leerXLSX(Buffer.from('codigo,nombres,apellidos').toString('base64')));
 assert.throws(()=>invocar('POST','/api/padron/vista-previa',{csv:'codigo,nombres',periodo:'2027-I'}));
});
test('vista previa XLSX solo consulta y bloquea permisos de estudiante',()=>{
 const antes=uno('SELECT COUNT(*) AS n FROM usuarios').n;
 const p=invocar('POST','/api/padron/vista-previa',{excel:excelBase,periodo:'2027-I'});
 assert.equal(p.resumen.nuevos,1);assert.equal(uno('SELECT COUNT(*) AS n FROM usuarios').n,antes);
 assert.throws(()=>invocar('POST','/api/padron/vista-previa',{excel:excelBase,periodo:'2027-I'},est),{status:403});
});
test('valida XLSX con códigos duplicados, carrera desconocida y ciclo fuera del máximo',()=>{
 const d=invocar('POST','/api/padron/vista-previa',{excel:excel('padron_duplicados.xlsx'),periodo:'2027-I'});
 assert.ok(d.resumen.errores>=1);
 assert.throws(()=>invocar('POST','/api/padron/aplicar',{excel:excel('padron_duplicados.xlsx'),periodo:'2027-I'}),{status:409});
 const p=invocar('POST','/api/padron/vista-previa',{excel:excel('padron_carrera_inexistente.xlsx'),periodo:'2027-I'});
 assert.equal(p.resumen.errores,1);
 const c=invocar('POST','/api/padron/vista-previa',{excel:excel('padron_ciclo_invalido.xlsx'),periodo:'2027-I'});
 assert.equal(c.resumen.errores,1);
});
test('importa Excel sin confirmación manual, activa padrón y conserva trazabilidad',()=>{
 const r=invocar('POST','/api/padron/aplicar',{excel:excelBase,periodo:'2027-I'});
 assert.equal(r.resumen.nuevos,1);
 const alumno=uno('SELECT * FROM usuarios WHERE codigo=?','000900050');
 assert.equal(alumno.activo,1);assert.notEqual(alumno.clave,'12345678');
 const h=invocar('GET','/api/estudiantes/:id/cambios',{},biblio,{id:alumno.id});
 assert.equal(h[0].periodo,'2027-I');assert.equal(h[0].fuente,'padron');assert.equal(h[0].ciclo_nuevo,6);
 assert.throws(()=>invocar('POST','/api/padron/aplicar',{excel:excelBase,periodo:'2027-I'}),{status:409});
});
test('actualiza desde Excel solo alumno existente sin subir otros de ciclo o desactivarlos',()=>{
 const inicial=uno('SELECT * FROM usuarios WHERE id=?',est.id);
 const archivo=excel('padron_actualizar.xlsx');
 const p=invocar('POST','/api/padron/vista-previa',{excel:archivo,periodo:'2027-II'});
 assert.equal(p.resumen.actualizar,1);
 invocar('POST','/api/padron/aplicar',{excel:archivo,periodo:'2027-II'});
 assert.equal(uno('SELECT ciclo FROM usuarios WHERE id=?',est.id).ciclo,6);
 const otro=uno("SELECT * FROM usuarios WHERE rol='estudiante' AND id<>? AND codigo<>'000900050'",est.id);
 assert.equal(otro.activo,1);
 const h=invocar('GET','/api/estudiantes/:id/cambios',{},biblio,{id:est.id});
 assert.equal(h[0].ciclo_anterior,inicial.ciclo);assert.equal(h[0].ciclo_nuevo,6);
});
test('guarda ubicación exacta y el historial sin alterar otros ejemplares',()=>{
 const e=uno('SELECT * FROM ejemplares ORDER BY id LIMIT 1');
 assert.throws(()=>invocar('PATCH','/api/ejemplares/:id/ubicacion',{sala:'Literatura',estante:'E-2',fila:'F-1'},admin,{id:e.id}),{status:403});
 invocar('PATCH','/api/ejemplares/:id/ubicacion',{sala:'Sala A',estante:'E-2',fila:'F-1'},biblio,{id:e.id});
 assert.equal(uno('SELECT sala FROM ejemplares WHERE id=?',e.id).sala,'Sala A');
 invocar('PATCH','/api/ejemplares/:id/ubicacion',{sala:'Sala B',estante:'E-3',fila:'F-1'},biblio,{id:e.id});
 const h=invocar('GET','/api/ejemplares/:id/ubicaciones',{},biblio,{id:e.id});
 assert.equal(h.length,2);assert.equal(h[0].sala_anterior,'Sala A');assert.equal(h[0].sala_nueva,'Sala B');
});
test('alertas no sancionan automáticamente y reportes no duplican copias',()=>{
 const a=invocar('GET','/api/alertas/atrasos',{},biblio);
 assert.equal(a.total,0);
 const e=uno('SELECT * FROM ejemplares LIMIT 1');
 ejecutar("UPDATE ejemplares SET estado='mantenimiento' WHERE id=?",e.id);
 const r=invocar('GET','/api/reposiciones',{},admin);
 assert.equal(r.total,1);assert.equal(r.filas[0].ejemplar_codigo,e.codigo);
 assert.throws(()=>invocar('GET','/api/reposiciones',{},est),{status:403});
});
test('vencido ayer alerta; vence hoy no; las alertas no crean sanciones',()=>{
 const e1=uno("SELECT id FROM ejemplares WHERE estado='disponible' ORDER BY id LIMIT 1");
 const e2=uno("SELECT id FROM ejemplares WHERE estado='disponible' AND id<>? ORDER BY id LIMIT 1",e1.id);
 const crear=(eid,vence)=>{
  const libro=uno('SELECT libro_id FROM ejemplares WHERE id=?',eid);
  const solicitud=Number(ejecutar("INSERT INTO solicitudes(estudiante_id,libro_id,fecha,estado,ejemplar_id) VALUES(?,?,?,'entregada',?)",est.id,libro.libro_id,masDias(hoy(),-15),eid).lastInsertRowid);
  ejecutar('INSERT INTO prestamos(solicitud_id,estudiante_id,ejemplar_id,fecha,vence,entregado_por) VALUES(?,?,?,?,?,?)',solicitud,est.id,eid,masDias(hoy(),-10),vence,biblio.id);
  ejecutar("UPDATE ejemplares SET estado='prestado' WHERE id=?",eid);
 };
 crear(e1.id,masDias(hoy(),-1));crear(e2.id,hoy());
 const sancionesAntes=uno('SELECT COUNT(*) AS n FROM sanciones').n;
 const alertas=invocar('GET','/api/alertas/atrasos',{},biblio);
 assert.equal(alertas.total,1);assert.equal(alertas.registros[0].dias_atraso,1);
 assert.equal(uno('SELECT COUNT(*) AS n FROM sanciones').n,sancionesAntes);
});
test('administrador corrige una sanción con motivo y conserva historial',()=>{
 const sancion=Number(ejecutar('INSERT INTO sanciones(estudiante_id,motivo,fecha,hasta,creada_por) VALUES(?,?,?,?,?)',est.id,'Demora','2026-10-01','2027-12-01',biblio.id).lastInsertRowid);
 assert.throws(()=>invocar('POST','/api/sanciones/:id/corregir',{motivo:'Libro devuelto pero sin registro'},biblio,{id:sancion}),{status:403});
 assert.throws(()=>invocar('POST','/api/sanciones/:id/corregir',{motivo:'error'},admin,{id:sancion}));
 invocar('POST','/api/sanciones/:id/corregir',{motivo:'El libro sí fue devuelto y no se registró'},admin,{id:sancion});
 assert.ok(uno('SELECT levantada_en FROM sanciones WHERE id=?',sancion).levantada_en);
 assert.equal(uno('SELECT COUNT(*) AS n FROM sanciones_revision WHERE sancion_id=?',sancion).n,1);
});
test('AUX-17-01 | las alertas distinguen pérdida y atraso sin duplicación (aislada)',()=>{
 const p1=uno('SELECT id FROM prestamos WHERE vence<? AND devolucion IS NULL',hoy());
 const p2=uno('SELECT id FROM prestamos WHERE vence=? AND devolucion IS NULL',hoy());
 ejecutar('UPDATE prestamos SET vence=? WHERE id=?',masDias(hoy(),-1),p2.id);
 ejecutar('INSERT INTO perdidas(prestamo_id,motivo,fecha,registrada_por) VALUES(?,?,?,?)',p2.id,'Pérdida de prueba',hoy(),biblio.id);
 const a=invocar('GET','/api/alertas/atrasos',{},biblio);
 assert.equal(a.total,2);assert.equal(new Set(a.registros.map(r=>r.id)).size,2);
 assert.equal(a.registros.find(r=>r.id===p1.id).perdida,false);
 assert.equal(a.registros.find(r=>r.id===p2.id).perdida,true);
});
test.after(async()=>{const {db}=await import('../server/db.js');db.close();rmSync(carpeta,{recursive:true,force:true})});
