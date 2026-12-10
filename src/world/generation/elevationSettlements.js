import { sampleTerrainHeight } from '../terrain.js';
import { uplandLevels } from './uplandTerrain.js';
import { seedStream } from './seed.js';

export function elevationSettlementProfile(map) {
  const terrain = map.elevation.generation;
  const upland = terrain.composition.upland;
  if (upland) return uplandSettlementProfile(map, upland);
  if (terrain.composition.gentle || terrain.relief < 3.6) return null;
  const random = seedStream(map.generation.seed, 'elevation-evacuation-v41');
  if (random() >= .72) return null;
  const mode = ['descent', 'ascent', 'pass'][Math.floor(random() * 3)];
  const draw = random();
  const ridge = terrain.composition.raised.find(form=>form.type==='ridge');
  const facing = mode === 'pass' && ridge ? ridge.angle + Math.PI * (draw < .5 ? .5 : 1.5) : draw * 2 * Math.PI;
  return { mode, facing, siteAllowed: () => true,
    rank(site, index, selected, originCount, defaultRank) {
      const height = site.baseY;
      const primary = selected[0];
      const firstCamp = index === originCount;
      if (index === 0) {
        if (mode === 'descent') return height * 29 + defaultRank * .26;
        if (mode === 'ascent') return -height * 24 + defaultRank * .3;
        return defaultRank * .7 - height * 7 + projection(site, facing) * 1.1;
      }
      if (index < originCount) return defaultRank + (mode === 'descent' ? height * 7 : 0);
      if (mode === 'pass') {
        return defaultRank * .44 - Math.abs(height - primary.baseY) * 15
          - projection(site, facing) * (firstCamp ? 1.25 : .65);
      }
      if (mode === 'ascent') return height * (firstCamp ? 26 : 13) + defaultRank * .32;
      // Prefer a reachable middle shelf for the first camp and a lower refuge
      // for the second. Both still need the same wide, gentle clearing.
      const preferred = primary.baseY - (firstCamp ? 2.2 : 4.3);
      return defaultRank * .32 - Math.abs(height - preferred) * 24;
    },
  };
}

function uplandSettlementProfile(map, upland) {
  const tiers = new Map();
  const tier = site => {
    if (!tiers.has(site)) tiers.set(site, uplandLevels(upland,
      (site.x + .5 - map.width / 2) * map.cellSize, (site.z + .5 - map.height / 2) * map.cellSize));
    return tiers.get(site);
  };
  const random = seedStream(map.generation.seed, 'upland-sites-v61');
  const firstCampOnShelf = random() < .72;
  return { mode: 'descent', siteAllowed: () => true,
    rank(site, index, selected, originCount, defaultRank) {
      const { upper, middle } = tier(site);
      if (index === 0) return upper * 190 + site.baseY * 8 + defaultRank * .27;
      if (index < originCount) return defaultRank + upper * 12;
      const shelf = index === originCount && firstCampOnShelf;
      return defaultRank * .52 + (shelf ? middle * 84 - upper * 110 : -middle * 79 - upper * 85);
    },
  };
}

function projection(point, direction) {
  return point.x * Math.cos(direction) + point.z * Math.sin(direction);
}

export function campElevationPenalty(map, target, x, z) {
  if (!map.generation.elevationJourney) return 0;
  const y = sampleTerrainHeight(map, x + .5, z + .5);
  return 20 * Math.abs(target.baseY - y);
}
