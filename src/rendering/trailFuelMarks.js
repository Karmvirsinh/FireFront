import * as THREE from 'three';
import { treadPoint } from '../world/generation/trailTread.js';
import { sampleTerrainHeight } from '../world/terrain.js';

export function createTrailFuelMarks(map) {
  const cells = map.cells.flatMap((cell,index) => cell.flammableTrail ? [index] : []);
  if (!cells.length) return null;
  const group = new THREE.Group();
  const blade = new THREE.PlaneGeometry(.048,.13).rotateX(-Math.PI/2);
  const material = new THREE.MeshBasicMaterial({color:0xe5bd70,side:THREE.DoubleSide});
  const markers = new Map();
  for (const index of cells) {
    const marker = new THREE.Group();
    marker.name = 'flammable-trail-straw';
    const point = treadPoint(map,index);
    for(const [dx,dz,angle] of [[-.28,-.19,.42],[.23,.12,-.73],[-.09,.26,1.14]]){
      const x=point.x+dx,z=point.z+dz;
      const stripe=new THREE.Mesh(blade,material);
      stripe.position.set((x-map.width/2)*map.cellSize,sampleTerrainHeight(map,x,z)+.023,(z-map.height/2)*map.cellSize);
      stripe.rotation.y=angle;marker.add(stripe);
    }
    markers.set(index,marker);
    group.add(marker);
  }
  return { group,sync(index,state) { const marker=markers.get(index);if(marker)marker.visible=state==='unburned'; },
    dispose(){blade.dispose();material.dispose();} };
}
