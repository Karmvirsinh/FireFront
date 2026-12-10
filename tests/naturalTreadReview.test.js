import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { AGENT_CONFIG } from '../src/agents/agentConfig.js';
import { createFlexibleGraph } from '../src/agents/createFlexibleGraph.js';
import { findPath } from '../src/agents/findPath.js';
import { createEvacuationSimulation } from '../src/simulation/createEvacuationSimulation.js';
import { visibleSurvivorCamp } from '../src/ui/createSurvivorBubbles.js';
import { getSafeCells } from '../src/world/mapContract.js';
import { terrainTravelGrade } from '../src/world/terrain.js';
import { createV42Review, createV43Review, loadV42GaeaAsset } from '../src/world/generation/createTreadReview.js';
import { refineHillsideTread } from '../src/world/generation/refineHillsideTread.js';
import { mountainLimit, ordinaryTrailLimit, refinedTreadStepAllowed, validateTrailTerrain } from '../src/world/generation/trailTerrain.js';
import { treadEdgeInterior, treadPoint } from '../src/world/generation/trailTread.js';

const read = async path => Uint8Array.from(await readFile(new URL('../public/' + path, import.meta.url))).buffer;

function corner(gradient) {
  const width = 6, height = 6, line = [9, 15, 21, 20, 19], cells = Array(36).fill({ terrain:'obstacle', walkable:false });
  for (const i of line) cells[i] = { terrain:'route', walkable:true };
  const cornerHeights = Array.from({ length:49 }, (_, i) => (i % 7) * gradient * .5);
  return { width, height, cellSize:.5, cells, spawnCells:[], camps:[], buildings:[],
    elevation:{cornerHeights},
    navigation:{mode:'path-first',allowedCells:cells.map(c=>c.walkable)},
    pathNetwork:{treadPoints:{}, treadLines:[line], attachments:[]} };
}

test('V43 refines a hillside corner within its legal corridor and preserves its flat counterpart', () => {
  const hillside = corner(.30), clearing = corner(0);
  refineHillsideTread(hillside);
  refineHillsideTread(clearing);
  assert.ok(hillside.pathNetwork.refinedTreadCells[21]);
  assert.deepEqual(clearing.pathNetwork.refinedTreadCells, {});
  assert.equal(treadPoint(hillside, 9).x, 3.5);
  assert.equal(treadPoint(hillside, 19).x, 1.5);
  const a = treadPoint(hillside, 21), b = treadPoint(hillside, 20);
  assert.ok(refinedTreadStepAllowed(hillside, 21, 20, a, b));
  assert.equal(refinedTreadStepAllowed(hillside, 21, 20, a, { x:2.8, z:2.8 }), false);
  assert.ok(terrainTravelGrade(hillside,a,b) < ordinaryTrailLimit);
  validateTrailTerrain(hillside);

  const steep = corner(.7);
  const from = treadPoint(steep, 21), to = treadPoint(steep, 20);
  assert.equal(refinedTreadStepAllowed(steep, 21, 20, from, to), false);
  steep.navigation.mountainLinks = { 21:[15,20] };
  assert.ok(refinedTreadStepAllowed(steep, 21, 20, from, to));
  const cliff = corner(.9);
  cliff.navigation.mountainLinks = steep.navigation.mountainLinks;
  assert.equal(refinedTreadStepAllowed(cliff, 21, 20, from, to), false);
});

test('V43 preserves seed 11 terrain and its climb remains legal in the live replay', async t => {
  const asset = await loadV42GaeaAsset(11, read);
  const previous = createV42Review(11, asset), map = createV43Review(11, asset);
  assert.deepEqual(createV43Review(11, asset), map);
  assert.deepEqual(map.elevation, previous.elevation);
  assert.deepEqual(map.cells, previous.cells);
  assert.deepEqual(map.water, previous.water);
  assert.deepEqual(map.pathNetwork.treadLines, previous.pathNetwork.treadLines);
  assert.deepEqual(map.navigation, previous.navigation);
  const upper = 53 * map.width + 87;
  assert.notDeepEqual(treadPoint(map, upper), treadPoint(previous, upper));
  const intoBend = treadEdgeInterior(map, upper - map.width, upper);
  const outOfBend = treadEdgeInterior(map, upper, upper - 1);
  assert.ok(intoBend?.length && outOfBend?.length);
  assert.deepEqual(treadEdgeInterior(map, upper - 1, upper), outOfBend.slice().reverse());
  assert.equal(treadEdgeInterior(previous, upper, upper - 1), undefined);
  validateTrailTerrain(map);
  const goals = getSafeCells(map), safe = new Uint8Array(map.cells.length);
  const flexible = createFlexibleGraph(map).withBrush(safe);
  for (const graph of [undefined, flexible]) for (const spawn of map.spawnCells) {
    const a = findPath(map, spawn, goals, safe, 'astar', graph);
    const d = findPath(map, spawn, goals, safe, 'dijkstra', graph);
    assert.ok(a && d);
    assert.equal(a.length,d.length);
  }
  const sim = createEvacuationSimulation(map, { ...AGENT_CONFIG, embodiedAgents:true });
  assert.ok(sim.select(64 * map.width + 40) && sim.start());
  const agent = sim.agents.agents[0];
  let crossed = false, oldHeading, turningSteps = 0, sharpestChange = 0;
  for (let i = 0; i < 4000 && !sim.outcome; i++) {
    const from = { x:agent.x, z:agent.z, cell:agent.cell };
    sim.advance(.05);
    if (agent.state !== 'evacuating') continue;
    if (agent.cell === upper) crossed = true;
    if (agent.x !== from.x || agent.z !== from.z) {
      const heading = Math.atan2(agent.z - from.z, agent.x - from.x);
      if (oldHeading !== undefined && agent.x > 84 && agent.x < 88 && agent.z > 51.5 && agent.z < 55) {
        const delta = Math.abs(Math.atan2(Math.sin(heading - oldHeading), Math.cos(heading - oldHeading)));
        if (delta > Math.PI / 180) turningSteps++;
        sharpestChange = Math.max(sharpestChange, delta * 180 / Math.PI);
      }
      oldHeading = heading;
    }
    if (map.navigation.mountainLinks?.[from.cell] && map.navigation.mountainLinks?.[agent.cell]) {
      assert.ok(terrainTravelGrade(map, from, agent) <= mountainLimit);
    }
  }
  assert.ok(crossed);
  assert.ok(turningSteps > 12, 'lead hiker steered across several steps');
  assert.ok(sharpestChange < 16, 'no single-step pivot in the bend');
  assert.equal(visibleSurvivorCamp(map, agent)?.id, 'safe-2');
  assert.equal(sim.outcome?.counts.evacuated, 20);
  t.diagnostic('V43 finished at ' + sim.outcome.time.toFixed(2) + ' s');
});
