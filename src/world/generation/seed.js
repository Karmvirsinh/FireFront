import alea from 'alea';

export const V16_VERSION='forest-water-v16';
export const V17_VERSION='forest-wooden-crossings-v17';
export const V18_VERSION='forest-rivers-v18';
export const V19_VERSION='forest-rivers-v19';
export const V20_VERSION='forest-rivers-v20';
export const GENERATOR_VERSION='forest-waterways-v21';
export const VALLEY_VERSION = 'terraced-valley-v22';
export const TREAD_REVIEW_VERSION = 'waterways-tread-v23';
export const ROCK_REVIEW_VERSION = 'waterways-rocks-v24';
export const FORMATION_REVIEW_VERSION = 'waterways-outcrops-v25';
export const ORIGIN_REVIEW_VERSION = 'waterways-origins-v26';
export const ORIGIN_FIRE_VERSION = 'waterways-origin-fire-v27';
export const VEGETATION_BURN_VERSION = 'waterways-vegetation-burn-v28';
export const ORIGIN_COLLAPSE_VERSION = 'waterways-origin-collapse-v29';
export const HIKER_REVIEW_VERSION = 'waterways-hiker-response-v30';
export const EXPANDED_REVIEW_VERSION = 'waterways-expanse-v31';
export const TERRAIN_REVIEW_VERSION = 'waterways-terrain-v32';
export const TERRAIN_REVIEW_LANDFORMS = 'expanded-landforms-v1';
export const SUMMIT_REVIEW_VERSION = 'waterways-summits-v33';
export const LAKE_REVIEW_VERSION = 'waterways-lakes-v34';
export const BOULDER_REVIEW_VERSION = 'waterways-boulders-v38';
export const GAEA_REVIEW_VERSION = 'waterways-gaea-v39';
export const VEGETATION_WIND_PROFILE = 'waterways-wind-v56';
export const WATER_MOTION_VERSION = 'waterways-motion-v55';
export const CASCADE_VERSION = 'waterways-cascades-v54';
export const NATURAL_WATER_VERSION = 'waterways-natural-water-v52';
export const TRIBUTARY_VERSION = 'waterways-tributaries-v51';
export const WATER_BODIES_VERSION = 'waterways-water-bodies-v50';
export const LAKE_VARIETY_VERSION = 'waterways-lake-variety-v49';
export const RIVER_OUTLETS_VERSION = 'waterways-river-outlets-v48';
export const RIVER_PLACEMENT_VERSION = 'waterways-river-placement-v47';
export const GAEA_ROUTE_FORMS_VERSION = 'waterways-gaea-routes-v46';
export const GAEA_FIT_VERSION = 'waterways-gaea-fit-v45';
export const NATURAL_LAYOUT_VERSION = 'waterways-natural-layout-v44';
export const NATURAL_TREAD_VERSION = 'waterways-natural-tread-v43';
export const GAEA_NEXT_VERSION = 'waterways-gaea-v42';
export const ELEVATION_REVIEW_VERSION = 'waterways-elevation-v41';
export const GAEA_ORIGINALS_VERSION = 'waterways-gaea-originals-v40';
export const BOULDER_REVIEW_COMPOSITION = 'expanded-procedural-landforms-v3';
export const LANDFORM_REVIEW_VERSION = 'waterways-landforms-v37';
export const LANDFORM_REVIEW_COMPOSITION = 'expanded-procedural-landforms-v2';
export const PROCEDURAL_REVIEW_VERSION = 'waterways-procedural-v36';
export const PROCEDURAL_REVIEW_LANDFORMS = 'expanded-procedural-landforms-v1';
export const MOUNTAIN_REVIEW_VERSION = 'waterways-mountains-v35';
export const MOUNTAIN_REVIEW_LANDFORMS = 'expanded-mountain-shelves-v1';
export const SUMMIT_REVIEW_LANDFORMS = 'expanded-summits-v1';
export const V15_VERSION='forest-camps-v15';
export const V14_VERSION='forest-settlements-v14';
export const V13_VERSION='forest-settlements-v13';
export const V12_VERSION='forest-woodland-v12';
export const V11_VERSION='forest-composition-v11';
export const V10_VERSION='forest-composition-v10';
export const V9_VERSION = 'forest-composition-v9';
export const V8_VERSION = 'forest-environment-v8';
export const V7_VERSION = 'forest-environment-v7';
export const V6_VERSION = 'forest-network-v6';
export const V5_VERSION = 'forest-network-v5';
export const V5_SETTINGS = Object.freeze({ width: 64, height: 64, cellSize: 0.5,
  population: 20, pathWidth: 1, noiseScale: 0.075, randomStreamVersion: 'forest-paths-v1',
  clearingThreshold: -0.45, grassThreshold: -0.05, brushThreshold: 0.35,
  rockScale: 0.13, rockThreshold: 0.68, nodeMin: 6, nodeMax: 9, nodeSpacing: 11, maxLoopConnections: 2, loopProbability: 0.45 });

