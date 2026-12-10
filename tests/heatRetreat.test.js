import assert from 'node:assert/strict';
import test from 'node:test';
import { createAgentSimulation } from '../src/agents/createAgentSimulation.js';
import { heatDamageRate } from '../src/agents/heatExposure.js';

function corridor(offTrail) {
  const width = 14, height = 9;
  const at = (x, z) => z * width + x;
  const spawn = at(4,4), gate = at(11,4), goal = at(13,4);
  const cells = Array.from({ length: width * height }, (_, i) => {
    if (i < spawn || i > goal) return { terrain:'water', walkable:false, fuelType:'none' };
    if (offTrail && i === spawn + 1) return { terrain:'vegetation', walkable:true, fuelType:'grass' };
    return { terrain:'route', walkable:true, fuelType:'none' };
  });
  const map = { width, height, cellSize:.5, cells, spawnCells:[spawn], agentCharacters:true,
    fireRules:{heatExposure:true}, navigation:{mode:'path-first',allowedCells:cells.map(cell=>cell.terrain==='route')},
    safeZone:{x:13,z:4,arrivalCells:[goal]} };
  const fire = cells.map(() => ({ state:'unburned' }));
  for (const x of [4,5]) fire[at(x,2)].state = 'burning';
  const unsafe = new Uint8Array(cells.length);
  unsafe[gate] = 1;
  return { map, fire, unsafe, gate };
}

for (const [navigationMode, offTrail, canRetreat] of [
  ['path-first', false, true],
  ['flexible', true, true],
  ['path-first', true, false]
]) {
  test(`${navigationMode} retreat (off-trail first step: ${offTrail})`, () => {
    const {map,fire,unsafe,gate} = corridor(offTrail);
    const agents = createAgentSimulation(map,{population:1,awareness:'global',navigationMode,speedCellsPerSecond:2});
    const agent = agents.agents[0];
    const {x,z} = agent;
    assert.ok(heatDamageRate(map,fire,x,z) > 0);
    assert.equal(heatDamageRate(map,fire,x,z),heatDamageRate(map,fire,x+1,z));
    agents.start();
    for (let i=0;i<100;i++) {
      const before = agent.x;
      agents.advance(.05,unsafe,fire);
      assert.ok(agent.x >= before-1e-8, 'agent must not return toward the same hot spot');
    }
    assert.equal(agents.counts().trapped,1);
    assert.ok(agent.health < 100);
    if (!canRetreat) {
      assert.equal(agent.x,x);
      assert.ok(agent.heatRate > 0);
      return;
    }
    assert.ok(agent.x >= 10.49);
    assert.equal(agent.heatRate,0);
    const health = agent.health;
    agents.advance(.25,unsafe,fire);
    assert.equal(agent.health,health);
    unsafe[gate] = 0;
    for (let i=0;i<80&&agent.state!=='evacuated';i++) agents.advance(.05,unsafe,fire);
    assert.equal(agents.counts().evacuated,1);
    assert.equal(agent.health,health);
  });
}
