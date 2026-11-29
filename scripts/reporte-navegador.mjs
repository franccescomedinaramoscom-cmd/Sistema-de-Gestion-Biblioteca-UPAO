import {spawnSync} from 'node:child_process';
import {mkdirSync,rmSync,writeFileSync,readFileSync,existsSync} from 'node:fs';
import {panel} from './panel-pruebas.mjs';
mkdirSync('evidencias',{recursive:true});
for(const name of ['navegador.xml','navegador.html','navegador.csv','navegador.txt','capturas'])rmSync('evidencias/'+name,{force:true,recursive:true});
const ids=[...readFileSync('navegador/funcional.test.mjs','utf8').matchAll(/caso\(\s*['"]((?:WEB-\d+|CP-\d{2}-\d{2}))['"]/g)].map(m=>m[1]);
const p=spawnSync(process.execPath,['--test','--test-reporter=spec','--test-reporter=junit','--test-reporter-destination=stdout','--test-reporter-destination=evidencias/navegador.xml','navegador/funcional.test.mjs'],{encoding:'utf8',maxBuffer:10*1024*1024});
const xml=existsSync('evidencias/navegador.xml')?readFileSync('evidencias/navegador.xml','utf8'):'';
const results=new Map();
for(const m of xml.matchAll(/<testcase\b([^>]*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g)){
 const id=m[1].match(/\bname="((?:WEB-\d+|CP-\d{2}-\d{2}))\s*\|/)?.[1];if(!id)continue;
 results.set(id,results.has(id)?'DUPLICADO':/<(?:failure|error)\b/.test(m[2]||'')?'FALLIDO':/<skipped\b/.test(m[2]||'')?'OMITIDO':'APROBADO');
}
const missing=ids.filter(id=>results.get(id)!=='APROBADO');
const exitCode=p.status===0&&ids.length>0&&missing.length===0?0:1;
writeFileSync('evidencias/navegador.csv','\uFEFFCaso,Resultado\r\n'+ids.map(id=>id+','+(results.get(id)||'NO EJECUTADO')).join('\r\n')+'\r\n');
const log=`Node ${process.version}\nFecha UTC: ${new Date().toISOString()}\nCódigo de salida: ${exitCode}\nCasos aprobados: ${ids.length-missing.length}/${ids.length}\n\n${p.stdout||''}${p.stderr||''}${p.error||''}`;
writeFileSync('evidencias/navegador.txt',log);process.stdout.write(log);
panel({xmlPath:'evidencias/navegador.xml',htmlPath:'evidencias/navegador.html',title:'Biblioteca UPAO | Pruebas en navegador real',exitCode,scope:`${ids.length} escenarios WEB con React, API y SQLite temporal. Solo se aprueba si se ejecutan todos y ninguno falla. Consulta navegador.csv y las capturas de fallos.`});
process.exitCode=exitCode;
