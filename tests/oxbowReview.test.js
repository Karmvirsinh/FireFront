import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { Raycaster, Vector3 } from 'three';
import { makeOxbowFloodplain } from './fixtures/oxbowFloodplain.js';
import { loadV46GaeaTerrain } from '../src/world/generation/createTreadReview.js';
import { findOxbowBends } from '../src/world/generation/addOxbow.js';
import { createFireSimulation } from '../src/simulation/createFireSimulation.js';
import { createWaterView } from '../src/rendering/createWaterView.js';
import { createFlexibleGraph } from '../src/agents/createFlexibleGraph.js';
import { findPath } from '../src/agents/findPath.js';
import { getSafeCells } from '../src/world/mapContract.js';

test('a flat straight reach cannot qualify for a cutoff',()=>{
  const points=Array.from({length:50},(_,x)=>({x,z:10,level:3-x*.005,radius:1}));
  assert.equal(findOxbowBends({axis:'x',direction:1,points}).length,0);
});

test('a low floodplain cutoff retains a separate nonfuel loop and every starting route',async()=>{
  const load=async path=>Uint8Array.from(await readFile(new URL('../public/'+path,import.meta.url))).buffer;
  const {before,after,events}=makeOxbowFloodplain(await loadV46GaeaTerrain(10,load));
  assert.ok(after.water.oxbow,JSON.stringify(events));
  const {river,oxbow,oxbowWetCells}=after.water;
  assert.ok(after.generation.oxbow.length>after.generation.oxbow.chord*1.25);
  assert.ok(river.points.every((p,i)=>!i||p.level<=river.points[i-1].level));
  assert.deepEqual(before.water.bridges,after.water.bridges);
  const fire=createFireSimulation(after);
  const wet=new Set(after.water.wetCells);
  const loop=new Set(oxbowWetCells);
  for(const i of loop) {
    assert.ok(wet.has(i) && !fire.eligible(i) && !after.cells[i].walkable);
    for(const dx of [-1,0,1])for(const dz of [-1,0,1]){
      const j=i+dx+dz*after.width;
      assert.ok(loop.has(j)||!wet.has(j));
    }
  }
  const view=createWaterView(after);
  try {
    const hits=(x,z,level)=>new Raycaster(
      new Vector3((x-after.width/2)*after.cellSize,level+2,(z-after.height/2)*after.cellSize),
      new Vector3(0,-1,0)).intersectObjects(view.picking);
    for(const {x,z,level} of oxbow.points)assert.ok(hits(x,z,level).length);
    const middle=oxbow.points[Math.floor(oxbow.points.length/2)];
    const crossing=river.points.find(p=>p.x===middle.x);
    const dryZ=(middle.z+crossing.z)/2;
    assert.ok(!wet.has(Math.floor(dryZ)*after.width+Math.floor(middle.x)));
    assert.equal(hits(middle.x,dryZ,middle.level).length,0);
  }finally{view.dispose();}
  const hazards=new Uint8Array(after.cells.length);
  for(const graph of [undefined,createFlexibleGraph(after).withBrush(hazards)])
    for(const planner of ['astar','dijkstra'])
      for(const start of after.spawnCells)assert.ok(findPath(after,start,getSafeCells(after),hazards,planner,graph));
});
