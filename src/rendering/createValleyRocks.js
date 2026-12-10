import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { bakeScene } from '../comparison/artComparison.js';
import { seedStream } from '../world/generation/seed.js';
import { treadPoint } from '../world/generation/trailTread.js';
import { sampleTerrainHeight, terrainCellGradients } from '../world/terrain.js';
import { REVIEW_ROCK_MODELS, reviewRockLayout } from './reviewRockLayout.js';
import { createGroundedRockView } from './createGroundedRockView.js';

export const ROCK_MODELS = ['rock_smallFlatB','rock_smallA','rock_largeA'];

export function valleyRockLayout(map) {
  const random=seedStream(map.generation.seed,'terraced-rock-placement');
  const placements=ROCK_MODELS.map(()=>[]);
  const protectedCells=new Set(map.camps.flatMap(c=>[...c.clearingCells,...c.setbackCells]));
  const reserved=(x,z)=>{
    if(x<1||z<1||x>=map.width-1||z>=map.height-1)return true;
    const i=Math.floor(z)*map.width+Math.floor(x);
    return protectedCells.has(i)||map.navigation.allowedCells[i]||
      ['water','building','obstacle'].includes(map.cells[i].terrain);
  };
  function add(kind,x,z,radius,buried) {
    placements[kind].push({x,z,radius,buried,angle:random()*Math.PI*2});
  }
  for (const [i,cell] of map.cells.entries()) {
    const x=i%map.width+.5,z=Math.floor(i/map.width)+.5,slope=Math.max(...terrainCellGradients(map,i));
    if (cell.terrain==='obstacle') {
      // Only a blocker gets a rock big enough to read as a solid obstruction.
      add(2,x,z,.225,.045);
      continue;
    }
    if (reserved(x,z)||random()>.035||slope<.24||slope>.72) continue;
    // Gallery-style clusters at the foot and upper shoulder of exposed landforms.
    const below=sampleTerrainHeight(map,x,z)-sampleTerrainHeight(map,x-1,z-1);
    if (Math.abs(below)<.09) continue;
    for (let n=0;n<2+Math.floor(random()*2);n++) {
      const gx=x+(random()-.5)*2.4,gz=z+(random()-.5)*2.4;
      if (![-.29,.29].some(dx=>[-.29,.29].some(dz=>reserved(gx+dx,gz+dz)))) {
        add(1,gx,gz,.075+random()*.055,.025);
      }
    }
  }
  for (const line of map.pathNetwork.treadLines) {
    for (let i=3;i<line.length-2;i+=6+Math.floor(random()*11)) {
      const a=treadPoint(map,line[i]),b=treadPoint(map,line[i+1]);
      const length=Math.hypot(b.x-a.x,b.z-a.z);
      if(!length) continue;
      const side=random()<.5?-1:1;
      for (let n=0;n<2+Math.floor(random()*2);n++) {
        const offset=side*(.55+random()*.64), along=random()*.7;
        const x=a.x+((a.z-b.z)*offset+(b.x-a.x)*along)/length;
        const z=a.z+((b.x-a.x)*offset+(b.z-a.z)*along)/length;
        if (![-.16,.16].some(dx=>[-.16,.16].some(dz=>reserved(x+dx,z+dz)))) {
          add(0,x,z,.025+random()*.050,.013);
        }
      }
    }
  }
  return placements;
}

export function createValleyRocks(map, baseUrl) {
  if(map.rockPlacements)return createGroundedRockView(map,`${import.meta.env.BASE_URL}rocks/`);
  const group=new THREE.Group();
  group.name='kenney-valley-stones';
  const review=map.rendering?.joinedTread;
  const layout=review?reviewRockLayout(map):valleyRockLayout(map);
  const names=review?REVIEW_ROCK_MODELS:ROCK_MODELS;
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1});
  const meshes=[];
  let disposed=false;
  const loader=new GLTFLoader(),pose=new THREE.Object3D(),tint=new THREE.Color();
  for (const [kind,name] of names.entries()) {
    if(!layout[kind].length)continue;
    loader.loadAsync(baseUrl+name+'.glb').then(model=>{
      const geometry=bakeScene(model.scene,{kind:'rock',adapt:true});
      if(disposed) { geometry.dispose();return; }
      geometry.computeBoundingBox();
      const box=geometry.boundingBox, size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
      geometry.translate(-center.x,-box.min.y,-center.z);
      const radius=Math.hypot(size.x,size.z)/2;
      const mesh=new THREE.InstancedMesh(geometry,material,layout[kind].length);
      mesh.name=name;
      mesh.castShadow=kind>=(review?2:1);
      mesh.receiveShadow=true;
      layout[kind].forEach(({x,z,radius:target,buried,angle,blocker,tone},i)=>{
        pose.position.set((x-map.width/2)*map.cellSize,sampleTerrainHeight(map,x,z)-buried,
          (z-map.height/2)*map.cellSize);
        pose.rotation.y=angle;
        if(blocker){
          // Center the actual vertex footprint, rotated, and put its longest
          // side just inside the existing 0.5 m logical obstacle.
          const pos=geometry.attributes.position,c=Math.cos(angle),s=Math.sin(angle);
          let extent=0;
          for(let j=0;j<pos.count;j++){
            const px=pos.getX(j),pz=pos.getZ(j);
            extent=Math.max(extent,Math.abs(c*px+s*pz),Math.abs(-s*px+c*pz));
          }
          pose.scale.set(target/extent,target/extent*1.32,target/extent);
        }else pose.scale.setScalar(target/radius);
        pose.updateMatrix();
        mesh.setMatrixAt(i,pose.matrix);
        const shade=tone??.84+(i%7)*.04;
        mesh.setColorAt(i,tint.setRGB(shade,shade*.97,shade*.92));
      });
      mesh.instanceMatrix.needsUpdate=true;
      mesh.instanceColor.needsUpdate=true;
      meshes.push(mesh);
      group.add(mesh);
    }).catch(error=>{if(!disposed)console.error('Unable to load valley stone',name,error);});
  }
  return {group,dispose(){
    disposed=true;
    for(const mesh of meshes){mesh.geometry.dispose();mesh.dispose();}
    material.dispose();
  }};
}