export const V6_SETTINGS = Object.freeze({ ...V5_SETTINGS, width:104, height:104,
  nodeMin:14,nodeMax:18,nodeSpacing:15,nodeMargin:10,minNetworkSpan:58,
  maxCarvedCells:650, endpointRadiusMin:35,endpointRadiusRange:6,minEndpointSeparation:56,
  maxAttempts:16 });

export const V7_SETTINGS = Object.freeze({ ...V6_SETTINGS, vegetationVersion:'forest-regions-v2', canopyVersion:'woodland-v2' });

export const V8_SETTINGS = Object.freeze({ ...V7_SETTINGS, terrainFirst:true, maxAttempts:32 });
export const V9_SETTINGS = Object.freeze({ ...V8_SETTINGS, terrainVersion:'simulator-composition-v1', canopyVersion:'woodland-v3', maxAttempts:96 });
export const V10_SETTINGS=Object.freeze({...V9_SETTINGS,terrainVersion:'simulator-composition-v2'});
export const V11_SETTINGS=Object.freeze({...V10_SETTINGS,surfaceFuelVersion:'landform-cover-v1'});
export const V12_SETTINGS=Object.freeze({...V11_SETTINGS,terrainVersion:'simulator-continuous-surface-v3',surfaceCorners:257,woodlandArtwork:'kenney-woodland-v1'});

export const V13_SETTINGS=Object.freeze({...V12_SETTINGS,settlements:'connected-buildings-v1'});
export const V14_SETTINGS=Object.freeze({...V13_SETTINGS,endpointCounts:'origins-at-least-safe-v1'});
export const V15_SETTINGS=Object.freeze({...V14_SETTINGS,camps:'radial-camps-v1'});
export const V16_SETTINGS=Object.freeze({...V15_SETTINGS,water:'terrain-basins-v1'});
export const V17_SETTINGS=Object.freeze({...V16_SETTINGS,bridges:'wooden-sections-v1'});
export const V18_SETTINGS=Object.freeze({...V17_SETTINGS,rivers:'lowland-outlets-v1'});
export const V19_SETTINGS=Object.freeze({...V18_SETTINGS,rivers:'lowland-outlets-v2'});
export const V20_SETTINGS=Object.freeze({...V19_SETTINGS,bridgeApproaches:'vegetation-contact-v1'});
export const GENERATOR_SETTINGS=Object.freeze({...V20_SETTINGS,water:'terrain-basins-v2',rivers:'lowland-waterways-v3'});
export const VALLEY_SETTINGS = Object.freeze({ ...GENERATOR_SETTINGS,
  terrainVersion: 'terraced-valley-v1', trails: 'continuous-tread-v1', settlements: 'shelf-sites-v1', maxAttempts: 10 });
export const TREAD_REVIEW_SETTINGS = Object.freeze({ ...GENERATOR_SETTINGS, trails: 'joined-tread-v1' });
export const ROCK_REVIEW_SETTINGS = Object.freeze({ ...TREAD_REVIEW_SETTINGS, rocks: 'terrain-contact-v1' });
export const FORMATION_REVIEW_SETTINGS = Object.freeze({ ...ROCK_REVIEW_SETTINGS, rocks: 'terrain-formations-v1' });
export const ORIGIN_REVIEW_SETTINGS = Object.freeze({ ...FORMATION_REVIEW_SETTINGS, origins: 'modular-origins-v1' });
export const ORIGIN_FIRE_SETTINGS = Object.freeze({ ...ORIGIN_REVIEW_SETTINGS, originFire: 'shared-wall-contact-v1' });

