import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { createEvacuationSimulation } from '../src/simulation/createEvacuationSimulation.js';
import { AGENT_CONFIG } from '../src/agents/agentConfig.js';
import { BODY_RADIUS } from '../src/agents/bodyTraffic.js';
import { agentCueKind, endpointMarkerWidth, endpointOutlineOpacity } from '../src/rendering/evacuationMarkers.js';
import { campDressing, recolorCampProp } from '../src/rendering/campDressing.js';
import { createSafeCampArtwork } from '../src/rendering/createSafeCampArtwork.js';
import { createV61Review, loadV61Terrain } from '../src/world/generation/createUplandReview.js';
import { createV62Review } from '../src/world/generation/createEvacuationReview.js';
import { crossingReadabilityFixture } from './fixtures/crossingReadability.js';

test('an intact crossing queue is distinct from the same group trapped after burning closure',()=>{
 const map=crossingReadabilityFixture();
 const config={...AGENT_CONFIG,population:map.spawnCells.length,embodiedAgents:true};
 const preview=createEvacuationSimulation(map,config);
 const reference=createEvacuationSimulation(crossingReadabilityFixture({}),config);
 const advance=(sim,i)=>{assert.ok(sim.select(i)&&sim.start());};
 const cues=(sim)=>sim.agents.agents.map(a=>agentCueKind(a,sim.agents.crossingQueue(a)));
 for(const [ignition,closed] of [[7*15+12,false],[4*15+7,true]]){
  advance(preview,ignition);advance(reference,ignition);
  let queued=false, blocked=false;
  for(let step=0;step<560;step++){
   preview.advance(.05);reference.advance(.05);
   const states=cues(preview);
   queued ||= states.includes('queue');
   blocked ||= states.every(s=>s==='trapped') && preview.cells[4*15+7].collapsed;
  }
  assert.equal(queued,!closed);
  assert.equal(blocked,closed);
  assert.deepEqual(preview.agents.agents,reference.agents.agents);
  assert.deepEqual(preview.cells,reference.cells);
  preview.reset();reference.reset();
  assert.ok(cues(preview).every(s=>s===''));
 }
});

test('camp variety is reproducible, recolors wood and cloth without changing geometry',()=>{
 const themes=Array.from({length:15},(_,i)=>campDressing(i,'safe-1'));
 assert.ok(new Set(themes.map(a=>a.tent)).size>=4);
 assert.equal(new Set(themes.map(a=>a.arrangement)).size,3);
 assert.deepEqual(campDressing(7,'safe-1'),themes[7]);
 const art=createSafeCampArtwork({});
 try{
  for(const [model,kind] of [['log','seat'],['tent_smallOpen','tent']]){
   const original=art.models.get(model).geometry;
   const tinted=recolorCampProp(original,kind,themes[7].tent);
   try {
    assert.deepEqual(tinted.attributes.position.array,original.attributes.position.array);
    assert.notDeepEqual(tinted.attributes.color.array,original.attributes.color.array);
   } finally { tinted.dispose(); }
  }
 } finally { art.resources.forEach(r=>r.dispose()); }
});

test('V62 inherits every V61 map field except its presentation flag',async()=>{
 const read=async path=>Uint8Array.from(await readFile(new URL('../public/'+path,import.meta.url))).buffer;
 const prepared=await loadV61Terrain(4,read);
 const before=createV61Review(4,prepared), after=createV62Review(4,prepared);
 const {evacuationReadability,...rendering}=after.rendering;
 assert.ok(evacuationReadability);
 assert.deepEqual({...after,rendering},before);
 const config={...AGENT_CONFIG,population:20,embodiedAgents:true,awareness:'local'};
 const a=createEvacuationSimulation(before,config), b=createEvacuationSimulation(after,config);
 for(const sim of [a,b]) assert.ok(sim.select(80*144+143)&&sim.start());
 const arrivals = [];
 const safe = after.camps[0];
 for(let n=0;n<1900;n++){
  a.advance(.05); b.advance(.05);
  assert.deepEqual(b.agents.counts(),a.agents.counts());
  const visible=b.agents.agents.filter(agent=>!agent.campHidden && agent.state!=='lost');
  for(const agent of visible){
   const prior=a.agents.agents[agent.id];
   if(agent.state==='evacuating') assert.deepEqual([agent.x,agent.z,agent.target],[prior.x,prior.z,prior.target]);
   if(agent.state==='evacuated'&&!arrivals[agent.id])arrivals[agent.id]=b.time;
   if(agent.state!=='evacuating'||Math.hypot(agent.x-safe.x,agent.z-safe.z)>14) continue;
   for(const settled of visible.filter(other=>other.state==='evacuated')){
    assert.ok(Math.hypot(agent.x-settled.x,agent.z-settled.z)*after.cellSize>=2*BODY_RADIUS-1e-7,
     'camp occupants keep clear of arriving hikers');
   }
  }
 }
 assert.equal(arrivals.filter(Boolean).length,20);
 assert.equal(+arrivals[0].toFixed(2),75.4);
 assert.equal(+arrivals[12].toFixed(2),76.15);
 assert.equal(+Math.max(...arrivals).toFixed(2),89.05);
 assert.ok(a.outcome&&b.outcome);
 assert.deepEqual(b.outcome,a.outcome);
 assert.deepEqual(b.cells,a.cells);
});

test('endpoint outline pulses only before ignition and remains steady with reduced motion',()=>{
 assert.notEqual(endpointOutlineOpacity(0,false,false),endpointOutlineOpacity(.7,false,false));
 assert.equal(endpointOutlineOpacity(.7,true,false),0);
 assert.equal(endpointOutlineOpacity(.7,true,true),0);
 assert.equal(endpointOutlineOpacity(.7,false,true),endpointOutlineOpacity(1.4,false,true));
 assert.ok(endpointOutlineOpacity(.7,false,true)>0);
 assert.equal(endpointOutlineOpacity(.7,false,false),0);
});

test('overview labels hold the tour spotlight briefly and return to compact camera-relative sizing',()=>{
 const compact=endpointMarkerWidth(1.8,80,Infinity,false);
 assert.equal(compact,.058);
 assert.equal(endpointMarkerWidth(1.8,80,3.9,false),.157);
 assert.ok(endpointMarkerWidth(1.8,80,4.3,false)>compact);
 assert.equal(endpointMarkerWidth(1.8,80,4.55,false),compact);
 assert.equal(endpointMarkerWidth(1.8,80,4.05,true),compact);
 assert.ok(endpointMarkerWidth(1.8,12,Infinity,false)>compact);
});
