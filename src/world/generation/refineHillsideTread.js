import { neighbors } from '../../agents/findPath.js';
import { terrainCellGradients, terrainTravelGrade } from '../terrain.js';
import { treadEdgeKey, treadPoint } from './trailTread.js';
import { mountainLimit, ordinaryTrailLimit, refinedTreadStepAllowed } from './trailTerrain.js';

const hillsideGrade = Math.tan(12 * Math.PI / 180);
const inset = .20; // Leave room for the walking body inside the legal corridor.
const clamp = (value, cell) => Math.max(cell + inset, Math.min(cell + 1 - inset, value));

function bend(a, p, b) {
  const dx = p.x - a.x, dz = p.z - a.z, ex = b.x - p.x, ez = b.z - p.z;
  return 1 - (dx * ex + dz * ez) / (Math.hypot(dx, dz) * Math.hypot(ex, ez));
}

export function refineHillsideTread(map, fixedJoins = []) {
  const { treadLines, treadPoints, attachments } = map.pathNetwork;
  const fixed = new Set([...fixedJoins, ...map.spawnCells, ...map.buildings.map(b => b.entrance),
    ...Object.keys(map.pathNetwork.alignedTreadCells ?? {}).map(Number),
    ...attachments.flatMap(link => link.cells), ...map.camps.flatMap(camp => camp.clearingCells)]);
  for (const bridge of map.water?.bridges ?? []) {
    const step = bridge.axis === 'x' ? 1 : map.width;
    for (const cell of [...bridge.cells, ...bridge.banks, bridge.banks[0] - step, bridge.banks[1] + step]) {
      fixed.add(cell);
    }
  }

  const drawn = new Map();
  for (const line of treadLines) for (let n = 1; n < line.length; n++) {
    const a = line[n - 1], b = line[n];
    if (!drawn.has(a)) drawn.set(a, new Set());
    if (!drawn.has(b)) drawn.set(b, new Set());
    drawn.get(a).add(b);
    drawn.get(b).add(a);
  }
  const gradeCache = new Map();
  const steepness = i => {
    if (!gradeCache.has(i)) gradeCache.set(i, Math.max(...terrainCellGradients(map, i)));
    return gradeCache.get(i);
  };
  const candidates = [];
  for (const [i, drawnNeighbors] of drawn) {
    if (fixed.has(i) || map.cells[i].terrain !== 'route' || drawnNeighbors.size !== 2) continue;
    const adjacent = neighbors(map, i);
    if (adjacent.length !== 2 || adjacent.some(j => !drawnNeighbors.has(j) || map.cells[j].terrain === 'bridge')) continue;
    if (Math.max(steepness(i), ...adjacent.map(steepness)) < hillsideGrade) continue;
    candidates.push([i, ...adjacent]);
  }

  const mountain = map.navigation.mountainLinks;
  const limit = (a, b) => mountain?.[a] || mountain?.[b] ? mountainLimit : ordinaryTrailLimit;
  const changed = {};
  for (let pass = 0; pass < 9; pass++) {
    // Alternate direction to avoid giving one end of a hillside chain precedence.
    if (pass) candidates.reverse();
    for (const [i, before, after] of candidates) {
      const a = treadPoint(map, before), b = treadPoint(map, after), p = treadPoint(map, i);
      const currentBend = bend(a, p, b);
      if (currentBend < .003) continue;
      const x = clamp((a.x + b.x) / 2, i % map.width);
      const z = clamp((a.z + b.z) / 2, Math.floor(i / map.width));
      for (const fraction of [1, .5, .25]) {
        const candidate = { x: p.x + (x - p.x) * fraction, z: p.z + (z - p.z) * fraction };
        if (bend(a, candidate, b) >= currentBend - .0001
          || terrainTravelGrade(map, a, candidate) > limit(before, i)
          || terrainTravelGrade(map, candidate, b) > limit(i, after)) continue;
        treadPoints[i] = candidate;
        changed[i] = true;
        break;
      }
    }
  }
  map.pathNetwork.refinedTreadCells = { ...map.pathNetwork.alignedTreadCells, ...changed };
  map.pathNetwork.treadCurves = sampleHillsideCurves(map, candidates, changed, drawn);
}

function direction(a, b) {
  const x = b.x - a.x, z = b.z - a.z, length = Math.hypot(x, z);
  return { x: x / length, z: z / length };
}

function sampleHillsideCurves(map, candidates, changed, drawn) {
  const through = new Map(candidates.map(([i, a, b]) => [i, [a, b]]));
  const tangent = (i, toward) => {
    const p = treadPoint(map, i), next = treadPoint(map, toward);
    const outward = direction(p, next);
    const other = through.get(i)?.find(j => j !== toward);
    if (!changed[i] || other === undefined) return outward;
    const inward = direction(treadPoint(map, other), p);
    return direction({ x: 0, z: 0 }, { x: outward.x + inward.x, z: outward.z + inward.z });
  };

  const curves = {};
  for (const [i, adjacent] of drawn) for (const j of adjacent) {
    if (i >= j || (!changed[i] && !changed[j])) continue;
    const a = treadPoint(map, i), b = treadPoint(map, j);
    const slopeA = tangent(i, j), slopeB = tangent(j, i);
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    for (const reach of [.42, .30, .20]) {
      const controlA = { x:a.x + slopeA.x * length * reach, z:a.z + slopeA.z * length * reach };
      const controlB = { x:b.x + slopeB.x * length * reach, z:b.z + slopeB.z * length * reach };
      const points = Array.from({ length: 9 }, (_, n) => {
        const t = n / 8, u = 1 - t;
        return {
          x: u**3*a.x + 3*u*u*t*controlA.x + 3*u*t*t*controlB.x + t**3*b.x,
          z: u**3*a.z + 3*u*u*t*controlA.z + 3*u*t*t*controlB.z + t**3*b.z,
        };
      });
      if (points.slice(1).some((p, n) => !refinedTreadStepAllowed(map, i, j, points[n], p))) continue;
      // A follower must cross the common boundary at most once.
      const inEnd = p => Math.floor(p.x) + Math.floor(p.z) * map.width === j;
      const crossing = points.findIndex(inEnd);
      if (crossing < 1 || !points.slice(crossing).every(inEnd)) continue;
      curves[treadEdgeKey(i, j)] = points.slice(1, -1);
      break;
    }
  }
  return curves;
}
