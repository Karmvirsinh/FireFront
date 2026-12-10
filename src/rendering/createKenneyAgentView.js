import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { getOrigins } from '../world/mapContract.js';
import { sampleAgentHeight } from '../agents/originEgress.js';

export const CIVILIANS = ['a', 'b', 'c', 'e', 'f', 'p'];
const MODEL_SCALE = .494 / 2.7;
const CYCLE_DISTANCE = .42;
const TINTS = { waiting: 0xffffff, evacuating: 0xffffff, trapped: 0xffb06a, evacuated: 0xc4fff3, lost: 0xff425d };

export function assignCivilians(map) {
  const appearances = new Map();
  getOrigins(map).forEach((origin, index) => {
    const start = ((map.generation?.seed ?? 0) + index * 3) % CIVILIANS.length;
    (origin.spawnCells ?? []).forEach((cell, order) => appearances.set(cell, CIVILIANS[(start + order) % CIVILIANS.length]));
  });
  return appearances;
}

function releaseSource(scene) {
  const resources = new Set();
  scene.traverse(node => {
    if (node.isMesh) [node.geometry, node.material, node.material.map].filter(Boolean)
      .forEach(resource => resources.add(resource));
  });
  for (const resource of resources) resource.dispose();
}

// Keep the authentic leg and body tracks. Slightly emphasize the source arm
// swing so it reads against the torso at smaller gameplay zoom.
function readableWalk(clip, idle) {
  const walk = clip.clone();
  const rotation = new THREE.Quaternion(), rest = new THREE.Quaternion(), key = new THREE.Quaternion();
  for (const track of walk.tracks) {
    if (!/^arm-(left|right)\.quaternion$/.test(track.name)) continue;
    const stand = idle.tracks.find(trackAtRest => trackAtRest.name === track.name);
    if (stand) rest.fromArray(stand.values);
    else rest.identity();
    for (let i = 0; i < track.values.length; i += 4) {
      key.fromArray(track.values, i);
      rotation.copy(rest).slerp(key, 1.18).toArray(track.values, i);
    }
  }
  return walk;
}

