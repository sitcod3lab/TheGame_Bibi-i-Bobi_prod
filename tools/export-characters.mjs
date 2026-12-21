// Run: node tools/export-characters.mjs [output-directory]
// Requires Blender on PATH, or set BLENDER to its executable.
import {appendCharacter} from '../character-mesh.js';
import {mkdirSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const out=resolve(process.argv[2]||'character-exports');
const temp=mkdtempSync(join(tmpdir(),'bibi-mesh-'));
const ids=['bibi','bobi','gogo','zazi','zina','daro','zizi'];
try {
 mkdirSync(out,{recursive:true});
 for(const id of ids){
  const vertices=[];appendCharacter(vertices,id);
  const data=new Float32Array(vertices);
  writeFileSync(join(temp,id+'.bin'),Buffer.from(data.buffer));
 }
 const script=join(dirname(fileURLToPath(import.meta.url)),'export-characters.py');
 const r=spawnSync(process.env.BLENDER||'blender',['-b','-t','2','--python-exit-code','1','-P',script,'--',temp,out,...ids],{stdio:'inherit'});
 if(r.error)throw r.error;
 if(r.status!==0)throw Error('Blender export failed with exit code '+r.status);
} finally {rmSync(temp,{recursive:true,force:true});}
