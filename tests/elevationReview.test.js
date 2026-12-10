import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { createFlexibleGraph } from '../src/agents/createFlexibleGraph.js';
import { findPath, neighbors } from '../src/agents/findPath.js';
import { getSafeCells } from '../src/world/mapContract.js';
import { sampleTraversalHeight, terrainTravelGrade } from '../src/world/terrain.js';
import { createElevationReview, createOriginalGaeaReview, loadOriginalGaeaAsset } from '../src/world/generation/createTreadReview.js';
import { mountainLimit, mountainTrailGrade, validateTrailTerrain } from '../src/world/generation/trailTerrain.js';
import { createEvacuationSimulation } from '../src/simulation/createEvacuationSimulation.js';
import { AGENT_CONFIG } from '../src/agents/agentConfig.js';
import { visibleSurvivorCamp } from '../src/ui/createSurvivorBubbles.js';

const read = async path => Uint8Array.from(await readFile(new URL('../public/' + path,import.meta.url))).buffer;
const build = async seed => createElevationReview(seed,await loadOriginalGaeaAsset(seed,read));

test('directional tread samples fine mesh breaks and checks a diagonal actually walked', () => {
  const gradient = Math.tan(40 * Math.PI / 180);
  const map = {width:1,height:1,cellSize:1,elevation:{cornerHeights:[0,gradient,gradient,gradient*2]}};
  assert.ok(terrainTravelGrade(map,{x:.1,z:.5},{x:.9,z:.5}) <= mountainLimit);
  assert.ok(terrainTravelGrade(map,{x:.1,z:.1},{x:.9,z:.9}) > mountainLimit);
  const ridge = [0,0,.18,0,0];
  map.elevation.surface = {width:4,height:4,cellSize:.25,
    cornerHeights:[...ridge,...ridge,...ridge,...ridge,...ridge].map((v,i)=>i%5===2?v*2:v)};
  assert.ok(terrainTravelGrade(map,{x:.1,z:.5},{x:.9,z:.5}) > mountainLimit);
});

test('both graphs follow drawn cardinal connections and block a touching steep switchback', () => {
  const gradient = Math.tan(40*Math.PI/180);
  const row = [0,0,gradient*.5,gradient*.5];
  const route = {terrain:'route',fuelType:'none',walkable:true};
  const map = {width:3,height:2,cellSize:.5,cells:Array(6).fill(route),
    navigation:{mode:'path-first',allowedCells:[true,true,true,false,false,false],mountainLinks:{1:[0,2]}},
    pathNetwork:{treadLines:[[0,1,2]]},elevation:{cornerHeights:[...row,...row,...row]}};
  validateTrailTerrain(map);
  const graph=createFlexibleGraph(map).withBrush(new Uint8Array(6)), clear=new Uint8Array(6);
  for (const planner of ['astar','dijkstra']) for(const mode of [undefined,graph])
    assert.deepEqual(findPath(map,0,2,clear,planner,mode),[0,1,2]);

  // A nearby permitted piece does not link across the turn.
  map.navigation.allowedCells[4]=true;
  assert.deepEqual(neighbors(map,1),[2,0]);
  assert.equal(createFlexibleGraph(map).withBrush(clear).allowsEdge(1,4),false);
  map.navigation.allowedCells[4]=false;
  map.pathNetwork.treadLines=[[0,1]];
  assert.throws(()=>validateTrailTerrain(map),/Invalid mountain trail/);
});

function checkInitialRoutes(map) {
  validateTrailTerrain(map);
  const goals=getSafeCells(map), clear=new Uint8Array(map.cells.length);
  const flexible=createFlexibleGraph(map).withBrush(clear);
  assert.equal(map.spawnCells.length,20);
  for(const graph of [undefined,flexible]) for(const i of map.spawnCells) {
    const a=findPath(map,i,goals,clear,'astar',graph);
    const d=findPath(map,i,goals,clear,'dijkstra',graph);
    assert.ok(a&&d);
    assert.equal(a.length,d.length);
  }
}

test('unselected seeds 0â€“11 retain all 20 starting routes under both policies and planners', async () => {
  for(let seed=0;seed<12;seed++) checkInitialRoutes(await build(seed));
});

