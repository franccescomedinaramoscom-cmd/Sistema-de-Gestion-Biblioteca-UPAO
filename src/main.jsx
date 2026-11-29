import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BookOpen, LayoutDashboard, Search, ClipboardList, BookCopy, Users, Handshake,
  LogOut, Plus, X, Check, CheckCircle2, AlertCircle, ArrowRight, RefreshCw, Pencil, Library,
  UserRound, CalendarDays, Eye, ChevronDown } from 'lucide-react';
import './styles.css';
import VistaAvanzada from './avanzado.jsx';

let csrf = '';
async function api(url, metodo='GET', datos) {
  const r = await fetch('/api'+url, {
    method:metodo, credentials:'same-origin',
    headers: {'Content-Type':'application/json', ...(metodo!=='GET'?{'X-CSRF-Token':csrf}:{})},
    ...(datos!==undefined?{body:JSON.stringify(datos)}:{})
  });
  let respuesta = {};
  try { respuesta = await r.json(); } catch {}
  if (!r.ok) throw new Error(respuesta.error || 'No se pudo completar la operación.');
  return respuesta;
}
const nombreCompleto = u => [u?.nombres,u?.apellidos].filter(Boolean).join(' ');
const fechaCorta = v => v ? new Date(v.length===10 ? v+'T12:00:00' : v).toLocaleDateString('es-PE') : '—';
const estados = {pendiente:'Pendiente',aprobada:'Aprobada',rechazada:'Rechazada',entregada:'Entregada',cancelada:'Cancelada',
  disponible:'Disponible',nodisponible:'No disponible',perdido:'Perdido',reservado:'Reservado',prestado:'Prestado',mantenimiento:'Mantenimiento',baja:'De baja',activo:'Activo',vencido:'Vencido',devuelto:'Devuelto'};
const marcas = ['#d5e5fa','#ede0cb','#d5eadc','#f1dada','#ded8ee','#f4e4b5'];
const iconos = {inicio:LayoutDashboard,catalogo:BookOpen,mis:ClipboardList,solicitudes:ClipboardList,
  prestamos:Handshake,estudiantes:Users,historial:ClipboardList,cuenta:UserRound,recuperacion:UserRound,sanciones:AlertCircle,
  renovaciones:RefreshCw,perdidas:BookCopy,personal:Users,carreras:Library,inventario:BookCopy,
  vencidos:CalendarDays,reportes:ClipboardList,indicadores:LayoutDashboard,ajustes:Pencil,padron:Users,alertas:AlertCircle,reposiciones:BookCopy};

function Etiqueta({estado}) { return <span className={'etiqueta etiqueta-'+estado}>{estados[estado] || estado}</span>; }
function Vacio({titulo,detalle='Prueba otra búsqueda o actualiza la información.'}) {
  return <div className="vacio"><BookOpen size={30}/><h3>{titulo}</h3><p>{detalle}</p></div>;
}
function Boton({children,secundario=false,...props}) { return <button className={'boton '+(secundario?'secundario':'')} {...props}>{children}</button>; }
function Campo({label,children,ayuda}) { return <label className="campo"><span>{label}</span>{children}{ayuda&&<small>{ayuda}</small>}</label>; }
function Modal({titulo,subtitulo,onCerrar,children}) {
  useEffect(()=>{const f=e=>e.key==='Escape'&&onCerrar();window.addEventListener('keydown',f);return()=>window.removeEventListener('keydown',f)},[onCerrar]);
  return <div className="modal-fondo" onMouseDown={e=>e.target===e.currentTarget&&onCerrar()}>
    <section className="modal" role="dialog" aria-modal="true" aria-label={titulo}>
      <div className="modal-encabezado"><div><h2>{titulo}</h2>{subtitulo&&<p>{subtitulo}</p>}</div><button className="icono-boton" onClick={onCerrar} title="Cerrar"><X/></button></div>
      {children}
    </section>
  </div>;
}
// Administración académica: cambios trazables, solo para el rol administrador.
function GestionCarreras({cerrar,alActualizar}) {
  const [carreras,setCarreras]=useState([]);
  const [historial,setHistorial]=useState([]);
  const [editando,setEditando]=useState(null);
  const [error,setError]=useState('');
  const [mensaje,setMensaje]=useState('');
  const [guardando,setGuardando]=useState(false);
  const [cargando,setCargando]=useState(true);
  async function cargar() {
    try {
      const [lista,movimientos]=await Promise.all([api('/carreras/gestion'),api('/carreras/historial')]);
      setCarreras(lista);setHistorial(movimientos);setError('');
    } catch (e) { setError(e.message); }
    finally { setCargando(false); }
  }
  useEffect(()=>{cargar()},[]);
  async function guardar(e) {
    e.preventDefault();
    setError('');setMensaje('');setGuardando(true);
    const f=new FormData(e.currentTarget);
    const nombre=String(f.get('nombre')||'').trim();
    const ciclos=Number(f.get('ciclos'));
    try {
      await api(editando?'/carreras/'+editando.id:'/carreras',editando?'PATCH':'POST',{nombre,ciclos});
      setMensaje(editando?'Carrera actualizada. El cambio quedó registrado.':'Carrera agregada correctamente.');
      setEditando(null);
      await cargar();
      await alActualizar();
    } catch (e) {setError(e.message);}
    finally {setGuardando(false);}
  }
  return <Modal titulo="Administrar carreras y ciclos" subtitulo="Puedes registrar carreras y actualizar sus nombres o cantidad máxima de ciclos sin perder el historial." onCerrar={cerrar}>
    {error&&<div className="aviso error" role="alert"><AlertCircle size={17}/>{error}</div>}
    {mensaje&&<div className="aviso exito" role="status"><CheckCircle2 size={17}/>{mensaje}</div>}
    <div className="carreras-resumen"><b>{carreras.length}</b><span>carreras registradas</span><small>El total se actualiza al agregar una carrera.</small></div>
    <h3>{editando?'Editar carrera':'Nueva carrera'}</h3>
    <form key={editando?.id||'crear'} className="formulario carreras-form" onSubmit={guardar}>
      <Campo label="Nombre de la carrera *"><input name="nombre" defaultValue={editando?.nombre||''} minLength={3} maxLength={120} required placeholder="Ej. Ingeniería de Sistemas e Inteligencia Artificial"/></Campo>
      <Campo label="Número máximo de ciclos *"><input name="ciclos" type="number" min="1" max="20" step="1" defaultValue={editando?.ciclos??10} required/></Campo>
      {editando&&<p className="ayuda-linea">{editando.estudiantes_registrados} estudiante(s) vinculados. Ciclo más alto registrado: {editando.ciclo_mayor_inscrito}. No se permite reducir el máximo por debajo de ese ciclo.</p>}
      <div className="modal-acciones">
        {editando&&<Boton type="button" secundario onClick={()=>setEditando(null)}>Cancelar edición</Boton>}
        <Boton type="submit" disabled={guardando}>{guardando?'Guardando...':editando?'Guardar cambios':'Agregar carrera'}</Boton>
      </div>
    </form>
    <h3>Carreras registradas</h3>
    {cargando?<p className="texto-apagado">Cargando carreras...</p>:<div className="tabla-scroll carreras-tabla"><table><thead><tr><th>Carrera</th><th>Ciclos</th><th>Estudiantes</th><th>Acción</th></tr></thead><tbody>
      {carreras.map(c=><tr key={c.id}><td><b>{c.nombre}</b></td><td>{c.ciclos}</td><td>{c.estudiantes_registrados}</td><td><button className="enlace" onClick={()=>{setEditando(c);setError('');setMensaje('')}}>Editar</button></td></tr>)}
    </tbody></table></div>}
    <details className="carreras-historial"><summary>Ver historial de cambios ({historial.length})</summary>
      <p className="texto-apagado">Cada modificación conserva el nombre, los ciclos anteriores y nuevos, la fecha y el administrador responsable. Se muestran los últimos 200 movimientos.</p>
      {historial.length?<div className="tabla-scroll carreras-tabla"><table><thead><tr><th>Fecha</th><th>Carrera</th><th>Antes</th><th>Después</th><th>Responsable</th></tr></thead><tbody>
        {historial.map(h=><tr key={h.id}><td>{new Date(h.fecha).toLocaleString('es-PE')}</td><td>{h.nombre_actual}</td><td>{h.accion==='creada'?'Creación':h.nombre_anterior+' · '+h.ciclos_anteriores+' ciclos'}</td><td>{h.nombre_nuevo+' · '+h.ciclos_nuevos+' ciclos'}</td><td>{h.responsable}</td></tr>)}
      </tbody></table></div>:<p className="texto-apagado">Todavía no hay modificaciones registradas.</p>}
    </details>
  </Modal>;
}

