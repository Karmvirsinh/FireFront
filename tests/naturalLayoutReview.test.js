import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { findPath } from '../src/agents/findPath.js';
import { createFlexibleGraph } from '../src/agents/createFlexibleGraph.js';
import { createEvacuationSimulation } from '../src/simulation/createEvacuationSimulation.js';
import { getSafeCells } from '../src/world/mapContract.js';
import { createV43Review, createV44Review, loadV42GaeaAsset } from '../src/world/generation/createTreadReview.js';
import { ordinaryTreadStrip } from '../src/world/generation/refineOrdinaryAlignment.js';
import { treadSegments } from '../src/world/generation/trailTread.js';
import { terrainTrailCell, validateTrailTerrain } from '../src/world/generation/trailTerrain.js';

const read = async path => Uint8Array.from(await readFile(new URL('../public/' + path, import.meta.url))).buffer;

test('V44 reflows the seed 11 Safe 2 approach without moving the camp or changing terrain', async t => {
  const asset = await loadV42GaeaAsset(11, read);
  const previous = createV44Review(11, asset, { ordinaryAlignment:false });
  const map = createV44Review(11, asset);
  assert.deepEqual(createV44Review(11, asset), map);
  for (const key of ['water', 'elevation', 'camps', 'buildings', 'spawnCells', 'rockPlacements']) {
    assert.deepEqual(map[key], previous[key], key);
  }
  assert.deepEqual(map.navigation.mountainLinks, previous.navigation.mountainLinks);
  const camp = map.camps[1], before = new Set(previous.pathNetwork.trailCells);
  const coastJunction = 110 * map.width + 77;
  const approach = findPath(map, coastJunction, camp.entrance, new Uint8Array(map.cells.length));
  assert.ok(approach?.length > 30);
  assert.ok(approach.some(i => !before.has(i)));
  const shifted = new Set(map.pathNetwork.ordinaryAlignedCells);
  for (const [a,b] of treadSegments(map, approach)) {
    const cell = p => Math.floor(p.z) * map.width + Math.floor(p.x);
    if (!shifted.has(cell(a)) || !shifted.has(cell(b))) continue;
    assert.ok(ordinaryTreadStrip(map, a, b, i => terrainTrailCell(map,i)
      && !['obstacle','building','bridge','water'].includes(map.cells[i].terrain)));
  }
  assert.ok(map.rendering.featheredBurnEdge);
  assert.equal(map.rendering.lossCue, undefined);
  validateTrailTerrain(map);
  const safe = new Uint8Array(map.cells.length), goals = getSafeCells(map);
  for (const graph of [undefined, createFlexibleGraph(map).withBrush(safe)]) {
    for (const spawn of map.spawnCells) {
      const a = findPath(map, spawn, goals, safe, 'astar', graph);
      const d = findPath(map, spawn, goals, safe, 'dijkstra', graph);
      assert.ok(a && d);
      assert.equal(a.length, d.length);
    }
  }

  const sim = createEvacuationSimulation(map);
  sim.setAwareness('global');
  assert.ok(sim.select(64 * map.width + 40) && sim.start());
  for (let i = 0; i < 6000 && !sim.outcome; i++) sim.advance(.05);
  assert.equal(sim.outcome?.counts.evacuated, 20);
  t.diagnostic('V44 seed 11 finished at ' + sim.outcome.time.toFixed(2) + ' s');
});

test('V44 seed 13 shore treatment leaves fire, water and bridge state identical to V43', async () => {
  const asset = await loadV42GaeaAsset(13, read);
  const maps = [createV43Review(13, asset), createV44Review(13, asset, { ordinaryAlignment:false })];
  assert.deepEqual(maps[0].water, maps[1].water);
  assert.deepEqual(maps[0].cells, maps[1].cells);
  const map = maps[1], wet = new Set(map.water.wetCells);
  const water = [...wet].find(i => map.cells[i].terrain === 'water');
  const sims = maps.map(m => createEvacuationSimulation(m));
  for (const sim of sims) {
    sim.setAwareness('global');
    assert.equal(sim.eligible(water), false);
    assert.ok(sim.select(107 * map.width + 90) && sim.start());
  }
  const coast = new Set([...wet].flatMap(i => [i - 1, i + 1, i - map.width, i + map.width])
    .filter(i => !wet.has(i)));
  for (let i = 1; i <= 2960; i++) {
    for (const sim of sims) sim.advance(.05);
    if (i === 480 || i === 2960) {
      assert.deepEqual(sims[0].cells, sims[1].cells);
      assert.deepEqual(sims[0].agents.counts(), sims[1].agents.counts());
      const phase = i === 480 ? 'burned-hot' : 'burned-cool';
      assert.ok([...coast].some(cell => sims[1].cells[cell]?.state === phase));
    }
  }
});
