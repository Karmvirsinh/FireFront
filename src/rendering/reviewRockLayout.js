import { seedStream } from '../world/generation/seed.js';
import { treadPoint } from '../world/generation/trailTread.js';
import { sampleTerrainHeight, heightRange } from '../world/terrain.js';

export const REVIEW_ROCK_MODELS=['rock_smallFlatB','rock_smallC','rock_smallA','rock_largeA','rock_largeC'];

export function reviewRockLayout(map) {
  const random=seedStream(map.generation.seed,'joined-tread-rocks'), result=REVIEW_ROCK_MODELS.map(()=>[]);
  const reserved=new Set(map.camps.flatMap(camp=>[...camp.clearingCells,...camp.setbackCells]));
  const water=new Set(map.water?.wetCells??[]);
  const used=[];
  const index=(x,z)=>Math.floor(z)*map.width+Math.floor(x);
  function clear(x,z,radius) {
    const r=radius/map.cellSize+.04;
    if(x-r<0||z-r<0||x+r>=map.width||z+r>=map.height)return false;
    for(let iz=Math.floor(z-r);iz<=Math.floor(z+r);iz++)
      for(let ix=Math.floor(x-r);ix<=Math.floor(x+r);ix++){
        const i=iz*map.width+ix;
        if(map.navigation.allowedCells[i]||water.has(i)||reserved.has(i)
          ||['building','obstacle','water','bridge'].includes(map.cells[i].terrain))return false;
      }
    return true;
  }
  function place(kind,x,z,radius,buried,blocker=false) {
    result[kind].push({x,z,radius,buried,blocker,angle:random()*Math.PI*2,tone:.82+random()*.26});
  }
  function cluster(x,z,span,bank) {
    if(used.some(([a,b])=>Math.hypot(a-x,b-z)<3.3))return;
    const count=4+Math.floor(random()*7);
    const before=result[0].length+result[1].length+result[2].length;
    for(let n=0;n<count;n++){
      const angle=random()*Math.PI*2,distance=random()*span;
      const gx=x+Math.cos(angle)*distance,gz=z+Math.sin(angle)*distance;
      const size=random(),kind=size>.82?2:random()<.55?0:1;
      const radius=kind===2?.10+random()*.075:.035+random()*.062;
      if(clear(gx,gz,radius))place(kind,gx,gz,radius,radius*(.10+random()*.24));
    }
    if(result[0].length+result[1].length+result[2].length===before)return;
    used.push([x,z]);
    if(bank&&random()<.48){
      const radius=.32+random()*.19,i=index(x,z);
      // Large decorative forms go on already blocked ground. Insets keep
      // their visible footprint clear of bank trails and camp entrances.
      if(!map.cells[i].walkable&&clear(x,z,radius))
        place(random()<.5?3:4,x,z,radius,.03+random()*.055);
    }
  }
  for(const [i,cell] of map.cells.entries()){
    if(cell.terrain!=='obstacle')continue;
    place(random()<.53?3:4,i%map.width+.5,Math.floor(i/map.width)+.5,.238,.020,true);
  }
  for(const [a,b] of map.pathNetwork.treadLines){
    if(random()>.13)continue;
    const p=treadPoint(map,a),q=treadPoint(map,b);
    const dx=q.x-p.x,dz=q.z-p.z,length=Math.hypot(dx,dz);
    if(!length)continue;
    const side=(random()<.50?-1:1)*(.78+random()*.68);
    const x=(p.x+q.x)/2-dz/length*side,z=(p.z+q.z)/2+dx/length*side;
    cluster(x,z,.38+random()*1.12,false);
  }
  // Like the gallery, exposed low and upper terrain is the principal
  // source of clusters away from paths. Use actual bank and ledge relief.
  const {low:min,high:max}=heightRange(map.elevation.surface.cornerHeights);
  const samplesPerMap=Math.round(520*map.width*map.height/(104*104));
  for(let n=0;n<samplesPerMap;n++){
    const x=2+random()*(map.width-4),z=2+random()*(map.height-4);
    const h=sampleTerrainHeight(map,x,z),relative=(h-min)/(max-min||1);
    const samples=[[x-1.4,z],[x+1.4,z],[x,z-1.4],[x,z+1.4]];
    const relief=Math.max(...samples.map(p=>sampleTerrainHeight(map,...p)))-h;
    const bank=samples.some(([gx,gz])=>water.has(index(gx,gz)));
    if(bank||(relative<.38||relative>.74)&&relief>.32)cluster(x,z,.65+random()*1.45,true);
  }
  return result;
}
