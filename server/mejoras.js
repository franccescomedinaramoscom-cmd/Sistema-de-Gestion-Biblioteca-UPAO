import {modoPadron,revisarPeriodo,previsionVigencia,aplicarVigencia} from './vigencia.js';
import {createHash,randomBytes} from 'node:crypto';
import {uno,varios,ejecutar,transaccion} from './db.js';
import {leerXLSX} from './xlsx_padron.js';
import {exigir,correo,correoEstudiante,idUsuario,texto,entero,cifrar,fechaHora,hoy} from './util.js';

const personal=['administrador','bibliotecario'];
const admin=['administrador'];
const checksum=s=>createHash('sha256').update(s).digest('hex');
// Padrón exclusivo Excel XLSX; la lectura ocurre en xlsx_padron.js.
function validarPeriodo(v){const s=String(v||'').trim().toUpperCase();exigir(/^20\d{2}-(I|II|III)$/.test(s),'Usa un período válido como 2027-I.');return s;}
const normalizar=s=>String(s||'').trim().toLocaleLowerCase('es');
function analizarPadron(excelBase64,periodo){
  const rows=leerXLSX(excelBase64), repetidos=new Set(), correos=new Set();
  const carreras=varios('SELECT * FROM carreras');
  const resultado=rows.map((raw,index)=>{
    const linea=raw.__fila??index+2, problemas=[]; let cod,nombres,apellidos,mail,carrera,ciclo;
    try {cod=idUsuario(raw.codigo);nombres=texto(raw.nombres,'nombres',2,80);apellidos=texto(raw.apellidos,'apellidos',2,80);
      mail=correoEstudiante(raw.correo,nombres,apellidos);
      carrera=carreras.find(c=>normalizar(c.nombre)===normalizar(raw.carrera));
      exigir(carrera,`La carrera «${raw.carrera||''}» no existe en el catálogo.`);
      ciclo=entero(raw.ciclo,'Ciclo',1,carrera.ciclos);
      if(repetidos.has(cod))problemas.push('Código repetido en el archivo.');
      if(correos.has(mail))problemas.push('Correo repetido en el archivo.');
      repetidos.add(cod);correos.add(mail);
      // El código es único en toda la base (también frente a cuentas de personal).
      const cuentaPorCodigo=uno('SELECT * FROM usuarios WHERE codigo=?',cod);
      if(cuentaPorCodigo && cuentaPorCodigo.rol!=='estudiante') problemas.push('Código ya utilizado por una cuenta del personal.');
      const u=cuentaPorCodigo?.rol==='estudiante'?cuentaPorCodigo:null;
      const cuentaPorCorreo=uno('SELECT id,codigo FROM usuarios WHERE correo=?',mail);
      if(cuentaPorCorreo && cuentaPorCorreo.id!==u?.id) problemas.push('Correo ya asignado a otro código de usuario.');
      const cambios=u?['nombres','apellidos','correo','carrera_id','ciclo'].filter(k=>String(u[k])!==String(({nombres,apellidos,correo:mail,carrera_id:carrera.id,ciclo})[k])):[];
      return {linea,codigo:cod,nombres,apellidos,correo:mail,carrera:carrera.nombre,carrera_id:carrera.id,ciclo,anterior:u?.ciclo??null,usuario_id:u?.id??null,accion:problemas.length?'error':!u?'crear':cambios.length?'actualizar':'sin_cambios',problemas,cambios};
    }catch(e){problemas.push(e.message);return {linea,codigo:raw.codigo||'',accion:'error',problemas}}
  });
  return {periodo,huellas:checksum(JSON.stringify(rows.map(({__fila,...d})=>d))),filas:resultado,resumen:{total:resultado.length,nuevos:resultado.filter(r=>r.accion==='crear').length,actualizar:resultado.filter(r=>r.accion==='actualizar').length,sin_cambios:resultado.filter(r=>r.accion==='sin_cambios').length,errores:resultado.filter(r=>r.accion==='error').length}};
}
function historialAlumno(u,antes,despues,actor,periodo,fuente,lote=null,motivo='Actualización académica'){
  if(!antes || ['carrera_id','ciclo','nombres','apellidos','correo'].some(k=>String(antes[k])!==String(despues[k]))){
    ejecutar(`INSERT INTO estudiantes_cambios(estudiante_id,periodo,fuente,lote_id,carrera_anterior,carrera_nueva,ciclo_anterior,ciclo_nuevo,datos_anteriores,datos_nuevos,motivo,modificado_por,fecha)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`,u,periodo,fuente,lote,antes?.carrera_id??null,despues.carrera_id,antes?.ciclo??null,despues.ciclo,
      antes?JSON.stringify({nombres:antes.nombres,apellidos:antes.apellidos,correo:antes.correo}):null,
      JSON.stringify({nombres:despues.nombres,apellidos:despues.apellidos,correo:despues.correo}),motivo,actor,fechaHora());
  }
}
export function registrarMejoras(app,ruta){
  app.post('/api/padron/vista-previa',ruta(({u},_res,req)=>{
    const periodo=validarPeriodo(req.body.periodo), excel=req.body.excel;
    const modo=modoPadron(req.body); revisarPeriodo(periodo); const ver=analizarPadron(excel,periodo);
    return {...ver,modo,vigencia:previsionVigencia(ver.filas,modo)};
  },true,personal));
  app.post('/api/padron/aplicar',ruta(({u},_res,req)=>transaccion(()=>{
    const periodo=validarPeriodo(req.body.periodo), excel=req.body.excel;
    const modo=modoPadron(req.body); revisarPeriodo(periodo);
    const ver=analizarPadron(excel,periodo);
    if(ver.resumen.errores){
      const detalles=ver.filas.filter(r=>r.accion==='error').slice(0,6)
        .map(r=>`Fila ${r.linea}: ${r.problemas.join('; ')}`).join(' | ');
      const e=new Error(`No se importó ningún estudiante. Corrige ${ver.resumen.errores} fila(s): ${detalles}`);
      e.status=409;throw e;
    }
    exigir(!uno('SELECT id FROM padron_lotes WHERE (hash=? OR (hash=? AND modo=?)) AND periodo=?',ver.huellas+':'+modo,ver.huellas,modo,periodo),
      'Este mismo archivo ya se aplicó para el período indicado.',409);
    const lote=Number(ejecutar('INSERT INTO padron_lotes(periodo,hash,total,creado_por,fecha,modo) VALUES(?,?,?,?,?,?)',
      periodo,ver.huellas+':'+modo,ver.resumen.total,u.id,fechaHora(),modo).lastInsertRowid);
    for(const r of ver.filas){
      if(r.accion==='sin_cambios')continue;
      const d={carrera_id:r.carrera_id,ciclo:r.ciclo,nombres:r.nombres,apellidos:r.apellidos,correo:r.correo};
      if(r.accion==='crear'){
        const aleatoria=randomBytes(20).toString('hex');
        const id=Number(ejecutar(`INSERT INTO usuarios(codigo,nombres,apellidos,correo,clave,rol,carrera_id,ciclo,activo)
          VALUES(?,?,?,?,?,'estudiante',?,?,1)`,r.codigo,r.nombres,r.apellidos,r.correo,cifrar(aleatoria),r.carrera_id,r.ciclo).lastInsertRowid);
        if(modo==='incremental'&&uno("SELECT id FROM padron_lotes WHERE modo='completo' LIMIT 1")) ejecutar('UPDATE usuarios SET vigente=0 WHERE id=?',id);
        historialAlumno(id,null,d,u.id,periodo,'padron',lote,'Alta académica desde padrón institucional; acceso web sujeto a credenciales institucionales');
      }else{
        const anterior=uno('SELECT * FROM usuarios WHERE id=?',r.usuario_id);
        ejecutar('UPDATE usuarios SET nombres=?,apellidos=?,correo=?,carrera_id=?,ciclo=? WHERE id=?',r.nombres,r.apellidos,r.correo,r.carrera_id,r.ciclo,r.usuario_id);
        historialAlumno(r.usuario_id,anterior,d,u.id,periodo,'padron',lote);
      }
    }
    const vigencia=aplicarVigencia(ver.filas,modo,lote,periodo,u.id);
    return {lote_id:lote,resumen:ver.resumen,modo,vigencia,nota:modo==='completo'?'Padrón vigente actualizado. Los ausentes conservan historial y obligaciones.':'Carga incremental: no cambia la vigencia de ausentes. Después de un padrón completo, las altas parciales quedan no vigentes hasta confirmación completa.'};
  }),true,personal));
  app.get('/api/padron/lotes',ruta(()=>varios(`SELECT p.id,p.periodo,p.total,p.modo,p.fecha,u.codigo AS responsable
    FROM padron_lotes p JOIN usuarios u ON u.id=p.creado_por ORDER BY p.id DESC LIMIT 80`),true,personal));
  app.get('/api/estudiantes/:id/cambios',ruta((_u,_res,req)=>varios(`SELECT h.*,u.codigo AS responsable
    FROM estudiantes_cambios h JOIN usuarios u ON u.id=h.modificado_por WHERE h.estudiante_id=? ORDER BY h.id DESC`,req.params.id),true,personal));

  app.patch('/api/ejemplares/:id/ubicacion',ruta(({u},_res,req)=>transaccion(()=>{
    const e=uno('SELECT * FROM ejemplares WHERE id=?',req.params.id);exigir(e,'Ejemplar no encontrado.',404);
    const sala=texto(req.body.sala,'sala',2,70),estante=texto(req.body.estante,'estante',1,30),fila=texto(req.body.fila,'fila',1,30);
    exigir(!['baja'].includes(e.estado),'No se puede modificar la ubicación de un ejemplar dado de baja.',409);
    if(e.sala!==sala||e.estante!==estante||e.fila!==fila){
      ejecutar('UPDATE ejemplares SET sala=?,estante=?,fila=? WHERE id=?',sala,estante,fila,e.id);
      ejecutar(`INSERT INTO ejemplares_ubicaciones(ejemplar_id,sala_anterior,estante_anterior,fila_anterior,sala_nueva,estante_nuevo,fila_nueva,responsable_id,fecha)
        VALUES(?,?,?,?,?,?,?,?,?)`,e.id,e.sala,e.estante,e.fila,sala,estante,fila,u.id,fechaHora());
    }
  }),true,['bibliotecario']));
  app.get('/api/ejemplares/:id/ubicaciones',ruta((_u,_res,req)=>varios(`SELECT h.*,a.codigo AS responsable FROM ejemplares_ubicaciones h
    JOIN usuarios a ON a.id=h.responsable_id WHERE ejemplar_id=? ORDER BY h.id DESC`,req.params.id),true,personal));

  app.get('/api/alertas/atrasos',ruta(()=>{
    const vencidos=varios(`SELECT p.id,p.vence,a.codigo AS estudiante_codigo,a.nombres||' '||a.apellidos AS estudiante,l.titulo,e.codigo AS ejemplar_codigo,
      e.sala,e.estante,e.fila, EXISTS(SELECT 1 FROM perdidas d WHERE d.prestamo_id=p.id AND d.resuelta_en IS NULL) AS perdida, CAST(julianday(?) - julianday(p.vence) AS INTEGER) AS dias_atraso
      FROM prestamos p JOIN usuarios a ON a.id=p.estudiante_id JOIN ejemplares e ON e.id=p.ejemplar_id
      JOIN libros l ON l.id=e.libro_id WHERE p.devolucion IS NULL AND p.vence<? ORDER BY p.vence ASC`,hoy(),hoy());
    return {total:vencidos.length,registros:vencidos.map(r=>({...r,perdida:!!r.perdida})),nota:'El atraso es una alerta, no una sanción automática. Verifica las devoluciones antes de sancionar.'};
  },true,personal));
  app.post('/api/sanciones/:id/corregir',ruta(({u},_res,req)=>transaccion(()=>{
    const sancion=uno('SELECT * FROM sanciones WHERE id=?',req.params.id);
    exigir(sancion,'Sanción no encontrada.',404);
    exigir(!sancion.levantada_en,'Esta sanción ya fue levantada.',409);
    const motivo=texto(req.body.motivo,'motivo de la corrección',8,400);
    ejecutar('UPDATE sanciones SET levantada_en=?,levantada_por=? WHERE id=?',fechaHora(),u.id,sancion.id);
    ejecutar(`INSERT INTO sanciones_revision(sancion_id,accion,motivo,responsable_id,fecha) VALUES(?,'correccion',?,?,?)`,sancion.id,motivo,u.id,fechaHora());
    return {ok:true,nota:'Sanción levantada; se conserva su historial y el motivo de la corrección.'};
  }),true,admin));
  app.get('/api/sanciones/revisiones',ruta(()=>varios(`SELECT r.*,a.codigo AS responsable,s.estudiante_id FROM sanciones_revision r
    JOIN usuarios a ON a.id=r.responsable_id JOIN sanciones s ON s.id=r.sancion_id ORDER BY r.id DESC LIMIT 200`),true,admin));
  function consultarReposiciones(){
    const filas=varios(`SELECT e.id,e.codigo AS ejemplar_codigo,e.estado,e.sala,e.estante,e.fila,
      l.codigo AS libro_codigo,l.titulo,
      CASE WHEN EXISTS(SELECT 1 FROM perdidas d JOIN prestamos p ON p.id=d.prestamo_id WHERE p.ejemplar_id=e.id AND d.resuelta_en IS NULL)
        THEN 'perdido' WHEN e.estado='mantenimiento' THEN 'deteriorado/mantenimiento' ELSE 'baja' END AS motivo,
      (SELECT a.codigo FROM prestamos p JOIN usuarios a ON a.id=p.estudiante_id
        WHERE p.ejemplar_id=e.id AND (p.condicion='mantenimiento' OR EXISTS(SELECT 1 FROM perdidas d WHERE d.prestamo_id=p.id AND d.resuelta_en IS NULL))
        ORDER BY p.id DESC LIMIT 1) AS estudiante_incidencia
      FROM ejemplares e JOIN libros l ON l.id=e.libro_id WHERE e.estado IN ('mantenimiento','baja')
        OR EXISTS(SELECT 1 FROM perdidas d JOIN prestamos p ON p.id=d.prestamo_id WHERE p.ejemplar_id=e.id AND d.resuelta_en IS NULL)
      ORDER BY l.titulo,e.codigo`);
    return {total:filas.length,filas,nota:'Candidatos para revisión de reposición; no se genera ninguna compra automáticamente.'};
  }
  app.get('/api/reposiciones',ruta(consultarReposiciones,true,admin));
  app.get('/api/reposiciones/csv',ruta((_u,res)=>{
    const campos=[['libro_codigo','Código libro'],['titulo','Título'],['ejemplar_codigo','Ejemplar'],['motivo','Situación'],
      ['sala','Sala'],['estante','Estante'],['fila','Fila']];
    const escapar=v=>{
      let s=String(v??'');
      if(/^[\s\t\r\n]*[=+\-@]/.test(s))s="'"+s;
      return '"'+s.replace(/"/g,'""')+'"';
    };
    const csv='\uFEFF'+campos.map(x=>escapar(x[1])).join(',')+'\r\n'+consultarReposiciones().filas.map(r=>campos.map(([key])=>escapar(r[key])).join(',')).join('\r\n');
    res.setHeader('Content-Type','text/csv; charset=utf-8');
    res.setHeader('Content-Disposition','attachment; filename="biblioteca-reposiciones.csv"');
    res.send(csv);
  },true,admin));
}
