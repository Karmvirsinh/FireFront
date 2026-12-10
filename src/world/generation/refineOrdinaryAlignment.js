import { neighbors } from '../../agents/findPath.js';
import { terrainTrailCell } from './trailTerrain.js';
import { traceTread, treadPoint } from './trailTread.js';
import { createForestVegetation } from './createForestVegetation.js';
import { applySurfaceFuelCover } from './surfaceFuelCover.js';
import { seedStream } from './seed.js';

// The joined tread's outermost possible feather is .22 + .16 + .21 + .055.
export const ORDINARY_TREAD_HALF_WIDTH = .645;
const blocked = new Set(['obstacle', 'water', 'bridge', 'building']);
const key = (a, b) => Math.min(a, b) + ':' + Math.max(a, b);
const length = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const stepCount = (w, a, b) => Math.abs(a % w - b % w) + Math.abs(Math.floor(a / w) - Math.floor(b / w));
const bendCost = points => points.slice(1, -1).reduce((sum, p, i) => {
  const a = points[i], b = points[i + 2], span = length(a, p) * length(p, b);
  const cosine = ((p.x - a.x) * (b.x - p.x) + (p.z - a.z) * (b.z - p.z)) / span;
  return sum + 1 - Math.min(1, cosine);
}, 0);

// Check the whole strip, including the round joins. For each encountered
// logical tile, the caller checks all intersecting fine terrain triangles.
export function ordinaryTreadStrip(map, a, b, inspect) {
  const radius = ORDINARY_TREAD_HALF_WIDTH;
  const x0 = Math.floor(Math.min(a.x, b.x) - radius), x1 = Math.floor(Math.max(a.x, b.x) + radius);
  const z0 = Math.floor(Math.min(a.z, b.z) - radius), z1 = Math.floor(Math.max(a.z, b.z) + radius);
  const dx = b.x - a.x, dz = b.z - a.z, span = dx * dx + dz * dz;
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
    // The nearest point to the square's center provides a cheap conservative
    // rejection before the exact segment/rectangle and corner distance tests.
    const t = span ? Math.min(1, Math.max(0, ((x + .5 - a.x) * dx + (z + .5 - a.z) * dz) / span)) : 0;
    if (Math.hypot(x + .5 - a.x - dx*t, z + .5 - a.z - dz*t) > radius + Math.SQRT1_2) continue;
    const [p, q] = [a,b].map(p => Math.hypot(Math.max(x-p.x,0,p.x-x-1),Math.max(z-p.z,0,p.z-z-1)));
    let near = Math.min(p,q);
    for (const cx of [x,x+1]) for (const cz of [z,z+1]) {
      const u = span ? Math.min(1, Math.max(0, ((cx-a.x)*dx+(cz-a.z)*dz)/span)) : 0;
      near = Math.min(near, Math.hypot(cx-a.x-dx*u,cz-a.z-dz*u));
    }
    // A segment may cross the tile without passing close to its corners.
    let enter = 0, leave = 1;
    for (const [from, delta, low] of [[a.x,dx,x],[a.z,dz,z]]) {
      if (!delta) { if (from < low || from > low+1) leave = -1; continue; }
      const left = (low-from)/delta, right = (low+1-from)/delta;
      enter = Math.max(enter,Math.min(left,right));
      leave = Math.min(leave,Math.max(left,right));
    }
    if (near > radius && enter > leave) continue;
    if (x<0 || x>=map.width || z<0 || z>=map.height || !inspect(z*map.width+x)) return false;
  }
  return true;
}

function smoothGuide(points, reach, fraction) {
  const end = points.length - 1;
  return points.map((p,i) => {
    if (i === 0 || i === end) return p;
    if (!reach) return { x:points[0].x+(points[end].x-points[0].x)*i/end,
      z:points[0].z+(points[end].z-points[0].z)*i/end };
    let x=0,z=0,total=0;
    for(let j=Math.max(0,i-reach);j<=Math.min(end,i+reach);j++){
      const weight=(reach+1-Math.abs(i-j))**2;
      x+=points[j].x*weight;z+=points[j].z*weight;total+=weight;
    }
    const blend = fraction * Math.min(1, Math.min(i,end-i)/3);
    return {x:p.x+(x/total-p.x)*blend,z:p.z+(z/total-p.z)*blend};
  });
}

