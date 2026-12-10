import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { createFlexibleGraph } from '../src/agents/createFlexibleGraph.js';
import { findPath } from '../src/agents/findPath.js';
import { createFineComposedTerrain } from '../src/world/generation/createFineComposedTerrain.js';
import { createBoulderReview, createOriginalGaeaReview, loadOriginalGaeaAsset } from '../src/world/generation/createTreadReview.js';
import { fitOriginalLandform, fitRavineFloor } from '../src/world/generation/gaeaOriginals.js';
import { BOULDER_REVIEW_SETTINGS, GAEA_ORIGINALS_VERSION } from '../src/world/generation/seed.js';
import { validateTrailTerrain } from '../src/world/generation/trailTerrain.js';
import { getSafeCells } from '../src/world/mapContract.js';
import { sampleTerrainHeight } from '../src/world/terrain.js';

const examples = [
  [15, 'crescent-hollow'], [31, 'mesa-ramp'], [25, 'ravine-mouth'],
  [2, 'low-knolls'], [0, 'offset-peaks'],
];
const read = async path => Uint8Array.from(await readFile(new URL('../public/' + path, import.meta.url))).buffer;

function checkRoutes(map) {
  validateTrailTerrain(map);
  const goals = getSafeCells(map), clear = new Uint8Array(map.cells.length);
  const flexible = createFlexibleGraph(map).withBrush(clear);
  assert.equal(map.spawnCells.length, 20);
  for (const graph of [undefined, flexible]) for (const spawn of map.spawnCells) {
    const a = findPath(map, spawn, goals, clear, 'astar', graph);
    const b = findPath(map, spawn, goals, clear, 'dijkstra', graph);
    assert.ok(a && b);
    assert.equal(a.length, b.length);
  }
}

function featureHeight(map, site, u, v) {
  const cos = Math.cos(site.angle), sin = Math.sin(site.angle);
  const half = map.width * map.cellSize / 2;
  const x = site.x + u * site.radiusX * cos - v * site.radiusZ * sin;
  const z = site.z + u * site.radiusX * sin + v * site.radiusZ * cos;
  return sampleTerrainHeight(map, (x + half) / map.cellSize, (z + half) / map.cellSize);
}

test('V40 rejects flat ravine sites and procedural seeds request no asset', async () => {
  assert.equal(fitOriginalLandform('ravine-mouth', 25, 0, 72, () => 0, false), null);
  for (const seed of [4, 13]) {
    assert.equal(await loadOriginalGaeaAsset(seed, () => assert.fail('unsuitable site loaded an export')), null);
  }
  for (const [seed, id] of examples) {
    const paths = [];
    const asset = await loadOriginalGaeaAsset(seed, path => { paths.push(path); return read(path); });
    assert.equal(asset.id, id);
    assert.equal(asset.samples.byteLength, 131072);
    assert.deepEqual(paths, ['gaea-v40/' + id + '.u16']);
  }
  const sandstone = await loadOriginalGaeaAsset(8, read);
  assert.equal(sandstone.id, 'sandstone-butte');
  assert.equal(sandstone.samples.byteLength, 524288);
});

for (const [seed, id] of examples) {
  test('V40 naturally places ' + id + ' and retains routes', async () => {
    const asset = await loadOriginalGaeaAsset(seed, read);
    const map = createOriginalGaeaReview(seed, asset);
    const site = map.elevation.generation.composition.gaeaLandform;
    assert.equal(map.generation.version, GAEA_ORIGINALS_VERSION);
    assert.equal(site?.id, id);
    checkRoutes(map);
    if (id === 'mesa-ramp') {
      const highs = [.4, .6, .8, 1].map(v => featureHeight(map, site, .12, v));
      assert.ok(highs[0] - highs[3] > 1);
      for (const [i, h] of highs.slice(1).entries()) {
        assert.ok(h <= highs[i] + .12);
        assert.ok(Math.abs(h - highs[i]) < .2 * site.radiusZ * Math.tan(20 * Math.PI / 180));
      }
    }
    if (id === 'ravine-mouth') {
      const attempt = map.elevation.generation.terrainAttempt;
      const surface = createFineComposedTerrain(map, seed, attempt, BOULDER_REVIEW_SETTINGS, null, asset);
      const mouth = featureHeight({...map, elevation: surface}, site, .12, 1) - surface.generation.heightOffset;
      const lower = featureHeight({...map, elevation: surface}, site, .08, .8) - surface.generation.heightOffset;
      assert.ok(lower >= mouth - .08);
      assert.ok(fitRavineFloor(site, site.x, site.z, 1, -10) > -10);
    }
  });
}

test('V40 reproduces seed 2851 and rejected seed 4 retains the underlying V38 landscape', async () => {
  const asset = await loadOriginalGaeaAsset(2851, read), first = createOriginalGaeaReview(2851, asset);
  assert.deepEqual(createOriginalGaeaReview(2851, asset), first);
  checkRoutes(first);
  const baseline = createBoulderReview(4, null), ordinary = createOriginalGaeaReview(4, null);
  assert.deepEqual(ordinary.elevation, baseline.elevation);
  assert.deepEqual(ordinary.cells, baseline.cells);
  assert.deepEqual(ordinary.rockPlacements, baseline.rockPlacements);
  assert.deepEqual(ordinary.pathNetwork, baseline.pathNetwork);
});
