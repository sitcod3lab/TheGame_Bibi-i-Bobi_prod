import test from 'node:test';
import assert from 'node:assert/strict';
import {WORLD,heroes,maps,canStand,move,direction,nearbyStars,parseSave} from './core.js';
test('all worlds and heroes have unique IDs',()=>{
 for(const list of [maps,heroes])assert.equal(new Set(list.map(x=>x.id)).size,list.length);
});
test('movement rejects boundaries and obstacles',()=>{
 const m=maps[0];assert.equal(canStand(m,-1,50),false);assert.equal(canStand(m,110,170),false);
 assert.deepEqual(move(m,{x:17,y:400},-5,0),{x:17,y:400});
});
test('diagonal input is normalized',()=>assert.ok(Math.abs(Math.hypot(...direction(1,1))-1)<1e-9));
test('lake prevents walking into water',()=>assert.equal(canStand(maps[1],630,100),false));
test('collectibles only trigger once',()=>{
 const m=maps[0],p={x:m.stars[0][0],y:m.stars[0][1]};
 assert.deepEqual(nearbyStars(m,p,[]),[0]);assert.deepEqual(nearbyStars(m,p,[0]),[]);
});
test('save validation removes invalid IDs and duplicate stars',()=>{
 const s=parseSave(JSON.stringify({hero:'unknown',map:'lake',collected:{lake:[0,0,-1,99,'2',2]}}));
 assert.equal(s.hero,'bibi');assert.equal(s.map,'lake');assert.deepEqual(s.collected.lake,[0,2]);
 assert.equal(parseSave('broken').map,'meadow');assert.equal(parseSave(null).hero,'bibi');
});
for(const m of maps)test(m.name+' spawn and every star are reachable',()=>{
 assert.ok(canStand(m,...m.spawn),'spawn blocked');
 for(const p of m.stars)assert.ok(canStand(m,...p),'star blocked '+p);
 const step=10,seen=new Set(),q=[[Math.round(m.spawn[0]/step)*step,Math.round(m.spawn[1]/step)*step]];
 for(let i=0;i<q.length;i++){const [x,y]=q[i],k=x+','+y;if(seen.has(k)||!canStand(m,x,y))continue;seen.add(k);
 for(const [dx,dy] of [[step,0],[-step,0],[0,step],[0,-step]])q.push([x+dx,y+dy]);}
 for(const [x,y] of m.stars)assert.ok([...seen].some(k=>{const [a,b]=k.split(',').map(Number);return Math.hypot(a-x,b-y)<38;}),'unreachable '+x+','+y);
 assert.ok(seen.size>100);
});
