import assert from 'node:assert/strict';
import test from 'node:test';
import { Matrix4 } from 'three';
import { createFlexibleGraph } from '../src/agents/createFlexibleGraph.js';
import { createAgentSimulation } from '../src/agents/createAgentSimulation.js';
import { findPath } from '../src/agents/findPath.js';
import { createEvacuationSimulation } from '../src/simulation/createEvacuationSimulation.js';
import { createOutcomeTracker } from '../src/simulation/createOutcomeTracker.js';
import { getNavigationHazards } from '../src/simulation/getNavigationHazards.js';
import { createAgentView } from '../src/rendering/createAgentView.js';
import { createGeneratedMapV20 as createGeneratedMap } from '../src/world/generation/createGeneratedMap.js';
import { sampleTerrainHeight, sampleTraversalHeight } from '../src/world/terrain.js';

function cell(terrain, fuelType = 'none', walkable = false) {
  return { terrain, fuelType, walkable };
}
const route = cell('route', 'none', true);
const clearing = cell('clearing', 'none', true);
const brush = cell('vegetation', 'brush');
const forest = cell('vegetation', 'forest');
const water = cell('water');
const wood = cell('bridge', 'wood', true);
const wall = cell('obstacle');
const planners = ['astar', 'dijkstra'];

function fixture(cells, width = cells.length, spawns = [0], goal = cells.length - 1) {
  return { width, height: cells.length / width, cellSize: .5, cells, spawnCells: spawns,
    start: { x: spawns[0] % width, z: Math.floor(spawns[0] / width) },
    safeZone: { x: goal % width, z: Math.floor(goal / width) },
    navigation: { mode: 'path-first', allowedCells: cells.map(c => c === route || c === wood) } };
}

function planar(degrees) {
  const map = fixture([route, clearing, route]);
  // Keep trail cells flat and put the entire rise inside the open cell.
  const rise = map.cellSize * Math.tan(degrees * Math.PI / 180);
  map.elevation = { cornerHeights: [0, 0, rise, rise, 0, 0, rise, rise] };
  return map;
}

test('both planners admit exactly 40° and reject higher slopes and fine ledges with level cell centers', () => {
  for (const degrees of [40, 40.001]) {
    const map = planar(degrees);
    const clear = new Uint8Array(map.cells.length);
    const graph = createFlexibleGraph(map).withBrush(clear);
    assert.equal(graph.allowsEdge(0, 1), degrees === 40);
    for (const planner of planners) {
      assert.equal(findPath(map, 0, 2, clear, planner), null);
      assert.deepEqual(findPath(map, 0, 2, clear, planner, graph), degrees === 40 ? [0, 1, 2] : null);
    }
  }

  const map = planar(0);
  const row = [0, 0, 0, 0, .24, 0, 0, 0, 0, 0, 0, 0, 0];
  map.elevation.surface = { width: 12, height: 4, cellSize: .125,
    cornerHeights: Array.from({ length: 5 }, () => row).flat() };
  assert.equal(sampleTerrainHeight(map, .5, .5), sampleTerrainHeight(map, 1.5, .5));
  assert.equal(createFlexibleGraph(map).withBrush([]).allowsEdge(0, 1), false);
});

function fireState(map) {
  return map.cells.map(c => ({ state: 'unburned', fuel: c.fuelType === 'none' ? 0 : 1 }));
}

test('only exhausted cooled brush opens; Local learns it in range and reset clears it', () => {
  // The two agents can approach the brush from opposite sides. The first has
  // a direct route via brush; the farther agent has an ordinary trail route.
  const map = fixture([route, brush, route, route, route, route], 3, [0, 3], 2);
  for (const planner of planners) {
    for (const awareness of ['local', 'global']) {
      const sim = createAgentSimulation(map, { population: 2, planner, awareness,
        navigationMode: 'flexible', detectionRadius: 1, speedCellsPerSecond: 1.5 });
      const fire = fireState(map);
      fire[1] = { state: 'burned-hot', fuel: 0 };
      sim.start();
      sim.advance(0, getNavigationHazards({ width: map.width, cells: fire }), fire);
      assert.notEqual(sim.agents[0].target, 1);
      fire[1] = { state: 'burned-cool', fuel: 0 };
      sim.advance(0, new Uint8Array(map.cells.length), fire);
      assert.equal(sim.agents[0].graph.allowsCell(1), true);
      assert.equal(sim.agents[1].graph.allowsCell(1), awareness === 'global');
      sim.reset();
      assert.equal(sim.navigationMode, 'flexible');
      assert.equal(sim.agents[0].graph.allowsCell(1), false);
    }
  }
  const blocked = fixture([route, forest, cell('obstacle'), cell('building'), water, brush, route]);
  const graph = createFlexibleGraph(blocked);
  assert.deepEqual([1, 2, 3, 4, 5].map(i => graph.withBrush([]).allowsCell(i)), [false, false, false, false, false]);
  assert.equal(graph.opensBrush(5, blocked.cells.map(() => ({ state: 'burned-cool', fuel: .01 }))), false);
});

test('a collapsed crossing stays closed for actual movement and both Flexible planners', () => {
  const map = fixture([route, clearing, water, clearing, route, route, route, wood, route, route], 5, [5], 9);
  const graph = createFlexibleGraph(map).withBrush([]);
  for (const planner of planners) {
    const fire = fireState(map);
    assert.deepEqual(findPath(map, 5, 9, new Uint8Array(10), planner, graph), [5, 6, 7, 8, 9]);
    fire[7] = { state: 'burned-cool', fuel: 0, collapsed: true };
    const unsafe = getNavigationHazards({ width: map.width, cells: fire });
    assert.equal(findPath(map, 5, 9, unsafe, planner, graph), null);
    for (const awareness of ['local', 'global']) {
      const sim = createAgentSimulation(map, { population: 1, planner, awareness,
        navigationMode: 'flexible', detectionRadius: .1, speedCellsPerSecond: 1.5 });
      sim.start();
      for (let n = 0; n < 100; n++) {
        sim.advance(.05, unsafe, fire);
        assert.ok(![2, 7, 8, 9].includes(sim.agents[0].cell));
      }
      assert.equal(sim.counts().trapped, 1);
    }
  }
});

