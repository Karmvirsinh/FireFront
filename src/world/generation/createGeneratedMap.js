import {addSeededRiver} from './addSeededRiver.js';
import {addSeededWater} from './addSeededWater.js';
import {addTerrainWater} from './addTerrainWater.js';
import {createCampMap,validateCampMap} from './createCampMap.js';
import {createSettlementMap,validateSettlementMap} from './createSettlementMap.js';
import { buildTerrainCandidate, buildTerrainCandidateV8, buildTerrainCandidateV9, buildTerrainCandidateV10, buildTerrainCandidateV11 } from './buildTerrainCandidate.js';
import { createTerrainStructure } from './createTerrainStructure.js';
import { createForestVegetation } from './createForestVegetation.js';
import { createTerrainV1 } from './createTerrainV1.js';
import { normalizeSeed, seedStream, V12_SETTINGS as GENERATOR_SETTINGS, EXPANDED_TERRAIN_SETTINGS, TERRAIN_REVIEW_SETTINGS, SUMMIT_REVIEW_SETTINGS, MOUNTAIN_REVIEW_SETTINGS, V8_SETTINGS, V9_SETTINGS, V10_SETTINGS, V11_SETTINGS, V5_SETTINGS, V5_VERSION, V6_SETTINGS, V6_VERSION, V7_SETTINGS, V7_VERSION } from './seed.js';
import { placeEndpoints } from './placeEndpoints.js';
import { createPathNetwork } from './createPathNetwork.js';
import { createVegetation } from './createVegetation.js';
import { validateGeneratedMap } from './validateGeneratedMap.js';
import { createTerrain } from './createTerrain.js';
import { elevationSettlementProfile } from './elevationSettlements.js';

// Explicit candidate construction also lets regressions replay a previously
// selected attempt when improved validation accepts an earlier one. Install only
// through createGeneratedMap / validateGeneratedMap.
export function buildCandidate(seed, attempt, settings = V7_SETTINGS) {
  const endpoints = placeEndpoints(settings, seedStream(seed, 'endpoints'));
  const network = createPathNetwork(endpoints, settings, seedStream(seed, 'paths', attempt));
  const cells = settings.vegetationVersion ? createForestVegetation(settings, seedStream(seed,'forest-regions-v2'), seedStream(seed,'rocks'))
    : createVegetation(settings, seedStream(seed, 'vegetation'), seedStream(seed, 'rocks'));
  for (const index of network.cells) cells[index] = { terrain: 'route', fuelType: 'none', walkable: true };
  for (const [name, zone] of Object.entries(endpoints.zones)) {
    for (let z = zone.z0; z <= zone.z1; z += 1) for (let x = zone.x0; x <= zone.x1; x += 1) {
      cells[z * settings.width + x] = { terrain: name === 'start' ? 'start' : 'safe', fuelType: 'none', walkable: true };
    }
  }
  return { width: settings.width, height: settings.height, cellSize: settings.cellSize,
    ...endpoints, cells, name: `Seed ${seed}`,
    generation: { seed, version: settings === V5_SETTINGS ? V5_VERSION : settings === V6_SETTINGS ? V6_VERSION : V7_VERSION, settings: { ...settings }, attempt },
    pathNetwork: { widthCells: settings.pathWidth, nodes: network.nodes, centerlines: network.centerlines, connections: network.connections, trailCells: [...network.cells].sort((a, b) => a - b) },
    navigation: { mode: 'path-first', allowedCells: cells.map((cell) => ['route', 'start', 'safe'].includes(cell.terrain)) },
    rendering: { ...(settings.canopyVersion ? {canopyVersion:settings.canopyVersion,canopySeed:seed} : {}), compactEndpoints: true, terrainColors: { route: 0x806247, clearing: 0xc4b38b }, labels: [
      { text: 'START', x: endpoints.start.x, z: endpoints.zones.start.z1 + 1.5, width: 2.7 },
      { text: 'SAFE', x: endpoints.safeZone.x, z: endpoints.zones.safe.z1 + 1.5, width: 2.7 },
    ] } };
}

const settingsCandidate = (seed, attempt) => buildTerrainCandidate(seed, attempt);

// Bounded deterministic retries; caller installs only the validated result.
// The candidate seam permits controlled failure/retry tests, not a UI setting.
function generateProfile(value, candidateFactory = settingsCandidate, settings = GENERATOR_SETTINGS, terrainFactory = settings === V5_SETTINGS ? createTerrainV1 : settings === V6_SETTINGS ? createTerrain : createTerrainStructure) {
  const seed = normalizeSeed(value);
  // Reuse read-only terrain/routing across network attempts in this call only.
  // No global cache, retained old maps or cross-regeneration ownership.
  if(candidateFactory===settingsCandidate){const cache=new Map();candidateFactory=(seed,attempt)=>buildTerrainCandidate(seed,attempt,settings,cache);}
  let selected;
  for (let attempt = 0; attempt < (settings.maxAttempts ?? 4); attempt += 1) {
    try {
      const map = validateGeneratedMap(candidateFactory(seed, attempt));
      if (map.generation.seed !== seed || map.generation.attempt !== attempt) throw new Error('Candidate identity mismatch.');
      selected = map;
      break;
    }
    catch (error) { if (attempt === (settings.maxAttempts ?? 4)-1) throw new Error(`Could not generate seed ${seed} after ${settings.maxAttempts ?? 4} attempts. Current map retained.`, { cause: error }); }
  }
  // Historical layout-first profiles attach terrain only after horizontal selection.
  // Terrain-first candidates already carry their validated authoritative surface.
  return selected.elevation ? selected : { ...selected, elevation: terrainFactory(selected, seed) };
}

