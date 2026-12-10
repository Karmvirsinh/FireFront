import { campGrid, campLocal, campRadius } from '../world/generation/campLayout.js';
import { neighbors } from './findPath.js';
import { BODY_RADIUS } from './bodyTraffic.js';

const SPACING = .25;
const DIRECTIONS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function campSpace(map, camp, bunker) {
  const toGrid = point => {
    const p = campGrid(map, camp, point.x, point.z);
    return { x: p.x + .5, z: p.z + .5 };
  };
  const toLocal = point => campLocal(map, camp, point.x - .5, point.z - .5);
  const solids = camp.structures.filter(piece => bunker ? piece.kind === 'tent' && piece.x < 0 : piece.kind !== 'shelter');
  const safeGround = point => Math.hypot(point.x, point.z) + BODY_RADIUS
    <= campRadius(camp, Math.atan2(point.z, point.x));
  function open(point) {
    return safeGround(point) && solids.every(piece => {
      let x = point.x - piece.x, z = point.z - piece.z;
      if (piece.kind === 'fence') {
        const s = Math.sin(piece.angle), c = Math.cos(piece.angle);
        [x, z] = [x * c - z * s, x * s + z * c];
      }
      const dx = Math.max(0, Math.abs(x) - piece.width / 2);
      const dz = Math.max(0, Math.abs(z) - piece.depth / 2);
      return Math.hypot(dx, dz) >= BODY_RADIUS;
    });
  }
  const nodes = new Map();
  const key = (x, z) => x + ',' + z;
  const reach = Math.ceil(camp.radius / SPACING);
  for (let z = -reach; z <= reach; z++) for (let x = -reach; x <= reach; x++) {
    const point = { x: x * SPACING, z: z * SPACING };
    if (open(point)) nodes.set(key(x, z), { ...point, xIndex: x, zIndex: z });
  }
  const table = bunker ? [] : [[-.54, 1.42], [.54, 1.42], [-.51, 1.67], [.51, 1.67]]
    .map(([x, z]) => ({ x, z, kind: 'table' })).filter(open);
  const tents = solids.filter(piece => piece.kind === 'tent').map(piece => {
    if (bunker && map.rendering?.closedBackBunker) {
      // The front faces camp center. Only this final, single-file segment
      // enters the reserved footprint. The rear remains a solid boundary.
      return {x:piece.x+.76,z:piece.z,kind:'tent',
        doorway:{x:piece.x+.55,z:piece.z},inside:{x:piece.x-.13,z:piece.z}};
    }
    const side = Math.sign(piece.x);
    // The stock A-frame has a center seam. Follow the open side of the
    // original -Z doorway, accounting for the opposite tent rotations.
    const z = piece.z - side * .092;
    return { x: piece.x - side * .76, z: piece.z, kind: 'tent',
      doorway: { x: piece.x - side * .58, z },
      inside: { x: piece.x - side * .04, z } };
  }).filter(open);
  const overflow = [...nodes.values()].filter(p =>
    p.z > -.9 && (Math.abs(p.x) >= 1 || p.z > .3) && tents.every(t => distance(p, t) > .45)
    && table.every(t => distance(p, t) > 2 * BODY_RADIUS))
    .sort((a, b) => distance(b, { x: 0, z: -1.5 }) - distance(a, { x: 0, z: -1.5 }))
    .map(p => ({ ...p, kind: 'overflow' }));

  function route(from, goal, occupants, clearOfArrival) {
    const clear = (a, b) => {
      const length = distance(a, b);
      const steps = Math.ceil(length / .06);
      for (let i = 1; i <= steps; i++) {
        const point = { x: a.x + (b.x - a.x) * i / steps, z: a.z + (b.z - a.z) * i / steps };
        if (!open(point) || clearOfArrival && !clearOfArrival(point) || occupants.some(body => distance(point, body) < 2 * BODY_RADIUS - 1e-7)) return false;
      }
      return true;
    };
    if (distance(from, goal) < .4 && clear(from, goal)) return [goal];
    const queue = [...nodes.values()].filter(p => distance(from, p) < .38 && clear(from, p));
    const previous = new Map(queue.map(p => [p, null]));
    for (let i = 0; i < queue.length; i++) {
      const node = queue[i];
      if (distance(node, goal) < .38 && clear(node, goal)) {
        const path = [goal];
        for (let at = node; at; at = previous.get(at)) path.push(at);
        return path.reverse();
      }
      for (const [dx, dz] of DIRECTIONS) {
        const next = nodes.get(key(node.xIndex + dx, node.zIndex + dz));
        if (!next || previous.has(next) || !clear(node, next)) continue;
        previous.set(next, node);
        queue.push(next);
      }
    }
    return null;
  }
  return { toGrid, toLocal, table, tents, overflow, route };
}

