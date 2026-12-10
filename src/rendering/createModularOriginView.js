import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const PALETTES = [
  [0x986947, 0x624431, 0x4e504a],
  [0x777c63, 0x543e30, 0x504439],
  [0xb29872, 0x674e36, 0x555e50],
  [0x8a695e, 0x4f3a30, 0x484f50],
  [0x857458, 0x503f33, 0x735442],
];

export function createModularOriginView({ box, roof, material, resources }) {
  const materialSets = PALETTES.map(colors => colors.map(material));
  const stone = material(0x69665a), woodFloor = material(0x795b40);
  const fallbackGlass = material(0x718383);
  const cutStone = material(0x807568), darkTimber = material(0x58422f);
  const slots = { post: [], shutters: [], townRoof: [], forestRoof: [], forestBase: [] };
  let disposed = false;

  function decorate(house, building, cellSize) {
    const { modular: info } = building;
    const width = info.width * cellSize, depth = info.depth * cellSize;
    const [siding, trim, cover] = info.finish ? info.finish.map(material) : materialSets[info.palette];
    const forest = info.kit === 'mini-forest';
    function piece(geometry, finish, x, y, z, sx, sy, sz, angle = 0) {
      const mesh = new THREE.Mesh(geometry, finish);
      mesh.position.set(x, y, z);
      mesh.scale.set(sx, sy, sz);
      mesh.rotation.y = angle;
      mesh.castShadow = mesh.receiveShadow = true;
      house.add(mesh);
      return mesh;
    }
    const block = (finish, ...args) => piece(box, finish, ...args);
    function structure(role, mesh) {
      if (building.fireTiming) mesh.userData.ruinSource = role;
      return mesh;
    }
    const facade = info.design === 'ranger' ? .31 : info.design === 'lodge' ? .27 : .08;
    const upper = info.floors === 2;
    const eaves = upper ? 1.56 : info.design === 'bunkhouse' ? .88 : .94;
    const opening = .45, doorHeight = .72, wallThickness = .08;
    const footing = block(stone, 0, -info.foundation / 2 - .025, depth / 2, width, info.foundation, depth);
    structure('floor', block(woodFloor, 0, -.024, depth / 2, width, .048, depth));
    if (forest) {
      block(stone, 0, -info.foundation / 2 - .025, depth / 2, width - .22, info.foundation, depth - .22);
      slots.forestBase.push({ house, fallback: footing, x: 0, y: -info.foundation, z: depth / 2,
        size: [width - .025, info.foundation - .015, depth - .025], angle: 0 });
    }

    function shell(center, span, front, back, height, hasDoor) {
      const left = center - span / 2, right = center + span / 2;
      structure('rear', block(siding, center, height / 2, back - wallThickness / 2, span, height, wallThickness));
      for (const x of [left + wallThickness / 2, right - wallThickness / 2])
        structure('side', block(siding, x, height / 2, (front + back) / 2, wallThickness, height, back - front));
      for (const [a, b] of hasDoor ? [[left, -opening / 2], [opening / 2, right]] : [[left, right]])
        block(siding, (a + b) / 2, height / 2, front, b - a, height, wallThickness);
      if (hasDoor) {
        block(siding, 0, (height + doorHeight) / 2, front, opening, height - doorHeight, wallThickness);
        block(trim, 0, doorHeight + .026, front - .02, opening + .095, .052, .12);
        for (const x of [-opening / 2 - .019, opening / 2 + .019])
          block(trim, x, doorHeight / 2, front - .026, .038, doorHeight, .12);
      }
      for (const level of (hasDoor && upper ? [.82, height - .078] : [height - .078])) {
        block(trim, center, level, front - .047, span, .048, .025);
        for (const x of [left, right]) block(trim, x, level, (front + back) / 2, .025, .048, back - front);
      }
      for (const x of [left + .06, right - .06])
        block(trim, x, height / 2, front - .048, .058, height, .033);
      if (forest) {
        for (const x of [left + .17, (left - opening / 2) / 2, (right + opening / 2) / 2, right - .17])
          if (!hasDoor || Math.abs(x) > .29) block(darkTimber, x, .40, front - .043, .038, .76, .02);
      } else if (info.kit) {
        for (const [a, b] of hasDoor ? [[left, -opening / 2 - .033], [opening / 2 + .033, right]] : [[left, right]])
          block(cutStone, (a + b) / 2, .105, front - .045, b - a, .21, .045);
        for (const x of [left, right]) block(cutStone, x, .105, (front + back) / 2, .05, .21, back - front);
      }
    }
    function gable(center, span, front, back, height, rise, across = false) {
      const run = back - front;
      const fallback = structure('roof', piece(roof, cover, center, height, (front + back) / 2,
        across ? run : span, rise / .36, across ? span : run, across ? Math.PI / 2 : 0));
      if (info.kit) {
        const size = forest ? [across ? run : span, rise * 1.4, across ? span : run]
          : [across ? span : run, rise * 1.08, across ? run : span];
        const angle = (across === forest) ? Math.PI / 2 : 0;
        slots[forest ? 'forestRoof' : 'townRoof'].push({ house, x: center, y: height,
          z: (front + back) / 2, size, angle, roofTint: cover.color });
        // The original gable remains under the authored roof as its end wall.
        fallback.scale.y *= forest ? .63 : .74;
        fallback.scale.x *= .94;
        fallback.scale.z *= .94;
      }
    }
    function window(x, y, front) {
      const fallback = block(fallbackGlass, x, y + .115, front - .049, .25, .22, .025);
      if (!forest) slots.shutters.push({ house, fallback, x, y, z: front - .043 });
      else {
        block(trim, x, y + .013, front - .058, .31, .04, .053);
        block(trim, x, y + .23, front - .061, .31, .052, .053);
        for (const side of [-1, 1]) block(trim, x + side * .136, y + .12, front - .055, .043, .23, .051);
      }
    }
    function porchPost(x, front, height) {
      const fallback = structure('post', block(trim, x, height / 2, front, .07, height, .07));
      if (!forest) slots.post.push({ house, fallback, finish: trim, x, y: 0, z: front, height });
    }

    if (info.design === 'ranger') {
      const main = width * .70, center = -(width - main) / 2, wing = width - main;
      const annexX = width / 2 - wing / 2, annexFront = .59;
      shell(center, main, facade, depth - .055, eaves, true);
      gable(center, main + .05, .06, depth, eaves, .42);
      shell(annexX, wing, annexFront, depth - .055, .82, false);
      gable(annexX, wing, annexFront - .10, depth, .82, .25, true);
      window(annexX, .33, annexFront);
      window(center, 1.09, facade);
      block(cover, 0, .76, .16, 1.20, .07, .32);
      for (const x of [-.54, .54]) porchPost(x, .105, .72);
    } else {
      shell(0, width - .08, facade, depth - .055, eaves, true);
      gable(0, width, .01, depth, eaves,
        info.design === 'bunkhouse' ? .28 : upper ? .48 : .37, info.design === 'bunkhouse');
      const windowX = width * .32;
      for (const x of [-windowX, windowX]) {
        window(x, .36, facade);
        if (upper) window(x, 1.09, facade);
      }
      if (info.design === 'lodge') {
        block(cover, 0, .77, .14, width - .15, .08, .28);
        for (const x of [-width / 2 + .19, width / 2 - .19]) porchPost(x, .09, .72);
      }
    }
  }

  function load() {
    if (!import.meta.env?.BASE_URL) return;
    const loader = new GLTFLoader(), root = import.meta.env.BASE_URL + 'origins/kenney/';
    for (const [kind, name] of [['post', 'pillar-wood'], ['shutters', 'wall-wood-window-shutters'],
      ['townRoof', 'roof-gable'], ['forestRoof', 'mini-forest/building-roof'], ['forestBase', 'mini-forest/building-platform']]) {
      if (!slots[kind].length) continue;
      loader.loadAsync(root + name + '.glb').then(({ scene }) => {
        const owned = new Set();
        let piece;
        scene.traverse(node => {
          if (!node.isMesh) return;
          piece = node;
          for (const asset of [node.geometry, node.material, node.material.map]) if (asset) owned.add(asset);
        });
        if (disposed || !piece) {
          owned.forEach(asset => asset.dispose());
          return;
        }
        const geometry = piece.geometry;
        geometry.computeBoundingBox();
        const bounds = geometry.boundingBox.getCenter(new THREE.Vector3());
        const native = geometry.boundingBox.getSize(new THREE.Vector3());
        geometry.translate(-bounds.x, -geometry.boundingBox.min.y, -bounds.z);
        resources.push(...owned);
        for (const { house, fallback, finish, x, y, z, height, size, angle, roofTint } of slots[kind]) {
          const roofFinish = roofTint ? piece.material.clone() : null;
          if (roofFinish) {
            roofFinish.onBeforeCompile = shader => {
              shader.uniforms.originRoofTint = { value: roofTint };
              shader.fragmentShader = 'uniform vec3 originRoofTint;\n' + shader.fragmentShader
                .replace('#include <map_fragment>', `#include <map_fragment>
                  vec3 src = diffuseColor.rgb;
                  float value = dot(src, vec3(.25,.55,.20));
                  float coloredRoof = smoothstep(.002,.065,max(src.g - src.r,src.b - src.r));
                  vec3 woodland = originRoofTint * (.70 + value * 2.05);
                  diffuseColor.rgb = mix(src * vec3(.75,.71,.64), woodland, coloredRoof);`);
            };
            resources.push(roofFinish);
          }
          const mesh = new THREE.Mesh(geometry, finish ?? roofFinish ?? piece.material);
          mesh.name = name;
          mesh.position.set(x, y, z);
          if (size) {
            mesh.scale.set(size[0] / native.x, size[1] / native.y, size[2] / native.z);
            mesh.rotation.y = angle;
          } else if (kind === 'post') mesh.scale.set(.52, height, .52);
          else {
            mesh.rotation.y = Math.PI / 2;
            mesh.scale.set(.26, .28, .35);
          }
          mesh.castShadow = mesh.receiveShadow = true;
          if (fallback) house.remove(fallback);
          house.add(mesh);
        }
      }).catch(error => { if (!disposed) console.error('Origin artwork unavailable', name, error); });
    }
  }
  return { decorate, load, dispose() { disposed = true; } };
}
