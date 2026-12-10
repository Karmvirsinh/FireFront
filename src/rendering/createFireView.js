import { sampleTerrainHeight, sampleTraversalHeight } from '../world/terrain.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createEmberPatch, createEmberMaterial } from './emberArtwork.js';
import { leavesBurnRemains } from './vegetationBurnLayout.js';

// Rendering only: no clocks, fuel consumption, or random numbers enter the simulation.
export function createFireView(map, { treeCells, treeHeight, vegetationPoses = null }) {
  const group = new THREE.Group();
  const burning = new Map();
  const hidden = new THREE.Matrix4().makeScale(0, 0, 0);
  const transform = new THREE.Object3D();
  const resources = [];
  let wasReduced = true;
  const treeIndices = [...treeCells];
  const treeSlots = new Map(treeIndices.map((cell, slot) => [cell, slot]));
  const mineralNeighbors=new Set();
  map.cells.forEach((cell,index)=>{
    if(cell.surfaceCover!=='mineral')return;
    const x=index%map.width,z=Math.floor(index/map.width);
    for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
      const nx=x+dx,nz=z+dz;
      if(nx>=0&&nz>=0&&nx<map.width&&nz<map.height)mineralNeighbors.add(nz*map.width+nx);
    }
  });
  function batch(name, geometry, color, cells = null) {
    const material = color.isMaterial ? color : new THREE.MeshBasicMaterial({ color });
    const mesh = new THREE.InstancedMesh(geometry, material, cells?.length ?? map.cells.length);
    if (cells) mesh.userData.cells = cells;
    mesh.name = name;
    geometry.computeBoundingBox();
    const box=geometry.boundingBox;
    mesh.userData.horizontalExtent=Math.max(Math.abs(box.min.x),Math.abs(box.max.x),Math.abs(box.min.z),Math.abs(box.max.z));
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < mesh.count; i += 1) mesh.setMatrixAt(i, hidden);
    mesh.instanceMatrix.needsUpdate = true;
    group.add(mesh);
    resources.push(geometry, material);
    return mesh;
  }
  function tongues(parts) {
    const pieces = parts.map(([x, z, height, radius]) => {
      const geometry = new THREE.ConeGeometry(radius, height, 5);
      geometry.translate(x, height / 2 + 0.015, z);
      return geometry;
    });
    const merged = mergeGeometries(pieces);
    pieces.forEach((geometry) => geometry.dispose());
    return merged;
  }
  const showFlames = !map.rendering?.fireAtmosphere;
  // Restore the original compact, fuller cluster for grass, brush and floor fuel.
  const flameGeometry = showFlames && tongues([[0, 0, 0.32, 0.115],
    [-0.12, 0.04, 0.20, 0.065], [0.12, -0.04, 0.23, 0.065]]);
  const flames = showFlames && batch('fire-flames', flameGeometry, 0xff8a20);
  const coreGeometry = showFlames && new THREE.ConeGeometry(0.065, 0.19, 5).translate(0, 0.11, 0.025);
  const cores = showFlames && batch('fire-cores', coreGeometry, 0xffe19a);
  // A separate surrounding cluster reaches the crown at actual tree models only.
  // Open gaps preserve the standing silhouette. Beta poses scale the cluster
  // to its actual tree within the layout’s trail/endpoint clearance.
  const treeFlames = showFlames && batch('tree-flames', tongues([
    [0, 0.13, treeHeight * 1.05 - 0.015, 0.11],
    [-0.11, -0.08, treeHeight * 0.95 - 0.015, 0.12],
    [0.11, -0.08, treeHeight * 0.85 - 0.015, 0.12],
  ]), 0xff8a20, treeIndices);
  const treeCores = showFlames && batch('tree-cores', tongues([
    [0, 0.16, treeHeight * 0.8, 0.06],
    [-0.13, -0.09, treeHeight * 0.65, 0.055],
    [0.13, -0.09, treeHeight * 0.6, 0.055],
  ]), 0xffd76a, treeIndices);
  const emberGeometry = createEmberPatch(map.cellSize);
  const emberArt = createEmberMaterial();
  const wet = new Set(map.water?.wetCells ?? []);
  const emberSlots = map.rendering?.vegetationBurnArtwork ? new Map(
    map.cells.flatMap((cell, i) => cell.terrain === 'bridge' && !wet.has(i) ? [i] : [])
      .map((cell, i) => [cell, i])) : null;
  let embers;
  let emberTemplate;
  if (map.elevation) {
    emberTemplate=emberGeometry.getAttribute('position').array;
    const count=emberSlots?.size??map.cells.length;
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(
      new Float32Array(emberTemplate.length*count),3));
    for (const name of ['color', 'cinderGlow']) {
      const attr = emberGeometry.getAttribute(name);
      const values = new Float32Array(attr.array.length * count);
      for (let i = 0; i < count; i++) values.set(attr.array, i * attr.array.length);
      geometry.setAttribute(name, new THREE.BufferAttribute(values, attr.itemSize));
    }
    emberGeometry.dispose();
    const material=emberArt.material;
    embers=new THREE.Mesh(geometry,material); embers.name='fire-embers'; embers.frustumCulled=false;
    group.add(embers);resources.push(geometry,material);
  } else embers = batch('fire-embers', emberGeometry, emberArt.material);
  function write(mesh, index, active, scale = 1, footprint = 1) {
    if (mesh === embers && emberTemplate) {
      const slot=emberSlots?emberSlots.get(index):index;
      if(slot===undefined)return;
      const vertices=mesh.geometry.getAttribute('position');
      const gx=index%map.width+.5,gz=Math.floor(index/map.width)+.5;
      const angle=index*2.399963,cos=Math.cos(angle),sin=Math.sin(angle);
      for(let v=0;v<emberTemplate.length/3;v++) {
        const x=emberTemplate[v*3],dy=emberTemplate[v*3+1],z=emberTemplate[v*3+2];
        const dx=x*cos-z*sin,dz=x*sin+z*cos;
        vertices.setXYZ(slot*emberTemplate.length/3+v,
          active?(gx-map.width/2)*map.cellSize+dx:0,
          active?sampleTerrainHeight(map,gx+dx/map.cellSize,gz+dz/map.cellSize)+dy:0,
          active?(gz-map.height/2)*map.cellSize+dz:0);
      }
      vertices.needsUpdate=true;return;
    }
    const slot = mesh.userData.cells ? treeSlots.get(index) : index;
    if (slot === undefined) return;
    const pose=vegetationPoses?.get(index),gx=pose?.gx??index%map.width+.5,gz=pose?.gz??Math.floor(index/map.width)+.5;
    transform.position.set((gx-map.width/2)*map.cellSize,sampleTraversalHeight(map,gx,gz),(gz-map.height/2)*map.cellSize);
    const tree=treeCells.has(index);
    const height=pose?(tree?pose.height/treeHeight:Math.max(.7,pose.height/.32)):1;
    let width=pose?(tree?Math.min(1.8,pose.radius*.7/.24):Math.max(.65,Math.min(1.5,pose.radius/.24))):1;
    // Keep a fuel-cell flame's lateral footprint off neighboring mineral faces.
    // Preserve its height and flicker; this is not a simulation/fire-edge rule.
    if(mineralNeighbors.has(index)&&mesh.userData.horizontalExtent>0){
      const u=gx-Math.floor(gx),v=gz-Math.floor(gz);
      width=Math.min(width,(Math.min(u,1-u,v,1-v)*map.cellSize-.01)/mesh.userData.horizontalExtent);
    }
    transform.scale.set(width * footprint, scale * height, width * footprint);
    transform.rotation.y = mesh === embers ? index * 2.399963 : 0;
    transform.updateMatrix();
    mesh.setMatrixAt(slot, active ? transform.matrix : hidden);
    mesh.instanceMatrix.addUpdateRange(slot * 16, 16);
    mesh.instanceMatrix.needsUpdate = true;
  }
  return {
    group,
    sync(index, state) {
      if(map.cells[index]?.surfaceCover==='mineral')state='unburned';
      if (showFlames) {
        if (state === 'burning') {
          if (!burning.has(index)) burning.set(index, null);
        }
        else burning.delete(index);
        const tree = treeCells.has(index);
        write(flames, index, state === 'burning' && !tree);
        write(cores, index, state === 'burning' && !tree);
        write(treeFlames, index, state === 'burning' && tree);
        write(treeCores, index, state === 'burning' && tree);
      }
      write(embers, index, state === 'burned-hot' && !wet.has(index)
        && !(map.rendering?.vegetationBurnArtwork && leavesBurnRemains(map.cells[index])));
    },
    animate(seconds, reducedMotion) {
      emberArt.animate(seconds, reducedMotion);
      if (!showFlames || reducedMotion && wasReduced) return;
      for (const [index, firstFrame] of burning) {
        // Stable per-cell phase; render-time flicker never advances simulation time.
        if (firstFrame === null) burning.set(index, seconds);
        const tree = treeCells.has(index);
        const floorFlame = !tree && map.cells[index].terrain !== 'bridge';
        const duration = 0.3 + (index * 37 % 101) * 0.003;
        const progress = reducedMotion || !floorFlame ? 1
          : Math.min(1, Math.max(0, (seconds - (firstFrame ?? seconds)) / duration));
        const growth = 1 - (1 - progress) ** 2;
        const flicker = reducedMotion ? 1 : 1 + 0.08 * Math.sin(seconds * 7 + index * 2.4);
        const pair = tree ? [treeFlames, treeCores] : [flames, cores];
        for (const mesh of pair) {
          write(mesh, index, true, flicker * (0.68 + 0.32 * growth), 0.48 + 0.52 * growth);
        }
      }
      wasReduced = reducedMotion;
    },
    dispose() {
      group.children.forEach((mesh) => mesh.dispose?.());
      resources.forEach((resource) => resource.dispose());
    },
  };
}
