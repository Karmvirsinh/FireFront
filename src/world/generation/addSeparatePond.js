import { sampleTerrainHeight } from '../terrain.js';
import { seedStream } from './seed.js';
import { basinForms, terrainBasin } from './terrainBasins.js';
import { carveWaterCourse } from './addSeededRiver.js';
import { validateWaterMap } from './addSeededWater.js';

function surveyPond(map,x,z,random) {
  const cap=6.5+random()*3;
  const center=sampleTerrainHeight(map,x,z);
  const height=(angle,r)=>sampleTerrainHeight(map,x+Math.cos(angle)*r,z+Math.sin(angle)*r);
  const outline=Array.from({length:40},(_,i)=>{
    const angle=i*Math.PI/20;
    // End at the first sustained bank rise along the ray. Two samples
    // suppress isolated rocks in the heightfield without adding decorative noise.
    for(let r=2.5;r<cap;r+=.5){
      if(height(angle,r)>center+.32&&height(angle,r+.45)>center+.32)return r;
    }
    return cap;
  });
  const radii=outline.map((r,i)=>(outline[(i+39)%40]+2*r+outline[(i+1)%40])/4);
  const radius=Math.max(...radii);
  if(radius<4||radii.reduce((sum,r)=>sum+r*r,0)<440)return null;
  const surveyed=radii.flatMap((r,i)=>[.40,.75,1].map(f=>height(i*Math.PI/20,r*f)));
  const level=Math.min(center,...surveyed)-.08;
  if(Math.max(...surveyed)-level>1.04)return null;
  return {x,z,kind:'contour-pond',radius,radii,level,shoulder:1.55,maxDepth:.65};
}

export function addSeparatePond(map,natural=false) {
  const primary = map.water;
  if (!primary) return map;
  const random = seedStream(map.generation.seed, 'separate-water-v50');
  if (random() >= .28) return map;

  const { width, height } = map;
  const trail = map.navigation.allowedCells.flatMap((allowed,i)=>allowed?[i]:[]);
  const facilities = [...map.spawnCells,
    ...map.buildings.flatMap(b=>[...b.cells,b.entrance]),
    ...map.camps.flatMap(c=>[...c.clearingCells,...c.setbackCells,...c.connectionCells])];
  const protectedCells = new Set([...trail,...facilities]);
  const separatedFrom = [...new Set([...protectedCells,...primary.wetCells])];
  for(let attempt=0;attempt<30;attempt++){
    const x=12+random()*(width-24), z=12+random()*(height-24);
    const kind=basinForms[Math.floor(random()*basinForms.length)];
    const pond=natural ? surveyPond(map,x,z,random) : terrainBasin(map,x,z,kind,random);
    if(!pond)continue;
    // Leave room between both graded shoulders, including logical shoreline
    // cells. Keep all existing trail and facility geometry outside the cut.
    if(separatedFrom.some(i=>Math.hypot(i%width+.5-x,Math.floor(i/width)+.5-z)<pond.radius+4))continue;
    const candidate=carveWaterCourse(map,{basin:pond},protectedCells,()=>null,true);
    if(!candidate || candidate.water.bridges.length)continue;
    const water={...primary,secondaryBasin:pond,secondaryWetCells:candidate.water.wetCells,
      wetCells:[...primary.wetCells,...candidate.water.wetCells]};
    try {
      return validateWaterMap({...candidate,water});
    } catch {
      // Keep the primary result if adding water fails any original invariant.
    }
  }
  return map;
}
