import test from 'node:test';
import assert from 'node:assert/strict';
import {createRenderer} from './fp-render.js';
import {fpWorlds} from './fp-world.js';
test('software renderer draws when WebGL is unavailable',()=>{
 let frames=0,visible=false;
 const ctx={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(img){frames++;visible ||= img.data.some(v=>v>0);}};
 const canvas={width:0,height:0,clientWidth:320,clientHeight:192,getContext:type=>type==='2d'?ctx:null};
 const r=createRenderer(canvas);
 for(const [id,world] of Object.entries(fpWorlds)){
  r.setWorld(world,id,'bobi');
  r.render({x:world.spawn[0],z:world.spawn[1],yaw:0,pitch:0,world,got:[],time:1});
 }
 assert.equal(frames,Object.keys(fpWorlds).length);assert.ok(visible);r.dispose();
});
import {eggCourses} from './egg-core.js';
test('egg courses render through the software fallback',()=>{
 let frames=0;
 const ctx={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){frames++;}};
 const canvas={width:0,height:0,clientWidth:200,clientHeight:120,getContext:type=>type==='2d'?ctx:null};
 const r=createRenderer(canvas);
 for(const [id,world] of Object.entries(eggCourses)){
  r.setWorld(world,id,'bibi');
  r.render({x:4,z:15,eyeY:1.48,yaw:.85,pitch:-.1,world,got:[],time:1,eggState:{delivered:[],carry:null,pets:[1,0,0]}});
 }
 assert.equal(frames,Object.keys(eggCourses).length);r.dispose();
});

