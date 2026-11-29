import {consultarDemanda} from './demanda.js';
import {excelDemanda} from './xlsx_demanda.js';
import { uno, varios, ejecutar, transaccion } from './db.js';
import { exigir, claveValida, cifrar, verificar, texto, codigo, idUsuario, correo, entero, hoy, masDias, fechaHora, fechaReal } from './util.js';

const personal = ['bibliotecario','administrador'];
const fechaValida = (v,nombre) => { exigir(fechaReal(v),`Revisa ${nombre}: usa una fecha válida.`); return v; };
const rango = q => {
  const desde=q.desde||'', hasta=q.hasta||'';
  if(desde) fechaValida(desde,'la fecha inicial');
  if(hasta) fechaValida(hasta,'la fecha final');
  exigir(!desde || !hasta || desde<=hasta,'La fecha inicial no puede ser posterior a la final.');
  return {desde,hasta};
};
const obtenerAjuste = clave => uno('SELECT valor FROM ajustes WHERE clave=?',clave)?.valor;
const marcaPerdida = `EXISTS(SELECT 1 FROM perdidas d WHERE d.prestamo_id=p.id AND d.resuelta_en IS NULL)`;
const prestamoBase = `SELECT p.*,e.codigo AS ejemplar_codigo,l.id AS libro_id,l.codigo AS libro_codigo,l.titulo,
  a.codigo AS estudiante_codigo,a.nombres||' '||a.apellidos AS estudiante,
  CASE WHEN ${marcaPerdida} THEN 'perdido' WHEN p.devolucion IS NOT NULL THEN 'devuelto'
       WHEN p.vence < ? THEN 'vencido' ELSE 'activo' END AS estado_actual
  FROM prestamos p JOIN ejemplares e ON e.id=p.ejemplar_id JOIN libros l ON l.id=e.libro_id
  JOIN usuarios a ON a.id=p.estudiante_id`;

