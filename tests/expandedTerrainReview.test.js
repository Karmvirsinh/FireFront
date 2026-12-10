import assert from 'node:assert/strict';
import test from 'node:test';
import { AGENT_CONFIG } from '../src/agents/agentConfig.js';
import { findPath } from '../src/agents/findPath.js';
import { createEvacuationSimulation } from '../src/simulation/createEvacuationSimulation.js';
import { getSafeCells } from '../src/world/mapContract.js';
import { sampleTerrainHeight } from '../src/world/terrain.js';
import {
  createExpandedHikerReview, createExpandedTerrainReview,
} from '../src/world/generation/createTreadReview.js';
import { validateGeneratedMap } from '../src/world/generation/validateGeneratedMap.js';
import { validateTrailTerrain } from '../src/world/generation/trailTerrain.js';

const ridge = createExpandedTerrainReview(0);
const woodland = createExpandedTerrainReview(4);
const cell = (map, x, z) => z * map.width + x;
const height = (map, i) => sampleTerrainHeight(map, i % map.width + .5, Math.floor(i / map.width) + .5);

test('the expanded review produces reproducible, distinct landforms and a legal shelf approach', () => {
  assert.deepEqual(createExpandedTerrainReview(0), ridge);
  assert.equal(ridge.elevation.generation.composition.emphasis, 'ridge and shelf');
  assert.equal(woodland.elevation.generation.composition.emphasis, 'rolling woodland');
  assert.ok(ridge.elevation.generation.relief > woodland.elevation.generation.relief + 2);
  assert.ok(woodland.elevation.generation.composition.raised.every(form => form.type === 'hill'));
  const start = cell(ridge, 67, 21), shelf = cell(ridge, 103, 55);
  const route = findPath(ridge, start, shelf, new Uint8Array(ridge.cells.length));
  assert.ok(route?.length > 2);
  assert.ok(height(ridge, shelf) - height(ridge, start) > 1.9);
});

test('both planners have initial routes and outcrops leave trails and camp setbacks clear', () => {
  for (const map of [ridge, woodland]) {
    assert.equal(validateGeneratedMap(map), map);
    validateTrailTerrain(map);
    assert.equal(map.width, 144);
    assert.equal(map.height, 144);
    assert.equal(map.elevation.surface.width, 354);
    assert.equal(map.camps.length, 2);
    assert.equal(map.spawnCells.length, 20);
    assert.ok([2, 3].includes(map.origins.length));
    assert.equal(new Set(map.buildings.filter(b => b.burnableOrigin).map(b => b.modular.design)).size, map.origins.length);
    const protectedCells = new Set(map.camps.flatMap(camp => [...camp.clearingCells, ...camp.setbackCells]));
    for (const i of protectedCells) assert.equal(map.cells[i].fuelType, 'none');
    for (const rock of map.rockPlacements.filter(p => p.role === 'outcrop')) {
      assert.equal(map.cells[cell(map, Math.floor(rock.x), Math.floor(rock.z))].surfaceCover, 'mineral');
      assert.ok(rock.cells.every(i => !protectedCells.has(i) && !map.navigation.allowedCells[i]));
    }
    const goals = getSafeCells(map), unsafe = new Uint8Array(map.cells.length);
    for (const spawn of map.spawnCells) {
      const astar = findPath(map, spawn, goals, unsafe);
      const dijkstra = findPath(map, spawn, goals, unsafe, 'dijkstra');
      assert.ok(astar?.length);
      assert.equal(astar.length, dijkstra?.length);
    }
  }
});

test('the v31 profile retains its terrain and the v32 fire and evacuation replay after reset', () => {
  const checkpoint = createExpandedHikerReview(0);
  assert.equal(checkpoint.generation.version, 'waterways-expanse-v31');
  assert.equal(checkpoint.elevation.generation.composition.version, 'landform-morphology-v3');
  assert.notDeepEqual(checkpoint.elevation.cornerHeights, ridge.elevation.cornerHeights);

  const sim = createEvacuationSimulation(ridge, { ...AGENT_CONFIG, awareness: 'local', embodiedAgents: true });
  const ignition = ridge.cells.findIndex((_, i) => sim.eligible(i));
  const wet = ridge.water.wetCells.find(i => ridge.cells[i].terrain === 'water');
  assert.equal(sim.eligible(wet), false);
  function replay() {
    assert.ok(sim.select(ignition) && sim.start());
    for (let i = 0; i < 100; i++) sim.advance(.05);
    const agents = sim.agents.agents.map(a => [a.state, a.x, a.z]);
    assert.ok(agents.some(([state]) => state === 'evacuating'));
    return [agents, sim.cells.map(c => c.state), sim.agents.counts()];
  }
  const first = replay();
  sim.reset();
  assert.equal(sim.agents.counts().waiting, 20);
  assert.deepEqual(replay(), first);
});
