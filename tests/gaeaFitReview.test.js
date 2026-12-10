import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { createFineComposedTerrain, prepareTerrainFitReview } from '../src/world/generation/createFineComposedTerrain.js';
import { createV45Review, loadV45GaeaTerrain } from '../src/world/generation/createTreadReview.js';
import { GAEA_FIT_CATALOG, gaeaOpportunity, selectTerrainFit } from '../src/world/generation/gaeaTerrainFit.js';
import { BOULDER_REVIEW_SETTINGS as settings, GAEA_FIT_VERSION } from '../src/world/generation/seed.js';

const read = async path => Uint8Array.from(await readFile(new URL('../public/' + path, import.meta.url))).buffer;

test('V45 considers 16 distinct forms and ranks the same sites and angles in any catalog order', () => {
  const catalog = GAEA_FIT_CATALOG;
  const ids = catalog.map(entry => entry.id);
  assert.equal(ids.length, 16);
  assert.equal(new Set(ids).size, 16);
  assert.equal(ids.filter(id => id === 'sandstone-butte').length, 1);
  const reversed = [...catalog].reverse();
  const shuffled = [...catalog.filter((_,i) => i % 2), ...catalog.filter((_,i) => !(i % 2))];
  for (const seed of [0, 1, 3, 9, 11, 13, 15, 19, 23, 29]) {
    const {selection} = prepareTerrainFitReview(seed, settings);
    assert.deepEqual(prepareTerrainFitReview(seed, settings, reversed).selection, selection);
    assert.deepEqual(prepareTerrainFitReview(seed, settings, shuffled).selection, selection);
    if (selection.winner) {
      assert.ok(selection.winner.evidence.every(relationship => relationship.valid));
      assert.ok(selection.bestScore - selection.winner.quality <= .035 + 1e-9);
      assert.notEqual(selection.alternative?.site.id, selection.winner.site.id);
    }
  }
});

test('V45 has a procedural fallback when an eligible landscape cannot support any form', async () => {
  const seed = 0;
  assert.ok(gaeaOpportunity(seed));
  assert.deepEqual(selectTerrainFit(seed,72,()=>2,false), {
    nominated:true, eligible:true, reason:'no-site', qualifiedForms:0,
  });
  const noRead = () => assert.fail('Procedural terrain must not read a height export');
  const ordinary = await loadV45GaeaTerrain(11,noRead);
  assert.equal(ordinary.selection.reason,'procedural-by-design');
  assert.equal(ordinary.samples,undefined);
  const noCandidate = await loadV45GaeaTerrain(seed,noRead,[]);
  assert.equal(noCandidate.selection.reason,'no-site');
});

test('V45 only reads the winning export and uses its fitted transform on the surveyed terrain', async () => {
  const seed = 9, requests = [];
  const prepared = await loadV45GaeaTerrain(seed, path => {
    requests.push(path);
    return read(path);
  });
  assert.equal(requests.length,1);
  assert.equal(prepared.id,prepared.selection.winner.site.id);
  const map = createV45Review(seed,prepared);
  assert.equal(map.generation.version,GAEA_FIT_VERSION);
  assert.equal(map.generation.gaeaFit.completed,prepared.id);
  const {composition} = map.elevation.generation;
  const actual = composition.gaeaLandform ?? composition.summit;
  for (const key of ['x','z','angle','radiusX','radiusZ']) assert.equal(actual[key],prepared.site[key]);
  assert.equal(map.spawnCells.length,20);

  // A later heightfield candidate has never been surveyed for this shape.
  const grid = {width:settings.width,height:settings.height,cellSize:settings.cellSize};
  const retry = createFineComposedTerrain(grid,seed,1,settings,null,prepared);
  assert.deepEqual(retry,createFineComposedTerrain(grid,seed,1,settings));
});
