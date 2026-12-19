import test from 'node:test';
import assert from 'node:assert/strict';
import {fpWorlds,fpCanStand,fpMove,fpNearby,fpVector} from './fp-world.js';
test('camera-relative movement is normalized',()=>{
 assert.deepEqual(fpVector(0,1,0),[0,-1]);
 const [x,z]=fpVector(Math.PI/2,1,0);assert.ok(Math.abs(x-1)<1e-8&&Math.abs(z)<1e-8);
 assert.ok(Math.abs(Math.hypot(...fpVector(0,1,1))-1)<1e-8);
});
for(const [id,w] of Object.entries(fpWorlds))test(id+' has reachable stars and safe spawn',()=>{
 assert.ok(fpCanStand(w,...w.spawn));
 for(const p of w.stars)assert.ok(fpCanStand(w,...p),'blocked star '+p);
 const step=.25,seen=new Set(),q=[[...w.spawn]];
 for(let i=0;i<q.length;i++){const [x,z]=q[i],k=x+','+z;if(seen.has(k)||!fpCanStand(w,x,z))continue;seen.add(k);
  for(const [dx,dz] of [[step,0],[-step,0],[0,step],[0,-step]])q.push([x+dx,z+dz]);}
 for(let i=0;i<w.stars.length;i++){const [a,b]=w.stars[i];assert.ok([...seen].some(k=>{const [x,z]=k.split(',').map(Number);return Math.hypot(x-a,z-b)<.85;}),'unreachable '+i);}
 const [x,z]=w.stars[0];assert.deepEqual(fpNearby(w,[x,z],[]),[0]);assert.deepEqual(fpNearby(w,[x,z],[0]),[]);
 assert.ok(fpCanStand(w,...fpMove(w,w.spawn,100,100)));
});
test('lake and buildings block movement',()=>{
 assert.equal(fpCanStand(fpWorlds.lake,15,7),false);
 assert.equal(fpCanStand(fpWorlds.snow,10,5),false);
 const p=fpMove(fpWorlds.meadow,[4,14],-100,0);assert.ok(p[0]>=.84);
});
