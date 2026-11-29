import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';import {join} from 'node:path';
const dir=mkdtempSync(join(tmpdir(),'upao-vigencia-'));process.env.DB_PATH=join(dir,'db.sqlite');
const {db,uno,ejecutar,transaccion}=await import('../server/db.js');
const {datosIniciales}=await import('../server/seed.js');
const {registrarMejoras}=await import('../server/mejoras.js');
transaccion(datosIniciales);
const rutas=new Map(),app={locals:{},get:(p,f)=>rutas.set('GET '+p,f),post:(p,f)=>rutas.set('POST '+p,f),patch:(p,f)=>rutas.set('PATCH '+p,f),put:(p,f)=>rutas.set('PUT '+p,f)};
registrarMejoras(app,(fn,_priv,roles)=>req=>{assert.ok(!roles||roles.includes(req.u.rol));return fn({u:req.u},{},req)});
const u=uno("SELECT * FROM usuarios WHERE rol='administrador'");
const enviar=(f,periodo,modo='completo',confirmar_completo=true)=>rutas.get('POST /api/padron/aplicar')({u,body:{excel:readFileSync(new URL('./fixtures/'+f+'.xlsx',import.meta.url)).toString('base64'),periodo,modo,confirmar_completo}});
const a=()=>uno('SELECT id,clave,activo,vigente FROM usuarios WHERE codigo=?','000900004');
test('AUX-02-02 | Padrón completo conserva registro y audita vigencia; revoca sesión',()=>{
 const antes=a();ejecutar("INSERT INTO sesiones(token,usuario_id,vence) VALUES('qa-token',?,'2099-01-01')",antes.id);
 const s=Number(ejecutar("INSERT INTO solicitudes(estudiante_id,libro_id,ejemplar_id,estado,fecha) VALUES(4,1,1,'aprobada','2026-01-01')").lastInsertRowid);ejecutar("UPDATE ejemplares SET estado='reservado' WHERE id=1");
 const entregada=Number(ejecutar("INSERT INTO solicitudes(estudiante_id,libro_id,ejemplar_id,estado,fecha) VALUES(4,2,4,'entregada','2026-01-01')").lastInsertRowid);ejecutar("UPDATE ejemplares SET estado='prestado' WHERE id=4");ejecutar("INSERT INTO prestamos(solicitud_id,estudiante_id,ejemplar_id,fecha,vence,entregado_por) VALUES(?,4,4,'2026-01-01','2026-01-08',2)",entregada);
 const r=enviar('padron_actualizar','2027-I');assert.equal(r.vigencia.antiguos,1);assert.deepEqual({...a()},{...antes,vigente:0});assert.equal(uno("SELECT COUNT(*) n FROM sesiones WHERE usuario_id=?",antes.id).n,0);assert.equal(uno("SELECT COUNT(*) n FROM estudiantes_cambios WHERE estudiante_id=? AND motivo LIKE 'Registro antiguo%'",antes.id).n,1);
 assert.equal(uno('SELECT estado FROM solicitudes WHERE id=?',s).estado,'cancelada');assert.equal(uno('SELECT estado FROM ejemplares WHERE id=1').estado,'disponible');assert.equal(uno('SELECT estado FROM ejemplares WHERE id=4').estado,'prestado');assert.equal(uno('SELECT devolucion FROM prestamos WHERE solicitud_id=?',entregada).devolucion,null);
});
test('AUX-02-03 | Rechazo atómico y reincorporación sin levantar bloqueo',()=>{
 const antes=a();assert.throws(()=>enviar('padron_duplicados','2027-II'),{status:409});assert.deepEqual(a(),antes);assert.throws(()=>enviar('padron_entregado','2027-II','completo',false),{status:400});
 ejecutar('UPDATE usuarios SET activo=0 WHERE id=?',antes.id);const r=enviar('padron_entregado','2027-II');assert.equal(r.vigencia.reincorporados,1);assert.deepEqual({...a()},{...antes,activo:0,vigente:1});assert.throws(()=>enviar('padron_actualizar','2027-I'),{status:409});
 enviar('padron_actualizar','2027-III','incremental');assert.equal(a().vigente,1);assert.equal(a().activo,0);
});
after(()=>{db.close();rmSync(dir,{recursive:true,force:true})});
