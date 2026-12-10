import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { createFlexibleGraph } from '../src/agents/createFlexibleGraph.js';
import { findPath } from '../src/agents/findPath.js';
import { createFineComposedTerrain } from '../src/world/generation/createFineComposedTerrain.js';
import { createBoulderReview, createGaeaReview } from '../src/world/generation/createTreadReview.js';
import { decodeBatchHeight, GAEA_BATCH, gaeaAssetPath, loadGaeaAsset } from '../src/world/generation/gaeaBatch.js';
import { BOULDER_REVIEW_SETTINGS, GAEA_REVIEW_VERSION } from '../src/world/generation/seed.js';
import { validateTrailTerrain } from '../src/world/generation/trailTerrain.js';
import { getSafeCells } from '../src/world/mapContract.js';

const examples = [
  [17, 'divided-ridge'], [52, 'broad-saddle'], [56, 'broken-escarpment'],
  [50, 'stepped-valley-wall'], [53, 'eroded-basin'],
];
const read = async path => Uint8Array.from(await readFile(new URL('../public/' + path, import.meta.url))).buffer;

function checkInitialRoutes(map) {
  validateTrailTerrain(map);
  assert.equal(map.spawnCells.length, 20);
  const goals = getSafeCells(map);
  const clear = new Uint8Array(map.cells.length);
  const flexible = createFlexibleGraph(map).withBrush(clear);
  for (const graph of [undefined, flexible]) for (const start of map.spawnCells) {
    const a = findPath(map, start, goals, clear, 'astar', graph);
    const d = findPath(map, start, goals, clear, 'dijkstra', graph);
    assert.ok(a && d);
    assert.equal(a.length, d.length);
  }
}

test('v39 loads a single selected height file, with no request for a procedural seed', async () => {
  assert.equal(await loadGaeaAsset(51, () => assert.fail('ordinary map requested an export')), null);
  for (const [seed, expected] of [...examples, [8, 'sandstone-butte']]) {
    const paths = [];
    const asset = await loadGaeaAsset(seed, path => { paths.push(path); return read(path); });
    assert.equal(asset.id, expected);
    assert.deepEqual(paths, [gaeaAssetPath(expected)]);
    assert.equal(asset.samples.byteLength, expected in GAEA_BATCH ? 131072 : 524288);
  }
  assert.throws(() => decodeBatchHeight(new ArrayBuffer(128)), /height export size/);
});

for (const [seed, id] of examples) {
  test('v39 integrates ' + id + ' and keeps all initial routes', async () => {
    const asset = await loadGaeaAsset(seed, read);
    const map = createGaeaReview(seed, asset);
    assert.equal(map.generation.version, GAEA_REVIEW_VERSION);
    assert.equal(map.elevation.generation.composition.gaeaLandform?.id, id);
    checkInitialRoutes(map);

    // Compare before bank shaping, which runs later and follows the new terrain.
    const attempt = map.elevation.generation.terrainAttempt;
    const elevation = createFineComposedTerrain(map, seed, attempt, BOULDER_REVIEW_SETTINGS, null, asset);
    const plain = createFineComposedTerrain(map, seed, attempt, BOULDER_REVIEW_SETTINGS);
    const [a, b] = [plain.surface, elevation.surface];
    const { x, z, radiusX, radiusZ } = elevation.generation.composition.gaeaLandform;
    let highest = 0, lowest = 0;
    for (let i = 0; i < b.cornerHeights.length; i++) {
      const side = b.width + 1, center = map.width * map.cellSize / 2;
      const dx = (i % side) * b.cellSize - center - x;
      const dz = Math.floor(i / side) * b.cellSize - center - z;
      const delta = b.cornerHeights[i] - elevation.generation.heightOffset
        - a.cornerHeights[i] + plain.generation.heightOffset;
      if (Math.hypot(dx, dz) >= Math.max(radiusX, radiusZ)) assert.ok(Math.abs(delta) < 1e-8);
      highest = Math.max(highest, delta);
      lowest = Math.min(lowest, delta);
    }
    if (id === 'eroded-basin') {
      assert.ok(highest < 1e-8 && lowest < -2);
    } else {
      assert.ok(highest > 1);
    }
  });
}

test('seed 2851 regenerates with the same export and ordinary seed 51 preserves the v38 layout', async () => {
  const asset = await loadGaeaAsset(2851, read);
  const first = createGaeaReview(2851, asset);
  assert.deepEqual(createGaeaReview(2851, asset), first);
  checkInitialRoutes(first);
  const ordinary = createGaeaReview(51, null), baseline = createBoulderReview(51, null);
  assert.deepEqual(ordinary.elevation, baseline.elevation);
  assert.deepEqual(ordinary.cells, baseline.cells);
  assert.deepEqual(ordinary.pathNetwork, baseline.pathNetwork);
  checkInitialRoutes(ordinary);
});
