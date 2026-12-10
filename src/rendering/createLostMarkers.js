import * as THREE from 'three';
import { sampleTerrainHeight, sampleTraversalHeight } from '../world/terrain.js';

export function createLostMarkers(map, simulation, openWater = []) {
  const group = new THREE.Group();
  group.name = 'loss-markers';
  const markers = new Map();
  const ivory = new THREE.MeshStandardMaterial({ color: 0xe4dcc2, roughness: 1 });
  const socket = new THREE.MeshStandardMaterial({ color: 0x453e34, roughness: 1 });
  const shaft = new THREE.CylinderGeometry(.011, .012, 1, 5);
  const joint = new THREE.IcosahedronGeometry(.016);
  const cranium = new THREE.IcosahedronGeometry(1, 1);
  const jaw = new THREE.BoxGeometry(.062, .031, .05);
  const ray = new THREE.Raycaster();
  const origin = new THREE.Vector3(), down = new THREE.Vector3(0, -1, 0);
  const up = new THREE.Vector3(0, 1, 0), normal = new THREE.Vector3();

  function pile(id) {
    const item = new THREE.Group();
    item.name = 'lost-agent-' + id;
    const add = (geometry, material, x, y, z) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      item.add(mesh);
      return mesh;
    };
    for (const [x, z, angle, length, y] of [
      [-.028, -.045, .26, .19, .018], [.015, .031, -.42, .18, .027],
      [-.020, .004, 1.12, .15, .038], [.033, -.018, -.75, .135, .046],
    ]) {
      const bone = add(shaft, ivory, x, y, z);
      bone.scale.y = length;
      bone.rotation.set(Math.PI / 2, angle, 0, 'YXZ');
      for (const side of [-1, 1]) add(joint, ivory, x + Math.sin(angle) * length * side / 2,
        y, z + Math.cos(angle) * length * side / 2);
    }
    add(cranium, ivory, .015, .091, .002).scale.set(.054, .049, .048);
    add(jaw, ivory, .015, .058, .032);
    for (const side of [-1, 1]) add(joint, socket, .015 + side * .021, .093, .042)
      .scale.set(.74, .82, .43);
    return item;
  }

  function settle(marker, collapsed) {
    const { x, z, item } = marker;
    const ground = collapsed ? sampleTerrainHeight : sampleTraversalHeight;
    let y = ground(map, x, z), onWater = false;
    if (collapsed && openWater.length) {
      // Once a deck disappears, use the actual rendered shoreline/water
      // mesh. A dry approach falls onto ground, a wet gap drops to water.
      origin.set(item.position.x, y + 20, item.position.z);
      ray.set(origin, down);
      const surface = ray.intersectObjects(openWater, false)[0];
      if (surface && surface.point.y >= y) { y = surface.point.y; onWater = true; }
    }
    normal.copy(up);
    if (!onWater) {
      const step = .04 / map.cellSize;
      normal.set(ground(map, x - step, z) - ground(map, x + step, z), .08,
        ground(map, x, z - step) - ground(map, x, z + step)).normalize();
    }
    item.quaternion.setFromUnitVectors(up, normal);
    item.rotateY(marker.id * 2.39996);
    item.position.y = y;
    marker.collapsed = collapsed;
  }

  function sync(fireCells) {
    for (const [agent, { item }] of markers) {
      if (simulation.agents[agent.id] === agent && agent.state === 'lost') continue;
      item.removeFromParent();
      markers.delete(agent);
    }
    for (const agent of simulation.agents) {
      if (agent.state !== 'lost') continue;
      let marker = markers.get(agent);
      const collapsed = Boolean(fireCells[agent.cell]?.collapsed);
      if (!marker) {
        const { x, z } = agent;
        const item = pile(agent.id);
        item.position.set((x - map.width / 2) * map.cellSize, 0, (z - map.height / 2) * map.cellSize);
        marker = { item, x, z, id: agent.id };
        markers.set(agent, marker);
        group.add(item);
      }
      if (marker.collapsed !== collapsed) settle(marker, collapsed);
    }
  }
  return { group, sync, dispose() {
    group.clear();
    markers.clear();
    for (const resource of [shaft, joint, cranium, jaw, ivory, socket]) resource.dispose();
  } };
}