export function registrarAvanzado(app, ruta) {
  const devolverSesion = (res) => res.setHeader('Set-Cookie','biblio_sesion=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0');

  function restricciones(id) {
    const sancion=uno('SELECT id FROM sanciones WHERE estudiante_id=? AND levantada_en IS NULL AND hasta>=? LIMIT 1',id,hoy());
    const perdida=uno(`SELECT d.id FROM perdidas d JOIN prestamos p ON p.id=d.prestamo_id
      WHERE p.estudiante_id=? AND d.resuelta_en IS NULL LIMIT 1`,id);
    return {sancionado:!!sancion,perdida:!!perdida};
  }
  function comprobarBloqueo(id) {
    const estado=restricciones(id);
    exigir(!estado.sancionado,'El estudiante tiene una sanción vigente.',409);
    exigir(!estado.perdida,'El estudiante tiene una pérdida de libro sin resolver.',409);
  }
  // No utiliza cron ni correos: se evalúa al consultar las pantallas de seguimiento.
  function detectarPerdidas() {
    if(obtenerAjuste('perdida_auto')!=='1') return;
    const dias=Number(obtenerAjuste('perdida_dias'))||30;
    transaccion(()=>{
      const encontrados=varios(`SELECT p.id FROM prestamos p LEFT JOIN perdidas d ON d.prestamo_id=p.id
        WHERE p.devolucion IS NULL AND d.id IS NULL
        AND CAST(julianday(?) - julianday(p.vence) AS INTEGER) >= ?`,hoy(),dias);
      for(const p of encontrados) ejecutar('INSERT INTO perdidas(prestamo_id,motivo,fecha,automatica) VALUES(?,?,?,1)',
        p.id,`Atraso de ${dias} días (detección automática)`,hoy());
    });
  }

  // HU-09: cambio propio y recuperación presencial gestionada por administración.
  app.post('/api/cuenta/cambiar-clave',ruta(({u},res,req)=>transaccion(()=>{
    exigir(verificar(req.body.actual,u.clave),'La contraseña actual no es correcta.',400);
    const nueva=claveValida(req.body.nueva);
    exigir(nueva===req.body.confirmar,'Las contraseñas nuevas no coinciden.');
    exigir(!verificar(nueva,u.clave),'La contraseña nueva debe ser diferente a la anterior.');
    ejecutar('UPDATE usuarios SET clave=? WHERE id=?',cifrar(nueva),u.id);
    ejecutar('DELETE FROM sesiones WHERE usuario_id=?',u.id);
    devolverSesion(res);
    return {reingresar:true};
  })));
  app.post('/api/usuarios/:id/restablecer',ruta(({u},res,req)=>transaccion(()=>{
    const destino=uno('SELECT id FROM usuarios WHERE id=?',req.params.id);
    exigir(destino,'No existe esa cuenta.',404);
    exigir(req.body.identidad_verificada===true,'Antes debes comprobar la identidad del usuario.');
    const nueva=claveValida(req.body.nueva);
    exigir(nueva===req.body.confirmar,'Las contraseñas no coinciden.');
    ejecutar('UPDATE usuarios SET clave=? WHERE id=?',cifrar(nueva),destino.id);
    ejecutar('DELETE FROM sesiones WHERE usuario_id=?',destino.id);
    if(destino.id===u.id) devolverSesion(res);
    return {ok:true,reingresar:destino.id===u.id};
  }),true,['administrador']));

  // HU-10: cada alumno solo ve su propio historial, incluso manipulando parámetros.
  app.get('/api/historial',ruta(({u},_res,req)=>{
    const {desde,hasta}=rango(req.query);
    let id;
    if(u.rol==='estudiante') {
      exigir(!req.query.codigo || String(req.query.codigo).toUpperCase()===u.codigo.toUpperCase(),
        'No puedes consultar el historial de otra persona.',403);
      id=u.id;
    } else {
      exigir(req.query.codigo,'Escribe el código del estudiante.');
      const alumno=uno("SELECT id FROM usuarios WHERE codigo=? AND rol='estudiante'",String(req.query.codigo).trim());
      exigir(alumno,'No se encontró al estudiante.',404);
      id=alumno.id;
    }
    return varios(prestamoBase+` WHERE p.estudiante_id=? AND (?='' OR p.fecha>=?) AND (?='' OR p.fecha<=?) ORDER BY p.id DESC`,
      hoy(),id,desde,desde,hasta,hasta);
  }));

  // HU-11: sanciones. El último día inclusive sigue bloqueado.
  app.get('/api/sanciones',ruta(()=>varios(`SELECT s.*,a.codigo AS estudiante_codigo,
    a.nombres||' '||a.apellidos AS estudiante,autor.nombres AS creado_nombre
    FROM sanciones s JOIN usuarios a ON a.id=s.estudiante_id JOIN usuarios autor ON autor.id=s.creada_por
    ORDER BY s.id DESC`),true,personal));
  app.get('/api/mi-estado',ruta(({u})=>restricciones(u.id),true,['estudiante']));
  app.post('/api/sanciones',ruta(({u},_r,req)=>transaccion(()=>{
    const id=entero(req.body.estudiante_id,'Estudiante');
    exigir(uno("SELECT id FROM usuarios WHERE id=? AND rol='estudiante'",id),'Estudiante no encontrado.',404);
    const motivo=texto(req.body.motivo,'el motivo',3,300);
    const hasta=fechaValida(req.body.hasta,'fecha final');
    exigir(hasta>=hoy(),'La sanción no puede terminar antes de hoy.');
    exigir(!uno('SELECT id FROM sanciones WHERE estudiante_id=? AND levantada_en IS NULL AND hasta>=?',id,hoy()),
      'Ya tiene una sanción vigente.',409);
    const r=ejecutar('INSERT INTO sanciones(estudiante_id,motivo,fecha,hasta,creada_por) VALUES(?,?,?,?,?)',id,motivo,hoy(),hasta,u.id);
    return {id:Number(r.lastInsertRowid)};
  }),true,personal));
  app.post('/api/sanciones/:id/levantar',ruta(({u},_r,req)=>transaccion(()=>{
    const s=uno('SELECT * FROM sanciones WHERE id=?',req.params.id);
    exigir(s,'Sanción no encontrada.',404);
    exigir(!s.levantada_en,'La sanción ya fue levantada.',409);
    const motivo=texto(req.body.motivo,'motivo del levantamiento',8,400);
    ejecutar('UPDATE sanciones SET levantada_en=?,levantada_por=? WHERE id=?',fechaHora(),u.id,s.id);
    ejecutar(`INSERT INTO sanciones_revision(sancion_id,accion,motivo,responsable_id,fecha)
      VALUES(?,'levantamiento',?,?,?)`,s.id,motivo,u.id,fechaHora());
  }),true,['administrador']));

  // HU-12: una renovación de siete días desde el vencimiento anterior.
  app.get('/api/renovaciones',ruta(()=>varios(`SELECT r.*,l.titulo,e.codigo AS ejemplar_codigo
    FROM renovaciones r JOIN prestamos p ON p.id=r.prestamo_id
    JOIN ejemplares e ON e.id=p.ejemplar_id JOIN libros l ON l.id=e.libro_id
    ORDER BY r.id DESC`),true,personal));
  app.post('/api/prestamos/:id/renovar',ruta(({u},_r,req)=>transaccion(()=>{
    const p=uno('SELECT * FROM prestamos WHERE id=?',req.params.id);
    exigir(p && !p.devolucion,'Se necesita un préstamo abierto.',409);
    exigir(p.vence>=hoy(),'No se puede renovar un préstamo vencido.',409);
    exigir(uno("SELECT id FROM usuarios WHERE id=? AND activo=1 AND vigente=1",p.estudiante_id),'El estudiante está inactivo o no vigente.',409);
    comprobarBloqueo(p.estudiante_id);
    const libro=uno('SELECT libro_id FROM ejemplares WHERE id=?',p.ejemplar_id);
    exigir(!uno(`SELECT s.id FROM solicitudes s WHERE s.libro_id=? AND s.estudiante_id<>?
      AND s.estado IN ('pendiente','aprobada') LIMIT 1`,libro.libro_id,p.estudiante_id),
      'Otro estudiante está esperando ese libro.',409);
    const n=uno('SELECT COUNT(*) AS n FROM renovaciones WHERE prestamo_id=?',p.id).n;
    exigir(n<Number(obtenerAjuste('renovaciones_max')||1),'Este préstamo ya llegó al límite de renovaciones.',409);
    const nuevo=masDias(p.vence,7);
    ejecutar('UPDATE prestamos SET vence=? WHERE id=?',nuevo,p.id);
    ejecutar('INSERT INTO renovaciones(prestamo_id,fecha,vence_anterior,vence_nuevo,responsable_id) VALUES(?,?,?,?,?)',
      p.id,fechaHora(),p.vence,nuevo,u.id);
    return {vence:nuevo};
  }),true,['bibliotecario']));

  // HU-13: el ejemplar perdido sigue asociado al préstamo hasta recuperarse.
  app.get('/api/perdidas',ruta(()=>{detectarPerdidas();return varios(`SELECT d.*,p.estudiante_id,p.ejemplar_id,
      a.codigo AS estudiante_codigo,a.nombres||' '||a.apellidos AS estudiante,
      e.codigo AS ejemplar_codigo,l.titulo
      FROM perdidas d JOIN prestamos p ON p.id=d.prestamo_id
      JOIN usuarios a ON a.id=p.estudiante_id JOIN ejemplares e ON e.id=p.ejemplar_id
      JOIN libros l ON l.id=e.libro_id ORDER BY d.id DESC`);},true,personal));
  app.post('/api/prestamos/:id/perdida',ruta(({u},_r,req)=>transaccion(()=>{
    const p=uno('SELECT * FROM prestamos WHERE id=?',req.params.id);
    exigir(p && !p.devolucion,'Se necesita un préstamo abierto.',409);
    exigir(!uno('SELECT id FROM perdidas WHERE prestamo_id=?',p.id),'Ya existe una incidencia de pérdida.',409);
    const motivo=texto(req.body.motivo,'el motivo',3,300);
    const r=ejecutar('INSERT INTO perdidas(prestamo_id,motivo,fecha,registrada_por) VALUES(?,?,?,?)',p.id,motivo,hoy(),u.id);
    return {id:Number(r.lastInsertRowid)};
  }),true,['bibliotecario']));
  app.post('/api/perdidas/:id/recuperar',ruta(({u},_r,req)=>transaccion(()=>{
    const d=uno('SELECT * FROM perdidas WHERE id=?',req.params.id);
    exigir(d && !d.resuelta_en,'No existe una pérdida pendiente.',409);
    const condicion=req.body.condicion;
    exigir(['bueno','mantenimiento'].includes(condicion),'Indica el estado del ejemplar.');
    const p=uno('SELECT * FROM prestamos WHERE id=?',d.prestamo_id);
    exigir(p && !p.devolucion,'El préstamo ya se cerró.',409);
    ejecutar('UPDATE perdidas SET resuelta_en=?,resuelta_por=?,condicion=? WHERE id=?',fechaHora(),u.id,condicion,d.id);
    ejecutar('UPDATE prestamos SET devolucion=?,recibido_por=?,condicion=? WHERE id=?',hoy(),u.id,condicion,p.id);
    ejecutar('UPDATE ejemplares SET estado=? WHERE id=?',condicion==='bueno'?'disponible':'mantenimiento',p.ejemplar_id);
  }),true,['bibliotecario']));

  // HU-14: cuentas del personal, sin cambiar roles al editar perfiles.
  const listado=()=>varios(`SELECT id,codigo,nombres,apellidos,correo,rol,activo FROM usuarios
    WHERE rol IN ('bibliotecario','administrador') ORDER BY id`);
  app.get('/api/personal',ruta(()=>listado(),true,['administrador']));
  function datosPersona(b,id=0){
    const nombres=texto(b.nombres,'los nombres',2,80),apellidos=texto(b.apellidos,'los apellidos',2,80);
    const cod=idUsuario(b.codigo), mail=correo(b.correo);
    exigir(!uno('SELECT id FROM usuarios WHERE (codigo=? OR correo=?) AND id<>?',cod,mail,id),
      'El correo o código ya está registrado.',409);
    return {nombres,apellidos,cod,mail};
  }
  app.post('/api/personal',ruta((_u,_r,req)=>transaccion(()=>{
    const b=req.body,d=datosPersona(b),clave=claveValida(b.clave);
    exigir(['bibliotecario','administrador'].includes(b.rol),'Elige un rol del personal.');
    exigir(clave===b.confirmar,'Las contraseñas no coinciden.');
    const r=ejecutar('INSERT INTO usuarios(codigo,nombres,apellidos,correo,clave,rol) VALUES(?,?,?,?,?,?)',
      d.cod,d.nombres,d.apellidos,d.mail,cifrar(clave),b.rol);
    return {id:Number(r.lastInsertRowid)};
  }),true,['administrador']));
  app.put('/api/personal/:id',ruta((_u,_r,req)=>transaccion(()=>{
    const antiguo=uno("SELECT * FROM usuarios WHERE id=? AND rol IN ('administrador','bibliotecario')",req.params.id);
    exigir(antiguo,'Cuenta no encontrada.',404);
    const d=datosPersona(req.body,antiguo.id);
    ejecutar('UPDATE usuarios SET codigo=?,nombres=?,apellidos=?,correo=? WHERE id=?',
      d.cod,d.nombres,d.apellidos,d.mail,antiguo.id);
  }),true,['administrador']));
  app.patch('/api/personal/:id/estado',ruta((_u,_r,req)=>transaccion(()=>{
    const antiguo=uno("SELECT * FROM usuarios WHERE id=? AND rol IN ('administrador','bibliotecario')",req.params.id);
    exigir(antiguo,'Cuenta no encontrada.',404);
    exigir(typeof req.body.activo==='boolean','Indica el estado activo o inactivo.');
    if(!req.body.activo){
      if(antiguo.rol==='administrador' && antiguo.activo){
        const n=uno("SELECT COUNT(*) AS n FROM usuarios WHERE rol='administrador' AND activo=1").n;
        exigir(n>1,'No se puede desactivar al último administrador.',409);
      }
      ejecutar('DELETE FROM sesiones WHERE usuario_id=?',antiguo.id);
    }
    ejecutar('UPDATE usuarios SET activo=? WHERE id=?',req.body.activo?1:0,antiguo.id);
  }),true,['administrador']));

  // HU-15: carreras modificables por el administrador, con historial permanente.
  // El ID de la carrera nunca cambia; así no se pierde el vínculo con sus alumnos.
  app.get('/api/carreras/gestion',ruta(()=>varios(`
    SELECT c.id,c.nombre,c.ciclos,COUNT(u.id) AS estudiantes_registrados,
      COALESCE(MAX(u.ciclo),0) AS ciclo_mayor_inscrito
    FROM carreras c LEFT JOIN usuarios u ON u.carrera_id=c.id
    GROUP BY c.id ORDER BY c.nombre COLLATE NOCASE`),true,['administrador']));
  app.get('/api/carreras/historial',ruta(()=>varios(`
    SELECT h.*,a.nombres||' '||a.apellidos AS responsable,
      c.nombre AS nombre_actual
    FROM carreras_cambios h
    JOIN usuarios a ON a.id=h.modificado_por
    JOIN carreras c ON c.id=h.carrera_id
    ORDER BY h.id DESC LIMIT 200`),true,['administrador']));
  app.post('/api/carreras',ruta(({u},_r,req)=>transaccion(()=>{
    const nombre=texto(req.body.nombre,'el nombre de la carrera',3,120);
    const ciclos=entero(req.body.ciclos,'Ciclos',1,20);
    exigir(!uno('SELECT id FROM carreras WHERE LOWER(nombre)=LOWER(?)',nombre),'La carrera ya existe.',409);
    const r=ejecutar('INSERT INTO carreras(nombre,ciclos) VALUES(?,?)',nombre,ciclos);
    const id=Number(r.lastInsertRowid);
    ejecutar(`INSERT INTO carreras_cambios(carrera_id,accion,nombre_anterior,nombre_nuevo,
      ciclos_anteriores,ciclos_nuevos,modificado_por,fecha)
      VALUES(?,'creada',NULL,?,NULL,?,?,?)`,id,nombre,ciclos,u.id,fechaHora());
    return {id};
  }),true,['administrador']));
  app.patch('/api/carreras/:id',ruta(({u},_r,req)=>transaccion(()=>{
    const c=uno('SELECT * FROM carreras WHERE id=?',req.params.id);
    exigir(c,'Carrera no encontrada.',404);
    const nombre=texto(req.body.nombre,'el nombre de la carrera',3,120);
    const ciclos=entero(req.body.ciclos,'Ciclos',1,20);
    exigir(!uno('SELECT id FROM carreras WHERE LOWER(nombre)=LOWER(?) AND id<>?',nombre,c.id),'La carrera ya existe.',409);
    // Considera incluso alumnos inactivos: sus registros continúan siendo válidos.
    const mayor=uno('SELECT MAX(ciclo) AS n FROM usuarios WHERE carrera_id=?',c.id).n||0;
    exigir(ciclos>=mayor,`Hay estudiantes en el ciclo ${mayor}. No puedes reducir el límite a ${ciclos}.`,409);
    if(c.nombre===nombre && c.ciclos===ciclos) return {sinCambios:true};
    ejecutar('UPDATE carreras SET nombre=?,ciclos=? WHERE id=?',nombre,ciclos,c.id);
    ejecutar(`INSERT INTO carreras_cambios(carrera_id,accion,nombre_anterior,nombre_nuevo,
      ciclos_anteriores,ciclos_nuevos,modificado_por,fecha)
      VALUES(?,'actualizada',?,?,?,?,?,?)`,c.id,c.nombre,nombre,c.ciclos,ciclos,u.id,fechaHora());
    return {id:c.id};
  }),true,['administrador']));

  // HU-16: se cuenta cada copia exactamente una vez.
  app.get('/api/inventario',ruta(()=>{
    detectarPerdidas();
    const copias=varios(`SELECT l.id,l.codigo,l.titulo,e.id AS ejemplar_id,e.codigo AS ejemplar_codigo,
      CASE WHEN EXISTS(SELECT 1 FROM prestamos p JOIN perdidas d ON d.prestamo_id=p.id
      WHERE p.ejemplar_id=e.id AND p.devolucion IS NULL AND d.resuelta_en IS NULL)
      THEN 'perdido' ELSE e.estado END AS estado
      FROM ejemplares e JOIN libros l ON l.id=e.libro_id ORDER BY l.titulo,e.codigo`);
    const resumen=Object.values(copias.reduce((acc,e)=>{
      const k=e.id; if(!acc[k]) acc[k]={libro_id:e.id,codigo:e.codigo,titulo:e.titulo,total:0,
        disponible:0,reservado:0,prestado:0,perdido:0,mantenimiento:0,baja:0};
      acc[k].total++;acc[k][e.estado]++;return acc;
    },{}));
    return {resumen,copias};
  },true,personal));

  // HU-17: vencidos solo si vence ANTES de hoy en la zona de Lima.
  app.get('/api/vencidos',ruta(()=>{
    detectarPerdidas();
    return varios(prestamoBase+` WHERE p.devolucion IS NULL AND p.vence<? ORDER BY p.vence ASC`,hoy(),hoy())
      .map(p=>({...p,dias_atraso:Math.round((Date.parse(hoy()+'T12:00:00Z')-Date.parse(p.vence+'T12:00:00Z'))/86400000),
        perdida:p.estado_actual==='perdido'}));
  },true,personal));

  // HU-18/19: reporte agregado de demanda, sin datos de estudiantes.
  function consultarReporte(req){
    const {desde,hasta}=rango(req.query);
    const datos=consultarDemanda(desde,hasta);
    return {datos,total:datos.reduce((n,r)=>n+r.solicitudes,0),filtros:{desde,hasta,fecha_usada:'fecha de solicitud'}};
  }
  app.get('/api/reportes',ruta((_u,_r,req)=>consultarReporte(req),true,personal));
  app.get('/api/reportes/xlsx',ruta((_u,res,req)=>{
    const {datos}=consultarReporte(req);
    res.setHeader('Content-Type','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition','attachment; filename="biblioteca-demanda.xlsx"');
    res.send(excelDemanda(datos));
  },true,personal));

  // HU-20: vencidos forma parte de abiertos, no se suma como otro préstamo.
  app.get('/api/indicadores',ruta((_u,_r,req)=>{
    detectarPerdidas();
    const {desde,hasta}=rango(req.query);
    const abiertos=uno('SELECT COUNT(*) AS n FROM prestamos WHERE devolucion IS NULL').n;
    const vencidos=uno('SELECT COUNT(*) AS n FROM prestamos WHERE devolucion IS NULL AND vence<?',hoy()).n;
    const devueltos=uno(`SELECT COUNT(*) AS n FROM prestamos WHERE devolucion IS NOT NULL
       AND (?='' OR devolucion>=?) AND (?='' OR devolucion<=?)`,desde,desde,hasta,hasta).n;
    const disponibles=uno("SELECT COUNT(*) AS n FROM ejemplares WHERE estado='disponible'").n;
    return {abiertos,vencidos,devueltos,disponibles,filtros:{desde,hasta},nota:'Los vencidos están incluidos en los préstamos abiertos.'};
  },true,['administrador']));

  app.get('/api/ajustes',ruta(()=>({renovaciones_max:Number(obtenerAjuste('renovaciones_max')),
    perdida_auto:obtenerAjuste('perdida_auto')==='1',perdida_dias:Number(obtenerAjuste('perdida_dias'))}),true,['administrador']));
  app.put('/api/ajustes',ruta((_u,_r,req)=>transaccion(()=>{
    const n=entero(req.body.renovaciones_max,'Renovaciones',0,5),dias=entero(req.body.perdida_dias,'Días',1,365);
    exigir(typeof req.body.perdida_auto==='boolean','Selecciona si se activará la detección.');
    for(const [k,v] of [['renovaciones_max',n],['perdida_dias',dias],['perdida_auto',req.body.perdida_auto?'1':'0']])
      ejecutar('UPDATE ajustes SET valor=? WHERE clave=?',String(v),k);
  }),true,['administrador']));

  return {comprobarBloqueo,detectarPerdidas};
}