function Portada({libro,mini=false}) {
  const color=marcas[(libro.id-1)%marcas.length];
  return <div className={'portada '+(mini?'portada-mini':'')} style={{background:color}}>
    <div className="portada-linea"></div><BookOpen size={mini?22:35} strokeWidth={1.4}/>
    {!mini&&<div className="portada-texto">BIBLIOTECA<br/>UPAO</div>}
  </div>;
}

function Login({alEntrar}) {
  const [usuario,setUsuario]=useState('');const [clave,setClave]=useState('');
  const [ver,setVer]=useState(false);const [olvide,setOlvide]=useState(false);const [error,setError]=useState('');const [cargando,setCargando]=useState(false);
  async function ingresar(e){e.preventDefault();setError('');setCargando(true);
    try{const r=await api('/login','POST',{usuario,clave});csrf=r.csrf;alEntrar(r.usuario)}
    catch(err){setError(err.message)}finally{setCargando(false)}
  }
  return <main className="acceso">
    <section className="acceso-lado"><div className="marca-blanca"><BookOpen size={28}/> BIBLIOTECA <b>UPAO</b></div>
      <div className="acceso-texto">
        <h1>Encuentra el libro que necesitas.</h1>
        <p>Busca un libro, revisa si hay copias disponibles y solicita tu préstamo.</p>
      </div>
      <div className="dibujo-libros"><div className="libro-lomo lomo-uno">UPAO</div><div className="libro-lomo lomo-dos">INGENIERÍA</div><div className="libro-lomo lomo-tres">LECTURA</div><div className="libro-lomo lomo-cuatro">CIENCIA</div></div>
      
    </section>
    <section className="acceso-formulario"><div className="login-caja">
      <div className="login-icono"><BookOpen size={30}/></div>
      <span className="texto-apagado">Bienvenido de nuevo</span><h2>Ingresa a tu biblioteca</h2>
      <p className="texto-apagado">Ingresa con tu ID de 9 dígitos, comenzando con 000.</p>
      <form onSubmit={ingresar}>
        <Campo label="ID de usuario"><input autoFocus autoComplete="username" type="text" inputMode="numeric" minLength={9} maxLength={9} pattern="000[0-9]{6}" title="9 dígitos, comenzando con 000" value={usuario} onChange={e=>setUsuario(e.target.value)} placeholder="Ingresa tu ID" required/></Campo>
        <Campo label="Contraseña"><div className="campo-clave"><input value={clave} onChange={e=>setClave(e.target.value)} type={ver?'text':'password'} placeholder="Tu contraseña" minLength={8} maxLength={10} required/><button type="button" onClick={()=>setVer(!ver)} aria-label="Mostrar contraseña"><Eye size={18}/></button></div></Campo>
        {error&&<div className="aviso error"><AlertCircle size={17}/>{error}</div>}
        <Boton type="submit" disabled={cargando} style={{width:'100%',justifyContent:'center',marginTop:8}}>{cargando?'Ingresando...':'Ingresar al sistema'} <ArrowRight size={18}/></Boton>
      </form>
      <button type="button" className="enlace" onClick={()=>setOlvide(!olvide)}>¿Olvidaste tu contraseña?</button>
      {olvide&&<div className="aviso">Para recuperar tu cuenta, solicita ayuda al administrador de biblioteca. Por seguridad se verificará tu identidad antes del cambio. No se envían correos automáticos.</div>}

    </div></section>
  </main>;
}

