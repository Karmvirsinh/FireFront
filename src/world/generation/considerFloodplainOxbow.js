import { sampleTerrainHeight } from '../terrain.js';
import { basinSample } from '../waterSurface.js';
import { seedStream } from './seed.js';
import { addOxbow, findOxbowBends } from './addOxbow.js';
import { carveWaterCourse, extendWoodenApproaches } from './addSeededRiver.js';
import { validateWaterMap } from './addSeededWater.js';

const mix=(a,b,t)=>a+(b-a)*t;

export function considerFloodplainOxbow(base,primary,audit) {
  const water=primary.water, river=water?.river;
  if(!river)return primary;
  if(primary.generation.riverCrossingRepair){
    audit?.({event:'oxbow-rejected',reason:'existing river crossing relocation'});return primary;
  }
  const random=seedStream(base.generation.seed,'floodplain-meander-v55');
  if(random()>=.55){audit?.({event:'oxbow-skipped',reason:'ordinary river selection'});return primary;}

  const originalCut=addOxbow(base,primary,audit,undefined,true);
  if(originalCut!==primary)return originalCut;
  const protectedCells=new Set([...base.spawnCells,...base.buildings.flatMap(b=>[...b.cells,b.entrance]),
    ...base.camps.flatMap(c=>[...c.clearingCells,...c.setbackCells,...c.connectionCells])]);
  const infrastructure=[...new Set([...protectedCells,...base.pathNetwork.trailCells,
    ...water.bridges.flatMap(b=>[...b.cells,...b.banks])])];
  const axis=river.axis, lateral=axis==='x'?'z':'x';
  const extent=axis==='x'?base.height:base.width;
  const windows=[];
  for(let i=8;i<river.points.length-24;i+=4)windows.push({i,rank:random()});
  windows.sort((a,b)=>a.rank-b.rank);

  const trials=[];
  let eligible=0,tight=0;
  const reject=reason=>{audit?.({event:'meander-rejected',reason});return null;};
  const ground=p=>sampleTerrainHeight(base,p.x,p.z);
  for(const {i} of windows.slice(0,22)){
    const n=random()<.5?13:17;
    const a=river.points[i], b=river.points[i+n];
    const fall=a.level-b.level;
    if(fall<.015||fall>.26||Math.abs(a[lateral]-b[lateral])>4){
      reject('no short downhill neck');continue;
    }
    for(const side of [-1,1]){
      const shoulders=[.25,.5,.75].flatMap(t=>[3,7,11].map(offset=>{
        const p={x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),level:mix(a.level,b.level,t)};
        p[lateral]+=side*offset;
        return p;
      }));
      if(shoulders.some(p=>p[lateral]<7||p[lateral]>extent-7
        || (water.basin&&basinSample(water.basin,p.x,p.z).edge<5))){
        reject('floodplain margin or receiving basin');continue;
      }
      const heights=shoulders.map(ground);
      if(Math.max(...heights)-Math.min(...heights)>.65
        || shoulders.some((p,j)=>Math.abs(heights[j]-p.level)>.55)){
        reject('floodplain relief or elevation');continue;
      }
      eligible++;

      // Survey several sweeping courses on the measured floodplain. Only
      // retain a candidate if the entire meander works as an active river.
      const proposals=[7,9,11].map(depth=>{
        const arc=river.points.slice(i,i+n+1).map((p,j)=>{
          if(j===0||j===n)return p;
          const t=(p[axis]-a[axis])/(b[axis]-a[axis]);
          return {...p,[lateral]:mix(a[lateral],b[lateral],t)+side*depth*Math.sin(Math.PI*t)**2,
            level:mix(a.level,b.level,t), radius:mix(a.radius,b.radius,t)};
        });
        const cost=arc.reduce((sum,p)=>sum+Math.abs(ground(p)-p.level-.14),0)+random()*.12;
        return {arc,cost};
      }).sort((left,right)=>left.cost-right.cost);
      for(const {arc,cost} of proposals){
        if(infrastructure.some(cell=>arc.some(p=>Math.hypot(p.x-cell%base.width-.5,
          p.z-Math.floor(cell/base.width)-.5)<p.radius+2.8))){
          reject('meander conflicts with infrastructure');continue;
        }
        const channel={...river,points:[...river.points.slice(0,i),...arc,...river.points.slice(i+n+1)]};
        if(!findOxbowBends(channel,{start:i,end:i+n}).length){
          reject('bend cannot leave a dry cutoff');continue;
        }
        tight++;
        trials.push({channel,cost,start:i,end:i+n});
        break;
      }
    }
  }
  audit?.({event:'meander-survey',eligible,tight});
  trials.sort((a,b)=>a.cost-b.cost);
  for(const {channel,start,end} of trials.slice(0,2)){
    const candidate=carveWaterCourse(base,{...water,river:channel},protectedCells,reject,true);
    if(!candidate)continue;
    extendWoodenApproaches(candidate,protectedCells);
    if(JSON.stringify(candidate.water.bridges)!==JSON.stringify(water.bridges)){
      reject('meander changes bridge landings');continue;
    }
    candidate.generation={...primary.generation};
    try{validateWaterMap(candidate);}catch{reject('active meander failed starting network');continue;}
    const cutoff=addOxbow(base,candidate,audit,{start,end},true);
    if(cutoff!==candidate){
      cutoff.generation.oxbow.prospectiveMeander=true;
      return cutoff;
    }
  }
  return primary;
}
