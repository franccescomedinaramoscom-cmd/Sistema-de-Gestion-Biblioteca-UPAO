// Pruebas de extremo a extremo: Chromium/Edge real + React + Express + SQLite.
// Cada caso inicia un servidor y una base temporal independientes del sistema de trabajo.
import {test, before, after} from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {mkdtemp, rm, mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {createServer} from 'node:net';
import {spawn} from 'node:child_process';
import {once} from 'node:events';

let browser;
before(async()=>{
  const options = {headless:process.env.BROWSER_VISIBLE!=='1'};
  if(process.env.BROWSER_PATH) options.executablePath=process.env.BROWSER_PATH;
  else if(process.env.BROWSER_CHANNEL || process.platform==='win32') options.channel=process.env.BROWSER_CHANNEL || 'msedge';
  browser=await chromium.launch(options);
});
after(async()=>{await browser?.close()});

const pause=ms=>new Promise(r=>setTimeout(r,ms));
const pass='12345678'; // Exclusivamente para cuentas de la base temporal.
async function login(page, codigo, clave=pass){
  await page.getByPlaceholder('Ingresa tu ID').fill(codigo);
  await page.getByPlaceholder('Tu contraseña').fill(clave);
  await page.getByRole('button',{name:'Ingresar al sistema'}).click();
}
async function visible(locator){await locator.waitFor({state:'visible'});assert.ok(await locator.isVisible());}
async function nav(page,name){await page.locator('nav').getByTitle(name,{exact:true}).click();}
async function iniciarServidor(){
  const dir=await mkdtemp(join(tmpdir(),'upao-browser-'));
  const reservation=createServer();reservation.listen(0,'127.0.0.1');await once(reservation,'listening');
  const port=reservation.address().port;await new Promise(r=>reservation.close(r));
  const base=`http://127.0.0.1:${port}`;
  const child=spawn(process.execPath,['server/index.js'],{env:{...process.env,PORT:String(port),DB_PATH:join(dir,'pruebas.sqlite')},stdio:['ignore','pipe','pipe']});
  let log='';child.stdout.on('data',b=>log+=b);child.stderr.on('data',b=>log+=b);
  const closed=once(child,'close');
  const stop=async()=>{if(child.exitCode===null && child.signalCode===null)child.kill();await closed;await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:200});};
  try{
    for(let i=0;i<100;i++){
      if(child.exitCode!==null)throw Error('Servidor terminó: '+log);
      try{if((await fetch(base,{signal:AbortSignal.timeout(1000)})).ok)return {base,stop};}catch{}
      await pause(200);
    }
    throw Error('No arrancó el servidor: '+log);
  }catch(e){await stop();throw e;}
}
function caso(id,titulo,fn){test(`${id} | ${titulo}`,{timeout:90000},async()=>{
  const srv=await iniciarServidor();const contexts=[];const pages=[];
  async function nuevaPagina(){const ctx=await browser.newContext({viewport:{width:1440,height:960}});contexts.push(ctx);const page=await ctx.newPage();pages.push(page);page.setDefaultTimeout(10000);await page.goto(srv.base);await visible(page.getByRole('heading',{name:'Ingresa a tu biblioteca'}));return page;}
  try{const page=await nuevaPagina();await fn(page,nuevaPagina);}
  catch(e){await mkdir('evidencias/capturas',{recursive:true});for(let i=0;i<pages.length;i++)await pages[i].screenshot({path:resolve('evidencias/capturas',`${id}-fallo-${i+1}.png`),fullPage:true}).catch(()=>{});throw e;}
  finally{try{for(const ctx of contexts)await ctx.close();}finally{await srv.stop();}}
});}
caso('WEB-01','Ingreso correcto de administrador, bibliotecario y estudiante',async(p,nueva)=>{
  for(const [i,[code,menu]] of [['000900001','Cuentas del personal'],['000900002','Inventario'],['000900003','Mis solicitudes']].entries()){
    const page=i===0?p:await nueva();await login(page,code);await visible(page.getByRole('heading',{name:'Mi biblioteca',exact:true}));await visible(page.locator('nav').getByRole('button',{name:menu,exact:true}));
    if(code==='000900003')assert.equal(await page.locator('nav').getByRole('button',{name:'Estudiantes',exact:true}).count(),0);
    await page.getByRole('button',{name:'Cerrar sesión'}).click();await visible(page.getByRole('heading',{name:'Ingresa a tu biblioteca'}));
  }
});
caso('WEB-02','Rechazar credenciales incorrectas',async(p)=>{
  await login(p,'000900003','Incorrect1');await visible(p.getByText('ID o contraseña incorrectos.',{exact:true}));assert.equal(await p.locator('nav').count(),0);
});
caso('WEB-11','Campos obligatorios y contraseña oculta',async(p)=>{
  const input=p.getByPlaceholder('Tu contraseña');await p.getByRole('button',{name:'Ingresar al sistema'}).click();assert.equal(await p.locator('form').evaluate(f=>f.checkValidity()),false);
  await input.fill(pass);assert.equal(await input.getAttribute('type'),'password');await p.getByRole('button',{name:'Mostrar contraseña'}).click();assert.equal(await input.getAttribute('type'),'text');await p.getByRole('button',{name:'Mostrar contraseña'}).click();assert.equal(await input.getAttribute('type'),'password');
});
caso('WEB-03','Importar padrón y consultar estudiantes sin edición manual',async(p,nueva)=>{
  await login(p,'000900001');await nav(p,'Importar padrón académico');await p.locator('input[type=file]').setInputFiles(resolve('tests/fixtures/padron_nuevo.xlsx'));await p.getByRole('button',{name:'Importar Excel y actualizar estudiantes'}).click();await visible(p.getByText('Padrón importado:',{exact:false}));await nav(p,'Estudiantes');await visible(p.getByRole('row').filter({hasText:'000900050'}));assert.equal(await p.getByRole('button',{name:'Nuevo estudiante'}).count(),0);assert.equal(await p.getByRole('button',{name:'Editar',exact:true}).count(),0);await visible(p.getByRole('row').filter({hasText:'000900050'}).getByRole('button',{name:'Desactivar'}));
  const b=await nueva();await login(b,'000900002');await nav(b,'Importar padrón académico');await b.locator('input[type=file]').setInputFiles(resolve('tests/fixtures/padron_actualizar.xlsx'));await b.getByRole('button',{name:'Importar Excel y actualizar estudiantes'}).click();await visible(b.getByText('Padrón importado:',{exact:false}));await nav(b,'Estudiantes');await visible(b.getByRole('row').filter({hasText:'000900050'}));for(const name of ['Nuevo estudiante','Editar','Desactivar','Reactivar'])assert.equal(await b.getByRole('button',{name,exact:true}).count(),0);
});
caso('WEB-05','Registrar libro y comprobar ejemplares',async(p)=>{
  await login(p,'000900002');await nav(p,'Catálogo de libros');await p.getByRole('button',{name:'Agregar libro'}).click();const d=p.getByRole('dialog',{name:'Agregar un libro'});await visible(d);assert.equal(await d.getByText('Abrir este formulario con un enlace verificable').count(),0);
  await d.getByLabel('Código del libro *').fill('LIB-901');await d.getByLabel('Categoría *').selectOption({label:'Ingeniería'});await d.getByLabel('Título *').fill('Fundamentos de programación');await d.getByLabel('Autor 1').fill('Ana Pérez');await d.getByLabel('Cantidad de ejemplares iniciales *').fill('3');await d.getByRole('button',{name:'Registrar libro'}).click();
  const card=p.locator('article').filter({hasText:'Fundamentos de programación'});await visible(card);assert.match(await card.innerText(),/3 de 3 disponibles/);
});
caso('WEB-07','Búsqueda y consulta de disponibilidad',async(p)=>{
  await login(p,'000900003');await nav(p,'Catálogo de libros');const search=p.getByPlaceholder('Buscar por título, autor o código...');await search.fill('LIB-101');const card=p.locator('article').filter({hasText:'LIB-101'});await visible(card);assert.match(await card.innerText(),/3 de 3 disponibles/);assert.equal(await p.locator('article').count(),1);await search.fill('TITULO-INEXISTENTE-999');await visible(p.getByRole('heading',{name:'No encontramos libros'}));
});
caso('WEB-12','Solicitar, aprobar, entregar y devolver un ejemplar',async(p,nueva)=>{
  await login(p,'000900003');await nav(p,'Catálogo de libros');const card=p.locator('article').filter({hasText:'LIB-101'});await visible(card);await card.getByRole('button',{name:'Solicitar',exact:true}).click();await visible(p.getByText('Solicitud enviada. Está pendiente de revisión.',{exact:true}));await nav(p,'Mis solicitudes');const row=p.getByRole('row').filter({hasText:'LIB-101'});await visible(row.getByText('Pendiente',{exact:true}));
  const b=await nueva();await login(b,'000900002');await nav(b,'Solicitudes');const sr=b.getByRole('row').filter({hasText:'LIB-101'});await sr.getByRole('button',{name:'Aprobar',exact:true}).click();await visible(sr.getByText('Aprobada',{exact:true}));await sr.getByRole('button',{name:'Entregar',exact:true}).click();
  const fecha=b.getByLabel('Fecha límite de devolución');await visible(fecha);
  const limites=await fecha.evaluate(el=>({min:el.min,max:el.max,value:el.value}));
  const sumar=(f,n)=>{const d=new Date(f+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
  assert.equal(limites.max,sumar(limites.min,7));assert.equal(limites.value,limites.max);
  await fecha.fill(sumar(limites.min,8));assert.equal(await fecha.evaluate(el=>el.validity.rangeOverflow),true);
  await b.getByRole('button',{name:'Confirmar entrega'}).click();await visible(fecha);await visible(sr.getByText('Aprobada',{exact:true}));
  await fecha.fill(limites.max);await b.getByRole('button',{name:'Confirmar entrega'}).click();await visible(sr.getByText('Entregada',{exact:true}));
  await nav(b,'Préstamos');const loan=b.getByRole('row').filter({hasText:'LIB-101-'});await loan.getByRole('button',{name:'Devolver',exact:true}).click();await b.getByRole('button',{name:'Confirmar devolución'}).click();await visible(loan.getByText('Devuelto',{exact:true}));
  await p.reload();await nav(p,'Catálogo de libros');await visible(card);assert.match(await card.innerText(),/3 de 3 disponibles/);
});
caso('WEB-13','Ajustes con textos para usuarios finales',async(p)=>{
  await login(p,'000900001');await nav(p,'Ajustes');await visible(p.getByRole('button',{name:'Guardar ajustes'}));assert.equal(await p.getByText('Estas reglas se usan únicamente para la demostración académica.').count(),0);await visible(p.getByText('Define los plazos y límites aplicables a la circulación de los ejemplares.',{exact:false}));
});

caso('WEB-14','Demanda de libros y descarga Excel para ambos perfiles',async(p,nueva)=>{
 await login(p,'000900003');await nav(p,'Catálogo de libros');await p.locator('article').filter({hasText:'LIB-101'}).getByRole('button',{name:'Solicitar',exact:true}).click();await visible(p.getByText('Solicitud enviada. Está pendiente de revisión.',{exact:true}));
 assert.equal(await p.locator('nav').getByTitle('Libros más solicitados').count(),0);
 for(const code of ['000900001','000900002']){const b=await nueva();await login(b,code);await nav(b,'Libros más solicitados');await visible(b.getByRole('row').filter({hasText:'LIB-101'}));const [d]=await Promise.all([b.waitForEvent('download'),b.getByRole('button',{name:'Exportar Excel'}).click()]);assert.equal(d.suggestedFilename(),'biblioteca-demanda.xlsx');assert.equal(await b.getByText('Estudiante',{exact:true}).count(),0);}
});

caso("CP-01-20", "ID obligatorio en formulario", async(p,nueva)=>{
 await p.getByPlaceholder('Tu contraseña').fill(pass);await p.getByRole('button',{name:'Ingresar al sistema'}).click();assert.equal(await p.getByPlaceholder('Ingresa tu ID').evaluate(e=>e.validity.valueMissing),true);await visible(p.getByRole('heading',{name:'Ingresa a tu biblioteca'}));
});
caso("CP-01-21", "Contraseña obligatoria en formulario", async(p,nueva)=>{
 await p.getByPlaceholder('Ingresa tu ID').fill('000900003');await p.getByRole('button',{name:'Ingresar al sistema'}).click();assert.equal(await p.getByPlaceholder('Tu contraseña').evaluate(e=>e.validity.valueMissing),true);await visible(p.getByRole('heading',{name:'Ingresa a tu biblioteca'}));
});
caso("CP-01-22", "Contraseña incorrecta en pantalla", async(p,nueva)=>{
 await login(p,'000900003','Incorrect1');await visible(p.getByText('ID o contraseña incorrectos.',{exact:true}));assert.equal(await p.locator('nav').count(),0);
});
caso("CP-02-35", "Rechazo de extensión CSV en pantalla", async(p,nueva)=>{
 await login(p,'000900002');await nav(p,'Importar padrón académico');await p.locator('input[type=file]').setInputFiles({name:'padron.csv',mimeType:'text/csv',buffer:Buffer.from('codigo,nombres')});await visible(p.getByText('Selecciona un archivo Excel .xlsx. No se admiten CSV ni XLS antiguos.',{exact:true}));assert.equal(await p.getByRole('button',{name:'Importar Excel y actualizar estudiantes'}).isDisabled(),true);
});
caso("CP-02-36", "Rechazo de Excel mayor a 5 MB en pantalla", async(p,nueva)=>{
 await login(p,'000900002');await nav(p,'Importar padrón académico');await p.locator('input[type=file]').setInputFiles({name:'grande.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:Buffer.alloc(5000001)});await visible(p.getByText('El Excel debe pesar como máximo 5 MB.',{exact:true}));assert.equal(await p.getByRole('button',{name:'Importar Excel y actualizar estudiantes'}).isDisabled(),true);
});
caso("CP-02-37", "Importación rechazada con detalle de fila", async(p,nueva)=>{
 await login(p,'000900002');await nav(p,'Importar padrón académico');await p.locator('input[type=file]').setInputFiles(resolve('tests/fixtures/padron_id_invalido.xlsx'));await p.getByRole('button',{name:'Importar Excel y actualizar estudiantes'}).click();await visible(p.getByText('Archivo rechazado: 1 fila(s) con errores. No se guardó ningún cambio.',{exact:true}));await visible(p.getByText('El ID debe tener 9 dígitos y comenzar con 000.',{exact:true}));
});
caso("CP-02-38", "Confirmación de padrón completo", async(p,nueva)=>{
 await login(p,'000900002');await nav(p,'Importar padrón académico');await p.locator('input[type=file]').setInputFiles(resolve('tests/fixtures/padron_nuevo.xlsx'));await visible(p.getByText('padron_nuevo.xlsx',{exact:true}));await p.getByLabel('Tipo de importación').selectOption('completo');const b=p.getByRole('button',{name:'Importar Excel y actualizar estudiantes'});assert.equal(await b.isDisabled(),true);await p.getByRole('checkbox').check();assert.equal(await b.isEnabled(),true);
});
caso("CP-02-39", "Mensaje completo de importación exitosa", async(p,nueva)=>{
 await login(p,'000900002');await nav(p,'Importar padrón académico');await p.locator('input[type=file]').setInputFiles(resolve('tests/fixtures/padron_nuevo.xlsx'));await p.getByRole('button',{name:'Importar Excel y actualizar estudiantes'}).click();await visible(p.getByText('Padrón importado: 1 nuevo(s), 0 actualizado(s) y 0 sin cambios. Antiguos: 0; reincorporados: 0; reservas liberadas: 0. Lote #1.',{exact:true}));
});
caso("CP-03-40", "Duplicado en pantalla como en la demostración", async(p,nueva)=>{
 await login(p,'000900002');await nav(p,'Catálogo de libros');await p.getByRole('button',{name:'Agregar libro'}).click();const d=p.getByRole('dialog',{name:'Agregar un libro'});await visible(d);await d.getByLabel('Código del libro *').fill('LIB-106');await d.getByLabel('Categoría *').selectOption({label:'Negocios'});await d.getByLabel('Título *').fill('Administración');await d.getByLabel('Autor 1').fill('Stephen Robbins');await d.getByLabel('Año de publicación').fill('2018');await d.getByLabel('Cantidad de ejemplares iniciales *').fill('3');await d.getByRole('button',{name:'Registrar libro'}).click();await visible(p.getByText('Ya existe un libro con ese código.',{exact:true}).first());await visible(d);await d.getByRole('button',{name:'Cancelar',exact:true}).click();const c=p.locator('article').filter({hasText:'LIB-106'});assert.equal(await c.count(),1);assert.match(await c.innerText(),/3 de 3 disponibles/);
});
caso("CP-03-41", "Cancelar registro de libro", async(p,nueva)=>{
 await login(p,'000900002');await nav(p,'Catálogo de libros');await p.getByRole('button',{name:'Agregar libro'}).click();const d=p.getByRole('dialog',{name:'Agregar un libro'});await visible(d);await d.getByLabel('Código del libro *').fill('LIB-999');await d.getByRole('button',{name:'Cancelar',exact:true}).click();assert.equal(await d.count(),0);assert.equal(await p.locator('article').filter({hasText:'LIB-999'}).count(),0);
});
caso("CP-03-42", "Añadir y quitar autor en formulario", async(p,nueva)=>{
 await login(p,'000900002');await nav(p,'Catálogo de libros');await p.getByRole('button',{name:'Agregar libro'}).click();const d=p.getByRole('dialog',{name:'Agregar un libro'});await visible(d);await d.getByRole('button',{name:'Agregar otro autor'}).click();await visible(d.getByLabel('Autor 2'));await d.getByRole('button',{name:'Quitar autor 2'}).click();assert.equal(await d.getByLabel('Autor 2').count(),0);await visible(d.getByLabel('Autor 1'));
});
caso("CP-03-43", "Límite de veinte autores en interfaz", async(p,nueva)=>{
 await login(p,'000900002');await nav(p,'Catálogo de libros');await p.getByRole('button',{name:'Agregar libro'}).click();const d=p.getByRole('dialog',{name:'Agregar un libro'});await visible(d);for(let i=0;i<19;i++)await d.getByRole('button',{name:'Agregar otro autor'}).click();await visible(d.getByLabel('Autor 20'));assert.equal(await d.getByRole('button',{name:'Agregar otro autor'}).isDisabled(),true);
});
caso("CP-03-44", "Libro registrado: mensaje de éxito", async(p,nueva)=>{
 await login(p,'000900002');await nav(p,'Catálogo de libros');await p.getByRole('button',{name:'Agregar libro'}).click();const d=p.getByRole('dialog',{name:'Agregar un libro'});await visible(d);await d.getByLabel('Código del libro *').fill('LIB-991');await d.getByLabel('Categoría *').selectOption({label:'Negocios'});await d.getByLabel('Título *').fill('Administración');await d.getByLabel('Autor 1').fill('Stephen Robbins');await d.getByLabel('Año de publicación').fill('2018');await d.getByLabel('Cantidad de ejemplares iniciales *').fill('3');await d.getByRole('button',{name:'Registrar libro'}).click();await visible(p.getByText('Libro registrado con sus ejemplares.',{exact:true}));await visible(p.locator('article').filter({hasText:'LIB-991'}));
});
caso("CP-03-45", "Libro editado: mensaje de éxito", async(p,nueva)=>{
 await login(p,'000900002');await nav(p,'Catálogo de libros');const c=p.locator('article').filter({hasText:'LIB-106'});await c.getByTitle('Editar libro').click();const d=p.getByRole('dialog',{name:'Editar libro'});await d.getByLabel('Título *').fill('Administración QA');await d.getByRole('button',{name:'Guardar cambios'}).click();await visible(p.getByText('Libro actualizado.',{exact:true}));await visible(c.getByRole('heading',{name:'Administración QA'}));
});
caso("CP-03-46", "Agregar copia: mensaje de éxito", async(p,nueva)=>{
 await login(p,'000900002');await nav(p,'Catálogo de libros');const c=p.locator('article').filter({hasText:'LIB-106'});await c.getByRole('button',{name:'Ejemplares'}).click();const d=p.getByRole('dialog');await visible(d);await d.getByLabel('Agregar otra copia').fill('LIB-106-004');await d.getByRole('button',{name:'Agregar ejemplar'}).click();await visible(p.getByText('Ejemplar agregado correctamente.',{exact:true}));await visible(c.getByText('4 de 4 disponibles',{exact:false}));
});
caso("CP-03-47", "Ubicación guardada: mensaje de éxito", async(p,nueva)=>{
 await login(p,'000900002');await nav(p,'Catálogo de libros');const c=p.locator('article').filter({hasText:'LIB-106'});await c.getByRole('button',{name:'Ejemplares'}).click();const d=p.getByRole('dialog');await visible(d);await d.getByRole('button',{name:'Ubicación',exact:true}).first().click();const m=p.getByRole('dialog');await m.getByLabel('Sala o sección *').fill('Sala A');await m.getByLabel('Estante *').fill('E-1');await m.getByLabel('Fila *').fill('F-1');await m.getByRole('button',{name:'Guardar ubicación'}).click();await visible(p.getByText('Ubicación actualizada.',{exact:true}));
});
caso("CP-03-48", "Editar código de copia: mensaje de éxito", async(p,nueva)=>{
 await login(p,'000900002');await nav(p,'Catálogo de libros');const c=p.locator('article').filter({hasText:'LIB-106'});await c.getByRole('button',{name:'Ejemplares'}).click();const d=p.getByRole('dialog');await visible(d);await d.getByRole('button',{name:'Editar código'}).first().click();const m=p.getByRole('dialog');await m.getByLabel('Código del ejemplar *').fill('EJ-QA-106');await m.getByRole('button',{name:'Guardar código'}).click();await visible(p.getByText('Código del ejemplar actualizado.',{exact:true}));
});
caso("CP-03-49", "Estado de ejemplar: mensaje de éxito", async(p,nueva)=>{
 await login(p,'000900002');await nav(p,'Catálogo de libros');const c=p.locator('article').filter({hasText:'LIB-106'});await c.getByRole('button',{name:'Ejemplares'}).click();const d=p.getByRole('dialog');await visible(d);await d.locator('select').first().selectOption('mantenimiento');await visible(p.getByText('Estado del ejemplar actualizado.',{exact:true}));await visible(c.getByText('2 de 3 disponibles',{exact:false}));
});
caso("CP-04-07", "Búsqueda sin resultados y restablecimiento", async(p,nueva)=>{
 await login(p,'000900003');await nav(p,'Catálogo de libros');const f=p.getByPlaceholder('Buscar por título, autor o código...');await f.fill('INEXISTENTE-XYZ');await visible(p.getByRole('heading',{name:'No encontramos libros'}));await visible(p.getByText('Revisa los filtros o intenta con otro título.',{exact:true}));await f.fill('');await visible(p.locator('article').first());assert.equal(await p.locator('article').count(),6);
});
caso("CP-04-08", "Filtrar categoría y volver a todas", async(p,nueva)=>{
 await login(p,'000900003');await nav(p,'Catálogo de libros');const f=p.locator('.busqueda-fila select');await f.selectOption('Negocios');assert.equal(await p.locator('article').count(),1);await visible(p.locator('article').filter({hasText:'Administración'}));await f.selectOption('');assert.equal(await p.locator('article').count(),6);
});
caso("CP-05-11", "Confirmación de solicitud pendiente", async(p,nueva)=>{
 await login(p,'000900003');await nav(p,'Catálogo de libros');const c=p.locator('article').filter({hasText:'LIB-106'});await c.getByRole('button',{name:'Solicitar',exact:true}).click();await visible(p.getByText('Solicitud enviada. Está pendiente de revisión.',{exact:true}));await visible(c.getByRole('button',{name:'Solicitado'}));assert.equal(await c.getByRole('button',{name:'Solicitado'}).isDisabled(),true);
});
caso("CP-05-12", "Cancelar diálogo de cancelación de solicitud", async(p,nueva)=>{
 await login(p,'000900003');await nav(p,'Catálogo de libros');await p.locator('article').filter({hasText:'LIB-106'}).getByRole('button',{name:'Solicitar',exact:true}).click();await visible(p.getByText('Solicitud enviada. Está pendiente de revisión.',{exact:true}));await nav(p,'Mis solicitudes');const r=p.getByRole('row').filter({hasText:'LIB-106'});await visible(r);p.once('dialog',async d=>{assert.equal(d.message(),'¿Cancelar esta solicitud?');await d.dismiss()});await r.getByRole('button',{name:'Cancelar'}).click();await visible(r.getByText('Pendiente',{exact:true}));
});
caso("CP-05-13", "Confirmar cancelación de solicitud", async(p,nueva)=>{
 await login(p,'000900003');await nav(p,'Catálogo de libros');await p.locator('article').filter({hasText:'LIB-106'}).getByRole('button',{name:'Solicitar',exact:true}).click();await visible(p.getByText('Solicitud enviada. Está pendiente de revisión.',{exact:true}));await nav(p,'Mis solicitudes');const r=p.getByRole('row').filter({hasText:'LIB-106'});await visible(r);p.once('dialog',async d=>{assert.equal(d.message(),'¿Cancelar esta solicitud?');await d.accept()});await r.getByRole('button',{name:'Cancelar'}).click();await visible(p.getByText('Solicitud cancelada.',{exact:true}));await visible(r.getByText('Cancelada',{exact:true}));
});
caso("CP-06-12", "Aprobar: mensaje exacto y reserva", async(p,nueva)=>{
 await login(p,'000900003');await nav(p,'Catálogo de libros');await p.locator('article').filter({hasText:'LIB-106'}).getByRole('button',{name:'Solicitar',exact:true}).click();await visible(p.getByText('Solicitud enviada. Está pendiente de revisión.',{exact:true}));const b=await nueva();await login(b,'000900002');await nav(b,'Solicitudes');const r=b.getByRole('row').filter({hasText:'LIB-106'});await visible(r);await r.getByRole('button',{name:'Aprobar',exact:true}).click();await visible(b.getByText('Solicitud aprobada; copia reservada.',{exact:true}));await visible(r.getByText('Aprobada',{exact:true}));
});
caso("CP-06-13", "Rechazar: mensaje exacto y motivo", async(p,nueva)=>{
 await login(p,'000900003');await nav(p,'Catálogo de libros');await p.locator('article').filter({hasText:'LIB-106'}).getByRole('button',{name:'Solicitar',exact:true}).click();await visible(p.getByText('Solicitud enviada. Está pendiente de revisión.',{exact:true}));const b=await nueva();await login(b,'000900002');await nav(b,'Solicitudes');const r=b.getByRole('row').filter({hasText:'LIB-106'});await visible(r);await r.getByRole('button',{name:'Rechazar',exact:true}).click();const d=b.getByRole('dialog',{name:'Rechazar solicitud'});await d.getByLabel('Motivo del rechazo *').fill('No autorizado');await d.getByRole('button',{name:'Confirmar rechazo'}).click();await visible(b.getByText('Solicitud rechazada con motivo registrado.',{exact:true}));await visible(r.getByText('Rechazada',{exact:true}));await visible(r.getByText('No autorizado',{exact:true}));
});
caso("CP-07-19", "Entrega: mensaje exacto", async(p,nueva)=>{
 await login(p,'000900003');await nav(p,'Catálogo de libros');await p.locator('article').filter({hasText:'LIB-106'}).getByRole('button',{name:'Solicitar',exact:true}).click();await visible(p.getByText('Solicitud enviada. Está pendiente de revisión.',{exact:true}));const b=await nueva();await login(b,'000900002');await nav(b,'Solicitudes');const r=b.getByRole('row').filter({hasText:'LIB-106'});await visible(r);await r.getByRole('button',{name:'Aprobar'}).click();await r.getByRole('button',{name:'Entregar'}).click();await b.getByRole('button',{name:'Confirmar entrega'}).click();await visible(b.getByText('Entrega registrada. El ejemplar ahora está prestado.',{exact:true}));await visible(r.getByText('Entregada',{exact:true}));
});
caso("CP-07-20", "Préstamo presencial: mensaje exacto", async(p,nueva)=>{
 await login(p,'000900002');await nav(p,'Préstamos');await p.getByRole('button',{name:'Préstamo presencial'}).click();const d=p.getByRole('dialog',{name:'Préstamo presencial'});await d.getByLabel('Estudiante activo').selectOption('3');await d.getByLabel('Libro',{exact:true}).selectOption('6');await d.getByRole('button',{name:'Registrar entrega'}).click();await visible(p.getByText('Préstamo presencial registrado.',{exact:true}));
});
caso("CP-08-10", "Devolución: mensaje exacto", async(p,nueva)=>{
 await login(p,'000900002');await nav(p,'Préstamos');await p.getByRole('button',{name:'Préstamo presencial'}).click();const d=p.getByRole('dialog',{name:'Préstamo presencial'});await d.getByLabel('Estudiante activo').selectOption('3');await d.getByLabel('Libro',{exact:true}).selectOption('6');await d.getByRole('button',{name:'Registrar entrega'}).click();const r=p.getByRole('row').filter({hasText:'LIB-106-'});await r.getByRole('button',{name:'Devolver'}).click();await p.getByRole('button',{name:'Confirmar devolución'}).click();await visible(p.getByText('Devolución registrada. Revisa si requiere mantenimiento.',{exact:true}));await visible(r.getByText('Devuelto',{exact:true}));
});
caso("CP-09-13", "Ayuda de recuperación: texto exacto", async(p,nueva)=>{
 const b=p.getByRole('button',{name:'¿Olvidaste tu contraseña?'});await b.click();const m=p.getByText('Para recuperar tu cuenta, solicita ayuda al administrador de biblioteca. Por seguridad se verificará tu identidad antes del cambio. No se envían correos automáticos.',{exact:true});await visible(m);await b.click();assert.equal(await m.count(),0);
});
caso("CP-10-11", "Historial vacío: texto exacto", async(p,nueva)=>{
 await login(p,'000900003');await nav(p,'Historial');await visible(p.getByText('Aquí puedes ver tus propios préstamos.',{exact:true}));await visible(p.getByText('Todavía no hay registros para mostrar.',{exact:true}));
});
caso("CP-19-09", "Descarga Excel vacía: aviso exacto", async(p,nueva)=>{
 await login(p,'000900002');await nav(p,'Libros más solicitados');await visible(p.getByText('Todavía no hay registros para mostrar.',{exact:true}));const download=p.waitForEvent('download');await p.getByRole('button',{name:'Exportar Excel'}).click();assert.equal((await download).suggestedFilename(),'biblioteca-demanda.xlsx');await visible(p.getByText('No se encontraron solicitudes; se descargó un Excel con encabezados.',{exact:true}));
});

caso("CP-02-40", "Bloquear cuenta: confirmación y mensaje", async(p,nueva)=>{await login(p,'000900001');await nav(p,'Estudiantes');const r=p.getByRole('row').filter({hasText:'000900004'});await visible(r);p.once('dialog',async d=>{assert.equal(d.message(),'¿Desactivar a Valeria?');await d.accept()});await r.getByRole('button',{name:'Desactivar'}).click();await visible(p.getByText('Estado actualizado.',{exact:true}));await visible(r.getByText('Inactivo',{exact:true}));});
caso("CP-09-14", "Restablecer contraseña: mensaje y nueva sesión", async(p,nueva)=>{await login(p,'000900001');await nav(p,'Restablecer contraseñas');const r=p.getByRole('row').filter({hasText:'000900004'});await r.getByRole('button',{name:'Restablecer',exact:true}).click();const d=p.getByRole('dialog',{name:'Restablecer contraseña'});await d.getByLabel('Contraseña nueva',{exact:true}).fill('Nueva123');await d.getByLabel('Confirmar contraseña',{exact:true}).fill('Nueva123');await d.getByRole('checkbox').check();await d.getByRole('button',{name:'Restablecer contraseña'}).click();await visible(p.getByText('Contraseña actualizada. La persona deberá iniciar sesión nuevamente.',{exact:true}));const e=await nueva();await login(e,'000900004','Nueva123');await visible(e.getByRole('heading',{name:'Mi biblioteca',exact:true}));});
caso("CP-12-13", "Renovación: mensaje exacto", async(p,nueva)=>{const base=new URL(p.url()).origin;const a=await p.request.post(base+'/api/login',{data:{usuario:'000900002',clave:pass}});assert.equal(a.status(),200);const token=(await a.json()).csrf;const res=await p.request.post(base+'/api/prestamos/directo',{headers:{'X-CSRF-Token':token},data:{estudiante_id:3,libro_id:6}});assert.equal(res.status(),200);await p.reload();await nav(p,'Renovaciones');await visible(p.getByRole('button',{name:'Renovar siete días'}));await p.locator('select[name=prestamo_id]').selectOption('1');await p.getByRole('button',{name:'Renovar siete días'}).click();await visible(p.getByText('Préstamo renovado.',{exact:true}));});
caso("CP-13-14", "Registrar pérdida: mensaje exacto", async(p,nueva)=>{const base=new URL(p.url()).origin;const a=await p.request.post(base+'/api/login',{data:{usuario:'000900002',clave:pass}});assert.equal(a.status(),200);const token=(await a.json()).csrf;const res=await p.request.post(base+'/api/prestamos/directo',{headers:{'X-CSRF-Token':token},data:{estudiante_id:3,libro_id:6}});assert.equal(res.status(),200);await p.reload();await nav(p,'Pérdidas de ejemplares');await p.locator('select[name=prestamo_id]').selectOption('1');await p.getByLabel('Motivo').fill('Libro extraviado');await p.getByRole('button',{name:'Registrar pérdida'}).click();await visible(p.getByText('Pérdida registrada.',{exact:true}));await visible(p.getByText('Pendiente',{exact:true}));});
caso("CP-13-15", "Recuperar pérdida bueno", async(p,nueva)=>{const base=new URL(p.url()).origin;const a=await p.request.post(base+'/api/login',{data:{usuario:'000900002',clave:pass}});assert.equal(a.status(),200);const token=(await a.json()).csrf;const res=await p.request.post(base+'/api/prestamos/directo',{headers:{'X-CSRF-Token':token},data:{estudiante_id:3,libro_id:6}});assert.equal(res.status(),200);await p.reload();await nav(p,'Pérdidas de ejemplares');await p.locator('select[name=prestamo_id]').selectOption('1');await p.getByLabel('Motivo').fill('Libro extraviado');await p.getByRole('button',{name:'Registrar pérdida'}).click();await visible(p.getByText('Pérdida registrada.',{exact:true}));await p.getByRole('button',{name:"En buen estado"}).click();await visible(p.getByText("Libro recuperado.",{exact:true}));await visible(p.getByText('Recuperado',{exact:true}));});
caso("CP-13-16", "Recuperar pérdida mantenimiento", async(p,nueva)=>{const base=new URL(p.url()).origin;const a=await p.request.post(base+'/api/login',{data:{usuario:'000900002',clave:pass}});assert.equal(a.status(),200);const token=(await a.json()).csrf;const res=await p.request.post(base+'/api/prestamos/directo',{headers:{'X-CSRF-Token':token},data:{estudiante_id:3,libro_id:6}});assert.equal(res.status(),200);await p.reload();await nav(p,'Pérdidas de ejemplares');await p.locator('select[name=prestamo_id]').selectOption('1');await p.getByLabel('Motivo').fill('Libro extraviado');await p.getByRole('button',{name:'Registrar pérdida'}).click();await visible(p.getByText('Pérdida registrada.',{exact:true}));await p.getByRole('button',{name:"Dañado"}).click();await visible(p.getByText("Libro en mantenimiento.",{exact:true}));await visible(p.getByText('Recuperado',{exact:true}));});
caso("CP-14-15", "Registrar personal: mensaje exacto", async(p,nueva)=>{await login(p,'000900001');await nav(p,'Cuentas del personal');await p.getByLabel('ID de usuario').fill('000902001');await p.getByLabel('Correo @upao.edu.pe').fill('lauraqa@upao.edu.pe');await p.getByLabel('Nombres',{exact:true}).fill('Laura');await p.getByLabel('Apellidos',{exact:true}).fill('Flores');await p.getByLabel('Contraseña inicial').fill('Bibli123');await p.getByLabel('Confirmar contraseña',{exact:true}).fill('Bibli123');await p.getByRole('button',{name:'Registrar cuenta'}).click();await visible(p.getByText('Cambios guardados.',{exact:true}));await visible(p.getByRole('row').filter({hasText:'000902001'}));});
caso("CP-16-06", "Inventario: cantidades iniciales", async(p,nueva)=>{await login(p,'000900002');await nav(p,'Inventario');await visible(p.getByRole('heading',{name:'Detalle de ejemplares'}));const tables=p.locator('table');await visible(tables.last());assert.equal(await tables.last().locator('tbody tr').count(),18);});
caso("CP-17-06", "Alertas: texto sin sanción automática", async(p,nueva)=>{await login(p,'000900002');await nav(p,'Préstamos vencidos');await visible(p.getByText('Estas alertas son informativas; ningún atraso aplica una sanción automáticamente. Confirma físicamente la devolución antes de sancionar.',{exact:true}));await visible(p.getByText('0 préstamos vencidos.',{exact:true}));});
caso("CP-18-09", "Reporte sin solicitudes: estado vacío", async(p,nueva)=>{await login(p,'000900002');await nav(p,'Libros más solicitados');await visible(p.getByText('Todavía no hay registros para mostrar.',{exact:true}));await visible(p.getByText('Solicitudes registradas en el período: 0.',{exact:true}));});
caso("CP-20-09", "Indicadores: aclaración de vencidos", async(p,nueva)=>{await login(p,'000900001');await nav(p,'Indicadores');await visible(p.getByText('Los vencidos están incluidos dentro de los abiertos.',{exact:true}));for(const t of ['Préstamos abiertos','Vencidos','Devueltos en el período','Ejemplares disponibles'])await visible(p.getByText(t,{exact:true}));});
