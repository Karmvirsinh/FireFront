import assert from 'node:assert/strict';
import test from 'node:test';
import { characterFor, canWitnessLoss, noteAgentEvent } from '../src/agents/agentCharacter.js';
import { createEvacuationSimulation } from '../src/simulation/createEvacuationSimulation.js';

const width=13, at=(x,z)=>z*width+x;
function mapFixture(source=at(7,2)) {
  const cells=Array.from({length:width*9},(_,i)=>{
    const route=(i>=at(5,4)&&i<=at(9,4))||(i>=at(5,5)&&i<=at(9,5));
    return {terrain:route?'route':'clearing',walkable:route,fuelType:i===source?'grass':'none'};
  });
  return {width,height:9,cellSize:.5,cells,spawnCells:[at(5,4)],start:{x:5,z:4},
    safeZone:{x:9,z:4,arrivalCells:[at(9,4)]},agentCharacters:true,fireRules:{heatExposure:true,ignitionModes:true}};
}

test('agent traits replay and scale walking without changing the legal graph',()=>{
  assert.deepEqual(characterFor(4,0),characterFor(4,0));
  assert.notDeepEqual(characterFor(4,0),characterFor(4,1));
  const map=mapFixture(at(0,0));
  const sim=createEvacuationSimulation(map);
  const agent=sim.agents.agents[0];
  const initial={...agent.character};
  assert.ok(sim.select(at(0,0))&&sim.start());
  for(let i=0;i<20;i++)sim.advance(.05);
  assert.ok(Math.abs(agent.x-(5.5+1.5*initial.pace))<1e-7);
  assert.equal(agent.reaction.event,'moving');
  sim.reset();
  assert.deepEqual(sim.agents.agents[0].character,initial);
  assert.equal(sim.agents.agents[0].reaction.event,'waiting');
});

for(const planner of ['astar','dijkstra'])test(planner+' can prefer a legal cooler route when risk tolerance is lower',()=>{
  const targets=[];
  for(const risk of [0,1]){
    const sim=createEvacuationSimulation(mapFixture());
    assert.ok(sim.setPlanner(planner));
    const agent=sim.agents.agents[0];
    agent.character.risk=risk;
    assert.ok(sim.select(at(7,2))&&sim.start());
    targets.push(agent.target);
    const route=sim.agents.remainingRoute(agent);
    assert.ok(route.length>2);
    assert.deepEqual(route[0],{x:agent.x,z:agent.z});
    assert.ok(route.slice(1).every(p=>sim.hazards[at(Math.floor(p.x),Math.floor(p.z))]===0));
  }
  assert.deepEqual(targets,[at(5,5),at(6,4)]);
});

test('witnessing a loss requires local sight, and produces the corresponding thought',()=>{
  const source=at(7,4);
  const map=mapFixture(source);
  map.spawnCells.push(source);
  const sim=createEvacuationSimulation(map);
  assert.ok(sim.select(source)&&sim.start());
  const [observer,lost]=sim.agents.agents;
  assert.equal(lost.state,'lost');
  assert.equal(observer.reaction.event,'witnessed');
  assert.equal(canWitnessLoss(map,observer,lost,1),false);
  map.cells[at(6,4)].terrain='building';
  assert.equal(canWitnessLoss(map,observer,lost,4),false);
});

test('bird flocks move on distinct headings, pause for reduced motion, and Night alters only lighting',async()=>{
  const { Color, DirectionalLight, HemisphereLight, Scene } = await import('three');
  const { createWoodlandSky } = await import('../src/rendering/woodlandSky.js');
  const scene = new Scene();
  scene.background = new Color(0xafb9a6);
  const sun=new DirectionalLight(0xffebc5,3.2), sky=new HemisphereLight(0xf4edd6,0x53624a,2);
  scene.add(sun,sky);
  const toggle=new EventTarget();
  toggle.checked=false;
  const renderer={toneMappingExposure:1.25};
  const map={...mapFixture(),generation:{seed:4}};
  const before=JSON.stringify(map);
  const flight=createWoodlandSky(map,scene,renderer,sun,toggle);
  const birds=scene.getObjectByName('woodland-birds');
  assert.equal(birds.children.length,9);
  assert.deepEqual([...new Set(birds.children.map(bird=>bird.name))],['forktail','broadwing']);
  const headings=[];
  let previous=null;
  for(let frame=0;frame<1200&&headings.length<2;frame++){
    flight.update(frame*.05,false);
    if(!birds.visible){previous=null;continue;}
    if(previous===null){previous=[birds.position.x,birds.position.z];continue;}
    if(previous!==false){
      headings.push(Math.atan2(birds.position.z-previous[1],birds.position.x-previous[0]));
      previous=false;
    }
  }
  assert.equal(headings.length,2);
  assert.ok(new Set(birds.children.map(bird=>bird.children[1].rotation.z)).size>1);
  assert.ok(Math.abs(headings[0]-headings[1])>.2);
  flight.update(61,true);
  assert.equal(birds.visible,false);
  toggle.checked=true;
  toggle.dispatchEvent(new Event('change'));
  assert.notEqual(scene.background.getHex(),0xafb9a6);
  assert.equal(JSON.stringify(map),before);
  toggle.checked=false;
  toggle.dispatchEvent(new Event('change'));
  assert.equal(scene.background.getHex(),0xafb9a6);
  assert.equal(sun.intensity,3.2);
  flight.dispose();
});

