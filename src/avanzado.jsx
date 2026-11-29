import React, {useEffect,useState} from 'react';
import { Check, Search, RefreshCw, Download, AlertTriangle } from 'lucide-react';

const vacio = 'Todavía no hay registros para mostrar.';
const fecha = f => f ? String(f).slice(0,10) : '—';
const entradas = e => Object.fromEntries(new FormData(e.currentTarget));
function Tabla({columnas,filas}) {
  return filas?.length ? <div className="tabla-scroll"><table><thead><tr>{columnas.map(([k,n])=><th key={k}>{n}</th>)}</tr></thead>
  <tbody>{filas.map((fila,i)=><tr key={fila.id??i}>{columnas.map(([k,_n,formato])=><td key={k}>{formato?formato(fila):String(fila[k]??'—')}</td>)}</tr>)}</tbody></table></div>
  : <p className="texto-apagado panel-vacio">{vacio}</p>;
}
function Form({onSubmit,children,boton='Guardar'}){
  return <form className="formulario avance-form" onSubmit={async e=>{e.preventDefault();await onSubmit(entradas(e),e.currentTarget)}}>{children}<button type="submit" className="boton"><Check size={17}/>{boton}</button></form>;
}
function Campo({label,children}){return <label className="campo"><span>{label}</span>{children}</label>;}
function Accion({children,onClick}){return <button className="enlace" type="button" onClick={onClick}>{children}</button>}
const fechaCampo=(min='')=>({type:'date',min});

