import { terrainTrailCell, terrainTrailEdge } from './trailTerrain.js';

const clearing = {terrain:'clearing', walkable:true, fuelType:'none', surfaceCover:'bare'};
const route = {...clearing, terrain:'route'};

// Replace one short crossing and keep each existing dry connection at the
// boundary of the repair. Never extend the network to create a backup bridge.
export function relocateRiverCrossing(map, blocked, wet, protectedCells) {
  const {width,height,cells}=map;
  const allowed=map.navigation.allowedCells;
  const x=i=>i%width, z=i=>Math.floor(i/width);
  const adjacent=i=>[i-width,i-1,i+1,i+width].filter(j=>
    j>=0&&j<cells.length&&Math.abs(x(i)-x(j))+Math.abs(z(i)-z(j))===1);
  const left=Math.max(1,Math.min(...blocked.map(x))-4);
  const right=Math.min(width-2,Math.max(...blocked.map(x))+4);
  const top=Math.max(1,Math.min(...blocked.map(z))-4);
  const bottom=Math.min(height-2,Math.max(...blocked.map(z))+4);
  if(right-left>18||bottom-top>18)return null;
  const inside=i=>x(i)>=left&&x(i)<=right&&z(i)>=top&&z(i)<=bottom;
  const old=[],portals=[],open=new Set();
  for(let row=top;row<=bottom;row++)for(let col=left;col<=right;col++){
    const i=row*width+col;
    if(allowed[i]){
      if(cells[i].terrain!=='route'||protectedCells.has(i))return null;
      old.push(i);
      if(adjacent(i).some(j=>!inside(j)&&allowed[j]))portals.push(i);
    }
    if(!protectedCells.has(i)&&(allowed[i]||cells[i].walkable)&&terrainTrailCell(map,i))open.add(i);
  }
  if(portals.length<2||portals.length>4||portals.some(i=>wet.has(i)))return null;
  // Skip candidates with a second, independent wet trail in this window.
  const originalWet=new Set(blocked);
  if(old.some(i=>wet.has(i)&&!originalWet.has(i)))return null;
  const portalSet=new Set(portals);
  const candidates=[];
  function approaches(bank, deck, across) {
    const first=bank+across;
    if(!open.has(first)||wet.has(first)||!adjacent(bank).includes(first)||!terrainTrailEdge(map,bank,first))return null;
    const parent=new Map([[bank,null],[first,bank]]);
    const queue=[first];
    for(let n=0;n<queue.length;n++)for(const j of adjacent(queue[n])){
      if(!open.has(j)||wet.has(j)||parent.has(j)||deck.some(i=>adjacent(i).includes(j))||!terrainTrailEdge(map,queue[n],j))continue;
      parent.set(j,queue[n]);queue.push(j);
    }
    return parent;
  }
  for (const i of open) for (const step of [1,width]){
    if(wet.has(i)||!wet.has(i+step)||!adjacent(i).includes(i+step))continue;
    const deck=[];
    let next=i+step;
    while(open.has(next)&&wet.has(next)&&deck.length<10&&adjacent(next-step).includes(next)){
      deck.push(next);next+=step;
    }
    if(!open.has(next)||wet.has(next)||!adjacent(next-step).includes(next))continue;
    const line=[i,...deck,next];
    if(line.slice(1).some((j,n)=>!terrainTrailEdge(map,line[n],j)))continue;
    if(deck.some(j=>adjacent(j).some(k=>!inside(k)&&allowed[k])))continue;
    const cost=deck.length+Math.min(...blocked.map(j=>Math.abs(x(j)-x(i))+Math.abs(z(j)-z(i))));
    candidates.push({line,deck,step,cost});
  }
  candidates.sort((a,b)=>a.cost-b.cost);
  for(const {line,deck,step} of candidates.slice(0,10)){
    const sides=[approaches(line[0],deck,-step),approaches(line.at(-1),deck,step)];
    if(sides.some(side=>!side))continue;
    const paths=[line];
    const usedSides=new Set();
    for(const portal of portals){
      const side=sides.findIndex(tree=>tree.has(portal));
      if(side<0)break;
      usedSides.add(side);
      const path=[];
      for(let i=portal;i!==null;i=sides[side].get(i))path.push(i);
      paths.push(path);
    }
    if(paths.length!==portals.length+1||usedSides.size!==2)continue;
    const added=new Set(paths.flat());
    if(added.size>old.length+8)continue;
    const retained=map.pathNetwork.centerlines.flatMap(line=>{
      const parts=[[]];
      for(const point of line){
        if(inside(point.z*width+point.x)){if(parts.at(-1).length)parts.push([]);}
        else parts.at(-1).push(point);
      }
      return parts.filter(part=>part.length);
    });
    const nextCells=cells.slice(), nextAllowed=allowed.slice();
    for(const i of old){if(!portalSet.has(i)){nextCells[i]=clearing;nextAllowed[i]=false;}}
    for(const i of added){nextCells[i]=route;nextAllowed[i]=true;}
    const trailCells=map.pathNetwork.trailCells.filter(i=>!inside(i)).concat([...added]);
    return {
      base:{...map,cells:nextCells,navigation:{...map.navigation,allowedCells:nextAllowed},
        pathNetwork:{...map.pathNetwork,trailCells,centerlines:retained.concat(paths.map(path=>path.map(i=>({x:x(i),z:z(i)}))))}},
      repair:{old:[...old],next:[...added],deck,portals},
    };
  }
  return null;
}