function FormularioLibro({registro,guardar,cerrar,categorias}) {
  const editando=!!registro?.id;
  const [form,setForm]=useState({codigo:registro?.codigo||'',titulo:registro?.titulo||'',
    autores:registro?.autores?.length?[...registro.autores]:[registro?.autor||''],
    categoria:registro?.categoria||'',anio:registro?.anio||'',descripcion:registro?.descripcion||'',cantidad:'1'});
  const cambiar=(k,v)=>setForm(f=>({...f,[k]:v}));
  const cambiarAutor=(i,v)=>setForm(f=>({...f,autores:f.autores.map((a,j)=>i===j?v:a)}));
  const agregarAutor=()=>setForm(f=>({...f,autores:[...f.autores,'']}));
  const quitarAutor=i=>setForm(f=>({...f,autores:f.autores.filter((_,j)=>i!==j)}));
  return <Modal titulo={editando?'Editar libro':'Agregar un libro'} subtitulo="Registra los datos del título, los autores y sus ejemplares." onCerrar={cerrar}>
    <form className="formulario" onSubmit={e=>{e.preventDefault();guardar(form)}}>
      <div className="form-dos"><Campo label="Código del libro *"><input value={form.codigo} onChange={e=>cambiar('codigo',e.target.value)} placeholder="LIB-101" required/></Campo><Campo label="Categoría *"><select value={form.categoria} onChange={e=>cambiar('categoria',e.target.value)} required><option value="">Seleccionar</option>{categorias.map(c=><option key={c}>{c}</option>)}</select></Campo></div>
      <Campo label="Título *"><input value={form.titulo} onChange={e=>cambiar('titulo',e.target.value)} required minLength={2}/></Campo>
      <fieldset className="autores-grupo"><legend>Autores *</legend>
        <p className="ayuda-linea">Escribe cada autor por separado, en el orden en que aparece en el libro.</p>
        {form.autores.map((nombre,i)=><div className="autor-fila" key={i}>
          <Campo label={`Autor ${i+1}`}><input value={nombre} onChange={e=>cambiarAutor(i,e.target.value)} placeholder="Nombre y apellido" required minLength={2} maxLength={120}/></Campo>
          {form.autores.length>1&&<button className="enlace rojo" type="button" onClick={()=>quitarAutor(i)} aria-label={`Quitar autor ${i+1}`}>Quitar</button>}
        </div>)}
        <button type="button" className="enlace" disabled={form.autores.length>=20} onClick={agregarAutor}><Plus size={16}/> Agregar otro autor</button>
      </fieldset>
      <Campo label="Año de publicación"><input type="number" value={form.anio} onChange={e=>cambiar('anio',e.target.value)} min={1000} max={new Date().getFullYear()+1}/></Campo>
      <Campo label="Descripción (opcional)"><textarea rows={2} value={form.descripcion} onChange={e=>cambiar('descripcion',e.target.value)}/></Campo>
      {!editando&&<Campo label="Cantidad de ejemplares iniciales *" ayuda="Cada copia recibe un código único, por ejemplo LIB-101-001."><input type="number" min="1" max="100" step="1" required value={form.cantidad} onChange={e=>cambiar('cantidad',e.target.value)}/></Campo>}
      <div className="modal-acciones"><Boton secundario type="button" onClick={cerrar}>Cancelar</Boton><Boton type="submit"><Check size={16}/> {editando?'Guardar cambios':'Registrar libro'}</Boton></div>
    </form>
  </Modal>;
}


// HU-09: la recuperación se realiza con el administrador, sin correos automáticos.
function RecuperacionClaves({api,alCerrarSesion}) {
  const [personas,setPersonas]=useState([]);
  const [seleccion,setSeleccion]=useState(null);
  const [clave,setClave]=useState('');
  const [confirmar,setConfirmar]=useState('');
  const [identidad,setIdentidad]=useState(false);
  const [mensaje,setMensaje]=useState('');
  const [error,setError]=useState('');
  const [guardando,setGuardando]=useState(false);
  useEffect(()=>{
    api('/usuarios/recuperacion')
      .then(setPersonas)
      .catch(e=>setError(e.message));
  },[]);
  function cerrar(){setSeleccion(null);setClave('');setConfirmar('');setIdentidad(false);}
  async function restablecer(e){
    e.preventDefault();setError('');setGuardando(true);
    try {
      const r=await api('/usuarios/'+seleccion.id+'/restablecer','POST',{
        nueva:clave,confirmar,identidad_verificada:identidad
      });
      cerrar();
      if(r.reingresar){await alCerrarSesion();return;}
      setMensaje('Contraseña actualizada. La persona deberá iniciar sesión nuevamente.');
    }catch(e){setError(e.message)}finally{setGuardando(false)}
  }
  return <section className="tarjeta tabla-tarjeta">
    <div className="seccion-titulo"><div><h2>Recuperación de cuentas</h2><p>Comprueba la identidad de la persona antes de establecer otra contraseña.</p></div></div>
    {mensaje&&<div className="aviso exito" role="status">{mensaje}</div>}
    {error&&<div className="aviso error" role="alert">{error}</div>}
    <div className="tabla-scroll"><table><thead><tr><th>Usuario</th><th>Código</th><th>Correo</th><th>Rol</th><th>Acción</th></tr></thead>
      <tbody>{personas.map(p=><tr key={p.id}><td>{nombreCompleto(p)}</td><td>{p.codigo}</td><td>{p.correo}</td><td>{p.rol}</td><td><button className="enlace" onClick={()=>{setError('');setSeleccion(p)}}>Restablecer</button></td></tr>)}</tbody></table></div>
    {seleccion&&<Modal titulo="Restablecer contraseña" subtitulo={nombreCompleto(seleccion)+' · '+seleccion.correo} onCerrar={cerrar}>
      <form className="formulario" onSubmit={restablecer}>
        <Campo label="Contraseña nueva"><input type="password" pattern="[A-Za-z0-9]{8,10}" minLength={8} maxLength={10} value={clave} onChange={e=>setClave(e.target.value)} required/></Campo>
        <Campo label="Confirmar contraseña"><input type="password" pattern="[A-Za-z0-9]{8,10}" value={confirmar} onChange={e=>setConfirmar(e.target.value)} required/></Campo>
        <label className="ayuda-linea"><input type="checkbox" checked={identidad} onChange={e=>setIdentidad(e.target.checked)} required/> He comprobado la identidad de esta persona.</label>
        <p className="ayuda-linea">Entre 8 y 10 letras o números, sin espacios ni símbolos. La sesión anterior dejará de funcionar.</p>
        <div className="modal-acciones"><Boton secundario type="button" onClick={cerrar}>Cancelar</Boton><Boton type="submit" disabled={guardando}>{guardando?'Guardando...':'Restablecer contraseña'}</Boton></div>
      </form>
    </Modal>}
  </section>;
}

