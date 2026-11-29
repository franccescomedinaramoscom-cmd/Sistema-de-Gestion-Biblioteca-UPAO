import {uno,varios,ejecutar} from './db.js';
import {exigir,fechaHora} from './util.js';
export function modoPadron(body){
 const modo=body.modo??'incremental';
 exigir(['incremental','completo'].includes(modo),'Selecciona el tipo de padrón.');
 if(modo==='completo') exigir(body.confirmar_completo===true,'Confirma que el padrón oficial incluye a todos los estudiantes.');
 return modo;
}
const orden=p=>Number(p.slice(0,4))*10+({I:1,II:2,III:3}[p.split('-')[1]]||0);
export function revisarPeriodo(periodo){
 const ultimo=uno("SELECT periodo FROM padron_lotes WHERE modo='completo' ORDER BY id DESC LIMIT 1");
 exigir(!ultimo||orden(periodo)>=orden(ultimo.periodo),'El período es anterior al padrón vigente.',409);
}
export function previsionVigencia(filas,modo){
 const ids=new Set(filas.filter(r=>r.accion!=='error').map(r=>r.codigo));
 const alumnos=varios("SELECT id,codigo,vigente FROM usuarios WHERE rol='estudiante'");
 return {antiguos:modo==='completo'?alumnos.filter(a=>a.vigente&&!ids.has(a.codigo)).length:0,reincorporados:modo==='completo'?alumnos.filter(a=>!a.vigente&&ids.has(a.codigo)).length:0};
}
export function aplicarVigencia(filas,modo,lote,periodo,actor){
 const ids=new Set(filas.map(r=>r.codigo));
 const cambios={antiguos:0,reincorporados:0,reservas_liberadas:0,solicitudes_canceladas:0};
 if(modo!=='completo')return cambios;
 for(const a of varios("SELECT * FROM usuarios WHERE rol='estudiante'")){
   const siguiente=ids.has(a.codigo)?1:0;
   if(a.vigente===siguiente)continue;
   ejecutar('UPDATE usuarios SET vigente=? WHERE id=?',siguiente,a.id);
   ejecutar(`INSERT INTO estudiantes_cambios(estudiante_id,periodo,fuente,lote_id,carrera_anterior,carrera_nueva,ciclo_anterior,ciclo_nuevo,datos_anteriores,datos_nuevos,motivo,modificado_por,fecha) VALUES(?,?,'padron',?,?,?,?,?,?,?,?,?,?)`,a.id,periodo,lote,a.carrera_id,a.carrera_id,a.ciclo,a.ciclo,JSON.stringify({vigente:a.vigente}),JSON.stringify({vigente:siguiente}),siguiente?'Reincorporación al padrón vigente':'Registro antiguo: ausente del padrón completo',actor,fechaHora());
   if(siguiente){cambios.reincorporados++;continue;}
   cambios.antiguos++;ejecutar('DELETE FROM sesiones WHERE usuario_id=?',a.id);
   // Los incrementos HU-02/03/04 aún no tienen solicitudes.
   if(uno("SELECT name FROM sqlite_master WHERE type='table' AND name='solicitudes'")){
     for(const s of varios("SELECT * FROM solicitudes WHERE estudiante_id=? AND estado IN ('pendiente','aprobada')",a.id)){
       if(s.estado==='aprobada'&&s.ejemplar_id){const r=ejecutar("UPDATE ejemplares SET estado='disponible' WHERE id=? AND estado='reservado'",s.ejemplar_id);cambios.reservas_liberadas+=Number(r.changes);}
       ejecutar("UPDATE solicitudes SET estado='cancelada',motivo='Estudiante no vigente según padrón completo',decision_fecha=?,decidido_por=? WHERE id=?",fechaHora(),actor,s.id);cambios.solicitudes_canceladas++;
     }
   }
 }
 return cambios;
}
