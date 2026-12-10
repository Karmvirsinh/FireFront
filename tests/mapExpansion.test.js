import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera, Vector3 } from 'three';
import { AGENT_CONFIG } from '../src/agents/agentConfig.js';
import { findPath } from '../src/agents/findPath.js';
import { createFlexibleGraph } from '../src/agents/createFlexibleGraph.js';
import { createGroundPicker } from '../src/rendering/createGroundPicker.js';
import { createTerrainSkirt } from '../src/rendering/terrainGeometry.js';
import { createEvacuationSimulation } from '../src/simulation/createEvacuationSimulation.js';
import { getCameraBounds, getSafeCells } from '../src/world/mapContract.js';
import { sampleTerrainHeight } from '../src/world/terrain.js';
import { createExpandedHikerReview, createHikerReview } from '../src/world/generation/createTreadReview.js';
import { validateGeneratedMap } from '../src/world/generation/validateGeneratedMap.js';

const map = createExpandedHikerReview(0);
const index = (x, z) => z * map.width + x;
const addedLand = i => i % 144 < 20 || i % 144 >= 124 || i < 20 * 144 || i >= 124 * 144;
const settings = { ...AGENT_CONFIG, awareness: 'local', embodiedAgents: true };
const ignition = index(139,138);

test('expanded review keeps world scale, endpoint rules and legal routes for every spawn', () => {
  assert.deepEqual(validateGeneratedMap(map), map);
  assert.deepEqual(createExpandedHikerReview(0), map);
  const baseline = createHikerReview(0);
  assert.equal(baseline.width, 104);
  assert.equal(map.width, 144);
  assert.equal(map.height, 144);
  assert.equal(map.cellSize, baseline.cellSize);
  assert.equal(map.elevation.surface.width, 354);
  assert.ok(Math.abs(map.elevation.surface.cellSize - baseline.elevation.surface.cellSize) < .001);
  assert.equal(map.camps.length, 2);
  assert.equal(map.spawnCells.length, 20);
  assert.ok([2, 3].includes(map.origins.length));
  assert.equal(new Set(map.buildings.filter(b => b.burnableOrigin).map(b => b.modular.design)).size, map.origins.length);
  assert.ok(map.camps.every(c => c.setbackCells.every(i => map.cells[i].fuelType === 'none')));
  const goals = getSafeCells(map);
  const safe = new Uint8Array(map.cells.length);
  assert.ok(map.spawnCells.every(i => findPath(map, i, goals, safe)));
  assert.ok(findPath(map, map.origins[1].spawnCells[0], goals, safe).filter(addedLand).length > 2);
  const water = map.water.wetCells.find(i => map.cells[i].terrain === 'water');
  assert.ok(!createFlexibleGraph(map).withBrush(safe).allowsCell(water));
  assert.equal(createEvacuationSimulation(map, settings).eligible(water), false);
});

test('expanded camera and displayed terrain pick an outside ignition at its exact logical cell', () => {
  const x = 139.5, z = 138.5;
  const camera = new PerspectiveCamera(45, 1000/740, .1, 500);
  const point = new Vector3((x - 72) * map.cellSize, sampleTerrainHeight(map,x,z), (z - 72) * map.cellSize);
  camera.position.copy(point).add(new Vector3(4,9,5));
  camera.lookAt(point);
  camera.updateMatrixWorld();
  const canvas = { getBoundingClientRect: () => ({ left: 10, top: 12, width: 1000, height: 740 }) };
  const picker = createGroundPicker(camera, canvas, map);
  try { assert.equal(picker(510,382), ignition); }
  finally { picker.dispose(); }
  const skirt = createTerrainSkirt(map);
  assert.ok(skirt.geometry.attributes.position.count > 0);
  skirt.geometry.dispose();
  skirt.material.dispose();
  const bounds = getCameraBounds(map);
  assert.equal(bounds.worldWidth, 72);
  assert.ok(bounds.framing.width >= 72 && bounds.framing.depth >= 72 && bounds.panLimit > 26);
});

test('both planners walk the added land during a real fire, then replay after reset', () => {
  for (const planner of ['astar', 'dijkstra']) {
    const sim = createEvacuationSimulation(map, { ...settings, planner });
    function replay() {
      assert.ok(sim.select(ignition) && sim.start());
      for (let tick=1; tick<=80; tick++) {
        sim.advance(.05);
        if (tick === 39) assert.equal(sim.cells[index(139,137)].state, 'unburned');
        if (tick === 40) assert.equal(sim.cells[index(139,137)].state, 'burning');
      }
      const hiker = sim.agents.agents[9];
      assert.equal(hiker.state, 'evacuating');
      assert.equal(hiker.originExit, null);
      assert.ok(addedLand(hiker.cell));
      assert.notDeepEqual([hiker.x, hiker.z], [128.5, 131.5]);
      return [hiker.x, hiker.z, hiker.target, sim.agents.counts()];
    }
    const first = replay();
    sim.reset();
    assert.equal(sim.agents.counts().waiting, 20);
    assert.equal(sim.selected, null);
    assert.deepEqual(replay(), first);
  }
});