test('v41 uses a drawn mountain tread, with legal approaches at both ends', async () => {
  const map=await build(23), links=map.navigation.mountainLinks;
  assert.ok(Object.keys(links).length>10);
  const grades=Object.entries(links).flatMap(([i,adj])=>adj.map(j=>mountainTrailGrade(map,Number(i),j)));
  assert.ok(Math.max(...grades)>Math.tan(Math.PI/9) && Math.max(...grades)<=mountainLimit);
  checkInitialRoutes(map);
  const sim=createEvacuationSimulation(map,{...AGENT_CONFIG,embodiedAgents:true});
  assert.ok(sim.select(56) && sim.start());
  const agent=sim.agents.agents[0];
  let crossed=false;
  for(let tick=0;tick<1400 && agent.state!=='evacuated';tick++){
    const previous={x:agent.x,z:agent.z}, index=agent.cell;
    sim.advance(.05);
    if(!links[index] && !links[agent.cell])continue;
    crossed=true;
    assert.ok(terrainTravelGrade(map,previous,agent)<=mountainLimit);
  }
  assert.ok(crossed && visibleSurvivorCamp(map, agent) === map.camps[0]);
});

test('seed 2851 regenerates deterministically and quiet seed 4 retains the v40 layout', async () => {
  const map=await build(2851);
  assert.deepEqual(map,await build(2851));
  checkInitialRoutes(map);
  const quiet=await build(4), asset=await loadOriginalGaeaAsset(4,read);
  const prior=createOriginalGaeaReview(4,asset);
  assert.deepEqual(quiet.elevation,prior.elevation);
  assert.deepEqual(quiet.pathNetwork,prior.pathNetwork);
  assert.deepEqual(quiet.cells,prior.cells);
});

function startReplay(map, planner, x, z) {
  const sim = createEvacuationSimulation(map, {
    ...AGENT_CONFIG, planner, awareness: 'global', navigationMode: 'path-first', embodiedAgents: true,
  });
  assert.equal(sim.weather.speedKmh, 0);
  assert.equal(sim.weather.temperatureC, 20);
  assert.ok(sim.select(z * map.width + x) && sim.start());
  return sim;
}

test('seed 37 clears both camp entrances while earlier arrivals remain counted and inspectable', async t => {
  const map = await build(37);
  for (const planner of ['astar', 'dijkstra']) {
    const sim = startReplay(map, planner, 67, 58);
    const arrivals = new Map();
    const counts = { waiting: 0, evacuating: 0, trapped: 0, evacuated: 20, lost: 0 };
    for (let step = 0; step < 6000 && !sim.outcome; step++) {
      sim.advance(.05);
      for (const agent of sim.agents.agents) {
        if (arrivals.has(agent.id)) {
          assert.equal(agent.state, 'evacuated');
        } else if (agent.state === 'evacuated') {
          const camp = visibleSurvivorCamp(map, agent);
          assert.ok(camp, 'the arriving model is visible and eligible for inspection in camp');
          assert.ok(agent.campTrafficReleased);
          assert.ok(!camp.assemblyCells.includes(agent.cell), 'arrival moved off the shared entry area');
          arrivals.set(agent.id, camp.id);
        }
      }
      assert.equal(sim.agents.counts().evacuated, arrivals.size);
    }
    assert.deepEqual(sim.outcome?.counts, counts);
    for (const camp of map.camps) {
      assert.ok([...arrivals.values()].filter(id => id === camp.id).length > 1);
      assert.ok(sim.agents.agents.some(agent => visibleSurvivorCamp(map, agent) === camp));
    }
    t.diagnostic(planner + ' completed at ' + sim.outcome.time.toFixed(2) + ' s');
    sim.reset();
    assert.equal(sim.outcome, null);
    assert.equal(sim.agents.counts().waiting, 20);
    assert.ok(sim.agents.agents.every(agent => !agent.campTrafficReleased
      && !agent.campDestination && !agent.campWalking && !agent.campHidden));
    const firstCamp = arrivals.get(9);
    assert.ok(sim.select(58 * map.width + 67) && sim.start());
    for (let step = 0; step < 900 && sim.agents.agents[9].state !== 'evacuated'; step++) sim.advance(.05);
    assert.equal(visibleSurvivorCamp(map, sim.agents.agents[9])?.id, firstCamp);
  }
});

test('seed 8 keeps its downhill evacuation to Safe 2', async () => {
  const map = await build(8);
  const sim = startReplay(map, 'astar', 143, 143);
  const agent = sim.agents.agents[0];
  let departed, lowest = Infinity;
  for (let step = 0; step < 4800 && !sim.outcome; step++) {
    sim.advance(.05);
    if (agent.originExit || agent.state !== 'evacuating') continue;
    const height = sampleTraversalHeight(map, agent.x, agent.z);
    departed ??= height;
    lowest = Math.min(lowest, height);
  }
  assert.equal(sim.outcome?.counts.evacuated, 20);
  assert.ok(departed - lowest > 1.8);
  assert.equal(visibleSurvivorCamp(map, agent)?.id, 'safe-2');
});
