import { sampleTerrainHeight } from '../terrain.js';
import { basinSample, rasterWaterFootprint, sampleWaterSurface } from '../waterSurface.js';
import { validateWaterMap } from './addSeededWater.js';

const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const smooth=x=>{const t=clamp(x,0,1);return t*t*(3-2*t);};
const shoulder=1.55;

function bankSections(base,course,protectedCells,keepMouth,basinDistance) {
  const {points}=course;
  const plan=points.map((p,i)=>{
    const a=points[Math.max(0,i-2)],b=points[Math.min(points.length-1,i+2)];
    const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)||1;
    const width=p.radius;
    const near=protectedCells.some(j=>Math.hypot(p.x-j%base.width-.5,
      p.z-Math.floor(j/base.width)-.5)<width+3.25);
    const left=points[Math.max(0,i-3)],right=points[Math.min(points.length-1,i+3)];
    const grade=(left.level-right.level)/(Math.hypot(right.x-left.x,right.z-left.z)*base.cellSize||1);
    const bed=sampleTerrainHeight(base,p.x,p.z);
    const banks=[1,-1].map(side=>{
      const heights=[1.12,1.50,1.90].map(t=>sampleTerrainHeight(base,p.x-side*dz/d*width*t,p.z+side*dx/d*width*t));
      const rise=heights.reduce((s,h)=>s+h,0)/3-bed;
      const gradeOut=heights[2]-heights[0];
      const open=smooth(1-(rise+Math.max(0,gradeOut)*.75+.04)/.52);
      const available=smooth(1-(heights[0]-p.level-.12)/.54);
      return [width*clamp(.76+.40*open+.30*available-.19*smooth(grade/.65),.68,1.45),
        .87+open*1.46, .30-.12*open];
    });
    const shallow = keepMouth ? .68 : .94;
    const depth=width*.23*clamp(shallow+(.55-banks[0][1]*.13-banks[1][1]*.13)*.8-grade*.14,.63,1.17);
    return {near,change:[banks[0][0],banks[1][0],depth,banks[0][1],banks[1][1],banks[0][2],banks[1][2]]};
  });
  return {...course,points:points.map((p,i)=>{
    // Match the existing cross-section at bridges, falls and the narrow head.
    const near=plan.slice(Math.max(0,i-1),i+2).some(s=>s.near);
    const end=keepMouth?Math.min(i,(points.length-1-i)) : Math.min(i,(points.length-1-i))+2;
    if(near||end<2)return p;
    const band=plan.slice(Math.max(0,i-2),i+3);
    const margin=basinDistance(p.x,p.z)-p.radius-2.25;
    const weight=smooth((end-1)/5)*smooth(margin/3);
    if(weight===0)return p;
    // Section tuple: two half-widths, bed depth, two submerged bank
    // exponents, and two dry bank grades.
    const original=[p.radius,p.radius,p.radius*.23,1,1,.23,.23];
    const section=original.map((value,k)=>value+(band.reduce((sum,s)=>sum+s.change[k],0)/band.length-value)*weight);
    return {...p,section};
  })};
}

export function shapeRiverBanks(base,map,audit) {
  const original=map.water;
  if(!original?.river)return map;
  const reject=reason=>{audit?.({event:'banks-rejected',reason});return map;};
  const {width,height}=map;
  const protectedCells=[...new Set([...map.spawnCells,...map.pathNetwork.trailCells,
    ...map.navigation.allowedCells.flatMap((allowed,i)=>allowed?[i]:[]),
    ...map.camps.flatMap(c=>[...c.clearingCells,...c.setbackCells]),
    ...map.buildings.flatMap(b=>[...b.cells,b.entrance])])];
  const basins=[original.basin,original.secondaryBasin].filter(Boolean);
  const basinDistance=(x,z)=>basins.reduce((distance,basin)=>Math.min(distance,basinSample(basin,x,z).edge),Infinity);
  const water={...original,river:bankSections(base,original.river,protectedCells,false,basinDistance)};
  if(original.tributary)water.tributary=bankSections(base,original.tributary,protectedCells,true,basinDistance);
  const surface=map.elevation.surface,stride=surface.width+1;
  const samples=[],heights=surface.cornerHeights.slice();
  const oldBed=base.elevation.surface.cornerHeights;
  for(let i=0;i<heights.length;i++){
    const x=i%stride*width/surface.width,z=Math.floor(i/stride)*height/surface.height;
    const next=sampleWaterSurface(water,x,z);
    samples.push(next);
    if(next.offset===undefined||basinDistance(x,z)<2.25)continue;
    const old=sampleWaterSurface(original,x,z);
    if(Math.min(old.edge,next.edge)>shoulder)continue;
    const oldWeight=1-smooth(old.edge/shoulder);
    const weight=1-smooth(next.edge/shoulder);
    // Re-expose the surveyed terrain where the new bank retreats.
    const bed=oldBed[i]*(weight>=oldWeight?1:oldWeight)+heights[i]*(weight>=oldWeight?0:1-oldWeight);
    heights[i]=bed+(next.level+next.offset-bed)*weight;
  }
  const wet=rasterWaterFootprint(map,samples,heights);
  const oldWet=new Set(original.wetCells);
  if(protectedCells.some(i=>wet.has(i)!==oldWet.has(i)))return reject('protected route or camp water changed');
  if(original.oxbowWetCells?.some(i=>!wet.has(i)||[i-1,i+1,i-width,i+width,i-width-1,i-width+1,i+width-1,i+width+1]
    .some(j=>wet.has(j)&&!original.oxbowWetCells.includes(j))))return reject('dry strip would close');
  const decks=new Set(water.bridges.flatMap(b=>b.cells));
  const cells=map.cells.slice();
  for(const i of wet)if(!oldWet.has(i)&&!decks.has(i))cells[i]={terrain:'water',walkable:false,fuelType:'none',surfaceCover:'bare'};
  for(const i of oldWet)if(!wet.has(i)&&!decks.has(i))cells[i]={terrain:'clearing',walkable:true,fuelType:'none',surfaceCover:'bare'};
  water.wetCells=[...wet];
  if(water.tributary){
    const active={...water,tributary:null};
    const activeMask=rasterWaterFootprint(map,heights.map((_,i)=>sampleWaterSurface(active,
      i%stride*width/surface.width,Math.floor(i/stride)*height/surface.height)),heights);
    water.tributaryWetCells=water.wetCells.filter(i=>!activeMask.has(i));
  }
  const revised={...map,cells,water,elevation:{...map.elevation,surface:{...surface,cornerHeights:heights}}};
  const connected=course=>course?.points.every(p=>sampleWaterSurface(water,p.x,p.z).level-sampleTerrainHeight(revised,p.x,p.z)>.026);
  if(!connected(water.river)||water.tributary&&!connected(water.tributary))return reject('channel center lost depth');
  revised.elevation.cornerHeights=map.elevation.cornerHeights.map((_,i)=>sampleTerrainHeight(revised,i%(width+1),Math.floor(i/(width+1))));
  try{validateWaterMap(revised);}catch(error){return reject(error.message);}
  audit?.({event:'banks-accepted'});
  return revised;
}