test('Local retries reconsider cooled hazards without forgetting a witnessed bridge collapse', () => {
  const map = fixture([route, route, route, route, route, route, wood, route], 8, [5], 7);
  for (const navigationMode of ['path-first', 'flexible']) {
    const sim = createAgentSimulation(map, { population: 1, awareness: 'local',
      navigationMode, detectionRadius: 1, speedCellsPerSecond: 1.5 });
    const fire = fireState(map);
    fire[4] = { state: 'burned-hot', fuel: 0 };
    fire[6] = { state: 'burned-cool', fuel: 0, collapsed: true };
    const advance = seconds => sim.advance(seconds, getNavigationHazards({ width: map.width, cells: fire }), fire);
    sim.start();
    advance(0);
    const agent = sim.agents[0];
    assert.ok(agent.knownCollapsed.has(6));
    assert.equal(agent.state, 'trapped');
    // Position the fixture agent beyond its sensing radius after seeing both closures.
    agent.cell = 1;
    agent.x = 1.5;
    fire[4] = { state: 'burned-cool', fuel: 0 };
    advance(11);
    assert.ok(agent.uncertain.has(4));
    assert.equal(agent.uncertain.has(6), false);
    assert.equal(agent.planningUnsafe[6], 1);
    assert.equal(agent.state, 'trapped');
    sim.reset();
    assert.equal(sim.agents[0].knownCollapsed.size, 0);
  }
});

test('a trapped agent can recover over cooled brush without triggering premature results', () => {
  const map = fixture([route, brush, route]);
  const sim = createAgentSimulation(map, { population: 1, awareness: 'local',
    navigationMode: 'flexible', detectionRadius: 1, speedCellsPerSecond: 1.5 });
  const cells = fireState(map);
  const tracker = createOutcomeTracker(map);
  sim.start();
  cells[1] = { state: 'burned-hot', fuel: 0 };
  sim.advance(.05, getNavigationHazards({ width: map.width, cells }), cells);
  assert.equal(sim.counts().trapped, 1);
  cells[1] = { state: 'burned-cool', fuel: 0 };
  const hazards = new Uint8Array(3);
  sim.advance(.05, hazards, cells);
  assert.equal(sim.agents[0].target, 1);
  assert.equal(tracker.update({ agents: sim, started: true, cells, hazards }), null);
  sim.advance(2, hazards, cells);
  assert.equal(sim.counts().evacuated, 1);
});

test('a valid buffer escape keeps moving through unrelated hazard changes and stops for a hot step', () => {
  const map = fixture([route, route, route, route, route, wall, wall, wall, route, wall], 5, [0], 4);
  for (const planner of planners) {
    for (const awareness of ['global', 'local']) {
      const sim = createAgentSimulation(map, { population: 1, planner, awareness,
        navigationMode: 'flexible', speedCellsPerSecond: 1.5 });
      const fire = fireState(map);
      const unsafe = new Uint8Array(map.cells.length);
      unsafe[0] = unsafe[1] = 1;
      sim.start();
      sim.advance(.05, unsafe, fire);
      const agent = sim.agents[0];
      const firstPosition = agent.x;
      unsafe[8] = 1;
      sim.advance(.05, unsafe, fire);
      assert.ok(agent.x > firstPosition);
      assert.equal(agent.target, 1);
      assert.equal(sim.plans, 1);

      fire[1].state = 'burned-hot';
      for (let step = 0; step < 10; step++) sim.advance(.05, unsafe, fire);
      assert.equal(agent.cell, 0);
      assert.equal(agent.state, 'trapped');
    }
  }
});

test('seed 42 has a reproducible shortcut with grounded agents and a locked, reset-preserved setup', () => {
  const map = createGeneratedMap(42);
  const sim = createEvacuationSimulation(map);
  assert.equal(sim.agents.navigationMode, 'path-first');
  assert.ok(sim.setAwareness('local'));
  for (const mode of ['path-first', 'flexible']) {
    assert.ok(sim.setNavigationMode(mode));
    assert.ok(sim.select(94 * 104 + 32) && sim.start());
    assert.equal(sim.setNavigationMode(mode === 'flexible' ? 'path-first' : 'flexible'), false);
    const view = createAgentView(map, sim.agents);
    const matrix = new Matrix4();
    let first;
    try {
      for (let n = 0; n < 2800 && sim.agents.counts().evacuated < 20; n++) {
        sim.advance(.05);
        for (const a of sim.agents.agents) assert.notEqual(map.cells[a.cell].terrain, 'water');
        const offTrail = sim.agents.agents.find(a => !map.navigation.allowedCells[a.cell]);
        if (!first && offTrail) {
          first = offTrail.cell;
          view.sync();
          view.mesh.getMatrixAt(offTrail.id, matrix);
          assert.ok(Math.abs(matrix.elements[13] - .21 - sampleTraversalHeight(map, offTrail.x, offTrail.z)) < 1e-6);
        }
      }
      assert.equal(first, mode === 'flexible' ? 21 * 104 + 37 : undefined);
      assert.equal(sim.agents.counts().evacuated, 20);
    } finally { view.dispose(); }
    sim.reset();
    assert.equal(sim.agents.navigationMode, mode);
    assert.equal(sim.agents.counts().waiting, 20);
  }
});
