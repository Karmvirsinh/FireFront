import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { Raycaster, Vector3 } from 'three';
import { createV51Review, createV52Review, loadV46GaeaTerrain } from '../src/world/generation/createTreadReview.js';
import { createWaterView } from '../src/rendering/createWaterView.js';
import { createFireSimulation } from '../src/simulation/createFireSimulation.js';
import { sampleTerrainHeight } from '../src/world/terrain.js';
import { riverSample } from '../src/world/riverSurface.js';
import { validateTrailTerrain } from '../src/world/generation/trailTerrain.js';

const read = async path => Uint8Array.from(await readFile(new URL('../public/'+path,import.meta.url))).buffer;

test('V52 seed 10 renders the downhill branch all the way into its main channel',async()=>{
  const map=createV52Review(10,await loadV46GaeaTerrain(10,read));
  const {river,tributary,tributaryWetCells}=map.water;
  const join=tributary.points.at(-1);
  const head=tributary.points[0], full=tributary.points[6];
  const depth=p=>p.level-sampleTerrainHeight(map,p.x,p.z);
  assert.ok(head.radius>0 && head.radius<full.radius*.7);
  assert.ok(depth(head)>.05 && depth(head)<depth(full)*.75);
  assert.ok(Math.abs(riverSample(river,join.x,join.z).level-join.level)<1e-8);
  for(const channel of [river,tributary]) {
    assert.ok(channel.points[0].level>channel.points.at(-1).level);
    assert.ok(channel.points.every((p,i)=>i===0||p.level<=channel.points[i-1].level));
  }
  const fire=createFireSimulation(map);
  assert.ok(tributaryWetCells.every(i=>map.cells[i].terrain==='water'
    && !map.navigation.allowedCells[i] && !fire.eligible(i)));
  const view=createWaterView(map);
  try {
    const wet=new Set(tributaryWetCells);
    for(let dz=-1.25;dz<=1.25;dz+=.125) for(let dx=-1.25;dx<=1.25;dx+=.125){
      const x=head.x+dx,z=head.z+dz;
      const origin=new Vector3((x-map.width/2)*map.cellSize,head.level+2,(z-map.height/2)*map.cellSize);
      const hits=new Raycaster(origin,new Vector3(0,-1,0)).intersectObjects(view.picking);
      if(hits.length)assert.ok(wet.has(Math.floor(z)*map.width+Math.floor(x)));
    }
    for(const p of tributary.points) {
      const origin=new Vector3((p.x-map.width/2)*map.cellSize,p.level+2,(p.z-map.height/2)*map.cellSize);
      assert.ok(new Raycaster(origin,new Vector3(0,-1,0)).intersectObjects(view.picking).length);
    }
  } finally {view.dispose();}
  validateTrailTerrain(map);
});

test('V52 seed 9 maintains two separate shorelines and the primary cove',async()=>{
  const data=await loadV46GaeaTerrain(9,read);
  const before=createV51Review(9,data), after=createV52Review(9,data);
  assert.deepEqual(after.water.basin,before.water.basin);
  assert.equal(after.water.secondaryBasin.kind,'contour-pond');
  const pond=new Set(after.water.secondaryWetCells);
  const primary=new Set(after.water.wetCells.filter(i=>!pond.has(i)));
  assert.ok(pond.size>0&&primary.size>0);
  for(const i of pond) {
    assert.ok([i-1,i+1,i-after.width,i+after.width].every(j=>!primary.has(j)));
    assert.equal(after.cells[i].terrain,'water');
  }
});
