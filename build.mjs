import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const read=p=>readFileSync(p,'utf8');
const noImports=s=>s.replace(/^import .*?;\n/gm,'');
const noExports=s=>s.replace(/^export /gm,'');
const moduleBlock=(file,name,names,pre='')=>`const ${name}=(()=>{\n${pre}\n${noExports(noImports(read(file)))}\nreturn {${names.join(',')}};\n})();\n`;
const modules=moduleBlock('character-mesh.js','CharacterMesh',['appendCharacter','drawCharacterPreview'])
 +'const {appendCharacter,drawCharacterPreview}=CharacterMesh;\n'
 +moduleBlock('fp-world.js','FPWorld',['fpWorlds','fpCanStand','fpMove','fpNearby','fpVector','storyClues','fpBearing','fpTarget','fpStamina'])
 +moduleBlock('fp-render.js','FPRender',['createRenderer'],'const {appendCharacter}=CharacterMesh;')
 +moduleBlock('firstperson.js','FPMode',['createFirstPerson'],'const {fpWorlds,fpCanStand,fpMove,fpNearby,fpVector,storyClues,fpBearing,fpTarget,fpStamina}=FPWorld;const {createRenderer}=FPRender;')
 +'const {createFirstPerson}=FPMode;\n'
 +moduleBlock('egg-core.js','EggCore',['eggCourses','eggThemes','eggKinds','eggSpawn','eggStep','eggNear','eggReadSave','eggPickup','eggDeliver','eggAdvance','eggUpgrade'])
 +moduleBlock('egg-adventure.js','EggMode',['createEggAdventure'],'const {eggCourses,eggThemes,eggKinds,eggSpawn,eggStep,eggNear,eggReadSave,eggPickup,eggDeliver,eggAdvance,eggUpgrade}=EggCore;const {createRenderer}=FPRender;')
 +'const {createEggAdventure}=EggMode;\n';
const js=noExports(read('core.js'))+'\n'+modules+noImports(read('game.js'));
const html=read('index.html').replace('<link rel="stylesheet" href="./style.css">','<style>'+read('style.css')+'</style>').replace('<script type="module" src="./game.js"></script>','<script type="module">\n'+js+'\n</script>');
mkdirSync('dist',{recursive:true});writeFileSync('dist/index.html',html);
const worker='const page = '+JSON.stringify(html)+';\nexport default { async fetch(request) { const url = new URL(request.url); if (url.pathname !== "/" && url.pathname !== "/index.html") return new Response("Not found", {status:404}); return new Response(page, {headers: {"content-type":"text/html; charset=utf-8","x-content-type-options":"nosniff","cache-control":"no-cache"}}); } };\n';
writeFileSync('dist/worker.mjs',worker);

