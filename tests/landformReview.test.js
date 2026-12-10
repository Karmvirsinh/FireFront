import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { findPath } from '../src/agents/findPath.js';
import { createLandformReview, createProceduralReview } from '../src/world/generation/createTreadReview.js';
import { createFineComposedTerrain } from '../src/world/generation/createFineComposedTerrain.js';
import { decodeGaeaHeight, GAEA_HEIGHT_ASSET } from '../src/world/generation/gaeaSummit.js';
import {
  LANDFORM_REVIEW_SETTINGS, LANDFORM_REVIEW_VERSION, PROCEDURAL_REVIEW_SETTINGS,
} from '../src/world/generation/seed.js';
import { polygonDistance } from '../src/world/generation/landformComposition.js';
import { validateTrailTerrain } from '../src/world/generation/trailTerrain.js';
import { getSafeCells } from '../src/world/mapContract.js';

const mapSize = {width:144,height:144,cellSize:.5};
const heights = (seed,settings,samples) => createFineComposedTerrain(mapSize,seed,0,settings,samples);

test('v37 keeps generation deterministic and every initial route legal for seed 2851', () => {
  const map = createLandformReview(2851);
  assert.equal(map.generation.version, LANDFORM_REVIEW_VERSION);
  assert.deepEqual([map.width,map.height,map.cellSize],[144,144,.5]);
  assert.equal(map.spawnCells.length,20);
  assert.equal(map.camps.length,2);
  assert.deepEqual(createLandformReview(2851),map);
  validateTrailTerrain(map);
  const goals=getSafeCells(map), hazards=new Uint8Array(map.cells.length);
  for (const spawn of map.spawnCells) {
    const a=findPath(map,spawn,goals,hazards,'astar');
    const d=findPath(map,spawn,goals,hazards,'dijkstra');
    assert.ok(a&&d);
    assert.equal(a.length,d.length);
  }
});

test('gentle woodland and eligible authored summits keep their v36 surfaces', async () => {
  const asset=await readFile(new URL('../public/'+GAEA_HEIGHT_ASSET,import.meta.url));
  const samples=decodeGaeaHeight(Uint8Array.from(asset).buffer);
  for (const seed of [51,24]) {
    const baseline=heights(seed,PROCEDURAL_REVIEW_SETTINGS,samples);
    const review=heights(seed,LANDFORM_REVIEW_SETTINGS,samples);
    assert.ok(seed===51 ? review.generation.composition.gentle : review.generation.composition.summit);
    assert.deepEqual(review.generation.composition.summit,baseline.generation.composition.summit);
    assert.deepEqual(review.surface,baseline.surface);
  }
});

test('broken plateau adds a partial shelf and changes the sampled surface', () => {
  const baseline=heights(50,PROCEDURAL_REVIEW_SETTINGS);
  const review=heights(50,LANDFORM_REVIEW_SETTINGS);
  assert.ok(review.generation.composition.relationships.includes('broken-plateau'));
  assert.ok(review.generation.composition.raised.filter(form=>form.type==='terrace').length
    > baseline.generation.composition.raised.filter(form=>form.type==='terrace').length);
  assert.notDeepEqual(review.surface.cornerHeights,baseline.surface.cornerHeights);
});

test('seeded ridge joints and side cuts modify actual landform geometry', () => {
  const ridgePlan=heights(11,LANDFORM_REVIEW_SETTINGS).generation.composition;
  assert.ok(ridgePlan.relationships.includes('ridge-saddle'));
  const [ridge]=ridgePlan.raised.filter(form=>form.type==='ridge');
  assert.ok(ridge.spine.some((point,i,spine)=>i>0&&i<spine.length-1
    && point.y<.5*Math.min(spine[i-1].y,spine[i+1].y)));

  const cutPlan=heights(1,LANDFORM_REVIEW_SETTINGS).generation.composition;
  assert.ok(cutPlan.relationships.includes('tableland-cut'));
  const table=cutPlan.raised.find(form=>form.type==='tableland');
  const sideCut=cutPlan.cuts.at(-1);
  const distanceToRim=point=>polygonDistance(point.x,point.z,table.points);
  assert.ok(distanceToRim(sideCut.spine[0])>0);
  assert.ok(distanceToRim(sideCut.spine.at(-1))<0);
});
