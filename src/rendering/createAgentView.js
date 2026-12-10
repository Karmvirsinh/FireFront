import { sampleAgentHeight } from '../agents/originEgress.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const COLORS = { waiting: 0xffffff, evacuating: 0x2962ff, trapped: 0xb25f00, evacuated: 0x00b8a9, lost: 0xd90040 };
const HIKING_JACKETS = [COLORS.evacuating, 0x3583b8, 0x7458c8];
const JACKET_ANCHOR = .21;

function coloredGeometry(parts) {
  const color = new THREE.Color();
  const pieces = parts.map(([geometry, hex]) => {
    color.setHex(hex);
    const colors = new Float32Array(geometry.getAttribute('position').count * 3);
    for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i);
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geometry;
  });
  const merged = mergeGeometries(pieces);
  for (const geometry of pieces) geometry.dispose();
  return merged;
}

function box(width, height, depth, centerY, centerZ = 0) {
  return new THREE.BoxGeometry(width, height, depth).translate(0, centerY, centerZ);
}

// Original stylized hikers. Body parts share geometry and instance buffers.
export function createAgentView(map, simulation, { hideLost = false } = {}) {
  const group = new THREE.Group();
  group.name = 'human-agents';
  const clothing = new THREE.MeshStandardMaterial({ roughness: .9, flatShading: true });
  const details = new THREE.MeshStandardMaterial({ roughness: .9, flatShading: true, vertexColors: true });
  const trousers = new THREE.MeshStandardMaterial({ color: 0x35485c, roughness: .95 });
  const skin = 0xeab991;
  const population = simulation.agents.length;
  function batch(name, geometry, material, perAgent = 1) {
    const mesh = new THREE.InstancedMesh(geometry, material, population * perAgent);
    mesh.name = name;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(mesh);
    return mesh;
  }
  const mesh = batch('agent-jackets',
    new THREE.CylinderGeometry(.104, .087, .158, 4).rotateY(Math.PI / 4)
      .scale(1, 1, .73).translate(0, .079, 0), clothing);
  const upper = batch('agent-heads-and-packs', coloredGeometry([
    [box(.043, .042, .043, .365), skin],
    [new THREE.SphereGeometry(1, 8, 5).scale(.052, .062, .050).translate(0, .422, 0), skin],
    [new THREE.SphereGeometry(1, 8, 3, 0, Math.PI * 2, 0, Math.PI / 2)
      .scale(.053, .046, .051).translate(0, .448, -.003), 0x413126],
    [box(.021, .025, .019, .413, .046), skin],
    [box(.094, .112, .045, .296, -.061), 0x363d44],
    [box(.073, .032, .012, .309, -.086), 0xae7951],
  ]), details);
  const arms = batch('agent-arms', coloredGeometry([
    [box(.043, .101, .043, -.046), 0x344964],
    [box(.034, .039, .035, -.110), skin],
  ]), details, 2);
  const legs = batch('agent-legs', box(.052, 1, .057, 0), trousers, 2);
  const boots = batch('agent-boots', coloredGeometry([
    [box(.058, .016, .086, .008, .008), 0x282527],
    [box(.052, .034, .076, .030, .008), 0x593e34],
  ]), details, 2);

  const poses = new Array(population);
  const matrix = new THREE.Matrix4(), point = new THREE.Vector3(), size = new THREE.Vector3();
  const hidden = new THREE.Matrix4().makeScale(0, 0, 0);
  const rotation = new THREE.Quaternion(), heading = new THREE.Quaternion(), tilt = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0), sideways = new THREE.Vector3(1, 0, 0);
  const color = new THREE.Color();
  function place(part, slot, x, y, z, pitch = 0, length = 1) {
    point.set(x, y, z);
    rotation.copy(heading).multiply(tilt.setFromAxisAngle(sideways, pitch));
    matrix.compose(point, rotation, size.set(1, length, 1));
    part.setMatrixAt(slot, matrix);
  }
  function sync(reducedMotion = false) {
    let updated = false;
    for (const agent of simulation.agents) {
      const { id, state, x, z, campHidden } = agent;
      const time = simulation.time;
      const prior = poses[id];
      const sameAgent = prior?.agent === agent; // Reset replaces the agent records.
      const dx = sameAgent ? x - prior.x : 0, dz = sameAgent ? z - prior.z : 0;
      const distance = Math.hypot(dx, dz) * map.cellSize;
      const moving = (state === 'evacuating' || agent.campWalking) && (distance > 1e-7
        || (sameAgent && time === prior.time && prior.moving));
      if (sameAgent && !distance && state === prior.state
        && campHidden === prior.campHidden && moving === prior.moving && reducedMotion === prior.reducedMotion) continue;
      const yaw = moving && distance > 1e-7 ? Math.atan2(dx, dz) : sameAgent ? prior.yaw : 0;
      const phase = moving ? ((sameAgent ? prior.phase : 0) + distance / .43 * Math.PI * 2) % (Math.PI * 2) : 0;
      poses[id] = { agent, x, z, state, time, yaw, phase, moving, reducedMotion, campHidden };
      if (campHidden || (hideLost && state === 'lost')) {
        mesh.setMatrixAt(id, hidden);
        upper.setMatrixAt(id, hidden);
        for (const part of [arms, legs, boots]) {
          part.setMatrixAt(id * 2, hidden);
          part.setMatrixAt(id * 2 + 1, hidden);
        }
        updated = true;
        continue;
      }
      heading.setFromAxisAngle(up, yaw);
      const frontX = Math.sin(yaw), frontZ = Math.cos(yaw);
      const centerX = (x - map.width / 2) * map.cellSize;
      const centerZ = (z - map.height / 2) * map.cellSize;
      const ground = sampleAgentHeight(map, agent, x, z);
      place(mesh, id, centerX, ground + JACKET_ANCHOR, centerZ);
      mesh.setColorAt(id, color.setHex(state === 'evacuating' ? HIKING_JACKETS[id % HIKING_JACKETS.length] : COLORS[state]));
      place(upper, id, centerX, ground, centerZ);
      for (let side = 0; side < 2; side++) {
        const sign = side === 0 ? -1 : 1;
        const slot = id * 2 + side;
        const swing = moving && !reducedMotion ? sign * Math.sin(phase) : 0;
        const stride = swing * .052;
        const lift = moving && !reducedMotion ? Math.max(0, sign * Math.cos(phase)) * .020 : 0;
        const hipX = centerX + sign * .036 * frontZ;
        const hipZ = centerZ - sign * .036 * frontX;
        const footX = hipX + stride * frontX, footZ = hipZ + stride * frontZ;
        const gx = x + (footX - centerX) / map.cellSize;
        const gz = z + (footZ - centerZ) / map.cellSize;
        const sole = sampleAgentHeight(map, agent, gx, gz);
        const probe = .03 / map.cellSize;
        const slope = sampleAgentHeight(map, agent, gx + probe * frontX, gz + probe * frontZ)
          - sampleAgentHeight(map, agent, gx - probe * frontX, gz - probe * frontZ);
        place(boots, slot, footX, sole + lift, footZ, -Math.atan2(slope, .06));
        const ankle = sole + lift + .034;
        const hip = ground + .218;
        place(legs, slot, (hipX + footX) / 2, (ankle + hip) / 2, (hipZ + footZ) / 2,
          Math.atan2(-stride, hip - ankle), Math.hypot(stride, hip - ankle));
        place(arms, slot, centerX + sign * .087 * frontZ, ground + .349,
          centerZ - sign * .087 * frontX, swing * .31);
      }
      updated = true;
    }
    if (updated) {
      for (const part of group.children) part.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
    }
  }
  sync();
  return {
    group, mesh, sync,
    dispose() {
      for (const part of group.children) { part.dispose(); part.geometry.dispose(); }
      for (const material of [clothing, details, trousers]) material.dispose();
    },
  };
}
