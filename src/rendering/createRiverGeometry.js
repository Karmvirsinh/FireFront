import * as THREE from 'three';
import { sampleWaterMotion } from './waterMotion.js';
import { createDropField } from './waterDropMaterial.js';
import { NATURAL_WATER_VERSION, CASCADE_VERSION, WATER_MOTION_VERSION } from '../world/generation/seed.js';
import { clipWaterPolygon, sampleWaterSurface } from '../world/waterSurface.js';

// Clip the surface to the channel and to the actual fine terrain triangles.
// This keeps the shoreline, picking and the graded banks in agreement.
export function createRiverGeometry(map) {
  const surface = map.elevation.surface;
  const stride = surface.width+1;
  const positions = [], shades = [], flow = [], currents = [], waterfall = [];
  const moving=map.rendering?.waterMotion;
  const drops=map.rendering?.waterDrops?.drops;
  const dropField=drops?.length ? createDropField(drops,map.rendering?.environmentalMotion) : null;
  const deep = new THREE.Color(0x367b85), shallow = new THREE.Color(0x65a49a);
  const shade = new THREE.Color();
  const natural = [NATURAL_WATER_VERSION, CASCADE_VERSION, WATER_MOTION_VERSION].includes(map.generation?.version);
  const gravel = new THREE.Color(0x639287), bankSoil = new THREE.Color(0x477769);
  const dx = map.width * map.cellSize / surface.width;
  const dz = map.height * map.cellSize / surface.height;
  const vertices = surface.cornerHeights.map((ground,i)=>{
    const x=i%stride*map.width/surface.width, z=Math.floor(i/stride)*map.height/surface.height;
    const {edge,level}=sampleWaterSurface(map.water,x,z);
    const column=i%stride, row=Math.floor(i/stride);
    const slope = natural && edge < 2 ? Math.hypot(
      (surface.cornerHeights[i+Number(column<surface.width)]-surface.cornerHeights[i-Number(column>0)])/((column>0&&column<surface.width?2:1)*dx),
      (surface.cornerHeights[i+(row<surface.height?stride:0)]-surface.cornerHeights[i-(row>0?stride:0)])/((row>0&&row<surface.height?2:1)*dz)
    ) : 0;
    const vertex=[(x-map.width/2)*map.cellSize,level,(z-map.height/2)*map.cellSize,-edge,level-ground,slope];
    if(dropField)vertex.push(...dropField(x,z,edge));
    return vertex;
  });
  function emit(a,b,c) {
    if (a[3]<0&&b[3]<0&&c[3]<0) return;
    const shore = clipWaterPolygon([a,b,c], p => p[3]);
    const poly = clipWaterPolygon(shore, p => p[4]);
    for (let k=1;k+1<poly.length;k++) for (const vertex of [poly[0],poly[k],poly[k+1]]) {
      positions.push(vertex[0],vertex[1],vertex[2]);
      if (natural) {
        const steep = THREE.MathUtils.smoothstep(vertex[5],.17,.65);
        shade.copy(gravel).lerp(bankSoil,steep).lerp(deep,Math.min(1,vertex[4]*(3.5+steep*4)));
      } else shade.copy(shallow).lerp(deep,Math.min(1,vertex[4]*3.8));
      shades.push(shade.r,shade.g,shade.b);
      if(dropField){
        flow.push(vertex[6],vertex[7],vertex[8],vertex[9]);
        if(map.rendering.waterfallSheets)waterfall.push(vertex[10]);
      }
      if(moving)currents.push(...sampleWaterMotion(map.water,vertex[0]/map.cellSize+map.width/2,
        vertex[2]/map.cellSize+map.height/2));
    }
  }
  for (let z=0;z<surface.height;z++) for (let x=0;x<surface.width;x++) {
    const a=z*stride+x,b=a+stride;
    emit(vertices[a],vertices[b],vertices[b+1]);
    emit(vertices[a],vertices[b+1],vertices[a+1]);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(shades,3));
  if(moving)geometry.setAttribute('waterCurrent',new THREE.Float32BufferAttribute(currents,3));
  if(dropField)geometry.setAttribute('waterFlow',new THREE.Float32BufferAttribute(flow,4));
  if(waterfall.length)geometry.setAttribute('waterfallSheet',new THREE.Float32BufferAttribute(waterfall,1));
  geometry.computeVertexNormals();
  return geometry;
}
