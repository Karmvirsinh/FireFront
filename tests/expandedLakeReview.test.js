import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { AGENT_CONFIG } from '../src/agents/agentConfig.js';
import { findPath } from '../src/agents/findPath.js';
import { createEvacuationSimulation } from '../src/simulation/createEvacuationSimulation.js';
import { getNavigationHazards } from '../src/simulation/getNavigationHazards.js';
import { getSafeCells } from '../src/world/mapContract.js';
import { createLakeReview, createSummitReview } from '../src/world/generation/createTreadReview.js';
import { decodeGaeaHeight, GAEA_HEIGHT_ASSET } from '../src/world/generation/gaeaSummit.js';
import { validateGeneratedMap } from '../src/world/generation/validateGeneratedMap.js';

const asset = await readFile(new URL('../public/' + GAEA_HEIGHT_ASSET, import.meta.url));
const samples = decodeGaeaHeight(Uint8Array.from(asset).buffer);
const lake = createLakeReview(13, samples);
const deck = lake.water.bridges[0];

test('v34 reserves a short lake crossing and validates all twenty initial routes', () => {
  assert.equal(lake.generation.lakeReview.size, 'large');
  assert.ok(lake.water.wetCells.length > 600);
  assert.ok(deck.cells.length <= 11);
  assert.deepEqual(createLakeReview(13, samples), lake);
  assert.equal(validateGeneratedMap(lake), lake);
  assert.equal(lake.spawnCells.length, 20);
  assert.equal(lake.camps.length, 2);
  const wet = new Set(lake.water.wetCells);
  assert.ok(lake.camps.every(camp => camp.setbackCells.every(i => !wet.has(i))));
  const dry = new Uint8Array(lake.cells.length);
  const goals = getSafeCells(lake);
  const start = lake.origins[0].egress.entrance;
  const sim = createEvacuationSimulation(lake);
  const water = lake.water.wetCells.find(i => !deck.cells.includes(i));
  assert.equal(sim.eligible(water), false);
  const collapsed = getNavigationHazards({width: lake.width, cells: sim.cells.map((c, i) =>
    deck.cells.includes(i) ? {...c, collapsed: true} : c)});
  for (const planner of ['astar', 'dijkstra']) {
    for (const spawn of lake.spawnCells) assert.ok(findPath(lake, spawn, goals, dry, planner));
    assert.ok(findPath(lake, start, goals, dry, planner).some(i => deck.cells.includes(i)));
    assert.equal(findPath(lake, start, goals, collapsed, planner), null);
    assert.equal(findPath(lake, water, goals, dry, planner), null);
  }
});

test('both planners move a real agent between the two banks during a seed 13 fire', () => {
  for (const planner of ['astar', 'dijkstra']) {
    const sim = createEvacuationSimulation(lake, {...AGENT_CONFIG, awareness: 'local', planner, embodiedAgents: true});
    assert.ok(sim.select(132 * lake.width) && sim.start());
    const history = [];
    const agent = sim.agents.agents[0];
    for (let i = 0; i < 400; i++) {
      sim.advance(.05);
      if (history.at(-1) !== agent.cell) history.push(agent.cell);
    }
    const run = [deck.banks[1], ...deck.cells.toReversed(), deck.banks[0]];
    assert.ok(history.some((_, i) => run.every((cell, offset) => history[i + offset] === cell)));
    sim.reset();
    assert.equal(sim.agents.counts().waiting, 20);
  }
});

test('v34 retains ponds and the known river inlet while adding a different lake shoreline', () => {
  assert.equal(createLakeReview(4, samples).generation.lakeReview.size, 'pond');
  const arms = createLakeReview(18, samples);
  assert.equal(arms.water.basin.kind, 'broad-armed');
  assert.equal(arms.water.bridges.length, 0);
  assert.ok(arms.water.wetCells.length > 400);
  const inlet = createLakeReview(16, samples);
  assert.equal(inlet.generation.waterLayout.actual, 'lake-inlet');
  assert.deepEqual(inlet.water, createSummitReview(16, samples).water);
});
