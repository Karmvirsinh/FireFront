import { sampleTerrainHeight } from '../terrain.js';
import { riverSample } from '../riverSurface.js';
import { rasterWaterFootprint, sampleWaterSurface } from '../waterSurface.js';
import { carveWaterCourse, extendWoodenApproaches } from './addSeededRiver.js';
import { validateWaterMap } from './addSeededWater.js';
import { seedStream } from './seed.js';

const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
const lerp = (a,b,t) => a+(b-a)*t;

// The main router is longitudinally monotone. A cutoff replaces one
// segment of a real bend with its chord while preserving the station spacing.
export function findOxbowBends(river, window) {
  const {points,axis} = river;
  const side = axis==='x'?'z':'x';
  const bends = [];
  const first=window?.start??8;
  const limit=window ? window.end-8 : points.length-17;
  for(let start=first;start<limit;start+=2){
    const a=points[start];
    for(let span=9;span<=21 && start+span<points.length-8 && (!window || start+span<=window.end);span+=2){
      const end=start+span,b=points[end],chord=distance(a,b);
      const fall=a.level-b.level;
      if(chord>18 || fall<.008 || fall>.30)continue;
      const original=points.slice(start,end+1);
      const length=original.reduce((sum,p,i)=>i?sum+distance(p,original[i-1]):0,0);
      if(length<chord*1.25)continue;
      const cutoff=original.map(p=>{
        const t=(p[axis]-a[axis])/(b[axis]-a[axis]);
        return {...p,[side]:lerp(a[side],b[side],t),level:lerp(a.level,b.level,t),radius:lerp(a.radius,b.radius,t)};
      });
      const channel={...river,points:[...points.slice(0,start),...cutoff,...points.slice(end+1)]};
      const poolLevel=b.level-.04;
      const sections=[];
      let section=[];
      for(const p of original){
        const radius=p.radius*.76;
        if(riverSample(channel,p.x,p.z).edge-radius>=2.7) section.push({...p,radius,level:poolLevel});
        else if(section.length){sections.push(section);section=[];}
      }
      if(section.length)sections.push(section);
      const loop=sections.sort((left,right)=>right.length-left.length)[0];
      if(loop?.length>=5 && distance(loop[0],loop.at(-1))>=3) {
        bends.push({channel,loop:{axis,direction:river.direction,points:loop},cutoff,length,chord,start,end});
      }
    }
  }
  return bends;
}

