import * as THREE from 'three';
import {createSafeCampArtwork} from './createSafeCampArtwork.js';
import {addTerrainCamp} from './addTerrainCamp.js';
import {createModularOriginView} from './createModularOriginView.js';
import {createOriginDamageView} from './createOriginDamageView.js';

// Original origin cabins and safe pavilions with a four-model CC0 camp subset.
// Footprints, camp assembly arrivals and nonburnability remain plain map data.
export function createBuildingView(map){
 const group=new THREE.Group(),resources=[],bunkerDoors=new Map();group.name='functional-buildings';
 const box=new THREE.BoxGeometry(1,1,1);resources.push(box);
 const roof=new THREE.BufferGeometry(),p=[];
 const v=[[-.5,0,-.5],[.5,0,-.5],[0,.36,-.5],[-.5,0,.5],[.5,0,.5],[0,.36,.5]];
 for(const f of [[0,2,1],[3,4,5],[0,3,5],[0,5,2],[1,2,5],[1,5,4],[0,1,4],[0,4,3]])for(const i of f)p.push(...v[i]);
 roof.setAttribute('position',new THREE.Float32BufferAttribute(p,3));roof.computeVertexNormals();resources.push(roof);
 const material=hex=>{const m=new THREE.MeshStandardMaterial({color:hex,roughness:1});resources.push(m);return m;};
 const wall=material(0xc5b68b),base=material(0x676557),origin=material(0x9a623b),safe=material(0x3c604b),door=material(0x362e22),blue=material(0x478ecb);
 const plank=material(0x876748),station=material(0x768568),trim=material(0xa2916b);
 const camps=createSafeCampArtwork({box,roof,roofMaterial:safe});resources.push(...camps.resources);
 const modular=map.buildings?.some(b=>b.modular)?createModularOriginView({box,roof,material,resources}):null;
 const damage=map.buildings?.some(b=>b.burnableOrigin)?createOriginDamageView(map,box,resources):null;
 for(const b of map.buildings??[]){
  const house=new THREE.Group();house.name=b.id;house.userData.building=b;
  if(b.modular){
   const {x,z}=b.modular.threshold;
   house.position.set((x-map.width/2)*map.cellSize,b.baseY,(z-map.height/2)*map.cellSize);
   house.rotation.y=Math.atan2(b.dx,b.dz);
   if (b.burnableOrigin) {
    const intact = new THREE.Group(); intact.name = 'origin-intact';
    house.add(intact);
    modular.decorate(intact,b,map.cellSize);
    damage.add(house,intact,b);
   } else modular.decorate(house,b,map.cellSize);
   group.add(house);continue;
  }
  house.position.set((b.x+.5-map.width/2)*map.cellSize,b.baseY,(b.z+.5-map.height/2)*map.cellSize);house.rotation.y=Math.atan2(b.dx,b.dz);
  const mesh=(g,m,x,y,z,sx,sy,sz)=>{const a=new THREE.Mesh(g,m);a.position.set(x,y,z);a.scale.set(sx,sy,sz);house.add(a);};
  const width=3*map.cellSize;
  const camp=map.camps?.find(c=>c.id===b.campId);
  if(camp){
   const artwork=addTerrainCamp(map,camp,house,camps,{box,roof,roofMaterial:safe});
   resources.push(...artwork.resources);
   if(artwork.bunkerDoor)bunkerDoors.set(camp.id,artwork.bunkerDoor);
   group.add(house);continue;
  }
  mesh(box,base,0,-.29,0,width,.6,width);
  if(b.kind==='safe'){camps.addTo(house,width);group.add(house);continue;}
  if(b.artwork==='bunkhouse'){
   mesh(box,plank,0,.36,.20,1.47,.72,1.05);
   mesh(roof,origin,0,.72,.09,1.49,.70,1.18);
   mesh(box,trim,0,.036,-.54,1.44,.075,.38);
   mesh(box,station,0,.64,-.54,1.49,.08,.41);
   for(const x of [-.62,.62])mesh(box,plank,x,.32,-.65,.06,.61,.06);
   mesh(box,door,0,.30,-.331,.32,.59,.017);
   for(const x of [-.47,.47])mesh(box,blue,x,.43,-.332,.22,.19,.016);
  }else if(b.artwork==='ranger'){
   mesh(box,station,0,.49,.065,1.12,.98,1.19);
   mesh(box,base,0,1.0,.065,1.38,.13,1.32);
   mesh(box,trim,0,1.08,.13,.84,.045,.82);
   mesh(box,door,0,.32,-.543,.33,.63,.02);
   mesh(box,blue,0,.815,-.543,.85,.14,.02);
   mesh(box,trim,.38,1.16,.32,.15,.25,.17);
  }else{
   mesh(box,wall,0,.43,0,width,.86,width);
   mesh(roof,origin,0,.86,0,b.artwork?width:width+.08,1,b.artwork?width:width+.08);
   mesh(box,door,0,.30,-width/2-.006,.34,.6,.012);
   mesh(box,blue,0,.75,-width/2-.012,.42,.12,.016);
  }
  group.add(house);
 }
 modular?.load();
 return {group,sync:damage?.sync,
  syncShelters(states){for(const state of states)bunkerDoors.get(state.id)?.setClosed(state.doorClosed);},
  animate(seconds,reduced){damage?.animate(seconds,reduced);for(const door of bunkerDoors.values())door.animate(seconds,reduced);},
  dispose(){modular?.dispose();for(const door of bunkerDoors.values())door.dispose();resources.forEach(r=>r.dispose());}};
}