// Find all shortest approaches from the camp's trail entries to its arrival
// cells. These are presentation clearances, never changes to the route graph.
function arrivalLanes(map, camp) {
  const clearing = new Set([...camp.clearingCells, ...camp.connectionCells]);
  const depth = new Map(camp.assemblyCells.map(cell => [cell, 0]));
  const wave = [...depth.keys()];
  for (let i = 0; i < wave.length; i++) {
    const cell = wave[i];
    for (const next of neighbors(map, cell)) {
      if (!clearing.has(next) || depth.has(next)) continue;
      depth.set(next, depth.get(cell) + 1);
      wave.push(next);
    }
  }
  const lanes = new Set(wave.filter(cell => depth.get(cell) > 0
    && neighbors(map, cell).some(next => !clearing.has(next))));
  const approach = [...lanes];
  for (let i = 0; i < approach.length; i++) {
    const cell = approach[i];
    for (const next of neighbors(map, cell)) {
      if (lanes.has(next) || depth.get(next) !== depth.get(cell) - 1) continue;
      lanes.add(next);
      approach.push(next);
    }
  }
  return approach.map(cell => ({ x: cell % map.width, z: Math.floor(cell / map.width) }));
}

export function createCampSettling(map, traffic) {
  const clearApproach = map.rendering?.evacuationReadability;
  const clearEntrance = map.generation?.campArrival === 'clear-entrance';
  const camps = map.camps.map(camp => {
    const cells = new Set(camp.assemblyCells);
    const bunker = map.shelters?.find(shelter => shelter.id === camp.id)?.kind === 'bunker';
    const space = campSpace(map, camp, bunker);
    const lanes = clearApproach ? arrivalLanes(map, camp) : [];
    const clearOfArrival = spot => {
      const point = space.toGrid(spot);
      return lanes.every(cell => {
        const dx = Math.max(0, cell.x - point.x, point.x - cell.x - 1);
        const dz = Math.max(0, cell.z - point.z, point.z - cell.z - 1);
        return Math.hypot(dx, dz) * map.cellSize >= 2 * BODY_RADIUS;
      });
    };
    const entrance = bunker ? space.tents[0] : null;
    const overflow = clearApproach ? space.overflow.filter(spot => clearOfArrival(spot)
      && (!entrance || [entrance, entrance.doorway, entrance.inside].every(point => distance(point, spot) >= .55))) : space.overflow;
    const interior = clearEntrance ? overflow.filter(spot => {
      const point = space.toGrid(spot);
      return spot.z >= -.5 && !cells.has(Math.floor(point.z) * map.width + Math.floor(point.x));
    }) : [];
    return {
      cells, space, bunker, overflow, interior, clearOfArrival: clearApproach ? clearOfArrival : null, reserved: new Set(), arrived: new Set(),
      settled: 0, active: null, nextSearch: 0, walker: null,
    };
  });
  let elapsed = 0;
  const nearbyBodies = (space, agents, agent) => agents.filter(a => a !== agent && !a.campHidden && a.state !== 'lost')
    .map(space.toLocal);
  function arrive(agent, agents) {
    if (!clearEntrance) return;
    const camp = camps.find(candidate => candidate.cells.has(agent.cell));
    if (!camp) return;
    agent.campTrafficReleased = true;
    camp.arrived.add(agent);

    // Clear the arrival cells immediately. Subsequent camp walking and tent
    // entry still use the ordinary, collision-aware settling routine.
    const from = camp.space.toLocal(agent);
    const occupants = nearbyBodies(camp.space, agents, agent);
    let closest, best = Infinity;
    for (const spot of camp.interior) {
      if (camp.reserved.has(spot) || occupants.some(body => distance(spot, body) < 2 * BODY_RADIUS)) continue;
      if (camp.bunker && camp.active) {
        const path = [camp.active.agent, ...camp.active.path].map(camp.space.toLocal);
        if (path.slice(1).some((point, i) => {
          const a = path[i], dx = point.x - a.x, dz = point.z - a.z;
          const span = dx*dx + dz*dz;
          const t = span ? Math.max(0, Math.min(1, ((spot.x-a.x)*dx+(spot.z-a.z)*dz)/span)) : 0;
          return distance(spot, {x:a.x+t*dx,z:a.z+t*dz}) < 2*BODY_RADIUS + .035;
        })) continue;
      }
      const length = distance(from, spot);
      if (length < best) { closest = spot; best = length; }
    }
    if (!closest) return;
    const { x, z } = camp.space.toGrid(closest);
    Object.assign(agent, { x, z, cell: Math.floor(z) * map.width + Math.floor(x) });
  }

  function assign(camp, agents, finished) {
    const { space, reserved } = camp;
    const tableFirst = camp.settled % 2 === 0;
    const choices = camp.bunker ? space.tents.slice(0, 1) : tableFirst ? [...space.table, ...space.tents, ...camp.overflow]
      : [...space.tents, ...space.table, ...camp.overflow];
    for (const agent of camp.arrived) {
      if (agent.campDestination) continue;
      const otherBodies = nearbyBodies(space, agents, agent);
      for (const spot of choices) {
        if (reserved.has(spot)) continue;
        const clearance = camp.bunker && finished ? null : camp.clearOfArrival;
        const path = space.route(space.toLocal(agent), spot, otherBodies, clearance);
        if (!path) continue;
        if (spot.inside) path.push(spot.doorway, spot.inside);
        reserved.add(spot);
        agent.campDestination = spot.kind;
        agent.campWalking = true;
        camp.active = { agent, spot, path: path.map(space.toGrid), doorway: spot.doorway && space.toGrid(spot.doorway), blockedFor: 0 };
        return;
      }
    }
  }
  function startStroll(camp, agents) {
    const { walker, space, reserved } = camp;
    if (!walker || elapsed < walker.nextWalk) return;
    const { agent } = walker;
    walker.nextWalk = elapsed + 5;
    const from = space.toLocal(agent);
    const others = nearbyBodies(space, agents, agent);
    for (const spot of camp.overflow) {
      const length = distance(from, spot);
      if (reserved.has(spot) || length < .55 || length > 1.10) continue;
      const path = space.route(from, spot, others, camp.clearOfArrival);
      if (!path) continue;
      reserved.add(spot);
      agent.campWalking = true;
      camp.active = { agent, spot, path: path.map(space.toGrid), blockedFor: 0, strolling: true };
      break;
    }
  }
  function advance(agents, distanceBudget, seconds) {
    elapsed += seconds;
    // Strolling begins only after everyone has a terminal outcome. Even
    // a blocked stroll therefore cannot hold up an evacuation or alter results.
    const finished = agents.every(agent => agent.state === 'evacuated' || agent.state === 'lost');
    for (const camp of camps) {
      if (!clearEntrance) for (const agent of agents) {
        if (agent.state === 'evacuated' && !agent.campDestination && camp.cells.has(agent.cell)) camp.arrived.add(agent);
      }
      if (!camp.active && elapsed >= camp.nextSearch) {
        camp.nextSearch = elapsed + .25;
        assign(camp, agents, finished);
        if (finished && !camp.active && [...camp.arrived].every(agent => agent.campDestination)) {
          startStroll(camp, agents);
        }
      }
      if (!camp.active) continue;
      const { agent, path, spot, doorway, strolling } = camp.active;
      const allowance = distanceBudget * (strolling ? .62 : 1);
      let budget = allowance;
      while (budget > 0 && path.length) {
        const [next] = path;
        const dx = next.x - agent.x, dz = next.z - agent.z, length = Math.hypot(dx, dz);
        if (length < 1e-8) { path.shift(); continue; }
        const amount = traffic.limit(agent, agent.x, agent.z, dx / length, dz / length, Math.min(budget, length));
        agent.x += dx / length * amount;
        agent.z += dz / length * amount;
        agent.cell = Math.floor(agent.z) * map.width + Math.floor(agent.x);
        budget -= amount;
        if (amount + 1e-8 < length) break;
        path.shift();
      }
      if (doorway && path.length <= 2) {
        // A standing model is taller than one side of the stock opening.
        // The upper body leans as it passes beneath the canvas.
        const approach = distance(agent, doorway) * map.cellSize;
        agent.campDucking = path.length === 2 ? Math.max(0, 1 - approach / .2) : 1;
      }
      if (path.length) {
        camp.active.blockedFor = budget < allowance - 1e-8 ? 0 : camp.active.blockedFor + seconds;
        // Recompute after a new arrival stepped into a previously clear route.
        // Once through the doorway keep the tent reservation until fully inside.
        if (camp.active.blockedFor >= .5 && !(spot.inside && path.length <= 2)) {
          camp.reserved.delete(spot);
          if (!strolling) agent.campDestination = null;
          agent.campWalking = false;
          agent.campDucking = 0;
          camp.active = null;
        }
        continue;
      }
      agent.campWalking = false;
      agent.campDucking = 0;
      agent.campHidden = agent.campDestination === 'tent';
      if (camp.bunker && agent.campHidden) camp.reserved.delete(spot);
      camp.active = null;
      if (strolling) {
        camp.reserved.delete(camp.walker.spot);
        camp.walker.spot = spot;
        camp.walker.nextWalk = elapsed + 4 + agent.id % 3;
      } else {
        camp.settled++;
        if (spot.kind === 'overflow' && !camp.walker) {
          camp.walker = { agent, spot, nextWalk: elapsed + 4 + agent.id % 3 };
        }
      }
    }
  }
  function reset() {
    elapsed = 0;
    for (const camp of camps) {
      camp.reserved.clear();
      camp.arrived.clear();
      camp.active = null;
      camp.walker = null;
      camp.nextSearch = camp.settled = 0;
    }
  }
  return { arrive, advance, reset };
}
