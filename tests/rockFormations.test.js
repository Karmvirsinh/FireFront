import assert from 'node:assert/strict';
import test from 'node:test';
import { findPath } from '../src/agents/findPath.js';
import { AGENT_CONFIG } from '../src/agents/agentConfig.js';
import { createEvacuationSimulation } from '../src/simulation/createEvacuationSimulation.js';
import { getSafeCells } from '../src/world/mapContract.js';
import { createFormationReview, createRockReview } from '../src/world/generation/createTreadReview.js';
import { rockGrade } from '../src/world/generation/rockContact.js';

const baseline = createRockReview(1);
const replay = createFormationReview(1);

test('formations replay deterministically and leave gentle stone pockets', () => {
  assert.deepEqual(replay, createFormationReview(1));
  for (const [x, z] of [[99.8, 60.6], [95.5, 54.8]]) {
    const nearby = p => !p.role && Math.hypot(p.x - x, p.z - z) < 3;
    assert.ok(replay.rockPlacements.filter(nearby).length < baseline.rockPlacements.filter(nearby).length);
  }
  const kept = new Set(replay.rockPlacements.filter(p => !p.role).map(p => JSON.stringify(p)));
  const gentle = baseline.rockPlacements.filter(p => p.width <= .52 && Math.hypot(...rockGrade(baseline, p.x, p.z, .36)) < .41);
  assert.ok(gentle.filter(p => kept.has(JSON.stringify(p))).length >= .8 * gentle.length);
  assert.ok(replay.rockPlacements.some(p => p.role === 'outcrop' && p.dimensions[1] > .49 && p.cells.length > 4));
  assert.ok(replay.rockPlacements.some(p => p.role === 'boulder' && p.dimensions[1] > .49 && p.cells.length > 4));
});

test('large rock footprints stay off access, camps, water and fuel and preserve every spawn route', () => {
  for (const seed of [0, 1, 2, 3, 4, 5]) {
    const before = seed === 1 ? baseline : createRockReview(seed);
    const after = seed === 1 ? replay : createFormationReview(seed);
    for (const key of ['elevation', 'water', 'pathNetwork', 'navigation', 'camps', 'buildings', 'spawnCells']) {
      assert.deepEqual(after[key], before[key], key);
    }
    assert.ok(after.cells.every((c, i) => c.fuelType === before.cells[i].fuelType));
    const excluded = new Set([
      ...after.camps.flatMap(c => [...c.clearingCells, ...c.setbackCells]),
      ...(after.water?.wetCells ?? []),
      ...(after.water?.bridges.flatMap(b => [...b.cells, ...b.banks]) ?? []),
    ]);
    const claimed = new Set();
    for (const rock of after.rockPlacements.filter(p => p.blocker)) for (const i of rock.cells) {
      assert.ok(!excluded.has(i) && !after.navigation.allowedCells[i] && !claimed.has(i));
      assert.equal(after.cells[i].terrain, 'obstacle');
      assert.equal(after.cells[i].walkable, false);
      claimed.add(i);
    }
    assert.equal(after.cells.filter(c => c.terrain === 'obstacle').length, claimed.size);
    const unsafe = new Uint8Array(after.cells.length);
    assert.equal(after.spawnCells.length, 20);
    for (const cell of after.spawnCells) assert.ok(findPath(after, cell, getSafeCells(after), unsafe));
  }
});

test('seed 1 preserves the timed bridge replay for both planners', () => {
  const bridge = replay.water.bridges[0];
  for (const planner of ['astar', 'dijkstra']) {
    const options = { ...AGENT_CONFIG, awareness: 'local', embodiedAgents: true, planner };
    const before = createEvacuationSimulation(baseline, options);
    const after = createEvacuationSimulation(replay, options);
    for (const sim of [before, after]) assert.ok(sim.select(30) && sim.start());
    const entries = new Map(), decks = new Set();
    let crossing;
    for (let tick = 1; tick <= 450; tick++) {
      before.advance(.05);
      after.advance(.05);
      const positions = sim => sim.agents.agents.map(a => [a.cell, a.x, a.z, a.state]);
      assert.deepEqual(positions(after), positions(before));
      for (const a of after.agents.agents) {
        if (bridge.cells.includes(a.cell)) decks.add(a.id);
        if (!bridge.banks.includes(a.cell)) continue;
        if (!entries.has(a.id)) entries.set(a.id, a.cell);
        else if (decks.has(a.id) && a.cell !== entries.get(a.id)) crossing ??= tick * .05;
      }
    }
    assert.ok(crossing, planner);
    if (planner === 'astar') assert.equal(crossing, 16.5);
  }
});
