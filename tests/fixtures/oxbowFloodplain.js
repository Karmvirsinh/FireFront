import { createV52Review } from '../../src/world/generation/createTreadReview.js';
import { carveWaterCourse } from '../../src/world/generation/addSeededRiver.js';
import { addOxbow } from '../../src/world/generation/addOxbow.js';
import { WATER_MOTION_VERSION, ORIGIN_FIRE_SETTINGS, sizedSettings } from '../../src/world/generation/seed.js';

// Synthetic floodplain inside a generated map, well away from the routes.
// Only the bend and its local terrain are constructed for this fixture.
export function makeOxbowFloodplain(prepared) {
  let terrain;
  createV52Review(10,prepared,event=>{
    if(event.event==='intent')terrain=structuredClone(event.base);
  });
  const protectedCells=new Set([...terrain.spawnCells,...terrain.pathNetwork.trailCells,
    ...terrain.buildings.flatMap(b=>[...b.cells,b.entrance]),
    ...terrain.camps.flatMap(c=>[...c.clearingCells,...c.setbackCells,...c.connectionCells])]);
  let site;
  for(let z=10;z<terrain.height-24&&!site;z+=5)for(let x=10;x<terrain.width-50&&!site;x+=5){
    if([...protectedCells].every(i=>{
      const cx=i%terrain.width,cz=Math.floor(i/terrain.width);
      return cx<x-5 || cx>x+47 || cz<z-5 || cz>z+23;
    }))site={x,z};
  }
  if(!site)throw new Error('Fixture needs a 42-cell floodplain away from trails');
  const surface=terrain.elevation.surface;
  const cornerHeights=surface.cornerHeights.map((ground,i)=>{
    const x=i%(surface.width+1)*terrain.width/surface.width-site.x;
    const z=Math.floor(i/(surface.width+1))*terrain.height/surface.height-site.z;
    const weight=Math.max(0,1-Math.max(0,-x,x-42,-z,z-18)/3);
    return ground*(1-weight)+2.22*weight;
  });
  const base={...terrain,elevation:{...terrain.elevation,surface:{...surface,cornerHeights}}};
  // This deliberate bend still fits the normal router's one-cell lateral
  // step and uses its seven-station triangular smoothing weights.
  const offsets=Array.from({length:43},(_,i)=>Math.max(0,13-Math.abs(i-21)));
  const points=offsets.map((_,i)=>{
    const lateral=offsets.reduce((sum,value,j)=>sum+Math.max(0,7-Math.abs(i-j))*value,0)/49;
    return {x:site.x+i,z:site.z+3+lateral,level:2.17-i*.004,radius:1.2};
  });
  const river={axis:'x',direction:1,points,kind:'fixture-bend'};
  const reject=reason=>{throw new Error(reason);};
  const before=carveWaterCourse(base,{river},protectedCells,reject,true);
  before.generation={...before.generation,version:WATER_MOTION_VERSION,settings:sizedSettings(ORIGIN_FIRE_SETTINGS,base)};
  const events=[];
  const after=addOxbow(base,before,event=>events.push(event));
  return {before,after,events,site};
}
