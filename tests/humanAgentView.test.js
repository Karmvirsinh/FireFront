import assert from 'node:assert/strict';
import test from 'node:test';
import { Box3, Matrix4, Vector3 } from 'three';
import { createAgentView } from '../src/rendering/createAgentView.js';
import { createEvacuationSimulation } from '../src/simulation/createEvacuationSimulation.js';
import { createGeneratedMapV20 as createGeneratedMap } from '../src/world/generation/createGeneratedMap.js';
import { sampleTraversalHeight } from '../src/world/terrain.js';

const matrix = new Matrix4();
function position(mesh, slot) {
  mesh.getMatrixAt(slot, matrix);
  return new Vector3().setFromMatrixPosition(matrix);
}
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} ≈ ${expected}`);

function assertBootGrounding(map, mesh, id, moving) {
  const clearance = [0, 1].map(side => {
    const foot = position(mesh, id * 2 + side);
    const ground = sampleTraversalHeight(map, foot.x / map.cellSize + map.width / 2,
      foot.z / map.cellSize + map.height / 2);
    return foot.y - ground;
  });
  near(Math.min(...clearance), 0); // At least one foot planted throughout the cycle.
  assert.ok(Math.max(...clearance) <= (moving ? .020001 : .000001));
  return Math.max(...clearance);
}

test('people turn with displacement, stop their gait when stationary, and keep a scale below the cabin door', () => {
  const row = Array.from({ length: 5 }, (_, i) => i * .1);
  const map = { width: 4, height: 4, cellSize: .5,
    elevation: { cornerHeights: Array(5).fill(row).flat() }, cells: Array.from({ length: 16 }, () => ({})) };
  const sim = { time: 0, agents: [{ id: 0, state: 'waiting', x: 1.5, z: 1.5 }] };
  const view = createAgentView(map, sim);
  const boots = view.group.getObjectByName('agent-boots');
  const upper = view.group.getObjectByName('agent-heads-and-packs');
  try {
    near(new Box3().setFromBufferAttribute(upper.geometry.attributes.position).max.y, .494);
    assertBootGrounding(map, boots, 0, false);
    const agent = sim.agents[0];
    agent.state = 'evacuating';
    agent.x += .075;
    sim.time += .05;
    view.sync();
    assert.ok(assertBootGrounding(map, boots, 0, true) > 0);
    view.mesh.getMatrixAt(0, matrix);
    assert.ok(new Vector3(0, 0, 1).transformDirection(matrix).distanceTo(new Vector3(1, 0, 0)) < 1e-6);
    const movingPose = boots.instanceMatrix.array.slice();
    view.sync(); // Rendered a frame without a simulation step.
    assert.deepEqual(boots.instanceMatrix.array, movingPose);
    sim.time += .05;
    view.sync(); // Time advanced, but the agent could not move.
    assertBootGrounding(map, boots, 0, false);
    agent.x -= .075;
    sim.time += .05;
    view.sync();
    view.mesh.getMatrixAt(0, matrix);
    assert.ok(new Vector3(0, 0, 1).transformDirection(matrix).distanceTo(new Vector3(-1, 0, 0)) < 1e-6);
    view.sync(true);
    assertBootGrounding(map, boots, 0, false);
    for (const state of ['trapped', 'evacuated', 'lost']) {
      agent.state = state;
      sim.time += .05;
      view.sync();
      assertBootGrounding(map, boots, 0, false);
      const still = boots.instanceMatrix.array.slice();
      sim.time += 1;
      view.sync();
      assert.deepEqual(boots.instanceMatrix.array, still);
    }
  } finally { view.dispose(); }
});

test('Seed 42 hikers use deck height and reset the same twenty model slots', () => {
  const map = createGeneratedMap(42);
  const sim = createEvacuationSimulation(map);
  const view = createAgentView(map, sim.agents);
  const boots = view.group.getObjectByName('agent-boots');
  try {
    const initial = view.group.children.map(part => part.instanceMatrix.array.slice());
    sim.setAwareness('local');
    assert.ok(sim.select(94 * 104 + 32) && sim.start());
    for (let i = 0; i < 1240; i++) {
      sim.advance(.05);
      view.sync();
    }
    const agent = sim.agents.agents[9];
    assert.equal(map.cells[agent.cell].terrain, 'bridge');
    const foot = position(boots, agent.id * 2);
    assert.ok(foot.y > .4, 'deck is elevated above the bed at this crossing');
    assertBootGrounding(map, boots, agent.id, true);
    assert.equal(view.mesh.count, 20);
    sim.reset();
    view.sync();
    assert.equal(sim.agents.counts().waiting, 20);
    assert.deepEqual(view.group.children.map(part => part.instanceMatrix.array), initial);
  } finally { view.dispose(); }
});
