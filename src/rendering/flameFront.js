import * as THREE from 'three';
import { sampleTerrainHeight } from '../world/terrain.js';

const groundFuel = new Set(['grass','brush','forest']);

export function isBurningGround(map, emitter) {
  if (!emitter || emitter.coolAt >= 0 || !groundFuel.has(emitter.kind)) return false;
  const cell=map.cells[emitter.index];
  return !['bridge','water','safe','route','building','camp'].includes(cell.terrain)
    && cell.surfaceCover !== 'mineral';
}

export function flameFrontEdges(map, emitters, index) {
  const x=index%map.width, z=Math.floor(index/map.width);
  const match=(dx,dz)=>Number(x+dx>=0&&x+dx<map.width&&z+dz>=0&&z+dz<map.height
    && isBurningGround(map,emitters.get(index+dx+dz*map.width)));
  return [match(-1,0),match(1,0),match(0,-1),match(0,1)];
}

export function createFlameFront(map, uniforms) {
  const geometry=new THREE.InstancedBufferGeometry();
  const tile=new THREE.PlaneGeometry(1,1,2,2);
  geometry.copy(tile);
  tile.dispose();
  for(const key of ['cellPose','links','elevationNW','elevationSE']){
    geometry.setAttribute(key,new THREE.InstancedBufferAttribute(new Float32Array(map.cells.length*4),4).setUsage(THREE.DynamicDrawUsage));
  }
  geometry.instanceCount=0;
  const material=new THREE.ShaderMaterial({
    uniforms,
    transparent:true, depthWrite:false, side:THREE.DoubleSide, toneMapped:false,
    vertexShader:`
      uniform float cellSize,age,moving;
      attribute vec4 cellPose,links,elevationNW,elevationSE;
      varying vec2 cellUV,worldXZ;
      varying vec4 connected;
      varying float started;
      void main(){
        vec2 uvOnGround=vec2(uv.x,1.-uv.y);
        float h=mix(mix(elevationNW.x,elevationNW.y,uvOnGround.x),mix(elevationNW.z,elevationNW.w,uvOnGround.x),uvOnGround.y);
        if(uvOnGround.x==.5) h=uvOnGround.y==0.?elevationSE.x:uvOnGround.y==1.?elevationSE.y:elevationSE.z;
        else if(uvOnGround.y==.5) h=uvOnGround.x==0.?elevationSE.w:cellPose.w;
        worldXZ=cellPose.xy+(uvOnGround-.5)*cellSize;
        cellUV=uvOnGround-.5;
        started=cellPose.z;
        connected=links;
        // Keep shared-edge heights identical while lifting the irregular interior body.
        float dome=4.*uvOnGround.x*(1.-uvOnGround.x)*4.*uvOnGround.y*(1.-uvOnGround.y);
        h += dome * (.058 + .034*sin(dot(worldXZ,vec2(8.,6.))-age*moving*4.));
        gl_Position=projectionMatrix*viewMatrix*vec4(worldXZ.x,h+.025,worldXZ.y,1.);
      }`,
    fragmentShader:`
      uniform float age,moving,simulationTime;
      varying vec2 cellUV,worldXZ;
      varying float started;
      varying vec4 connected;
      void main(){
        float w=1.-smoothstep(.07,.28,abs(cellUV.y));
        float v=1.-smoothstep(.07,.28,abs(cellUV.x));
        vec4 extents=vec4(-cellUV.x,cellUV.x,-cellUV.y,cellUV.y);
        vec4 arms=smoothstep(vec4(-.13),vec4(.28),extents)*vec4(w,w,v,v)*connected;
        vec2 rim = vec2(
          cellUV.x<0.?connected.x:connected.y,
          cellUV.y<0.?connected.z:connected.w);
        float d = max(abs(cellUV.x)-.10*rim.x,abs(cellUV.y)-.10*rim.y);
        float rough = .029*sin(dot(worldXZ,vec2(19.,11.))-age*moving*4.);
        float center=1.-smoothstep(.16,.49,d+rough);
        float support=max(center,max(max(arms.x,arms.y),max(arms.z,arms.w)));
        float t=age*moving;
        float ripple=.58+.17*sin(dot(worldXZ,vec2(13.7,7.3))-t*8.)+
          .12*sin(dot(worldXZ,vec2(-7.4,17.6))+t*5.1);
        float burnAge=max(0.,simulationTime-started);
        float alpha=support*(.26+.74*ripple)*mix(.61,1.,smoothstep(0.,1.2,burnAge));
        float junction=max(max(connected.x,connected.y),max(connected.z,connected.w));
        alpha *= mix(.43,1.,junction);
        if(alpha<.018)discard;
        vec3 glow=mix(vec3(.67,.063,.004),vec3(1.,.34,.025),ripple);
        gl_FragColor=vec4(glow,alpha);
        #include <colorspace_fragment>
      }`,
  });
  const mesh=new THREE.Mesh(geometry,material);
  mesh.name='connected-fire-base';
  mesh.renderOrder=1;
  mesh.frustumCulled=false;
  mesh.raycast=()=>{};
  return {
    mesh,
    replace(emitters, linksByCell) {
      const attrs=geometry.attributes;
      let slot=0;
      for(const [index,links] of linksByCell) {
        const x=index%map.width,z=Math.floor(index/map.width),size=map.cellSize;
        const h=(dx,dz)=>sampleTerrainHeight(map,x+dx,z+dz);
        attrs.cellPose.setXYZW(slot,(x+.5-map.width/2)*size,(z+.5-map.height/2)*size,emitters.get(index).started,h(1,.5));
        attrs.links.setXYZW(slot,...links);
        attrs.elevationNW.setXYZW(slot,h(0,0),h(1,0),h(0,1),h(1,1));
        attrs.elevationSE.setXYZW(slot,h(.5,0),h(.5,1),h(.5,.5),h(0,.5));
        slot++;
      }
      geometry.instanceCount=slot;
      for(const key of ['cellPose','links','elevationNW','elevationSE']) if(slot) {
        attrs[key].clearUpdateRanges();
        attrs[key].addUpdateRange(0,slot*4);
        attrs[key].needsUpdate=true;
      }
    },
    dispose(){geometry.dispose();material.dispose();},
  };
}
