import {chromium} from 'playwright-core';
import {build} from 'esbuild';
import assert from 'node:assert/strict';
const js=(await build({entryPoints:['scripts/paths.ts'],bundle:true,write:false,format:'iife'})).outputFiles[0].text;
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox']});
try{
 const p=await b.newPage();await p.addScriptTag({content:js});
 const results=await p.evaluate(()=>window.paths());
 console.table(results);for(const r of results){assert.equal(r.pickups,8);assert.equal(r.reachable,r.total)}
}finally{await b.close()}
