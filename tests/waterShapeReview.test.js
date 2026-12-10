import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { createV54Review, createV55Review } from '../src/world/generation/createCascadeReview.js';
import { loadV46GaeaTerrain } from '../src/world/generation/createTreadReview.js';
import { basinSample, rasterWaterFootprint, sampleWaterSurface } from '../src/world/waterSurface.js';
import { sampleTerrainHeight } from '../src/world/terrain.js';

test('seed 1 banks follow independent sections and the abandoned bed tapers into plugs',async()=>{
  const load=async path=>Uint8Array.from(await readFile(new URL('../public/'+path,import.meta.url))).buffer;
  const map=createV55Review(1,await loadV46GaeaTerrain(1,load));
  assert.ok(map.generation.oxbow.formerReach.length>map.water.oxbow.points.length);
  assert.equal(map.water.secondaryBasin,undefined);
  assert.equal(map.water.bridges.length,2);
  const sections=map.water.river.points.flatMap(p=>p.section?[p.section]:[]);
  assert.ok(sections.some(s=>Math.abs(s[0]-s[1])>.35&&Math.abs(s[3]-s[4])>.25));
  const loop=map.water.oxbow.points, mid=loop[Math.floor(loop.length/2)];
  const depth=p=>p.level-sampleTerrainHeight(map,p.x,p.z);
  assert.ok(depth(loop[0])<depth(mid)*.6&&depth(loop.at(-1))<depth(mid)*.6);
  const {width,height,cornerHeights}=map.elevation.surface;
  const samples=cornerHeights.map((_,i)=>sampleWaterSurface(map.water,
    i%(width+1)*map.width/width,Math.floor(i/(width+1))*map.height/height));
  assert.deepEqual(rasterWaterFootprint(map,samples,cornerHeights),new Set(map.water.wetCells));
  for(const b of map.water.bridges)assert.ok(b.banks.every(i=>!map.water.wetCells.includes(i)));
});

test('seed 29 preserves its receiving lake rim while grading the river',async()=>{
  const load=async path=>Uint8Array.from(await readFile(new URL('../public/'+path,import.meta.url))).buffer;
  const terrain=await loadV46GaeaTerrain(29,load);
  const before=createV54Review(29,terrain);
  const after=createV55Review(29,terrain);
  const basin=before.water.basin;
  assert.deepEqual(after.water.basin,basin);
  assert.ok(after.water.river.points.some(p=>p.section));
  const {width,height,cornerHeights}=after.elevation.surface;
  const reference=before.elevation.surface.cornerHeights;
  for(let i=0;i<cornerHeights.length;i++){
    const x=i%(width+1)*after.width/width,z=Math.floor(i/(width+1))*after.height/height;
    if(Math.abs(basinSample(basin,x,z).edge)<1)assert.equal(cornerHeights[i],reference[i]);
  }
});
