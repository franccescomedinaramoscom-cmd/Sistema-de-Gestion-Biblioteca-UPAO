import express from 'express';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { datosIniciales } from './seed.js';
import { registrarAvanzado } from './avanzado.js';
import { registrarMejoras } from './mejoras.js';
import { db, uno, varios, ejecutar, transaccion } from './db.js';
import { error, exigir, verificar, hashToken, tokenNuevo, texto, codigo, entero, hoy, masDias, fechaHora, DIAS_MAX_PRESTAMO, validarVencimientoPrestamo, idUsuarioValido } from './util.js';

const CATEGORIAS = ['Ingeniería','Tecnología','Literatura','Negocios','Humanidades','Ciencias','Salud','Historia','Otros'];
const puedeEditar = ['bibliotecario','administrador'];
const usuarioPublico = u => ({id:u.id, codigo:u.codigo,nombres:u.nombres,apellidos:u.apellidos,correo:u.correo,
  rol:u.rol,activo:!!u.activo,vigente:!!u.vigente,carrera_id:u.carrera_id,ciclo:u.ciclo});
const limite = 3;
const avisoLimite = 'Solo puedes realizar 3 préstamos al mismo tiempo. Devuelve un libro antes de pedir otro.';
const avisoPedidos = 'Solo puedes tener 3 libros entre préstamos y solicitudes en proceso. Cancela una solicitud o devuelve un libro para pedir otro.';

// Un pedido pendiente también ocupa un lugar del cupo hasta que se cancele,
// se rechace o se entregue. Así no se acumulan solicitudes sin sentido.
function cupoEstudiante(id) {
  const activos = uno('SELECT COUNT(*) AS n FROM prestamos WHERE estudiante_id=? AND devolucion IS NULL',id).n;
  const abiertas = varios("SELECT estado, COUNT(*) AS n FROM solicitudes WHERE estudiante_id=? AND estado IN ('pendiente','aprobada') GROUP BY estado",id);
  const pendientes = abiertas.find(x=>x.estado==='pendiente')?.n || 0;
  const aprobadas = abiertas.find(x=>x.estado==='aprobada')?.n || 0;
  const ocupados = activos + pendientes + aprobadas;
  return {activos,pendientes,aprobadas,ocupados,disponibles:Math.max(0,limite-ocupados),limite};
}
function revisarCupo(id) {
  const c = cupoEstudiante(id);
  exigir(c.ocupados < limite, c.activos>=limite ? avisoLimite : avisoPedidos, 409);
}


