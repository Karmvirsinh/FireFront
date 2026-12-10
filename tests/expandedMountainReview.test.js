import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { findPath } from '../src/agents/findPath.js';
import { getSafeCells } from '../src/world/mapContract.js';
import { sampleTerrainHeight } from '../src/world/terrain.js';
import { decodeGaeaHeight, GAEA_HEIGHT_ASSET } from '../src/world/generation/gaeaSummit.js';
import { createLakeReview, createMountainReview } from '../src/world/generation/createTreadReview.js';
import { validateTrailTerrain } from '../src/world/generation/trailTerrain.js';

const asset = await readFile(new URL('../public/' + GAEA_HEIGHT_ASSET, import.meta.url));
const samples = decodeGaeaHeight(Uint8Array.from(asset).buffer);

test('v35 mountain seeds have reachable contour trails and fitted obstacles outside protected routes', () => {
  for (const seed of [0, 2]) {
    const map = createMountainReview(seed, samples);
    const { width, cells, pathNetwork } = map;
    const edge = pathNetwork.connections.findIndex(c => c.shelf);
    assert.ok(edge >= 0);
    const contour = pathNetwork.centerlines[edge];
    const heights = contour.map(({x,z}) => sampleTerrainHeight(map,x+.5,z+.5));
    const top = map.elevation.surface.cornerHeights.reduce((a,b)=>Math.max(a,b),-Infinity);
    assert.ok(contour.length >= 15);
    assert.ok(Math.min(...heights) > map.water.basin.level + 2);
    assert.ok(top - Math.max(...heights) > 6);
    assert.ok(Math.max(...heights) - Math.min(...heights) < .5);
    assert.ok(contour.every(({x,z})=>map.navigation.allowedCells[z*width+x]));
    const protectedCells = new Set([
      ...map.spawnCells, ...map.water.wetCells,
      ...map.water.bridges.flatMap(b=>[...b.cells,...b.banks]),
      ...map.buildings.flatMap(b=>[...b.cells,b.entrance]),
      ...map.camps.flatMap(c=>[...c.clearingCells,...c.setbackCells,...c.connectionCells]),
    ]);
    const ledges = map.rockPlacements.filter(r=>r.role==='outcrop');
    assert.ok(ledges.some(r=>r.model==='forest-low'));
    assert.ok(ledges.every(r=>r.model!=='forest-high'));
    for (const rock of map.rockPlacements.filter(r=>r.role==='outcrop'||r.role==='boulder')) {
      assert.ok(rock.cells.every(i=>!protectedCells.has(i) && !map.navigation.allowedCells[i]
        && cells[i].terrain==='obstacle' && cells[i].fuelType==='none'));
    }
    validateTrailTerrain(map);
    assert.equal(map.spawnCells.length,20);
    const clear = new Uint8Array(cells.length), camps = getSafeCells(map);
    for (const spawn of map.spawnCells) {
      const a = findPath(map,spawn,camps,clear);
      assert.ok(a && findPath(map,spawn,camps,clear,'dijkstra')?.length===a.length);
    }
  }
});

test('gentle v35 seeds retain the existing terrain and lake bridge layout', () => {
  for (const seed of [4, 13]) {
    const old = createLakeReview(seed,samples), next = createMountainReview(seed,samples);
    assert.deepEqual(next.elevation.surface, old.elevation.surface);
    assert.deepEqual(next.rockPlacements, old.rockPlacements);
    assert.deepEqual(next.pathNetwork, old.pathNetwork);
    assert.deepEqual(next.water.wetCells,old.water.wetCells);
    assert.deepEqual(next.water.bridges,old.water.bridges);
    assert.deepEqual(next.generation.lakeReview,old.generation.lakeReview);
  }
});
