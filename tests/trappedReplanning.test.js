import assert from 'node:assert/strict';
import test from 'node:test';
import {createAgentSimulation} from '../src/agents/createAgentSimulation.js';

test('Global retries trapped agents when a distant usable connection opens, not for irrelevant fire changes',()=>{
  for(const navigationMode of ['path-first','flexible']){
    const width=12,height=3,spawn=width,goal=width*2-1,cut=width+8;
    const cells=Array.from({length:width*height},(_,i)=>({terrain:i>=spawn&&i<=goal?'route':'water',walkable:i>=spawn&&i<=goal,fuelType:'none'}));
    const map={width,height,cellSize:.5,cells,spawnCells:[spawn],safeZone:{x:width-1,z:1,arrivalCells:[goal]}};
    const agents=createAgentSimulation(map,{population:1,awareness:'global',planner:'dijkstra',navigationMode,speedCellsPerSecond:2});
    const hazards=new Uint8Array(cells.length);hazards[cut]=1;
    const fire=cells.map(()=>({state:'unburned'}));
    agents.start();agents.advance(.05,hazards,fire);
    assert.equal(agents.counts().trapped,1);
    const plans=agents.plans;
    for(let i=0;i<30;i++){hazards[0]^=1;agents.advance(.05,hazards,fire);}
    assert.equal(agents.plans,plans);
    hazards[cut]=0;
    agents.advance(.05,hazards,fire);
    assert.equal(agents.counts().evacuating,1);
    assert.equal(agents.plans,plans+1);
  }
});
