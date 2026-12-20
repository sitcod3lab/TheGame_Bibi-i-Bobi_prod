import test from 'node:test';
import assert from 'node:assert/strict';
import {eggCourses,eggSpawn,eggStep,eggLanding,eggNear,eggNewSave,eggReadSave,eggPickup,eggDeliver,eggAdvance,eggUpgrade} from './egg-core.js';
test('each course connects home to every nest through jumpable platforms',()=>{
 for(const c of Object.values(eggCourses)){
  const ps=c.platforms,seen=new Set([0]),queue=[0];
  // Maximum horizontal travel during a jump to a higher platform.
  for(let i=0;i<queue.length;i++)for(let j=0;j<ps.length;j++){
   if(seen.has(j))continue;const a=ps[queue[i]],b=ps[j],dh=b.y-a.y;
   const discriminant=5.8**2-2*13*dh;if(discriminant<0)continue;
   const t=(5.8+Math.sqrt(discriminant))/13;
   const gap=Math.hypot(Math.max(0,Math.abs(a.x-b.x)-(a.w+b.w)/2+.2),Math.max(0,Math.abs(a.z-b.z)-(a.d+b.d)/2+.2));
   if(gap<3.8*t-.15){seen.add(j);queue.push(j);}
  }
  assert.equal(seen.size,ps.length,c.id+' has an unreachable platform');
  assert.equal(ps.filter(p=>p.nest!==null).length,3);
 }
});
test('jump lands and a fall restores the checkpoint',()=>{
 const c=eggCourses.meadow;let p=eggSpawn(c);
 p=eggStep(c,p,{jump:true},.08);assert.ok(p.y>0&&!p.grounded);
 for(let i=0;i<20;i++)p=eggStep(c,p,{},.08);
 assert.equal(p.y,0);assert.equal(p.grounded,true);
 p=eggStep(c,{...p,x:30,z:30,y:-4.99,vy:-3,grounded:false,checkpoint:2},{},.08);
 assert.equal(p.x,c.platforms[2].x);assert.equal(p.y,c.platforms[2].y);
 assert.equal(eggLanding(c,0,0,1,0),null);
});
test('pickup requires a nest and delivery requires home; hatch and income persist',()=>{
 const c=eggCourses.meadow,s=eggNewSave(),nest=c.platforms[5],home=c.platforms[0];
 const at=q=>({x:q.x,z:q.z,y:q.y,grounded:true});
 assert.equal(eggPickup(c,at(home),s),false);assert.equal(eggPickup(c,at(nest),s),true);
 assert.equal(eggPickup(c,at(nest),s),false);assert.equal(eggDeliver(c,at(nest),s,1000),false);
 assert.equal(eggDeliver(c,at(home),s,1000),true);assert.equal(s.coins,25);assert.equal(s.queue.length,1);
 assert.equal(eggAdvance(s,7000,0),true);assert.equal(s.pets[0],1);
 for(let i=0;i<100;i++)eggAdvance(s,7000,.1);
 assert.equal(s.coins,26);assert.deepEqual(eggReadSave(JSON.stringify(s)),s);
});
test('upgrades and save validation protect the economy',()=>{
 const s=eggNewSave();assert.equal(eggUpgrade(s,'hatch'),false);s.coins=100;
 assert.equal(eggUpgrade(s,'hatch'),true);assert.equal(s.coins,60);
 assert.equal(eggUpgrade(s,'bonus'),true);assert.equal(s.coins,0);
 assert.equal(eggUpgrade(s,'bad'),false);assert.deepEqual(eggReadSave('bad'),eggNewSave());
});