const EXPANSION = Object.freeze({
  width: 144, height: 144, surfaceCorners: 355, extraLandforms: 3,
  nodeMin: 21, nodeMax: 25, minNetworkSpan: 105, maxCarvedCells: 1100,
  endpointRadiusMin: 51, endpointRadiusRange: 8, minEndpointSeparation: 77,
  maxLoopConnections: 3,
});
export const EXPANDED_TERRAIN_SETTINGS = Object.freeze({ ...V12_SETTINGS, ...EXPANSION });
const TERRAIN_REVIEW = Object.freeze({ terrainVersion: TERRAIN_REVIEW_LANDFORMS, maxTreeLink: 43 });
export const TERRAIN_REVIEW_SETTINGS = Object.freeze({ ...EXPANDED_TERRAIN_SETTINGS, ...TERRAIN_REVIEW });
const SUMMIT_REVIEW = Object.freeze({ ...TERRAIN_REVIEW, terrainVersion: SUMMIT_REVIEW_LANDFORMS });
export const SUMMIT_REVIEW_SETTINGS = Object.freeze({ ...EXPANDED_TERRAIN_SETTINGS, ...SUMMIT_REVIEW });
const MOUNTAIN_REVIEW = Object.freeze({ ...SUMMIT_REVIEW, terrainVersion: MOUNTAIN_REVIEW_LANDFORMS });
export const MOUNTAIN_REVIEW_SETTINGS = Object.freeze({ ...EXPANDED_TERRAIN_SETTINGS, ...MOUNTAIN_REVIEW });

const PROCEDURAL_REVIEW = Object.freeze({
  terrainVersion: PROCEDURAL_REVIEW_LANDFORMS, extraLandforms: 0,
  nodeMin: 16, nodeMax: 20, minNetworkSpan: 96, maxTreeLink: 49,
  adaptableNetwork: true,
});
export const PROCEDURAL_REVIEW_SETTINGS = Object.freeze({ ...EXPANDED_TERRAIN_SETTINGS, ...PROCEDURAL_REVIEW });

const LANDFORM_REVIEW = Object.freeze({ ...PROCEDURAL_REVIEW, terrainVersion: LANDFORM_REVIEW_COMPOSITION });
export const LANDFORM_REVIEW_SETTINGS = Object.freeze({ ...EXPANDED_TERRAIN_SETTINGS, ...LANDFORM_REVIEW });

const BOULDER_REVIEW = Object.freeze({ ...LANDFORM_REVIEW, terrainVersion: BOULDER_REVIEW_COMPOSITION });
export const BOULDER_REVIEW_SETTINGS = Object.freeze({ ...EXPANDED_TERRAIN_SETTINGS, ...BOULDER_REVIEW });

export const isExpandedSize = map => map.width === EXPANSION.width && map.height === EXPANSION.height;

// Carry the expanded dimensions and terrain identity through each assembly stage.
export function sizedSettings(settings, map) {
  if (!isExpandedSize(map)) return settings;
  const version = map.elevation?.generation?.composition?.version;
  const review = version === BOULDER_REVIEW_COMPOSITION ? BOULDER_REVIEW
    : version === LANDFORM_REVIEW_COMPOSITION ? LANDFORM_REVIEW
    : version === PROCEDURAL_REVIEW_LANDFORMS ? PROCEDURAL_REVIEW
    : version === MOUNTAIN_REVIEW_LANDFORMS ? MOUNTAIN_REVIEW
    : version === SUMMIT_REVIEW_LANDFORMS ? SUMMIT_REVIEW
    : version === TERRAIN_REVIEW_LANDFORMS ? TERRAIN_REVIEW : null;
  return { ...settings, ...EXPANSION, ...review };
}

// Decimal spelling only: no rounding, wrapping, exponent notation or random fallback.
export function normalizeSeed(value) {
  const text = String(value).trim();
  if (!/^\d+$/.test(text)) throw new Error('Seed must be a whole decimal number from 0 to 4294967295.');
  const seed = Number(text);
  if (!Number.isSafeInteger(seed) || seed < 0 || seed > 4294967295) {
    throw new Error('Seed must be a whole decimal number from 0 to 4294967295.');
  }
  return seed;
}

export function seedStream(seed, component, attempt = 0) {
  return alea(`${GENERATOR_SETTINGS.randomStreamVersion}:${seed}:${attempt}:${component}`);
}

export const FIELD_VEGETATION_PROFILE = 'waterways-fields-v57';

export const AGENT_EXPERIENCE_PROFILE = 'waterways-agent-experience-v65';
export const FIRE_SURVIVAL_PROFILE = 'waterways-fire-survival-v64';
export const SHELTER_REVIEW_PROFILE = 'waterways-shelters-v63';
export const EVACUATION_REVIEW_PROFILE = 'waterways-evacuation-v62';
export const UPLAND_REVIEW_PROFILE = 'waterways-uplands-v61';
export const WATER_VISUAL_PROFILE = 'waterways-motion-v60';
export const FIRE_ATMOSPHERE_PROFILE = 'waterways-fire-v58';
