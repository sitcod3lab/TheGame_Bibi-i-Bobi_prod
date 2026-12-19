import test from 'node:test';
import assert from 'node:assert/strict';
import {fpWorlds,storyClues,fpBearing,fpTarget,fpStamina} from './fp-world.js';

test('each world has a clue for every collectible',()=>{
 for(const [id,w] of Object.entries(fpWorlds)){
  assert.equal(storyClues[id].length,w.stars.length);
  assert.equal(new Set(storyClues[id]).size,w.stars.length);
 }
});
test('bearing follows camera rotation and wraps at the back',()=>{
 assert.equal(fpBearing([0,0],[0,-2],0).angle,0);
 assert.ok(Math.abs(fpBearing([0,0],[2,0],0).angle-Math.PI/2)<1e-8);
 assert.ok(Math.abs(fpBearing([0,0],[2,0],Math.PI/2).angle)<1e-8);
 assert.equal(fpBearing([0,0],[0,2],0).distance,2);
 assert.ok(Math.abs(fpBearing([0,0],[0,2],0).angle)<=Math.PI);
});
test('guide respects selection and skips collected landmarks',()=>{
 const w={stars:[[0,0],[5,0],[10,0]]};
 assert.equal(fpTarget(w,[4,0],[]),1);
 assert.equal(fpTarget(w,[4,0],[],2),2);
 assert.equal(fpTarget(w,[4,0],[1],1),0);
 assert.equal(fpTarget(w,[4,0],[0,1,2]),null);
});
test('sprint drains, recovers and waits for energy after exhaustion',()=>{
 const run=fpStamina(.5,.1,true,true);
 assert.equal(run.running,true);assert.ok(run.value<.5);
 const empty=fpStamina(.01,.1,true,true);
 assert.equal(empty.exhausted,true);assert.equal(empty.value,0);
 const recovery=fpStamina(empty.value,.1,true,true,empty.exhausted);
 assert.equal(recovery.running,false);assert.ok(recovery.value>0);
 assert.equal(fpStamina(.25,.1,true,true,true).running,true);
 assert.equal(fpStamina(1,100,false,false).value,1);
 assert.equal(fpStamina(0,-10,false,false).value,0);
});
