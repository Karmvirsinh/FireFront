import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {createV46Review,createV47Review,loadV46GaeaTerrain} from '../src/world/generation/createTreadReview.js';
import {createEvacuationSimulation} from '../src/simulation/createEvacuationSimulation.js';
import {validateTrailTerrain} from '../src/world/generation/trailTerrain.js';
const read=async p=>Uint8Array.from(await readFile(new URL('../public/'+p,import.meta.url))).buffer;

test('V47 keeps a valid legacy corridor when waypoint routing finds no accepted river',async()=>{
 const prepared=await loadV46GaeaTerrain(27,read);
 const ground=[];
 const water=[];
 for(const create of [createV46Review,createV47Review]){
  const map=create(27,prepared,event=>{if(event.event==='intent')ground.push(event.base.elevation);});
  assert.ok(map.water?.river);
  assert.ok(map.water.bridges.length > 0);
  water.push(map.water);
  const points=map.water.river.points;
  assert.ok(points.every((point,i)=>!i||point.level<=points[i-1].level+1e-8));
  assert.equal(map.spawnCells.length,20);
  validateTrailTerrain(map);
 }
 assert.deepEqual(ground[0],ground[1]);
 assert.deepEqual(water[0],water[1]);
});

test('historical V46 seed 488 evacuation reaches Safe 1 in the linked depressions replay',async()=>{
 const map=createV46Review(488,await loadV46GaeaTerrain(488,read));
 assert.equal(map.generation.gaeaFit.completed,'linked-depressions');
 const sim=createEvacuationSimulation(map);sim.setAwareness('global');
 assert.ok(sim.select(83)&&sim.start());
 const a=sim.agents.agents[6];let arrival;
 for(let t=0;t<6000&&!sim.outcome;t++){
  sim.advance(.05);
  if(!arrival&&a.state==='evacuated'){
   assert.ok(map.camps[0].clearingCells.includes(a.cell));
   arrival=sim.time;
  }
 }
 assert.equal(sim.agents.counts().evacuated,20);
 assert.ok(Math.abs(arrival-182.95)<1e-6);
});

test('V47 bounded waypoint retry carries seed 1 agents across a new bridge', async () => {
  const map = createV47Review(1, await loadV46GaeaTerrain(1, read));
  assert.ok(map.water?.river);
  const bridge = map.water.bridges.find(({cells}) => cells.includes(106 * map.width + 75));
  assert.ok(bridge);

  const simulation = createEvacuationSimulation(map);
  simulation.setAwareness('global');
  assert.ok(simulation.select(30) && simulation.start());
  const entryBanks = new Map();
  const onDeck = new Set();
  const crossed = new Set();

  for (let step = 0; step < 4200 && !simulation.outcome; step++) {
    simulation.advance(.05);
    for (const agent of simulation.agents.agents) {
      if (agent.state !== 'evacuating' || crossed.has(agent.id)) continue;
      const cell = Math.floor(agent.z) * map.width + Math.floor(agent.x);
      if (bridge.banks.includes(cell)) {
        if (onDeck.delete(agent.id) && entryBanks.get(agent.id) !== cell) crossed.add(agent.id);
        entryBanks.set(agent.id, cell);
      } else if (entryBanks.has(agent.id) && bridge.cells.includes(cell)) {
        onDeck.add(agent.id);
      }
    }
  }
  assert.deepEqual([...crossed].sort((a,b) => a-b), [0,1,2,3,4,5,15,16,17,18,19]);
  assert.equal(simulation.agents.counts().evacuated, 20);
});
