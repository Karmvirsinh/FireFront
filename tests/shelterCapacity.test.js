import assert from 'node:assert/strict';
import test from 'node:test';
import { shelterAssignmentFits, createShelterAdmissions } from '../src/agents/shelterCapacity.js';
import { createEvacuationSimulation } from '../src/simulation/createEvacuationSimulation.js';

test('capacity feasibility checks reachable slots, not just the total',()=>{
  assert.equal(shelterAssignmentFits([[0],[0],[0,1]],[1,2]),false);
  assert.equal(shelterAssignmentFits([[0,1],[0],[1]],[1,2]),true);
});

test('final admission is atomic and bunker closes only after its admitted group is inside',()=>{
  const admit=createShelterAdmissions([{id:'bunker',kind:'bunker',capacity:2,arrivalCells:[7,8]}]);
  const a={},b={},c={};
  assert.ok(admit.admit(a,7));
  assert.ok(!admit.admit(a,8));
  a.campHidden=true;
  assert.ok(admit.admit(b,8));
  assert.ok(!admit.admit(c,7));
  assert.deepEqual(admit.availableCells(),[]);
  assert.equal(admit.status()[0].doorClosed,false);
  b.campHidden=true;
  assert.equal(admit.status()[0].doorClosed,true);
  admit.reset();
  assert.equal(admit.status()[0].occupants,0);
  assert.equal(admit.status()[0].doorClosed,false);
});

function fixture(reachable) {
  const width=9,height=5,spawnCells=[19,20,21],goals=[22,25];
  const cells=Array.from({length:width*height},(_,i)=>({
    terrain:i>=19&&i<=25?'route':'obstacle',
    fuelType:i===8?'grass':'none',
    walkable:i>=19&&i<=25&&(reachable||i!==24),
  }));
  const safeZones=goals.map((cell,i)=>({id:'safe-'+i,x:cell%width,z:Math.floor(cell/width),arrivalCells:[cell]}));
  return {width,height,cellSize:.5,cells,spawnCells,start:{x:1,z:2},safeZone:safeZones[0],safeZones,
    shelters:safeZones.map((zone,i)=>({id:zone.id,kind:'camp',arrivalCells:zone.arrivalCells,capacity:i?2:1}))};
}

for(const planner of ['astar','dijkstra'])test(planner+' reroutes overflow and reports an unavailable alternative',()=>{
  for(const reachable of [true,false]){
    const sim=createEvacuationSimulation(fixture(reachable));
    sim.setPlanner(planner);
    assert.ok(sim.select(8)&&sim.start());
    for(let i=0;i<900&&!sim.outcome;i++)sim.advance(.05);
    assert.deepEqual(sim.agents.shelterStatus().map(s=>s.occupants),reachable?[1,2]:[1,0]);
    assert.equal(sim.outcome?.kind,reachable?'terminal':'unreachable');
    if(!reachable)assert.equal(sim.agents.agents.filter(a=>a.shelterWaitReason).length,2);
    sim.reset();
    assert.deepEqual(sim.agents.shelterStatus().map(s=>s.occupants),[0,0]);
    assert.equal(sim.agents.counts().waiting,3);
  }
});

test('generated seed 3 fills both shelters, clears the bunker entrance, and resets',async()=>{
  const {readFile}=await import('node:fs/promises');
  const {loadV61Terrain}=await import('../src/world/generation/createUplandReview.js');
  const {createV63Review}=await import('../src/world/generation/createShelterReview.js');
  const {AGENT_CONFIG}=await import('../src/agents/agentConfig.js');
  const map=createV63Review(3,await loadV61Terrain(3,async path=>
    Uint8Array.from(await readFile(new URL('../public/'+path,import.meta.url))).buffer));
  const sim=createEvacuationSimulation(map,{...AGENT_CONFIG,population:20,awareness:'local',embodiedAgents:true});
  assert.ok(sim.select(144+68)&&sim.start());
  const bunker=()=>sim.agents.shelterStatus()[1];
  let filling=false, closed=false;
  for(let i=0;i<4000;i++){
    sim.advance(.05);
    const status=bunker();
    assert.ok(status.occupants<=status.capacity);
    if(status.full&&!status.doorClosed)filling=true;
    if(status.doorClosed)closed=true;
    if(closed&&sim.outcome)break;
  }
  assert.ok(filling&&closed);
  assert.equal(sim.agents.counts().evacuated,20);
  assert.equal(sim.agents.agents.filter(agent=>agent.admittedShelter==='safe-2'&&agent.campHidden).length,10);
  sim.reset();
  assert.equal(sim.agents.counts().waiting,20);
  assert.equal(bunker().occupants,0);
  assert.equal(bunker().doorClosed,false);
});
