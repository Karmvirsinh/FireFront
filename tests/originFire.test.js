import assert from 'node:assert/strict';
import test from 'node:test';
import { AGENT_CONFIG } from '../src/agents/agentConfig.js';
import { findPath } from '../src/agents/findPath.js';
import { createBuildingView } from '../src/rendering/createBuildingView.js';
import { createLostMarkers } from '../src/rendering/createLostMarkers.js';
import { createEvacuationSimulation } from '../src/simulation/createEvacuationSimulation.js';
import { createFireSimulation, isTransientFire } from '../src/simulation/createFireSimulation.js';
import { getNavigationHazards } from '../src/simulation/getNavigationHazards.js';
import { originFireEdges } from '../src/simulation/originFire.js';
import { getSafeCells } from '../src/world/mapContract.js';
import { createOriginFireReview, createOriginReview } from '../src/world/generation/createTreadReview.js';

const calmLocal = { ...AGENT_CONFIG, awareness: 'local', embodiedAgents: true };
const advance = (sim, ticks) => { for (let i = 0; i < ticks; i++) sim.advance(.05); };
const natural = createOriginFireReview(2);

test('v27 derives a mixed kit roster without changing v26 ground or interior assignments', () => {
  const baseline = createOriginReview(2);
  assert.deepEqual(natural, createOriginFireReview(2));
  for (const key of ['origins', 'camps', 'spawnCells', 'cells', 'pathNetwork', 'elevation', 'water'])
    assert.deepEqual(natural[key], baseline[key], key);
  assert.ok(baseline.buildings.every(b => b.nonburnable && !b.burnableOrigin));
  for (const seed of [0, 1, 2, 3, 4, 5]) {
    const map = seed === 2 ? natural : createOriginFireReview(seed);
    const buildings = map.buildings.filter(b => b.burnableOrigin);
    assert.equal(new Set(buildings.map(b => b.modular.kit)).size, 2);
    assert.equal(new Set(buildings.map(b => b.modular.design)).size, map.origins.length);
    assert.ok(buildings.some(b => originFireEdges(map, b).length > 0));
    assert.ok(map.buildings.filter(b => b.kind === 'safe').every(b => b.nonburnable && !b.burnableOrigin));
    assert.equal(map.origins.reduce((sum, o) => sum + o.occupants, 0), 20);
    for (const i of map.spawnCells) assert.ok(findPath(map, i, getSafeCells(map), new Uint8Array(map.cells.length)));
  }
});

test('seed 2 naturally lights the lodge; survivors reach camp, ruins stay hot and reset clears losses', () => {
  const map = natural, origin = map.origins[0], building = map.buildings.find(b => b.id === origin.id);
  const sim = createEvacuationSimulation(map, calmLocal), site = building.cells[0], source = 64 * map.width + 91;
  const markers = createLostMarkers(map, sim.agents);
  const start = sim.agents.agents.map(a => [a.id, a.originId, a.x, a.z]);
  try {
    assert.ok(originFireEdges(map, building).some(e => e.source === source));
    assert.equal(sim.eligible(site), false);
    assert.ok(sim.select(source) && sim.start());
    advance(sim, 39);
    assert.equal(sim.cells[site].state, 'unburned');
    advance(sim, 1);
    assert.equal(sim.cells[site].state, 'burning');
    assert.equal(sim.agents.counts().lost, 0);
    advance(sim, 119);
    assert.equal(sim.cells[site].state, 'burning');
    const cleared = sim.agents.agents.filter(a => a.originId === origin.id && !a.originExit);
    assert.ok(cleared.length > 0);
    advance(sim, 1);
    assert.ok(building.cells.every(i => sim.cells[i].persistentHeat && sim.hazards[i] && !sim.cells[i].walkable));
    assert.ok(cleared.every(a => a.state !== 'lost'));
    const lost = sim.agents.agents.filter(a => a.state === 'lost');
    assert.equal(lost.length, 2);
    assert.ok(lost.every(a => a.originId === origin.id && !a.originExit));
    markers.sync(sim.cells);
    markers.sync(sim.cells);
    assert.deepEqual(markers.group.children.map(marker => marker.name), lost.map(agent => 'lost-agent-' + agent.id));
    for (let tick = 0; tick < 10000 && (!sim.outcome || sim.cells.some(isTransientFire)); tick++)
      sim.advance(.05);
    assert.equal(sim.outcome.kind, 'terminal');
    assert.deepEqual(sim.outcome.counts, { waiting: 0, evacuating: 0, trapped: 0, evacuated: 18, lost: 2 });
    assert.equal(sim.cells[site].state, 'burned-hot');
    assert.equal(sim.cells.some(isTransientFire), false);
    const settled = sim.time;
    advance(sim, 100);
    assert.equal(sim.time, settled);
    assert.equal(sim.agents.counts().lost, 2);
    markers.sync(sim.cells);
    assert.equal(markers.group.children.length, 2);
    sim.reset();
    markers.sync(sim.cells);
    assert.equal(markers.group.children.length, 0);
    assert.equal(sim.cells[site].state, 'unburned');
    assert.equal(sim.hazards[site], 0);
    assert.equal(sim.agents.counts().waiting, 20);
    assert.deepEqual(sim.agents.agents.map(a => [a.id, a.originId, a.x, a.z]), start);
  } finally { markers.dispose(); }
});

