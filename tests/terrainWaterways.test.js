import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera } from 'three';
import { createGeneratedMap } from '../src/world/generation/createGeneratedMap.js';
import { createWaterView } from '../src/rendering/createWaterView.js';
import { createGroundPicker } from '../src/rendering/createGroundPicker.js';
import { createFireSimulation } from '../src/simulation/createFireSimulation.js';
import { getSafeCells } from '../src/world/mapContract.js';
import { findPath } from '../src/agents/findPath.js';
import { basinSample, sampleWaterSurface } from '../src/world/waterSurface.js';
import { sampleTerrainHeight } from '../src/world/terrain.js';

const examples = new Map([[0,'cove-lake'],[2,'asymmetric-lake'],[3,'edge-reach'],
  [6,'lake-inlet'],[8,'valley-lake'],[10,'meandering-reach']]);

test('waterway forms are reproducible, connected, and share render and navigation footprints', () => {
  for (const [seed,kind] of examples) {
    const map = createGeneratedMap(seed);
    const { water, width, height, cellSize } = map;
    assert.equal(map.generation.version, 'forest-waterways-v21');
    assert.equal(map.generation.waterLayout.actual, kind);
    if (seed === 6) assert.deepEqual(createGeneratedMap(seed), map);
    const wet = new Set(water.wetCells);
    const seen = new Set(), queue = [water.wetCells[0]];
    for (const i of queue) {
      if (seen.has(i)) continue;
      seen.add(i);
      for (const next of [i - width, i + width, i % width ? i - 1 : -1,
        i % width + 1 < width ? i + 1 : -1]) if (wet.has(next) && !seen.has(next)) queue.push(next);
    }
    assert.equal(seen.size, wet.size, 'single water footprint');
    const fire = createFireSimulation(map);
    for (const i of wet) {
      if (map.cells[i].terrain === 'bridge') { assert.equal(fire.eligible(i), true); continue; }
      assert.equal(map.cells[i].walkable, false);
      assert.equal(map.cells[i].fuelType, 'none');
      assert.equal(fire.eligible(i), false);
    }
    const clear = new Uint8Array(map.cells.length);
    for (const spawn of map.spawnCells) assert.ok(findPath(map,spawn,getSafeCells(map),clear));
    assert.equal(map.spawnCells.length,20);
    assert.ok(map.camps.every(c => c.setbackCells.every(index => !wet.has(index))));

    if (water.river) {
      const { axis, points, direction } = water.river;
      assert.equal(points[0][axis], direction > 0 ? 0 : map[axis === 'x' ? 'width' : 'height']);
      for (let i=1;i<points.length;i++) assert.ok(points[i-1].level >= points[i].level - 1e-9);
      const outlet = points.at(-1);
      if (kind === 'lake-inlet') {
        assert.ok(basinSample(water.basin,outlet.x,outlet.z).edge < 0);
        assert.equal(sampleWaterSurface(water,outlet.x,outlet.z).level, water.basin.level);
      } else assert.equal(outlet[axis], direction > 0 ? map[axis === 'x' ? 'width' : 'height'] : 0);
      assert.ok(water.bridges.length, 'representative channel includes validated crossings');
    }

    const view = createWaterView(map);
    view.group.updateMatrixWorld(true);
    const camera = new PerspectiveCamera(45,1,.1,100);
    const canvas = { getBoundingClientRect: () => ({left:0,top:0,width:400,height:400}) };
    const pick = createGroundPicker(camera, canvas, map, null, view.picking);
    try {
      const surface = view.picking[0].geometry.attributes.position;
      assert.ok(surface.count > 0);
      for (let i = 0; i < surface.count; i+=3) {
        const x = (surface.getX(i)+surface.getX(i+1)+surface.getX(i+2))/3 / cellSize + width/2;
        const z = (surface.getZ(i)+surface.getZ(i+1)+surface.getZ(i+2))/3 / cellSize + height/2;
        assert.ok(wet.has(Math.floor(z)*width+Math.floor(x)), 'water face renders only on reserved cells');
      }
      const interior = water.wetCells.find(i => {
        const x=i%width+.5,z=Math.floor(i/width)+.5, s=sampleWaterSurface(water,x,z);
        return map.cells[i].terrain==='water'&&s.edge<-.6&&s.level>sampleTerrainHeight(map,x,z)+.01;
      });
      assert.ok(interior !== undefined);
      const x=(interior%width+.5-width/2)*cellSize,z=(Math.floor(interior/width)+.5-height/2)*cellSize;
      camera.position.set(x,20,z+.0001);
      camera.lookAt(x,0,z);
      assert.equal(pick(200,200),interior);
    } finally { pick.dispose(); view.dispose(); }
  }
});
