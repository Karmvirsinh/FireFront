import assert from 'node:assert/strict';
import test from 'node:test';
import { AGENT_CONFIG } from '../src/agents/agentConfig.js';
import { createAgentSimulation } from '../src/agents/createAgentSimulation.js';
import { createHikerResponse } from '../src/agents/closeFireReaction.js';
import { findBufferExit, findPath } from '../src/agents/findPath.js';
import { getNavigationHazards } from '../src/simulation/getNavigationHazards.js';
import { createEvacuationSimulation } from '../src/simulation/createEvacuationSimulation.js';
import { createHikerReview, createOriginCollapseReview } from '../src/world/generation/createTreadReview.js';
import { validateGeneratedMap } from '../src/world/generation/validateGeneratedMap.js';

const route = { terrain: 'route', fuelType: 'none', walkable: true };
const wall = { terrain: 'obstacle', fuelType: 'none', walkable: false };
const profile = { seed: 0, hikerResponses: 'close-fire-v1' };
const planners = ['astar', 'dijkstra'];

test('v30 preserves v29 map content and opts in through separate generation metadata', () => {
  const map = createHikerReview(0);
  assert.equal(validateGeneratedMap(map).generation.version, 'waterways-hiker-response-v30');
  assert.deepEqual(map, createHikerReview(0));
  const { generation, ...layout } = map;
  const { generation: before, ...oldLayout } = createOriginCollapseReview(0);
  assert.deepEqual(layout, oldLayout);
  assert.deepEqual(generation, { ...before, ...profile, version: 'waterways-hiker-response-v30' });
});

test('controlled fork: both planners honor either preferred equal-cost exit and reject blocked or longer alternatives', () => {
  // Middle row is closed except for start 7 and goal 13. The routes above
  // and below have the same length.
  const map = { width: 7, height: 3, cells: Array.from({ length: 21 }, (_, i) => i > 7 && i < 13 ? wall : route) };
  const clear = new Uint8Array(21);
  const preferences = Array.from({ length: 20 }, (_, id) => createHikerResponse(0, id).preference);
  for (const planner of planners) {
    const paths = preferences.map(preference => findPath(map, 7, 13, clear, planner, undefined, preference));
    assert.deepEqual(new Set(paths.map(path => path[1])), new Set([0, 14]));
    assert.ok(paths.every(path => path.length === 9));
    for (const preference of preferences) {
      const expected = preference[0] < preference[2] ? 0 : 14;
      assert.equal(findPath(map, 7, [6, 20], clear, planner, undefined, preference)[1], expected);
      assert.equal(findPath(map, 7, [6, 19], clear, planner, undefined, preference).at(-1), 19);
      const blocked = clear.slice();
      blocked[1] = 1;
      assert.equal(findPath(map, 7, 13, blocked, planner, undefined, preference)[1], 14);
      blocked[15] = 1;
      assert.equal(findPath(map, 7, 13, blocked, planner, undefined, preference), null);
    }
  }
  const buffer = clear.slice();
  buffer[7] = 1;
  for (const preference of preferences) {
    assert.equal(findBufferExit(map, 7, buffer, clear, undefined, preference)[1],
      preference[0] < preference[2] ? 0 : 14);
    const direct = clear.slice();
    direct[0] = 1;
    assert.deepEqual(findBufferExit(map, 7, buffer, direct, undefined, preference), [7, 14]);
  }
});

function corridor(awareness, planner, radius = 4) {
  const width = 8, height = 5;
  const map = { width, height, cellSize: .5, generation: profile, start: { x: 3, z: 2 },
    safeZone: { x: 7, z: 2 }, spawnCells: [19],
    cells: Array.from({ length: width * height }, (_, i) => Math.floor(i / width) === 2 ? route : wall) };
  const fire = map.cells.map(() => ({ state: 'unburned' }));
  const sim = createAgentSimulation(map, { ...AGENT_CONFIG, population: 1, awareness, planner, detectionRadius: radius });
  const step = (amount = .05) => sim.advance(amount, getNavigationHazards({ width, cells: fire }), fire);
  return { sim, fire, step };
}

