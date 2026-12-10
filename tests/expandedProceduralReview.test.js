import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { AGENT_CONFIG } from '../src/agents/agentConfig.js';
import { createEvacuationSimulation } from '../src/simulation/createEvacuationSimulation.js';
import { findPath } from '../src/agents/findPath.js';
import { getSafeCells } from '../src/world/mapContract.js';
import { createProceduralReview } from '../src/world/generation/createTreadReview.js';
import { decodeGaeaHeight, GAEA_HEIGHT_ASSET } from '../src/world/generation/gaeaSummit.js';
import { PROCEDURAL_REVIEW_VERSION } from '../src/world/generation/seed.js';
import { validateTrailTerrain } from '../src/world/generation/trailTerrain.js';

test('v36 generates seed 2851 reproducibly with an entirely procedural surface', () => {
  const map = createProceduralReview(2851);
  assert.equal(map.generation.version, PROCEDURAL_REVIEW_VERSION);
  assert.deepEqual([map.width, map.height, map.cellSize], [144, 144, .5]);
  assert.equal(map.elevation.surface.width, 354);
  assert.equal(map.elevation.generation.composition.summit, undefined);
  assert.equal(map.spawnCells.length, 20);
  assert.equal(map.camps.length, 2);
  assert.ok([2,3].includes(map.origins.length));
  assert.deepEqual(createProceduralReview(2851), map);
  validateTrailTerrain(map);

  const goals = getSafeCells(map), clear = new Uint8Array(map.cells.length);
  for (const spawn of map.spawnCells) {
    const a = findPath(map, spawn, goals, clear, 'astar');
    const d = findPath(map, spawn, goals, clear, 'dijkstra');
    assert.ok(a && d);
    assert.equal(a.length, d.length);
  }
});

test('v36 preserves gentle ground and supports a branched terrain cut without an authored summit', () => {
  const cut = createProceduralReview(50).elevation.generation;
  const gentle = createProceduralReview(51).elevation.generation;
  assert.ok(cut.composition.cuts.some(form=>form.type==='tributary'));
  assert.ok(cut.composition.raised.some(form=>form.type==='ridge'));
  assert.ok(gentle.composition.gentle);
  assert.ok(gentle.relief < cut.relief);
});

test('v36 seed 54 carries real agents from bank to bank during a fire with either planner', () => {
  const map = createProceduralReview(54);
  const [bridge] = map.water.bridges;
  const run = [bridge.banks[1], ...bridge.cells.toReversed(), bridge.banks[0]];
  for (const planner of ['astar', 'dijkstra']) {
    const sim = createEvacuationSimulation(map, {...AGENT_CONFIG, awareness:'local', planner, embodiedAgents:true});
    assert.ok(sim.select(62*map.width+143) && sim.start());
    const agent = sim.agents.agents[0], history = [];
    for (let tick=0; tick<1300; tick++) {
      sim.advance(.05);
      if (history.at(-1)!==agent.cell) history.push(agent.cell);
    }
    assert.ok(history.some((_,start)=>run.every((cell,offset)=>history[start+offset]===cell)));
    sim.reset();
    assert.equal(sim.agents.counts().waiting, 20);
  }
});

test('an eligible v36 ridge keeps a slope-safe contour trail beside its optional summit', async () => {
  const asset = await readFile(new URL('../public/' + GAEA_HEIGHT_ASSET, import.meta.url));
  const map = createProceduralReview(24, decodeGaeaHeight(Uint8Array.from(asset).buffer));
  assert.ok(map.elevation.generation.composition.summit);
  const contour = map.pathNetwork.connections.find(edge=>edge.shelf);
  assert.ok(contour && contour.rasterSteps >= 14);
  validateTrailTerrain(map);
});
