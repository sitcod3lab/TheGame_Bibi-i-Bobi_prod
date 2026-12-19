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
 assert.equal(frames,3);assert.ok(visible);r.dispose();
});
