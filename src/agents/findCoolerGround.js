import { neighbors } from './findPath.js';

const STEP_LIMIT=6;
const HEAT_EPSILON=1e-6;

// Search only terrain legal for this agent. Allow an equally warm passage,
// but never take a step that raises heat just to find a cooler endpoint.
export function findCoolerGround(map,start,unsafe,direct,graph,heatAt,canAssess) {
  const startHeat=heatAt(start);
  if(startHeat<=HEAT_EPSILON)return null;
  const queue=[{cell:start,depth:0,heat:startHeat,parent:null}];
  const seen=new Map([[start,queue[0]]]);
  let best=queue[0];
  for(let i=0;i<queue.length;i++){
    const from=queue[i];
    if(from.depth===STEP_LIMIT)continue;
    for(const cell of neighbors(map,from.cell,graph)){
      if(seen.has(cell)||!canAssess(cell)||direct[cell]||(unsafe[cell]&&!unsafe[from.cell]))continue;
      const heat=heatAt(cell);
      if(heat>from.heat+HEAT_EPSILON)continue;
      const step={cell,depth:from.depth+1,heat,parent:from};
      seen.set(cell,step);
      queue.push(step);
      if(heat<best.heat-HEAT_EPSILON)best=step;
    }
  }
  if(best===queue[0])return null;
  const path=[];
  for(let at=best;at;at=at.parent)path.push(at.cell);
  return path.reverse();
}
