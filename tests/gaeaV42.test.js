import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import { AGENT_CONFIG } from '../src/agents/agentConfig.js';
import { createEvacuationSimulation } from '../src/simulation/createEvacuationSimulation.js';
import { visibleSurvivorCamp } from '../src/ui/createSurvivorBubbles.js';
import { createFlexibleGraph } from '../src/agents/createFlexibleGraph.js';
import { findPath } from '../src/agents/findPath.js';
import { createElevationReview, createV42Review, loadV42GaeaAsset } from '../src/world/generation/createTreadReview.js';
import { gaeaLandformDelta } from '../src/world/generation/gaeaBatch.js';
import { fitV42Landform, GAEA_V42_FORMS } from '../src/world/generation/gaeaV42.js';
import { GAEA_NEXT_VERSION } from '../src/world/generation/seed.js';
import { validateGeneratedMap } from '../src/world/generation/validateGeneratedMap.js';
import { validateTrailTerrain } from '../src/world/generation/trailTerrain.js';
import { getSafeCells } from '../src/world/mapContract.js';
import { sampleTraversalHeight } from '../src/world/terrain.js';

const manifestFile = new URL('../terrain-authoring/gaea-v42/exports.json', import.meta.url);
const read = async path => Uint8Array.from(await readFile(new URL('../public/' + path, import.meta.url))).buffer;
const examples = [
  [0, 'asymmetric-upland'], [8, 'notched-crest'], [2, 'terraced-side-shelf'],
  [30, 'exit-ramp-basin'], [11, 'branching-spur'],
];

test('V42 catalogs distinct built exports, rejects flat sites and loads only the fitting asset', async () => {
  const manifest = JSON.parse(await readFile(manifestFile, 'utf8'));
  assert.equal(Object.keys(manifest).length, 5);
  const hashes = new Set();
  for (const [seed, id] of examples) {
    const paths = [];
    const asset = await loadV42GaeaAsset(seed, path => { paths.push(path); return read(path); });
    assert.deepEqual(paths, ['gaea-v42/' + id + '.u16']);
    assert.equal(asset?.id, id);
    assert.equal(asset.samples.byteLength, 131072);
    const hash = createHash('sha256').update(Buffer.from(await read(paths[0]))).digest('hex');
    assert.equal(hash, manifest[id].runtime_sha256);
    hashes.add(hash);
    assert.equal(fitV42Landform(id, seed, 0, 72, () => 0, false), null);
    const { x, z, radiusX, radiusZ } = asset.site;
    assert.equal(gaeaLandformDelta(asset.site, asset.samples, x + Math.max(radiusX, radiusZ), z, GAEA_V42_FORMS[id]), 0);
  }
  assert.equal(hashes.size, 5);
  assert.equal(await loadV42GaeaAsset(4, () => assert.fail('procedural map requested an asset')), null);
});

test('V42 can load an older example, an older original and the historical summit, one file each', async () => {
  const examples = [
    [10, 'broken-escarpment', 'gaea-v39/broken-escarpment.u16'],
    [63, 'ravine-mouth', 'gaea-v40/ravine-mouth.u16'],
    [119, 'sandstone-butte', 'comparison/gaea-height.u16'],
  ];
  for (const [seed, id, expectedPath] of examples) {
    const paths = [];
    const asset = await loadV42GaeaAsset(seed, path => { paths.push(path); return read(path); });
    assert.equal(asset?.id, id);
    assert.deepEqual(paths, [expectedPath]);
    const map = createV42Review(seed, asset);
    const { gaeaLandform, summit } = map.elevation.generation.composition;
    assert.equal(gaeaLandform?.id ?? (summit && 'sandstone-butte'), id);
    checkRoutes(map);
  }
});

function checkRoutes(map) {
  validateGeneratedMap(map);
  validateTrailTerrain(map);
  const goals = getSafeCells(map), clear = new Uint8Array(map.cells.length);
  const flexible = createFlexibleGraph(map).withBrush(clear);
  assert.equal(map.spawnCells.length, 20);
  for (const graph of [undefined, flexible]) for (const spawn of map.spawnCells) {
    const astar = findPath(map, spawn, goals, clear, 'astar', graph);
    const dijkstra = findPath(map, spawn, goals, clear, 'dijkstra', graph);
    assert.ok(astar && dijkstra);
    assert.equal(astar.length, dijkstra.length);
  }
}

test('V42 keeps procedural seed 4 identical to V41 ground and routes', () => {
  const map = createV42Review(4, null);
  const previous = createElevationReview(4, null);
  assert.equal(map.generation.version, GAEA_NEXT_VERSION);
  assert.equal(map.generation.campArrival, previous.generation.campArrival);
  assert.deepEqual(map.elevation, previous.elevation);
  assert.deepEqual(map.pathNetwork, previous.pathNetwork);
  assert.deepEqual(map.cells, previous.cells);
});

test('V42 generates and routes across all five naturally placed forms', async () => {
  for (const [seed, id] of examples) {
    const asset = await loadV42GaeaAsset(seed, read);
    const map = createV42Review(seed, asset);
    assert.equal(map.elevation.generation.composition.gaeaLandform?.id, id);
    checkRoutes(map);
    if (id === 'branching-spur') assert.deepEqual(createV42Review(seed, asset), map);
  }
});

test('V42 regenerates seed 2851 deterministically', async () => {
  const asset = await loadV42GaeaAsset(2851, read);
  const map = createV42Review(2851, asset);
  assert.deepEqual(createV42Review(2851, asset), map);
  checkRoutes(map);
});


test('seed 11 evacuation walks over the exported spur and reaches Safe 2', async () => {
  const seed = 11;
  const asset = await loadV42GaeaAsset(seed, read);
  const map = createV42Review(seed, asset);
  const site = map.elevation.generation.composition.gaeaLandform;
  assert.equal(site.id, 'branching-spur');
  const sim = createEvacuationSimulation(map, { ...AGENT_CONFIG, embodiedAgents: true });
  assert.ok(sim.select(64 * map.width + 40) && sim.start());
  const agent = sim.agents.agents[0];
  let featureDistance = 0, departure, lastHeight, highest = -Infinity;
  let destination;
  for (let step = 0; step < 3200 && !sim.outcome; step++) {
    const { x, z } = agent;
    sim.advance(.05);
    if (agent.state === 'evacuated') {
      destination ??= visibleSurvivorCamp(map, agent)?.id;
      continue;
    }
    if (agent.originExit) continue;
    lastHeight = sampleTraversalHeight(map, agent.x, agent.z);
    departure ??= lastHeight;
    highest = Math.max(highest, lastHeight);
    const delta = gaeaLandformDelta(site, asset.samples,
      (agent.x - map.width / 2) * map.cellSize, (agent.z - map.height / 2) * map.cellSize,
      GAEA_V42_FORMS[site.id]);
    if (Math.abs(delta) > .45) featureDistance += Math.hypot(agent.x - x, agent.z - z) * map.cellSize;
  }
  assert.equal(agent.originId, 'origin-1');
  assert.equal(destination, 'safe-2');
  assert.ok(featureDistance > 30);
  assert.ok(highest - departure > 2 && highest - lastHeight > 4);
  assert.equal(sim.outcome?.time.toFixed(2), '133.25');
  assert.deepEqual(sim.outcome?.counts, { waiting: 0, evacuating: 0, trapped: 0, evacuated: 20, lost: 0 });
});
