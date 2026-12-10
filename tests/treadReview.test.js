import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera } from 'three';
import { createGeneratedMap } from '../src/world/generation/createGeneratedMap.js';
import { createTreadReview } from '../src/world/generation/createTreadReview.js';
import { terrainTrailEdge } from '../src/world/generation/trailTerrain.js';
import { treadPoint } from '../src/world/generation/trailTread.js';
import { findPath } from '../src/agents/findPath.js';
import { getSafeCells } from '../src/world/mapContract.js';
import { createEvacuationSimulation } from '../src/simulation/createEvacuationSimulation.js';
import { AGENT_CONFIG } from '../src/agents/agentConfig.js';
import { reviewRockLayout } from '../src/rendering/reviewRockLayout.js';
import { createTrailFinish } from '../src/rendering/trailFinish.js';
import { createGroundPicker } from '../src/rendering/createGroundPicker.js';
import { createWaterView } from '../src/rendering/createWaterView.js';

const seed=1;
const map=createTreadReview(seed);
const cell=(x,z)=>Math.floor(z)*map.width+Math.floor(x);

test('six consecutive review layouts preserve the exact v21 displayed bed and waterways',()=>{
  for(let s=0;s<6;s++){
    const base=createGeneratedMap(s),review=s===seed?map:createTreadReview(s);
    assert.deepEqual(review.elevation,base.elevation);
    assert.deepEqual(review.water,base.water);
    assert.ok([2,3].includes(review.origins.length));
    assert.equal(review.camps.length,2);
    assert.equal(review.spawnCells.length,20);
    assert.deepEqual(review.spawnCells,base.spawnCells);
    const goals=getSafeCells(review),unsafe=new Uint8Array(review.cells.length);
    for(const start of review.spawnCells)assert.ok(findPath(review,start,goals,unsafe));
    assert.ok(review.cells.every((c,i)=>c.fuelType===base.cells[i].fuelType));
  }
});

test('joined trail stays in the traversable footprint and shares one waypoint at forks',()=>{
  const links=new Map();
  for(const [i,j] of map.pathNetwork.treadLines){
    assert.ok(terrainTrailEdge(map,i,j));
    links.set(i,(links.get(i)??0)+1);links.set(j,(links.get(j)??0)+1);
    const a=treadPoint(map,i),b=treadPoint(map,j);
    for(let n=0;n<=12;n++){
      const t=n/12,index=cell(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t);
      assert.ok(index===i||index===j);
    }
  }
  const fork=46*104+24;
  assert.ok(links.get(fork)>=3);
  const texture=createTrailFinish(map),p=treadPoint(map,fork);
  assert.ok(texture[(Math.floor(p.z/104*512)*512+Math.floor(p.x/104*512))*4]>180);
  assert.ok(Object.values(map.pathNetwork.treadPoints).some(p=>p.x%1!==.5&&p.z%1!==.5));
  const camera=new PerspectiveCamera(40,1,.1,100),water=createWaterView(map);
  water.group.updateMatrixWorld(true);
  const pick=createGroundPicker(camera,{getBoundingClientRect:()=>({left:0,top:0,width:400,height:400})},
    map,null,water.picking);
  try {
    for(const i of [fork,map.water.bridges[0].cells[2]]){
      const {x,z}=treadPoint(map,i),gx=(x-map.width/2)*map.cellSize,gz=(z-map.height/2)*map.cellSize;
      camera.position.set(gx,25,gz+.001);
      camera.lookAt(gx,0,gz);
      assert.equal(pick(200,200),i);
    }
  }finally{pick.dispose();water.dispose();}
});

test('both planners walk from bank to bank in the v21-derived valley',()=>{
  const bridge=map.water.bridges[0],deck=new Set(bridge.cells);
  for(const planner of ['astar','dijkstra']){
    const sim=createEvacuationSimulation(map,{...AGENT_CONFIG,awareness:'local',embodiedAgents:true,planner});
    assert.ok(sim.select(30)&&sim.start());
    const entered=new Map(),boarded=new Set(),crossed=new Set();
    for(let step=0;step<640&&!crossed.size;step++){
      sim.advance(.05);
      for(const a of sim.agents.agents){
        assert.notEqual(map.cells[a.cell].terrain,'water');
        if(deck.has(a.cell))boarded.add(a.id);
        if(!bridge.banks.includes(a.cell))continue;
        if(!entered.has(a.id))entered.set(a.id,a.cell);
        else if(entered.get(a.id)!==a.cell&&boarded.has(a.id))crossed.add(a.id);
      }
    }
    assert.ok(crossed.size);
  }
});

test('seeded stone pockets contain multiple pebbles per cell, with separate boulder footprints',()=>{
  const rocks=reviewRockLayout(map),pebbles=new Map();
  for(const p of rocks.slice(0,2).flat()){
    const i=cell(p.x,p.z);
    pebbles.set(i,(pebbles.get(i)??0)+1);
    assert.equal(map.navigation.allowedCells[i],false);
    assert.notEqual(map.cells[i].terrain,'obstacle');
  }
  assert.ok(Math.max(...pebbles.values())>=3);
  const boulders=rocks.slice(3).flat().filter(p=>p.blocker);
  assert.equal(boulders.length,map.cells.filter(c=>c.terrain==='obstacle').length);
  assert.ok(boulders.every(p=>map.cells[cell(p.x,p.z)].terrain==='obstacle'));
  assert.deepEqual(rocks,reviewRockLayout(map));
});
