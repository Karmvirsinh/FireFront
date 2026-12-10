import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera, Vector3 } from 'three';
import { createGeneratedMapV17 as createGeneratedMap } from '../src/world/generation/createGeneratedMap.js';
import { createFireSimulation } from '../src/simulation/createFireSimulation.js';
import { createEvacuationSimulation } from '../src/simulation/createEvacuationSimulation.js';
import { getNavigationHazards } from '../src/simulation/getNavigationHazards.js';
import { bridgeFireContacts } from '../src/simulation/bridgeFireContacts.js';
import { bridgeDesign } from '../src/world/bridgeLayout.js';
import { createAgentSimulation } from '../src/agents/createAgentSimulation.js';
import { findPath } from '../src/agents/findPath.js';
import { getSafeCells } from '../src/world/mapContract.js';
import { sampleTraversalHeight } from '../src/world/terrain.js';
import { createWaterView } from '../src/rendering/createWaterView.js';
import { createLostMarkers } from '../src/rendering/createLostMarkers.js';
import { createGroundPicker } from '../src/rendering/createGroundPicker.js';
import { createTerrainTiles } from '../src/rendering/terrainGeometry.js';

const cell = (terrain, fuelType = 'none', walkable = false) => ({ terrain, fuelType, walkable });
const map = createGeneratedMap(2);
const bridge = map.water.bridges[0];
const step = (sim, seconds) => {
  for (let n = 0; n < Math.round(seconds/.05); n++) sim.advance(.05);
};
function fixture(raised, alternate = false) {
  const width = 9, height = 5, deck = [20,21,22,23,24], level = raised ? 1.2 : .2;
  const cells = Array.from({length:width*height},()=>cell('obstacle'));
  for (const i of deck) cells[i] = cell('bridge','wood',true);
  for (const i of [18,19,25,26]) cells[i] = cell('route','none',true);
  cells[11] = cell('vegetation','grass');
  cells[12] = cell('water');
  const field = y => ({width,height,cornerHeights:Array((width+1)*(height+1)).fill(y)});
  const bed = field(0);
  const surface = field(level);
  // Match the deck at both ends. Keep the bank-side grass below the raised
  // middle span, or level with the first low section in the contact test.
  for (let z=0;z<=height;z++) for(let x=0;x<=width;x++) {
    if (x<=2||x>=7) bed.cornerHeights[z*(width+1)+x] = level;
  }
  if (raised) for (let z=0;z<=height;z++) bed.cornerHeights[z*(width+1)+2] = 0;
  return {width,height,cellSize:.5,cells,elevation:{...bed,surface:bed},
    start:{x:0,z:2},safeZone:{x:8,z:2},spawnCells:[18],
    ...(alternate ? {safeZones:[{x:8,z:2},{x:0,z:2}]} : {}),
    water:{basin:{x:4.5,z:2.4,radius:1.8,level:.06},wetCells:[12,21,22,23],
      bridges:[{axis:'x',banks:[19,25],cells:deck}],trailElevation:{...surface,surface}},
  };
}

test('controlled direct-fire loss makes one marker which drops from deck to water and clears on reset', () => {
  const controlled = fixture(false);
  controlled.spawnCells = [22, 18];
  const sim = createEvacuationSimulation(controlled);
  const water = createWaterView(controlled);
  water.group.updateMatrixWorld(true);
  const view = createLostMarkers(controlled, sim.agents, water.picking.filter(mesh => mesh.name === 'open-water'));
  try {
    view.sync(sim.cells);
    assert.equal(view.group.children.length, 0);
    const agent = sim.agents.agents[0];
    agent.x += .08; // Keep the actual loss position between cell centers.
    assert.ok(sim.select(22) && sim.start());
    assert.equal(agent.state, 'lost');
    view.sync(sim.cells);
    const [marker] = view.group.children;
    assert.equal(marker.name, 'lost-agent-0');
    assert.equal(sim.agents.counts().lost, 1);
    view.sync(sim.cells);
    assert.deepEqual(view.group.children, [marker]);
    assert.equal(marker.position.x, (agent.x - controlled.width / 2) * controlled.cellSize);
    assert.equal(marker.position.z, (agent.z - controlled.height / 2) * controlled.cellSize);
    assert.equal(marker.position.y, .2);
    step(sim, 23);
    assert.equal(sim.cells[22].collapsed, true);
    assert.equal(sim.agents.agents[1].state, 'trapped');
    view.sync(sim.cells);
    assert.deepEqual(view.group.children, [marker]);
    assert.equal(marker.position.y, controlled.water.basin.level);
    assert.equal(sim.agents.counts().lost, 1);
    sim.reset();
    view.sync(sim.cells);
    assert.equal(view.group.children.length, 0);
    assert.equal(sim.agents.counts().lost, 0);
    assert.equal(sim.agents.counts().waiting, 2);
  } finally {
    view.dispose();
    water.dispose();
  }
});

