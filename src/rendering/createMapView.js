import { createEndpointMarker } from './evacuationMarkers.js';
import { createFireAtmosphere } from './fireAtmosphere.js';
import {createWaterView} from './createWaterView.js';
import {createBuildingView} from './createBuildingView.js';
import {createValleyRocks} from './createValleyRocks.js';
import {createVegetationView} from './createVegetationView.js';
import {createSurfaceMaterials} from './surfaceMaterials.js';
import {prepareSurfaceGeometry} from './prepareSurfaceGeometry.js';
import { createCanopyLayout } from './createCanopyLayout.js';
import { sampleTerrainHeight, sampleTraversalHeight } from '../world/terrain.js';
import { createTerrainTiles, createTerrainSkirt } from './terrainGeometry.js';
import * as THREE from 'three';
import { createTrailFuelMarks } from './trailFuelMarks.js';
import { createFireView } from './createFireView.js';
import { createVegetationBurnView } from './createVegetationBurnView.js';
import { getMapRendering } from '../world/mapContract.js';

const COLORS = {
  obstacle: 0x8c9698, vegetation: 0x527648, route: 0xe0c58e,
  start: 0x478ecb, safe: 0x55b69b, clearing: 0xc5bd8b, building: 0x80654d, camp: 0x937651, water: 0x588c89, bridge: 0x846446,
};
const FIRE_COLORS = { burning: 0x67482f, 'burned-hot': 0x332a29, 'burned-cool': 0x4e5663 };
const FUEL_COLORS = { brush: 0x527648, grass: 0x91aa59, forest: 0x345b44 };

