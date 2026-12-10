import assert from 'node:assert/strict';
import test from 'node:test';
import { createEvacuationSimulation } from '../src/simulation/createEvacuationSimulation.js';
import { createFireSimulation } from '../src/simulation/createFireSimulation.js';
import { addFlammableTrails } from '../src/world/generation/createFireSurvivalReview.js';
import { seedStream } from '../src/world/generation/seed.js';

const width = 13;
const at = (x,z) => z*width+x;
function fixture(kind='escape', source=at(1,2)) {
  const spawn = at(1,4), goal = at(11,4);
  const cells = Array.from({length:width*9}, (_,i) => {
    const route = i >= spawn && i <= goal && (kind==='escape' || i===spawn || i===goal);
    return { terrain: route ? 'route' : 'clearing', walkable:route, fuelType:i===source ? 'grass' : 'none' };
  });
  return {width,height:9,cellSize:.5,cells,spawnCells:[spawn],start:{x:1,z:4},
    safeZone:{x:11,z:4,arrivalCells:[goal]}, fireRules:{ignitionModes:true,heatExposure:true}};
}

test('Normal replaces the ignition; Devil stages distinct sites and adds live ignitions on the next tick',() => {
  const map = fixture();
  const sites = [10,20,30,40,50,60,70,80,90];
  for (const site of sites) map.cells[site].fuelType = 'grass';
  map.cells[0].terrain = 'water';
  const sim = createFireSimulation(map);
  assert.ok(sim.select(10) && sim.select(20));
  assert.deepEqual(sim.ignitionCells,[20]);
  assert.ok(sim.start());
  assert.equal(sim.cells[10].state,'unburned');
  assert.equal(sim.setIgnitionMode('devil'),false);
  assert.equal(sim.select(30),false);
  sim.reset();
  assert.ok(sim.setIgnitionMode('devil'));
  for (const site of sites.slice(0,6)) assert.ok(sim.select(site));
  assert.equal(sim.select(0),false);
  assert.ok(sim.select(20) && sim.start());
  assert.deepEqual(sites.filter(i=>sim.cells[i].state==='burning'),[10,30,40,50,60]);
  for (const site of [70,80,90]) {
    assert.ok(sim.select(site));
    assert.equal(sim.select(site),false);
    assert.equal(sim.cells[site].state,'unburned');
  }
  assert.equal(sim.select(10),false);
  assert.equal(sim.select(0),false);
  sim.advance(.049);
  assert.equal(sim.cells[80].state,'unburned');
  sim.advance(.001);
  assert.ok([70,80,90].every(site=>sim.cells[site].state==='burning' && sim.cells[site].fuel===4));
  assert.ok(sim.cells[10].fuel<4);
  assert.ok(sim.select(20));
  sim.reset();
  assert.equal(sim.hasPendingIgnitions,false);
  assert.deepEqual(sim.ignitionCells,[]);
  assert.equal(sim.ignitionMode,'devil');
});

test('marked seeded trail grass can catch fire while protected ground stays untouched',() => {
  const map = fixture();
  map.generation = {seed:Array.from({length:20},(_,i)=>i).find(i=>seedStream(i,'trail-fuel-v64')()<.62)};
  const path = Array.from({length:11},(_,i)=>({x:i+1,z:4}));
  map.pathNetwork = {centerlines:[path]};
  map.camps = [{clearingCells:[at(10,4)],setbackCells:[at(9,4)],connectionCells:[at(11,4)]}];
  map.buildings = [{cells:[at(2,4)],entrance:at(3,4)}];
  const marked = addFlammableTrails(map);
  assert.deepEqual(marked,addFlammableTrails(map));
  const tags = marked.cells.flatMap((cell,i)=>cell.flammableTrail?[i]:[]);
  assert.equal(tags.length,3);
  for (const i of tags) {
    assert.ok(i>=at(4,4) && i<at(9,4));
    assert.deepEqual(marked.cells[i],{...map.cells[i],fuelType:'grass',flammableTrail:true});
  }
  const sim = createFireSimulation(marked);
  assert.ok(sim.select(tags[0]) && sim.start());
  for(let i=0;i<80;i++) sim.advance(.05);
  assert.ok(tags.every(i=>sim.cells[i].state==='burning'));
});

function run(kind,source) {
  const sim=createEvacuationSimulation(fixture(kind,source));
  const agent=sim.agents.agents[0];
  assert.ok(sim.select(source)&&sim.start());
  return {sim,agent,advance(n){for(let i=0;i<n;i++) sim.advance(.05);}};
}

test('escaping the radius stops damage while the adjacent source still burns',()=>{
  const {sim,agent,advance}=run('escape',at(1,2));
  advance(100);
  const health=agent.health;
  assert.ok(health>0 && health<100);
  assert.equal(agent.heatRate,0);
  assert.equal(sim.cells[at(1,2)].state,'burning');
  advance(100);
  assert.equal(agent.health,health);
  assert.equal(agent.state,'evacuated');
  console.log('Heat escape', {health:health.toFixed(1),state:agent.state});
  sim.reset();
  assert.equal(sim.agents.agents[0].health,100);
});

test('sustained heat can kill off the flame cell; distant Trapped agents keep full health',()=>{
  const near=run('blocked',at(1,2));
  while(near.agent.state!=='lost'&&near.sim.time<12) near.advance(1);
  assert.equal(near.agent.cell,at(1,4));
  assert.equal(near.agent.lossCause,'Sustained heat exposure');
  assert.equal(near.sim.agents.counts().lost,1);
  console.log('Heat loss', {t:near.sim.time.toFixed(2),health:near.agent.health});
  near.advance(100);
  assert.equal(near.sim.agents.counts().lost,1);
  const far=run('blocked',at(12,0));
  far.advance(240);
  assert.equal(far.agent.state,'trapped');
  assert.equal(far.agent.health,100);
  assert.equal(far.agent.heatRate,0);
  console.log('Distant trapped', {t:far.sim.time.toFixed(2),health:far.agent.health});
});

