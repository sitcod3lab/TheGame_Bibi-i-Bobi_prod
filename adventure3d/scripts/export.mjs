import {chromium} from 'playwright-core';
import {build} from 'esbuild';
import {writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
const out=resolve(process.env.OUT||'exports');
const js=(await build({entryPoints:['scripts/export.ts'],bundle:true,write:false,format:'iife'})).outputFiles[0].text;
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox']});
try{
 const p=await b.newPage();
 await p.exposeFunction('writeAsset',async(path,base64)=>{await writeFile(resolve(out,path),Buffer.from(base64,'base64'));console.log(path)});
 await p.addScriptTag({content:js});
 for(const kind of process.argv.slice(2)){await mkdir(resolve(out,kind),{recursive:true});await p.evaluate(k=>window.run(k),kind)}
}finally{await b.close()}
