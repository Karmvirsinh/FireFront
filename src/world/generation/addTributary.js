import { sampleTerrainHeight } from '../terrain.js';
import { riverSample } from '../riverSurface.js';
import { basinSample, sampleWaterSurface } from '../waterSurface.js';
import { carveWaterCourse, extendWoodenApproaches } from './addSeededRiver.js';
import { relocateRiverCrossing } from './relocateRiverCrossing.js';
import { validateWaterMap } from './addSeededWater.js';
import { seedStream } from './seed.js';

const maxLength=32;
const lateralLimit=9;

function survey(map, main, join, axis, outward, drift, natural) {
  const side=axis==='x'?'z':'x';
  const point=(row,u)=>({[axis]:join[axis]+row*outward,[side]:join[side]+u});
  const basins=[map.water.basin,map.water.secondaryBasin].filter(Boolean);
  const extent=axis==='x'?map.width:map.height;
  const sideExtent=side==='x'?map.width:map.height;
  const rows=[new Map([[0,{score:0,ground:join.level}]])];
  let best;
  for(let row=1;row<=maxLength;row++){
    const next=new Map();
    const along=point(row,0)[axis];
    const boundary=natural&&(along<=0||along>=extent);
    if(natural && (along<=-1||along>=extent+1))break;
    for(let u=-lateralLimit;u<=lateralLimit;u++){
      const position=point(row,u);
      if(natural){
        if(position[side]<4||position[side]>sideExtent-4)continue;
        position[axis]=Math.max(0,Math.min(extent,along));
      }else if(position.x<4||position.z<4||position.x>map.width-4||position.z>map.height-4)continue;
      const {x,z}=position;
      if((row>5&&riverSample(main,x,z).edge<2.4)||basins.some(b=>basinSample(b,x,z).edge<3.5))continue;
      const ground=sampleTerrainHeight(map,x,z);
      if(row>4&&ground<join.level-.06)continue;
      for(const previousOffset of [u,u-1,u+1]){
        const previous=rows[row-1].get(previousOffset);
        if(!previous)continue;
        // Follow a low corridor while walking back uphill from its outlet.
        const fall=row>4?Math.max(0,previous.ground-ground):0;
        const approach = natural ? (u+main.direction*Math.min(4,row*.46))**2*.05*Math.max(0,1-row/14) : 0;
        const score=previous.score+approach+ground*.20+fall*8+Math.abs(u-previousOffset)*.18+(u-row*drift)**2*.012;
        if(score<(next.get(u)?.score??Infinity))next.set(u,{score,ground,previousOffset});
      }
      const plan=next.get(u);
      if(row<18||!plan||ground<join.level+.26)continue;
      if(natural && !boundary && (along<4||along>extent-4))continue;
      const merit=plan.score/row-(row-18)*.022;
      if(merit<(best?.merit??Infinity))best={row,u,merit,boundary};
    }
    if(!next.size)break;
    rows.push(next);
    if(boundary)break;
  }
  if(!best)return null;

  const points=[];
  let u=best.u;
  for(let row=best.row;row>0;row--){
    points.push(point(row,u));
    u=rows[row].get(u).previousOffset;
  }
  if(best.boundary)points[0][axis]=outward<0?0:extent;
  points.push({x:join.x,z:join.z});
  // Smooth the lattice turns while keeping source and confluence fixed.
  const laterals=points.map(p=>p[side]);
  for(let i=1;i<points.length-1;i++){
    const samples=laterals.slice(Math.max(0,i-2),i+3);
    points[i][side]=samples.reduce((total,value)=>total+value,0)/samples.length;
  }
  let level=join.level;
  for(let i=points.length-1;i>=0;i--){
    const p=points[i], distance=points.length-1-i;
    const grade=sampleTerrainHeight(map,p.x,p.z)-.15;
    if(distance>4)level=Math.max(level+.004,grade);
    else level=join.level+distance*.003;
    p.level=level;
    p.radius=Math.min(join.radius*.56,.87+Math.min(distance,14)*.015);
    // Keep a compact mouth and let nearby valley shoulders inform the reach.
    if(natural && distance>4){
      const position=points[Math.max(0,i-2)], end=points[Math.min(points.length-1,i+2)];
      const dx=end.x-position.x,dz=end.z-position.z,d=Math.hypot(dx,dz);
      const bankRise=Math.max(...[-1,1].map(n=>sampleTerrainHeight(map,p.x-n*dz*2/d,p.z+n*dx*2/d)))-grade-.15;
      p.radius=Math.min(join.radius*.56,p.radius-Math.min(.13,Math.max(0,bankRise)*.25));
    }
  }
  if(points.some((p,i)=>i>0 && points[i-1].level-p.level>.19))return null;
  if(natural && !best.boundary){
    // A short rounded head in the rising bed. Because the bed follows
    // signed distance from the banks, narrowing also reduces depth.
    for(let i=0;i<6;i++){
      const t=i/6;
      points[i].radius*=.56+.44*t*t*(3-2*t);
    }
  }
  return {axis,direction:-outward,points,kind:'tributary'};
}