export function createMapView(map) {
  const { labels, decorationBounds, terrainColors = {}, compactEndpoints = false } = getMapRendering(map);
  function groundColor(cell, index) {
    // Spawn capacity is logical data; only one generated origin cell is colored.
    const terrain = compactEndpoints && cell.terrain === 'start'
      && index !== map.start.z * map.width + map.start.x ? 'route' : cell.terrain;
    return FUEL_COLORS[cell.fuelType] ?? terrainColors[terrain] ?? COLORS[terrain];
  }
  const surfaceFinish=map.generation&&map.elevation?createSurfaceMaterials(map,{simulator:true}):null;
  const group = new THREE.Group();
  const buildingView=map.buildings?.length?createBuildingView(map):null;
  if(buildingView)group.add(buildingView.group);
  const resources = [], endpointMarkers = [];
  let fireStarted = false, tourClosedAt = -Infinity;
  const waterView = createWaterView(map);
  if (waterView) group.add(waterView.group);
  const valleyRocks=map.pathNetwork?.treadLines && import.meta.env
    ? createValleyRocks(map,`${import.meta.env.BASE_URL}comparison/kenney/`) : null;
  if (valleyRocks) group.add(valleyRocks.group);
  const transform = new THREE.Object3D();
  const color = new THREE.Color();
  function positionFor(x, z, y = 0) {
    return [(x + 0.5 - map.width / 2) * map.cellSize, y + sampleTerrainHeight(map, x + .5, z + .5),
      (z + 0.5 - map.height / 2) * map.cellSize];
  }
  function instances(geometry, material, positions) {
    resources.push(geometry, material);
    const mesh = new THREE.InstancedMesh(geometry, material, positions.length);
    positions.forEach((position, index) => {
      transform.position.set(...position);
      transform.updateMatrix();
      mesh.setMatrixAt(index, transform.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    group.add(mesh);
    return mesh;
  }

  const tileGeometry = new THREE.PlaneGeometry(map.cellSize, map.cellSize);
  tileGeometry.rotateX(-Math.PI / 2);
  const tiles = map.elevation ? createTerrainTiles(map) : instances(tileGeometry, new THREE.MeshStandardMaterial(),
    map.cells.map((_, i) => positionFor(i % map.width, Math.floor(i / map.width))));
  tiles.name = 'ground-tiles';
  if (map.elevation) {
    tileGeometry.dispose(); group.add(tiles);
    if(surfaceFinish){tiles.material.dispose();tiles.material=surfaceFinish.ground;prepareSurfaceGeometry(map,tiles.geometry);resources.push(...surfaceFinish.resources);}
    resources.push(tiles.geometry);if(!surfaceFinish)resources.push(tiles.material);
    const skirt = createTerrainSkirt(map);
    if(surfaceFinish){skirt.material.dispose();skirt.material=surfaceFinish.cutaway;prepareSurfaceGeometry(map,skirt.geometry,{cutaway:true});}
    group.add(skirt);resources.push(skirt.geometry);if(!surfaceFinish)resources.push(skirt.material);
  }
  // Visual base ends below y=0; the authoritative playable plane stays unchanged.
  for (const [height, y, hex] of (map.elevation ? [] : [[0.18, -0.10, 0x735338], [0.50, -0.44, 0x4b5145]])) {
    const geometry = new THREE.BoxGeometry(map.width * map.cellSize, height, map.height * map.cellSize);
    // The ground tiles already cover the base. Hidden upper caps only compete
    // with them in the depth buffer at distant views (soil is just 0.01 below).
    // Retain the sides/bottom, without changing ground height or camera limits.
    const normals = geometry.getAttribute('normal');
    const indices = [];
    for (let i = 0; i < geometry.index.count; i += 3) {
      const a = geometry.index.getX(i);
      if (normals.getY(a) > 0.5) continue;
      indices.push(a, geometry.index.getX(i + 1), geometry.index.getX(i + 2));
    }
    geometry.setIndex(indices);
    geometry.clearGroups(); // One material for the retained faces.
    const material = new THREE.MeshStandardMaterial({ color: hex });
    const base = new THREE.Mesh(geometry, material);
    base.name = 'terrain-base';
    base.position.y = y;
    group.add(base);
    resources.push(geometry, material);
  }
  // Current terrain-first environments adopt Beta artwork. Historical/fixed
  // rendering fixtures keep their original decoration path for comparison.
  const vegetationView=map.generation?.settings?.terrainFirst?createVegetationView(map):null;
  const vegetationBurn=map.rendering?.vegetationBurnArtwork
    ?createVegetationBurnView(map,vegetationView?.firePoses??new Map(),surfaceFinish?.treadImage):null;
  if(vegetationBurn)group.add(vegetationBurn.group);
  const forestCells=[],decorationByCell=new Map(),rocks=[];
  let treeHeight=1;
  map.cells.forEach((cell,index)=>{
    const x=index%map.width,z=Math.floor(index/map.width);
    tiles.setColorAt(index,color.setHex(groundColor(cell,index)));
    if(!valleyRocks&&cell.terrain==='obstacle'&&x>=decorationBounds.x0&&x<=decorationBounds.x1&&z>=decorationBounds.z0&&z<=decorationBounds.z1&&x%4===0&&z%4===0)rocks.push(positionFor(x,z,.12));
  });
  tiles.instanceColor.needsUpdate=true;
  if(vegetationView){group.add(vegetationView.group);forestCells.push(...vegetationView.treeCells);}
  else {
    const brush = [];
    const grass = [];
    const forest = [];
    const canopy = map.rendering?.canopyVersion ? new Map(createCanopyLayout(map).map(tree=>[tree.cell,tree])) : null;
    const treeScales = [];
    const brushCells = [];
    const grassCells = [];
    map.cells.forEach((cell, index) => {
      const x = index % map.width;
      const z = Math.floor(index / map.width);
      if (cell.fuelType === 'brush' && x % 2 === 0 && z % 2 === 0) {
        brush.push(positionFor(x, z, 0.16));
        brushCells.push(index);
      }
      if (cell.fuelType === 'grass' && x % 2 === 0 && z % 2 === 0) {
        grass.push(positionFor(x, z, 0.06));
        grassCells.push(index);
      }
      if (cell.fuelType === 'forest' && (canopy ? canopy.has(index) : x % 2 === 0 && z % 2 === 0)) {
        const tree=canopy?.get(index);
        forest.push(positionFor(tree ? tree.x-.5 : x, tree ? tree.z-.5 : z, 0));
        treeScales.push(tree ? new THREE.Vector3(tree.width,tree.height,tree.width) : new THREE.Vector3(1,1,1));
        forestCells.push(index);
      }
    });
    const shrubGeometry = new THREE.DodecahedronGeometry(0.23, 0);
    shrubGeometry.scale(1, 0.65, 1);
    const brushMesh = instances(shrubGeometry,
      new THREE.MeshStandardMaterial({ color: 0x2f5638 }), brush);
    const grassMesh = instances(new THREE.BoxGeometry(0.18, 0.12, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x72934c }), grass);
    const trunkGeometry = new THREE.CylinderGeometry(0.045, 0.06, 0.4, 5);
    trunkGeometry.translate(0, 0.2, 0);
    const crownGeometry = new THREE.ConeGeometry(0.28, 0.75, 6);
    crownGeometry.translate(0, 0.7, 0);
    const trunks = instances(trunkGeometry, new THREE.MeshStandardMaterial({ color: 0x71523b }), forest);
    const crowns = instances(crownGeometry, new THREE.MeshStandardMaterial({ color: 0x244631 }), forest);
    for (const mesh of [trunks,crowns]) {
      treeScales.forEach((scale,i)=>{const matrix=new THREE.Matrix4();mesh.getMatrixAt(i,matrix);matrix.scale(scale);mesh.setMatrixAt(i,matrix);});
      mesh.instanceMatrix.needsUpdate=true;
    }
    for (const [mesh, cells, name] of [[brushMesh, brushCells, 'brush'], [grassMesh, grassCells, 'grass'],
      [trunks, forestCells, 'forest-trunks'], [crowns, forestCells, 'forest-crowns']]) {
      mesh.name = name;
      mesh.userData.fuelDecoration = true;
      mesh.userData.cells = [...cells];
      cells.forEach((cellIndex, instanceIndex) => {
        const matrix = new THREE.Matrix4();
        mesh.getMatrixAt(instanceIndex, matrix);
        mesh.setColorAt(instanceIndex, color.setHex(0xffffff));
        if (!decorationByCell.has(cellIndex)) decorationByCell.set(cellIndex, []);
        decorationByCell.get(cellIndex).push({ mesh, instanceIndex, matrix });
      });
    }

    crownGeometry.computeBoundingBox();treeHeight=crownGeometry.boundingBox.max.y;
  }
  instances(new THREE.DodecahedronGeometry(0.22, 0),
    new THREE.MeshStandardMaterial({ color: 0x687276 }), rocks);
  function label(text, x, z, width, lift=0.35) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#233c2c';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#f4e5bd';
    ctx.font = 'bold 88px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 64);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.SpriteMaterial({ map: texture, depthTest: false, depthWrite: false });
    const sprite = new THREE.Sprite(material);
    sprite.name = 'map-label';
    sprite.userData.text = text;
    sprite.position.set(...positionFor(x, z, lift));
    sprite.scale.set(width, width / 4, 1);
    sprite.renderOrder = 1;
    group.add(sprite);
    resources.push(texture, material);
  }
  if (map.rendering?.evacuationReadability) {
    for (const [kind, sites] of [['origin', map.origins], ['safe', map.safeZones]]) {
      for (const [index, site] of sites.entries()) {
        const bunker = map.shelters?.some(shelter => shelter.id === site.id && shelter.kind === 'bunker');
        const title = kind === 'origin' ? 'Start ' : bunker ? 'Bunker ' : 'Safe Zone ';
        const text = title + (index + 1);
        const legacyLabel = labels.find(item => (item.campId ?? item.buildingId) === (site.buildingId ?? site.id));
        const legacyWidth = kind === 'safe' ? Math.min(1.8, legacyLabel?.width ?? 1.8) : legacyLabel?.width ?? 2.8;
        const marker = createEndpointMarker(document, kind, text, legacyWidth);
        const { sprite, resources: markerResources } = marker;
        endpointMarkers.push(marker);
        if (kind === 'safe') sprite.userData.shelterId = site.id;
        const building = map.buildings.find(b => b.id === (site.buildingId ?? site.id));
        const lift = kind === 'origin' ? 2.05 : 1.52;
        sprite.position.set(...positionFor(site.x, site.z, lift));
        if (building) sprite.position.y = building.baseY + lift;
        group.add(sprite);
        resources.push(...markerResources);
      }
    }
  } else for (const item of labels) {
    const camp=map.buildings?.find(b=>b.kind==='safe'&&b.id===(item.campId??item.buildingId));
    if(camp){
      const x=camp.entrance%map.width,z=Math.floor(camp.entrance/map.width);
      // Existing ground-offset labels can land across a tent/roof depending on
      // facility orientation. Lift a compact label over the outside arrival.
      label(item.text,x,z,Math.min(item.width,1.8),camp.baseY+1.65-sampleTerrainHeight(map,x+.5,z+.5));
    }else label(item.text, item.x, item.z, item.width, item.lift);
  }

  // Hollow square marks the exact logical cell, unlike the tapered active flames.
  function outline(size, thickness, hex) {
    const shape = new THREE.Shape();
    const half = size / 2;
    shape.moveTo(-half, -half); shape.lineTo(half, -half);
    shape.lineTo(half, half); shape.lineTo(-half, half); shape.closePath();
    const hole = new THREE.Path();
    const inner = half - thickness;
    hole.moveTo(-inner, -inner); hole.lineTo(-inner, inner);
    hole.lineTo(inner, inner); hole.lineTo(inner, -inner); hole.closePath();
    shape.holes.push(hole);
    const geometry = new THREE.ShapeGeometry(shape);
    geometry.rotateX(-Math.PI / 2);
    const material = new THREE.MeshBasicMaterial({ color: hex, side: THREE.DoubleSide,
      depthTest: false, depthWrite: false });
    resources.push(geometry, material);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.renderOrder = 2;
    return mesh;
  }
  const trailFuel = createTrailFuelMarks(map);
  if (trailFuel) group.add(trailFuel.group);
  const ignitionMarkers = [];
  function addIgnitionMarker() {
    const marker = outline(map.cellSize, 0.045, 0x302619);
    marker.name = 'ignition-selection';
    const amber = outline(map.cellSize - 0.02, 0.04, 0xffbf54);
    amber.position.y = 0.002;
    marker.add(amber);
    marker.visible = false;
    group.add(marker);
    ignitionMarkers.push({marker,amber});
  }
  const fireView = createFireView(map, {
    treeCells: new Set(forestCells), treeHeight, vegetationPoses:vegetationView?.firePoses,
  });
  group.add(fireView.group);
  const atmosphere = map.rendering?.fireAtmosphere ? createFireAtmosphere(map, vegetationView?.firePoses) : null;
  if (atmosphere) group.add(atmosphere.group);

  function syncFire(simulation, seconds = 0) {
    fireStarted = simulation.started;
    vegetationBurn?.setTime(seconds);
    atmosphere?.setTime(seconds);
    for (const index of simulation.takeChanges()) {
      const cell = simulation.cells[index];
      trailFuel?.sync(index,cell.state);
      buildingView?.sync?.(index, cell);
      waterView?.sync(index, cell);
      if (map.cells[index].terrain !== 'bridge') surfaceFinish?.setFireState(index,cell.state);
      vegetationView?.sync(index,cell.state);
      vegetationBurn?.sync(index,cell);
      tiles.setColorAt(index, color.setHex(FIRE_COLORS[cell.state] ?? groundColor(map.cells[index], index)), cell.state === 'unburned');
      tiles.instanceColor.addUpdateRange(index * 3, 3);
      tiles.instanceColor.needsUpdate = true;
      atmosphere?.sync(index, cell, seconds);
      if (!cell.originId) fireView.sync(index, cell.state);
      for (const decoration of decorationByCell.get(index) ?? []) {
        const matrix = decoration.matrix.clone();
        const tree = decoration.mesh.name.startsWith('forest-');
        const exhausted = cell.state === 'burned-hot' || cell.state === 'burned-cool';
        // Standing trees darken during burning; exhaustion alone reveals the stump.
        if (tree && exhausted) {
          matrix.scale(decoration.mesh.name === 'forest-trunks'
            ? new THREE.Vector3(0.8, 0.35, 0.8) : new THREE.Vector3(0, 0, 0));
        } else if (!tree) {
          if (cell.fuel === 0) matrix.scale(new THREE.Vector3(0, 0, 0));
          else if (cell.state === 'burning') matrix.scale(new THREE.Vector3(0.65, 0.45, 0.65));
        }
        decoration.mesh.setColorAt(decoration.instanceIndex,
          color.setHex(tree && exhausted ? 0x302b29 : cell.state === 'burning' ? 0x89613f : 0xffffff));
        decoration.mesh.instanceColor.addUpdateRange(decoration.instanceIndex * 3, 3);
        decoration.mesh.instanceColor.needsUpdate = true;
        decoration.mesh.setMatrixAt(decoration.instanceIndex, matrix);
        decoration.mesh.instanceMatrix.addUpdateRange(decoration.instanceIndex * 16, 16);
        decoration.mesh.instanceMatrix.needsUpdate = true;
      }
    }
    surfaceFinish?.flush();
    const selected = simulation.started ? [] : simulation.ignitionCells ?? (simulation.selected === null ? [] : [simulation.selected]);
    while (ignitionMarkers.length < selected.length) addIgnitionMarker();
    for (const [i,{marker,amber}] of ignitionMarkers.entries()) {
      const index = selected[i];
      marker.visible = index !== undefined && !simulation.started;
      if (!marker.visible) continue;
      const x = index % map.width;
      const z = Math.floor(index / map.width);
      marker.position.set(...positionFor(x, z, 0.025));
      marker.position.y = sampleTraversalHeight(map,x+.5,z+.5)+.025;
      if (map.elevation) for (const part of [marker, amber]) {
        const vertices=part.geometry.getAttribute('position');
        const center=sampleTraversalHeight(map,x+.5,z+.5);
        for(let v=0;v<vertices.count;v++) vertices.setY(v,
          sampleTraversalHeight(map,x+.5+vertices.getX(v)/map.cellSize,
            z+.5+vertices.getZ(v)/map.cellSize)-center);
        vertices.needsUpdate=true; part.geometry.computeBoundingSphere();
      }
    }
  }

  return {
    group,
    ground:tiles,
    waterPicking: waterView?.picking,
    vegetationWind: vegetationView?.wind,
    syncFire,
    syncShelters(states) { buildingView?.syncShelters(states); },
    atmosphere,
    highlightEndpoints(seconds) { tourClosedAt = seconds; },
    animate(seconds, reducedMotion, waterSeconds = seconds, waterStill = reducedMotion, cameraPosition) {
      for (const marker of endpointMarkers) marker.animate(seconds, fireStarted, reducedMotion, seconds - tourClosedAt, cameraPosition);
      fireView.animate(seconds, reducedMotion);
      waterView?.animate?.(waterSeconds, waterStill);
      buildingView?.animate?.(seconds, reducedMotion);
    },
    dispose() {
      trailFuel?.dispose();
      atmosphere?.dispose();
      fireView.dispose();
      waterView?.dispose();
      vegetationView?.dispose();
      vegetationBurn?.dispose();
      buildingView?.dispose();
      valleyRocks?.dispose();
      group.children.forEach((child) => { if (child.isInstancedMesh) child.dispose(); });
      resources.forEach((resource) => resource.dispose());
    },
  };
}