// Importación semestral de un padrón oficial: un clic, validación completa y lote atómico.
function PanelPadron({api}) {
  const [modo,setModo]=useState('incremental'),[confirmar,setConfirmar]=useState(false);
  const [excel,setExcel]=useState(''),[nombreArchivo,setNombreArchivo]=useState(''),[periodo,setPeriodo]=useState('2027-I'),
        [resultado,setResultado]=useState(null),[lotes,setLotes]=useState([]),[mensaje,setMensaje]=useState(''),
        [error,setError]=useState(''),[procesando,setProcesando]=useState(false);
  useEffect(()=>{api('/padron/lotes').then(setLotes).catch(e=>setError(e.message));},[]);
  async function importar(){
    if(!excel||procesando)return;
    setProcesando(true);setError('');setMensaje('');setResultado(null);
    try{
      // La consulta previa detecta filas incorrectas antes de abrir la transacción,
      // pero NO se pide confirmación manual ni por estudiante ni por lote.
      const revision=await api('/padron/vista-previa','POST',{excel,periodo,modo,confirmar_completo:confirmar});
      if(revision.resumen.errores){
        setResultado(revision);
        setError(`Archivo rechazado: ${revision.resumen.errores} fila(s) con errores. No se guardó ningún cambio.`);
        return;
      }
      const r=await api('/padron/aplicar','POST',{excel,periodo,modo,confirmar_completo:confirmar});
      setResultado({...revision,lote_id:r.lote_id});
      setMensaje(`Padrón importado: ${r.resumen.nuevos} nuevo(s), ${r.resumen.actualizar} actualizado(s) y ${r.resumen.sin_cambios} sin cambios. Antiguos: ${r.vigencia.antiguos}; reincorporados: ${r.vigencia.reincorporados}; reservas liberadas: ${r.vigencia.reservas_liberadas}. Lote #${r.lote_id}.`);
      setLotes(await api('/padron/lotes'));
      setExcel('');setNombreArchivo('');
    }catch(e){setError(e.message)}finally{setProcesando(false)}
  }
  const archivo=async e=>{
    const f=e.target.files?.[0];if(!f)return;
    setError('');setMensaje('');setResultado(null);setExcel('');setNombreArchivo('');
    if(!/\.xlsx$/i.test(f.name)){setError('Selecciona un archivo Excel .xlsx. No se admiten CSV ni XLS antiguos.');return}
    if(f.size>5000000){setError('El Excel debe pesar como máximo 5 MB.');return}
    try{
      const base64=await new Promise((resolve,reject)=>{
        const reader=new FileReader();reader.onerror=()=>reject(new Error('No se pudo leer el Excel.'));
        reader.onload=()=>resolve(String(reader.result||'').split(',')[1]||'');reader.readAsDataURL(f);
      });
      if(!base64)throw Error('El Excel está vacío.');
      setExcel(base64);setNombreArchivo(f.name);
    }catch(err){setError(err.message)}
  };
  return <div className="mejora-panel"><h3>Importar padrón académico de UPAO</h3>
    <p>El administrador o bibliotecario sube el Excel autorizado y pulsa <b>Importar Excel</b> una sola vez. Se validan los códigos y correos únicos, la carrera y el ciclo; si alguna fila es incorrecta, no se importa ninguna.</p>
    <p className="ayuda-linea">Usa un archivo <b>.xlsx</b> con hoja <code>Padron</code> y columnas <code>codigo,nombres,apellidos,correo,carrera,ciclo</code>. La columna codigo debe contener ID de 9 dígitos que comiencen con 000, guardados como texto. El padrón completo determina la vigencia académica; el incremental no declara antiguos a los ausentes.</p>
    <div className="form-dos"><Campo label="Período académico"><input value={periodo} onChange={e=>setPeriodo(e.target.value)} placeholder="2027-I" required/></Campo>
    <Campo label="Archivo Excel (.xlsx)"><input type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={archivo}/></Campo></div>
    <Campo label="Tipo de importación"><select value={modo} onChange={e=>{setModo(e.target.value);setConfirmar(false)}}><option value="incremental">Incremental / parcial</option><option value="completo">Padrón oficial completo</option></select></Campo>{modo==='completo'&&<label><input type="checkbox" checked={confirmar} onChange={e=>setConfirmar(e.target.checked)}/> Confirmo que incluye a todos los estudiantes. Los ausentes pasarán a registro antiguo.</label>}
    {nombreArchivo&&<p className="ayuda-linea">Archivo seleccionado: <b>{nombreArchivo}</b></p>}
    <button type="button" className="boton" disabled={!excel||procesando||(modo==='completo'&&!confirmar)} onClick={importar}>{procesando?'Validando e importando...':'Importar Excel y actualizar estudiantes'}</button>
    {error&&<div className="aviso error" role="alert">{error}</div>}{mensaje&&<div className="aviso exito" role="status">{mensaje}</div>}
    {resultado&&<><h3>{resultado.lote_id?'Resumen del lote importado':'Errores encontrados'}: {resultado.periodo}</h3>
      <div className="avance-tarjetas">{Object.entries(resultado.resumen).map(([k,v])=><div key={k}><small>{k}</small><strong>{v}</strong></div>)}</div>
      <Tabla filas={resultado.filas.filter(r=>r.accion==='error').concat(resultado.filas.filter(r=>r.accion!=='error')).slice(0,100)} columnas={[["linea","Fila"],["codigo","Código"],["carrera","Carrera"],["anterior","Antes"],["ciclo","Ahora"],["accion","Resultado",r=>r.problemas?.length?r.problemas.join(' | '):r.accion]]}/>
      {resultado.filas.length>100&&<p>Se muestran los primeros 100 registros; el resumen incluye el lote completo.</p>}
    </>}
    <h3>Historial de importaciones</h3><Tabla filas={lotes} columnas={[["periodo","Período"],["modo","Tipo"],["total","Registros"],["fecha","Fecha"],["responsable","Responsable"]]}/>
  </div>;
}


