import { sampleWaterSurface } from './waterSurface.js';
import { riverSample } from './riverSurface.js';
import { sampleTraversalHeight } from './terrain.js';

// Judge the crossing relative to its own water level, at the actual wet span.
export function bridgeDesign(map, bridge) {
  const wet = new Set(map.water.wetCells);
  const span = (bridge.cells.length + 1) * map.cellSize;
  let clearance = 0;
  for (const i of bridge.cells) {
    if (!wet.has(i)) continue;
    const x=i%map.width+.5,z=Math.floor(i/map.width)+.5;
    const y = sampleTraversalHeight(map,x,z);
    const level = map.water.tributaryWetCells?.includes(i) ? sampleWaterSurface(map.water,x,z).level : map.water.river ? riverSample(map.water.river,x,z).level : map.water.basin.level;
    clearance = Math.max(clearance,y-level);
  }
  return span <= 7 && clearance <= .45 ? 'low' : 'raised';
}
