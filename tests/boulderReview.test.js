import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { findPath } from '../src/agents/findPath.js';
import { getSafeCells } from '../src/world/mapContract.js';
import { sampleTerrainHeight } from '../src/world/terrain.js';
import { createBoulderReview, createLandformReview } from '../src/world/generation/createTreadReview.js';
import { decodeGaeaHeight, GAEA_HEIGHT_ASSET } from '../src/world/generation/gaeaSummit.js';
import { measurePlateau } from '../src/world/generation/plateauRelief.js';
import { validateTrailTerrain } from '../src/world/generation/trailTerrain.js';
import { BOULDER_REVIEW_VERSION } from '../src/world/generation/seed.js';
import { measureRockExposure } from '../src/world/generation/rockContact.js';
import kenney from '../src/world/generation/data/groundedRockModels.json' with {type:'json'};
import models from '../src/world/generation/data/boulderReviewModels.json' with {type:'json'};

const asset=await readFile(new URL('../public/'+GAEA_HEIGHT_ASSET,import.meta.url));
const samples=decodeGaeaHeight(Uint8Array.from(asset).buffer);

function checkRoutes(map) {
  validateTrailTerrain(map);
  const goals=getSafeCells(map), hazards=new Uint8Array(map.cells.length);
  assert.equal(map.spawnCells.length,20);
  for(const spawn of map.spawnCells) {
    const a=findPath(map,spawn,goals,hazards,'astar');
    const d=findPath(map,spawn,goals,hazards,'dijkstra');
    assert.ok(a&&d);
    assert.equal(a.length,d.length);
  }
}

test('seed 656 changes rock silhouettes on identical v37 terrain and trail geometry', () => {
  const baseline=createLandformReview(656,samples);
  const review=createBoulderReview(656,samples,{varyPlateaus:false});
  assert.deepEqual(review.elevation.surface,baseline.elevation.surface);
  assert.deepEqual(review.pathNetwork.trailCells,baseline.pathNetwork.trailCells);
  assert.deepEqual(review.water?.wetCells,baseline.water?.wetCells);
  assert.deepEqual(review.water?.bridges,baseline.water?.bridges);
  assert.ok(baseline.rockPlacements.filter(rock=>rock.model==='forest-high').length>=5);
  assert.ok(!review.rockPlacements.some(rock=>rock.model==='forest-high'));
  assert.ok(review.rockPlacements.some(rock=>rock.width<.3&&!rock.blocker));
  const placed=review.rockPlacements.filter(rock=>models[rock.model]);
  assert.ok(new Set(placed.map(rock=>rock.model)).size>=3);
  const protectedCells=new Set([...review.spawnCells,...(review.water?.wetCells??[]),
    ...review.camps.flatMap(c=>[...c.clearingCells,...c.setbackCells,...c.connectionCells]),
    ...review.buildings.flatMap(b=>[...b.cells,b.entrance]),
    ...(review.water?.bridges??[]).flatMap(b=>[...b.cells,...b.banks])]);
  for(const rock of placed) {
    assert.ok(rock.cells.every(i=>!protectedCells.has(i)&&!review.navigation.allowedCells[i]
      &&review.cells[i].terrain==='obstacle'&&!review.cells[i].walkable&&review.cells[i].fuelType==='none'));
  }
  checkRoutes(review);
});

test('v38 terrain and imported rock placement regenerate deterministically on seed 2851', () => {
  const review=createBoulderReview(2851,samples);
  assert.equal(review.generation.version,BOULDER_REVIEW_VERSION);
  assert.equal(review.generation.attempt,0);
  assert.deepEqual(createBoulderReview(2851,samples),review);
  checkRoutes(review);
});

function independentRises(map) {
  const extent=map.width*map.cellSize;
  const height=(x,z)=>sampleTerrainHeight(map,(x+extent/2)/map.cellSize,(z+extent/2)/map.cellSize);
  return map.elevation.generation.composition.raised
    .filter(form=>form.type==='tableland'&&!form.woodedShelf)
    .map(form=>measurePlateau(form,height,extent)?.rise).filter(rise=>rise>.6);
}

test('v38 seed 53 separates measured plateau rises on the actual surface', () => {
  const before=independentRises(createLandformReview(53,samples));
  const review=createBoulderReview(53,samples);
  const after=independentRises(review);
  const minimumGap=values=>Math.min(...values.flatMap((a,i)=>values.slice(i+1).map(b=>Math.abs(a-b))));
  assert.ok(before.length>=3&&after.length>=3);
  assert.ok(minimumGap(before)<.6);
  assert.ok(minimumGap(after)>minimumGap(before)+.3);
  checkRoutes(review);
});

test('untuned seed 9021 seats all four imported forms without closing initial routes', () => {
  const map=createBoulderReview(9021,samples);
  const rocks=map.rockPlacements.filter(rock=>models[rock.model]);
  assert.deepEqual(new Set(rocks.map(rock=>rock.model)),new Set(Object.keys(models)));
  checkRoutes(map);
});


test('seed 656 has readable solos, overlapping ledges and grounded fallen groups', () => {
  const map=createBoulderReview(656,samples);
  const placements=map.rockPlacements.filter(rock=>rock.formationKind);
  const ledges=Map.groupBy(placements.filter(rock=>rock.formationKind==='broken-ledge'),rock=>rock.formation);
  assert.ok(ledges.size>0);
  for(const pieces of ledges.values()){
    assert.ok(pieces.length===2||pieces.length===3);
    assert.equal(new Set(pieces.map(piece=>piece.model)).size,pieces.length);
    assert.ok(pieces.slice(1).every(piece=>pieces.some(other=>other!==piece
      && other.cells.some(i=>piece.cells.includes(i)))));
  }
  assert.ok(placements.some(rock=>rock.formationKind==='solo-boulder'
    && rock.exposed.peak>.98&&rock.exposed.width>1.55));
  const fallen=Map.groupBy(placements.filter(rock=>rock.formationKind==='fallen-group'),rock=>rock.formation);
  assert.ok(fallen.size>0);
  for(const pair of fallen.values()){
    assert.equal(pair.length,2);
    assert.ok(pair[0].exposed.peak>pair[1].exposed.peak);
  }
  for(const rock of placements){
    const exposure=measureRockExposure(map,models[rock.model]??kenney[rock.model],rock);
    assert.deepEqual(rock.cells,exposure.cells);
    assert.ok(rock.cells.every(i=>!map.navigation.allowedCells[i]&&map.cells[i].terrain==='obstacle'));
  }
  checkRoutes(map);
});