function fixture(kind = 'vegetation', isolated = false) {
  const width = 12, height = 12, index = (x, z) => z * width + x;
  const cells = Array.from({ length: width * height }, () => ({ terrain: 'clearing', fuelType: 'none', walkable: true }));
  const occupied = [3, 4, 5].flatMap(x => [2, 3, 4].map(z => index(x, z)));
  const entrance = index(4, 1);
  for (const i of occupied) cells[i] = { terrain: 'building', fuelType: 'none', walkable: false };
  function fuel(x, z) { cells[index(x,z)] = { terrain: 'vegetation', fuelType: 'grass', walkable: false }; }
  fuel(2, 3);
  fuel(4, 0);
  if (kind !== 'vegetation') {
    cells[index(2, 3)] = { terrain: kind, fuelType: 'none', walkable: false };
    fuel(1, 3);
  }
  const egress = { entrance, threshold: { x: 4.5, z: 2 }, dx: 0, dz: 1, floorY: .035 };
  const map = {
    width, height, cellSize: .5, cells,
    start: { x: 4, z: 1 }, safeZone: { x: 10, z: 10 },
    spawnCells: [entrance, index(5, 1)], origins: [{ id: 'origin-1', spawnCells: [entrance], egress }],
    buildings: [{ id: 'origin-1', kind: 'origin', cells: occupied, entrance, dx: 0, dz: 1, baseY: .035,
      burnableOrigin: true, modular: { design: 'cabin', kit: 'mini-forest', threshold: egress.threshold, floors: 1,
        width: 3, depth: 3, foundation: .1, palette: 0 } }],
  };
  if (isolated) {
    const allowedCells = cells.map((_, i) => i === entrance || i === index(5,1) || i === index(10,10));
    map.navigation = { allowedCells, mode: 'path-first' };
  }
  return { map, index, entrance, occupied };
}

test('controlled retreat and contact: footprint interior burns, exact sill and exterior stay clear', () => {
  for (const awareness of ['global', 'local']) for (const ruined of [false, true]) {
    const { map, index, entrance } = fixture('vegetation', true);
    const sim = createEvacuationSimulation(map, { ...AGENT_CONFIG, population: 2, awareness });
    assert.ok(sim.select(index(2, 3)) && sim.start());
    advance(sim, ruined ? 500 : 41);
    const actor = sim.agents.agents[1];
    Object.assign(actor, { x: 4.5, z: 2, cell: entrance, state: 'trapped' });
    assert.equal(getNavigationHazards(sim.fire)[entrance], 0);
    sim.agents.advance(0, sim.hazards, sim.cells);
    assert.notEqual(actor.state, 'lost');
    if (awareness === 'local' && ruined) assert.ok(actor.knownCollapsed.has(index(4, 2)));
    // An injected retreat position represents physical contact without changing
    // the actual graph, which continues to keep intact and ruined walls blocked.
    Object.assign(actor, { x: 4.5, z: 2.01, cell: entrance });
    sim.agents.advance(0, sim.hazards, sim.cells);
    assert.equal(actor.state, 'lost');
    const lost = sim.agents.counts().lost;
    sim.agents.advance(0, sim.hazards, sim.cells);
    assert.equal(sim.agents.counts().lost, lost);
    if (ruined) assert.equal(sim.outcome?.kind, 'unreachable');
  }
});

test('controlled wall edges reject bare gaps, water and a recessed front entrance', () => {
  for (const kind of ['clearing','water','vegetation']) {
    const { map, index, occupied } = fixture(kind);
    const fire = createFireSimulation(map);
    assert.ok(fire.select(index(kind === 'vegetation' ? 4 : 1, kind === 'vegetation' ? 0 : 3)) && fire.start());
    advance(fire, 500);
    assert.ok(occupied.every(i => fire.cells[i].state === 'unburned'));
  }
});

test('the origin render switches from structure to flames to ruins and restores on reset', () => {
  const { map, occupied } = fixture();
  // The fixture exercises the actual state binding with a v26 geometry
  // fallback, so the unit test needs neither a browser nor asset fetching.
  delete map.buildings[0].modular.kit;
  const view = createBuildingView(map);
  try {
    const intact = view.group.getObjectByName('origin-intact');
    const flames = view.group.getObjectByName('origin-flames');
    const ruins = view.group.getObjectByName('origin-ruins');
    assert.ok(intact.visible && !flames.visible && !ruins.visible);
    view.sync(occupied[0], { state: 'burning', persistentHeat: false });
    assert.ok(intact.visible && flames.visible && !ruins.visible);
    view.sync(occupied[0], { state: 'burned-hot', persistentHeat: true });
    assert.ok(!intact.visible && !flames.visible && ruins.visible);
    view.sync(occupied[0], { state: 'unburned', persistentHeat: false });
    assert.ok(intact.visible && !flames.visible && !ruins.visible);
  } finally { view.dispose(); }
});