// Explicit historical profile: never reconstruct old scenarios with current rules.
export const buildV5Candidate = (seed, attempt) => buildCandidate(seed, attempt, V5_SETTINGS);
export const createGeneratedMapV5 = (value, factory = buildV5Candidate) => generateProfile(value, factory, V5_SETTINGS);

export const buildV6Candidate = (seed, attempt) => buildCandidate(seed, attempt, V6_SETTINGS);
export const createGeneratedMapV6 = (value, factory = buildV6Candidate) => generateProfile(value, factory, V6_SETTINGS);

// Frozen pre-structure v7 terrain, for exact forest-checkpoint comparisons.
export const createGeneratedMapV7Baseline = value => generateProfile(value, buildCandidate, V7_SETTINGS, createTerrain);
export const createGeneratedMapV7 = value => generateProfile(value, buildCandidate, V7_SETTINGS, createTerrainStructure);

// Exact terrain-first alpha profile, including original terrain and named streams.
export const createGeneratedMapV8 = value => generateProfile(value, buildTerrainCandidateV8, V8_SETTINGS);

export const createGeneratedMapV9=value=>generateProfile(value,buildTerrainCandidateV9,V9_SETTINGS);

export const createGeneratedMapV10=(value,factory=buildTerrainCandidateV10)=>generateProfile(value,factory,V10_SETTINGS);

export const createGeneratedMapV11=(value,factory=buildTerrainCandidateV11)=>generateProfile(value,factory,V11_SETTINGS);


// Explicit historical v12 replay; normal environments add validated settlements.
export const createGeneratedMapV12=value=>generateProfile(value);
function generateSettlements(value,legacy=false,withBase=false,createBase=createGeneratedMapV12,preferElevation=false){
  const base=createBase(value),profile=preferElevation ? elevationSettlementProfile(base) : undefined;
  let cause;
  for(let attempt=0;attempt<8;attempt++)try{const map=validateSettlementMap(createSettlementMap(base,attempt,{legacy,profile}));return withBase?{map,base}:map;}catch(error){cause=error;}
  throw new Error(`Could not place connected settlements for seed ${base.generation.seed}. Current map retained.`,{cause});
}
export const createGeneratedMapV13=value=>generateSettlements(value,true);
export const createGeneratedMapV14=value=>generateSettlements(value);
function generateCamps(value,createBase,preferElevation=false){
 const {map,base}=generateSettlements(value,false,true,createBase,preferElevation),cache={};let cause;
 for(let attempt=0;attempt<8;attempt++)try{return validateCampMap(createCampMap(map,base,attempt,cache));}catch(error){cause=error;}
 throw new Error(`Could not reserve gentle camps for seed ${map.generation.seed}. Current map retained.`,{cause});
}

export const createGeneratedMapV15 = value => generateCamps(value);
export const createGeneratedMapV16 = value => addSeededWater(createGeneratedMapV15(value), { wooden:false });
export const createGeneratedMapV17 = value => addSeededWater(createGeneratedMapV15(value));
export const createGeneratedMapV18 = value => addSeededRiver(createGeneratedMapV15(value), { legacy:true });
export const createGeneratedMapV19 = value => addSeededRiver(createGeneratedMapV15(value), { woodenApproaches:false });
export const createGeneratedMapV20 = value => addSeededRiver(createGeneratedMapV15(value));
export const createGeneratedMap = value => addTerrainWater(createGeneratedMapV15(value));

// Same settlement, terrain routing and waterways, evaluated at the larger extent.
const createExpandedTerrain = value => generateProfile(value,settingsCandidate,EXPANDED_TERRAIN_SETTINGS);
const createTerrainReviewBase = value => generateProfile(value,settingsCandidate,TERRAIN_REVIEW_SETTINGS);
export const createExpandedWaterways = value => addTerrainWater(generateCamps(value,createExpandedTerrain));
export const createTerrainReviewWaterways = value => addTerrainWater(generateCamps(value,createTerrainReviewBase));
export function createSummitReviewWaterways(value, samples, options, settings = SUMMIT_REVIEW_SETTINGS, gaeaAsset = null, preferElevation = false) {
  const createBase = seed => {
    const cache = new Map();
    const candidate = (seed, attempt) => buildTerrainCandidate(seed, attempt, settings, cache, samples, gaeaAsset);
    return generateProfile(seed, candidate, settings);
  };
  return addTerrainWater(generateCamps(value, createBase, preferElevation), options);
}
