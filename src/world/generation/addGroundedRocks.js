import models from './data/groundedRockModels.json' with {type:'json'};
import { reviewRockLayout } from '../../rendering/reviewRockLayout.js';
import { sampleTerrainHeight } from '../terrain.js';
import { seedStream } from './seed.js';
import { fitRock } from './rockContact.js';

const pebbles=['nature-flat','nature-small','nature-angular','forest-stones','dungeon-stones'];
const medium=['town-small','nature-low','dungeon-stones'];
const large=['grave-rounded','town-wide','nature-low'];

export function addGroundedRocks(map) {
  const random=seedStream(map.generation.seed,'grounded-stones-v1'),rocks=[];
  const old=reviewRockLayout(map);
  const choose=values=>values[Math.floor(random()*values.length)];
  const protectedCells=new Set([
    ...map.spawnCells,...(map.water?.wetCells??[]),...(map.water?.bridges.flatMap(b=>[...b.cells,...b.banks])??[]),
    ...map.camps.flatMap(c=>[...c.clearingCells,...c.setbackCells]),
    ...map.buildings.flatMap(b=>[...b.cells,b.entrance]),
  ]);
  const isFree=i=>!map.navigation.allowedCells[i]&&!protectedCells.has(i);
  const blocking=id=>map.cells[id].terrain==='obstacle';
  const occupied=new Set();
  function attach(model,x,z,width,angle,slab,blocker,existingCell) {
    const burial=slab?.004+width*.043:.014+width*.038;
    const pose=fitRock(map,models[model],{x,z,width,angle,burial,slab});
    if(!pose||pose.cells.some(i=>!isFree(i)))return false;
    if(existingCell!==undefined&&(pose.cells.length!==1||pose.cells[0]!==existingCell))return false;
    if(blocker&&pose.cells.some(i=>map.cells[i].fuelType!=='none'||occupied.has(i)))return false;
    if(blocker&&existingCell===undefined&&pose.cells.length<2)return false;
    if(!blocker&&pose.cells.some(i=>blocking(i)||occupied.has(i)))return false;
    if(blocker)for(const i of pose.cells){
      map.cells[i]={...map.cells[i],terrain:'obstacle',walkable:false};
      occupied.add(i);
    }
    rocks.push({...pose,model,width,angle,slab,burial,blocker,tone:.89+random()*.15});
    return true;
  }

  // Reuse the original pocket anchors so the pass changes stone contact and
  // silhouettes while the same slopes and quieter stretches remain legible.
  for(const p of old.slice(3).flat().filter(p=>p.blocker)){
    const i=Math.floor(p.z)*map.width+Math.floor(p.x),order=[choose(large),'nature-low'];
    const placed=[.46,.36,.26,.18].some(width=>order.some(model=>
      attach(model,p.x,p.z,width,p.angle,false,true,i)));
    if(!placed)map.cells[i]={...map.cells[i],terrain:'clearing',walkable:true};
  }
  const banks=[];
  const wet=new Set(map.water?.wetCells??[]);
  for(const bridge of map.water?.bridges??[])for(const i of bridge.banks){
    const cx=i%map.width,cz=Math.floor(i/map.width),sites=[];
    for(let dz=-5;dz<=5;dz++)for(let dx=-5;dx<=5;dx++){
      const x=cx+dx,z=cz+dz,j=z*map.width+x,distance=Math.hypot(dx,dz);
      if(x<2||z<2||x>=map.width-2||z>=map.height-2||distance<1.6||distance>5.5
        ||!isFree(j)||map.cells[j].fuelType!=='none')continue;
      const nearWater=[j-2,j+2,j-map.width*2,j+map.width*2].some(k=>wet.has(k));
      sites.push([x+.3+random()*.4,z+.3+random()*.4,random()*.8+distance*.18-(nearWater?.7:0)]);
    }
    banks.push(...sites.sort((a,b)=>a[2]-b[2]).slice(0,20));
  }
  const largeSites=[...banks,...old.slice(3).flat().filter(p=>!p.blocker).map(p=>[p.x,p.z])];
  const substantial=[];
  for(const [x,z] of largeSites){
    if(substantial.some(([a,b])=>Math.hypot(a-x,b-z)<5))continue;
    if(x<2||z<2||x>map.width-2||z>map.height-2)continue;
    const model=choose(large),angle=random()*Math.PI*2,width=.68+random()*.58;
    if([width,.73].some(w=>attach(model,x,z,w,angle,false,true))){
      substantial.push([x,z]);
    }else{
      // Vegetated ledges remain decorative; restrict the larger silhouettes
      // to ground already unavailable to Flexible mode.
      const h=sampleTerrainHeight(map,x,z);
      const relief=Math.max(...[[2,0],[-2,0],[0,2],[0,-2]].map(([dx,dz])=>sampleTerrainHeight(map,x+dx,z+dz)))-h;
      const i=Math.floor(z)*map.width+Math.floor(x);
      if(relief>.48&&!map.cells[i].walkable&&attach(model,x,z,width*.88,angle,false,false))
        substantial.push([x,z]);
    }
  }
  for(const [kind,row] of old.slice(0,3).entries())for(const p of row){
    const slab=kind!==2,model=choose(slab?pebbles:medium);
    const width=p.radius*(slab?1.9:2.45);
    attach(model,p.x,p.z,width,p.angle,slab,false);
  }
  return rocks;
}
