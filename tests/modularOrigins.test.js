import assert from 'node:assert/strict';
import test from 'node:test';
import { AGENT_CONFIG } from '../src/agents/agentConfig.js';
import { BODY_RADIUS } from '../src/agents/bodyTraffic.js';
import { findPath } from '../src/agents/findPath.js';
import { sampleAgentHeight } from '../src/agents/originEgress.js';
import { createEvacuationSimulation } from '../src/simulation/createEvacuationSimulation.js';
import { getSafeCells, normalizeMap } from '../src/world/mapContract.js';
import { createFormationReview, createOriginReview } from '../src/world/generation/createTreadReview.js';
import { terrainTrailEdge } from '../src/world/generation/trailTerrain.js';

const fixtures = new Map();
function load(seed) {
  if (!fixtures.has(seed)) fixtures.set(seed, createOriginReview(seed));
  return fixtures.get(seed);
}

test('ten consecutive seeds have feasible unique origins and legal camp routes for 20 assignments', () => {
  const sizes = new Set();
  for (let seed = 0; seed < 10; seed++) {
    const map = load(seed), unsafe = new Uint8Array(map.cells.length), goals = getSafeCells(map);
    sizes.add(map.origins.length);
    assert.equal(map.camps.length, 2);
    assert.equal(map.spawnCells.length, 20);
    assert.equal(new Set(map.spawnCells).size, 20);
    const designs = new Set();
    for (const o of map.origins) {
      const b = map.buildings.find(b => b.id === o.buildingId);
      designs.add(b.modular.design);
      assert.equal(o.spawnCells.length, o.occupants);
      assert.ok(o.occupants >= b.modular.capacity[0] && o.occupants <= b.modular.capacity[1]);
      assert.ok(b.cells.every(i => !map.cells[i].walkable && map.cells[i].fuelType === 'none'));
      const a = map.pathNetwork.attachments.find(link => link.id === o.id);
      assert.ok(terrainTrailEdge(map, a.from, b.entrance));
      for (const cell of [b.entrance, ...o.spawnCells]) assert.ok(findPath(map, cell, goals, unsafe));
    }
    assert.equal(designs.size, map.origins.length);
  }
  assert.deepEqual([...sizes].sort(), [2, 3]);
});

test('v26 generation is repeatable and preserves the v25 terrain, round camps, water and rock placements', () => {
  const map = load(0), baseline = createFormationReview(0);
  assert.deepEqual(map, createOriginReview(0));
  for (const field of ['elevation', 'water', 'camps', 'safeZones', 'rockPlacements'])
    assert.deepEqual(map[field], baseline[field]);
  assert.ok(baseline.navigation.allowedCells.every((isAllowed, i) => !isAllowed || map.navigation.allowedCells[i]));
  const invalid = structuredClone(map);
  invalid.origins[0].egress.threshold.x++;
  assert.throws(() => normalizeMap(invalid), /invalid modular origin assignment/);
});

for (const [seed, ignition, planner] of [[0, 98, 'astar'], [2, 65, 'dijkstra']]) {
  test('every occupant walks through their doorway and finishes evacuation on seed ' + seed, () => {
    const map = load(seed);
    const sim = createEvacuationSimulation(map, { ...AGENT_CONFIG, embodiedAgents: true, awareness: 'local', planner });
    const poses = () => sim.agents.agents.map(a => [a.x, a.z, a.cell, a.originId, a.exitOrder]);
    const setup = poses();
    for (const a of sim.agents.agents) {
      const b = map.buildings.find(b => b.id === a.originId);
      assert.ok(b.cells.includes(a.cell));
      assert.equal(sampleAgentHeight(map, a, a.x, a.z), b.baseY);
    }
    assert.ok(sim.select(ignition) && sim.start());
    assert.equal(sim.agents.counts().waiting, 20);
    const crossed = new Set(), departed = new Set();
    for (let step = 0; step < 2400 && !sim.outcome; step++) {
      const pending = new Set(sim.agents.agents.filter(a => a.originExit).map(a => a.id));
      sim.advance(.05);
      for (const a of sim.agents.agents) {
        if (!pending.has(a.id)) continue;
        const exit = map.origins.find(o => o.id === a.originId).egress;
        const { x, z } = exit.threshold;
        const side = (a.x - x) * exit.dz - (a.z - z) * exit.dx;
        if (a.cell === exit.entrance) {
          assert.ok(Math.abs(side) < 1e-8);
          crossed.add(a.id);
        }
        if (!a.originExit) departed.add(a.id);
        for (const other of sim.agents.agents) {
          if (other === a || other.originId !== a.originId || other.state === 'lost' || other.campHidden) continue;
          assert.ok(Math.hypot(other.x - a.x, other.z - a.z) * map.cellSize + 1e-6 >= 2 * BODY_RADIUS);
        }
      }
    }
    assert.equal(crossed.size, 20);
    assert.equal(departed.size, 20);
    assert.equal(sim.outcome?.kind, 'terminal');
    assert.equal(sim.agents.counts().evacuated, 20);
    sim.reset();
    assert.equal(sim.agents.counts().waiting, 20);
    assert.deepEqual(poses(), setup);
  });
}