export function addTributary(map,onAudit,natural=false) {
  const primary=map.water, main=primary?.river;
  if(!main)return map;
  const random=seedStream(map.generation.seed,'tributary-sites-v51');
  onAudit?.({event:'tributary-considered'});
  if(random()>=.55){onAudit?.({event:'tributary-skipped',reason:'seeded single river'});return map;}

  const occupiedCrossings=primary.bridges.flatMap(b=>[...b.cells,...b.banks]);
  const protectedCells=new Set([...occupiedCrossings,...(primary.secondaryWetCells??[]),...(primary.oxbowWetCells??[]),
    ...map.spawnCells,...map.buildings.flatMap(b=>[...b.cells,b.entrance]),
    ...map.camps.flatMap(c=>[...c.clearingCells,...c.setbackCells,...c.connectionCells])]);
  const primaryWet=new Set(primary.wetCells);
  const branchAxis=main.axis==='x'?'z':'x';
  const reject=reason=>{onAudit?.({event:'tributary-rejected',reason});return null;};

  for(let attempt=0;attempt<8;attempt++){
    const at=Math.floor((.22+random()*.55)*(main.points.length-1));
    const join=main.points[at], outward=random()<.5?-1:1, drift=(random()-.5)*.32;
    if(primary.basin&&basinSample(primary.basin,join.x,join.z).edge<7){
      reject('confluence inside lake margin');continue;
    }
    const branch=survey(map,main,join,branchAxis,outward,drift,natural);
    if(!branch){reject('no higher downhill corridor');continue;}
    const water={river:branch};
    let conflict;
    const branchReject=(reason,trail,wet)=>{
      if(trail&&wet)conflict={trail,wet};
      return reject(reason);
    };
    let candidate=carveWaterCourse(map,water,protectedCells,branchReject,true,{preserveLowerBed:true});
    let repair;
    if(!candidate&&conflict){
      const moved=relocateRiverCrossing(map,conflict.trail,conflict.wet,protectedCells);
      if(moved){
        candidate=carveWaterCourse(moved.base,water,protectedCells,reject,true,{preserveLowerBed:true});
        repair=moved.repair;
      }
    }
    if(!candidate)continue;
    const added=candidate.water.wetCells.filter(i=>!primaryWet.has(i));
    const overlap=candidate.water.wetCells.filter(i=>primaryWet.has(i));
    if(!overlap.length || added.length<16 || overlap.some(i=>
      Math.hypot(i%map.width+.5-join.x,Math.floor(i/map.width)+.5-join.z)>8)){
      reject('branch does not meet at one confluence');continue;
    }
    if(candidate.water.bridges.length)extendWoodenApproaches(candidate,protectedCells);
    if(candidate.water.bridges.length>1 || candidate.water.bridges.some(b=>[...b.cells,...b.banks]
      .some(i=>protectedCells.has(i)||sampleWaterSurface(primary,i%map.width+.5,Math.floor(i/map.width)+.5).edge<2.5))){
      reject('branch crossing conflicts with primary water');continue;
    }
    const merged={...primary,tributary:branch,tributaryWetCells:added,
      wetCells:[...primary.wetCells,...added], bridges:[...primary.bridges,...candidate.water.bridges]};
    if(!merged.trailElevation&&candidate.water.trailElevation)merged.trailElevation=candidate.water.trailElevation;
    try{
      const final=validateWaterMap({...candidate,water:merged,
        generation:{...candidate.generation,tributary:{join:{x:join.x,z:join.z},crossings:candidate.water.bridges.length,repair}}});
      onAudit?.({event:'tributary-accepted'});return final;
    }catch{reject('final route or slope validation');}
  }
  return map;
}
