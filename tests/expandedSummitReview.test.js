import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { findPath } from '../src/agents/findPath.js';
import { getSafeCells } from '../src/world/mapContract.js';
import {
  createExpandedTerrainReview, createSummitReview,
} from '../src/world/generation/createTreadReview.js';
import { decodeGaeaHeight, GAEA_HEIGHT_ASSET, sampleGaeaSummit } from '../src/world/generation/gaeaSummit.js';
import { validateGeneratedMap } from '../src/world/generation/validateGeneratedMap.js';
import { validateTrailTerrain } from '../src/world/generation/trailTerrain.js';
import { sampleTerrainHeight } from '../src/world/terrain.js';
import { sampleWaterSurface } from '../src/world/waterSurface.js';

const bytes = await readFile(new URL('../public/' + GAEA_HEIGHT_ASSET, import.meta.url));
const samples = decodeGaeaHeight(Uint8Array.from(bytes).buffer);
const summit = createSummitReview(0, samples);

test('the local Gaea export gives v33 a high, deterministic summit with a trail below it', () => {
  assert.throws(() => decodeGaeaHeight(new ArrayBuffer(2)), /data size/);
  assert.equal(sampleGaeaSummit(samples, 1, 0), 0);
  assert.ok(sampleGaeaSummit(samples, 0, 0) > 0);
  assert.equal(summit.generation.version, 'waterways-summits-v33');
  assert.ok(summit.elevation.generation.composition.summit);
  assert.deepEqual(createSummitReview(0, samples), summit);
  const peak = summit.elevation.surface.cornerHeights.reduce((max, h) => Math.max(max, h), -Infinity);
  const shoulder = sampleTerrainHeight(summit, 103.5, 55.5);
  const { x, z } = summit.water.basin;
  assert.ok(sampleWaterSurface(summit.water, x, z).level < shoulder);
  assert.ok(peak - shoulder > 10);
  const start = 53 * summit.width + 120, end = 55 * summit.width + 103;
  assert.ok(findPath(summit, start, end, new Uint8Array(summit.cells.length))?.length > 2);
});

test('v33 preserves gentle terrain and both planners can route every agent on the summit map', () => {
  const gentle = createSummitReview(4, samples), original = createExpandedTerrainReview(4);
  assert.equal(gentle.elevation.generation.composition.summit, undefined);
  assert.deepEqual(gentle.elevation.surface, original.elevation.surface);
  assert.deepEqual(gentle.water, original.water);
  assert.deepEqual(gentle.pathNetwork, original.pathNetwork);
  for (const map of [summit, gentle]) {
    assert.equal(validateGeneratedMap(map), map);
    validateTrailTerrain(map);
    assert.equal(map.width, 144);
    assert.equal(map.height, 144);
    assert.equal(map.spawnCells.length, 20);
    assert.equal(map.camps.length, 2);
    const goals = getSafeCells(map), clear = new Uint8Array(map.cells.length);
    for (const spawn of map.spawnCells) {
      const astar = findPath(map, spawn, goals, clear);
      assert.ok(astar);
      assert.equal(findPath(map, spawn, goals, clear, 'dijkstra')?.length, astar.length);
    }
  }
});
