import { terrainTravelGrade } from '../terrain.js';
import { mountainLimit } from './trailTerrain.js';
import { traceTread } from './trailTread.js';

const length = (a, b) => Math.hypot(b.x - a.x, b.z - a.z);
const dot = (a, b, c) => ((b.x - a.x) * (c.x - b.x) + (b.z - a.z) * (c.z - b.z))
  / (length(a, b) * length(b, c));
const bends = points => points.slice(1, -1).reduce((sum, p, i) =>
  sum + 1 - Math.min(1, dot(points[i], p, points[i + 2])), 0);

function cubic(a, b, c, d, count) {
  return Array.from({ length: count + 1 }, (_, n) => {
    const t = n / count, u = 1 - t;
    return {
      x: u ** 3 * a.x + 3 * u * u * t * b.x + 3 * u * t * t * c.x + t ** 3 * d.x,
      z: u ** 3 * a.z + 3 * u * u * t * b.z + 3 * u * t * t * c.z + t ** 3 * d.z,
    };
  });
}

// A span may cross a different set of cells, but only through connected
// cardinal edges. The exact points accepted here are used for walking and dirt.
export function alignMountainTread(map, line, mayUse, grade, point, supportsBody) {
  let route = line.map(cell => ({ cell, ...point(cell) }));
  let changes = 0;
  for (let i = 1; i < route.length - 4; i++) {
    for (let j = Math.min(route.length - 2, i + 32); j >= i + 5; j--) {
      const old = route.slice(i, j + 1);
      const original = bends(route.slice(i - 1, j + 2));
      if (original < 1) continue;
      const a = old[0], d = old.at(-1), distance = length(a, d);
      if (distance < 2) continue;
      const before = route[i - 1], after = route[j + 1];
      const proposal = [1, .6, .3, 0].map(curvature => {
        const control = (end, neighbor, sign) => {
          const reach = distance * curvature / (3 * length(end, neighbor));
          return { x:end.x + sign * (neighbor.x - end.x) * reach,
            z:end.z + sign * (neighbor.z - end.z) * reach };
        };
        const curve = cubic(a, control(a, before, -1), control(d, after, -1), d, Math.ceil(distance * 6));
        const runs = traceTread(curve, map.width);
        return { runs, bend: bends([before, ...runs, after]) };
      }).sort((a, b) => a.bend - b.bend);
      const bounds = {
        left:Math.min(...old.map(p => p.x)) - .22, right:Math.max(...old.map(p => p.x)) + .22,
        near:Math.min(...old.map(p => p.z)) - .22, far:Math.max(...old.map(p => p.z)) + .22,
      };
      const used = new Set([...route.slice(0, i), ...route.slice(j + 1)].map(p => p.cell));
      const accepted = proposal.find(({ runs, bend }) => runs.length <= old.length + 2
        && bend < original * .55
        && new Set(runs.map(p => p.cell)).size === runs.length
        && runs.every((p, n) => !used.has(p.cell) && mayUse(p.cell) && supportsBody(p)
          && p.x >= bounds.left && p.x <= bounds.right && p.z >= bounds.near && p.z <= bounds.far
          && old.some(q => length(p, q) <= 4)
          && (!n || (Math.abs(p.cell % map.width - runs[n - 1].cell % map.width)
            + Math.abs(Math.floor(p.cell / map.width) - Math.floor(runs[n - 1].cell / map.width)) === 1
            && grade(runs[n - 1].cell, p.cell) <= mountainLimit
            && terrainTravelGrade(map, runs[n - 1], p) <= mountainLimit
            && supportsBody({ x:(p.x + runs[n - 1].x) / 2, z:(p.z + runs[n - 1].z) / 2 })))));
      if (!accepted) continue;
      route = [...route.slice(0, i), ...accepted.runs, ...route.slice(j + 1)];
      changes++;
      i += accepted.runs.length - 2;
      break;
    }
  }
  return { route, changes };
}