export function crearApp() {
  // Solo agrega los ejemplos cuando la base todavía está vacía.
  transaccion(datosIniciales);
  const app = express();
  app.disable('x-powered-by');
  app.get('/api/version',(_req,res)=>{let revision='local';try{revision=readFileSync('REVISION','utf8').trim()}catch{}res.set('Cache-Control','no-store').json({revision});});
  app.use('/api/padron',express.json({ limit: '7mb' }));
  app.use(express.json({ limit: '50kb' }));
  app.use((_req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('X-Frame-Options', 'DENY');
    res.set('Referrer-Policy', 'same-origin');
    next();
  });

  // Funciona con cookies HTTP Only (no guardamos la sesión en localStorage).
  const cookie = (token, segundos) => `biblio_sesion=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${segundos}${process.env.COOKIE_SECURE==='1'?'; Secure':''}`;
  let comprobarBloqueo = ()=>{};
  let detectarPerdidas = ()=>{};
  const intentos = new Map();
  function iniciar(req, res) {
    const ip = req.ip || 'local';
    const actual = intentos.get(ip) || { cuenta:0, hasta:Date.now()+600000 };
    if (actual.hasta < Date.now()) { actual.cuenta=0; actual.hasta=Date.now()+600000; }
    exigir(actual.cuenta < 12, 'Muchos intentos. Intenta nuevamente en unos minutos.', 429);
    const entrada = req.body.usuario ?? '';
    const clave = req.body.clave;
    exigir(entrada !== '', 'Escribe tu ID de usuario.');
    const u = idUsuarioValido(entrada) ? uno('SELECT * FROM usuarios WHERE codigo=?', entrada) : null;
    if (!u || !u.activo || (u.rol==='estudiante'&&!u.vigente) || !verificar(clave, u.clave)) {
      actual.cuenta++; intentos.set(ip,actual);
      error('ID o contraseña incorrectos.', 401);
    }
    intentos.delete(ip);
    const token = tokenNuevo();
    const vence = new Date(Date.now()+8*3600000).toISOString();
    ejecutar('DELETE FROM sesiones WHERE vence<?', fechaHora());
    ejecutar('INSERT INTO sesiones(token,usuario_id,vence) VALUES(?,?,?)', hashToken(token), u.id, vence);
    res.setHeader('Set-Cookie',cookie(token,8*3600));
    return { usuario: usuarioPublico(u), csrf: token.slice(0,24) };
  }
  app.post('/api/login', ruta((_ses, res, req) => iniciar(req,res), false));

  function autenticar(req) {
    const raw = (req.headers.cookie || '').split(';').map(x=>x.trim()).find(x=>x.startsWith('biblio_sesion='));
    const token = raw?.slice('biblio_sesion='.length) || '';
    const sesion = token && uno('SELECT * FROM sesiones WHERE token=? AND vence>?', hashToken(token), fechaHora());
    exigir(sesion, 'Tu sesión terminó. Ingresa de nuevo.', 401);
    const u = uno('SELECT * FROM usuarios WHERE id=? AND activo=1 AND (rol<>\'estudiante\' OR vigente=1)', sesion.usuario_id);
    exigir(u, 'La cuenta no está activa.', 401);
    if (!['GET','HEAD'].includes(req.method))
      exigir(req.headers['x-csrf-token'] === token.slice(0,24), 'Recarga la página e inicia sesión de nuevo.', 403);
    return { u, sesion, token };
  }
  function ruta(fn, privada=true, roles=null) {
    return (req,res,next) => {
      try {
        const ses = privada ? autenticar(req) : null;
        if (roles) exigir(roles.includes(ses.u.rol), 'No tienes permiso para hacer eso.', 403);
        const resultado = fn(ses, res, req);
        if (!res.headersSent) res.json(resultado ?? {ok:true});
      } catch(e) { next(e); }
    };
  }
  app.get('/api/me', ruta(({u,token})=>({usuario:usuarioPublico(u),csrf:token.slice(0,24)})));
  app.post('/api/logout', ruta(({sesion},res)=>{
    ejecutar('DELETE FROM sesiones WHERE token=?',sesion.token);
    res.setHeader('Set-Cookie',cookie('',0));
  }));
  app.get('/api/config', ruta(()=>({hoy:hoy(),diasPrestamo:DIAS_MAX_PRESTAMO,maximoPrestamos:limite,categorias:CATEGORIAS})));
  app.get('/api/carreras',ruta(()=>varios('SELECT * FROM carreras ORDER BY nombre')));
  // La lista de recuperación solo muestra datos de identificación, nunca contraseñas.
  app.get('/api/usuarios/recuperacion',ruta(()=>varios("SELECT id,codigo,nombres,apellidos,correo,rol,activo FROM usuarios ORDER BY rol,nombres"),true,['administrador']));
  app.get('/api/cupo',ruta(({u})=>cupoEstudiante(u.id),true,['estudiante']));

  // ---------------- SPRINT 1: estudiantes ----------------
  const alumnos = () => varios(`SELECT u.id,u.codigo,u.nombres,u.apellidos,u.correo,u.rol,u.activo,u.vigente,u.carrera_id,u.ciclo,
    c.nombre AS carrera,c.ciclos AS max_ciclos FROM usuarios u LEFT JOIN carreras c ON c.id=u.carrera_id
    WHERE u.rol='estudiante' ORDER BY u.id DESC`);
  app.get('/api/estudiantes', ruta(()=>alumnos(),true,puedeEditar));
  // Los datos académicos provienen exclusivamente del padrón importado por el administrador.
  app.post('/api/estudiantes',ruta(()=>error('Registra estudiantes importando el padrón académico.',403),true,puedeEditar));
  app.put('/api/estudiantes/:id',ruta(()=>error('Actualiza los datos académicos mediante el padrón.',403),true,puedeEditar));
  app.patch('/api/estudiantes/:id/estado',ruta((_ses,_res,req)=>transaccion(()=>{
    exigir(typeof req.body.activo==='boolean','El estado debe ser activo o inactivo.');
    const u=uno("SELECT id FROM usuarios WHERE id=? AND rol='estudiante'",req.params.id);
    exigir(u,'Estudiante no encontrado.',404);
    if (!req.body.activo) {
      exigir(!uno('SELECT id FROM prestamos WHERE estudiante_id=? AND devolucion IS NULL',u.id),
        'No puedes desactivar a alguien con un préstamo sin devolver.',409);
      const abiertas=varios("SELECT * FROM solicitudes WHERE estudiante_id=? AND estado IN ('pendiente','aprobada')",u.id);
      for (const s of abiertas) {
        if(s.ejemplar_id) ejecutar("UPDATE ejemplares SET estado='disponible' WHERE id=? AND estado='reservado'",s.ejemplar_id);
        ejecutar("UPDATE solicitudes SET estado='cancelada' WHERE id=?",s.id);
      }
      ejecutar('DELETE FROM sesiones WHERE usuario_id=?',u.id);
    }
    ejecutar('UPDATE usuarios SET activo=? WHERE id=?', req.body.activo ? 1:0,u.id);
  }),true,['administrador']));

  // ---------------- SPRINT 1: catálogo y copias ----------------
  function listarLibros(req) {
    const normalizar=v=>String(v??'').normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('es-PE').trim().replace(/\s+/g,' ');
    exigir(typeof (req.query.buscar??'')==='string' && (req.query.buscar??'').length<=200,'La búsqueda admite hasta 200 caracteres.');
    const buscar=normalizar(req.query.buscar);
    const cat=String(req.query.categoria||'');
    exigir(!cat||CATEGORIAS.includes(cat),'Selecciona una categoría válida.');
    const libros=varios('SELECT * FROM libros ORDER BY titulo');
    const ejemplares=varios('SELECT * FROM ejemplares ORDER BY codigo');
    const autores=varios('SELECT libro_id,nombre FROM libro_autores ORDER BY libro_id,posicion');
    const autoresDe = id => autores.filter(a=>a.libro_id===id).map(a=>a.nombre);
    const copiasPerdidas=new Set(varios(`SELECT p.ejemplar_id FROM prestamos p JOIN perdidas d ON d.prestamo_id=p.id WHERE p.devolucion IS NULL AND d.resuelta_en IS NULL`).map(r=>r.ejemplar_id));
    return libros.filter(b=>(!cat || b.categoria===cat) &&
      (!buscar || [b.titulo,b.codigo,...autoresDe(b.id)].some(v=>normalizar(v).includes(buscar))))
      .map(b=>{
        const copias=ejemplares.filter(e=>e.libro_id===b.id);
        const listaAutores=autoresDe(b.id);
        return {...b, autores:listaAutores.length?listaAutores:[b.autor], ejemplares:copias.map(e=>({...e,estado:copiasPerdidas.has(e.id)?'perdido':e.estado})), total:copias.length,
          disponibles:copias.filter(e=>e.estado==='disponible').length};
      });
  }
  app.get('/api/libros',ruta((_s,_r,req)=>listarLibros(req)));
  function datosLibro(b) {
    const cod=codigo(b.codigo,'código del libro');
    exigir(cod.length<=24,'El código del libro no debe pasar de 24 caracteres.');
    const titulo=texto(b.titulo,'el título');
    // Se acepta autor (formato anterior) o autores (nuevo formulario).
    const recibidos=Array.isArray(b.autores)?b.autores:[b.autor];
    exigir(recibidos.length>=1 && recibidos.length<=20,'Ingresa entre 1 y 20 autores.');
    const autores=recibidos.map((a,i)=>texto(a,`el autor ${i+1}`,2,120));
    exigir(new Set(autores.map(a=>a.toLocaleLowerCase('es-PE'))).size===autores.length,
      'No repitas un mismo autor en el libro.');
    const autor=autores.join('; '); // Campo histórico para compatibilidad.
    exigir(CATEGORIAS.includes(b.categoria),'Selecciona una categoría válida.');
    let anio=null;
    if (b.anio!=='' && b.anio!==null && b.anio!==undefined) anio=entero(b.anio,'Año',1000,new Date().getFullYear()+1);
    const descripcion=b.descripcion?texto(b.descripcion,'la descripción',1,500):'';
    return {cod,titulo,autor,autores,categoria:b.categoria,anio,descripcion};
  }
  function guardarAutores(libroId, autores) {
    ejecutar('DELETE FROM libro_autores WHERE libro_id=?',libroId);
    autores.forEach((nombre,i)=>ejecutar('INSERT INTO libro_autores(libro_id,posicion,nombre) VALUES(?,?,?)',libroId,i+1,nombre));
  }
  app.post('/api/libros',ruta((_s,_r,req)=>transaccion(()=>{
    const b=req.body,d=datosLibro(b),cantidad=entero(b.cantidad,'Cantidad de ejemplares',1,100);
    exigir(!uno('SELECT id FROM libros WHERE codigo=?',d.cod),'Ya existe un libro con ese código.',409);
    const r=ejecutar('INSERT INTO libros(codigo,titulo,autor,categoria,anio,descripcion) VALUES(?,?,?,?,?,?)',
      d.cod,d.titulo,d.autor,d.categoria,d.anio,d.descripcion);
    const libroId=Number(r.lastInsertRowid);
    guardarAutores(libroId,d.autores);
    for(let n=1;n<=cantidad;n++)
      ejecutar('INSERT INTO ejemplares(libro_id,codigo) VALUES(?,?)',libroId,d.cod+'-'+String(n).padStart(3,'0'));
    return {id:libroId};
  }),true,['bibliotecario']));
  app.put('/api/libros/:id',ruta((_s,_r,req)=>transaccion(()=>{
    const l=uno('SELECT id FROM libros WHERE id=?',req.params.id);
    exigir(l,'Libro no encontrado.',404);
    const d=datosLibro(req.body);
    exigir(!uno('SELECT id FROM libros WHERE codigo=? AND id<>?',d.cod,l.id),'Ya existe otro libro con ese código.',409);
    ejecutar('UPDATE libros SET codigo=?,titulo=?,autor=?,categoria=?,anio=?,descripcion=? WHERE id=?',
      d.cod,d.titulo,d.autor,d.categoria,d.anio,d.descripcion,l.id);
    guardarAutores(l.id,d.autores);
  }),true,['bibliotecario']));
  app.post('/api/libros/:id/ejemplares',ruta((_s,_r,req)=>transaccion(()=>{
    const l=uno('SELECT id FROM libros WHERE id=?',req.params.id);
    exigir(l,'Libro no encontrado.',404);
    const cod=codigo(req.body.codigo,'código de ejemplar');
    exigir(!uno('SELECT id FROM ejemplares WHERE codigo=?',cod),'Ese código de ejemplar ya existe.',409);
    ejecutar('INSERT INTO ejemplares(libro_id,codigo) VALUES(?,?)',l.id,cod);
  }),true,['bibliotecario']));
  // Cada copia puede corregir su código, sin alterar préstamos ni reservas activos.
  app.put('/api/ejemplares/:id',ruta((_s,_r,req)=>transaccion(()=>{
    const e=uno('SELECT * FROM ejemplares WHERE id=?',req.params.id);
    exigir(e,'Ejemplar no encontrado.',404);
    exigir(!['prestado','reservado'].includes(e.estado),
      'No se puede modificar el código de una copia prestada o reservada.',409);
    const cod=codigo(req.body.codigo,'código de ejemplar');
    exigir(!uno('SELECT id FROM ejemplares WHERE codigo=? AND id<>?',cod,e.id),
      'Ya existe un ejemplar con ese código.',409);
    ejecutar('UPDATE ejemplares SET codigo=? WHERE id=?',cod,e.id);
  }),true,['bibliotecario']));
  app.patch('/api/ejemplares/:id/estado',ruta((_s,_r,req)=>transaccion(()=>{
    const e=uno('SELECT * FROM ejemplares WHERE id=?',req.params.id);
    exigir(e,'Ejemplar no encontrado.',404);
    exigir(['disponible','mantenimiento','baja'].includes(req.body.estado),'Elige un estado válido.');
    exigir(!['reservado','prestado'].includes(e.estado),'No se puede cambiar un ejemplar reservado o prestado.',409);
    ejecutar('UPDATE ejemplares SET estado=? WHERE id=?',req.body.estado,e.id);
  }),true,['bibliotecario']));

  // ---------------- SPRINT 2: solicitudes ----------------
  const datosSolicitudes = (u) => varios(`SELECT s.*,e.codigo AS ejemplar_codigo,e.sala AS ejemplar_sala,e.estante AS ejemplar_estante,e.fila AS ejemplar_fila,
      a.nombres||' '||a.apellidos AS estudiante,a.codigo AS estudiante_codigo,
      l.titulo,l.codigo AS libro_codigo FROM solicitudes s
      JOIN usuarios a ON a.id=s.estudiante_id JOIN libros l ON l.id=s.libro_id
      LEFT JOIN ejemplares e ON e.id=s.ejemplar_id
      ${u.rol==='estudiante'?'WHERE s.estudiante_id=?':''} ORDER BY s.id DESC`,
      ...(u.rol==='estudiante'?[u.id]:[]));
  app.get('/api/solicitudes',ruta(({u})=>datosSolicitudes(u)));
  app.post('/api/solicitudes',ruta(({u},_res,req)=>transaccion(()=>{
    const libroId=entero(req.body.libro_id,'Libro');
    exigir(uno('SELECT id FROM libros WHERE id=?',libroId),'Libro no encontrado.',404);
    exigir(uno("SELECT id FROM ejemplares WHERE libro_id=? AND estado='disponible'",libroId),
      'No hay ejemplares disponibles para solicitar.',409);
    exigir(!uno("SELECT id FROM solicitudes WHERE estudiante_id=? AND libro_id=? AND estado IN ('pendiente','aprobada')",u.id,libroId),
      'Ya tienes una solicitud abierta de este libro.',409);
    comprobarBloqueo(u.id);
    revisarCupo(u.id);
    const r=ejecutar('INSERT INTO solicitudes(estudiante_id,libro_id,fecha) VALUES(?,?,?)',u.id,libroId,fechaHora());
    return {id:Number(r.lastInsertRowid)};
  }),true,['estudiante']));
  app.patch('/api/solicitudes/:id/cancelar',ruta(({u},_res,req)=>transaccion(()=>{
    const s=uno('SELECT * FROM solicitudes WHERE id=? AND estudiante_id=?',req.params.id,u.id);
    exigir(s,'Solicitud no encontrada.',404);
    exigir(['pendiente','aprobada'].includes(s.estado),'Ya no se puede cancelar esta solicitud.',409);
    if(s.ejemplar_id)
      ejecutar("UPDATE ejemplares SET estado='disponible' WHERE id=? AND estado='reservado'",s.ejemplar_id);
    ejecutar("UPDATE solicitudes SET estado='cancelada' WHERE id=?",s.id);
  }),true,['estudiante']));

  app.patch('/api/solicitudes/:id/resolver',ruta(({u},_res,req)=>transaccion(()=>{
    const s=uno('SELECT * FROM solicitudes WHERE id=?',req.params.id);
    exigir(s,'Solicitud no encontrada.',404);
    exigir(s.estado==='pendiente','Esta solicitud ya fue atendida.',409);
    const accion=req.body.accion;
    exigir(['aprobar','rechazar'].includes(accion),'Selecciona aprobar o rechazar.');
    if(accion==='rechazar'){
      const motivo=texto(req.body.motivo,'el motivo',3,300);
      ejecutar("UPDATE solicitudes SET estado='rechazada',motivo=?,decidido_por=?,decision_fecha=? WHERE id=?",
        motivo,u.id,fechaHora(),s.id);
      return;
    }
    const a=uno('SELECT * FROM usuarios WHERE id=?',s.estudiante_id);
    exigir(a?.activo&&a.vigente,'Este estudiante está inactivo o no vigente.',409);
    comprobarBloqueo(s.estudiante_id);
    // Las solicitudes antiguas también deben respetar el máximo al aprobarlas.
    const c=cupoEstudiante(s.estudiante_id);
    exigir(c.activos+c.aprobadas < limite, c.activos>=limite ? avisoLimite : avisoPedidos,409);
    const e=uno("SELECT * FROM ejemplares WHERE libro_id=? AND estado='disponible' ORDER BY id LIMIT 1",s.libro_id);
    exigir(e,'Ya no quedan copias disponibles.',409);
    ejecutar("UPDATE ejemplares SET estado='reservado' WHERE id=?",e.id);
    ejecutar("UPDATE solicitudes SET estado='aprobada',ejemplar_id=?,decidido_por=?,decision_fecha=? WHERE id=?",
      e.id,u.id,fechaHora(),s.id);
  }),true,['bibliotecario']));

  // ---------------- SPRINT 2: entregas y devoluciones ----------------
  const prestamosSQL = `SELECT p.*,e.codigo AS ejemplar_codigo,e.sala AS ejemplar_sala,e.estante AS ejemplar_estante,e.fila AS ejemplar_fila, l.titulo,l.codigo AS libro_codigo,
    a.nombres||' '||a.apellidos AS estudiante,a.codigo AS estudiante_codigo
    FROM prestamos p JOIN ejemplares e ON e.id=p.ejemplar_id JOIN libros l ON l.id=e.libro_id
    JOIN usuarios a ON a.id=p.estudiante_id`;
  app.get('/api/prestamos',ruta(()=>{detectarPerdidas();return varios(prestamosSQL+' ORDER BY p.id DESC').map(p=>({...p,perdido:!!uno('SELECT id FROM perdidas WHERE prestamo_id=? AND resuelta_en IS NULL',p.id)}));},true,puedeEditar));
  function entregar(s, bibliotecarioId, vence) {
    exigir(s.estado==='aprobada','Primero se debe aprobar la solicitud.',409);
    const estudiante=uno('SELECT * FROM usuarios WHERE id=?',s.estudiante_id);
    exigir(estudiante?.activo&&estudiante.vigente,'El estudiante está inactivo o no vigente.',409);
    comprobarBloqueo(s.estudiante_id);
    const n=uno('SELECT COUNT(*) AS total FROM prestamos WHERE estudiante_id=? AND devolucion IS NULL',s.estudiante_id).total;
    exigir(n<limite,avisoLimite,409);
    const e=uno('SELECT * FROM ejemplares WHERE id=?',s.ejemplar_id);
    exigir(e?.estado==='reservado','El ejemplar ya no está reservado.',409);
    const fechaEntrega=hoy();
    validarVencimientoPrestamo(vence,fechaEntrega);
    // Se crea el préstamo y se cambia el ejemplar juntos.
    const r=ejecutar('INSERT INTO prestamos(solicitud_id,estudiante_id,ejemplar_id,fecha,vence,entregado_por) VALUES(?,?,?,?,?,?)',
      s.id,s.estudiante_id,e.id,fechaEntrega,vence,bibliotecarioId);
    ejecutar("UPDATE ejemplares SET estado='prestado' WHERE id=?",e.id);
    ejecutar("UPDATE solicitudes SET estado='entregada' WHERE id=?",s.id);
    return {id:Number(r.lastInsertRowid)};
  }
  app.post('/api/solicitudes/:id/entregar',ruta(({u},_res,req)=>transaccion(()=>{
    const s=uno('SELECT * FROM solicitudes WHERE id=?',req.params.id);
    exigir(s,'Solicitud no encontrada.',404);
    return entregar(s,u.id,req.body.vence || masDias(hoy(),DIAS_MAX_PRESTAMO));
  }),true,['bibliotecario']));
  app.post('/api/prestamos/directo',ruta(({u},_res,req)=>transaccion(()=>{
    const estudianteId=entero(req.body.estudiante_id,'Estudiante'), libroId=entero(req.body.libro_id,'Libro');
    const estudiante=uno("SELECT * FROM usuarios WHERE id=? AND rol='estudiante' AND activo=1 AND vigente=1",estudianteId);
    exigir(estudiante,'El estudiante no está activo.',409);
    comprobarBloqueo(estudianteId);
    exigir(uno('SELECT id FROM libros WHERE id=?',libroId),'Libro no encontrado.',404);
    let s=uno("SELECT * FROM solicitudes WHERE estudiante_id=? AND libro_id=? AND estado IN ('pendiente','aprobada')",estudianteId,libroId);
    const ejemplarId=req.body.ejemplar_id ? entero(req.body.ejemplar_id,'Ejemplar') : null;
    if(s?.estado==='aprobada') {
      exigir(!ejemplarId || s.ejemplar_id===ejemplarId, 'La solicitud ya tiene otra copia reservada.',409);
    } else {
      // Si ya había una solicitud pendiente, se aprovecha ese mismo cupo.
      if (!s) revisarCupo(estudianteId);
      const c=cupoEstudiante(estudianteId);
      exigir(c.activos+c.aprobadas < limite, c.activos>=limite ? avisoLimite : avisoPedidos,409);
      const e=ejemplarId?
        uno("SELECT * FROM ejemplares WHERE id=? AND libro_id=? AND estado='disponible'",ejemplarId,libroId):
        uno("SELECT * FROM ejemplares WHERE libro_id=? AND estado='disponible' ORDER BY id LIMIT 1",libroId);
      exigir(e,'No queda ningún ejemplar disponible.',409);
      if (!s) {
        const r=ejecutar('INSERT INTO solicitudes(estudiante_id,libro_id,fecha) VALUES(?,?,?)',estudianteId,libroId,fechaHora());
        s=uno('SELECT * FROM solicitudes WHERE id=?',Number(r.lastInsertRowid));
      }
      ejecutar("UPDATE ejemplares SET estado='reservado' WHERE id=?",e.id);
      ejecutar("UPDATE solicitudes SET estado='aprobada',ejemplar_id=?,decidido_por=?,decision_fecha=? WHERE id=?",e.id,u.id,fechaHora(),s.id);
      s=uno('SELECT * FROM solicitudes WHERE id=?',s.id);
    }
    return entregar(s,u.id,req.body.vence || masDias(hoy(),DIAS_MAX_PRESTAMO));
  }),true,['bibliotecario']));
  app.post('/api/prestamos/:id/devolver',ruta(({u},_res,req)=>transaccion(()=>{
    const p=uno('SELECT * FROM prestamos WHERE id=?',req.params.id);
    exigir(p,'Préstamo no encontrado.',404);
    exigir(!p.devolucion,'Este préstamo ya fue devuelto.',409);
    exigir(!uno('SELECT id FROM perdidas WHERE prestamo_id=? AND resuelta_en IS NULL',p.id),'Primero registra la recuperación de la pérdida.',409);
    const condicion=req.body.condicion;
    exigir(['bueno','mantenimiento'].includes(condicion),'Indica si el libro está bien o necesita mantenimiento.');
    ejecutar('UPDATE prestamos SET devolucion=?,recibido_por=?,condicion=? WHERE id=?',hoy(),u.id,condicion,p.id);
    ejecutar('UPDATE ejemplares SET estado=? WHERE id=?',condicion==='bueno'?'disponible':'mantenimiento',p.ejemplar_id);
  }),true,['bibliotecario']));

  // Sprints 3 y 4: rutas de seguimiento, mantenimiento y reportes.
  ({comprobarBloqueo,detectarPerdidas}=registrarAvanzado(app,ruta));

  registrarMejoras(app,ruta);

  // Archivos del frontend compilado. En desarrollo también se puede usar Vite.
  const dist=resolve('dist');
  if(existsSync(resolve(dist,'index.html'))){
    app.use(express.static(dist));
    app.get('/{*ruta}',(req,res)=>res.sendFile(resolve(dist,'index.html')));
  }
  app.use((err,_req,res,_next)=>{
    if(res.headersSent) return;
    const conocido=err.status || (String(err.message).includes('UNIQUE constraint')?409:0);
    if (!conocido || conocido >= 500) console.error('Problema en servidor:',err.message);
    res.status(conocido||500).json({error: conocido?err.message:'Ocurrió un problema inesperado en el servidor.'});
  });
  return app;
}
