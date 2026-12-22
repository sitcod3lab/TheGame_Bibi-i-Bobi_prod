import {chromium} from 'playwright-core';
import {build} from 'esbuild';
import {writeFile} from 'node:fs/promises';
const js=(await build({entryPoints:['scripts/portraits.ts'],bundle:true,write:false,format:'iife'})).outputFiles[0].text;
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const p=await b.newPage();p.on('pageerror',console.error);await p.addScriptTag({content:js});
 const result=await p.evaluate(()=>window.paint());if(Object.keys(result).length!==29)throw Error('Missing portraits');
 await writeFile('src/portraits.ts','export const art:Record<string,string>='+JSON.stringify(result,null,1)+';\n');
}finally{await b.close()}
