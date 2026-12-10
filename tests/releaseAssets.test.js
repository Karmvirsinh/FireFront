import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile, readdir } from 'node:fs/promises';
import { loadV61Terrain } from '../src/world/generation/createUplandReview.js';
import { createV65Review } from '../src/world/generation/createFireSurvivalReview.js';

test('submission reads only the ten cleared terrain exports',async()=>{
  const root=new URL('../public/',import.meta.url);
  const files=(await readdir(root,{recursive:true})).map(p=>p.replaceAll('\\','/'));
  const heights=files.filter(p=>p.endsWith('.u16'));
  assert.equal(heights.length,10);
  assert.ok(heights.every(p=>/^gaea-v(40|42)\//.test(p)));
  let reads=0;
  for(const seed of [4,6,8,11,119,488,2048,2851,7666]){
    const prepared=await loadV61Terrain(seed,async asset=>{
      assert.ok(heights.includes(asset),asset);
      reads++;
      return Uint8Array.from(await readFile(new URL(asset,root))).buffer;
    });
    if(seed===4||seed===119)assert.equal(createV65Review(seed,prepared).spawnCells.length,20);
  }
  assert.ok(reads>0);
});
