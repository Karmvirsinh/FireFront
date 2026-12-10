export const HEAT_RADIUS = 2.4;
export const MAX_HEAT_DAMAGE = 36;

// Illustrative health units. Use the strongest nearby flame so a cluster
// cannot turn proximity into the existing instantaneous contact rule.
export function heatDamageRate(map, cells, x, z) {
  const range = HEAT_RADIUS / map.cellSize;
  let nearest = range;
  for (let row=Math.max(0,Math.floor(z-range)); row<=Math.min(map.height-1,Math.floor(z+range)); row++) {
    for (let col=Math.max(0,Math.floor(x-range)); col<=Math.min(map.width-1,Math.floor(x+range)); col++) {
      if (cells[row*map.width+col].state !== 'burning') continue;
      nearest = Math.min(nearest, Math.hypot(col+.5-x,row+.5-z));
    }
  }
  return MAX_HEAT_DAMAGE * (1-nearest/range)**2;
}

export function applyHeatExposure(agent, map, cells, seconds) {
  agent.heatRate = heatDamageRate(map,cells,agent.x,agent.z);
  agent.health = Math.max(0, agent.health-agent.heatRate*seconds);
  return agent.health <= 0;
}
