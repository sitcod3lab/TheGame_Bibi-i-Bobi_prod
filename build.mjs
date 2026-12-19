import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const read=p=>readFileSync(p,'utf8');
const core=read('core.js').replace(/^export /gm,'');
const game=read('game.js').replace(/^import .*?;\n/,'');
const html=read('index.html').replace('<link rel="stylesheet" href="./style.css">','<style>'+read('style.css')+'</style>').replace('<script type="module" src="./game.js"></script>','<script type="module">\n'+core+'\n'+game+'\n</script>');
mkdirSync('dist',{recursive:true});writeFileSync('dist/index.html',html);
const worker='const page = '+JSON.stringify(html)+';\nexport default { async fetch(request) { const url = new URL(request.url); if (url.pathname !== "/" && url.pathname !== "/index.html") return new Response("Not found", {status:404}); return new Response(page, {headers: {"content-type":"text/html; charset=utf-8","x-content-type-options":"nosniff","cache-control":"no-cache"}}); } };\n';
writeFileSync('dist/worker.mjs',worker);
