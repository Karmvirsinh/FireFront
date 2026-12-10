import * as THREE from 'three';
import { createEmberPatch } from './emberArtwork.js';

export function addDesignedOriginRuin({ ruin, intact, info, cellSize, resources, heat, box, roof, char, ash, random }) {
  const width = info.width * cellSize, depth = info.depth * cellSize;
  const tall = info.floors === 2;
  const source = role => intact.children.filter(mesh => mesh.userData.ruinSource === role);
  const piles = [];
  function part(name, geometry, material, x, y, z, sx, sy, sz, yaw = 0, pitch = 0, roll = 0) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    mesh.rotation.set(pitch, yaw, roll);
    mesh.castShadow = mesh.receiveShadow = true;
    ruin.add(mesh);
    return mesh;
  }
  function cinders(x, z, size, intensity) {
    if (Math.abs(x) + size * .5 > width / 2 || z < size * .5 || z + size * .5 > depth) return;
    const patch = createEmberPatch(size, Math.floor(random() * 0x100000000));
    const colors = patch.getAttribute('color');
    for (let i = 0; i < colors.count; i++) {
      colors.setXYZ(i, colors.getX(i) * intensity, colors.getY(i) * intensity, colors.getZ(i) * intensity);
    }
    resources.push(patch);
    const mesh = new THREE.Mesh(patch, heat.material);
    mesh.name = 'origin-ember-pocket';
    mesh.position.set(x, .015, z);
    mesh.rotation.y = random() * Math.PI * 2;
    ruin.add(mesh);
  }
  for (const slab of source('floor'))
    part('charred-floor', box, ash, slab.position.x, slab.position.y, slab.position.z, ...slab.scale);

  source('rear').forEach((wall, index) => {
    // Retain one recognizable upper section on a two-storey body. The
    // ranger annex keeps its own lower wing and the bunkhouse stays low.
    const high = tall && index === 0;
    const h = high ? .97 + random() * .30 : .18 + random() * .17;
    const span = wall.scale.x * (high ? .52 + random() * .13 : .62 + random() * .28);
    const side = random() < .5 ? -1 : 1;
    const x = wall.position.x + side * (wall.scale.x - span) * .44;
    const z = wall.position.z;
    part(high ? 'broken-upper-wall' : 'low-wall-section', box, char, x, h / 2, z, span, h, wall.scale.z);
    if (high) {
      part('broken-upper-beam', box, ash, x, h * .82, z - .035, span * 1.08, .095, .12, 0, 0, side * .16);
      part('split-upper-post', box, ash, x + side * span * .36, h / 2, z - .035, .11, h * 1.13, .12, 0, 0, -.1);
    }
  });
  source('side').forEach((wall, index) => {
    if (random() < .26 && index % 2) return;
    const h = .12 + random() * (info.design === 'cabin' ? .19 : .31);
    const span = wall.scale.z * (.23 + random() * .28);
    const z = wall.position.z + (random() - .5) * (wall.scale.z - span) * .8;
    part('charred-side-wall', box, char, wall.position.x, h / 2, z, .09, h, span);
  });
  source('post').forEach((post, index) => {
    const h = index === 0 ? .49 + random() * .19 : .16 + random() * .28;
    part('surviving-porch-post', box, ash, post.position.x, h / 2, post.position.z, .085, h, .075, 0, .10, -.13);
    piles.push([post.position.x, post.position.z + .24]);
  });

  // Panel center and extent come from the roof sections that were actually
  // present. A long span breaks into two smaller sections along its ridge.
  source('roof').forEach(template => {
    const transverse = template.rotation.y !== 0;
    const span = transverse ? template.scale.z : template.scale.x;
    const run = transverse ? template.scale.x : template.scale.z;
    const direction = random() < .5 ? -1 : 1;
    const count = info.design === 'bunkhouse' ? 2 : 1;
    for (let n = 0; n < count; n++) {
      const x = template.position.x + (count === 2 ? n - .5 : direction * .16) * span * .72;
      const z = template.position.z + (random() - .5) * run * .31;
      part('fallen-roof-span', roof, n % 2 ? ash : char, x, .10 + random() * .12, z,
        span * (count === 2 ? .36 : .56), 1, run * .61, direction * (.11 + n * .17), .16, -.12 * direction);
      part('fallen-roof-timber', box, ash, x, .075, z, span * (count === 2 ? .40 : .57), .083, .10,
        direction * .25, 0, .10);
      piles.push([x, z], [x + span * .18, z - run * .20]);
    }
  });
  for (const [x, z] of piles) {
    cinders(x, z, .39 + random() * .23, .63 + random() * .95);
    cinders(x + (random() - .5) * .29, z + (random() - .5) * .30, .30 + random() * .17, .45 + random() * 1.25);
  }
  for (let i = 0; i < info.width * 2; i++)
    cinders((random() - .5) * width * .83, depth * (.12 + random() * .76),
      .21 + random() * .28, .42 + random() * .68);
}
