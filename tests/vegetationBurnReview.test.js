import assert from 'node:assert/strict';
import test from 'node:test';
import { Matrix4 } from 'three';
import { AGENT_CONFIG } from '../src/agents/agentConfig.js';
import { createVegetationBurnView } from '../src/rendering/createVegetationBurnView.js';
import { createVegetationBurnLayout } from '../src/rendering/vegetationBurnLayout.js';
import { createTrailFinish, trailCoverageAt } from '../src/rendering/trailFinish.js';
import { createWoodlandLayout } from '../src/rendering/woodlandComposition.js';
import { createEvacuationSimulation } from '../src/simulation/createEvacuationSimulation.js';
import { createOriginFireReview, createVegetationBurnReview } from '../src/world/generation/createTreadReview.js';
import { validateGeneratedMap } from '../src/world/generation/validateGeneratedMap.js';

const map = createVegetationBurnReview(2);
const image = { data: createTrailFinish(map), width: 512, height: 512 };
const layout = createWoodlandLayout(map);
const plants = new Map([...layout.trees, ...layout.brush, ...layout.grass].map(p => [p.cell,
  { ...p, height: p.family === 'conifer' || p.family === 'broadleaf' ? 2 : .45 }]));

test('seeded remains use real plant anchors and family silhouettes; shards keep their fuel owner and clear the tread', () => {
  const outcomes = new Map();
  for (const [index, plant] of plants) {
    const remains = createVegetationBurnLayout(map, index, plant, image);
    assert.deepEqual(remains, createVegetationBurnLayout(map, index, plant, image));
    assert.deepEqual(remains.anchor, [plant.x, plant.y, plant.z]);
    if (plant.family === 'grass') assert.equal(remains.wood.length, 0);
    for (const piece of [...remains.ash, ...remains.glow]) {
      const [x, , z] = piece.position, radius = piece.radius / map.cellSize;
      const gx = x / map.cellSize + map.width / 2, gz = z / map.cellSize + map.height / 2;
      for (const [u, v] of [[gx - radius,gz], [gx + radius,gz], [gx,gz - radius], [gx,gz + radius]]) {
        assert.equal(Math.floor(v) * map.width + Math.floor(u), index);
        assert.ok(trailCoverageAt(map, image, u, v) < .20);
      }
    }
    if (!outcomes.has(plant.family)) outcomes.set(plant.family, []);
    outcomes.get(plant.family).push(remains);
  }
  assert.equal(outcomes.size, 4);
  assert.ok(outcomes.get('brush').some(r => r.wood.length >= 3));
  assert.ok(outcomes.get('conifer').some(r => r.wood[0]?.b[1] - r.anchor[1] >= .65));
  assert.ok(outcomes.get('broadleaf').some(r => r.wood.length >= 3));
  assert.ok(new Set(outcomes.get('grass').map(r => r.glow.length)).size > 2);
  const [index, plant] = [...plants].find(([, p]) => p.family === 'broadleaf');
  assert.notDeepEqual(createVegetationBurnLayout(map, index, plant, image),
    createVegetationBurnLayout(map, index, { ...plant, model: 'another-tree' }, image));
  for (const i of map.cells.keys()) {
    if (['water', 'bridge', 'building', 'camp', 'route'].includes(map.cells[i].terrain))
      assert.equal(createVegetationBurnLayout(map, i, null, image), null);
  }
});

test('hot to cool retains the same wood and litter, removes glow, and reset empties all batches', () => {
  const i = 65 * map.width + 93;
  const view = createVegetationBurnView(map, plants, image);
  const wood = view.group.getObjectByName('burned-wood');
  const ash = view.group.getObjectByName('burned-litter');
  const glow = view.group.getObjectByName('vegetation-ember-pockets');
  const matrices = mesh => Array.from({ length: mesh.count }, (_, i) => {
    const matrix = new Matrix4(); mesh.getMatrixAt(i, matrix); return matrix.toArray();
  });
  try {
    view.sync(i, { state: 'burning' });
    assert.equal(wood.count + ash.count + glow.count, 0);
    view.sync(i, { state: 'burned-hot', hotRemaining: 8 });
    assert.ok(wood.count && ash.count && glow.count);
    const transforms = [matrices(wood), matrices(ash)], colors = wood.instanceColor.array.slice(0, wood.count * 3);
    view.sync(i, { state: 'burned-cool' });
    assert.deepEqual([matrices(wood), matrices(ash)], transforms);
    assert.notDeepEqual(wood.instanceColor.array.slice(0, wood.count * 3), colors);
    assert.equal(glow.count, 0);
    view.sync(i, { state: 'unburned' });
    assert.equal(wood.count + ash.count + glow.count, 0);
    view.sync(i, { state: 'burned-hot', hotRemaining: 8 });
    assert.deepEqual([matrices(wood), matrices(ash)], transforms);
  } finally { view.dispose(); }
});

test('v27 and v28 have the same ignition chronology, hazard mask, and evacuation in seed 2', () => {
  const previous = createOriginFireReview(2);
  assert.deepEqual(map, createVegetationBurnReview(2));
  assert.equal(validateGeneratedMap(map).generation.version, map.generation.version);
  assert.deepEqual({ ...map, generation: previous.generation, rendering: previous.rendering }, previous);
  const config = { ...AGENT_CONFIG, awareness: 'local', embodiedAgents: true };
  const a = createEvacuationSimulation(previous, config), b = createEvacuationSimulation(map, config);
  for (const sim of [a, b]) assert.ok(sim.select(64 * 104 + 91) && sim.start());
  for (let tick = 0; tick < 2000; tick++) {
    a.advance(.05); b.advance(.05);
    const changes = a.fire.takeChanges();
    assert.deepEqual(b.fire.takeChanges(), changes);
    for (const cell of changes) assert.deepEqual(b.cells[cell], a.cells[cell]);
    if (tick % 100 === 0) assert.deepEqual(b.hazards, a.hazards);
  }
  assert.deepEqual(b.outcome, a.outcome);
  assert.equal(b.outcome.counts.evacuated, 18);
  assert.equal(b.outcome.counts.lost, 2);
  assert.ok(b.cells[map.buildings.find(o => o.id === 'origin-1').cells[0]].persistentHeat);
});
