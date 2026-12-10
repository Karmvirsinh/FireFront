import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera, Raycaster, Vector3 } from 'three';
import { createGeneratedMapV20 as createGeneratedMap, createGeneratedMapV17, createGeneratedMapV18, createGeneratedMapV19 } from '../src/world/generation/createGeneratedMap.js';
import { validateGeneratedMap } from '../src/world/generation/validateGeneratedMap.js';
import { validateTrailTerrain } from '../src/world/generation/trailTerrain.js';
import { getSafeCells } from '../src/world/mapContract.js';
import { findPath } from '../src/agents/findPath.js';
import { createEvacuationSimulation } from '../src/simulation/createEvacuationSimulation.js';
import { bridgeFireContacts } from '../src/simulation/bridgeFireContacts.js';
import { createFireSimulation } from '../src/simulation/createFireSimulation.js';
import { createWaterView } from '../src/rendering/createWaterView.js';
import { sampleTraversalHeight } from '../src/world/terrain.js';
import { createTerrainTiles } from '../src/rendering/terrainGeometry.js';
import { createGroundPicker } from '../src/rendering/createGroundPicker.js';

const map = createGeneratedMap(42);
const river = map.water.river;
const bridge = map.water.bridges[0];
const open = map.water.wetCells.filter(i=>map.cells[i].terrain==='water');

test('seed 42 reproducibly winds downhill to a boundary outlet and protects camps and dry trails', () => {
  assert.deepEqual(createGeneratedMap(42),map);
  const reviewed=createGeneratedMapV18(42), beforeApproaches=createGeneratedMapV19(42);
  assert.equal(map.generation.version,'forest-rivers-v20');
  assert.deepEqual(map.water.river,reviewed.water.river);
  assert.deepEqual(map.water.wetCells,reviewed.water.wetCells);
  assert.deepEqual(map.elevation,reviewed.elevation);
  assert.deepEqual(map.navigation,reviewed.navigation);
  assert.deepEqual(beforeApproaches.water,reviewed.water);
  assert.deepEqual(map.cells.flatMap((cell,i)=>cell.terrain!==reviewed.cells[i].terrain?[i]:[]),
    [48*104+62,48*104+68]);
  assert.equal(validateGeneratedMap(map),map);
  assert.equal(map.spawnCells.length,20);
  const points=river.points, outlet=points.at(-1);
  assert.ok(points.length>=45);
  assert.ok([0,104].includes(outlet[river.axis]));
  const side = river.axis==='x'?'z':'x';
  assert.ok(Math.max(...points.map(p=>p[side]))-Math.min(...points.map(p=>p[side]))>=5);
  assert.ok(Math.max(...points.map(p=>p.radius))-Math.min(...points.map(p=>p.radius))>.6);
  assert.ok(points.slice(1).every((p,i)=>p.level<points[i].level));
  for(const camp of map.camps) for(const i of [...camp.clearingCells,...camp.setbackCells,...camp.connectionCells]) {
    assert.ok(!map.water.wetCells.includes(i));
    assert.equal(map.cells[i].fuelType,'none');
  }
  assert.doesNotThrow(()=>validateTrailTerrain(map));
  const seen = new Set([open[0]]), queue=[open[0]], wet=new Set(map.water.wetCells);
  for(let h=0;h<queue.length;h++) for(const j of [queue[h]-104,queue[h]+104,queue[h]-1,queue[h]+1]) {
    if(wet.has(j)&&!seen.has(j)){seen.add(j);queue.push(j);}
  }
  assert.equal(seen.size,wet.size);
});

test('water is continuous along the rendered channel and water picking rejects ignition', () => {
  const view=createWaterView(map),ground=createTerrainTiles(map);
  const pickerCamera=new PerspectiveCamera(40,1,.1,100);
  const pick=createGroundPicker(pickerCamera,{getBoundingClientRect:()=>({left:0,top:0,width:600,height:600})},map,ground,view.picking);
  const water=view.picking.find(m=>m.name==='open-water'), ray=new Raycaster();
  view.group.updateMatrixWorld(true);
  const world=(x,z,y)=>new Vector3((x-52)*.5,y,(z-52)*.5);
  const fire=createFireSimulation(map);
  const safe=new Uint8Array(map.cells.length);
  try {
    for(const p of river.points.slice(0,-1)){
      ray.set(world(p.x,p.z,p.level+5),new Vector3(0,-1,0));
      assert.ok(ray.intersectObject(water,false).length,'river center stays visibly wet through the crossing');
      const i=Math.floor(p.z)*104+Math.floor(p.x);
      if(map.cells[i].terrain==='bridge')continue;
      const point=world(p.x,p.z,p.level);
      pickerCamera.position.copy(point).add(new Vector3(1,5,1));
      pickerCamera.lookAt(point);
      assert.equal(pick(300,300),i);
      assert.equal(fire.eligible(i),false);
      assert.equal(findPath(map,i,getSafeCells(map),safe),null);
    }
    const grass={terrain:'vegetation',fuelType:'grass',walkable:true};
    const isolated=createFireSimulation({width:3,cells:[grass,map.cells[open[0]],grass]});
    assert.ok(isolated.select(0)&&isolated.start());
    for(let n=0;n<800;n++)isolated.advance(.05);
    assert.equal(isolated.cells[2].state,'unburned');
  } finally {
    pick.dispose();view.dispose();ground.geometry.dispose();ground.material.dispose();
  }
});

