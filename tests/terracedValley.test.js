import assert from 'node:assert/strict';
import test from 'node:test';
import { createTerracedValley } from '../src/world/generation/createTerracedValley.js';
import { terrainTrailEdge, validateTrailTerrain } from '../src/world/generation/trailTerrain.js';
import { treadPoint } from '../src/world/generation/trailTread.js';
import { sampleTerrainHeight, sampleTraversalHeight } from '../src/world/terrain.js';
import { findPath } from '../src/agents/findPath.js';
import { AGENT_CONFIG } from '../src/agents/agentConfig.js';
import { getSafeCells } from '../src/world/mapContract.js';
import { createEvacuationSimulation } from '../src/simulation/createEvacuationSimulation.js';
import { createTrailFinish } from '../src/rendering/trailFinish.js';
import { valleyRockLayout } from '../src/rendering/createValleyRocks.js';
import { basinSample } from '../src/world/waterSurface.js';

const valley=createTerracedValley(5);
const crossing=valley.water.bridges[0];
const cellOf=(map,x,z)=>Math.floor(z)*map.width+Math.floor(x);

test('water-first valley preserves both settlement counts, shelf relief and initial routes',()=>{
  assert.deepEqual(createTerracedValley(5),valley);
  assert.equal(valley.elevation.surface.cornerHeights.length,257**2);
  assert.equal(valley.elevation.generation.axis,'x');
  const other=createTerracedValley(6);
  assert.notEqual(valley.elevation.generation.crossing,other.elevation.generation.crossing);
  assert.equal(createTerracedValley(12).elevation.generation.axis,'z');
  assert.equal(createTerracedValley(30).generation.waterLayout.actual,'dry');
  assert.deepEqual([valley.origins.length,other.origins.length],[2,3]);
  for(const map of [valley,other]){
    const water=map.water;
    const heights=map.elevation.surface.cornerHeights;
    assert.ok(Math.max(...heights)-Math.min(...heights)>5);
    const outlet=water.river.points.at(-1);
    assert.ok(basinSample(water.basin,outlet.x,outlet.z).edge<0);
    assert.ok(water.river.points.every((p,i)=>!i||p.level<=water.river.points[i-1].level+1e-8));
    assert.equal(map.camps.length,2);
    assert.equal(map.spawnCells.length,20);
    const wet=new Set(water.wetCells);
    for(const camp of map.camps){
      assert.ok(sampleTerrainHeight(map,camp.x+.5,camp.z+.5)>water.basin.level+1);
      assert.ok(camp.setbackCells.every(i=>!wet.has(i)&&map.cells[i].fuelType==='none'));
    }
    const clear=new Uint8Array(map.cells.length),goals=getSafeCells(map);
    for(const start of map.spawnCells){
      const a=findPath(map,start,goals,clear),b=findPath(map,start,goals,clear,'dijkstra');
      assert.ok(a&&b);
      assert.equal(a.length,b.length);
    }
    validateTrailTerrain(map);
  }
});

test('rendered tread and walking waypoints share adjacent legal cells',()=>{
  let diagonalSegments=0;
  for(const line of valley.pathNetwork.treadLines)for(let n=1;n<line.length;n++){
    const [a,b]=line.slice(n-1,n+1),from=treadPoint(valley,a),to=treadPoint(valley,b);
    assert.ok(terrainTrailEdge(valley,a,b));
    if(Math.abs(from.x-to.x)>.02&&Math.abs(from.z-to.z)>.02)diagonalSegments++;
    for(let k=0;k<=24;k++){
      const x=from.x+(to.x-from.x)*k/24,z=from.z+(to.z-from.z)*k/24;
      assert.ok([a,b].includes(cellOf(valley,x,z)));
    }
  }
  assert.ok(diagonalSegments>50);
  const pixels=createTrailFinish(valley);
  const [pebbles,stones,boulders]=valleyRockLayout(valley);
  assert.ok(pixels.some((v,i)=>i%4===0&&v>240));
  assert.ok(pebbles.length&&stones.length&&boulders.length);
  assert.deepEqual(valleyRockLayout(valley),[pebbles,stones,boulders]);
  assert.ok(boulders.every(p=>!valley.cells[cellOf(valley,p.x,p.z)].walkable));
});

test('both planners walk onto and off the wooden bridge without moving through open water',()=>{
  for(const planner of ['astar','dijkstra']){
    const sim=createEvacuationSimulation(valley,{...AGENT_CONFIG,awareness:'local',planner,embodiedAgents:true});
    const water=valley.water.wetCells.find(i=>valley.cells[i].terrain==='water');
    assert.equal(sim.select(water),false);
    assert.ok(sim.select(43)&&sim.start());
    const boarded=new Set(),landed=new Set(),deck=new Set(crossing.cells);
    const farBank=crossing.banks[0];
    for(let step=0;step<1000&&!landed.size;step++){
      sim.advance(.05);
      for(const agent of sim.agents.agents){
        assert.notEqual(valley.cells[agent.cell].terrain,'water');
        if(deck.has(agent.cell)){
          boarded.add(agent.id);
          assert.ok(sampleTraversalHeight(valley,agent.x,agent.z)>=sampleTerrainHeight(valley,agent.x,agent.z));
        }
        if(boarded.has(agent.id)&&agent.cell===farBank)landed.add(agent.id);
      }
    }
    assert.ok(boarded.size&&landed.size);
    sim.reset();
    assert.equal(sim.agents.counts().waiting,20);
    const plank=crossing.cells[Math.floor(crossing.cells.length/2)];
    assert.ok(sim.select(plank)&&sim.start());
    for(let step=0;step<520&&!sim.fire.cells[plank].collapsed;step++)sim.advance(.05);
    assert.ok(sim.fire.cells[plank].collapsed);
    sim.reset();
    assert.equal(sim.agents.counts().waiting,20);
    for(const i of crossing.cells)assert.ok(!sim.fire.cells[i].collapsed);
  }
});
