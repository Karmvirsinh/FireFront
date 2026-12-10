import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { Raycaster, Vector3 } from 'three';
import { createV49Review, createV50Review, loadV46GaeaTerrain } from '../src/world/generation/createTreadReview.js';
import { createWaterView } from '../src/rendering/createWaterView.js';
import { createFireSimulation } from '../src/simulation/createFireSimulation.js';
import { createEvacuationSimulation } from '../src/simulation/createEvacuationSimulation.js';
import { getNavigationHazards } from '../src/simulation/getNavigationHazards.js';
import { createFlexibleGraph } from '../src/agents/createFlexibleGraph.js';
import { findPath } from '../src/agents/findPath.js';
import { getSafeCells } from '../src/world/mapContract.js';

const read = async path => Uint8Array.from(await readFile(new URL('../public/'+path,import.meta.url))).buffer;
const generate = async (seed,create=createV50Review) => create(seed,await loadV46GaeaTerrain(seed,read));

test('V50 secondary pond has independent visible water and stays clear of the trail',async()=>{
  const map=await generate(0);
  const {secondaryBasin:pond,secondaryWetCells,wetCells,bridges}=map.water;
  assert.ok(map.water.basin&&pond&&secondaryWetCells.length);
  assert.equal(bridges.length,0);
  const secondary=new Set(secondaryWetCells);
  const primary=new Set(wetCells.filter(i=>!secondary.has(i)));
  const fire=createFireSimulation(map);
  for(const i of secondary){
    assert.equal(map.cells[i].terrain,'water');
    assert.equal(fire.eligible(i),false);
    assert.equal(map.navigation.allowedCells[i],false);
    assert.ok([i-map.width,i+map.width,i-1,i+1].every(j=>!primary.has(j)));
  }
  const view=createWaterView(map);
  try{
    const origin=new Vector3((pond.x-map.width/2)*map.cellSize,pond.level+2,(pond.z-map.height/2)*map.cellSize);
    const hit=new Raycaster(origin,new Vector3(0,-1,0)).intersectObjects(view.picking)[0];
    assert.ok(hit && Math.abs(hit.point.y-pond.level)<1e-5);
  }finally{view.dispose();}
});

test('historical V49 seed 5 still carries Origin 3 agents to Safe 1 across its deck',async()=>{
  const map=await generate(5,createV49Review);
  const bridge=map.water.bridges[0];
  const sim=createEvacuationSimulation(map);
  sim.setAwareness('global');
  assert.ok(sim.select(31)&&sim.start());
  const phases=new Map();
  const crossed=[];
  for(let n=0;n<3600&&!sim.outcome;n++){
    sim.advance(.05);
    for(const a of sim.agents.agents){
      if(a.state!=='evacuating'||crossed.includes(a.id))continue;
      const i=Math.floor(a.z)*map.width+Math.floor(a.x);
      const phase=phases.get(a.id);
      if(i===bridge.banks[0]&&phase===2)crossed.push(a.id);
      else if(i===bridge.banks[1])phases.set(a.id,1);
      else if(phase===1&&bridge.cells.includes(i))phases.set(a.id,2);
    }
  }
  assert.deepEqual(crossed,[16,17,18,19]);
  assert.equal(sim.agents.counts().evacuated,20);
  assert.ok(crossed.every(id=>map.camps[0].clearingCells.includes(sim.agents.agents[id].cell)));
});

test('V50 seed 8 keeps two separate crossings and removes only the failed links',async t=>{
  const map=await generate(8);
  assert.ok(map.water.river);
  const decks=map.water.bridges;
  assert.equal(decks.length,2);
  const middle=b=>b.cells[Math.floor(b.cells.length/2)];
  for(const [closed,open] of [decks,[decks[1],decks[0]]]){
    const fire=createFireSimulation(map);
    const ignition=middle(closed);
    assert.ok(fire.select(ignition)&&fire.start());
    for(let n=0;n<480;n++)fire.advance(.05);
    assert.equal(fire.cells[ignition].collapsed,true);
    assert.ok(open.cells.every(i=>!fire.cells[i].collapsed));

    // Controlled full-deck closure isolates the effect of removing that
    // connection from other fire and vegetation changes.
    const blocked=new Set(closed.cells);
    const hazard=getNavigationHazards({width:map.width,cells:map.cells.map((c,i)=>
      blocked.has(i)?{state:'burned-cool', collapsed:true}:{state:'unburned'})});
    const goals=getSafeCells(map);
    const labels=[];
    for(const [label,graph] of [['Path-first',undefined],['Flexible',createFlexibleGraph(map).withBrush(hazard)]]){
      let reachable=0, usesOpen=0;
      for(const spawn of map.spawnCells){
        const a=findPath(map,spawn,goals,hazard,'astar',graph);
        const d=findPath(map,spawn,goals,hazard,'dijkstra',graph);
        assert.equal(a?.length,d?.length);
        if(!a)continue;
        assert.ok(a.every(i=>!blocked.has(i)&&map.cells[i].terrain!=='water'));
        reachable++;
        if(a.some(i=>open.cells.includes(i)))usesOpen++;
      }
      for(const planner of ['astar','dijkstra']){
        const crossing=findPath(map,open.banks[0],open.banks[1],hazard,planner,graph);
        assert.ok(crossing?.includes(middle(open)));
      }
      labels.push(label+' '+reachable+' reachable, '+usesOpen+' via other deck');
    }
    t.diagnostic('Closed '+ignition%map.width+','+Math.floor(ignition/map.width)+' | '+labels.join(' | '));
    fire.reset();
    assert.ok(fire.eligible(ignition));
  }
});