function ordinaryChains(map, pinned) {
  const graph = new Map();
  for (const line of map.pathNetwork.treadLines) for(let n=1;n<line.length;n++){
    const a=line[n-1],b=line[n];
    if (!graph.has(a))graph.set(a,new Set());
    if (!graph.has(b))graph.set(b,new Set());
    graph.get(a).add(b);
    graph.get(b).add(a);
  }
  for(const [i,adjacent] of graph){
    if(adjacent.size !== 2 || map.cells[i].terrain!=='route'
      || neighbors(map,i).some(j=>!adjacent.has(j)))pinned.add(i);
  }
  const walked=new Set(),chains=[];
  for(const [i,adjacent] of graph){
    if(!pinned.has(i))continue;
    for(const j of adjacent){
      if(walked.has(key(i,j)))continue;
      const chain=[i,j];walked.add(key(i,j));
      while(!pinned.has(chain.at(-1))){
        const a=chain.at(-1),prev=chain.at(-2);
        const next=[...graph.get(a)].find(index=>index!==prev);
        if(walked.has(key(a,next)))break;
        chain.push(next);walked.add(key(a,next));
      }
      chains.push(chain);
    }
  }
  // Closed cycles with no fixed node still retain an anchor.
  for(const [i,adjacent] of graph)for(const j of adjacent)
    if(!walked.has(key(i,j))&&i<j)chains.push([i,j]);
  return chains;
}

