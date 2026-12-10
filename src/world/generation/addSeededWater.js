import { findPath } from '../../agents/findPath.js';
import { FORMATION_REVIEW_SETTINGS, FORMATION_REVIEW_VERSION, ROCK_REVIEW_SETTINGS, ROCK_REVIEW_VERSION, TREAD_REVIEW_SETTINGS, TREAD_REVIEW_VERSION,
  ORIGIN_REVIEW_SETTINGS, ORIGIN_REVIEW_VERSION, ORIGIN_FIRE_SETTINGS, ORIGIN_FIRE_VERSION, VEGETATION_BURN_VERSION, ORIGIN_COLLAPSE_VERSION, HIKER_REVIEW_VERSION, EXPANDED_REVIEW_VERSION, TERRAIN_REVIEW_VERSION, TERRAIN_REVIEW_LANDFORMS, SUMMIT_REVIEW_VERSION, SUMMIT_REVIEW_LANDFORMS, LAKE_REVIEW_VERSION, MOUNTAIN_REVIEW_VERSION, MOUNTAIN_REVIEW_LANDFORMS, PROCEDURAL_REVIEW_VERSION, PROCEDURAL_REVIEW_LANDFORMS, LANDFORM_REVIEW_VERSION, LANDFORM_REVIEW_COMPOSITION, BOULDER_REVIEW_VERSION, GAEA_REVIEW_VERSION, GAEA_ORIGINALS_VERSION, ELEVATION_REVIEW_VERSION, GAEA_NEXT_VERSION, WATER_MOTION_VERSION, CASCADE_VERSION, NATURAL_WATER_VERSION, TRIBUTARY_VERSION, WATER_BODIES_VERSION, LAKE_VARIETY_VERSION, RIVER_OUTLETS_VERSION, RIVER_PLACEMENT_VERSION, GAEA_ROUTE_FORMS_VERSION, GAEA_FIT_VERSION, NATURAL_LAYOUT_VERSION, NATURAL_TREAD_VERSION, BOULDER_REVIEW_COMPOSITION, sizedSettings, isExpandedSize } from './seed.js';
import { getSafeCells } from '../mapContract.js';
import { sampleTerrainHeight } from '../terrain.js';
import { validateCampMap } from './createCampMap.js';
import { GENERATOR_SETTINGS, GENERATOR_VERSION, V15_SETTINGS, V15_VERSION, V16_SETTINGS, V16_VERSION, V17_SETTINGS, V17_VERSION, V18_SETTINGS, V18_VERSION, V19_SETTINGS, V19_VERSION, V20_SETTINGS, V20_VERSION, VALLEY_SETTINGS, VALLEY_VERSION, seedStream } from './seed.js';

const smooth = t => {
  t = Math.max(0, Math.min(1, t));
  return t * t * (3 - 2 * t);
};

function describeSite(map, site, protectedCells, travel) {
  const { x, z, radius, shoulder } = site;
  const reach = radius + shoulder;
  // Include fine triangles that straddle a logical cell boundary.
  const pad = 1 + map.width / map.elevation.surface.width * Math.SQRT2;
  const affected = [], wet = [];
  let low = Infinity, high = -Infinity;
  for (let cz = Math.floor(z - reach - pad); cz <= Math.ceil(z + reach + pad); cz++) {
    for (let cx = Math.floor(x - reach - pad); cx <= Math.ceil(x + reach + pad); cx++) {
      const distance = Math.hypot(cx + .5 - x, cz + .5 - z);
      const index = cz * map.width + cx;
      if (distance > reach + pad) continue;
      if (protectedCells.has(index)) return null;
      if (map.navigation.allowedCells[index]) affected.push(index);
      // Reserve all cells intersected by the intended water footprint, plus the
      // small fine-triangle interpolation allowance at the shoreline.
      const closest = Math.hypot(Math.max(cx - x, 0, x - cx - 1), Math.max(cz - z, 0, z - cz - 1));
      if (closest < radius + .46) wet.push(index);
    }
  }
  const surface = map.elevation.surface;
  const scale = surface.width / map.width;
  for (let iz = Math.floor((z - reach - 1)*scale); iz <= Math.ceil((z + reach + 1)*scale); iz++) {
    for (let ix = Math.floor((x - reach - 1)*scale); ix <= Math.ceil((x + reach + 1)*scale); ix++) {
      const height = surface.cornerHeights[iz * (surface.width + 1) + ix];
      low = Math.min(low, height);
      high = Math.max(high, height);
    }
  }
  if (high - low > 1.25) return null;

  const wetSet = new Set(wet);
  if (!affected.length) return { wet, bridge: null, level: low - .06, rank: high - low };
  // Bridge a single uninterrupted straight trail. A junction or a second
  // trail gets a different site, so no existing shortcut or exit is removed.
  const sameRow = affected.every(i => Math.floor(i / map.width) === Math.floor(affected[0] / map.width));
  const step = sameRow ? 1 : map.width;
  const side = sameRow ? map.width : 1;
  if (affected.length < 3 || affected.some((i, n) => i !== affected[0] + n * step
    || map.cells[i].terrain !== 'route' || map.navigation.allowedCells[i - side]
    || map.navigation.allowedCells[i + side])) return null;
  const banks = [affected[0] - step, affected.at(-1) + step];
  if (banks.some(i => wetSet.has(i) || !map.navigation.allowedCells[i] || protectedCells.has(i))
    || affected.filter(i => wetSet.has(i)).length < 2) return null;
  return { wet, bridge: { cells: affected, banks, axis: sameRow ? 'x' : 'z' }, level: low - .06,
    rank: high - low - affected.reduce((sum, i) => sum + travel[i], 0) * .035 };
}

