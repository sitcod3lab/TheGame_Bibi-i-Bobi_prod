import test from 'node:test';
import assert from 'node:assert/strict';
import {heroes,maps,parseSave} from './core.js';
import {appendCharacter} from './character-mesh.js';
import {fpWorlds} from './fp-world.js';
import {eggCourses} from './egg-core.js';
for(const hero of heroes)test(hero.name+' has finite spatial geometry',()=>{
 const data=[];appendCharacter(data,hero.id);
 assert.ok(data.length>1800&&data.length%18===0);
 for(const n of data)assert.ok(Number.isFinite(n));
 const xs=[],ys=[],zs=[];
 for(let i=0;i<data.length;i+=6){xs.push(data[i]);ys.push(data[i+1]);zs.push(data[i+2]);}
 assert.ok(Math.max(...ys)>1.5&&Math.min(...ys)>=0);
 assert.ok(Math.max(...xs)-Math.min(...xs)>.4);
 assert.ok(Math.max(...zs)-Math.min(...zs)>.35);
 const shifted=[];appendCharacter(shifted,hero.id,2,3,4);
 assert.ok(Math.abs(shifted[0]-data[0]-2)<1e-6);
});
test('every destination has all three playable modes',()=>{
 for(const m of maps){assert.ok(fpWorlds[m.id]);assert.ok(eggCourses[m.id]);}
 assert.equal(parseSave('{"hero":"zazi","map":"alphabet"}').hero,'zazi');
});
