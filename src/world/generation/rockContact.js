import { sampleTerrainHeight } from '../terrain.js';

function cross(a,b) {
  return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
}

const unit=v=>v.map(x=>x/Math.hypot(...v));

function rockBasis(map,x,z,radius,angle,slab) {
  const d=Math.max(.09,radius*.72),step=d/map.cellSize;
  const h=(dx,dz)=>sampleTerrainHeight(map,x+dx,z+dz);
  const tilt=slab?1:.64;
  const up=unit([-(h(step,0)-h(-step,0))*tilt/(2*d),1,-(h(0,step)-h(0,-step))*tilt/(2*d)]);
  const across=unit(cross(up,[0,0,1])),forward=cross(across,up);
  const c=Math.cos(angle),s=Math.sin(angle);
  return [across.map((v,i)=>v*c-forward[i]*s),up,forward.map((v,i)=>v*c+across[i]*s)];
}

const turn=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);

function footprint(points) {
  const sorted=points.map(([x,,z])=>[x,z]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  function half(list) {
    const result=[];
    for(const p of list){
      while(result.length>1&&turn(result.at(-2),result.at(-1),p)<=1e-10)result.pop();
      result.push(p);
    }
    result.pop();
    return result;
  }
  return [...half(sorted),...half(sorted.reverse())];
}

export function rockCells(map,hull) {
  const minX=Math.floor(Math.min(...hull.map(p=>p[0]))),maxX=Math.floor(Math.max(...hull.map(p=>p[0])));
  const minZ=Math.floor(Math.min(...hull.map(p=>p[1]))),maxZ=Math.floor(Math.max(...hull.map(p=>p[1])));
  if(minX<0||minZ<0||maxX>=map.width||maxZ>=map.height)return [];
  const cells=[];
  for(let z=minZ;z<=maxZ;z++)for(let x=minX;x<=maxX;x++){
    const box=[[x,z],[x+1,z],[x+1,z+1],[x,z+1]];
    if(hull.every((p,i)=>box.some(q=>turn(p,hull[(i+1)%hull.length],q)>1e-8))) cells.push(z*map.width+x);
  }
  return cells;
}

function projectVertices(map,model,x,z,basis,scale) {
  const transform=p=>[x+(basis[0][0]*p[0]+basis[1][0]*p[1]+basis[2][0]*p[2])*scale/map.cellSize,
    (basis[0][1]*p[0]+basis[1][1]*p[1]+basis[2][1]*p[2])*scale,
    z+(basis[0][2]*p[0]+basis[1][2]*p[1]+basis[2][2]*p[2])*scale/map.cellSize];
  return model.points.map(transform);
}

export function fitRock(map,model,{x,z,width,angle,burial,slab=false}) {
  const scale=width/model.span,basis=rockBasis(map,x,z,width*.5,angle,slab);
  const h=(gx,gz)=>sampleTerrainHeight(map,gx,gz);
  const vertices=projectVertices(map,model,x,z,basis,scale);
  const support=model.points.map((p,i)=>p[1]<=model.height*.32?vertices[i]:null).filter(Boolean);
  const base=support.map(([gx,gy,gz])=>h(gx,gz)-gy).sort((a,b)=>a-b);
  if(base.length<3)return null;
  const clearance=slab?.005:Math.min(.023,.010+width*.011);
  const y=Math.min(base[Math.floor((base.length-1)*.24)]-burial,base[0]+clearance);
  const visible=Math.max(...vertices.map(([gx,gy,gz])=>y+gy-h(gx,gz)));
  // The quarter-low support height keeps the downhill rim seated. Reject
  // highly uneven shelves where that would swallow most of the silhouette.
  if(visible<model.height*scale*.32)return null;
  const hull=footprint(vertices),cells=rockCells(map,hull);
  return cells.length?{x,y,z,basis,scale,cells}:null;
}

export function rockGrade(map,x,z,radius=.5) {
  const h=(dx,dz)=>sampleTerrainHeight(map,x+dx,z+dz);
  const run=2*radius*map.cellSize;
  return [(h(radius,0)-h(-radius,0))/run,(h(0,radius)-h(0,-radius))/run];
}

// Sample front-facing triangles and join pieces only across exposed mesh
// edges. A high tip alone cannot satisfy the width and area thresholds.
function exposedFace(map,model,vertices,y,down) {
  const visible=new Map(),edges=new Map(),triangles=new Set();
  const height=([x,h,z])=>y+h-sampleTerrainHeight(map,x,z);
  const exposures=vertices.map(height);
  const along=([x,,z])=>(x*down[1]-z*down[0])*map.cellSize;
  for(const [index,face] of model.faces.entries()){
    const [a,b,c]=face.map(i=>vertices[i]);
    const delta=(p,q)=>[(p[0]-q[0])*map.cellSize,p[1]-q[1],(p[2]-q[2])*map.cellSize];
    const normal=cross(delta(b,a),delta(c,a));
    const area=(normal[0]*down[0]+normal[2]*down[1])*.5;
    if(area<=.00005)continue;
    const key=[...face].sort((a,b)=>a-b).join(':');
    if(triangles.has(key))continue;
    triangles.add(key);
    const showing=[];
    for(const weights of [[1/3,1/3,1/3],[.70,.15,.15],[.15,.70,.15],[.15,.15,.70]]){
      const point=a.map((n,i)=>n*weights[0]+b[i]*weights[1]+c[i]*weights[2]);
      if(height(point)>.015)showing.push(along(point));
    }
    if(!showing.length)continue;
    const links=[];
    for(let n=0;n<3;n++){
      const p=face[n],q=face[(n+1)%3];
      if(exposures[p]<=.015&&exposures[q]<=.015)continue;
      const key=p<q?p+':'+q:q+':'+p;
      if(!edges.has(key))edges.set(key,[]);
      edges.get(key).push(index);
      links.push(key);
    }
    visible.set(index,{area:area*showing.length/4,showing,links});
  }
  let largest={area:0,width:0};
  const intervals=[];
  const seen=new Set();
  for(const [start] of visible){
    if(seen.has(start))continue;
    let area=0,min=Infinity,max=-Infinity;
    const queue=[start];
    seen.add(start);
    for(const i of queue){
      const part=visible.get(i);
      area+=part.area;
      min=Math.min(min,...part.showing);
      max=Math.max(max,...part.showing);
      for(const edge of part.links)for(const j of edges.get(edge))if(!seen.has(j)){
        seen.add(j);queue.push(j);
      }
    }
    if(area>largest.area)largest={area,width:max-min};
    intervals.push([min,max]);
  }
  let covered=0,end=-Infinity;
  for(const [min,max] of intervals.sort((a,b)=>a[0]-b[0])){
    covered+=Math.max(0,max-Math.max(end,min));
    end=Math.max(end,max);
  }
  return {...largest,covered};
}

export function fitFormation(map,model,{x,z,width,angle,role,down,embed=0}) {
  const scale=width/model.span,c=Math.cos(angle),s=Math.sin(angle);
  const basis=[[c,0,-s],[0,1,0],[s,0,c]];
  const vertices=projectVertices(map,model,x,z,basis,scale);
  const supports=model.points.flatMap((p,i)=>{
    if(p[1]>model.height*.23)return [];
    const [gx,y,gz]=vertices[i],depth=(gx-x)*down[0]+(gz-z)*down[1];
    return [{height:sampleTerrainHeight(map,gx,gz)-y,depth}];
  });
  const front=supports.filter(p=>p.depth>.05);
  const back=supports.filter(p=>p.depth<-.05);
  if(front.length<3||back.length<3)return null;
  const values=(role==='outcrop'?front:supports).map(p=>p.height).sort((a,b)=>a-b);
  const rockHeight=model.height*scale;
  const y=Math.min(values[Math.floor(values.length*.18)]-.022,values[0]+.012)-embed;
  if(role==='outcrop'){
    const backBuried=back.filter(p=>p.height-y>.12).length/back.length;
    if(backBuried<.60)return null;
    const face=exposedFace(map,model,vertices,y,down);
    // The authored formations contain separate fractured blocks. Require a
    // substantial connected face as well as coverage across the grouping.
    if(face.width<width*.28||face.covered<width*.56||face.area<width*rockHeight*.16)return null;
  }else{
    // Keep most of a freestanding boulder above its surrounding shelf.
    const highestSupport=Math.max(...supports.map(p=>p.height));
    if(highestSupport-y>rockHeight*.32)return null;
  }
  const footprints=model.parts
    ? model.parts.map(([start,end])=>rockCells(map,footprint(vertices.slice(start,end))))
    : [rockCells(map,footprint(vertices))];
  if(footprints.some(cells=>!cells.length))return null;
  const cells=[...new Set(footprints.flat())];
  const dimensions=vertices[0].map((_,axis)=>{
    const values=vertices.map(p=>p[axis]);
    return (Math.max(...values)-Math.min(...values))*(axis===1?1:map.cellSize);
  });
  return {x,y,z,basis,scale,cells,dimensions};
}


// Measure the placed mesh against the displayed terrain. Sample the faces as
// well as their vertices so a slope passing through a triangle still contributes
// to the exposed footprint. Keep disconnected pieces separate.
export function measureRockExposure(map, model, pose) {
  const vertices=projectVertices(map,model,pose.x,pose.z,pose.basis,pose.scale);
  const cells=new Set();
  let peak=0, low=Infinity, high=-Infinity, minX=Infinity, maxX=-Infinity, minZ=Infinity, maxZ=-Infinity;
  for(const [start,end] of model.parts??[[0,vertices.length]]) {
    const exposed=[];
    for(const face of model.faces){
      if(face[0]<start||face[0]>=end)continue;
      const [a,b,c]=face.map(i=>vertices[i]);
      const steps=Math.max(2,Math.min(8,Math.ceil(Math.max(
        Math.hypot(a[0]-b[0],a[2]-b[2]),Math.hypot(b[0]-c[0],b[2]-c[2]),
        Math.hypot(c[0]-a[0],c[2]-a[2]))*2)));
      for(let i=0;i<=steps;i++)for(let j=0;j<=steps-i;j++){
        const point=a.map((value,k)=>value+(b[k]-value)*i/steps+(c[k]-value)*j/steps);
        const [x,y,z]=point;
        const clearance=pose.y+y-sampleTerrainHeight(map,x,z);
        if(clearance<=.035)continue;
        exposed.push(point);
        peak=Math.max(peak,clearance);
        low=Math.min(low,y); high=Math.max(high,y);
        minX=Math.min(minX,x); maxX=Math.max(maxX,x);
        minZ=Math.min(minZ,z); maxZ=Math.max(maxZ,z);
      }
    }
    if(exposed.length<3)continue;
    const hull=footprint(exposed);
    if(hull.length>=3)for(const cell of rockCells(map,hull))cells.add(cell);
  }
  return {peak,height:peak?high-low:0,
    width:peak?Math.max(maxX-minX,maxZ-minZ)*map.cellSize:0,cells:[...cells]};
}
