import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const dir=mkdtempSync(join(tmpdir(),'upao-demanda-'));
process.env.DB_PATH=join(dir,'qa.sqlite');
const {db,transaccion}=await import('../server/db.js');
const {datosIniciales}=await import('../server/seed.js');
const {consultarDemanda}=await import('../server/demanda.js');
const {excelDemanda}=await import('../server/xlsx_demanda.js');
const {registrarAvanzado}=await import('../server/avanzado.js');
transaccion(datosIniciales);
const insertar=db.prepare('INSERT INTO solicitudes(estudiante_id,libro_id,estado,fecha) VALUES(?,?,?,?)');
insertar.run(3,1,'cancelada','2026-11-25T12:00:00');insertar.run(4,1,'pendiente','2026-11-25T13:00:00');insertar.run(3,2,'entregada','2026-11-24T10:00:00');
const rutas=new Map();const app={get:(p,f)=>rutas.set(p,f),post(){},patch(){},put(){}};
registrarAvanzado(app,(fn,_auth,roles)=>({fn,roles}));
test('La demanda agrupa por libro, incluye extremos del rango y no multiplica por ejemplares',()=>{
 const r=consultarDemanda('2026-11-25','2026-11-25');assert.equal(r.length,1);assert.equal(r[0].solicitudes,2);assert.equal(r[0].ejemplares,3);assert.equal(r[0].disponibles,3);assert.deepEqual(consultarDemanda().map(x=>x.solicitudes),[2,1]);assert.equal(consultarDemanda()[1].entregadas,1);
});
test('Las rutas de reporte y Excel se limitan a ambos perfiles de personal',()=>{
 for(const p of ['/api/reportes','/api/reportes/xlsx'])assert.deepEqual(rutas.get(p).roles.sort(),['administrador','bibliotecario']);assert.equal(rutas.has('/api/reportes/csv'),false);
 const r=rutas.get('/api/reportes').fn({}, {}, {query:{desde:'2026-11-25',hasta:'2026-11-25'}});assert.equal(r.total,2);assert.deepEqual(Object.keys(r.datos[0]),['codigo','titulo','solicitudes','entregadas','ejemplares','disponibles']);assert.throws(()=>rutas.get('/api/reportes').fn({}, {}, {query:{desde:'2026-11-26',hasta:'2026-11-25'}}));
});
test('El XLSX exporta solo columnas de demanda, números, texto seguro y encabezados sin resultados',()=>{
 const headers={};let body;const res={setHeader(k,v){headers[k]=v},send(v){body=v}};
 rutas.get('/api/reportes/xlsx').fn({},res,{query:{}});assert.match(headers['Content-Type'],/spreadsheetml/);assert.equal(body.subarray(0,2).toString(),'PK');assert.ok(!/000900003|estudiante|contraseña/i.test(body.toString('utf8')));
 const t=excelDemanda([{codigo:'LIB-X',titulo:'=A1 & "Álgebra"',solicitudes:2,entregadas:0,ejemplares:3,disponibles:1}]).toString('utf8');assert.match(t,/t="inlineStr"/);assert.match(t,/=A1 &amp; &quot;Álgebra&quot;/);assert.match(t,/<c r="C2"><v>2<\/v>/);assert.ok(!/<f[ >]/.test(t));assert.equal((excelDemanda([]).toString().match(/<row r=/g)||[]).length,1);
});
import {after} from 'node:test';after(()=>{db.close();rmSync(dir,{recursive:true,force:true})});
