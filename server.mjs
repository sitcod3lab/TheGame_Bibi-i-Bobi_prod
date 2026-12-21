import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
const files={'/character-mesh.js':'character-mesh.js','/character-art.js':'character-art.js','/egg-core.js':'egg-core.js','/egg-adventure.js':'egg-adventure.js','/':'index.html','/index.html':'index.html','/style.css':'style.css','/core.js':'core.js','/game.js':'game.js','/fp-world.js':'fp-world.js','/fp-render.js':'fp-render.js','/firstperson.js':'firstperson.js'};
createServer(async(req,res)=>{const file=files[new URL(req.url,'http://localhost').pathname];if(!file){res.writeHead(404).end();return;}try{res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');res.end(await readFile(file));}catch{res.writeHead(500).end();}}).listen(process.env.PORT||3000,'0.0.0.0');