test('both planners use the wooden river crossing from bank to bank and reset to 20 waiting', () => {
  assert.deepEqual(bridge.banks,[48*104+61,48*104+69]);
  const goals=getSafeCells(map), safe=new Uint8Array(map.cells.length);
  for(const planner of ['astar','dijkstra']) {
    for(const spawn of map.spawnCells) {
      const path=findPath(map,spawn,goals,safe,planner);
      assert.ok(path?.every(i=>map.cells[i].terrain!=='water'));
    }
    const sim=createEvacuationSimulation(map);
    sim.setAwareness('local');sim.setPlanner(planner);
    assert.equal(sim.select(open[0]),false);
    assert.ok(sim.select(94*104+32)&&sim.start());
    const histories=sim.agents.agents.map(()=>[]);
    const run=[bridge.banks[0],...bridge.cells,bridge.banks[1]];
    let crossed;
    for(let step=0;step<2800&&!sim.outcome;step++){
      sim.advance(.05);
      for(const agent of sim.agents.agents){
        const history=histories[agent.id];
        assert.notEqual(map.cells[agent.cell].terrain,'water');
        if(history.at(-1)===agent.cell)continue;
        history.push(agent.cell);
        if(crossed===undefined&&history.length>=run.length
          && (run.every((i,n)=>history[history.length-run.length+n]===i)
            || run.every((i,n)=>history[history.length-1-n]===i)))crossed=sim.time;
      }
    }
    assert.ok(Math.abs(crossed-63.7)<1e-6);
    assert.equal(sim.agents.counts().evacuated,20);
    sim.reset();
    assert.equal(sim.agents.counts().waiting,20);
    assert.ok(bridge.cells.every(i=>sim.eligible(i)));
  }
});

test('accepted seed 2 pond replay remains available under v17', () => {
  const pond=createGeneratedMapV17(2);
  assert.equal(pond.generation.version,'forest-wooden-crossings-v17');
  assert.ok(pond.water.basin);
  assert.deepEqual(pond.water.bridges[0].banks,[18*104+85,32*104+85]);
  assert.equal(pond.cells[49*104+76].fuelType,'grass');
});


test('v20 keeps both pond and dry profiles available', () => {
  assert.ok(createGeneratedMap(10).water.basin);
  const dry=createGeneratedMap(63);
  assert.equal(dry.water,undefined);
  assert.equal(validateGeneratedMap(dry),dry);
});


test('seed 22 bank vegetation burns the river deck using the ordinary contact rule', () => {
  const map = createGeneratedMap(22), fire = createFireSimulation(map);
  const ignition=45*104+66, section=45*104+67;
  assert.equal(map.cells[ignition].fuelType,'forest');
  assert.equal(map.cells[section].terrain,'bridge');
  assert.ok(bridgeFireContacts(map).get(section).includes(ignition));
  assert.ok(fire.select(ignition)&&fire.start());
  for(let n=0;n<40;n++)fire.advance(.05);
  assert.equal(fire.cells[section].state,'burning');
  for(let n=40;n<400;n++)fire.advance(.05);
  assert.equal(fire.cells[section].collapsed,true);
});


test('a narrow crossing retry recovers seed 23 while preserving all spawn routes', () => {
  assert.ok(createGeneratedMapV18(23).water.basin);
  const map = createGeneratedMap(23);
  assert.ok(map.water.river);
  assert.ok(map.water.bridges.length > 0);
  assert.ok(map.water.river.points.some(p => p.radius <= 1.15 + 1e-9));
  assert.equal(validateGeneratedMap(map),map);
  assert.doesNotThrow(()=>validateTrailTerrain(map));
  const goals=getSafeCells(map), clear=new Uint8Array(map.cells.length);
  assert.equal(map.spawnCells.length,20);
  for(const spawn of map.spawnCells) for(const planner of ['astar','dijkstra'])
    assert.ok(findPath(map,spawn,goals,clear,planner));
});


test('seed 42 gains at most one wooden approach per bank that burns and resets with the deck', () => {
  for (const [x,z,deckZ] of [[62,47,48],[68,49,48]]) {
    const sim = createEvacuationSimulation(map);
    const view = createWaterView(map);
    const approach = deckZ*104+x, ignition=z*104+x;
    const deck = view.picking.find(mesh=>mesh.userData.bridgeCell===approach);
    const changed = () => {
      for(const i of sim.fire.takeChanges()) view.sync(i,sim.cells[i]);
    };
    try {
      assert.ok(deck?.visible);
      const center = new Vector3((x+.5-52)*.5,10,(deckZ+.5-52)*.5);
      const ray = new Raycaster(center,new Vector3(0,-1,0));
      view.group.updateMatrixWorld(true);
      const hit = ray.intersectObject(deck,false)[0];
      assert.ok(Math.abs(hit.point.y-sampleTraversalHeight(map,x+.5,deckZ+.5))<1e-6);
      assert.ok(bridgeFireContacts(map).get(approach).includes(ignition));
      assert.ok(sim.select(ignition)&&sim.start());
      for(let n=0;n<40;n++) sim.advance(.05);
      assert.equal(sim.cells[approach].state,'burning');
      assert.equal(sim.hazards[approach],1);
      for(let n=40;n<560;n++) sim.advance(.05);
      changed();
      assert.equal(sim.cells[approach].state,'burned-cool');
      assert.equal(sim.hazards[approach],1);
      assert.equal(deck.visible,false);
      sim.reset();
      changed();
      assert.equal(deck.visible,true);
      assert.equal(sim.cells[approach].state,'unburned');
      assert.equal(sim.hazards[approach],0);
      assert.equal(sim.agents.counts().waiting,20);
    } finally { view.dispose(); }
  }
});
