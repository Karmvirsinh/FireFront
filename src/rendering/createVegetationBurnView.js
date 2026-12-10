import * as THREE from 'three';
import { createVegetationBurnLayout, leavesBurnRemains } from './vegetationBurnLayout.js';

function pool(name, geometry, material, capacity, withExpiry = false) {
  const mesh = new THREE.InstancedMesh(geometry, material, capacity);
  mesh.name = name;
  mesh.frustumCulled = false;
  mesh.count = 0;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const expiry = withExpiry ? new THREE.InstancedBufferAttribute(new Float32Array(capacity), 1) : null;
  if (expiry) geometry.setAttribute('emberExpiry', expiry.setUsage(THREE.DynamicDrawUsage));
  const matrix = new THREE.Matrix4(), color = new THREE.Color(), entries = [];
  function mark(attribute, offset, length) {
    attribute.addUpdateRange(offset, length);
    attribute.needsUpdate = true;
  }
  function tint(entry, color) {
    mesh.setColorAt(entry.slot, color);
    mark(mesh.instanceColor, entry.slot * 3, 3);
  }
  return {
    mesh, tint,
    add(transform, shade, time) {
      const entry = { slot: entries.length };
      entries.push(entry);
      mesh.count = entries.length;
      mesh.setMatrixAt(entry.slot, transform);
      mark(mesh.instanceMatrix, entry.slot * 16, 16);
      tint(entry, shade);
      if (expiry) { expiry.setX(entry.slot, time); mark(expiry, entry.slot, 1); }
      return entry;
    },
    remove(entry) {
      const last = entries.pop(), original = last.slot;
      mesh.count = entries.length;
      if (last === entry) return;
      last.slot = entry.slot;
      entries[last.slot] = last;
      mesh.getMatrixAt(original, matrix);
      mesh.getColorAt(original, color);
      mesh.setMatrixAt(last.slot, matrix);
      mark(mesh.instanceMatrix, last.slot * 16, 16);
      tint(last, color);
      if (expiry) { expiry.setX(last.slot, expiry.getX(original)); mark(expiry, last.slot, 1); }
    },
    dispose() { mesh.dispose(); geometry.dispose(); material.dispose(); },
  };
}

export function createVegetationBurnView(map, plants, tread) {
  const group = new THREE.Group(), burned = new Map();
  group.name = 'vegetation-burn-remains';
  const supplies = map.cells.filter(leavesBurnRemains).length;
  const wood = pool('burned-wood', new THREE.CylinderGeometry(.59, 1, 1, 5),
    new THREE.MeshStandardMaterial({ roughness: .98 }), plants.size * 7);
  const chip = new THREE.CircleGeometry(1, 5).rotateX(-Math.PI / 2);
  const ash = pool('burned-litter', chip, new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide }),
    supplies * 8);
  const time = { value: 0 };
  const glowMaterial = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false });
  glowMaterial.onBeforeCompile = shader => {
    shader.uniforms.emberClock = time;
    shader.vertexShader = 'attribute float emberExpiry; varying float vEmberExpiry;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvEmberExpiry = emberExpiry;');
    shader.fragmentShader = 'uniform float emberClock; varying float vEmberExpiry;\n' + shader.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        float heat = smoothstep(0.0, 7.8, vEmberExpiry - emberClock);
        diffuseColor.rgb *= .21 + .79 * heat;`);
  };
  const glow = pool('vegetation-ember-pockets', chip.clone(), glowMaterial, supplies * 5, true);
  group.add(wood.mesh, ash.mesh, glow.mesh);
  wood.mesh.castShadow = true;
  wood.mesh.receiveShadow = ash.mesh.receiveShadow = true;
  const transform = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0), direction = new THREE.Vector3();
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  const color = new THREE.Color(), other = new THREE.Color();
  function shade(dark, light, tone) { return color.setHex(dark).lerp(other.setHex(light), tone); }
  function timberColor(cool, tone) {
    return cool ? shade(0x332b25, 0x645649, tone) : shade(0x201310, 0x443027, tone);
  }
  function ashColor(cool, tone) {
    return cool ? shade(0x3f352d, 0x857a6d, tone) : shade(0x321f17, 0x60534a, tone);
  }
  function flat(part, family) {
    transform.position.fromArray(part.position);
    transform.rotation.set(0, part.yaw, 0);
    transform.scale.set(part.radius, 1, part.radius * (family === 'conifer' ? .40 : .69));
    transform.updateMatrix();
    return transform.matrix;
  }
  function sync(index, cell) {
    const remains = burned.get(index);
    const hot = cell.state === 'burned-hot', cool = cell.state === 'burned-cool';
    if (!hot && !cool) {
      if (!remains) return;
      for (const [batch, entries] of [[wood, remains.wood], [ash, remains.ash], [glow, remains.glow]])
        for (const entry of entries) batch.remove(entry);
      burned.delete(index);
      return;
    }
    if (remains) {
      if (cool && remains.hot) {
        remains.hot = false;
        for (const entry of remains.glow.splice(0)) glow.remove(entry);
        for (const entry of remains.wood) wood.tint(entry, timberColor(true, entry.tone));
        for (const entry of remains.ash) ash.tint(entry, ashColor(true, entry.tone));
      }
      return;
    }
    const layout = createVegetationBurnLayout(map, index, plants.get(index), tread);
    if (!layout) return;
    const record = { hot, wood: [], ash: [], glow: [] };
    for (const part of layout.wood) {
      a.fromArray(part.a); b.fromArray(part.b);
      transform.position.copy(a).lerp(b, .5);
      direction.subVectors(b, a);
      transform.scale.set(part.radius, direction.length(), part.radius);
      transform.quaternion.setFromUnitVectors(up, direction.normalize());
      transform.updateMatrix();
      record.wood.push(Object.assign(wood.add(transform.matrix, timberColor(cool, part.tone)), { tone: part.tone }));
    }
    for (const part of layout.ash) record.ash.push(Object.assign(
      ash.add(flat(part, layout.family), ashColor(cool, part.tone)), { tone: part.tone }));
    if (hot) for (const part of layout.glow) record.glow.push(
      glow.add(flat(part, layout.family), shade(0xaf3015, 0xff9c51, part.tone), time.value + cell.hotRemaining));
    burned.set(index, record);
  }
  return {
    group, sync, setTime(seconds) { time.value = seconds; },
    dispose() { wood.dispose(); ash.dispose(); glow.dispose(); burned.clear(); },
  };
}
