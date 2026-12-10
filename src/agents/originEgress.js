import { getOrigins } from '../world/mapContract.js';
import { sampleTraversalHeight } from '../world/terrain.js';

export function createOriginEgress(map, traffic) {
  const bySpawn = new Map();
  for (const origin of getOrigins(map)) {
    if (!origin.egress) continue;
    origin.spawnCells.forEach((cell, index) => bySpawn.set(cell, { origin, index }));
  }

  const exits = new Map();
  const position = (x, z) => ({ x, z, cell: Math.floor(z) * map.width + Math.floor(x) });
  function seat(agent) {
    const assignment = bySpawn.get(agent.cell);
    if (!assignment) return;
    const { origin, index } = assignment;
    const { threshold, dx, dz } = origin.egress;
    const depth = .85 + Math.floor(index / 2) * .48;
    const side = index % 2 === 0 ? -.64 : .64;
    if (!exits.has(origin.id)) exits.set(origin.id, { next: 0, retired: new Set() });
    const center = { x: threshold.x + dx * depth, z: threshold.z + dz * depth };
    Object.assign(agent, position(center.x + dz * side, center.z - dx * side), {
      originId: origin.id, originExit: origin.egress,
      exitOrder: index, exitCenter: center,
    });
  }

  function advance(agent, budget, unsafe) {
    const exit = agent.originExit, queue = exits.get(agent.originId);
    if (queue.next !== agent.exitOrder || unsafe[exit.entrance]) return;
    if (budget <= 0) return;
    const tx = exit.entrance % map.width + .5, tz = Math.floor(exit.entrance / map.width) + .5;
    agent.state = 'evacuating';
    // The interior aisle and threshold are separate from the public graph.
    // At the exterior center the regular planner takes ownership again.
    for (const target of [agent.exitCenter, { x: tx, z: tz }]) {
      if (!target) continue;
      const dx = target.x - agent.x, dz = target.z - agent.z;
      const distance = Math.hypot(dx, dz);
      if (distance > 1e-9) {
        const amount = traffic.limit(agent, agent.x, agent.z, dx / distance, dz / distance, Math.min(budget, distance));
        Object.assign(agent, position(agent.x + dx / distance * amount, agent.z + dz / distance * amount));
        budget -= amount;
        if (amount + 1e-9 < distance) return;
      }
      agent.exitCenter = null;
    }
    Object.assign(agent, position(tx, tz));
    agent.originExit = null;
    queue.next++;
    while (queue.retired.delete(queue.next)) queue.next++;
  }

  function retire(agent) {
    if (!agent.originExit) return;
    const queue = exits.get(agent.originId);
    queue.retired.add(agent.exitOrder);
    while (queue.retired.delete(queue.next)) queue.next++;
    agent.originExit = null;
    agent.exitCenter = null;
  }
  return { seat, advance, retire, reset() { exits.clear(); } };
}

// Used by both renderers, including boot contact for a stride across the sill.
export function sampleAgentHeight(map, agent, x, z) {
  const ground = sampleTraversalHeight(map, x, z);
  const exit = agent.originExit;
  if (!exit) return ground;
  const depth = (x - exit.threshold.x) * exit.dx + (z - exit.threshold.z) * exit.dz;
  const ramp = Math.min(1, Math.max(0, -depth * 2));
  return exit.floorY + (ground - exit.floorY) * ramp;
}
