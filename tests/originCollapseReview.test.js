import assert from 'node:assert/strict';
import test from 'node:test';
import { AGENT_CONFIG } from '../src/agents/agentConfig.js';
import { createBuildingView } from '../src/rendering/createBuildingView.js';
import { createEvacuationSimulation } from '../src/simulation/createEvacuationSimulation.js';
import { isTransientFire } from '../src/simulation/createFireSimulation.js';
import { createOriginCollapseReview, createVegetationBurnReview } from '../src/world/generation/createTreadReview.js';
import { validateGeneratedMap } from '../src/world/generation/validateGeneratedMap.js';

const map = createOriginCollapseReview(2);
const settings = { ...AGENT_CONFIG, awareness: 'local', embodiedAgents: true };
const building = map.buildings.find(b => b.id === 'origin-1');
const ignition = 64 * map.width + 91;
const boundaryDepth = agent => {
  const { x, z } = building.modular.threshold;
  return (agent.x - x) * building.dx + (agent.z - z) * building.dz;
};
const fixedTime = seconds => Math.round(seconds * 20) / 20;
function replay(layout = map) {
  const sim = createEvacuationSimulation(layout, settings);
  assert.ok(sim.select(ignition) && sim.start());
  return sim;
}

test('v29 keeps v28 layout and artwork settings while picking stable contrasting origin finishes', () => {
  const old = createVegetationBurnReview(2);
  assert.deepEqual(map, createOriginCollapseReview(2));
  assert.equal(validateGeneratedMap(map).generation.version, 'waterways-origin-collapse-v29');
  assert.deepEqual(map.origins, old.origins);
  assert.deepEqual(map.camps, old.camps);
  assert.deepEqual(map.pathNetwork, old.pathNetwork);
  assert.deepEqual(map.cells, old.cells);
  assert.deepEqual(map.rendering, old.rendering);
  const expected = map.buildings.map(b => {
    if (!b.burnableOrigin) return b;
    assert.ok(b.fireTiming.collapse >= 18 && b.fireTiming.collapse <= 30);
    assert.equal(b.modular.finish.length, 3);
    const { fireTiming, modular: { finish, ...modular }, ...base } = b;
    return { ...base, modular };
  });
  assert.deepEqual(expected, old.buildings);
  assert.equal(new Set(map.buildings.filter(b => b.burnableOrigin).map(b => b.modular.finish.join())).size, 2);
});

test('the baseline lodge still collapses at 8 s; v29 holds the sill window until 9.5 s and collapses at 24 s', () => {
  const before = replay(createVegetationBurnReview(2)), after = replay();
  const batched = replay();
  const inside = () => after.agents.agents.filter(a => a.originId === building.id && boundaryDepth(a) > 1e-8);
  const start = after.agents.agents.map(a => [a.id, a.originId, a.x, a.z]);
  const site = building.cells[0];
  let lateId, lostAtCutoff;
  for (let tick = 1; tick <= 480; tick++) {
    before.advance(.05); after.advance(.05);
    if (tick % 4 === 0) batched.advance(.20);
    const cell = after.cells[site];
    if (tick === 40) assert.equal(cell.state, 'burning');
    if (tick === 160) {
      assert.ok(before.cells[site].persistentHeat);
      assert.ok(inside().length > 0 && inside().every(a => a.state !== 'lost'));
      lateId = inside()[0].id;
    }
    if (tick === 189) assert.equal(after.agents.counts().lost, 0);
    if (tick === 190) {
      assert.ok(cell.originInteriorLethal);
      assert.equal(cell.state, 'burning');
      assert.ok(boundaryDepth(after.agents.agents[lateId]) <= 1e-8);
      assert.notEqual(after.agents.agents[lateId].state, 'lost');
      assert.ok(inside().length > 0 && inside().every(a => a.state === 'lost' && !a.originExit));
      lostAtCutoff = after.agents.counts().lost;
    }
    if (tick === 479) assert.equal(cell.state, 'burning');
  }
  assert.equal(after.agents.counts().lost, lostAtCutoff);
  assert.deepEqual(after.agents.counts(), batched.agents.counts());
  assert.deepEqual(after.agents.agents.map(a => [a.x, a.z, a.state]), batched.agents.agents.map(a => [a.x, a.z, a.state]));
  assert.ok(building.cells.every(i => after.hazards[i] && after.cells[i].persistentHeat));
  after.reset();
  assert.equal(after.agents.counts().waiting, 20);
  assert.deepEqual(after.agents.agents.map(a => [a.id, a.originId, a.x, a.z]), start);
  assert.equal(after.cells[site].state, 'unburned');
  assert.equal(after.hazards[site], 0);
});

test('results finish and evacuation stops once temporary fire settles', () => {
  const sim = replay();
  for (let i = 0; i < 3000 && (!sim.outcome || sim.cells.some(isTransientFire)); i++) sim.advance(.2);
  assert.equal(fixedTime(sim.outcome.time), 78.95);
  assert.equal(sim.outcome.counts.evacuated, 19);
  assert.equal(sim.outcome.counts.lost, 1);
  assert.ok(sim.cells[building.cells[0]].persistentHeat);
  assert.equal(sim.cells.some(isTransientFire), false);
  const time = sim.time;
  sim.advance(.2);
  assert.equal(sim.time, time);
});

test('ruins use the actual porch and upper-wall architecture and reset restores the original materials', () => {
  const first = createBuildingView(map), second = createBuildingView(createOriginCollapseReview(0));
  try {
    const target = first.group.getObjectByName('origin-1');
    const intact = target.getObjectByName('origin-intact');
    const ruin = target.getObjectByName('origin-ruins');
    const materials = intact.children.map(mesh => mesh.material);
    assert.ok(ruin.getObjectByName('surviving-porch-post'));
    assert.ok(!ruin.getObjectByName('broken-upper-wall'));
    const loft = second.group.getObjectByName('origin-3').getObjectByName('origin-ruins');
    assert.ok(loft.getObjectByName('broken-upper-wall'));
    assert.ok(loft.getObjectByName('broken-upper-beam'));
    for (const piece of [ruin, loft]) {
      const patches = piece.children.filter(m => m.name === 'origin-ember-pocket');
      assert.ok(patches.length > 2);
      assert.ok(new Set(patches.map(m => m.position.toArray().join())).size === patches.length);
    }
    first.sync(building.cells[0], { state: 'burned-hot', persistentHeat: true });
    assert.ok(!intact.visible && ruin.visible);
    first.sync(building.cells[0], { state: 'unburned', persistentHeat: false });
    assert.ok(intact.visible && !ruin.visible);
    assert.deepEqual(intact.children.map(mesh => mesh.material), materials);
  } finally { first.dispose(); second.dispose(); }
});
