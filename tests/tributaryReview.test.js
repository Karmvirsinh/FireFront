import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { Raycaster, Vector3 } from 'three';
import { createV50Review, createV51Review, loadV46GaeaTerrain } from '../src/world/generation/createTreadReview.js';
import { createWaterView } from '../src/rendering/createWaterView.js';
import { createFireSimulation } from '../src/simulation/createFireSimulation.js';
import { createFlexibleGraph } from '../src/agents/createFlexibleGraph.js';
import { riverSample } from '../src/world/riverSurface.js';
import { validateTrailTerrain } from '../src/world/generation/trailTerrain.js';

const read = async path => Uint8Array.from(await readFile(new URL('../public/'+path,import.meta.url))).buffer;

test('V51 seed 10 joins at the main level and remains nonfuel and impassable', async () => {
  const data=await loadV46GaeaTerrain(10,read);
  const map=createV51Review(10,data), baseline=createV50Review(10,data);
  const {river,tributary,tributaryWetCells}=map.water;
  assert.deepEqual(river,baseline.water.river);
  assert.deepEqual(map.water.bridges,baseline.water.bridges);
  const {points}=tributary;
  assert.ok(points[0].level>points.at(-1).level);
  assert.ok(points.every((p,i)=>i===0||p.level<=points[i-1].level));
  const join=points.at(-1);
  assert.ok(Math.abs(riverSample(river,join.x,join.z).level-join.level)<1e-8);
  const mainPoint=river.points.find(p=>p.x===join.x&&p.z===join.z);
  assert.ok(mainPoint&&points.every(p=>p.radius<mainPoint.radius));

  const view=createWaterView(map);
  try {
    for(const p of points){
      const origin=new Vector3((p.x-map.width/2)*map.cellSize,p.level+2,(p.z-map.height/2)*map.cellSize);
      assert.ok(new Raycaster(origin,new Vector3(0,-1,0)).intersectObjects(view.picking).length);
    }
  } finally {view.dispose();}

  const fire=createFireSimulation(map);
  const graph=createFlexibleGraph(map).withBrush([]);
  const n=map.width;
  const ignition=tributaryWetCells.flatMap(i=>[i-n,i+n,i-1,i+1]).find(i=>fire.eligible(i));
  assert.ok(fire.select(ignition)&&fire.start());
  for(let step=0;step<200;step++)fire.advance(.05);
  for(const i of tributaryWetCells){
    assert.equal(map.cells[i].terrain,'water');
    assert.equal(map.navigation.allowedCells[i],false);
    assert.equal(graph.allowsCell(i),false);
    assert.equal(fire.eligible(i),false);
    assert.equal(fire.cells[i].state,'unburned');
  }
  validateTrailTerrain(map);
});

test('historical V50 seed 12 still has a river and an isolated pond',async()=>{
  const input=await loadV46GaeaTerrain(12,read);
  const map=createV50Review(12,input);
  assert.ok(map.water.river&&map.water.secondaryBasin);
  assert.equal(map.water.secondaryWetCells.length,76);
  const next=createV51Review(12,input);
  assert.deepEqual(next.water.secondaryBasin,map.water.secondaryBasin);
  assert.deepEqual(next.water.secondaryWetCells,map.water.secondaryWetCells);
});
