import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { AGENT_CONFIG } from '../src/agents/agentConfig.js';
import { Box3, Matrix4, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { assignCivilians, CIVILIANS, createCivilianBatch } from '../src/rendering/createKenneyAgentView.js';
import { BODY_RADIUS, createBodyTraffic } from '../src/agents/bodyTraffic.js';
import { createEvacuationSimulation } from '../src/simulation/createEvacuationSimulation.js';
import { createGeneratedMapV20 as createGeneratedMap } from '../src/world/generation/createGeneratedMap.js';
import { sampleTraversalHeight } from '../src/world/terrain.js';

// Load the original binary and all its tracks. Omit the external atlas for
// this Node test only, so it can inspect rendered instance poses without a DOM.
async function loadUntexturedCivilian(variant) {
  const glb = await readFile(new URL('../public/characters/kenney/character-' + variant + '.glb', import.meta.url));
  const jsonEnd = 20 + glb.readUInt32LE(12);
  const json = JSON.parse(glb.toString('utf8', 20, jsonEnd));
  assert.equal(json.images[0].uri, 'Textures/texture-' + variant + '.png');
  assert.ok((await readFile(new URL('../public/characters/kenney/' + json.images[0].uri, import.meta.url))).length);
  delete json.materials[0].pbrMetallicRoughness.baseColorTexture;
  const encoded = Buffer.from(JSON.stringify(json));
  const padding = Buffer.alloc((4 - encoded.length % 4) % 4, 32);
  const head = Buffer.from(glb.subarray(0, 20));
  const repacked = Buffer.concat([head, encoded, padding, glb.subarray(jsonEnd)]);
  repacked.writeUInt32LE(repacked.length, 8);
  repacked.writeUInt32LE(encoded.length + padding.length, 12);
  return new GLTFLoader().parseAsync(Uint8Array.from(repacked).buffer, '');
}

test('every Kenney civilian alternates arms and boots, pauses on yield, resumes independently and stays grounded', async () => {
  const row = Array.from({ length: 5 }, (_, i) => i * .12);
  const map = { width: 4, height: 4, cellSize: .5, cells: Array.from({ length: 16 }, (_, i) =>
    ({ terrain: Math.floor(i / 4) === 2 ? 'bridge' : 'grass' })),
    elevation: { cornerHeights: Array(5).fill(row).flat() },
    water: { trailElevation: { cornerHeights: Array(5).fill(row.map(y => y + .64)).flat() } } };
  const matrix = new Matrix4(), parent = new Matrix4(), vertex = new Vector3();
  const parts = ['arm-left', 'arm-right', 'leg-left', 'leg-right'];
  for (const variant of CIVILIANS) {
    const gltf = await loadUntexturedCivilian(variant);
    const batch = createCivilianBatch(map, gltf, [0, 1], { hideLost: true });
    const agents = [1.5, 2.5].map((z,id) => ({ id, x: 1.5, z, state: 'waiting' }));
    const part = name => batch.group.getObjectByName('agent-' + name);
    function angles(slot) {
      part('torso').getMatrixAt(slot, parent);
      parent.invert();
      return parts.map(name => {
        part(name).getMatrixAt(slot, matrix);
        matrix.premultiply(parent);
        return Math.atan2(matrix.elements[6], matrix.elements[5]);
      });
    }
    function clearance(slot) {
      let minimum = Infinity;
      for (const name of ['leg-left', 'leg-right']) {
        const boot = part(name);
        boot.getMatrixAt(slot, matrix);
        const attribute = boot.geometry.attributes.position;
        for (let i = 0; i < attribute.count; i++) {
          if (attribute.getY(i) >= -.95) continue;
          vertex.fromBufferAttribute(attribute, i).applyMatrix4(matrix);
          minimum = Math.min(minimum, vertex.y - sampleTraversalHeight(map, vertex.x / .5 + 2, vertex.z / .5 + 2));
        }
      }
      return minimum;
    }
    try {
      batch.sync(agents, 0, false);
      const standing = angles(0);
      const bounds = new Box3(), partBounds = new Box3();
      for (const mesh of batch.group.children) {
        mesh.getMatrixAt(0, matrix);
        bounds.union(partBounds.setFromBufferAttribute(mesh.geometry.attributes.position).applyMatrix4(matrix));
      }
      assert.ok(Math.abs(bounds.max.y - bounds.min.y - .494) < .005, variant + ' standing height');
      assert.ok(Math.abs(clearance(0)) < .00001, variant);
      assert.ok(Math.abs(clearance(1)) < .00001, variant + ' deck');
      const samples = [];
      for (let i = 1; i <= 9; i++) {
        agents.forEach(agent => { agent.state = 'evacuating'; agent.x += .09; });
        batch.sync(agents, i * .05, false);
        samples.push(angles(0));
        assert.ok(Math.abs(clearance(0)) < .00001);
        assert.ok(Math.abs(clearance(1)) < .00001);
      }
      for (let i = 0; i < 4; i++) {
        const swing = samples.map(pose => pose[i] - standing[i]);
        assert.ok(Math.min(...swing) < -.12 && Math.max(...swing) > .12, variant + ' ' + parts[i]);
      }
      assert.notDeepEqual(angles(1), angles(0));
      batch.sync(agents, .50, false);
      assert.ok(angles(0).every((angle, i) => Math.abs(angle - standing[i]) < .00001));
      agents[0].x += .1;
      batch.sync(agents, .55, false);
      assert.ok(angles(0).some((angle, i) => Math.abs(angle - standing[i]) > .12));
      assert.ok(angles(1).every((angle, i) => Math.abs(angle - standing[i]) < .00001));
      const full = angles(0);
      batch.sync(agents, .55, true);
      const softer = angles(0);
      assert.ok(softer.some((angle, i) => Math.abs(angle - standing[i]) > .07));
      for (let i = 0; i < softer.length; i++) {
        assert.ok(Math.abs(softer[i] - standing[i]) <= Math.abs(full[i] - standing[i]) + .00001);
      }
      assert.ok(Math.abs(clearance(0)) < .00001);
      agents[0].state = 'lost';
      agents[1].state = 'evacuated';
      agents[1].campHidden = true;
      batch.sync(agents, .6, false);
      for (const mesh of batch.group.children) for (const slot of [0, 1]) {
        mesh.getMatrixAt(slot, matrix);
        assert.deepEqual(new Vector3().setFromMatrixScale(matrix).toArray(), [0, 0, 0]);
      }
    } finally { batch.dispose(); }
  }
});

test('body clearance limits actual intersecting steps and leaves adjacent traffic alone', () => {
  const map = { width: 6, cellSize: .5 };
  const moving = { x: 1, z: 1 }, other = { x: 2, z: 1 };
  const traffic = createBodyTraffic(map, () => [moving, other]);
  const amount = traffic.limit(moving, moving.x, moving.z, 1, 0, 1.5);
  assert.ok(Math.abs(amount - (1 - 2 * BODY_RADIUS / map.cellSize)) < .000001);
  other.z = 1.4;
  assert.equal(traffic.limit(moving, moving.x, moving.z, 1, 0, 1.5), 1.5);
});

test('a contact-triggered pass can resolve oncoming traffic within an intact crossing', () => {
  const map = { width: 5, cellSize: .5 };
  const a = { id: 0, x: 2.25, z: 1.5, cell: 7, target: 8, state: 'evacuating' };
  const b = { id: 1, x: 2.75, z: 1.5, cell: 7, target: 6, state: 'evacuating' };
  const traffic = createBodyTraffic(map, () => [a, b]);
  const safe = Array(15).fill(false);
  traffic.tryPass(a, b, safe);
  for (let step = 0; step < 20; step++) {
    traffic.setTime(step * .05);
    for (const agent of [a, b]) {
      const { x, z } = traffic.waypoint(agent, agent.target % map.width + .5, 1.5, safe);
      const dx = x - agent.x, dz = z - agent.z, distance = Math.hypot(dx, dz);
      if (distance < 1e-8) continue;
      const amount = traffic.limit(agent, agent.x, agent.z, dx / distance, dz / distance, Math.min(.10, distance));
      agent.x += dx * amount / distance;
      agent.z += dz * amount / distance;
    }
    assert.ok(a.z > 1 && a.z < 2 && b.z > 1 && b.z < 2);
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) * map.cellSize >= 2 * BODY_RADIUS - 1e-7);
  }
  assert.ok(a.x > b.x);
});

