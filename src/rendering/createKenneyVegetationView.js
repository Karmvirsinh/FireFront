import { createQuaterniusFoliage } from './quaterniusFoliage.js';
import { createFieldLayout, makeLeafShrub, makeShrub, makeTallGrass } from './fieldVegetation.js';
import { createVegetationWind } from './vegetationWind.js';
import * as THREE from 'three';
import data from './data/natureRoster.json' with {type:'json'};
import {createWoodlandLayout} from './woodlandComposition.js';

const decode=text=>new Float32Array(Uint8Array.from(atob(text),c=>c.charCodeAt(0)).buffer);
export function createKenneyVegetationView(map){
 const layout=createWoodlandLayout(map),group=new THREE.Group(),resources=new Set(),meshes=[],byCell=new Map(),firePoses=new Map();group.name='kenney-woodland';
 const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}),plantMaterial=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,side:THREE.DoubleSide}),charMaterial=new THREE.MeshStandardMaterial({color:0x302b29,roughness:1});resources.add(material);resources.add(plantMaterial);resources.add(charMaterial);
 const matrix=new THREE.Matrix4(),q=new THREE.Quaternion(),position=new THREE.Vector3(),scale=new THREE.Vector3(),up=new THREE.Vector3(0,1,0),white=new THREE.Color(0xffffff),burnTint=new THREE.Color(0x89613f),hidden=new THREE.Matrix4().makeScale(0,0,0);
 function batch(name,g,items,role,mat=material,base=null,artOnly=false){
  resources.add(g);g.computeBoundingBox();const mesh=new THREE.InstancedMesh(g,mat,items.length);mesh.name=name;mesh.userData.fuelDecoration=true;mesh.userData.cells=items.map(p=>p.cell);mesh.userData.placements=items;mesh.userData.vegetationRole=role;mesh.frustumCulled=false;
  items.forEach((p,i)=>{
   position.set(p.x,p.y,p.z);scale.fromArray(p.scale);q.setFromAxisAngle(up,p.angle);matrix.compose(position,q,scale);
   const original=matrix.clone(),tint=white.clone();
   if(p.tint!==undefined)tint.multiplyScalar(p.tint);
   if(role==='crown'&&base){
    if(p.season>0){const target=new THREE.Color(p.season>.65?0xa95c32:0xb0a14c),green=new THREE.Color().fromArray(base);green.lerp(target,p.season);tint.setRGB(green.r/base[0],green.g/base[1],green.b/base[2]);}
    const v=Math.sin(p.cell*12.79)*.025;tint.multiply(new THREE.Color().setRGB(1+v,1,1-v));
   }
   mesh.setMatrixAt(i,role==='stump'?hidden:original);mesh.setColorAt(i,tint);
   if(!byCell.has(p.cell))byCell.set(p.cell,[]);byCell.get(p.cell).push({mesh,slot:i,original,tint,role});
   if(!artOnly&&['crown','grass','brush'].includes(role))firePoses.set(p.cell,{gx:p.gx,gz:p.gz,height:g.boundingBox.max.y*p.scale[1],radius:p.radius,kind:role,model:p.model,family:p.family,angle:p.angle});
  });
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);if(mesh.instanceColor)mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);group.add(mesh);meshes.push(mesh);
 }
 for(const model of data){const items=(model.kind==='tree'?layout.trees:layout[model.kind]).filter(p=>p.model===model.name);if(!items.length)continue;
  for(const part of model.parts){const g=new THREE.BufferGeometry();for(const key of ['position','normal','color'])g.setAttribute(key,new THREE.BufferAttribute(decode(part[key]),3));
   const replaceShrub=map.rendering?.fieldVegetation&&model.kind==='brush';
   const replaceBroadGrass=map.rendering?.fireAtmosphere&&model.kind==='grass'&&model.name.startsWith('plant_flat');
   if(replaceShrub||replaceBroadGrass){
    g.computeBoundingBox();
    for(const p of items)firePoses.set(p.cell,{gx:p.gx,gz:p.gz,height:g.boundingBox.max.y*p.scale[1],radius:p.radius,kind:part.role,model:p.model,family:p.family,angle:p.angle});
    g.dispose();
    if(replaceBroadGrass){
     const variant=model.name==='plant_flatTall'?1:3;
     batch('fine-grass-'+model.name,makeTallGrass(variant,true),items,'grass',plantMaterial,null,true);
    }
    continue;
   }
   batch(`${model.kind}-${model.name}-${part.role}`,g,items,part.role,model.kind==='grass'?plantMaterial:material,part.base);}
 }
 if(map.rendering?.fieldVegetation){
  const useKit=map.rendering.fireAtmosphere;
  const kit=useKit?createQuaterniusFoliage(resources):null;
  createFieldLayout(map).forEach((items,i)=>{
   if(!items.length)return;
   if(kit&&i<2){
    const name=i===0?'Grass_Wispy_Tall':'Grass_Common_Tall';
    for(const part of kit(name,i===0)) batch('tall-grass-'+i,part.geometry,items,'field',part.material,null,true);
   }else batch('tall-grass-'+i,makeTallGrass(i,useKit),items,i===3?'fieldUnderstory':'field',plantMaterial,null,true);
  });
  for(let i=0;i<3;i++){
   const items=layout.brush.filter(p=>Math.floor(p.angle*3/(2*Math.PI))===i);
   if(!items.length)continue;
   if(kit&&i<2){
    const name=i===0?'Bush_Common':'Bush_Common_Flowers';
    for(const part of kit(name))batch('shrub-form-'+i,part.geometry,items,'sturdyBrush',part.material,null,true);
   }else batch('shrub-form-'+i,(useKit?makeLeafShrub:makeShrub)(i),items,'sturdyBrush',plantMaterial,null,true);
  }

 }
 if(!map.rendering?.vegetationBurnArtwork){
  const stump=new THREE.CylinderGeometry(.055,.11,.58,5);stump.translate(0,.29,0);batch('charred-tree-remnants',stump,layout.trees,'stump',charMaterial);
 }
 const wind=map.rendering?.vegetationWind?createVegetationWind(meshes,{emphasizeFields:map.rendering.fireAtmosphere}):null;
 const color=new THREE.Color();
 function sync(index,state){const burning=state==='burning',exhausted=state==='burned-hot'||state==='burned-cool';
  for(const item of byCell.get(index)??[]){const {mesh,slot,original,tint,role}=item;matrix.copy(original);if(role==='stump'){if(!exhausted)matrix.copy(hidden);}else if(exhausted)matrix.copy(hidden);else if(burning&&(['grass','brush','field','fieldUnderstory','sturdyBrush'].includes(role)))matrix.scale(new THREE.Vector3(.82,.65,.82));mesh.setMatrixAt(slot,matrix);mesh.instanceMatrix.addUpdateRange(slot*16,16);mesh.instanceMatrix.needsUpdate=true;color.copy(tint);if(burning)color.multiply(burnTint);mesh.setColorAt(slot,color);mesh.instanceColor.addUpdateRange(slot*3,3);mesh.instanceColor.needsUpdate=true;}
 }
 let disposed=false;return {group,layout,firePoses,wind,treeCells:new Set(layout.trees.map(p=>p.cell)),sync,dispose(){if(disposed)return;disposed=true;wind?.dispose();meshes.forEach(m=>m.dispose());resources.forEach(r=>r.dispose());}};
}
