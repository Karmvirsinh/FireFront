import { sampleTerrainHeight } from '../terrain.js';
import { basinSample } from '../waterSurface.js';
import { carveWaterCourse } from './addSeededRiver.js';
import { lakeCrossingProof } from './reviewLakes.js';
import { relocateRiverCrossing } from './relocateRiverCrossing.js';
import { seedStream } from './seed.js';

const tau = Math.PI * 2;
const samples = 48;

function surveyBasin(map, x, z, size, phase) {
  const ground = sampleTerrainHeight(map,x,z);
  const cap = size === 'large' ? 31 : 19;
  const elevation = (angle,radius) => sampleTerrainHeight(map,
    x+Math.cos(angle)*radius,z+Math.sin(angle)*radius);
  const ray = angle => {
    for(let r=2;r<=cap;r+=2){
      const px=x+Math.cos(angle)*r, pz=z+Math.sin(angle)*r;
      if(px<4||pz<4||px>map.width-4||pz>map.height-4
        || elevation(angle,r)>ground+.78)return r-1;
    }
    return cap;
  };
  const directions=Array.from({length:16},(_,i)=>phase+i*tau/16);
  const reaches=directions.map(ray);
  const along = directions.map((angle,i)=>({
    angle, span:reaches[i]+reaches[(i+8)%16],
    relief:Math.max(elevation(angle,reaches[i]*.72),elevation(angle+Math.PI,reaches[(i+8)%16]*.72)),
  })).sort((a,b)=>(b.span-6*b.relief)-(a.span-6*a.relief))[0];
  const cross=along.angle+Math.PI/2;
  const width=Math.min(cap*.71,(ray(cross)+ray(cross+Math.PI))*.5);
  const length=along.span*.5;
  if(length<(size==='large'?22:12)||width<(size==='large'?8:5))return null;

  const outline=Array.from({length:samples},(_,i)=>{
    const angle=i*tau/samples, a=angle-along.angle;
    const envelope=1/Math.hypot(Math.cos(a)/length,Math.sin(a)/width);
    return Math.min(envelope*1.2,ray(angle));
  });
  // Average adjacent surveys so a single sample cannot make a tooth.
  const radii=outline.map((r,i)=>(outline[(i+samples-1)%samples]+r*2+outline[(i+1)%samples])/4);
  const interior=[ground];
  for(const [i,r] of radii.entries()){
    const angle=i*tau/samples;
    for(const fraction of [.32,.63,.91])interior.push(elevation(angle,r*fraction));
  }
  const high=Math.max(...interior), floor=Math.min(...interior), level=floor-.08;
  if(high-level>1.36)return null;
  const area=radii.reduce((sum,r)=>sum+r*r,0)*Math.PI/samples;
  if(area<(size==='large'?650:240)||size==='medium'&&area>=650)return null;
  const coves=radii.some((r,i)=>r<.73*Math.min(radii[(i+samples-4)%samples],radii[(i+4)%samples]));
  const kind=coves?'terrain-cove':length/width>1.65?'terrain-valley':'terrain-basin';
  return {x,z,kind,size,radius:Math.max(...radii),radii,level,shoulder:1.55,maxDepth:.85,
    score:ground*.35+(high-floor)*1.2-area/cap**2*.18};
}

export function selectTerrainLake(map, protectedCells, accept, reject) {
  const seed=map.generation.seed;
  const draw=seedStream(seed,'review-lake-size-v34')();
  const intendedSize=draw<.24?'pond':draw<.56?'medium':'large';
  // Keep the historical small-basin path for the intended pond seeds.
  if(intendedSize==='pond')return null;
  const random=seedStream(seed,'lake-terrain-survey-v49');
  const points=Array.from({length:80},()=>({
    x:12+random()*(map.width-24),z:12+random()*(map.height-24),phase:random()*tau,
  }));
  const facilities=[...protectedCells];
  const trails=map.pathNetwork.trailCells;
  for(const size of intendedSize==='large'?['large','medium']:['medium']){
    const plans=[];
    for(const point of points){
      const basin=surveyBasin(map,point.x,point.z,size,point.phase);
      if(!basin)continue;
      const at=i=>basinSample(basin,i%map.width+.5,Math.floor(i/map.width)+.5).edge;
      if(facilities.some(i=>at(i)<3.6)||trails.filter(i=>at(i)<.82).length>10)continue;
      plans.push(basin);
    }
    for(const basin of plans.sort((a,b)=>a.score-b.score).slice(0,6)){
      let conflict;
      const water={basin};
      const candidate=carveWaterCourse(map,water,protectedCells,(reason,trail,wet)=>{
        if(trail&&wet)conflict={trail,wet};
        return reject(reason);
      },true);
      let replacement;
      if(!candidate&&conflict){
        replacement=relocateRiverCrossing(map,conflict.trail,conflict.wet,protectedCells);
      }
      const repaired=replacement&&carveWaterCourse(replacement.base,water,protectedCells,reject,true);
      const final=candidate??repaired;
      if(!final)continue;
      const bridges=final.water.bridges;
      if(bridges.length>1)continue;
      const selected=accept(final,basin.kind+'-lake');
      if(!selected)continue;
      const crossing=bridges.length?lakeCrossingProof(selected,bridges[0]):null;
      if(bridges.length&&!crossing)continue;
      return {selected,intendedSize,size,crossing,repair:replacement?.repair};
    }
  }
  return null;
}