test('close fire uses existing buffer escape and keeps the legal retreat as related fire changes', () => {
  for (const planner of planners) for (const awareness of ['local', 'global']) {
    const { sim, fire, step } = corridor(awareness, planner);
    function replay() {
      sim.start();
      step(0);
      fire[26].state = 'burning'; // (2,3) nearby, but only buffer at x <= 3
      step(0); // Occupancy is buffered. Move east through the one safe exit.
      const a = sim.agents[0];
      assert.equal(a.fireResponse.encounter.reason, 'buffer-advanced');
      assert.equal(a.target, 20);
      const positions = [];
      for (let i = 0; i < 25; i++) {
        if (i === 2) fire[9].state = 'burning'; // another observation behind the hiker
        step();
        positions.push(a.x);
        assert.ok(a.x >= (positions.at(-2) ?? 3.5));
      }
      assert.equal(a.fireResponse.count, 1);
      return [positions, a.fireResponse.encounter];
    }
    const before = replay();
    sim.reset();
    fire.forEach(cell => { cell.state = 'unburned'; });
    assert.equal(sim.agents[0].fireResponse.encounter, null);
    assert.deepEqual(replay(), before);
  }
});

test('nearby fire off the route, unsensed fire and a nonburning obstruction do not trigger panic', () => {
  const { sim, fire, step } = corridor('local', 'astar', 1.1);
  sim.start();
  step(0);
  const a = sim.agents[0];
  fire[35].state = 'burning'; // Two rows away and does not block the route.
  step(0);
  assert.equal(a.fireResponse.count, 0);
  fire[29].state = 'burning'; // Its buffer reaches the next step, its source is outside sensing.
  step(0);
  assert.equal(a.fireResponse.count, 0);
  fire[29].state = 'unburned';
  step(0);
  fire[20].collapsed = true;
  step(0);
  assert.equal(a.fireResponse.count, 0);
});

test('seed 0 replays a composed turn already in v29 and a raised-arm cue at a later blocked step', () => {
  const map = createHikerReview(0);
  const before = createOriginCollapseReview(0);
  const settings = { ...AGENT_CONFIG, awareness: 'local', embodiedAgents: true };
  const compare = createEvacuationSimulation(before, settings);
  const sim = createEvacuationSimulation(map, settings);
  const cell = (x, z) => z * map.width + x;
  function replay(seconds, checkBaseline = false) {
    assert.ok(sim.select(cell(53, 39)) && sim.start());
    if (checkBaseline) assert.ok(compare.select(cell(53, 39)) && compare.start());
    for (let tick = 1; tick <= Math.round(seconds * 20); tick++) {
      sim.advance(.05);
      if (checkBaseline && tick <= 160) compare.advance(.05);
      if (tick === 160) {
        const agent = sim.agents.agents[2];
        assert.equal(agent.fireResponse.encounter.reacts, false);
        assert.equal(agent.fireResponse.encounter.site, cell(58, 38));
        assert.equal(agent.target, cell(58, 37));
        if (checkBaseline) assert.equal(compare.agents.agents[2].target, agent.target);
      }
    }
    const { encounter, count } = sim.agents.agents[19].fireResponse;
    assert.equal(encounter.reacts, true);
    assert.equal(Math.round(encounter.time * 20), 873);
    assert.equal(encounter.site, cell(36, 58));
    return [encounter, count, sim.agents.agents.map(({ x, z, state }) => [x, z, state])];
  }
  const first = replay(44, true);
  sim.reset();
  assert.equal(sim.agents.counts().waiting, 20);
  assert.ok(sim.agents.agents.every(agent => agent.fireResponse.count === 0));
  assert.deepEqual(replay(44), first);
});
