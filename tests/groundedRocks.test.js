import assert from 'node:assert/strict';
import test from 'node:test';
import { fitRock } from '../src/world/generation/rockContact.js';
import { createRockReview,createTreadReview } from '../src/world/generation/createTreadReview.js';
import models from '../src/world/generation/data/groundedRockModels.json' with {type:'json'};
import { findPath } from '../src/agents/findPath.js';
import { getSafeCells } from '../src/world/mapContract.js';
import { createEvacuationSimulation } from '../src/simulation/createEvacuationSimulation.js';
import { AGENT_CONFIG } from '../src/agents/agentConfig.js';

const meadow={width:8,height:8,cellSize:.5,elevation:{
  cornerHeights:Array.from({length:81},(_,i)=>(i%9)*.15-Math.floor(i/9)*.09),
}};
const river=createRockReview(1);

test('flat slab seats on the actual slope and rotates around its normal',()=>{
  const point={x:4.3,z:4.2,width:.21,angle:.8,burial:.008,slab:true};
  const fit=fitRock(meadow,models['nature-flat'],point);
  assert.ok(fit);
  const normal=[-.30,1,.18],length=Math.hypot(...normal);
  fit.basis[1].forEach((value,i)=>assert.ok(Math.abs(value-normal[i]/length)<1e-10));
  const turned=fitRock(meadow,models['nature-flat'],{...point,angle:2});
  assert.deepEqual(turned.basis[1],fit.basis[1]);
  assert.notDeepEqual(turned.basis[0],fit.basis[0]);
  assert.ok(fit.y<point.x*.15-point.z*.09);
});

test('rock review is deterministic and reserves only fitted footprints outside access and fuel',()=>{
  assert.deepEqual(createRockReview(1),river);
  assert.ok(river.rockPlacements.some(p=>p.blocker&&p.width>.65&&p.cells.length>1));
  for(const seed of [0,1,2,3,4,5]){
    const map=seed===1?river:createRockReview(seed),base=createTreadReview(seed);
    assert.deepEqual(map.elevation,base.elevation);
    assert.deepEqual(map.water,base.water);
    assert.deepEqual(map.pathNetwork,base.pathNetwork);
    assert.deepEqual(map.navigation,base.navigation);
    assert.deepEqual(map.camps,base.camps);
    assert.deepEqual(map.buildings,base.buildings);
    assert.ok(map.cells.every((c,i)=>c.fuelType===base.cells[i].fuelType));
    const protectedCells=new Set(map.camps.flatMap(c=>[...c.clearingCells,...c.setbackCells]));
    const claimed=new Set();
    for(const p of map.rockPlacements){
      const placed=fitRock(map,models[p.model],p);
      assert.deepEqual(placed.cells,p.cells);
      assert.equal(placed.y,p.y);
      for(const i of p.cells){
        assert.ok(!map.navigation.allowedCells[i]&&!protectedCells.has(i));
        assert.ok(!['water','bridge','building'].includes(map.cells[i].terrain));
        if(p.blocker){
          assert.equal(map.cells[i].terrain,'obstacle');
          assert.equal(map.cells[i].walkable,false);
          assert.ok(!claimed.has(i));
          claimed.add(i);
        }else assert.notEqual(map.cells[i].terrain,'obstacle');
      }
    }
    assert.equal(map.cells.filter(c=>c.terrain==='obstacle').length,claimed.size);
    const unsafe=new Uint8Array(map.cells.length),goals=getSafeCells(map);
    assert.equal(map.spawnCells.length,20);
    for(const i of map.spawnCells)assert.ok(findPath(map,i,goals,unsafe));
  }
});

test('seed 1 keeps its v23 bridge replay positions with the new rocks',()=>{
  const config={...AGENT_CONFIG,awareness:'local',embodiedAgents:true};
  const before=createEvacuationSimulation(createTreadReview(1),config);
  const after=createEvacuationSimulation(river,config);
  for(const sim of [before,after])assert.ok(sim.select(30)&&sim.start());
  for(let step=0;step<450;step++){
    before.advance(.05);after.advance(.05);
    if(step%20===0)assert.deepEqual(before.agents.agents.map(a=>[a.cell,a.x,a.z,a.state]),
      after.agents.agents.map(a=>[a.cell,a.x,a.z,a.state]));
  }
});
