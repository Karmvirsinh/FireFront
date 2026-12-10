import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

export function addBunkerEntrance(parent, x, y, z, turn, box, wood, resources, closedBack = false) {
  const entrance = new THREE.Group();
  entrance.position.set(x,y,z);
  entrance.rotation.y = turn + Math.PI;
  entrance.name = 'bunker-entrance';
  parent.add(entrance);
  const concrete = new THREE.MeshStandardMaterial({color:0x74786a,roughness:1});
  const metal = new THREE.MeshStandardMaterial({color:0x404c42,roughness:.9});
  resources.push(concrete,metal);
  const block = (material,x,y,z,w,h,d) => {
    const part = new THREE.Mesh(box,material);
    part.position.set(x,y,z); part.scale.set(w,h,d); entrance.add(part);
    part.castShadow=part.receiveShadow=true;
    return part;
  };
  const solid = [
    block(concrete,-.35,.36,0,.18,.72,.90), block(concrete,.35,.36,0,.18,.72,.90),
    block(concrete,0,.76,0,.9,.13,.90),block(wood,0,.02,0,.85,.04,.84),
  ];
  if (closedBack) {
    block(concrete,0,.38,-.40,.89,.76,.12).name = 'bunker-back-wall';
    block(concrete,0,.75,-.33,.89,.14,.25);
    for (const side of [-1,1]) block(concrete,side*.394,.375,-.33,.102,.75,.25);
  }
  const fallback = block(metal,-.25,.34,.42,.48,.60,.06);
  fallback.rotation.y=-Math.PI/2;
  let closed=false, swing=1, previous, door=null, asset=null, disposed=false;
  function disposeModel(model) {
    const parts=new Set();
    model.traverse(node=>{if(node.isMesh){parts.add(node.geometry);parts.add(node.material);}});
    for(const part of parts)part.dispose();
  }
  new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .load(import.meta.env.BASE_URL+'shelters/tevy-blast-door.glb', gltf=>{
      if(disposed){disposeModel(gltf.scene);return;}
      asset=gltf.scene;
      door=asset.getObjectByName('blast_door');
      if(!door){disposeModel(asset);asset=null;return;}
      asset.scale.setScalar(.23);
      asset.position.z=.20;
      asset.traverse(node=>{if(node.isMesh)node.castShadow=node.receiveShadow=true;});
      for(const part of [...solid,fallback]) part.visible=false;
      door.rotation.y=-Math.PI/2*swing;
      entrance.add(asset);
    },undefined,()=>{ /* A simple local door stays available if the model fails. */ });
  return {
    setClosed(value){closed=value;},
    animate(seconds,reducedMotion){
      const elapsed=previous===undefined?0:Math.min(.05,Math.max(0,seconds-previous));
      previous=seconds;
      if(reducedMotion || !closed) swing=closed?0:1;
      else swing=Math.max(0,swing-elapsed/.9);
      const angle=-Math.PI/2*swing;
      if(door)door.rotation.y=angle;
      // The fallback rotates around the same edge as the imported hinge.
      fallback.rotation.y=angle;
      fallback.position.x=-.25+.24*Math.cos(angle);
      fallback.position.z=.42-.24*Math.sin(angle);
    },
    dispose(){disposed=true;if(asset)disposeModel(asset);},
  };
}