export function addOxbow(base, primary, audit, window, shapeRemnant = false) {
  const original=primary.water;
  if(!original?.river)return primary;
  if(primary.generation.riverCrossingRepair){audit?.({event:'oxbow-rejected',reason:'existing crossing relocation'});return primary;}
  const bends=findOxbowBends(original.river,window);
  audit?.({event:'oxbow-survey',suitableBends:bends.length});
  if(!bends.length)return primary;

  const random=seedStream(base.generation.seed,'oxbow-cutoff-v53');
  const candidates=bends.map(bend=>({...bend,rank:bend.length/bend.chord+random()*.12}))
    .sort((a,b)=>b.rank-a.rank || a.start-b.start || a.end-b.end).slice(0,3);
  const protectedCells=new Set([...base.spawnCells,...base.buildings.flatMap(b=>[...b.cells,b.entrance]),
    ...base.camps.flatMap(c=>[...c.clearingCells,...c.setbackCells,...c.connectionCells])]);
  const trail=base.navigation.allowedCells.flatMap((allowed,i)=>allowed?[i]:[]);
  const crossings=original.bridges.flatMap(b=>[...b.cells,...b.banks]);
  const reject=reason=>{audit?.({event:'oxbow-rejected',reason});return null;};
  for(const {channel,loop:trimmed,cutoff,length,chord,start,end} of candidates){
    const loop=shapeRemnant ? shapeFormerBed(primary,trimmed) : trimmed;
    const area=[...cutoff,...loop.points];
    const ground=area.flatMap(p=>[0,-2,2].map(offset=>sampleTerrainHeight(base,
      p.x+(channel.axis==='z'?offset:0),p.z+(channel.axis==='x'?offset:0))));
    if(Math.max(...ground)-Math.min(...ground)>.85 ||
       area.some(p=>Math.abs(sampleTerrainHeight(base,p.x,p.z)-p.level)>.60)){
      reject('cutoff is not on a low floodplain');continue;
    }
    const near=(i,padding)=>area.some(p=>Math.hypot(p.x-i%base.width-.5,p.z-Math.floor(i/base.width)-.5)<p.radius+padding);
    const abandoned=original.river.points.slice(start,end+1);
    if(crossings.some(i=>near(i,4) || abandoned.some(p=>Math.hypot(p.x-i%base.width-.5,p.z-Math.floor(i/base.width)-.5)<p.radius+4)) ||
       trail.some(i=>near(i,1.6))){
      reject('cutoff or loop conflicts with a trail or landing');continue;
    }
    const water={...original,river:channel,oxbow:loop};
    const candidate=carveWaterCourse(base,water,protectedCells,reject,true);
    if(!candidate)continue;
    extendWoodenApproaches(candidate,protectedCells);
    if(JSON.stringify(candidate.water.bridges)!==JSON.stringify(original.bridges)){
      reject('cutoff changes an existing crossing');continue;
    }
    const {width,height}=candidate.elevation.surface;
    const loopMask=rasterWaterFootprint(candidate,candidate.elevation.surface.cornerHeights.map((_,i)=>
      riverSample(loop,i%(width+1)*base.width/width,Math.floor(i/(width+1))*base.height/height)),
      shapeRemnant?candidate.elevation.surface.cornerHeights:undefined);
    const activeMask=rasterWaterFootprint(candidate,candidate.elevation.surface.cornerHeights.map((_,i)=>{
      const x=i%(width+1)*base.width/width,z=Math.floor(i/(width+1))*base.height/height;
      return sampleWaterSurface({...water,oxbow:null},x,z);
    }));
    if(loopMask.size<8 || [...loopMask].some(i=>[i,i-1,i+1,i-base.width,i+base.width,
      i-base.width-1,i-base.width+1,i+base.width-1,i+base.width+1].some(j=>activeMask.has(j)))){
      reject('loop has no continuous dry separation');continue;
    }
    if(shapeRemnant){
      const bed=candidate.elevation.surface.cornerHeights;
      const physical=rasterWaterFootprint(candidate,bed.map((_,i)=>sampleWaterSurface(water,
        i%(width+1)*base.width/width,Math.floor(i/(width+1))*base.height/height)),bed);
      const decks=new Set(candidate.water.bridges.flatMap(b=>b.cells));
      for(const i of candidate.water.wetCells){
        if(physical.has(i)||decks.has(i))continue;
        candidate.cells[i]=base.cells[i];
      }
      if(candidate.water.bridges.some(b=>!b.cells.some(i=>physical.has(i)) || b.banks.some(i=>physical.has(i)))){
        reject('remnant changes bridge water or landings');continue;
      }
      candidate.water.wetCells=[...physical];
    }
    candidate.water.oxbowWetCells=[...loopMask];
    try{
      const result=validateWaterMap({...candidate,generation:{...primary.generation,oxbow:{start,end,length,chord,...(shapeRemnant?{formerReach:abandoned}: {})}}});
      audit?.({event:'oxbow-accepted'});
      return result;
    }catch(error){audit?.({event:'oxbow-rejected',reason:'final route or slope validation',detail:error.message});}
  }
  return primary;
}

// Estimate fill from the abandoned, already graded bed. The neck plugs
// taper into a deeper middle and erode unequally on the two sides.
function shapeFormerBed(primary,loop){
  const points=loop.points;
  return {...loop,points:points.map((p,i)=>{
    const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];
    const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
    const oldDepth=Math.max(.05,p.level-sampleTerrainHeight(primary,p.x,p.z));
    const t=i/(points.length-1);
    const plug=Math.max((1-t)**6,t**8);
    const depth=Math.max(.095,Math.min(.46,oldDepth*(1-.76*plug)));
    const width=side=>{
      const outer=p.radius*.9;
      const bed=sampleTerrainHeight(primary,p.x-side*dz/d*outer,p.z+side*dx/d*outer);
      const shelf=Math.max(.58,Math.min(1.04,.84+(p.level-bed)*.5));
      return Math.max(.50,p.radius*shelf*(1-.69*plug));
    };
    return {...p,section:[width(1),width(-1),depth,1.35,1.45,.16,.18]};
  })};
}
