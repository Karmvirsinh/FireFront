import * as THREE from 'three';
import { seedStream } from '../world/generation/seed.js';
import { createEmberPatch, createEmberMaterial } from './emberArtwork.js';
import { addDesignedOriginRuin } from './designedOriginRuin.js';

export function createOriginDamageView(map, box, resources) {
  const records = new Map(), byCell = new Map();
  const heat = createEmberMaterial();
  const char = new THREE.MeshStandardMaterial({ color: 0x291e1b, roughness: 1 });
  const charLight = new THREE.MeshStandardMaterial({ color: 0x47332a, roughness: 1 });
  const flame = new THREE.ConeGeometry(1, 1, 5);
  const amber = new THREE.MeshBasicMaterial({ color: 0xff721c, toneMapped: false });
  const gold = new THREE.MeshBasicMaterial({ color: 0xffc15f, toneMapped: false });
  const broken = new THREE.Shape()
    .moveTo(-.5, -.5).lineTo(.37, -.48).lineTo(.50, -.20).lineTo(.35, -.05)
    .lineTo(.47, .28).lineTo(.26, .50).lineTo(-.43, .38).lineTo(-.5, -.5);
  const fallenRoof = new THREE.ExtrudeGeometry(broken, { depth: .042, bevelEnabled: false }).rotateX(-Math.PI / 2);
  resources.push(heat.material, char, charLight, flame, amber, gold, fallenRoof);
  function add(house, intact, building) {
    const info = building.modular;
    const w = info.width * map.cellSize, d = info.depth * map.cellSize;
    const height = info.floors === 2 ? 1.55 : .90;
    const random = seedStream(map.generation?.seed ?? 0, 'ruin-' + building.id);
    const ruin = new THREE.Group(), blaze = new THREE.Group(), tongues = [];
    ruin.name = 'origin-ruins'; blaze.name = 'origin-flames';
    ruin.visible = blaze.visible = false;
    house.add(ruin, blaze);
    function timber(x, y, z, sx, sy, sz, pitch, yaw) {
      const beam = new THREE.Mesh(box, random() < .65 ? char : charLight);
      beam.position.set(x, y, z);
      beam.scale.set(sx, sy, sz);
      beam.rotation.set(pitch, yaw, (random() - .5) * .23);
      beam.castShadow = beam.receiveShadow = true;
      ruin.add(beam);
    }
    if (building.fireTiming) {
      addDesignedOriginRuin({ ruin, intact, info, cellSize: map.cellSize, resources, heat, box,
        roof: fallenRoof, char, ash: charLight, random });
    } else {
      // Keep the base, frontage and wing outline visible below the broken roof.
      timber(0, -.022, d / 2, w, .055, d, 0, 0);
      for (const side of [-1, 1]) for (const z of [.15, d - .15]) {
        const h = .19 + random() * height * .35;
        timber(side * (w / 2 - .09), h / 2, z, .105, h, .105, (random() - .5) * .4, 0);
      }
      for (let i = 0; i < 7; i++) {
        const side = i % 2 ? -1 : 1, x = side * (.14 + random() * .12) * w;
        const z = .30 + (d - .42) * random();
        timber(x, .12 + random() * .13, z, .11, .10, Math.min(d, w) * (.32 + random() * .37),
          (random() - .5) * .35, (random() - .5) * 2.6);
      }
      // Two pieces of the fallen roof retain the building's transverse/long axis.
      for (const side of [-1, 1]) {
        const annex = info.design === 'ranger' && side === 1;
        const panel = new THREE.Mesh(fallenRoof, side === 1 ? char : charLight);
        panel.position.set(side * w * .25, annex ? .10 : .17, d * (annex ? .75 : .59));
        panel.scale.set(w * (annex ? .20 : .34), 1, d * (annex ? .40 : .62));
        panel.rotation.set(side * .23, info.design === 'bunkhouse' ? side * .29 : side * .12, side * .15);
        panel.castShadow = panel.receiveShadow = true;
        ruin.add(panel);
      }
      for (let n = 0; n < info.depth; n++) for (let k = 0; k < info.width; k++) {
        const patch = createEmberPatch(map.cellSize, 10 * n + k);
        resources.push(patch);
        const cinders = new THREE.Mesh(patch, heat.material);
        cinders.position.set((k - (info.width - 1) / 2) * map.cellSize, .028, (n + .5) * map.cellSize);
        ruin.add(cinders);
      }
    }
    const tongueCount = map.rendering?.fireAtmosphere ? 0 : 15;
    for (let n = 0; n < tongueCount; n++) {
      const roof = n >= 7;
      const x = (n % 2 ? -1 : 1) * w * (roof ? .06 + random() * .32 : .39 + random() * .10);
      const z = .16 + (d - .24) * random();
      const floor = roof ? height + .21 + random() * .22 : .12;
      const h = .45 + random() * .72;
      const outer = new THREE.Mesh(flame, amber), inner = new THREE.Mesh(flame, gold);
      outer.position.set(x, floor + h / 2, z); inner.position.set(x + .036, floor + h * .31, z + .072);
      outer.scale.set(.155 + random() * .10, h, .19);
      inner.scale.set(.12, h * .67, .13);
      outer.rotation.y = n * 1.17;
      outer.rotation.z = (random() - .5) * .30;
      inner.rotation.z = outer.rotation.z * -.64;
      blaze.add(outer, inner); tongues.push({ outer, inner, height: h, phase: n * 2.14 });
    }
    const record = { intact, ruin, blaze, tongues, state: 'unburned' };
    records.set(building.id, record);
    for (const index of building.cells) byCell.set(index, record);
  }
  function sync(index, cell) {
    const view = byCell.get(index);
    if (!view || view.state === cell.state) return;
    view.state = cell.state;
    view.ruin.visible = cell.persistentHeat;
    view.blaze.visible = cell.state === 'burning';
    view.intact.visible = !cell.persistentHeat;
  }
  function animate(seconds, reducedMotion) {
    heat.animate(seconds, reducedMotion);
    for (const view of records.values()) {
      if (!view.blaze.visible) continue;
      for (const { outer, inner, height, phase } of view.tongues) {
        const breath = reducedMotion ? 1 : 1 + .13 * Math.sin(seconds * 5.5 + phase);
        outer.scale.y = height * breath;
        inner.scale.y = height * .67 * breath;
      }
    }
  }
  return { add, sync, animate };
}