test('seed 2 baseline still crosses an intact bridge with both planners', () => {
  const goals = getSafeCells(map), dry = new Uint8Array(map.cells.length);
  for (const spawn of map.spawnCells) for (const planner of ['astar','dijkstra'])
    assert.ok(findPath(map,spawn,goals,dry,planner));
  for (const planner of ['astar','dijkstra']) {
    const sim = createEvacuationSimulation(map);
    sim.setPlanner(planner);
    sim.setAwareness('local');
    assert.ok(sim.select(49*104+76) && sim.start());
    const histories = sim.agents.agents.map(()=>[]);
    for (let n=0;n<1600&&!sim.outcome;n++) {
      sim.advance(.05);
      for (const a of sim.agents.agents) if (histories[a.id].at(-1)!==a.cell) histories[a.id].push(a.cell);
    }
    const run = [bridge.banks[0],...bridge.cells,bridge.banks[1]];
    assert.ok(histories.some(path=>path.some((_,i)=>run.every((v,j)=>path[i+j]===v)
      || run.every((v,j)=>path[i+run.length-1-j]===v))));
    assert.equal(sim.agents.counts().evacuated,20);
    assert.ok(sim.cells.every((c,i)=>map.cells[i].terrain!=='bridge'||c.state==='unburned'));
  }
});

test('low contact transfers fire along wood; raised profile blocks the same grass edge', () => {
  for (const raised of [false,true]) {
    const map = fixture(raised), bridge = map.water.bridges[0];
    const sim = createEvacuationSimulation(map);
    assert.equal(bridgeDesign(map,bridge),raised?'raised':'low');
    assert.equal(bridgeFireContacts(map).get(20).includes(11),!raised);
    if (raised) sim.setWeather({direction:'south',speedKmh:40,temperatureC:40});
    assert.equal(sim.select(12),false);
    assert.ok(sim.eligible(20));
    assert.ok(sim.select(11) && sim.start());
    step(sim,6);
    assert.equal(sim.cells[20].state,raised?'unburned':'burning');
    assert.equal(sim.cells[21].state,raised?'unburned':'burning');
    assert.equal(sim.cells[12].state,'unburned');
  }
});

test('direct bridge fire loses an occupant once; safe agents trap or use an alternate camp', () => {
  for (const planner of ['astar','dijkstra']) for (const awareness of ['global','local']) {
    const map = fixture(false);
    map.spawnCells = [20,18];
    const sim = createEvacuationSimulation(map);
    sim.setPlanner(planner);
    sim.setAwareness(awareness);
    assert.ok(sim.select(20) && sim.start());
    assert.equal(sim.agents.counts().lost,1);
    step(sim,50);
    assert.equal(sim.agents.counts().lost,1);
    assert.equal(sim.agents.counts().trapped,1);
    assert.equal(sim.agents.agents[1].cell,18);
    assert.equal(sim.cells[20].walkable,false);
    assert.equal(getNavigationHazards(sim)[20],1);
    assert.equal(findPath(map,18,26,sim.hazards,planner),null);

    const alternate = createEvacuationSimulation(fixture(false,true));
    alternate.setPlanner(planner);
    alternate.setAwareness(awareness);
    assert.ok(alternate.select(20) && alternate.start());
    assert.equal(alternate.agents.counts().evacuated,1);
  }
});

