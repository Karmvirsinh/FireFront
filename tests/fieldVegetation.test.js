import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { Matrix4 } from 'three';
import { createFieldLayout, designateFieldCells } from '../src/rendering/fieldVegetation.js';
import { createKenneyVegetationView } from '../src/rendering/createKenneyVegetationView.js';
import { createV56Review, createV57Review } from '../src/world/generation/createCascadeReview.js';
import { loadV46GaeaTerrain } from '../src/world/generation/createTreadReview.js';
import { createEvacuationSimulation } from '../src/simulation/createEvacuationSimulation.js';
import { sampleTerrainHeight } from '../src/world/terrain.js';

test('V57 batches deterministic visual fields, leaves protected areas clear, and replays V56', async () => {
  const seed = 9;
  const load = async path => Uint8Array.from(await readFile(new URL('../public/' + path, import.meta.url))).buffer;
  const prepared = await loadV46GaeaTerrain(seed, load);
  const before = createV56Review(seed, prepared);
  const after = createV57Review(seed, prepared);
  const { fieldVegetation, ...rendering } = after.rendering;
  assert.equal(fieldVegetation, true);
  assert.deepEqual({ ...after, rendering }, before);
  const fields = createFieldLayout(after);
  assert.deepEqual(fields, createFieldLayout(createV57Review(seed, prepared)));
  assert.ok(fields.every(group => group.length > 0));
  const covered = new Map();
  for (const plant of fields[3]) covered.set(plant.cell, (covered.get(plant.cell) ?? 0) + 1);
  assert.deepEqual([...covered.keys()], designateFieldCells(after).map(({cell}) => cell));
  assert.ok([...covered.values()].every(count => count === 4));
  const protectedCells = new Set([...(after.water?.wetCells ?? []),
    ...after.camps.flatMap(camp => [...camp.clearingCells, ...camp.setbackCells])]);
  for (const plant of fields.flat()) {
    assert.equal(after.cells[plant.cell].fuelType, 'grass');
    assert.ok(!protectedCells.has(plant.cell) && !after.navigation.allowedCells[plant.cell]);
    assert.equal(plant.y, sampleTerrainHeight(after, plant.gx, plant.gz));
  }

  const a = createKenneyVegetationView(before), b = createKenneyVegetationView(after);
  try {
    assert.deepEqual(a.firePoses, b.firePoses);
    for (const prefix of ['tall-grass-', 'shrub-form-']) {
      const batches = b.group.children.filter(child => child.name.startsWith(prefix));
      assert.equal(batches.length, prefix === 'tall-grass-' ? 4 : 3);
      assert.ok(batches.every(batch => batch.isInstancedMesh && batch.count > 1));
    }
    const batch = b.group.getObjectByName('tall-grass-0');
    const cell = batch.userData.cells[0];
    const original = new Matrix4(), observed = new Matrix4();
    batch.getMatrixAt(0, original);
    b.sync(cell, 'burned-cool');
    batch.getMatrixAt(0, observed);
    assert.equal(observed.determinant(), 0);
    b.sync(cell, 'unburned');
    batch.getMatrixAt(0, observed);
    assert.ok(observed.equals(original));
  } finally {
    a.dispose();
    b.dispose();
  }

  const runs = [before, after].map(map => createEvacuationSimulation(map));
  for (const run of runs) {
    run.setWeather({ direction: 'east', speedKmh: 40 });
    assert.ok(run.select(55 * after.width + 15));
    assert.ok(run.start());
    for (let i = 0; i < 180; i++) run.advance(.2);
  }
  assert.deepEqual(runs[0].cells, runs[1].cells);
  assert.deepEqual(runs[0].agents.agents, runs[1].agents.agents);
  assert.deepEqual(runs[0].outcome, runs[1].outcome);
  runs[1].reset();
  assert.equal(runs[1].agents.agents.filter(agent => agent.state === 'waiting').length, 20);
});