test('seed 4 replans from a contested tread center instead of blocking the evacuation queue',async()=>{
  const {readFile}=await import('node:fs/promises');
  const {loadV61Terrain}=await import('../src/world/generation/createUplandReview.js');
  const {createV65Review}=await import('../src/world/generation/createFireSurvivalReview.js');
  const {AGENT_CONFIG}=await import('../src/agents/agentConfig.js');
  const map=createV65Review(4,await loadV61Terrain(4,async path=>
    Uint8Array.from(await readFile(new URL('../public/'+path,import.meta.url))).buffer));
  const sim=createEvacuationSimulation(map,{...AGENT_CONFIG,awareness:'local',embodiedAgents:true});
  sim.setWeather({direction:'west',speedKmh:31,temperatureC:20});
  assert.ok(sim.select(126*map.width+85)&&sim.start());
  for(let i=0;i<3600&&!sim.outcome;i++)sim.advance(.05);
  assert.equal(sim.outcome?.kind,'terminal');
  assert.ok(sim.agents.shelterStatus()[1].occupants > 0);
  const {waiting,evacuating,trapped,evacuated,lost} = sim.agents.counts();
  assert.deepEqual([waiting,evacuating,trapped,evacuated+lost],[0,0,0,20]);
});

test('repeat events vary their lines without changing deterministic replay',()=>{
  const exercise=()=>{
    const agent={id:1,character:{},thoughtSeed:4};
    return ['danger','blocked','full','witnessed'].map(event=>{
      const lines=[];
      for(let time=0;time<5;time++){
        noteAgentEvent(agent,event,time*2);
        lines.push(agent.reaction.thought);
        noteAgentEvent(agent,'moving',time*2+1);
      }
      assert.ok(lines.every((line,i)=>!i||line!==lines[i-1]));
      return lines;
    });
  };
  assert.deepEqual(exercise(),exercise());
});

test('a full-shelter thought only mentions another shelter after successful replanning',()=>{
  for(const alternate of [false,true]){
    const map=mapFixture(at(0,0));
    const first=at(5,4),second=at(9,4);
    map.safeZones=[{x:5,z:4,arrivalCells:[first]},{x:9,z:4,arrivalCells:[second]}];
    map.shelters=[{id:'first',kind:'camp',capacity:1,arrivalCells:[first]},
      {id:'second',kind:'camp',capacity:1,arrivalCells:[second]}];
    const entry=at(6,4);
    map.spawnCells=[entry,entry];
    if(!alternate)for(const cell of [at(7,4),at(7,5)])map.cells[cell].walkable=false;
    const sim=createEvacuationSimulation(map);
    sim.agents.agents[1].character.pace=.5;
    assert.ok(sim.select(at(0,0))&&sim.start());
    const agent=sim.agents.agents[1];
    for(let i=0;i<35&& !agent.reaction.event.startsWith('full');i++)sim.advance(.05);
    assert.equal(agent.reaction.event,alternate?'fullReroute':'full');
    assert.equal(/other/.test(agent.reaction.thought),alternate);
  }
});

test('a route-blocked thought follows a known blocked step before reaching it',()=>{
  const far=at(0,0),goal=at(9,4),map=mapFixture(far);
  map.cells[goal].fuelType='grass';
  const sim=createEvacuationSimulation(map);
  sim.setAwareness('local');
  assert.ok(sim.setIgnitionMode('devil')&&sim.select(far)&&sim.start());
  const agent=sim.agents.agents[0];
  assert.notEqual(agent.reaction.event,'blocked');
  assert.ok(sim.select(goal));
  sim.advance(.05);
  assert.equal(agent.reaction.event,'blocked');
  assert.ok(['trapped','evacuating'].includes(agent.state));
});