test('generated flames remove the real pickable floor, cooling keeps the gap and reset restores it', () => {
  const sim = createEvacuationSimulation(map), view = createWaterView(map);
  const terrain = createTerrainTiles(map);
  const index = bridge.cells.find(i=>map.water.wetCells.includes(i) && i%104===85 && Math.floor(i/104)===23);
  const deck = view.picking.find(m=>m.userData.bridgeCell===index);
  const original = deck.material;
  const x=index%104+.5,z=Math.floor(index/104)+.5;
  const point = new Vector3((x-52)*.5,sampleTraversalHeight(map,x,z),(z-52)*.5);
  const camera = new PerspectiveCamera(35,1,.1,100);
  camera.position.copy(point).add(new Vector3(0,8,0)); camera.lookAt(point);
  const canvas = {getBoundingClientRect:()=>({left:0,top:0,width:800,height:800})};
  view.group.updateMatrixWorld(true);
  const pick = createGroundPicker(camera,canvas,map,terrain,view.picking);
  const sync = () => {for (const i of sim.fire.takeChanges()) view.sync(i,sim.cells[i]);};
  try {
    assert.equal(pick(400,400),index);
    assert.ok(sim.select(19*104+86) && sim.start());
    step(sim,11); sync();
    assert.equal(sim.cells[index].state,'burning');
    assert.notEqual(deck.material,original);
    step(sim,35); sync();
    assert.equal(sim.cells[index].state,'burned-cool');
    assert.equal(deck.visible,false);
    assert.equal(pick(400,400),null);
    assert.equal(sim.eligible(index),false);
    assert.equal(sim.hazards[index],1);
    sim.reset(); sync();
    assert.equal(deck.visible,true);
    assert.equal(deck.material,original);
    assert.equal(pick(400,400),index);
    assert.equal(sim.eligible(index),true);
    assert.equal(sim.agents.counts().waiting,20);
  } finally { view.dispose(); pick.dispose(); terrain.geometry.dispose(); terrain.material.dispose(); }
});

test('the raised fixture uses rails and piers; the low one uses the same-scale modular floors', () => {
  for (const raised of [false,true]) {
    const map=fixture(raised), view=createWaterView(map);
    try {
      assert.equal(view.picking.filter(m=>m.name==='bridge-deck').length,5);
      assert.equal(Boolean(view.group.getObjectByName('bridge-rail')),raised);
      assert.equal(Boolean(view.group.getObjectByName('bridge-support')),raised);
      assert.ok(view.group.getObjectByName('bridge-stringer'));
    } finally { view.dispose(); }
  }
});


test('local agents with stale plans cannot step onto missing deck even beyond sensing range', () => {
  const map = fixture(false);
  const agents = createAgentSimulation(map,{population:1,speedCellsPerSecond:1.5,awareness:'local',detectionRadius:.1});
  const fire = map.cells.map(()=>({state:'unburned'}));
  const unsafe = new Uint8Array(map.cells.length);
  agents.start();
  agents.advance(0,unsafe,fire);
  assert.ok([agents.agents[0].target,...agents.agents[0].path].includes(20));
  fire[20] = {state:'burned-cool',collapsed:true};
  unsafe[20] = 1;
  for (let n=0;n<100;n++) {
    agents.advance(.05,unsafe,fire);
    assert.notEqual(agents.agents[0].cell,20);
  }
  assert.equal(agents.agents[0].observedUnsafe[20],1);
  assert.equal(agents.counts().trapped,1);
});


test('surface fire cannot jump a single missing bridge section', () => {
  const fire = createFireSimulation(fixture(false));
  fire.setWeather({direction:'east',speedKmh:40,temperatureC:40});
  Object.assign(fire.cells[21], {collapsed:true, walkable:false, state:'burned-cool', fuel:0});
  assert.ok(fire.select(20) && fire.start());
  step(fire,30);
  assert.equal(fire.cells[21].state,'burned-cool');
  assert.equal(fire.cells[22].state,'unburned');
});
