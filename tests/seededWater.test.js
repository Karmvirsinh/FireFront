import assert from 'node:assert/strict';
import test from 'node:test';
import { Matrix4, PerspectiveCamera, Raycaster, Vector3 } from 'three';
import { createGeneratedMapV16 as createGeneratedMap, createGeneratedMapV15 } from '../src/world/generation/createGeneratedMap.js';
import { validateGeneratedMap } from '../src/world/generation/validateGeneratedMap.js';
import { getSafeCells } from '../src/world/mapContract.js';
import { sampleTerrainHeight, sampleTraversalHeight } from '../src/world/terrain.js';
import { findPath } from '../src/agents/findPath.js';
import { createEvacuationSimulation } from '../src/simulation/createEvacuationSimulation.js';
import { createFireSimulation } from '../src/simulation/createFireSimulation.js';
import { createAgentView } from '../src/rendering/createAgentView.js';
import { createWaterView } from '../src/rendering/createWaterView.js';
import { createTerrainTiles } from '../src/rendering/terrainGeometry.js';
import { createGroundPicker } from '../src/rendering/createGroundPicker.js';

const seed = 2, ignition = 49 * 104 + 76;
const map = createGeneratedMap(seed);
const { bridges:[bridge], basin, wetCells } = map.water;
const open = wetCells.filter(i => map.cells[i].terrain === 'water');

test('seeded basin retains camp protection and all 20 paths on the shared slope-checked graph', () => {
  const beta = createGeneratedMapV15(seed);
  assert.deepEqual(createGeneratedMap(seed), map);
  assert.equal(validateGeneratedMap(map), map);
  assert.deepEqual(map.spawnCells, beta.spawnCells);
  assert.deepEqual(map.pathNetwork, beta.pathNetwork);
  for (const camp of map.camps) for (const i of [...camp.clearingCells, ...camp.setbackCells]) {
    assert.deepEqual(map.cells[i], beta.cells[i]);
    assert.equal(sampleTerrainHeight(map, i%104+.5, Math.floor(i/104)+.5),
      sampleTerrainHeight(beta, i%104+.5, Math.floor(i/104)+.5));
  }
  assert.ok(open.length > 10);
  const blocked = new Uint8Array(map.cells.length), goals = getSafeCells(map);
  for (const i of [...open, ...bridge.cells]) assert.equal(map.cells[i].fuelType, 'none');
  for (const i of open) {
    assert.equal(map.cells[i].walkable, false);
    assert.equal(findPath(map, i, goals, blocked), null);
  }
  for (const spawn of map.spawnCells) {
    const a = findPath(map, spawn, goals, blocked, 'astar');
    const d = findPath(map, spawn, goals, blocked, 'dijkstra');
    assert.ok(a && d);
    assert.equal(a.length, d.length);
    for (const route of [a,d]) assert.ok(route.every(i => map.cells[i].terrain !== 'water'));
  }
});

test('open water and nonfuel decks reject ignition and do not transfer surface fire', () => {
  const sim = createFireSimulation(map);
  for (const i of [...open, ...bridge.cells]) {
    assert.equal(sim.eligible(i), false);
    assert.equal(sim.select(i), false);
  }
  // Isolate a land-to-water-to-land cross section from paths around the bank.
  const fuel = {terrain:'vegetation', walkable:true, fuelType:'grass'};
  for (const middle of [open[0],bridge.cells[0]]) {
    const line = createFireSimulation({width:3,height:1,cells:[fuel,map.cells[middle],fuel]});
    assert.ok(line.select(0) && line.start());
    for (let n=0;n<1200;n++) line.advance(.05);
    assert.equal(line.cells[2].state,'unburned');
  }
});

test('both planners take agents across the entire deck, then reset to the preserved origins', () => {
  for (const planner of ['astar', 'dijkstra']) {
    const sim = createEvacuationSimulation(map);
    sim.setPlanner(planner);
    sim.setAwareness('local');
    assert.ok(sim.select(ignition) && sim.start());
    const histories = sim.agents.agents.map(() => []);
    const view = createAgentView(map,sim.agents);
    let verifiedHeight = false;
    try {
      for (let n=0;n<1600&&!sim.outcome;n++) {
        sim.advance(.05);
        for (const agent of sim.agents.agents) {
          const cells = histories[agent.id];
          if (cells.at(-1) !== agent.cell) cells.push(agent.cell);
          if (verifiedHeight || !wetCells.includes(agent.cell) || map.cells[agent.cell].terrain !== 'bridge') continue;
          view.sync();
          const transform = new Matrix4();
          view.mesh.getMatrixAt(agent.id,transform);
          assert.ok(Math.abs(transform.elements[13]-.21-sampleTraversalHeight(map,agent.x,agent.z))<1e-6);
          assert.ok(sampleTraversalHeight(map,agent.x,agent.z)>basin.level);
          verifiedHeight = true;
        }
      }
      const run = [bridge.banks[0], ...bridge.cells, bridge.banks[1]];
      assert.ok(histories.some(path => path.some((_,i) => run.every((v,j)=>path[i+j]===v)
        || run.every((v,j)=>path[i+run.length-1-j]===v))));
      assert.ok(verifiedHeight);
      assert.equal(sim.agents.counts().evacuated,20);
      sim.reset();
      assert.deepEqual(sim.agents.agents.map(a=>a.cell),map.spawnCells);
      assert.equal(sim.agents.counts().waiting,20);
      assert.equal(sim.eligible(open[0]),false);
    } finally { view.dispose(); }
  }
});

test('picking hits the visible bridge deck or water plane and render resources are owned', () => {
  const view = createWaterView(map), ground = createTerrainTiles(map);
  view.group.updateMatrixWorld(true);
  const camera = new PerspectiveCamera(35,1,.1,100);
  const canvas = {getBoundingClientRect:()=>({left:0,top:0,width:800,height:800})};
  const pick = createGroundPicker(camera,canvas,map,ground,view.picking);
  const deckCell = bridge.cells.find(i => wetCells.includes(i)
    && sampleTerrainHeight(map,i%104+.5,Math.floor(i/104)+.5)<basin.level);
  const waterCell = open.find(i => sampleTerrainHeight(map,i%104+.5,Math.floor(i/104)+.5)<basin.level);
  try {
    for (const [index,y] of [[deckCell, null],[waterCell,basin.level]]) {
      assert.ok(Number.isInteger(index));
      const x=index%104+.5,z=Math.floor(index/104)+.5;
      const point=new Vector3((x-52)*.5,y??sampleTraversalHeight(map,x,z),(z-52)*.5);
      camera.position.copy(point).add(new Vector3(2,8,4));
      camera.lookAt(point);
      assert.equal(pick(400,400), index);
      const ray = new Raycaster(point.clone().add(new Vector3(0,5,0)),new Vector3(0,-1,0));
      const object = view.picking.find(m => y === null ? m.userData.bridgeCell === index : m.name === 'open-water');
      assert.ok(Math.abs(ray.intersectObject(object,false)[0].point.y-point.y)<1e-6);
    }
    const resources = new Set();
    let disposed = 0;
    view.group.traverse(node => {
      for (const r of [node.geometry,node.material]) if (r && !resources.has(r)) {
        resources.add(r); r.addEventListener('dispose',()=>disposed++);
      }
    });
    view.dispose();
    assert.equal(disposed,resources.size);
  } finally { pick.dispose(); ground.geometry.dispose(); ground.material.dispose(); }
});