export function refineOrdinaryAlignment(map) {
  const { width:w, height:h, cells, navigation, pathNetwork } = map;
  const campBody = new Set(map.camps.flatMap(c=>c.clearingCells));
  const pinned = new Set([...map.spawnCells, ...Object.keys(navigation.mountainLinks??{}).map(Number),
    ...pathNetwork.attachments.flatMap(a=>a.cells), ...campBody]);
  for (const bridge of map.water?.bridges??[]) {
    const step=bridge.axis==='x'?1:w;
    for(const i of [...bridge.cells,...bridge.banks,bridge.banks[0]-step,bridge.banks[1]+step])pinned.add(i);
  }
  // Mountain endpoints and the immediate joins retain their surveyed approach.
  for (const [cell, adjacent] of Object.entries(navigation.mountainLinks??{})) {
    pinned.add(Number(cell));
    adjacent.forEach(i=>pinned.add(i));
  }
  const solidRocks=new Set(map.rockPlacements.filter(r=>r.blocker).flatMap(r=>r.cells));
  const chains=ordinaryChains(map,pinned);
  const allowed=navigation.allowedCells, rerouted=new Set(), removed=new Set(), joins=new Set();
  const safeStrip=new Map();
  const clear=i=>{
    if(!safeStrip.has(i))safeStrip.set(i,!blocked.has(cells[i].terrain)&&!solidRocks.has(i)&&terrainTrailCell(map,i));
    return safeStrip.get(i);
  };
  const cardinal=i=>[i-w,i+w,i%w>0?i-1:-1,i%w<w-1?i+1:-1].filter(j=>j>=0&&j<w*h);
  const originalEdgeNeighbors=(i,j)=>neighbors(map,i).includes(j);
  for(const chain of chains){
    if(chain.length<7 || chain[0]===chain.at(-1))continue;
    let runs=chain.map(cell=>({cell,...treadPoint(map,cell)}));
    for(let start=0;start<runs.length-6;start++){
      const remaining = runs.length-1-start;
      const ends=[Math.min(remaining,90),Math.min(remaining,48),Math.min(remaining,27),Math.min(remaining,15),Math.min(remaining,8)];
      for(const span of new Set(ends)){
        const end=start+span, old=runs.slice(start,end+1), own=new Set(old.map(p=>p.cell));
        const previous=runs[start-1], next=runs[end+1];
        const context=points=>[...(previous?[previous]:[]),...points,...(next?[next]:[])];
        const cost=bendCost(context(old));
        if(cost<1)continue;
        const fits=(proposed)=>{
          const ids=new Map(proposed.map((p,n)=>[p.cell,n]));
          if(ids.size!==proposed.length||proposed.length>old.length+1)return false;
          return proposed.every((p,n)=>{
            const i=p.cell;
            if(i<0||i>=cells.length||!clear(i)||!old.some(q=>length(p,q)<=3))return false;
            if(n>0&&n<proposed.length-1&&(pinned.has(i)||allowed[i]&&!own.has(i)))return false;
            for(const j of cardinal(i)){
              if(ids.has(j)&&Math.abs(ids.get(j)-n)!==1)return false;
              if(allowed[j]&&!own.has(j)&&!ids.has(j)
                && !(n===0||n===proposed.length-1))return false;
              if(allowed[j]&&!own.has(j)&&!ids.has(j)&&!originalEdgeNeighbors(i,j))return false;
            }
            return !n || (stepCount(w,i,proposed[n-1].cell)===1
              && ordinaryTreadStrip(map,proposed[n-1],p,clear));
          });
        };
        const candidates=[[0,1],[12,1],[8,1],[5,1],[3,1],[6,.62],[3,.62]]
          .map(([reach,fraction])=>traceTread(smoothGuide(old,reach,fraction),w))
          .map(points=>({ points, cost:bendCost(context(points)) }))
          .sort((a,b)=>a.cost-b.cost);
        const best=candidates.find(c=>c.cost < cost*.60 && fits(c.points));
        if(!best)continue;
        joins.add(old[0].cell);
        joins.add(old.at(-1).cell);
        const kept=new Set(best.points.map(p=>p.cell));
        for(const {cell} of old)if(!kept.has(cell)){
          allowed[cell]=false;removed.add(cell);delete pathNetwork.treadPoints[cell];
          rerouted.delete(cell);
        }
        for(const {cell,x,z} of best.points.slice(1,-1)){
          pathNetwork.treadPoints[cell]={x,z};
          rerouted.add(cell);
          allowed[cell]=true;
          removed.delete(cell);
          if(!own.has(cell))cells[cell]={terrain:'route',fuelType:'none',walkable:true};
        }
        runs=[...runs.slice(0,start),...best.points,...runs.slice(end+1)];
        start+=best.points.length-2;
        break;
      }
    }
    chain.splice(0,chain.length,...runs.map(p=>p.cell));
  }
  if(!rerouted.size)return joins;

  // Put back the same seeded ground cover on abandoned tread. Discard buried
  // obstacle classifications because no boulder was placed at those sites.
  const { seed, settings } = map.generation;
  const ecology = createForestVegetation(settings,seedStream(seed,'forest-regions-v2'),seedStream(seed,'rocks'));
  const setbacks = new Set(map.camps.flatMap(c=>c.setbackCells));
  for(const cell of removed)cells[cell]=setbacks.has(cell)||ecology[cell].terrain==='obstacle'
    ? {terrain:'clearing',fuelType:'none',walkable:true,surfaceCover:'bare'} : ecology[cell];
  applySurfaceFuelCover(map, cell=>removed.has(cell));
  pathNetwork.treadLines=chains;
  pathNetwork.trailCells=[...new Set(chains.flat())].sort((a,b)=>a-b);
  pathNetwork.centerlines=chains.filter(line=>line.every(i=>!navigation.mountainLinks?.[i]))
    .map(line=>line.map(i=>({x:i%w,z:Math.floor(i/w)})));
  pathNetwork.alignedTreadCells={...pathNetwork.alignedTreadCells,...Object.fromEntries([...rerouted].map(i=>[i,true]))};
  pathNetwork.ordinaryAlignedCells=[...rerouted];
  return joins;
}