export function addSeededWater(base, { wooden = true } = {}) {
  const random = seedStream(base.generation.seed, 'water-basins-v1');
  const protectedCells = new Set([...base.spawnCells, ...base.camps.flatMap(c => [
    ...c.clearingCells, ...c.setbackCells, ...c.connectionCells,
  ]), ...base.buildings.flatMap(b => [...b.cells, b.entrance])]);
  const travel = new Uint8Array(base.cells.length);
  const goals = getSafeCells(base), safe = new Uint8Array(base.cells.length);
  for (const spawn of base.spawnCells) {
    for (const index of findPath(base, spawn, goals, safe) ?? []) travel[index]++;
  }
  const sites = [];
  const consider = (x,z) => {
    if (x < 10 || z < 10 || x > base.width - 10 || z > base.height - 10) return;
    const site = { x, z, radius: 2.65 + random() * .8, shoulder: 1.65 };
    const candidate = describeSite(base, site, protectedCells, travel);
    if (candidate) sites.push({ ...site, ...candidate, rank: candidate.rank + random() * .2 });
  };
  // Search trail-adjacent sites first. Also consider quiet off-trail ponds
  // for seeds where the existing trail network lacks a suitable crossing.
  for (const i of base.pathNetwork.trailCells) {
    if (base.cells[i].terrain !== 'route') continue;
    const x = i % base.width + .5, z = Math.floor(i / base.width) + .5;
    consider(x + (random() - .5) * 2, z + (random() - .5) * 2);
  }
  for (let n = 0; n < 144; n++) consider(random()*base.width, random()*base.height);
  sites.sort((a,b) => Number(Boolean(b.bridge)) - Number(Boolean(a.bridge)) || a.rank - b.rank);
  const map = structuredClone(base);
  const selected = sites[0];
  map.generation = { ...map.generation, version: wooden ? V17_VERSION : V16_VERSION, settings: { ...(wooden ? V17_SETTINGS : V16_SETTINGS) } };
  // Retain a valid dry landscape if no gentle, unprotected location exists.
  if (!selected) return validateWaterMap(map);

  const { rank, bridge, wet, ...basin } = selected;
  map.water = { basin, wetCells: wet, bridges: bridge ? [bridge] : [] };
  if (bridge) map.water.trailElevation = base.elevation;
  const surface = map.elevation.surface;
  const reach = basin.radius + basin.shoulder;
  for (let iz = 0; iz <= surface.height; iz++) for (let ix = 0; ix <= surface.width; ix++) {
    const distance = Math.hypot(ix / surface.width * map.width - basin.x, iz / surface.height * map.height - basin.z);
    if (distance >= reach) continue;
    const i = iz * (surface.width + 1) + ix;
    const target = basin.level + (distance - basin.radius) * .23;
    const mix = 1 - smooth((distance - basin.radius) / basin.shoulder);
    surface.cornerHeights[i] += (target - surface.cornerHeights[i]) * mix;
  }
  // Coarse heights mirror the bed, while the fine surface remains authoritative.
  for (let z = 0; z <= map.height; z++) for (let x = 0; x <= map.width; x++)
    map.elevation.cornerHeights[z*(map.width+1)+x] = sampleTerrainHeight(map,x,z);
  for (const i of wet) map.cells[i] = { terrain: 'water', walkable: false, fuelType: 'none', surfaceCover: 'bare' };
  for (const i of bridge?.cells ?? []) map.cells[i] = { terrain: 'bridge', walkable: true, fuelType: wooden ? 'wood' : 'none', surfaceCover: 'bare' };
  return validateWaterMap(map);
}

