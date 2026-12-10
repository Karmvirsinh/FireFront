import { sampleTerrainHeight } from '../world/terrain.js';
import { WOOD_CONTACT_HEIGHT } from './bridgeFireContacts.js';

export const ORIGIN_BURN_SECONDS = 6;
const vegetation = new Set(['grass', 'brush', 'forest']);

// The porch/front is recessed. Only side walls and rear walls meet the
// perimeter. The ranger annex starts behind the front row on its right.
export function originFireEdges(map, building) {
  const footprint = new Set(building.cells), edges = [];
  const { dx, dz, baseY, modular } = building;
  for (const cell of footprint) {
    const x = cell % map.width, z = Math.floor(cell / map.width);
    const depth = (x + .5 - modular.threshold.x) * dx + (z + .5 - modular.threshold.z) * dz;
    for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (sx * dx + sz * dz < 0) continue;
      if (depth < 1 && modular.design === 'ranger' && sx * dz - sz * dx > 0) continue;
      if (x + sx < 0 || x + sx >= map.width || z + sz < 0 || z + sz >= map.height) continue;
      const source = (z + sz) * map.width + x + sx;
      if (footprint.has(source) || !vegetation.has(map.cells[source].fuelType)) continue;
      const meets = [-.3, 0, .3].some(offset =>
        Math.abs(sampleTerrainHeight(map, x + .5 + sx * .5 + sz * offset,
          z + .5 + sz * .5 - sx * offset) - baseY) <= WOOD_CONTACT_HEIGHT);
      if (!meets) continue;
      const fromVegetation = sx < 0 ? 'west' : sx > 0 ? 'east' : sz < 0 ? 'north' : 'south';
      const fromStructure = sx < 0 ? 'east' : sx > 0 ? 'west' : sz < 0 ? 'south' : 'north';
      edges.push({ source, fromVegetation, fromStructure });
    }
  }
  return edges;
}

export function createOriginFire(map, config) {
  const origins = (map.buildings ?? []).filter(b => b.burnableOrigin).map(building => ({
    building, edges: originFireEdges(map, building), phase: 'intact', exposure: 0, age: 0,
    interiorLethal: false,
  }));
  const exterior = new Map();
  const owners = new Map();
  for (const origin of origins) {
    for (const cell of origin.building.cells) owners.set(cell, origin.building.id);
    for (const { source, fromStructure } of origin.edges) {
      if (!exterior.has(source)) exterior.set(source, []);
      exterior.get(source).push({ origin, fromStructure });
    }
  }
  const active = new Set();
  function begin() {
    active.clear();
    // Preserve the v28 ground-to-wall spread window. The longer structural
    // burn still shows flames and remains dangerous on contact.
    for (const origin of origins) if (origin.phase === 'burning' && origin.age < ORIGIN_BURN_SECONDS - 1e-9)
      active.add(origin);
  }
  function advance(burning, weights, cells, dirty) {
    for (const origin of origins) {
      if (origin.phase === 'collapsed') continue;
      const timing = origin.building.fireTiming;
      if (origin.phase === 'burning') {
        origin.age += config.stepSeconds;
        const collapse = origin.age + 1e-9 >= (timing?.collapse ?? ORIGIN_BURN_SECONDS);
        const cutoff = timing && !origin.interiorLethal && origin.age + 1e-9 >= timing.interior;
        if (!collapse && !cutoff) continue;
        if (cutoff) origin.interiorLethal = true;
        if (collapse) origin.phase = 'collapsed';
      } else {
        const rate = origin.edges.reduce((sum, edge) => sum + (burning[edge.source] ? weights[edge.fromVegetation] : 0), 0);
        origin.exposure = rate ? origin.exposure + rate * config.exposurePerNeighborPerSecond * config.stepSeconds : 0;
        if (origin.exposure + 1e-9 < config.ignitionExposure) continue;
        origin.phase = 'burning';
        origin.age = 0;
      }
      for (const index of origin.building.cells) {
        const collapse = origin.phase === 'collapsed';
        cells[index].state = collapse ? 'burned-hot' : 'burning';
        cells[index].persistentHeat = collapse;
        if (timing) cells[index].originInteriorLethal = origin.interiorLethal;
        dirty.add(index);
      }
    }
  }
  return {
    owners, begin, advance,
    exposure(index, weights) {
      return exterior.get(index)?.reduce((sum, edge) =>
        sum + (active.has(edge.origin) ? weights[edge.fromStructure] : 0), 0) ?? 0;
    },
    reset() {
      active.clear();
      for (const origin of origins) {
        origin.phase = 'intact';
        origin.exposure = origin.age = 0;
        origin.interiorLethal = false;
      }
    },
  };
}