test('direct flame contact still causes loss at ignition without waiting for heat',()=>{
  const {sim,agent}=run('escape',at(1,4));
  assert.equal(agent.lossCause,'Direct flame contact');
  assert.equal(sim.time,0);
  assert.equal(sim.agents.counts().lost,1);
});

test('Flexible retreats from one-sided heat through grass when the shelter route fails',()=>{
  for (const planner of ['astar','dijkstra']) for (const awareness of ['local','global']) {
    const map = fixture('blocked',at(1,2));
    for (let x=2;x<=6;x++) map.cells[at(x,4)] = {terrain:'vegetation',fuelType:'grass',walkable:true};
    const sim = createEvacuationSimulation(map);
    assert.ok(sim.setNavigationMode('flexible') && sim.setPlanner(planner) && sim.setAwareness(awareness));
    assert.ok(sim.select(at(1,2)) && sim.start());
    const agent=sim.agents.agents[0];
    let lastX=agent.x;
    for(let i=0;i<180;i++) {
      sim.advance(.05);
      assert.ok(agent.x >= lastX - 1e-7,'Returned toward the hot spot');
      lastX=agent.x;
    }
    assert.equal(agent.state,'trapped');
    assert.equal(agent.heatRate,0);
    assert.ok(agent.cell>=at(5,4) && agent.cell<=at(6,4));
    assert.ok(agent.health>0 && agent.health<100);
  }
});

test('Flexible stays trapped when the exposed cell has no legal cooler neighbor',()=>{
  const map=fixture('blocked',at(1,2));
  map.cells[at(2,4)]={terrain:'water',fuelType:'none',walkable:false};
  const sim=createEvacuationSimulation(map);
  assert.ok(sim.setNavigationMode('flexible') && sim.select(at(1,2)) && sim.start());
  const agent=sim.agents.agents[0];
  for(let i=0;i<180;i++)sim.advance(.05);
  assert.equal(agent.cell,at(1,4));
  assert.equal(agent.lossCause,'Sustained heat exposure');
  assert.equal(sim.agents.counts().lost,1);

  const far=createEvacuationSimulation(fixture('blocked',at(12,0)));
  assert.ok(far.setNavigationMode('flexible') && far.select(at(12,0)) && far.start());
  for(let i=0;i<240;i++)far.advance(.05);
  assert.equal(far.agents.agents[0].state,'trapped');
  assert.equal(far.agents.agents[0].health,100);
});

test('seed 6 bunker has a reserved rear and every admitted agent crosses the front before closing',async()=>{
  const {readFile}=await import('node:fs/promises');
  const {loadV61Terrain}=await import('../src/world/generation/createUplandReview.js');
  const {createV64Review}=await import('../src/world/generation/createFireSurvivalReview.js');
  const {campLocal,campGrid}=await import('../src/world/generation/campLayout.js');
  const {AGENT_CONFIG}=await import('../src/agents/agentConfig.js');
  const map=createV64Review(6,await loadV61Terrain(6,async path=>
    Uint8Array.from(await readFile(new URL('../public/'+path,import.meta.url))).buffer));
  const bunker=map.shelters.find(s=>s.kind==='bunker');
  const camp=map.camps.find(c=>c.id===bunker.id);
  const piece=camp.structures.find(p=>p.kind==='tent'&&p.x<0);
  const back=campGrid(map,camp,piece.x-.40,piece.z);
  const rearCell=Math.floor(back.z+.5)*map.width+Math.floor(back.x+.5);
  assert.equal(map.cells[rearCell].walkable,false);
  const sim=createEvacuationSimulation(map,{...AGENT_CONFIG,population:20,awareness:'local',embodiedAgents:true});
  assert.ok(sim.select(2*map.width+6)&&sim.start());
  const front=new Set(),previous=new Map();
  let closed=false;
  for(let i=0;i<4000;i++){
    sim.advance(.05);
    for (const a of sim.agents.agents) {
      if(a.admittedShelter!==bunker.id)continue;
      const p=campLocal(map,camp,a.x-.5,a.z-.5);
      const prior=previous.get(a.id);
      if (prior && prior.x>=piece.x+.35 && p.x<piece.x+.35 && Math.abs(p.z-piece.z)<.09) front.add(a.id);
      previous.set(a.id,p);
      if(a.campHidden)assert.ok(front.has(a.id),'Agent hid without crossing the front');
    }
    const status=sim.agents.shelterStatus().find(s=>s.id===bunker.id);
    if(status.doorClosed){
      assert.equal(front.size,bunker.capacity);
      assert.ok(sim.agents.agents.filter(a=>a.admittedShelter===bunker.id).every(a=>a.campHidden));
      closed=true;
      break;
    }
  }
  assert.ok(closed);
});

test('after a retreat, Flexible retries and reaches a shelter when the approach cools',()=>{
  const source=at(1,3), map=fixture('escape',source);
  map.spawnCells=[at(4,4)];
  map.safeZone={x:1,z:4,arrivalCells:[at(1,4)]};
  const sim=createEvacuationSimulation(map);
  assert.ok(sim.setNavigationMode('flexible') && sim.select(source) && sim.start());
  const agent=sim.agents.agents[0];
  for(let i=0;i<180;i++)sim.advance(.05);
  assert.ok(agent.x>=5.5);
  assert.equal(agent.state,'trapped');
  for(let i=0;i<360&&agent.state!=='evacuated';i++)sim.advance(.05);
  assert.equal(agent.state,'evacuated');
});
