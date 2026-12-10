import { neighbors } from '../../agents/findPath.js';
import { getSafeCells } from '../mapContract.js';
import { sampleTerrainHeight } from '../terrain.js';
import { seedStream } from './seed.js';
import { terrainTrailCell, terrainTrailEdge } from './trailTerrain.js';

export const ORIGIN_DESIGNS = {
  cabin: { name: 'Trail cabin', floors: 1, width: 3, depth: 3, capacity: [3, 5] },
  lodge: { name: 'Woodland lodge', floors: 1, width: 5, depth: 4, capacity: [6, 7] },
  bunkhouse: { name: 'Long bunkhouse', floors: 1, width: 7, depth: 4, capacity: [8, 12] },
  loft: { name: 'Two-floor lodge', floors: 2, width: 5, depth: 4, capacity: [8, 12] },
  ranger: { name: 'Ranger lodge and quarters', floors: 2, width: 7, depth: 5, capacity: [9, 13] },
};

function shuffle(items, random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function feasibleRosters(count, random) {
  const designs = Object.keys(ORIGIN_DESIGNS), rosters = [];
  function choose(start, chosen) {
    if (chosen.length === count) {
      const sum = end => chosen.reduce((total, key) => total + ORIGIN_DESIGNS[key].capacity[end], 0);
      if (sum(0) <= 20 && sum(1) >= 20) rosters.push(shuffle(chosen, random));
      return;
    }
    for (let i = start; i < designs.length; i++) choose(i + 1, [...chosen, designs[i]]);
  }
  choose(0, []);
  return shuffle(rosters, random);
}

function populate(roster, random) {
  const counts = roster.map(key => ORIGIN_DESIGNS[key].capacity[0]);
  for (let total = counts.reduce((sum, n) => sum + n, 0); total < 20; total++) {
    const available = counts.flatMap((n, i) => n < ORIGIN_DESIGNS[roster[i]].capacity[1] ? [i] : []);
    counts[available[Math.floor(random() * available.length)]]++;
  }
  return counts;
}

function candidateSites(map, design, protectedCells) {
  const { width, depth } = design, half = (width - 1) / 2;
  const size = map.width, cells = map.cells;
  const cell = (x, z) => z * size + x;
  const legal = map.navigation.allowedCells;
  const checkedDoor = new Map();
  const sites = [];
  for (let anchor = 0; anchor < cells.length; anchor++) {
    if (!legal[anchor] || protectedCells.has(anchor) || cells[anchor].terrain === 'bridge') continue;
    const ax = anchor % size, az = Math.floor(anchor / size);
    if (ax < 8 || az < 8 || ax >= size - 8 || az >= map.height - 8) continue;
    for (const [dx, dz] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      const x = ax + dx, z = az + dz, entrance = cell(x, z);
      if (protectedCells.has(entrance)) continue;
      if (!checkedDoor.has(entrance)) checkedDoor.set(entrance, terrainTrailCell(map, entrance));
      if (!checkedDoor.get(entrance) || !terrainTrailEdge(map, anchor, entrance)) continue;
      // A newly connected door must satisfy every adjacent permitted edge.
      if ([entrance - size, entrance - 1, entrance + 1, entrance + size]
        .some(i => legal[i] && !terrainTrailEdge(map, i, entrance))) continue;
      const footprint = [];
      for (let n = 1; n <= depth; n++) for (let w = -half; w <= half; w++)
        footprint.push(cell(x + dx * n + dz * w, z + dz * n - dx * w));
      if (footprint.some(i => legal[i] || protectedCells.has(i))) continue;

      const threshold = { x: x + .5 + dx * .5, z: z + .5 + dz * .5 };
      const sill = sampleTerrainHeight(map, threshold.x, threshold.z);
      const floorY = sill + .035;
      let low = Infinity, high = -Infinity;
      const stride = map.elevation?.surface ? .25 : .5;
      for (let n = 0; n <= depth; n += stride) for (let w = -width / 2; w <= width / 2; w += stride) {
        const h = sampleTerrainHeight(map, threshold.x + dx * n + dz * w, threshold.z + dz * n - dx * w);
        low = Math.min(low, h);
        high = Math.max(high, h);
      }
      if (high > floorY + .025 || floorY - low > .52) continue;
      sites.push({ x, z, dx, dz, anchor, entrance, cells: footprint, threshold, floorY, foundation: floorY - low + .04 });
    }
  }
  return sites;
}

export function addModularOrigins(map) {
  const random = seedStream(map.generation.seed, 'modular-origins-v1');
  const old = map.origins;
  const protectedCells = new Set([
    ...map.camps.flatMap(c => [...c.clearingCells, ...c.setbackCells, ...c.connectionCells]),
    ...(map.water?.wetCells ?? []),
    ...(map.water?.bridges.flatMap(b => [...b.cells, ...b.banks]) ?? []),
    ...map.rockPlacements.flatMap(rock => rock.cells),
  ]);
  const siteCache = new Map();
  let roster, selected;
  for (const candidate of feasibleRosters(old.length, random)) {
    const ranked = candidate.map((key, index) => {
      if (!siteCache.has(key)) siteCache.set(key, candidateSites(map, ORIGIN_DESIGNS[key], protectedCells));
      const distance = site => Math.hypot(site.x - old[index].x, site.z - old[index].z);
      return [...siteCache.get(key)].sort((a, b) => distance(a) - distance(b)).slice(0, 100);
    });
    let remaining = 5000;
    function place(index, sites, used) {
      if (index === ranked.length) return sites;
      for (const site of ranked[index]) {
        if (--remaining < 0) return null;
        const footprint = [site.anchor, site.entrance, ...site.cells];
        if (sites.some(s => Math.hypot(s.x - site.x, s.z - site.z) < 14) || footprint.some(i => used.has(i))) continue;
        const result = place(index + 1, [...sites, site], new Set([...used, ...footprint]));
        if (result) return result;
      }
      return null;
    }
    selected = place(0, [], new Set());
    if (selected) { roster = candidate; break; }
  }
  if (!selected) throw new Error('Could not place a terrain-suitable roster of modular origins');

  for (const b of map.buildings.filter(b => b.kind === 'origin')) {
    for (const i of b.cells) map.cells[i] = { terrain: 'clearing', fuelType: 'none', walkable: true, surfaceCover: 'bare' };
    map.cells[b.entrance] = { ...map.cells[b.entrance], terrain: 'route' };
  }
  map.buildings = map.buildings.filter(b => b.kind !== 'origin');
  map.pathNetwork.attachments = map.pathNetwork.attachments.filter(a => !a.id.startsWith('origin-'));
  const { treadPoints, treadLines } = map.pathNetwork;
  const occupancy = populate(roster, random);
  const palettes = shuffle([0, 1, 2, 3, 4], random);
  map.origins = selected.map((site, index) => {
    const design = roster[index], { name, floors, capacity, width, depth } = ORIGIN_DESIGNS[design];
    const { x, z, dx, dz, entrance, anchor, cells, threshold, floorY, foundation } = site;
    const id = old[index].id;
    for (const i of cells) map.cells[i] = { terrain: 'building', fuelType: 'none', walkable: false, surfaceCover: 'bare' };
    map.cells[entrance] = { terrain: 'start', fuelType: 'none', walkable: true, surfaceCover: 'bare' };
    map.navigation.allowedCells[entrance] = true;
    map.pathNetwork.attachments.push({ id, from: anchor, to: entrance, cells: [anchor, entrance] });
    treadPoints[entrance] = { x: x + .5, z: z + .5 };
    for (const j of neighbors(map, entrance)) {
      const a = Math.min(entrance, j), b = Math.max(entrance, j);
      if (!treadLines.some(([left, right]) => left === a && right === b)) treadLines.push([a, b]);
    }
    map.buildings.push({ id, kind: 'origin', cells, entrance, x, z, dx, dz, baseY: floorY, nonburnable: true,
      modular: { design, name, floors, capacity, width, depth, threshold, foundation, palette: palettes[index] } });
    return { id, x, z, buildingId: id, occupants: occupancy[index], spawnCells: [],
      egress: { entrance, threshold, dx, dz, floorY } };
  });

  // Unique exterior graph cells retain spawn ownership for the map contract
  // and citizenship roster. Interior emergence uses its own positions.
  const claimed = new Set(getSafeCells(map));
  for (const origin of map.origins) {
    const queue = [origin.egress.entrance], seen = new Set(queue);
    for (let h = 0; h < queue.length && origin.spawnCells.length < origin.occupants; h++) {
      const i = queue[h];
      if (!claimed.has(i)) { claimed.add(i); origin.spawnCells.push(i); }
      for (const next of neighbors(map, i)) if (!seen.has(next)) { seen.add(next); queue.push(next); }
    }
    if (origin.spawnCells.length !== origin.occupants) throw new Error('Could not assign all origin occupants');
  }
  map.spawnCells = map.origins.flatMap(o => o.spawnCells);
  const [{ x, z }] = map.origins;
  map.start = { x, z };
  map.pathNetwork.trailCells = [...new Set([...map.pathNetwork.trailCells, ...selected.map(s => s.entrance)])].sort((a, b) => a - b);
  map.rendering.labels = [
    ...map.rendering.labels.filter(label => !label.text.startsWith('ORIGIN ')),
    ...map.origins.map((o, i) => ({ x: o.x, z: o.z, text: 'ORIGIN ' + (i + 1), width: 2.35, lift: 1.15 })),
  ];
  return map;
}
