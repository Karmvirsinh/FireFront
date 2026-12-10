import { terrainTravelGrade } from '../world/terrain.js';
import { mountainLimit, refinedTreadStepAllowed, touchesRefinedTread } from '../world/generation/trailTerrain.js';

// Character A's torso at its displayed scale has a .0915 world-unit
// half-diagonal and encloses the standing boot footprint.
export const BODY_RADIUS = .092;
const EPSILON = 1e-7;

export function createBodyTraffic(map, agents) {
  const diameter = 2 * BODY_RADIUS / map.cellSize;
  const passes = new Map();
  const turns = new Map();
  let elapsed = 0;
  const center = cell => [cell % map.width + .5, Math.floor(cell / map.width) + .5];
  const steepMovement = (agent, x, z, tx, tz) => {
    const target = agent.target ?? agent.path[0];
    if (touchesRefinedTread(map, agent.cell, target)) {
      return !refinedTreadStepAllowed(map, agent.cell, target, { x, z }, { x:tx, z:tz });
    }
    const links = map.navigation?.mountainLinks;
    return (links?.[agent.cell] || links?.[target])
      && terrainTravelGrade(map,{x,z},{x:tx,z:tz}) > mountainLimit;
  };
  function limit(agent, x, z, dx, dz, distance, onContact, ignore) {
    let allowed = distance, blocker;
    for (const other of agents()) {
      if (other === agent || other === ignore || other.campHidden || other.state === 'lost') continue;
      // Camp occupants retain clearance while settling, but can no longer
      // hold an evacuation queue at the arrival boundary.
      if (other.campTrafficReleased && agent.state !== 'evacuated') continue;
      const ox = other.x - x, oz = other.z - z;
      const along = ox * dx + oz * dz;
      if (along <= 0) continue;
      const side = ox * dz - oz * dx;
      if (Math.abs(side) >= diameter - EPSILON) continue;
      const touch = along - Math.sqrt(diameter ** 2 - side ** 2);
      if (touch < allowed) { allowed = Math.max(0, touch - EPSILON); blocker = other; }
    }
    if (blocker) onContact?.(blocker);
    return allowed;
  }
  function tryPass(a, b, unsafe) {
    if (passes.has(a.id) || passes.has(b.id) || a.centering || b.centering
      || a.escaping || b.escaping || b.state !== 'evacuating'
      || unsafe[a.cell] || unsafe[b.cell] || !Number.isInteger(b.target ?? b.path[0])) return;
    const [cx, cz] = center(a.cell), [tx, tz] = center(a.target);
    const dx = tx - cx, dz = tz - cz;
    if (Math.abs(dx) + Math.abs(dz) !== 1) return;
    const [bx, bz] = center(b.target ?? b.path[0]);
    if ((bx - b.x) * dx + (bz - b.z) * dz >= -EPSILON) return;
    const side = Math.sign((a.x - b.x) * -dz + (a.z - b.z) * dx) || 1;
    for (const shift of [side * .27, -side * .27]) {
      const offset = [-dz * shift, dx * shift];
      const targets = [a, b].map((agent, index) => {
        const [x, z] = center(agent.cell), sign = index ? -1 : 1;
        return [dx ? agent.x : x + sign * offset[0], dz ? agent.z : z + sign * offset[1]];
      });
      if ([a, b].some((agent, i) => {
        const [x, z] = targets[i], length = Math.hypot(x - agent.x, z - agent.z);
        const [gx,gz] = center(agent.target ?? agent.path[0]), sign = i ? -1 : 1;
        return steepMovement(agent,agent.x,agent.z,x,z)
          || steepMovement(agent,x,z,gx+sign*offset[0],gz+sign*offset[1])
          || length > EPSILON && limit(agent, agent.x, agent.z, (x - agent.x) / length,
          (z - agent.z) / length, length, undefined, i ? a : b) + EPSILON < length;
      })) continue;
      const pair = { members: [a, b], offset, targets, dx, dz, expires: elapsed + 2 };
      turns.delete(a.id);
      turns.delete(b.id);
      passes.set(a.id, pair);
      passes.set(b.id, pair);
      return;
    }
  }
  function clearPass(agent) {
    turns.delete(agent.id);
    const pair = passes.get(agent.id);
    if (pair) for (const member of pair.members) passes.delete(member.id);
  }
  function turnAroundContact(agent, blocker, unsafe) {
    if (passes.has(agent.id) || turns.get(agent.id)?.pullout || agent.centering
      || agent.escaping || unsafe[agent.cell] || unsafe[agent.target]) return;
    const [cx, cz] = center(agent.cell), [tx, tz] = center(agent.target);
    const dx = tx - cx, dz = tz - cz;
    if (Math.abs(dx) + Math.abs(dz) !== 1) return;
    const lateralGap = (blocker.x - agent.x) * dz - (blocker.z - agent.z) * dx;
    const lateral = (agent.x - cx) * dz - (agent.z - cz) * dx;
    const onBridge = [agent.cell, agent.target].some(index => map.cells[index].terrain === 'bridge');
    const shoulder = onBridge ? .5 - diameter / 2 - EPSILON : .375;
    const clamp = x => Math.max(-shoulder, Math.min(shoulder, x));
    const blockerTarget = blocker.target ?? blocker.path[0];
    const [bx, bz] = center(blockerTarget);
    const opposite = Number.isInteger(blockerTarget) && (bx - blocker.x) * dx + (bz - blocker.z) * dz < -EPSILON;
    // An ordinary leader directly ahead can keep its place in line.
    if (!opposite && Math.abs(lateralGap) < EPSILON) return;
    const away = -Math.sign(lateralGap) || -1;
    for (const shift of [lateral, clamp(lateral + away * .16), away * shoulder]) {
      const x = agent.x + dz * (shift - lateral), z = agent.z - dx * (shift - lateral);
      const length = Math.abs(shift - lateral);
      if (steepMovement(agent,agent.x,agent.z,x,z)
        || steepMovement(agent,x,z,tx+dz*shift,tz-dx*shift)) continue;
      if (length > EPSILON && limit(agent, agent.x, agent.z, dz * Math.sign(shift - lateral),
        -dx * Math.sign(shift - lateral), length) + EPSILON < length) continue;
      if (limit(agent, x, z, dx, dz, .08) < .079) continue;
      turns.set(agent.id, { target: agent.target, points: [[x, z], [tx + dz * shift, tz - dx * shift]] });
      return;
    }
    if (agent.id < blocker.id || !opposite) return;
    // If two lines have met at a junction, first give up a little space
    // inside this cell so one of the oncoming bodies can pass.
    const back = (agent.x - cx) * dx + (agent.z - cz) * dz + (onBridge ? .24 : .42);
    if (back < .07 || limit(agent, agent.x, agent.z, -dx, -dz, back) + EPSILON < back) return;
    const x = agent.x - dx * back, z = agent.z - dz * back;
    for (const side of [away, -away]) {
      const shift = side * shoulder - lateral;
      const length = Math.abs(shift);
      if (steepMovement(agent,agent.x,agent.z,x,z)
        || steepMovement(agent,x,z,x+dz*shift,z-dx*shift)) continue;
      if (length < EPSILON || limit(agent, x, z, dz * Math.sign(shift), -dx * Math.sign(shift), length)
        + EPSILON < length) continue;
      turns.set(agent.id, { target: agent.target, points: [[x, z], [x + dz * shift, z - dx * shift]], pullout: true });
      return;
    }
  }
  function waypoint(agent, x, z, unsafe) {
    const pair = passes.get(agent.id);
    if (!pair) {
      const turn = turns.get(agent.id);
      if (!turn) return { x, z, aside: false };
      if (agent.target !== turn.target || agent.needsPlan || unsafe[agent.cell] || unsafe[agent.target]) {
        turns.delete(agent.id);
        return { x, z, aside: false };
      }
      if (turn.pullout) {
        if (Math.hypot(agent.x - turn.points[0][0], agent.z - turn.points[0][1]) < EPSILON) turn.points.shift();
        if (turn.points.length) return { x: turn.points[0][0], z: turn.points[0][1], aside: true };
        turns.delete(agent.id);
        return { x, z, aside: false };
      }
      const normalDistance = Math.hypot(x - agent.x, z - agent.z);
      const probe = Math.min(.1, normalDistance);
      if (normalDistance < EPSILON || limit(agent, agent.x, agent.z, (x - agent.x) / normalDistance,
        (z - agent.z) / normalDistance, probe) >= probe) {
        turns.delete(agent.id);
        return { x, z, aside: false };
      }
      if (turn.points.length === 2
        && Math.hypot(agent.x - turn.points[0][0], agent.z - turn.points[0][1]) < EPSILON) turn.points.shift();
      return { x: turn.points[0][0], z: turn.points[0][1], aside: turn.points.length === 2 };
    }
    const [a, b] = pair.members;
    if (elapsed >= pair.expires
      || pair.members.some(member => member.state !== 'evacuating' || member.needsPlan || unsafe[member.cell])
      || (a.x - b.x) * pair.dx + (a.z - b.z) * pair.dz > diameter) {
      clearPass(agent);
      return { x, z, aside: false };
    }
    const ready = pair.members.map((member, i) => Math.abs(
      (member.x - pair.targets[i][0]) * pair.dz - (member.z - pair.targets[i][1]) * pair.dx) < EPSILON);
    const index = agent === a ? 0 : 1;
    if (!ready.every(Boolean)) {
      const [tx, tz] = pair.targets[index];
      return { x: tx, z: tz, aside: true };
    }
    const sign = index === 0 ? 1 : -1;
    return { x: x + sign * pair.offset[0], z: z + sign * pair.offset[1], aside: false };
  }
  return { limit, tryPass, turnAroundContact, waypoint, clearTurn(agent) { turns.delete(agent.id); },
    clearPass, setTime(seconds) { elapsed = seconds; },
    reset() { elapsed = 0; passes.clear(); turns.clear(); } };
}