function App(){
  const [yo,setYo]=useState(null);const [inicializando,setInicializando]=useState(true);
  const [vista,setVista]=useState('inicio');const [libros,setLibros]=useState([]);const [solicitudes,setSolicitudes]=useState([]);
  const [prestamos,setPrestamos]=useState([]);const [estudiantes,setEstudiantes]=useState([]);const [carreras,setCarreras]=useState([]);
  const [config,setConfig]=useState({hoy:'',categorias:[],diasPrestamo:7,maximoPrestamos:3});
  const [cupo,setCupo]=useState(null);
  const [cargando,setCargando]=useState(false);const [modal,setModal]=useState(null);
  const [mensaje,setMensaje]=useState('');const [error,setError]=useState('');
  const [buscar,setBuscar]=useState('');const [categoria,setCategoria]=useState('');
  const [filtroSolicitud,setFiltroSolicitud]=useState('todas');
  const rol=yo?.rol,esAlumno=rol==='estudiante',esBiblio=rol==='bibliotecario',esAdmin=rol==='administrador';

  useEffect(()=>{api('/me').then(r=>{csrf=r.csrf;setYo(r.usuario)}).catch(()=>setYo(null)).finally(()=>setInicializando(false))},[]);
  async function actualizar(usuario=yo){
    if(!usuario)return;
    const sesionActual=csrf;
    try{
      const urls=['/libros','/solicitudes','/carreras','/config'];
      if(usuario.rol!=='estudiante')urls.push('/prestamos','/estudiantes');
      else urls.push('/cupo');
      const r=await Promise.all(urls.map(u=>api(u)));
      if(csrf!==sesionActual)return;
      setLibros(r[0]);setSolicitudes(r[1]);setCarreras(r[2]);setConfig(r[3]);
      if(usuario.rol!=='estudiante'){setPrestamos(r[4]);setEstudiantes(r[5]);setCupo(null)}
      else setCupo(r[4]);
    }catch(err){if(csrf===sesionActual)setError(err.message)}
  }
  useEffect(()=>{if(yo)actualizar(yo)},[yo]);
  // El docente puede abrir una URL de Jira y llegar a un formulario REAL después de entrar.
  // El enlace nunca concede permisos: las funciones protegidas siguen verificándose en el servidor.
  useEffect(()=>{
    if(!yo)return;
    const q=new URLSearchParams(window.location.search);
    const destino=q.get('vista'),accion=q.get('accion');
    if(destino==='estudiantes' && yo.rol!=='estudiante'){
      setVista('estudiantes');
    } else if(destino==='catalogo'){
      setVista('catalogo');
      if(accion==='nuevo-libro' && yo.rol==='bibliotecario')setModal({tipo:'libro'});
    } else if(destino==='mis' && yo.rol==='estudiante')setVista('mis');
    else if(destino==='solicitudes' && yo.rol!=='estudiante')setVista('solicitudes');
    else if(destino==='prestamos' && yo.rol!=='estudiante')setVista('prestamos');
    else if(destino==='recuperacion' && yo.rol==='administrador')setVista('recuperacion');
    else if(destino==='cuenta')setVista('cuenta');
  },[yo]);
  async function accion(url,metodo='POST',datos,mensajeExito='Cambios guardados correctamente.') {
    const sesionActual=csrf;setCargando(true);setError('');setMensaje('');
    try{const resultado=await api(url,metodo,datos);if(csrf!==sesionActual)return null;setModal(null);setMensaje(mensajeExito);await actualizar();return resultado}
    catch(err){if(csrf===sesionActual)setError(err.message);return null}
    finally{if(csrf===sesionActual)setCargando(false)}
  }
  function limpiarSesion(){csrf='';setYo(null);setVista('inicio');setModal(null);setLibros([]);setSolicitudes([]);setPrestamos([]);setEstudiantes([]);setCarreras([]);setCupo(null);setBuscar('');setCategoria('');setFiltroSolicitud('todas');setCargando(false);setError('');setMensaje('');}
  async function salir(){try{await api('/logout','POST');limpiarSesion()}catch(err){setError(err.message);}}
  // Entrega integrada del piloto: menús según rol para los cuatro sprints.
  const nav=[['inicio','Resumen'],['catalogo','Catálogo de libros'],
    ...(esAlumno?[['mis','Mis solicitudes'],['historial','Historial']]:[['solicitudes','Solicitudes'],['prestamos','Préstamos'],['estudiantes','Estudiantes']]),
    ['cuenta','Mi cuenta'],
    ...(!esAlumno?[['padron','Importar padrón académico'],['reportes','Libros más solicitados']]:[]),
    ...(esAdmin?[['reposiciones','Libros por reponer'],['indicadores','Indicadores'],['sanciones','Corregir sanciones'],['personal','Cuentas del personal'],['recuperacion','Restablecer contraseñas'],['ajustes','Ajustes']]:[]),
    ...(esBiblio?[['alertas','Préstamos vencidos'],['sanciones','Sanciones'],['perdidas','Pérdidas de ejemplares'],['renovaciones','Renovaciones'],['inventario','Inventario'],['historial','Historial']]:[])];
  const disponibles=libros.reduce((n,l)=>n+l.disponibles,0);
  const pendientes=solicitudes.filter(s=>s.estado==='pendiente').length;
  const activos=prestamos.filter(p=>!p.devolucion).length;
  const normalizarBusqueda=v=>String(v??'').normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('es-PE').trim().replace(/\s+/g,' ');
  const consulta=normalizarBusqueda(buscar);
  const librosFiltrados=libros.filter(l=>(!categoria||l.categoria===categoria)&&(!consulta||[l.titulo,l.codigo,...(Array.isArray(l.autores)?l.autores:[l.autor])].some(v=>normalizarBusqueda(v).includes(consulta))));
  const solicitudesFiltradas=solicitudes.filter(s=>filtroSolicitud==='todas'||s.estado===filtroSolicitud);
  const sinCupo = esAlumno && cupo && cupo.disponibles===0;
  const avisoCupo = cupo?.activos>=3
    ? 'Solo puedes realizar 3 préstamos al mismo tiempo. Devuelve un libro para pedir otro.'
    : 'Puedes tener hasta 3 libros entre préstamos y solicitudes en proceso. Cancela una solicitud o devuelve un libro para pedir otro.';
  if(inicializando)return <div className="cargando-pantalla">Abriendo Biblioteca UPAO...</div>;
  if(!yo)return <Login alEntrar={setYo}/>;

  const titulos={recuperacion:'Restablecer contraseñas',inicio:'Mi biblioteca',catalogo:'Catálogo de libros',mis:'Mis solicitudes',solicitudes:'Solicitudes de préstamo',prestamos:'Control de préstamos',estudiantes:'Estudiantes',
    historial:'Historial de préstamos',cuenta:'Mi cuenta',sanciones:'Sanciones temporales',renovaciones:'Renovaciones',perdidas:'Pérdidas de ejemplares',
    personal:'Cuentas del personal',carreras:'Carreras y ciclos',inventario:'Inventario consolidado',vencidos:'Préstamos vencidos',
    reportes:'Libros más solicitados',indicadores:'Indicadores de biblioteca',ajustes:'Ajustes del sistema',padron:'Importación académica',alertas:'Alertas por préstamos vencidos',reposiciones:'Libros por reponer'};
  const sub={recuperacion:'Ayuda a recuperar el acceso después de verificar la identidad.',inicio:'Aquí puedes ver lo más importante del sistema.',catalogo:'Consulta los libros y la disponibilidad de sus ejemplares.',mis:'Consulta tus solicitudes de préstamo y su estado.',
    solicitudes:'Aprueba, rechaza o entrega los libros solicitados.',prestamos:'Revisa las entregas y las fechas límite de los libros.',estudiantes:'Consulta los estudiantes registrados en el padrón académico.',
    historial:'Revisa libros entregados y devueltos.',cuenta:'Cuida la seguridad de tu acceso.',sanciones:'Aplica o levanta restricciones temporales.',
    renovaciones:'Amplía el plazo de préstamos elegibles.',perdidas:'Registra pérdidas y recuperaciones.',
    personal:'Registra y administra bibliotecarios y administradores.',carreras:'Mantén los ciclos académicos de cada carrera.',
    inventario:'Consulta el estado de cada copia.',vencidos:'Revisa los préstamos con atraso.',reportes:'Consulta la demanda de libros y descarga el reporte en Excel.',
    indicadores:'Revisa cifras de circulación.',ajustes:'Configura los plazos y las reglas de circulación de la biblioteca.',padron:'Actualiza estudiantes desde el padrón académico autorizado.',alertas:'Verifica los atrasos antes de registrar sanciones.',reposiciones:'Revisa daños, pérdidas y bajas del catálogo.'};
  const abrirAccion=()=>{if(vista==='catalogo'&&esBiblio)setModal({tipo:'libro'});
    if(vista==='prestamos'&&esBiblio)setModal({tipo:'directo'})};
  const botonAgregar=(vista==='catalogo'&&esBiblio)?'Agregar libro':vista==='prestamos'&&esBiblio?'Préstamo presencial':null;

  return <div className="app">
    <aside className="sidebar">
      <div className="sidebar-marca"><div className="marca-icono"><BookOpen size={22}/></div><div><b>Biblioteca UPAO</b><small>Sistema de gestión</small></div></div>
      <div className="sidebar-seccion">MENÚ PRINCIPAL</div>
      <nav>{nav.map(([key,label])=>{const Icono=iconos[key];return <button key={key} className={'nav-enlace '+(vista===key?'activo':'')} title={label} onClick={()=>{setVista(key);setError('');setMensaje('');if(key==='estudiantes'||key==='prestamos')actualizar()}}><Icono size={19}/>{label}{key==='solicitudes'&&pendientes>0&&<span className="nav-numero">{pendientes}</span>}</button>})}</nav>
      <div className="sidebar-abajo">
        <div className="sidebar-perfil"><div className="avatar">{yo.nombres[0]}</div><div><b>{yo.nombres}</b><small>{esAlumno?'Estudiante':esBiblio?'Bibliotecario':'Administrador'}</small></div></div>
        <button onClick={salir} className="nav-enlace cerrar-sesion"><LogOut size={18}/> Cerrar sesión</button>
      </div>
    </aside>
    <div className="contenido">
      <header className="barra-superior"><div className="migajas">Sistema de Biblioteca <span>/</span> <strong>{titulos[vista]}</strong></div><div className="barra-derecha"><span className="rol-badge">{esAlumno?'Estudiante':esBiblio?'Bibliotecario':'Administrador'}</span><span className="avatar avatar-top">{yo.nombres[0]}</span></div></header>
      <main className="pagina">
        <div className="titulo-fila"><div><p className="sobre-titulo">BIBLIOTECA UNIVERSITARIA · UPAO</p><h1>{titulos[vista]}</h1><p className="texto-apagado">{sub[vista]}</p></div><div className="acciones-top"><button className="boton refrescar" title="Actualizar" onClick={()=>actualizar()}><RefreshCw size={17}/></button>{vista==='estudiantes'&&esAdmin&&<Boton secundario onClick={()=>setModal({tipo:'carreras'})}><Library size={17}/>Administrar carreras</Boton>}{botonAgregar&&<Boton onClick={abrirAccion}><Plus size={18}/>{botonAgregar}</Boton>}</div></div>
        {mensaje&&<div className="aviso exito" role="status"><CheckCircle2 size={18}/>{mensaje}<button onClick={()=>setMensaje('')}><X size={16}/></button></div>}
        {error&&<div className="aviso error" role="alert"><AlertCircle size={18}/>{error}<button onClick={()=>setError('')}><X size={16}/></button></div>}

        {vista==='inicio'&&<>
          <div className="bienvenida"><div><span className="bienvenida-top">HOLA, {yo.nombres.toUpperCase()}</span><h2>{esAlumno?'¿Buscamos tu próxima lectura?':'Todo listo para organizar los préstamos'}</h2><p>{esAlumno?'Explora el catálogo y pide el libro que necesites. Puedes revisar el estado desde tus solicitudes.':'Desde aquí puedes registrar libros, atender solicitudes y revisar los préstamos.'}</p><Boton secundario onClick={()=>setVista(esAlumno?'catalogo':'solicitudes')}>{esAlumno?'Explorar catálogo':'Ver solicitudes'} <ArrowRight size={17}/></Boton></div><div className="bienvenida-icono"><BookOpen size={80} strokeWidth={1}/></div></div>
          <div className="estadisticas"><div className="estadistica"><div className="estad-icono azul"><BookOpen size={21}/></div><span>Libros registrados</span><strong>{libros.length}</strong><small>Títulos en el catálogo</small></div>
            <div className="estadistica"><div className="estad-icono verde"><BookCopy size={21}/></div><span>Copias disponibles</span><strong>{disponibles}</strong><small>Listas para solicitar</small></div>
            <div className="estadistica"><div className="estad-icono naranja"><ClipboardList size={21}/></div><span>{esAlumno?'Mis solicitudes':'Solicitudes pendientes'}</span><strong>{esAlumno?solicitudes.length:pendientes}</strong><small>{esAlumno?'Pedidos que has realizado':'Esperando una decisión'}</small></div>
            <div className="estadistica"><div className="estad-icono violeta">{esAlumno?<CheckCircle2 size={21}/>:<Handshake size={21}/>}</div><span>{esAlumno?'Pedidos entregados':'Préstamos activos'}</span><strong>{esAlumno?solicitudes.filter(s=>s.estado==='entregada').length:activos}</strong><small>{esAlumno?'Ya recogiste el libro':'Aún por devolver'}</small></div></div>
          <div className="dos-columnas solo-solicitudes"><section className="tarjeta"><div className="seccion-titulo"><div><h2>Últimas solicitudes</h2><p>Movimientos registrados recientemente</p></div><button className="enlace" onClick={()=>setVista(esAlumno?'mis':'solicitudes')}>Ver todas <ArrowRight size={16}/></button></div>
            {solicitudes.length?solicitudes.slice(0,4).map(s=><div className="registro-chico" key={s.id}><div className="registro-icono"><BookOpen size={19}/></div><div className="registro-datos"><b>{s.titulo}</b><span>{esAlumno?'Tu solicitud':s.estudiante} · {fechaCorta(s.fecha)}</span></div><Etiqueta estado={s.estado}/></div>):<Vacio titulo="Todavía no hay solicitudes" detalle="Cuando se solicite un libro aparecerá aquí."/>}
            </section></div>
        </>}

        {vista==='catalogo'&&<>
          {esAlumno&&cupo&&<div className={'cupo-aviso '+(sinCupo?'cupo-lleno':'')} role="status">
            <div><b>{sinCupo?'Alcanzaste el límite de libros':'Tu límite de préstamos'}</b>
              <p>{sinCupo?avisoCupo:`Tienes ${cupo.ocupados} de ${cupo.limite} lugares ocupados (préstamos y solicitudes). Puedes pedir ${cupo.disponibles} más.`}</p></div>
            <span>{cupo.ocupados}/{cupo.limite}</span>
          </div>}
          <div className="busqueda-fila"><div className="buscar-input"><Search size={20}/><input placeholder="Buscar por título, autor o código..." value={buscar} onChange={e=>setBuscar(e.target.value)}/></div><select value={categoria} onChange={e=>setCategoria(e.target.value)}><option value="">Todas las categorías</option>{config.categorias.map(c=><option key={c}>{c}</option>)}</select></div>
          <div className="resultados">Mostrando {librosFiltrados.length} de {libros.length} títulos</div>
          {librosFiltrados.length?<div className="grid-libros">{librosFiltrados.map(l=><article className="libro-tarjeta" key={l.id}><div className="libro-top"><Portada libro={l}/><Etiqueta estado={l.disponibles?'disponible':'nodisponible'}/></div><div className="libro-info"><span className="categoria-texto">{l.categoria}</span><h3>{l.titulo}</h3><p>{l.autor}</p><small>{l.codigo}{l.anio?' · '+l.anio:''}</small></div><div className="libro-pie"><span><b>{l.disponibles}</b> de {l.total} disponibles</span><div className="libro-botones">{esAlumno?<Boton disabled={!l.disponibles||cargando||solicitudes.some(s=>s.libro_id===l.id&&['pendiente','aprobada'].includes(s.estado))} onClick={()=>sinCupo?(setError(avisoCupo),setMensaje('')):accion('/solicitudes','POST',{libro_id:l.id},'Solicitud enviada. Está pendiente de revisión.')}>{solicitudes.some(s=>s.libro_id===l.id&&['pendiente','aprobada'].includes(s.estado))?'Solicitado':sinCupo?'Límite alcanzado':'Solicitar'}</Boton>:esBiblio?<><button className="icono-boton" title="Editar libro" onClick={()=>setModal({tipo:'libro',registro:l})}><Pencil size={17}/></button><Boton secundario onClick={()=>setModal({tipo:'copias',registro:l})}>Ejemplares</Boton></>:<span className="texto-apagado">Solo consulta</span>}</div></div></article>)}</div>:<Vacio titulo="No encontramos libros" detalle="Revisa los filtros o intenta con otro título."/>}
        </>}

        {vista==='mis'&&sinCupo&&<div className="cupo-aviso cupo-lleno" role="status"><div><b>Por ahora no puedes pedir más libros</b><p>{avisoCupo}</p></div><span>{cupo.ocupados}/{cupo.limite}</span></div>}
        {(vista==='mis'||vista==='solicitudes')&&<section className="tarjeta tabla-tarjeta"><div className="seccion-titulo"><div><h2>{esAlumno?'Seguimiento de mis pedidos':'Lista de solicitudes'}</h2><p>{solicitudes.length} solicitudes registradas</p></div><select className="filtro-corto" value={filtroSolicitud} onChange={e=>setFiltroSolicitud(e.target.value)}><option value="todas">Todos los estados</option>{['pendiente','aprobada','rechazada','entregada','cancelada'].map(e=><option key={e} value={e}>{estados[e]}</option>)}</select></div>
          {solicitudesFiltradas.length?<div className="tabla-scroll"><table><thead><tr><th>Libro</th>{!esAlumno&&<th>Estudiante</th>}<th>Fecha</th><th>Estado</th><th>Detalle</th><th>Acción</th></tr></thead><tbody>{solicitudesFiltradas.map(s=><tr key={s.id}><td><b>{s.titulo}</b><small>{s.libro_codigo}{s.ejemplar_codigo&&s.ejemplar_sala?' · '+[s.ejemplar_sala,s.ejemplar_estante,s.ejemplar_fila].filter(Boolean).join(' / '):''}</small></td>{!esAlumno&&<td>{s.estudiante}<small>{s.estudiante_codigo}</small></td>}<td>{fechaCorta(s.fecha)}</td><td><Etiqueta estado={s.estado}/></td><td>{s.estado==='rechazada'?<span className="motivo" title={s.motivo}>{s.motivo}</span>:s.ejemplar_codigo?s.ejemplar_codigo:'—'}</td><td><div className="tabla-acciones">{esAlumno?['pendiente','aprobada'].includes(s.estado)?<button className="enlace rojo" disabled={cargando} onClick={()=>{if(confirm('¿Cancelar esta solicitud?'))accion('/solicitudes/'+s.id+'/cancelar','PATCH',{},'Solicitud cancelada.')}}>Cancelar</button>:<span className="texto-apagado">—</span>:esBiblio?<>{s.estado==='pendiente'&&<><button className="enlace" disabled={cargando} onClick={()=>accion('/solicitudes/'+s.id+'/resolver','PATCH',{accion:'aprobar'},'Solicitud aprobada; copia reservada.')}>Aprobar</button><button className="enlace rojo" onClick={()=>setModal({tipo:'rechazo',registro:s})}>Rechazar</button></>}{s.estado==='aprobada'&&<Boton onClick={()=>setModal({tipo:'entrega',registro:s})}>Entregar</Boton>}</>:<span>—</span>}</div></td></tr>)}</tbody></table></div>:<Vacio titulo="No hay solicitudes en este estado" detalle={esAlumno?'Ve al catálogo para solicitar un libro.':'Cuando un estudiante solicite un libro, aparecerá aquí.'}/>}</section>}

        {vista==='prestamos'&&<section className="tarjeta tabla-tarjeta"><div className="seccion-titulo"><div><h2>Préstamos registrados</h2><p>Entregas realizadas y fechas límite de cada ejemplar.</p></div></div>
          {prestamos.length?<div className="tabla-scroll"><table><thead><tr><th>Libro / Ejemplar</th><th>Estudiante</th><th>Entregado</th><th>Vence</th><th>Estado</th><th>Acción</th></tr></thead><tbody>{prestamos.map(p=><tr key={p.id}><td><b>{p.titulo}</b><small>{p.ejemplar_codigo}{p.ejemplar_sala?' · '+[p.ejemplar_sala,p.ejemplar_estante,p.ejemplar_fila].filter(Boolean).join(' / '):''}</small></td><td>{p.estudiante}<small>{p.estudiante_codigo}</small></td><td>{fechaCorta(p.fecha)}</td><td>{fechaCorta(p.vence)}</td><td><Etiqueta estado={p.devolucion?'devuelto':p.perdido?'perdido':p.vence<config.hoy?'vencido':'activo'}/></td><td>{!p.devolucion&&esBiblio?<Boton secundario onClick={()=>setModal({tipo:'devolucion',registro:p})}>Devolver</Boton>:'—'}</td></tr>)}</tbody></table></div>:<Vacio titulo="Aún no hay préstamos" detalle="Puedes registrar uno cuando se apruebe una solicitud o al atender en biblioteca."/>}
        </section>}

        {vista==='recuperacion'&&esAdmin&&<RecuperacionClaves api={api} alCerrarSesion={salir}/>}

        {['cuenta','historial','sanciones','renovaciones','perdidas','personal','carreras','inventario','vencidos','reportes','indicadores','ajustes','padron','alertas','reposiciones'].includes(vista)&&
          <VistaAvanzada key={vista} vista={vista} yo={yo} api={api} alCerrar={limpiarSesion}/>}

        {vista==='estudiantes'&&<section className="tarjeta tabla-tarjeta"><div className="seccion-titulo"><div><h2>Estudiantes registrados</h2><p>Los datos académicos se actualizan mediante el padrón. La vigencia procede del padrón. Solo el administrador puede bloquear o habilitar una cuenta.</p></div></div>
          <div className="tabla-scroll"><table><thead><tr><th>Estudiante</th><th>Código</th><th>Correo institucional</th><th>Carrera / Ciclo</th><th>Vigencia académica</th><th>Estado de cuenta</th><th>Acciones</th></tr></thead><tbody>{estudiantes.map(e=><tr key={e.id}><td><b>{nombreCompleto(e)}</b></td><td>{e.codigo}</td><td>{e.correo}</td><td>{e.carrera}<small>{e.ciclo}° ciclo</small></td><td>{e.vigente?'Vigente':'Registro antiguo'}</td><td><span className={'etiqueta '+(e.activo?'etiqueta-disponible':'etiqueta-baja')}>{e.activo?'Activo':'Inactivo'}</span></td><td><div className="tabla-acciones"><button className="enlace" onClick={async()=>{try{const h=await api('/estudiantes/'+e.id+'/cambios');setModal({tipo:'historial-alumno',registro:e,cambios:h})}catch(err){setError(err.message)}}}>Historial</button>{esAdmin&&<button className={'enlace '+(e.activo?'rojo':'')} disabled={cargando} onClick={()=>{if(confirm(`¿${e.activo?'Desactivar':'Reactivar'} a ${e.nombres}?`))accion(`/estudiantes/${e.id}/estado`,'PATCH',{activo:!e.activo},'Estado actualizado.')}}>{e.activo?'Desactivar':'Reactivar'}</button>}</div></td></tr>)}</tbody></table></div>
        </section>}
      </main>
    </div>

    {error&&modal&&<div className="error-flotante" role="alert"><AlertCircle size={18}/>{error}<button onClick={()=>setError('')}><X size={16}/></button></div>}
    {modal?.tipo==='historial-alumno'&&<Modal titulo={'Historial académico · '+nombreCompleto(modal.registro)} subtitulo="Modificaciones de carrera, ciclo y datos del estudiante." onCerrar={()=>setModal(null)}>
      <div className="lista-copias">{modal.cambios.length?modal.cambios.map(h=><div className="copia-fila" key={h.id}><div><b>{h.periodo||'Sin período'} · {h.fuente}</b><small>Ciclo: {h.ciclo_anterior??'Alta'} → {h.ciclo_nuevo} · {h.motivo}</small><small>Responsable: {h.responsable} · {h.fecha}</small></div></div>):<p>Sin cambios registrados desde que se habilitó este historial.</p>}</div>
      <div className="modal-acciones"><Boton secundario type="button" onClick={()=>setModal(null)}>Cerrar</Boton></div>
    </Modal>}
    {modal?.tipo==='carreras'&&esAdmin&&<GestionCarreras cerrar={()=>setModal(null)} alActualizar={()=>actualizar()}/>}
    {modal?.tipo==='libro'&&<FormularioLibro registro={modal.registro} categorias={config.categorias} cerrar={()=>setModal(null)} guardar={data=>accion(modal.registro?`/libros/${modal.registro.id}`:'/libros',modal.registro?'PUT':'POST',data,modal.registro?'Libro actualizado.':'Libro registrado con sus ejemplares.')}/>}
    {modal?.tipo==='copias'&&<Modal titulo={'Ejemplares · '+modal.registro.titulo} subtitulo="Cada copia tiene su propio código y estado." onCerrar={()=>setModal(null)}>
      <div className="lista-copias">{modal.registro.ejemplares.map(e=><div className="copia-fila" key={e.id}><div><b>{e.codigo}</b><Etiqueta estado={e.estado}/><small>{[e.sala,e.estante,e.fila].filter(Boolean).join(' / ')||'Ubicación no asignada'}</small><button className="enlace" type="button" onClick={()=>setModal({tipo:'ubicacion',registro:e})}>Ubicación</button><button className="enlace" type="button" onClick={async()=>{try{const h=await api('/ejemplares/'+e.id+'/ubicaciones');setModal({tipo:'historial-ubicacion',registro:e,cambios:h})}catch(err){setError(err.message)}}}>Historial ubicación</button>{!['prestado','reservado'].includes(e.estado)&&<button type="button" className="enlace" onClick={()=>setModal({tipo:'editar-copia',registro:e,libro:modal.registro})}>Editar código</button>}</div><div>{!['prestado','reservado','perdido'].includes(e.estado)&&<select defaultValue={e.estado} onChange={x=>accion(`/ejemplares/${e.id}/estado`,'PATCH',{estado:x.target.value},'Estado del ejemplar actualizado.')}><option value="disponible">Disponible</option><option value="mantenimiento">Mantenimiento</option><option value="baja">De baja</option></select>}</div></div>)}</div>
      <form className="formulario agregar-copia" onSubmit={e=>{e.preventDefault();const cod=new FormData(e.currentTarget).get('codigo');accion(`/libros/${modal.registro.id}/ejemplares`,'POST',{codigo:cod},'Ejemplar agregado correctamente.')}}><Campo label="Agregar otra copia"><input name="codigo" required defaultValue={modal.registro.codigo+'-'+String(modal.registro.total+1).padStart(3,'0')} placeholder="LIB-101-004"/></Campo><div className="modal-acciones"><Boton secundario type="button" onClick={()=>setModal(null)}>Cerrar</Boton><Boton type="submit"><Plus size={16}/>Agregar ejemplar</Boton></div></form>
    </Modal>}
    {modal?.tipo==='historial-ubicacion'&&<Modal titulo={'Historial de ubicación · '+modal.registro.codigo} subtitulo="Movimientos del ejemplar registrados desde la actualización." onCerrar={()=>setModal(null)}>
      <div className="lista-copias">{modal.cambios.length?modal.cambios.map(h=><div className="copia-fila" key={h.id}><div><b>{[h.sala_anterior,h.estante_anterior,h.fila_anterior].filter(Boolean).join(' / ')||'Sin asignar'} → {[h.sala_nueva,h.estante_nuevo,h.fila_nueva].filter(Boolean).join(' / ')}</b><small>{h.fecha} · Responsable {h.responsable}</small></div></div>):<p>No hay movimientos registrados desde que se habilitó este historial.</p>}</div>
      <div className="modal-acciones"><Boton secundario type="button" onClick={()=>setModal(null)}>Cerrar</Boton></div>
    </Modal>}
    {modal?.tipo==='ubicacion'&&<Modal titulo={'Ubicación del ejemplar · '+modal.registro.codigo} subtitulo="Guarda la ubicación física de esta copia, no solo la del título." onCerrar={()=>setModal(null)}>
      <form className="formulario" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);accion('/ejemplares/'+modal.registro.id+'/ubicacion','PATCH',Object.fromEntries(f),'Ubicación actualizada.')}}>
        <Campo label="Sala o sección *"><input name="sala" defaultValue={modal.registro.sala||''} required minLength={2}/></Campo>
        <div className="form-dos"><Campo label="Estante *"><input name="estante" defaultValue={modal.registro.estante||''} required/></Campo><Campo label="Fila *"><input name="fila" defaultValue={modal.registro.fila||''} required/></Campo></div>
        <div className="modal-acciones"><Boton secundario type="button" onClick={()=>setModal(null)}>Cancelar</Boton><Boton type="submit">Guardar ubicación</Boton></div>
      </form>
    </Modal>}
    {modal?.tipo==='editar-copia'&&<Modal titulo={'Editar código del ejemplar · '+modal.registro.codigo} subtitulo="Cada copia conserva un código único en todo el catálogo." onCerrar={()=>setModal(null)}>
      <form className="formulario" onSubmit={e=>{e.preventDefault();accion('/ejemplares/'+modal.registro.id,'PUT',{codigo:new FormData(e.currentTarget).get('codigo')},'Código del ejemplar actualizado.')}}>
        <Campo label="Código del ejemplar *"><input name="codigo" defaultValue={modal.registro.codigo} minLength={3} maxLength={30} pattern="[A-Za-z0-9][A-Za-z0-9-]{2,29}" required/></Campo>
        <div className="modal-acciones"><Boton type="button" secundario onClick={()=>setModal(null)}>Cancelar</Boton><Boton type="submit">Guardar código</Boton></div>
      </form>
    </Modal>}
    {modal?.tipo==='rechazo'&&<Modal titulo="Rechazar solicitud" subtitulo={'Libro: '+modal.registro.titulo} onCerrar={()=>setModal(null)}><form className="formulario" onSubmit={e=>{e.preventDefault();accion(`/solicitudes/${modal.registro.id}/resolver`,'PATCH',{accion:'rechazar',motivo:new FormData(e.currentTarget).get('motivo')},'Solicitud rechazada con motivo registrado.')}}><Campo label="Motivo del rechazo *"><textarea name="motivo" placeholder="Explica brevemente el motivo..." required minLength={3} maxLength={300}/></Campo><div className="modal-acciones"><Boton type="button" secundario onClick={()=>setModal(null)}>Cancelar</Boton><Boton type="submit">Confirmar rechazo</Boton></div></form></Modal>}
    {modal?.tipo==='entrega'&&<Modal titulo="Entregar ejemplar" subtitulo={'Se entregará '+modal.registro.ejemplar_codigo+' a '+modal.registro.estudiante} onCerrar={()=>setModal(null)}><form className="formulario" onSubmit={e=>{e.preventDefault();accion(`/solicitudes/${modal.registro.id}/entregar`,'POST',{vence:new FormData(e.currentTarget).get('vence')},'Entrega registrada. El ejemplar ahora está prestado.')}}><Campo label="Fecha límite de devolución"><input type="date" name="vence" required min={config.hoy} max={sumarDias(config.hoy,config.diasPrestamo)} defaultValue={sumarDias(config.hoy,config.diasPrestamo)}/></Campo><p className="ayuda-linea">El préstamo tiene un plazo máximo de {config.diasPrestamo} días calendario.</p><div className="modal-acciones"><Boton type="button" secundario onClick={()=>setModal(null)}>Cancelar</Boton><Boton type="submit">Confirmar entrega</Boton></div></form></Modal>}
    {modal?.tipo==='devolucion'&&<Modal titulo={'Registrar devolución · '+modal.registro.ejemplar_codigo} subtitulo={'Libro: '+modal.registro.titulo+' · Estudiante: '+modal.registro.estudiante} onCerrar={()=>setModal(null)}>
      <form className="formulario" onSubmit={e=>{e.preventDefault();accion('/prestamos/'+modal.registro.id+'/devolver','POST',{condicion:new FormData(e.currentTarget).get('condicion')},'Devolución registrada. Revisa si requiere mantenimiento.')}}>
        <Campo label="Estado físico de la copia"><select name="condicion"><option value="bueno">En buen estado: disponible</option><option value="mantenimiento">Dañado: enviar a mantenimiento</option></select></Campo>
        <p className="ayuda-linea">Confirma la devolución física. Si el ejemplar está dañado pasará al reporte de revisión de reposiciones.</p>
        <div className="modal-acciones"><Boton secundario type="button" onClick={()=>setModal(null)}>Cancelar</Boton><Boton type="submit">Confirmar devolución</Boton></div>
      </form>
    </Modal>}
    {modal?.tipo==='directo'&&<Modal titulo="Préstamo presencial" subtitulo="Para cuando el estudiante recoge un libro directamente en biblioteca." onCerrar={()=>setModal(null)}><form className="formulario" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);accion('/prestamos/directo','POST',{estudiante_id:Number(f.get('estudiante_id')),libro_id:Number(f.get('libro_id')),vence:f.get('vence')},'Préstamo presencial registrado.')}}><Campo label="Estudiante activo"><select name="estudiante_id" required defaultValue=""><option value="">Selecciona un estudiante</option>{estudiantes.filter(e=>e.activo&&e.vigente).map(e=><option key={e.id} value={e.id}>{e.codigo} · {nombreCompleto(e)}</option>)}</select></Campo><Campo label="Libro"><select name="libro_id" required defaultValue=""><option value="">Selecciona el libro</option>{libros.map(l=><option value={l.id} key={l.id}>{l.titulo} ({l.disponibles} disponibles)</option>)}</select></Campo><Campo label="Fecha límite"><input type="date" name="vence" required min={config.hoy} max={sumarDias(config.hoy,config.diasPrestamo)} defaultValue={sumarDias(config.hoy,config.diasPrestamo)}/></Campo><p className="ayuda-linea">Plazo máximo: {config.diasPrestamo} días calendario. Se utiliza una copia disponible o reservada para este estudiante.</p><div className="modal-acciones"><Boton secundario type="button" onClick={()=>setModal(null)}>Cancelar</Boton><Boton type="submit">Registrar entrega</Boton></div></form></Modal>}

  </div>;
}
function sumarDias(fecha,dias){if(!fecha)return '';const d=new Date(fecha+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+dias);return d.toISOString().slice(0,10)}
createRoot(document.getElementById('root')).render(<App/>);