export function validateWaterMap(map) {
  const version = map.generation.version;
  if ([EXPANDED_REVIEW_VERSION, TERRAIN_REVIEW_VERSION, SUMMIT_REVIEW_VERSION, LAKE_REVIEW_VERSION, MOUNTAIN_REVIEW_VERSION, PROCEDURAL_REVIEW_VERSION, LANDFORM_REVIEW_VERSION, BOULDER_REVIEW_VERSION, GAEA_REVIEW_VERSION, GAEA_ORIGINALS_VERSION, ELEVATION_REVIEW_VERSION, GAEA_NEXT_VERSION, WATER_MOTION_VERSION, CASCADE_VERSION, NATURAL_WATER_VERSION, TRIBUTARY_VERSION, WATER_BODIES_VERSION, LAKE_VARIETY_VERSION, RIVER_OUTLETS_VERSION, RIVER_PLACEMENT_VERSION, GAEA_ROUTE_FORMS_VERSION, GAEA_FIT_VERSION, NATURAL_LAYOUT_VERSION, NATURAL_TREAD_VERSION].includes(version) &&
    (!isExpandedSize(map) || map.camps?.length !== 2 || map.elevation?.surface?.width !== 354)) {
    throw new Error('Invalid expanded map profile');
  }
  if (version === TERRAIN_REVIEW_VERSION &&
    map.elevation.generation.composition?.version !== TERRAIN_REVIEW_LANDFORMS) {
    throw new Error('Invalid v32 terrain composition');
  }
  if ([SUMMIT_REVIEW_VERSION, LAKE_REVIEW_VERSION].includes(version) &&
    map.elevation.generation.composition?.version !== SUMMIT_REVIEW_LANDFORMS) {
    throw new Error('Invalid v33 terrain composition');
  }
  if (version === MOUNTAIN_REVIEW_VERSION && map.elevation.generation.composition?.version !== MOUNTAIN_REVIEW_LANDFORMS) {
    throw new Error('Invalid v35 terrain composition');
  }
  const wooden = version !== V16_VERSION;
  if (version === PROCEDURAL_REVIEW_VERSION && map.elevation.generation.composition?.version !== PROCEDURAL_REVIEW_LANDFORMS) {
    throw new Error('Procedural review requires its own terrain composition.');
  }
  if (version === LANDFORM_REVIEW_VERSION && map.elevation.generation.composition?.version !== LANDFORM_REVIEW_COMPOSITION) {
    throw new Error('Invalid v37 terrain composition');
  }
  if ([BOULDER_REVIEW_VERSION, GAEA_REVIEW_VERSION, GAEA_ORIGINALS_VERSION, ELEVATION_REVIEW_VERSION, GAEA_NEXT_VERSION, WATER_MOTION_VERSION, CASCADE_VERSION, NATURAL_WATER_VERSION, TRIBUTARY_VERSION, WATER_BODIES_VERSION, LAKE_VARIETY_VERSION, RIVER_OUTLETS_VERSION, RIVER_PLACEMENT_VERSION, GAEA_ROUTE_FORMS_VERSION, GAEA_FIT_VERSION, NATURAL_LAYOUT_VERSION, NATURAL_TREAD_VERSION].includes(version) && map.elevation.generation.composition?.version !== BOULDER_REVIEW_COMPOSITION) {
    throw new Error('Invalid v38 terrain composition');
  }
  const preset = { [WATER_MOTION_VERSION]: ORIGIN_FIRE_SETTINGS, [CASCADE_VERSION]: ORIGIN_FIRE_SETTINGS, [NATURAL_WATER_VERSION]: ORIGIN_FIRE_SETTINGS, [TRIBUTARY_VERSION]: ORIGIN_FIRE_SETTINGS, [WATER_BODIES_VERSION]: ORIGIN_FIRE_SETTINGS, [LAKE_VARIETY_VERSION]: ORIGIN_FIRE_SETTINGS, [RIVER_OUTLETS_VERSION]: ORIGIN_FIRE_SETTINGS, [RIVER_PLACEMENT_VERSION]: ORIGIN_FIRE_SETTINGS, [GAEA_ROUTE_FORMS_VERSION]: ORIGIN_FIRE_SETTINGS, [GAEA_FIT_VERSION]: ORIGIN_FIRE_SETTINGS, [NATURAL_LAYOUT_VERSION]: ORIGIN_FIRE_SETTINGS, [NATURAL_TREAD_VERSION]: ORIGIN_FIRE_SETTINGS, [GAEA_NEXT_VERSION]: ORIGIN_FIRE_SETTINGS, [ELEVATION_REVIEW_VERSION]: ORIGIN_FIRE_SETTINGS, [GAEA_ORIGINALS_VERSION]: ORIGIN_FIRE_SETTINGS, [GAEA_REVIEW_VERSION]: ORIGIN_FIRE_SETTINGS, [BOULDER_REVIEW_VERSION]: ORIGIN_FIRE_SETTINGS, [LANDFORM_REVIEW_VERSION]: ORIGIN_FIRE_SETTINGS, [PROCEDURAL_REVIEW_VERSION]: ORIGIN_FIRE_SETTINGS, [MOUNTAIN_REVIEW_VERSION]: ORIGIN_FIRE_SETTINGS, [LAKE_REVIEW_VERSION]: ORIGIN_FIRE_SETTINGS, [SUMMIT_REVIEW_VERSION]: ORIGIN_FIRE_SETTINGS, [TERRAIN_REVIEW_VERSION]: ORIGIN_FIRE_SETTINGS, [EXPANDED_REVIEW_VERSION]: ORIGIN_FIRE_SETTINGS, [HIKER_REVIEW_VERSION]: ORIGIN_FIRE_SETTINGS, [ORIGIN_COLLAPSE_VERSION]: ORIGIN_FIRE_SETTINGS, [VEGETATION_BURN_VERSION]: ORIGIN_FIRE_SETTINGS, [ORIGIN_FIRE_VERSION]: ORIGIN_FIRE_SETTINGS, [ORIGIN_REVIEW_VERSION]: ORIGIN_REVIEW_SETTINGS, [FORMATION_REVIEW_VERSION]: FORMATION_REVIEW_SETTINGS, [ROCK_REVIEW_VERSION]: ROCK_REVIEW_SETTINGS, [TREAD_REVIEW_VERSION]: TREAD_REVIEW_SETTINGS, [VALLEY_VERSION]: VALLEY_SETTINGS, [GENERATOR_VERSION]: GENERATOR_SETTINGS, [V20_VERSION]: V20_SETTINGS,
    [V19_VERSION]: V19_SETTINGS, [V18_VERSION]: V18_SETTINGS, [V17_VERSION]: V17_SETTINGS, [V16_VERSION]: V16_SETTINGS }[version];
  if (!preset || Object.entries(sizedSettings(preset, map))
    .some(([key,value]) => map.generation.settings[key] !== value)) throw new Error('Invalid water profile');
  const water = map.water;
  const deck = new Set(water?.bridges.flatMap(b => b.cells) ?? []);
  const wet = new Set(water?.wetCells ?? []);
  const preserved = new Set([...map.spawnCells, ...map.buildings.flatMap(b => [...b.cells, b.entrance]),
    ...map.camps.flatMap(c => [...c.clearingCells, ...c.setbackCells, ...c.connectionCells])]);
  for (const [i, cell] of map.cells.entries()) {
    if (deck.has(i) || wet.has(i)) {
      const crossing = deck.has(i);
      if (preserved.has(i) || cell.terrain !== (crossing ? 'bridge' : 'water') || cell.fuelType !== (crossing && wooden ? 'wood' : 'none')
        || cell.walkable !== crossing || map.navigation.allowedCells[i] !== crossing) throw new Error('Invalid water reservation');
    } else if (cell.terrain === 'water' || cell.terrain === 'bridge') throw new Error('Undeclared water or bridge');
  }
  for (const bridge of water?.bridges ?? []) {
    const step = bridge.axis === 'x' ? 1 : map.width;
    const run = [bridge.banks[0], ...bridge.cells, bridge.banks[1]];
    if (!water.trailElevation || run.some((i,n) => !map.navigation.allowedCells[i] || (n && i !== run[n-1] + step))
      || bridge.banks.some(i => deck.has(i) || wet.has(i))
      || !bridge.cells.some(i => wet.has(i))) throw new Error('Invalid bridge approaches');
  }
  // Deck faces are exact clips of the original terrain triangles. Dry trail
  // faces and banks are outside the graded footprint and use the actual bed.
  validateCampMap({ ...map, generation: { ...map.generation, version: V15_VERSION, settings: sizedSettings(V15_SETTINGS, map) } });
  return map;
}