// The Kenney models have rigid articulated parts. Each appearance has a
// shared pose sampler and six instanced meshes. Pose history belongs to each agent.
export function createCivilianBatch(map, { scene, animations }, agentIds, { hideLost = false } = {}) {
  const idle = animations.find(clip => clip.name === 'static');
  const originalWalk = animations.find(clip => clip.name === 'walk');
  const nodes = [];
  scene.traverse(node => { if (node.isMesh) nodes.push(node); });
  const boots = nodes.filter(node => node.name.startsWith('leg-')).map(node => {
    const vertices = node.geometry.attributes.position, points = [];
    for (let i = 0; i < vertices.count; i++) {
      if (vertices.getY(i) < -.95) points.push(new THREE.Vector3().fromBufferAttribute(vertices, i));
    }
    return { node, points };
  });
  if (!idle || !originalWalk || boots.length !== 2 || boots.some(boot => !boot.points.length)) {
    throw new Error('Kenney character is missing its walk or boot rig');
  }

  const group = new THREE.Group();
  const torso = nodes.find(node => node.name === 'torso');
  const material = new THREE.MeshStandardMaterial({ map: nodes[0].material.map, roughness: 1, flatShading: true });
  const batches = nodes.map(node => {
    const mesh = new THREE.InstancedMesh(node.geometry, material, agentIds.length);
    mesh.name = 'agent-' + node.name;
    mesh.userData.agentIds = agentIds;
    mesh.frustumCulled = false;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(mesh);
    return { node, mesh, upperBody: node === torso || node.parent === torso };
  });
  const mixer = new THREE.AnimationMixer(scene);
  const walk = readableWalk(originalWalk, idle);
  const standing = mixer.clipAction(idle).play();
  const walking = mixer.clipAction(walk).play();
  standing.paused = walking.paused = true;
  const history = [], temp = new THREE.Vector3(), color = new THREE.Color();
  const matrix = new THREE.Matrix4(), hidden = new THREE.Matrix4().makeScale(0, 0, 0);
  const displacement = new THREE.Matrix4(), duck = new THREE.Matrix4();
  const lean = new THREE.Matrix4(), inversePivot = new THREE.Matrix4();
  const raisedArm = new THREE.Matrix4();

  function sync(agents, time, reducedMotion) {
    let changed = false;
    for (let slot = 0; slot < agentIds.length; slot++) {
      const agent = agents[agentIds[slot]];
      const { id, state, x, z, campHidden, campDucking = 0 } = agent;
      const encounter = agent.fireResponse?.encounter;
      const remaining = (encounter?.until ?? 0) - time;
      const startle = remaining > 1e-9 && (state === 'evacuating' || state === 'trapped')
        ? reducedMotion ? 1 : Math.min(1, (1 - remaining + .04) * 10, remaining * 5) : 0;
      const expression = agent.reaction;
      const age = time - (expression?.time ?? -Infinity);
      const armPose = age < 2 && !campDucking ? (expression.event === 'witnessed' ? .55
        : expression.event === 'safe' ? .25 : expression.event === 'cooling' ? .19 : 0) : 0;
      const reaction = Math.max(startle,armPose);
      const previous = history[slot];
      const same = previous?.agent === agent;
      const dx = same ? x - previous.x : 0, dz = same ? z - previous.z : 0;
      const distance = Math.hypot(dx, dz) * map.cellSize;
      const moving = Boolean((state === 'evacuating' || agent.campWalking) && (distance > 1e-7
        || (same && previous.time === time && previous.moving)));
      const yaw = distance > 1e-7 ? Math.atan2(dx, dz) : same ? previous.yaw : 0;
      if (same && !distance && previous.state === state && previous.moving === moving
        && previous.campHidden === campHidden && previous.campDucking === campDucking
        && previous.reducedMotion === reducedMotion && previous.reaction === reaction) continue;
      const phase = ((same ? previous.phase : id * .381966) + distance / CYCLE_DISTANCE) % 1;
      history[slot] = { agent, x, z, state, moving, yaw, phase, time, campHidden, campDucking, reducedMotion, reaction };

      // Reduced motion softens the stride and vertical bob while preserving
      // the locomotion cue. Yielding agents still use the full standing pose.
      const walkWeight = moving ? (reducedMotion ? .65 : 1) : 0;
      walking.setEffectiveWeight(walkWeight);
      standing.setEffectiveWeight(1 - walkWeight);
      walking.time = phase * walk.duration;
      mixer.update(0);
      const height = sampleAgentHeight(map, agent, x, z);
      scene.position.set((x - map.width / 2) * map.cellSize, height, (z - map.height / 2) * map.cellSize);
      scene.scale.setScalar(MODEL_SCALE);
      scene.rotation.set(0, yaw, 0);
      scene.updateMatrixWorld(true);
      let correction = -Infinity;
      for (const { node, points } of boots) for (const vertex of points) {
        temp.copy(vertex).applyMatrix4(node.matrixWorld);
        const gridX = temp.x / map.cellSize + map.width / 2;
        const gridZ = temp.z / map.cellSize + map.height / 2;
        correction = Math.max(correction, sampleAgentHeight(map, agent, gridX, gridZ) - temp.y);
      }
      displacement.makeTranslation(0, correction, 0);
      if (campDucking) {
        lean.makeRotationX(campDucking * .92);
        inversePivot.copy(torso.matrixWorld).invert();
        duck.multiplyMatrices(torso.matrixWorld, lean).multiply(inversePivot);
      }
      for (const { node, mesh, upperBody } of batches) {
        matrix.copy(node.matrixWorld);
        if (reaction && node.name === 'arm-left') {
          // The raised arm is a pose layered over the distance-driven walk.
          // The body and grounded feet retain their ordinary movement.
          matrix.multiply(raisedArm.makeRotationX(-2 * reaction));
        }
        if (campDucking && upperBody) matrix.premultiply(duck);
        mesh.setMatrixAt(slot, campHidden || (hideLost && state === 'lost') ? hidden : matrix.premultiply(displacement));
        mesh.setColorAt(slot, color.setHex(TINTS[state]));
      }
      changed = true;
    }
    if (changed) for (const { mesh } of batches) {
      mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    }
  }
  return { group, sync, dispose() {
    mixer.stopAllAction();
    for (const { mesh } of batches) mesh.dispose();
    material.dispose();
    releaseSource(scene);
  } };
}

export function createKenneyAgentView(map, simulation, fallback, directory, options) {
  const group = new THREE.Group();
  group.name = 'human-agents';
  fallback.group.name = 'human-agent-loading-poses';
  group.add(fallback.group);
  const appearances = assignCivilians(map);
  const loader = new GLTFLoader();
  const batches = [];
  let closed = false, replaced = false;
  const ready = Promise.allSettled(CIVILIANS.map(async variant => {
    const ids = simulation.agents.filter(agent => (appearances.get(agent.spawnCell ?? agent.cell) ?? CIVILIANS[agent.id % CIVILIANS.length]) === variant)
      .map(agent => agent.id);
    if (!ids.length) return;
    const model = await loader.loadAsync(directory + 'character-' + variant + '.glb');
    if (closed) { releaseSource(model.scene); return; }
    try { batches.push(createCivilianBatch(map, model, ids, options)); }
    catch (error) { releaseSource(model.scene); throw error; }
  })).then(results => {
    if (closed) return;
    const failure = results.find(result => result.status === 'rejected');
    if (failure) {
      for (const batch of batches.splice(0)) batch.dispose();
      throw failure.reason;
    }
    for (const batch of batches) {
      batch.sync(simulation.agents, simulation.time, false);
      group.add(batch.group);
    }
    fallback.group.removeFromParent();
    fallback.dispose();
    replaced = true;
  }).catch(error => {
    if (!closed) console.error('Could not load Kenney characters', error);
  });
  return { group, ready,
    sync(reducedMotion) {
      if (replaced) for (const batch of batches) batch.sync(simulation.agents, simulation.time, reducedMotion);
      else fallback.sync(reducedMotion);
    },
    dispose() {
      if (closed) return;
      closed = true;
      if (!replaced) fallback.dispose();
      for (const batch of batches) batch.dispose();
    },
  };
}
