import { applyWaterMotion } from './waterMotion.js';
import { applyWaterDropMaterial } from './waterDropMaterial.js';
import * as THREE from 'three';
import { createRiverGeometry } from './createRiverGeometry.js';
import { bridgeDesign } from '../world/bridgeLayout.js';
import { sampleTerrainHeight, sampleTraversalHeight } from '../world/terrain.js';

// Clip each original height triangle to its logical deck rectangle. This
// preserves the exact displayed height (including its fine diagonal split).
function clip(poly, axis, boundary, sign) {
  const result = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const da = sign * (a[axis] - boundary), db = sign * (b[axis] - boundary);
    if (da >= 0) result.push(a);
    if ((da >= 0) !== (db >= 0)) {
      const t = da / (da - db);
      result.push(a.map((v, j) => v + (b[j] - v) * t));
    }
  }
  return result;
}

export function createWaterView(map) {
  if (!map.water) return null;
  const { basin, river, bridges, trailElevation } = map.water;
  const group = new THREE.Group(), picking = [], resources = [];
  const sections = new Map();
  const world = (x, z, y) => [(x-map.width/2)*map.cellSize, y, (z-map.height/2)*map.cellSize];
  function mesh(name, geometry, material, position) {
    const object = new THREE.Mesh(geometry, material);
    object.name = name;
    if (position) object.position.set(...position);
    group.add(object);
    return object;
  }

  // The graded bed occludes the plane at the exact shoreline.
  const waterSize = basin ? (basin.radius + .5) * map.cellSize * 2 : 0;
  const shaped = Boolean(river || basin?.radii);
  const surface = shaped ? createRiverGeometry(map)
    : new THREE.PlaneGeometry(waterSize,waterSize).rotateX(-Math.PI/2);
  const water = new THREE.MeshStandardMaterial({color:shaped?0xffffff:0x3c828c,
    vertexColors:shaped, roughness:.36, metalness:.16});
  const vividMotion = Boolean(map.rendering?.environmentalMotion);
  const animateDrop=surface.hasAttribute('waterFlow')
    ? applyWaterDropMaterial(water, vividMotion, surface.hasAttribute('waterfallSheet')) : null;
  const animateCurrent=surface.hasAttribute('waterCurrent')
    ? applyWaterMotion(water, !map.rendering.waterMotionDisabled, vividMotion) : null;
  resources.push(surface,water);
  picking.push(mesh('open-water',surface,water,!shaped && basin ? world(basin.x,basin.z,basin.level) : null));

  if (bridges.length) {
    const plank = new THREE.MeshStandardMaterial({vertexColors:true, roughness:.9, polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-2});
    const scorched = plank.clone();
    scorched.color.setHex(0x695047);
    const wood = new THREE.MeshStandardMaterial({color:0x61503b, roughness:1});
    const beam = new THREE.BoxGeometry(1,1,1);
    resources.push(plank, scorched, wood, beam);
    const fine = trailElevation.surface;
    const rx = fine.width / map.width, rz = fine.height / map.height;
    const original = (x,z) => [x/rx, fine.cornerHeights[z*(fine.width+1)+x], z/rz];
    for (const bridge of bridges) {
      const design = bridgeDesign(map, bridge);
      for (const [section, index] of bridge.cells.entries()) {
        const positions = [], colors = [], rails = [];
        const x = index % map.width, z = Math.floor(index/map.width);
        // Each strip is a plank laid across the existing walking direction.
        for (let strip = 0; strip < 4; strip++) {
          const along = strip / 4;
          const left = x + (bridge.axis === 'x' ? along : 0);
          const near = z + (bridge.axis === 'z' ? along : 0);
          const right = left + (bridge.axis === 'x' ? .25 : 1);
          const far = near + (bridge.axis === 'z' ? .25 : 1);
          const shade = new THREE.Color([0x98643f,0xaa7950,0x8c5e3f,0x9c6b45][(index+strip)%4]);
          for (let iz=Math.floor(near*rz); iz<Math.ceil(far*rz); iz++) {
            for (let ix=Math.floor(left*rx); ix<Math.ceil(right*rx); ix++) {
              const a=original(ix,iz), b=original(ix,iz+1), c=original(ix+1,iz+1), d=original(ix+1,iz);
              for (let polygon of [[a,b,c],[a,c,d]]) {
                for (const bounds of [[0,left,1],[0,right,-1],[2,near,1],[2,far,-1]]) polygon=clip(polygon,...bounds);
                for (let k=1; k+1<polygon.length; k++) {
                  for (const [gx,y,gz] of [polygon[0],polygon[k],polygon[k+1]]) {
                    positions.push(...world(gx,gz,y));
                    colors.push(shade.r,shade.g,shade.b);
                  }
                }
              }
            }
          }
        }
        for (const side of [-1,1]) {
          const gx = x+.5 + (bridge.axis === 'z' ? side*.44 : 0);
          const gz = z+.5 + (bridge.axis === 'x' ? side*.44 : 0);
          const y = sampleTraversalHeight(map,gx,gz);
          const alongX = bridge.axis === 'x' ? .48 : .07;
          const alongZ = bridge.axis === 'z' ? .48 : .07;
          const first = sampleTraversalHeight(map,gx-(bridge.axis==='x'?.24:0),gz-(bridge.axis==='z'?.24:0));
          const last = sampleTraversalHeight(map,gx+(bridge.axis==='x'?.24:0),gz+(bridge.axis==='z'?.24:0));
          const slope = Math.atan2(last-first,.48*map.cellSize);
          const tilt = part => {
            if (bridge.axis === 'x') part.rotation.z = slope;
            else part.rotation.x = -slope;
          };
          const stringer = mesh('bridge-stringer',beam,wood,world(gx,gz,(first+last)/2-.04));
          stringer.scale.set(alongX,.075,alongZ);
          tilt(stringer);
          rails.push(stringer);

          const bed = sampleTerrainHeight(map,gx,gz);
          if (design === 'raised') {
            const post = mesh('bridge-post',beam,wood,world(gx,gz,y+.08));
            post.scale.set(.064,.29,.064);
            if (section % 3 === 0 && y - bed > .18) {
              const support = mesh('bridge-support',beam,wood,world(gx,gz,(y+bed)/2));
              support.scale.set(.075,y-bed+.04,.075);
            }
            const rail = mesh('bridge-rail',beam,wood,world(gx,gz,(first+last)/2+.19));
            rail.scale.set(alongX,.05,alongZ);
            tilt(rail);
            rails.push(rail);
          } else if (section % 2 === 0 && y - bed > .1) {
            const pier = mesh('bridge-low-pier',beam,wood,world(gx,gz,(y+bed)/2-.035));
            pier.scale.set(.092,y-bed+.05,.092);
          }
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
        geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
        geometry.computeVertexNormals();
        resources.push(geometry);
        const deck = mesh('bridge-deck',geometry,plank);
        deck.userData = { bridgeCell:index, design };
        picking.push(deck);
        sections.set(index, { deck, rails, plank, scorched });
      }
    }
  }
  return {
    group, picking,
    animate(seconds,reducedMotion) {
      animateDrop?.(seconds,reducedMotion || Boolean(map.rendering?.waterMotionDisabled));
      animateCurrent?.(seconds,reducedMotion);
    },
    sync(index, cell) {
      const section = sections.get(index);
      if (!section) return;
      section.deck.visible = !cell.collapsed;
      section.deck.material = cell.state === 'burning' ? section.scorched : section.plank;
      for (const rail of section.rails) rail.visible = !cell.collapsed;
    },
    dispose() { for (const resource of resources) resource.dispose(); },
  };
}
