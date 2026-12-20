import test from 'node:test';
import assert from 'node:assert/strict';
import {characterArt} from './character-art.js';
test('illustrated companions contain embedded WebP artwork',()=>{
 for(const id of ['bibi','bobi']){
  assert.ok(characterArt[id].startsWith('data:image/webp;base64,'));
  const bytes=Buffer.from(characterArt[id].split(',')[1],'base64');
  assert.equal(bytes.toString('ascii',0,4),'RIFF');
  assert.equal(bytes.toString('ascii',8,12),'WEBP');
  assert.ok(bytes.length>1000);
 }
});
