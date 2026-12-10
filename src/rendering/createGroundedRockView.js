import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { bakeScene } from '../comparison/artComparison.js';
import reviewModels from '../world/generation/data/boulderReviewModels.json' with {type:'json'};
import models from '../world/generation/data/groundedRockModels.json' with {type:'json'};

function importedStoneGeometry(model) {
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(model.faces.flatMap(face=>
    face.flatMap(index=>model.points[index])),3));
  geometry.computeVertexNormals();
  const colors=[];
  const normal=geometry.getAttribute('normal');
  const color=new THREE.Color();
  for(let i=0;i<normal.count;i+=3){
    color.setHex(normal.getY(i)>.37?0x8f846e:normal.getY(i)>-.25?0x78746a:0x676054);
    for(let j=0;j<3;j++)colors.push(color.r,color.g,color.b);
  }
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  return geometry;
}

async function loadStoneGeometry(id,baseUrl,loader) {
  if(reviewModels[id])return importedStoneGeometry(reviewModels[id]);
  const model=await loader.loadAsync(baseUrl+models[id].source+'.glb');
  const textures=new Set();
  model.scene.traverse(node=>{
    if(!node.isMesh)return;
    for(const mat of [node.material].flat())if(mat.map)textures.add(mat.map);
  });
  const geometry=bakeScene(model.scene,{kind:'rock',adapt:true});
  textures.forEach(texture=>texture.dispose());
  return geometry;
}

export function createGroundedRockView(map,baseUrl) {
  const group=new THREE.Group(),batches=new Map();
  group.name='terrain-seated-kenney-rocks';
  for(const p of map.rockPlacements){
    if(!batches.has(p.model))batches.set(p.model,[]);
    batches.get(p.model).push(p);
  }
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1});
  const loader=new GLTFLoader();
  let disposed=false;
  for(const [id,places] of batches)loadBatch(id,places);
  async function loadBatch(id,places){
    try{
      const geometry=await loadStoneGeometry(id,baseUrl,loader);
      if(disposed){geometry.dispose();return;}
      geometry.computeBoundingBox();
      const bounds=geometry.boundingBox,c=bounds.getCenter(new THREE.Vector3());
      geometry.translate(-c.x,-bounds.min.y,-c.z);
      const mesh=new THREE.InstancedMesh(geometry,material,places.length);
      mesh.name=id;
      mesh.castShadow=places.some(p=>!p.slab);
      mesh.receiveShadow=true;
      const matrix=new THREE.Matrix4(),tint=new THREE.Color(),scale=new THREE.Vector3();
      const axes=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()];
      places.forEach((p,i)=>{
        p.basis.forEach((v,axis)=>axes[axis].fromArray(v));
        matrix.makeBasis(...axes);
        matrix.scale(scale.setScalar(p.scale));
        matrix.setPosition((p.x-map.width/2)*map.cellSize,p.y,(p.z-map.height/2)*map.cellSize);
        mesh.setMatrixAt(i,matrix);
        mesh.setColorAt(i,tint.setRGB(p.tone,p.tone*.97,p.tone*.94));
      });
      mesh.instanceMatrix.needsUpdate=true;
      mesh.instanceColor.needsUpdate=true;
      group.add(mesh);
    }catch(error){if(!disposed)console.error('Unable to load ground-fitted rock',id,error);}
  }
  return {group,dispose(){
    disposed=true;
    for(const mesh of group.children){mesh.geometry.dispose();mesh.dispose();}
    material.dispose();
  }};
}