test('seed 42 crosses the river at body clearance and reserves tent, table and overflow spots', () => {
  const map = createGeneratedMap(42);
  const sim = createEvacuationSimulation(map, { ...AGENT_CONFIG, awareness: 'local', embodiedAgents: true });
  const initial = sim.agents.agents.map(a => [a.x, a.z]);
  const appearances = assignCivilians(map);
  for (const origin of map.origins) {
    assert.equal(new Set(origin.spawnCells.map(cell => appearances.get(cell))).size, CIVILIANS.length);
  }
  const crossed = new Set();
  const westBank = new Set();
  let stillSettlingAtResults = false;
  let enteredUnderTentRoof = false;
  assert.equal(new Set(initial.map(point => point.join())).size, 20);
  assert.ok(sim.select(94 * map.width + 32) && sim.start());
  for (let step = 0; step < 4600; step++) {
    sim.advance(.05);
    const { agents } = sim.agents;
    if (sim.outcome && agents.some(a => !a.campDestination || a.campWalking)) stillSettlingAtResults = true;
    assert.equal(Object.values(sim.agents.counts()).reduce((a, b) => a + b), 20);
    for (const a of agents) {
      if (map.cells[a.cell].terrain === 'bridge') crossed.add(a.id);
      if (crossed.has(a.id) && a.x < 62) westBank.add(a.id);
      if (a.campHidden) assert.ok(a.state === 'evacuated' && a.campDestination === 'tent' && !a.campWalking);
      if (a.campDucking > .9 && !a.campHidden) {
        assert.equal(a.campDestination, 'tent');
        enteredUnderTentRoof = true;
      }
      if (a.campHidden || a.state === 'lost') continue;
      for (const b of agents) {
        if (b.id >= a.id || b.campHidden || b.state === 'lost') continue;
        assert.ok(Math.hypot(a.x - b.x, a.z - b.z) * map.cellSize >= 2 * BODY_RADIUS - 1e-7);
      }
    }
    if (sim.outcome && agents.every(a => a.campDestination && !a.campWalking)) break;
  }
  assert.equal(sim.outcome?.counts.evacuated, 20);
  assert.ok(stillSettlingAtResults, 'post-arrival settling does not delay results');
  assert.ok(sim.agents.agents.every(a => a.campDestination && !a.campWalking));
  assert.ok(westBank.size > 0);
  assert.ok(sim.agents.agents.some(a => a.campDestination === 'table' && !a.campWalking));
  assert.ok(sim.agents.agents.some(a => a.campDestination === 'overflow' && !a.campWalking));
  assert.ok(sim.agents.agents.some(a => a.campHidden));
  assert.ok(enteredUnderTentRoof);
  const beforeStrolling = sim.agents.agents.map(a => ({ x: a.x, z: a.z, destination: a.campDestination }));
  const outcome = sim.outcome;
  const walkers = new Set();
  let stoppedBetweenWalks = false;
  for (let step = 0; step < 300; step++) {
    sim.advance(.05);
    for (const a of sim.agents.agents) {
      if (a.campWalking) {
        assert.equal(a.campDestination, 'overflow');
        walkers.add(a.id);
        for (const other of sim.agents.agents) {
          if (other === a || other.campHidden) continue;
          assert.ok(Math.hypot(a.x - other.x, a.z - other.z) * map.cellSize >= 2 * BODY_RADIUS - 1e-7);
        }
      } else if (walkers.has(a.id)) stoppedBetweenWalks = true;
      if (beforeStrolling[a.id].destination !== 'overflow') {
        assert.equal(a.x, beforeStrolling[a.id].x);
        assert.equal(a.z, beforeStrolling[a.id].z);
      }
    }
  }
  assert.ok(walkers.size > 0 && walkers.size <= map.camps.length);
  assert.ok(stoppedBetweenWalks);
  assert.equal(sim.outcome, outcome);
  assert.equal(outcome.time.toFixed(2), '168.85');
  sim.reset();
  assert.equal(sim.agents.counts().waiting, 20);
  assert.deepEqual(sim.agents.agents.map(a => [a.x, a.z]), initial);
  assert.ok(sim.agents.agents.every(a => !a.campDestination && !a.campWalking && !a.campHidden));
  assert.deepEqual(assignCivilians(map), appearances);
});
