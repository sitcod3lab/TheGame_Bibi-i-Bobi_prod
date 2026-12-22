import test from 'node:test';
import assert from 'node:assert/strict';
import {allHeroes,zones,zoneIds,npcRoster,zoneWords,freshSave,readSave,collect,questComplete,finishSticker,stepDelta,blocked} from '../src/rules.ts';

test('all seven worlds have valid characters and three picture words',()=>{
 assert.equal(zones.length,7);assert.equal(allHeroes.length,22);
 for(const z of zones){assert.ok(npcRoster[z.id].length);assert.ok(npcRoster[z.id].every(id=>allHeroes.includes(id)));assert.equal(zoneWords[z.id].length,3);}
});
test('missing and corrupt saves start safely',()=>{
 for(const input of [null,'','{','null','{"version":2}'])assert.deepEqual(readSave(input),freshSave());
});
test('save validation removes invalid values and duplicates',()=>{
 const s=readSave(JSON.stringify({version:1,hero:'bad',zone:'bad',sound:false,progress:{forest:[0,0,1,8,-1,2.5,'3']},stickers:['forest','bad','forest'],quests:['bad']}));
 assert.equal(s.hero,'bibi');assert.equal(s.zone,'forest');assert.equal(s.sound,false);
 assert.deepEqual(s.progress.forest,[0,1]);assert.deepEqual(s.stickers,['forest']);assert.deepEqual(s.quests,[]);
});
test('collection rejects invalid or repeated pickups',()=>{
 const s=freshSave();for(const n of [-1,8,2.5,NaN])assert.equal(collect(s,n),false);
 assert.equal(collect(s,0),true);assert.equal(collect(s,0),false);
});
test('sticker requires all eight pickups and a quiz, and unlocks once',()=>{
 const s=freshSave();for(let i=0;i<8;i++)collect(s,i);
 assert.equal(finishSticker(s),false);questComplete(s);questComplete(s);
 assert.equal(finishSticker(s),true);assert.equal(finishSticker(s),false);
 assert.deepEqual(s.stickers,['forest']);assert.deepEqual(s.quests,['forest']);
 assert.deepEqual(readSave(JSON.stringify(s)),s);
});
test('world progress is independent',()=>{
 const s=freshSave();collect(s,2);s.zone='mine';collect(s,5);questComplete(s);
 assert.deepEqual(s.progress,{forest:[2],mine:[5]});assert.deepEqual(s.quests,['mine']);
});
test('frame steps are finite and capped',()=>{
 assert.equal(stepDelta(-1),0);assert.equal(stepDelta(NaN),0);assert.equal(stepDelta(Infinity),0);
 assert.equal(stepDelta(1),.05);assert.equal(stepDelta(.02),.02);
});
test('collision checks boundaries and obstacle radii',()=>{
 const obstacles=[{x:2,z:3,r:1}];
 assert.equal(blocked(0,0,obstacles),false);assert.equal(blocked(2,3,obstacles),true);
 assert.equal(blocked(2.9,3,obstacles),true);assert.equal(blocked(22,0,obstacles),true);
 assert.equal(blocked(NaN,0,obstacles),true);
});
for(const id of zoneIds)test('quest and collection in '+id,()=>{
 const s=freshSave();s.zone=id;for(let i=0;i<8;i++)assert.equal(collect(s,i),true);
 questComplete(s);assert.equal(finishSticker(s),true);assert.deepEqual(s.stickers,[id]);
});
