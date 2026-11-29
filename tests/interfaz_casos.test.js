import {test,before} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {JSDOM} from 'jsdom';
let bundle;
before(async()=>{const result=await build({entryPoints:['src/main.jsx'],bundle:true,write:false,format:'iife',platform:'browser',loader:{'.css':'empty'},define:{'process.env.NODE_ENV':'"production"'}});bundle=result.outputFiles[0].text;});
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function wait(predicate){for(let i=0;i<200;i++){if(predicate())return;await delay(25)}throw Error('La condición DOM no se cumplió');}
function caso(id,title,fn,student=false){test(`${id} | ${title}`,{timeout:12000},async()=>{
 const dom=new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>',{url:'http://localhost/',runScripts:'outside-only',pretendToBeVisual:true});
 const w=dom.window;w.TextEncoder=TextEncoder;w.TextDecoder=TextDecoder;
 const user={id:3,codigo:'000900003',nombres:'Alumno',apellidos:'De Prueba',rol:'estudiante',activo:true};
 w.fetch=async(path)=>{const p=String(path);const values={'/api/me':{usuario:user,csrf:'demo'},'/api/libros':[],'/api/solicitudes':[],'/api/carreras':[],'/api/config':{hoy:'2026-11-25',categorias:[],diasPrestamo:7,maximoPrestamos:3},'/api/cupo':{activos:0,pendientes:0,aprobadas:0,ocupados:0,disponibles:3,limite:3}};return {ok:student||p!='/api/me',json:async()=>student?(values[p]??[]):{error:'Sesión no iniciada'}};};
 try {w.eval(bundle);const doc=w.document;await wait(()=>student?!!doc.querySelector('nav'):!!doc.querySelector('form input[type=password]'));await fn(doc);}
 finally {dom.window.close();}
});}
caso("CP-01-07","Contraseña enmascarada y alternancia voluntaria",async(doc)=>{
  const input=doc.querySelector('input[placeholder="Tu contraseña"]');assert.equal(input.type,'password');const b=doc.querySelector('[aria-label="Mostrar contraseña"]');b.click();await wait(()=>input.type==='text');b.click();await wait(()=>input.type==='password');
},false);
caso("CP-01-08","Campos obligatorios en pantalla",async(doc)=>{
  const form=doc.querySelector('form');assert.equal(form.querySelectorAll('input[required]').length,2);const id=form.querySelector('input[placeholder="Ingresa tu ID"]');assert.ok(id);assert.equal(id.type,'text');assert.equal(id.maxLength,9);assert.equal(id.pattern,'000[0-9]{6}');assert.equal(form.checkValidity(),false);id.value='000900003';assert.equal(id.checkValidity(),true);id.value='00090000A';assert.equal(id.checkValidity(),false);
},false);
caso("CP-09-04","Ayuda de contraseña olvidada",async(doc)=>{
  [...doc.querySelectorAll('button')].find(b=>b.textContent.includes('Olvidaste')).click();await wait(()=>doc.body.textContent.includes('No se envían correos automáticos'));assert.match(doc.body.textContent,/solicita ayuda al administrador/);
},false);
caso("CP-10-04","Historial accesible desde menú estudiante",async(doc)=>{
  const b=[...doc.querySelectorAll('nav button')].find(b=>b.textContent.includes('Historial'));assert.ok(b);b.click();await wait(()=>doc.querySelector('h1')?.textContent.includes('Historial de préstamos'));await wait(()=>doc.body.textContent.includes('tus propios préstamos'));assert.equal(doc.querySelector('input[name=codigo]'),null);
},true);