// Se reutiliza el mismo panel para todas las funciones añadidas en los sprints 3 y 4.
export default function VistaAvanzada({vista,yo,api,alCerrar}) {
  const [datos,setDatos]=useState(null),[alumnos,setAlumnos]=useState([]),[prestamos,setPrestamos]=useState([]);
  const [revisiones,setRevisiones]=useState([]);
  const [carreras,setCarreras]=useState([]),[mensaje,setMensaje]=useState(''),[error,setError]=useState('');
  const [filtros,setFiltros]=useState({desde:'',hasta:'',estado:'',codigo:''});
  const [editando,setEditando]=useState(null),[reset,setReset]=useState(null),[hoy,setHoy]=useState(''),[actualizando,setActualizando]=useState(false);
  const esc=v=>encodeURIComponent(v||'');
  const query=(f=filtros)=>`?desde=${esc(f.desde)}&hasta=${esc(f.hasta)}&estado=${esc(f.estado)}&codigo=${esc(f.codigo)}`;
  async function cargar(f=filtros){
    setActualizando(true);
    try{
      const config=await api('/config');setHoy(config.hoy);
      if(['sanciones','perdidas','renovaciones','historial','personal','carreras','ajustes'].includes(vista) && yo.rol!=='estudiante') {
        const necesarios=['sanciones','perdidas','renovaciones','historial','personal'].includes(vista);
        if(necesarios){const [a,p]=await Promise.all([api('/estudiantes'),api('/prestamos')]);setAlumnos(a);setPrestamos(p)}
      }
      if(vista==='carreras')setCarreras(await api('/carreras'));
      if(vista==='sanciones' && yo.rol==='administrador')setRevisiones(await api('/sanciones/revisiones'));
      const rutas={sanciones:'/sanciones',perdidas:'/perdidas',renovaciones:'/renovaciones',
        personal:'/personal',inventario:'/inventario',vencidos:'/vencidos',ajustes:'/ajustes',
        indicadores:'/indicadores'+query(f),reportes:'/reportes'+query(f),alertas:'/alertas/atrasos',reposiciones:'/reposiciones'};
      if(vista==='historial'){
        if(yo.rol==='estudiante'||f.codigo) setDatos(await api('/historial'+query(f)));
        else setDatos([]);
      }else if(vista==='cuenta')setDatos(yo);
      else if(vista==='carreras')setDatos(await api('/carreras'));
      else if(rutas[vista])setDatos(await api(rutas[vista]));
      setError('');
    }catch(e){setError(e.message)}finally{setActualizando(false)}
  }
  useEffect(()=>{setMensaje('');setError('');setEditando(null);setReset(null);setDatos(null);setFiltros({desde:'',hasta:'',estado:'',codigo:''});cargar({desde:'',hasta:'',estado:'',codigo:''});},[vista,yo.id]);
  async function guardar(ruta,metodo,datos,exito='Cambios guardados.') {
    try{setError('');setMensaje('');const r=await api(ruta,metodo,datos);
      if(r.reingresar){alCerrar();return}
      setMensaje(exito);setEditando(null);setReset(null);await cargar();return r;
    }catch(e){setError(e.message);return null}
  }
  const elegirAlumno=<select name="estudiante_id" required defaultValue=""><option value="">Selecciona un estudiante</option>
    {alumnos.map(a=><option key={a.id} value={a.id}>{a.codigo} · {a.nombres} {a.apellidos}{a.vigente?'':' (registro antiguo)'}</option>)}</select>;
  const elegirPrestamo=<select name="prestamo_id" required defaultValue=""><option value="">Selecciona un préstamo abierto</option>
    {prestamos.filter(p=>!p.devolucion).map(p=><option key={p.id} value={p.id}>#{p.id} · {p.estudiante_codigo} · {p.titulo} ({p.ejemplar_codigo})</option>)}</select>;
  const modificarFiltros=async e=>{e.preventDefault();const f=entradas(e);setFiltros(f);await cargar(f)};
  const zona=(s)=>s===true?'Sí':s===false?'No':s;
  return <section className="tarjeta tabla-tarjeta vista-avanzada">
    <div className="seccion-titulo"><div><h2>Gestión de {({cuenta:'mi cuenta',historial:'historial',sanciones:'sanciones',renovaciones:'renovaciones',perdidas:'pérdidas',personal:'personal',carreras:'carreras y ciclos',inventario:'inventario',vencidos:'préstamos vencidos',reportes:'demanda de libros',indicadores:'indicadores',ajustes:'ajustes',padron:'padrón académico',alertas:'alertas por atraso',reposiciones:'reposición de libros'}[vista])}</h2>
      <p>Los datos se guardan en la base de datos de la biblioteca.</p></div>
      <button className="boton secundario" onClick={()=>cargar()} disabled={actualizando}><RefreshCw size={16}/>Actualizar</button></div>
    {mensaje&&<div className="aviso exito" role="status">{mensaje}</div>}
    {error&&<div className="aviso error" role="alert"><AlertTriangle size={17}/>{error}</div>}

    {vista==='padron'&&['administrador','bibliotecario'].includes(yo.rol)&&<PanelPadron api={api}/>}
    {vista==='cuenta'&&<><p>Puedes cambiar tu contraseña. Después tendrás que volver a iniciar sesión.</p>
      <Form boton="Cambiar contraseña" onSubmit={f=>guardar('/cuenta/cambiar-clave','POST',f)}>
        <div className="form-dos"><Campo label="Contraseña actual"><input name="actual" type="password" required/></Campo>
          <Campo label="Nueva contraseña (8 a 10 letras o números)"><input name="nueva" type="password" pattern="[A-Za-z0-9]{8,10}" required/></Campo></div>
        <Campo label="Confirmar contraseña"><input name="confirmar" type="password" pattern="[A-Za-z0-9]{8,10}" required/></Campo>
      </Form></>}

    {vista==='historial'&&<><p>{yo.rol==='estudiante'?'Aquí puedes ver tus propios préstamos.':'Escribe el código del estudiante para consultar sus préstamos.'}</p>
      <form className="avance-filtros" onSubmit={modificarFiltros}>{yo.rol!=='estudiante'&&<Campo label="Código de estudiante"><input name="codigo" inputMode="numeric" minLength={9} maxLength={9} pattern="000[0-9]{6}" placeholder="000900003" defaultValue={filtros.codigo} required/></Campo>}
        <Campo label="Desde"><input name="desde" type="date" defaultValue={filtros.desde}/></Campo>
        <Campo label="Hasta"><input name="hasta" type="date" defaultValue={filtros.hasta}/></Campo><button className="boton" type="submit"><Search size={15}/>Consultar</button></form>
      <Tabla filas={datos} columnas={[["titulo","Libro"],["ejemplar_codigo","Ejemplar"],["fecha","Prestado",r=>fecha(r.fecha)],["vence","Vence",r=>fecha(r.vence)],["devolucion","Devuelto",r=>fecha(r.devolucion)],["estado_actual","Estado"]]}/></>}

    {vista==='sanciones'&&<><Form boton="Registrar sanción" onSubmit={f=>guardar('/sanciones','POST',{...f,estudiante_id:Number(f.estudiante_id)})}>
      <div className="form-dos"><Campo label="Estudiante">{elegirAlumno}</Campo><Campo label="Fecha final"><input name="hasta" type="date" min={hoy} required/></Campo></div>
      <Campo label="Motivo"><textarea name="motivo" minLength={3} maxLength={300} required/></Campo></Form>
      <Tabla filas={datos} columnas={[["estudiante_codigo","Código"],["estudiante","Estudiante"],["motivo","Motivo"],["hasta","Hasta"],["estado","Estado",r=>r.levantada_en?'Levantada':r.hasta>=hoy?'Vigente':'Vencida'],["acciones","Acción",r=>!r.levantada_en?(yo.rol==='administrador'?<Accion onClick={()=>{const motivo=window.prompt('Motivo documentado (mínimo 8 caracteres) para levantar la sanción:');if(motivo?.trim())guardar('/sanciones/'+r.id+'/corregir','POST',{motivo},'Sanción corregida y auditada.')}}>Corregir / levantar</Accion>:'Requiere administrador'):'—']]}/>{yo.rol==='administrador'&&<><h3>Historial de correcciones</h3><Tabla filas={revisiones} columnas={[["sancion_id","Sanción"],["motivo","Motivo de corrección"],["responsable","Administrador"],["fecha","Fecha"]]}/></>}</>}

    {vista==='alertas'&&<><p>Estas alertas son informativas; ningún atraso aplica una sanción automáticamente. Confirma físicamente la devolución antes de sancionar.</p>
      <p><b>{datos?.total??0}</b> préstamos vencidos.</p>
      <Tabla filas={datos?.registros} columnas={[["estudiante_codigo","Código alumno"],["estudiante","Estudiante"],["titulo","Libro"],["ejemplar_codigo","Copia"],["vence","Venció"],["dias_atraso","Días"],["perdida","Situación",r=>r.perdida?"Pérdida registrada":"Atraso"],["ubicacion","Ubicación",r=>[r.sala,r.estante,r.fila].filter(Boolean).join(' / ')||'Sin asignar']]}/></>}
    {vista==='reposiciones'&&<><p>Consulta para la jefatura: copias perdidas, dañadas o dadas de baja que requieren revisión antes de una posible compra.</p>
      <p><b>{datos?.total??0}</b> ejemplares por revisar. No se generan órdenes de compra automáticamente.</p>
      <button className="boton secundario" onClick={async()=>{try{const res=await fetch('/api/reposiciones/csv',{credentials:'same-origin'});if(!res.ok)throw Error('No se pudo descargar el reporte');const blob=await res.blob();const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='biblioteca-reposiciones.csv';document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);}catch(e){setError(e.message)}}}><Download size={15}/>Exportar revisión a CSV</button>
      <Tabla filas={datos?.filas} columnas={[["libro_codigo","Código libro"],["titulo","Título"],["ejemplar_codigo","Ejemplar"],["motivo","Motivo"],["estudiante_incidencia","Alumno de incidencia",r=>r.estudiante_incidencia||'Sin incidencia asociada'],["ubicacion","Ubicación",r=>[r.sala,r.estante,r.fila].filter(Boolean).join(' / ')||'Sin asignar']]}/></>}
    {vista==='renovaciones'&&<><Form boton="Renovar siete días" onSubmit={async f=>{await guardar('/prestamos/'+Number(f.prestamo_id)+'/renovar','POST',{},'Préstamo renovado.')}}>
      <Campo label="Préstamo a renovar">{elegirPrestamo}</Campo><p className="ayuda-linea">Solo se renueva si está vigente, sin sanciones, pérdidas ni solicitudes de otros estudiantes.</p></Form>
      <Tabla filas={datos} columnas={[["prestamo_id","Préstamo"],["titulo","Libro"],["vence_anterior","Antes"],["vence_nuevo","Nuevo plazo"],["fecha","Fecha"]]}/></>}

    {vista==='perdidas'&&<><Form boton="Registrar pérdida" onSubmit={f=>guardar('/prestamos/'+Number(f.prestamo_id)+'/perdida','POST',{motivo:f.motivo},'Pérdida registrada.')}>
      <Campo label="Préstamo abierto">{elegirPrestamo}</Campo><Campo label="Motivo"><textarea name="motivo" minLength={3} maxLength={300} required/></Campo></Form>
      <Tabla filas={datos} columnas={[["prestamo_id","Préstamo"],["estudiante","Estudiante"],["titulo","Libro"],["motivo","Motivo"],["fecha","Fecha"],["estado","Estado",r=>r.resuelta_en?'Recuperado':'Pendiente'],["op","Recuperación",r=>r.resuelta_en?'—':<div className="tabla-acciones"><Accion onClick={()=>guardar('/perdidas/'+r.id+'/recuperar','POST',{condicion:'bueno'},'Libro recuperado.')}>En buen estado</Accion><Accion onClick={()=>guardar('/perdidas/'+r.id+'/recuperar','POST',{condicion:'mantenimiento'},'Libro en mantenimiento.')}>Dañado</Accion></div>]]}/></>}

    {vista==='personal'&&<><h3>{editando?'Editar perfil':'Agregar personal'}</h3>
      <Form boton={editando?'Guardar perfil':'Registrar cuenta'} onSubmit={f=>guardar(editando?'/personal/'+editando.id:'/personal',editando?'PUT':'POST',f)}>
        <div className="form-dos"><Campo label="ID de usuario"><input name="codigo" inputMode="numeric" minLength={9} maxLength={9} pattern="000[0-9]{6}" title="9 dígitos, comenzando con 000" key={'c'+editando?.id} defaultValue={editando?.codigo||''} required/></Campo><Campo label="Correo @upao.edu.pe"><input name="correo" type="email" key={'e'+editando?.id} defaultValue={editando?.correo||''} required/></Campo></div>
        <div className="form-dos"><Campo label="Nombres"><input name="nombres" key={'n'+editando?.id} defaultValue={editando?.nombres||''} required/></Campo><Campo label="Apellidos"><input name="apellidos" key={'a'+editando?.id} defaultValue={editando?.apellidos||''} required/></Campo></div>
        {!editando&&<><div className="form-dos"><Campo label="Rol"><select name="rol" required><option value="bibliotecario">Bibliotecario</option><option value="administrador">Administrador</option></select></Campo>
          <Campo label="Contraseña inicial"><input name="clave" type="password" required pattern="[A-Za-z0-9]{8,10}"/></Campo></div>
          <Campo label="Confirmar contraseña"><input name="confirmar" type="password" required pattern="[A-Za-z0-9]{8,10}"/></Campo></>}
        {editando&&<Accion onClick={()=>setEditando(null)}>Cancelar edición</Accion>}
      </Form>
      <Tabla filas={datos} columnas={[["codigo","Código"],["nombres","Personal",r=>r.nombres+' '+r.apellidos],["correo","Correo"],["rol","Rol"],["activo","Estado",r=>r.activo?'Activo':'Inactivo'],
        ["editar","Acciones",r=><div className="tabla-acciones"><Accion onClick={()=>{setEditando(r);window.scrollTo(0,0)}}>Editar</Accion><Accion onClick={()=>guardar('/personal/'+r.id+'/estado','PATCH',{activo:!r.activo},'Estado actualizado.')}>{r.activo?'Desactivar':'Activar'}</Accion><Accion onClick={()=>setReset(r)}>Clave</Accion></div>]]}/>
      {reset&&<Form boton="Restablecer contraseña" onSubmit={f=>guardar('/usuarios/'+reset.id+'/restablecer','POST',{nueva:f.nueva,confirmar:f.confirmar,identidad_verificada:f.identidad_verificada==='on'})}>
        <h3>Restablecer clave: {reset.correo}</h3>
        <p>El administrador debe comprobar la identidad antes de realizar el cambio. No se envían correos automáticos.</p>
        <Campo label="Contraseña nueva"><input name="nueva" type="password" pattern="[A-Za-z0-9]{8,10}" required/></Campo>
        <Campo label="Confirmación"><input name="confirmar" type="password" pattern="[A-Za-z0-9]{8,10}" required/></Campo>
        <label><input name="identidad_verificada" type="checkbox" required/> Ya comprobé la identidad</label>
      </Form>}
      <h3>Restablecer clave de un estudiante</h3><Form boton="Restablecer clave del estudiante" onSubmit={f=>guardar('/usuarios/'+Number(f.estudiante_id)+'/restablecer','POST',{nueva:f.nueva,confirmar:f.confirmar,identidad_verificada:f.identidad_verificada==='on'})}>
        <Campo label="Estudiante">{elegirAlumno}</Campo><div className="form-dos"><Campo label="Contraseña nueva"><input name="nueva" type="password" pattern="[A-Za-z0-9]{8,10}" required/></Campo><Campo label="Confirmación"><input name="confirmar" type="password" pattern="[A-Za-z0-9]{8,10}" required/></Campo></div>
        <label><input type="checkbox" name="identidad_verificada" required/> Confirmo que comprobé la identidad del estudiante</label></Form></>}

    {vista==='carreras'&&<><h3>{editando?'Modificar carrera':'Nueva carrera'}</h3><Form boton={editando?'Guardar cambios':'Crear carrera'} onSubmit={f=>guardar(editando?'/carreras/'+editando.id:'/carreras',editando?'PATCH':'POST',{nombre:f.nombre,ciclos:Number(f.ciclos)})}>
      <div className="form-dos"><Campo label="Nombre"><input key={'name'+editando?.id} name="nombre" defaultValue={editando?.nombre||''} minLength={3} required/></Campo>
        <Campo label="Máximo de ciclos (1 a 20)"><input key={'ciclos'+editando?.id} name="ciclos" type="number" min="1" max="20" defaultValue={editando?.ciclos||10} required/></Campo></div>
        {editando&&<Accion onClick={()=>setEditando(null)}>Cancelar edición</Accion>}</Form>
      <Tabla filas={datos} columnas={[["nombre","Carrera"],["ciclos","Ciclos máximos"],["editar","Acción",r=><Accion onClick={()=>setEditando(r)}>Editar</Accion>]]}/></>}

    {vista==='inventario'&&<><div className="avance-tarjetas">{['total','disponible','reservado','prestado','perdido','mantenimiento','baja'].map(k=><div key={k}><small>{k}</small><strong>{(datos?.resumen||[]).reduce((n,r)=>n+r[k],0)}</strong></div>)}</div>
      <h3>Resumen por libro</h3><Tabla filas={datos?.resumen} columnas={[["titulo","Libro"],["total","Total"],["disponible","Disponibles"],["reservado","Reservados"],["prestado","Prestados"],["perdido","Perdidos"],["mantenimiento","Mantenimiento"],["baja","De baja"]]}/>
      <h3>Detalle de ejemplares</h3><Tabla filas={datos?.copias} columnas={[["titulo","Libro"],["ejemplar_codigo","Ejemplar"],["estado","Estado"]]}/></>}

    {vista==='vencidos'&&<><p>Los préstamos que vencen hoy aún no están atrasados. Los perdidos se muestran diferenciados.</p>
      <Tabla filas={datos} columnas={[["estudiante","Estudiante"],["titulo","Libro"],["ejemplar_codigo","Ejemplar"],["vence","Vencimiento"],["dias_atraso","Días de atraso"],["perdida","Incidencia",r=>r.perdida?'Pérdida':'Atraso normal']]}/></>}

    {['reportes','indicadores'].includes(vista)&&<><form className="avance-filtros" onSubmit={modificarFiltros}>
      <Campo label={vista==='reportes'?'Desde (fecha de solicitud)':'Devueltos desde'}><input type="date" name="desde" defaultValue={filtros.desde}/></Campo>
      <Campo label={vista==='reportes'?'Hasta (fecha de solicitud)':'Devueltos hasta'}><input type="date" name="hasta" defaultValue={filtros.hasta}/></Campo>

      <button type="submit" className="boton"><Search size={16}/>Filtrar</button>
      {vista==='reportes'&&<button type="button" className="boton secundario" onClick={async()=>{
        try{setError('');const res=await fetch('/api/reportes/xlsx'+query(),{credentials:'same-origin'});
          if(!res.ok){const e=await res.json();throw Error(e.error||'No se pudo exportar')}
          const blob=await res.blob(),url=URL.createObjectURL(blob),a=document.createElement('a');
          a.href=url;a.download='biblioteca-demanda.xlsx';document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);
          if(!datos?.total)setMensaje('No se encontraron solicitudes; se descargó un Excel con encabezados.');
        }catch(e){setError(e.message)} }}><Download size={16}/>Exportar Excel</button>}
    </form>
      {vista==='reportes'?<><p>Solicitudes registradas en el período: <b>{datos?.total??0}</b>.</p>
        <p className="ayuda-linea">Incluye solicitudes pendientes, aprobadas, rechazadas, canceladas y entregadas, así como atenciones presenciales registradas. Las cantidades de ejemplares corresponden al inventario actual.</p>
        <Tabla filas={datos?.datos} columnas={[["codigo","Código"],["titulo","Libro"],["solicitudes","Solicitudes"],["entregadas","Entregadas"],["ejemplares","Ejemplares vigentes"],["disponibles","Disponibles"]]}/></>
      :<><p className="ayuda-linea">Los vencidos están incluidos dentro de los abiertos.</p>
        <div className="avance-tarjetas">{[['abiertos','Préstamos abiertos'],['vencidos','Vencidos'],['devueltos','Devueltos en el período'],['disponibles','Ejemplares disponibles']].map(([k,t])=><div key={k}><small>{t}</small><strong>{datos?.[k]??0}</strong></div>)}</div></>}
    </>}

    {vista==='ajustes'&&datos&&<><p>Define los plazos y límites aplicables a la circulación de los ejemplares. Los cambios afectan las operaciones posteriores según las reglas del sistema.</p><Form boton="Guardar ajustes" onSubmit={f=>guardar('/ajustes','PUT',{
      renovaciones_max:Number(f.renovaciones_max),perdida_dias:Number(f.perdida_dias),perdida_auto:f.perdida_auto==='si'
    })}><div className="form-dos"><Campo label="Máximo de renovaciones"><input name="renovaciones_max" type="number" min="0" max="5" defaultValue={datos.renovaciones_max} required/></Campo>
      <Campo label="Días de atraso para pérdida automática"><input name="perdida_dias" type="number" min="1" max="365" defaultValue={datos.perdida_dias} required/></Campo></div>
      <Campo label="Activar detección automática"><select name="perdida_auto" defaultValue={datos.perdida_auto?'si':'no'}><option value="no">No</option><option value="si">Sí, al consultar u operar</option></select></Campo></Form></>}
  </section>;
}
