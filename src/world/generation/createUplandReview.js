import { createV60Review } from './createCascadeReview.js';
import { loadV46GaeaTerrain } from './createTreadReview.js';
import { GAEA_ROUTE_CATALOG } from './gaeaTerrainFit.js';
import { ORIGINAL_LANDFORMS } from './gaeaOriginals.js';
import { GAEA_V42_FORMS } from './gaeaV42.js';

// Only the ten original, attributed exports cleared for this educational release.
const publicCatalog = GAEA_ROUTE_CATALOG.filter(({id}) =>
  Object.hasOwn(ORIGINAL_LANDFORMS,id) || Object.hasOwn(GAEA_V42_FORMS,id));
import { normalizeSeed, UPLAND_REVIEW_PROFILE } from './seed.js';
import { surveyWaterDrops } from './surveyWaterDrops.js';
import { wantsUpland } from './uplandTerrain.js';

export function loadV61Terrain(value, read) {
  const seed = normalizeSeed(value);
  return wantsUpland(seed)
    ? { seed, uplandCandidate: true, selection: { winner: null, uplandFamily: true } }
    : loadV46GaeaTerrain(seed, read, publicCatalog);
}

export function createV61Review(seed, prepared) {
  const map = createV60Review(seed, prepared);
  return {
    ...map,
    generation: { ...map.generation, reviewProfile: UPLAND_REVIEW_PROFILE },
    rendering: { ...map.rendering, waterfallSheets: true, waterDrops: surveyWaterDrops(map, { ledges: true }) },
  };
}
