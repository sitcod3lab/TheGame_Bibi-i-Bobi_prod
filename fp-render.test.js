import test from 'node:test';
import assert from 'node:assert/strict';
import {createRenderer} from './fp-render.js';
import {fpWorlds} from './fp-world.js';
test('software renderer draws when WebGL is unavailable',()=>{
 let fills=0;
 const ctx={clearRect(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){fills++;},stroke(){}};
 const canvas={width:0,height:0,clientWidth:640,clientHeight:384,getContext:type=>type==='2d'?ctx:null};
 const r=createRenderer(canvas);
 for(const [id,world] of Object.entries(fpWorlds)){
  r.setWorld(world,id,'bobi');
  r.render({x:world.spawn[0],z:world.spawn[1],yaw:0,pitch:0,world,got:[],time:1});
 }
 assert.ok(fills>0);r.dispose();
});
