import assert from 'node:assert/strict';
import test from 'node:test';
import { relocateRiverCrossing } from '../src/world/generation/relocateRiverCrossing.js';
import { createFlexibleGraph } from '../src/agents/createFlexibleGraph.js';
import { findPath } from '../src/agents/findPath.js';
import { getNavigationHazards } from '../src/simulation/getNavigationHazards.js';

test('controlled crossing repair moves a wet bend onto one straight deck', () => {
  const width=18, height=18;
  const cell=(x,z)=>z*width+x;
  const trail=[[1,8],[2,8],[3,8],[4,8],[5,8],[6,8],[7,8],[7,9],
    [8,9],[9,9],[10,9],[11,9],[12,9],[13,9],[14,9],[15,9]];
  const indices=trail.map(([x,z])=>cell(x,z));
  const wet=new Set(Array.from({length:height},(_,z)=>[cell(7,z),cell(8,z)]).flat());
  const cells=Array.from({length:width*height},(_,i)=>({
    terrain:indices.includes(i)?'route':'clearing', walkable:true, fuelType:'none',
  }));
  const map={width,height,cellSize:.5,cells,navigation:{allowedCells:cells.map(c=>c.terrain==='route')},
    pathNetwork:{trailCells:indices,centerlines:[trail.map(([x,z])=>({x,z}))]}};
  const oldDeck=indices.filter(i=>wet.has(i));
  const moved=relocateRiverCrossing(map,oldDeck,wet,new Set());
  assert.ok(moved);
  assert.equal(moved.repair.deck.length,2);
  assert.equal(moved.repair.deck[1]-moved.repair.deck[0],1);
  assert.ok(moved.repair.deck.every(i=>wet.has(i)));
  assert.equal(moved.repair.next.filter(i=>wet.has(i)).length,2);
  assert.equal(map.cells[oldDeck[0]].terrain,'route');
  assert.ok(findPath(moved.base,indices[0],indices.at(-1),new Uint8Array(cells.length),'astar'));
  assert.equal(relocateRiverCrossing(map,oldDeck,wet,new Set([oldDeck[0]])),null);
});

test('controlled bridge gap permits a dry Flexible detour and blocks both planners without one', () => {
  const width=5,height=3;
  const layout=['ccccc','rrbrr','ccwcc'].join('');
  const map={width,height,cellSize:.5,
    cells:[...layout].map(k=>({terrain:{c:'clearing',r:'route',b:'bridge',w:'water'}[k],walkable:k!=='w',fuelType:k==='b'?'wood':'none'})),
    navigation:{mode:'path-first',allowedCells:[...layout].map(k=>k==='r'||k==='b')}};
  const fire=map.cells.map(c=>({state:'unburned',fuel:c.fuelType==='wood'?1:0}));
  fire[7]={state:'burned-cool',fuel:0,collapsed:true};
  const hazards=getNavigationHazards({width,cells:fire});
  for(const planner of ['astar','dijkstra']){
    assert.equal(findPath(map,5,9,hazards,planner),null);
    const detour=findPath(map,5,9,hazards,planner,createFlexibleGraph(map).withBrush(hazards));
    assert.ok(detour.includes(2));
    assert.ok(!detour.includes(7)&&!detour.includes(12));
    const burning=getNavigationHazards({width,cells:fire.map((cell,i)=>i===2?{state:'burning',fuel:1}:cell)});
    assert.equal(findPath(map,5,9,burning,planner,createFlexibleGraph(map).withBrush(burning)),null);
    const isolated={...map,cells:map.cells.map((cell,i)=>i===2?{terrain:'water',fuelType:'none',walkable:false}:cell)};
    assert.equal(findPath(isolated,5,9,hazards,planner),null);
    assert.equal(findPath(isolated,5,9,hazards,planner,createFlexibleGraph(isolated).withBrush(hazards)),null);
  }
});


test('V48 seed 11 uses adjacent boundaries, flows downhill, and keeps a legal wooden crossing', async () => {
  const {readFile}=await import('node:fs/promises');
  const {createV48Review,loadV46GaeaTerrain}=await import('../src/world/generation/createTreadReview.js');
  const {validateTrailTerrain}=await import('../src/world/generation/trailTerrain.js');
  const asset=await loadV46GaeaTerrain(11,async path=>
    Uint8Array.from(await readFile(new URL('../public/'+path,import.meta.url))).buffer);
  const first=createV48Review(11,asset), replay=createV48Review(11,asset);
  assert.equal(first.water.river.kind,'adjacent-reach');
  const {axis,points}=first.water.river;
  const side=axis==='x'?'z':'x';
  assert.ok([0,144].includes(points[0][axis]));
  assert.ok([0,144].includes(points.at(-1)[side]));
  assert.ok(points.at(-1)[axis]>0&&points.at(-1)[axis]<144);
  assert.ok(points.every((p,i)=>!i||p.level<=points[i-1].level+1e-8));
  assert.ok(first.water.bridges.some(b=>b.cells.some(i=>first.cells[i].fuelType==='wood')));
  assert.deepEqual(first.water.river,replay.water.river);
  assert.deepEqual(first.water.bridges,replay.water.bridges);
  assert.deepEqual(first.spawnCells,replay.spawnCells);
  validateTrailTerrain(first);
});
