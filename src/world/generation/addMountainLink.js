import { alignMountainTread } from './alignMountainTread.js';
import { findPath } from '../../agents/findPath.js';
import { getSafeCells } from '../mapContract.js';
import { sampleTraversalHeight } from '../terrain.js';
import { treadPoint } from './trailTread.js';
import { mountainLimit, mountainTrailGrade } from './trailTerrain.js';

const ordinaryLimit = Math.tan(Math.PI / 9);

function pathElevation(map, path) {
  const y = path.map(i => {
    const p = treadPoint(map, i);
    return sampleTraversalHeight(map, p.x, p.z);
  });
  return { gain: Math.max(...y) - y[0], drop: Math.max(...y) - y.at(-1), net: y.at(-1) - y[0] };
}

// The build search can favor flatter directions. The installed network still
// uses the existing evacuee planner, goal set, and unit-cost moves.
function findAlignment(map, start, goal, mayUse, grade, maxSteps) {
  const w = map.width, count = map.cells.length;
  const g = new Float64Array(count).fill(Infinity), prev = new Int32Array(count).fill(-1);
  const open = new Set([start]);
  const distance = i => Math.abs(i % w - goal % w) + Math.abs(Math.floor(i / w) - Math.floor(goal / w));
  g[start] = 0;
  while (open.size) {
    let current, best = Infinity;
    for (const i of open) {
      const cost = g[i] + distance(i);
      if (cost < best) { current = i; best = cost; }
    }
    if (best > maxSteps * 1.7) break;
    if (current === goal) {
      const result = [];
      for (let i = current; i >= 0; i = prev[i]) result.push(i);
      return result.reverse();
    }
    open.delete(current);
    for (const next of [current - w, current + 1, current + w, current - 1]) {
      if (!mayUse(next) || Math.abs(current % w - next % w) > 1) continue;
      const slope = grade(current, next);
      if (slope > mountainLimit) continue;
      const step = 1 + .42 * slope + .55 * (slope > ordinaryLimit);
      const cost = g[current] + step + (prev[current] >= 0 && prev[current] + next !== 2 * current ? .14 : 0);
      if (cost >= g[next]) continue;
      g[next] = cost;
      prev[next] = current;
      open.add(next);
    }
  }
  return null;
}

export function addMountainLink(map, naturalLayout = false) {
  const mode = map.generation.elevationJourney;
  if (!mode) return map;

  const protectedCells = new Set([
    ...map.spawnCells,
    ...map.buildings.flatMap(b => [...b.cells,b.entrance]),
    ...map.camps.flatMap(c => [...c.clearingCells,...c.setbackCells]),
    ...map.rockPlacements.filter(r => r.blocker).flatMap(r => r.cells),
    ...(map.water?.bridges.flatMap(b => [...b.cells,...b.banks]) ?? []),
  ]);
  const legal = map.navigation.allowedCells;
  const free = map.cells.map((cell,i) => !legal[i] && !protectedCells.has(i)
    && cell.terrain !== 'obstacle' && cell.terrain !== 'water' && cell.terrain !== 'building');
  const hazards = new Uint8Array(map.cells.length), goals = getSafeCells(map);
  const grades = new Map();
  const grade = (a,b) => {
    const key = Math.min(a,b) * map.cells.length + Math.max(a,b);
    if (!grades.has(key)) grades.set(key,mountainTrailGrade(map,a,b));
    return grades.get(key);
  };

  for (const origin of map.origins) {
    const initial = findPath(map,origin.egress.entrance,goals,hazards);
    if (!initial || initial.length < 48) continue;
    const joins = [];
    // First consider short across-slope traverses where the current tread
    // takes a substantial detour. The start and end remain ordinary tread.
    for (let a = 5; a < initial.length - 25; a += 7) for (let b = a + 24; b < initial.length - 5; b += 7) {
      const start = initial[a], end = initial[b], span = b-a;
      if (protectedCells.has(start) || protectedCells.has(end)) continue;
      const dx = start % map.width - end % map.width;
      const dz = Math.floor(start / map.width) - Math.floor(end / map.width);
      const direct = Math.abs(dx) + Math.abs(dz);
      if (direct < 9 || direct > 92 || span - direct < 6) continue;
      joins.push({a,b,start,end,span,rank:Math.min(55,span-direct) - .22 * direct});
    }
    joins.sort((a,b)=>b.rank-a.rank);
    for (const {a,b,start,end,span} of joins.slice(0,16)) {
      const mayUse = i => i === end || i === start || free[i];
      const line = findAlignment(map,start,end,mayUse,grade,Math.min(110,span));
      if (!line || line.length < 13 || line.length > Math.min(110,span-4)) continue;
      const relief = pathElevation(map,[...initial.slice(0,a),...line,...initial.slice(b+1)]);
      const maxGrade = Math.max(...line.slice(1).map((i,n)=>grade(line[n],i)));
      if (maxGrade <= ordinaryLimit || (mode === 'pass' ? Math.min(relief.gain,relief.drop) < .9
        : Math.abs(relief.net) < .65)) continue;
      if (naturalLayout) {
        const points = i => treadPoint(map, i);
        const supportsBody = ({ x, z }) => [-.19, .19].every(dx => [-.19, .19].every(dz => {
          const i = Math.floor(x + dx) + Math.floor(z + dz) * map.width;
          return !protectedCells.has(i) && !['water', 'building', 'obstacle', 'bridge'].includes(map.cells[i]?.terrain);
        }));
        const aligned = alignMountainTread(map, line, mayUse, grade, points, supportsBody);
        if (aligned.changes) {
          const alignedLine = aligned.route.map(p => p.cell);
          const changed = {};
          for (const { cell, x, z } of aligned.route.slice(1, -1)) {
            const previous = points(cell);
            if (previous.x === x && previous.z === z) continue;
            map.pathNetwork.treadPoints[cell] = { x, z };
            changed[cell] = true;
          }
          map.pathNetwork.alignedTreadCells = changed;
          install(map, alignedLine);
          return map;
        }
      }
      install(map,line);
      return map;
    }
  }
  return map;
}

function install(map,line) {
  const links = {};
  for (const [index,i] of line.slice(1,-1).entries()) {
    links[i] = [line[index],line[index+2]];
    map.navigation.allowedCells[i] = true;
    map.cells[i] = { terrain:'route', fuelType:'none', walkable:true, surfaceCover:'bare' };
  }
  map.navigation.mountainLinks = links;
  map.pathNetwork.treadLines.push(line);
  map.pathNetwork.trailCells = [...new Set([...map.pathNetwork.trailCells,...line])].sort((a,b)=>a-b);
  map.rockPlacements = map.rockPlacements.filter(rock => !rock.cells.some(i => links[i]));
}
