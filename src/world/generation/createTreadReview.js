import { prepareTerrainFitReview, selectOriginalGaeaSite, selectV42GaeaSite } from './createFineComposedTerrain.js';
import { GAEA_BATCH, gaeaAssetPath, readGaeaAsset } from './gaeaBatch.js';
import { GAEA_ROUTE_CATALOG, GAEA_ROUTE_FORMS } from './gaeaTerrainFit.js';
import { createNoise2D } from 'simplex-noise';
import { ORIGINAL_LANDFORMS } from './gaeaOriginals.js';
import { neighbors } from '../../agents/findPath.js';
import { normalizeSeed, seedStream, TREAD_REVIEW_SETTINGS, TREAD_REVIEW_VERSION, ROCK_REVIEW_SETTINGS, ROCK_REVIEW_VERSION,
  FORMATION_REVIEW_SETTINGS, FORMATION_REVIEW_VERSION, ORIGIN_REVIEW_SETTINGS, ORIGIN_REVIEW_VERSION,
  ORIGIN_FIRE_SETTINGS, ORIGIN_FIRE_VERSION, VEGETATION_BURN_VERSION, ORIGIN_COLLAPSE_VERSION, HIKER_REVIEW_VERSION, EXPANDED_REVIEW_VERSION, TERRAIN_REVIEW_VERSION, SUMMIT_REVIEW_VERSION, LAKE_REVIEW_VERSION, MOUNTAIN_REVIEW_VERSION, MOUNTAIN_REVIEW_SETTINGS, PROCEDURAL_REVIEW_VERSION, PROCEDURAL_REVIEW_SETTINGS, LANDFORM_REVIEW_VERSION, LANDFORM_REVIEW_SETTINGS, BOULDER_REVIEW_VERSION, GAEA_REVIEW_VERSION, GAEA_ORIGINALS_VERSION, ELEVATION_REVIEW_VERSION, GAEA_NEXT_VERSION, GAEA_FIT_VERSION, GAEA_ROUTE_FORMS_VERSION, WATER_MOTION_VERSION, NATURAL_WATER_VERSION, TRIBUTARY_VERSION, WATER_BODIES_VERSION, LAKE_VARIETY_VERSION, RIVER_OUTLETS_VERSION, RIVER_PLACEMENT_VERSION, NATURAL_LAYOUT_VERSION, NATURAL_TREAD_VERSION, BOULDER_REVIEW_SETTINGS, sizedSettings } from './seed.js';
import { sampleTerrainHeight } from '../terrain.js';
import { validateWaterMap } from './addSeededWater.js';
import { createGeneratedMap, createExpandedWaterways, createTerrainReviewWaterways, createSummitReviewWaterways } from './createGeneratedMap.js';
import { addGroundedRocks } from './addGroundedRocks.js';
import { addRockFormations } from './addRockFormations.js';
import { addModularOrigins } from './addModularOrigins.js';
import { refineOrdinaryAlignment } from './refineOrdinaryAlignment.js';
import { refineHillsideTread } from './refineHillsideTread.js';
import { addMountainLink } from './addMountainLink.js';
import { lakeCrossingProof } from './reviewLakes.js';

function retireThirdCamp(map) {
  if (map.camps.length === 2) return;
  const camp = map.camps.pop();
  const original = new Set(map.pathNetwork.centerlines.flatMap(line=>line.map(p=>p.z*map.width+p.x)));
  for (const link of map.pathNetwork.attachments) for (const i of link.cells) original.add(i);
  for (const i of camp.clearingCells) {
    const route = original.has(i);
    map.cells[i]={terrain:route?'route':'clearing',fuelType:'none',walkable:true,surfaceCover:'bare'};
    map.navigation.allowedCells[i]=route;
  }
  map.safeZones=map.safeZones.filter(zone=>zone.campId!==camp.id);
  map.buildings=map.buildings.filter(building=>building.campId!==camp.id);
  map.pathNetwork.attachments=map.pathNetwork.attachments.filter(link=>link.id!==camp.id);
  map.rendering.labels=map.rendering.labels.filter(label=>label.campId!==camp.id);
}

function joinedTread(map) {
  const cells=new Set(map.cells.flatMap((cell,i)=>
    map.navigation.allowedCells[i] && ['route','start','bridge'].includes(cell.terrain)?[i]:[]));
  for (const link of map.pathNetwork.attachments) for (const i of link.cells) cells.add(i);
  const fixed=new Set(map.buildings.map(b=>b.entrance));
  for (const bridge of map.water?.bridges??[]) {
    for (const i of [...bridge.cells,...bridge.banks]) fixed.add(i);
    // Keep the first dry step aligned wherever that axial approach exists.
    const step=bridge.axis==='x'?1:map.width;
    for(const i of [bridge.banks[0]-step,bridge.banks[1]+step]) if(cells.has(i)) fixed.add(i);
  }
  const graph=new Map([...cells].map(i=>[i,neighbors(map,i).filter(j=>cells.has(j))]));
  const clamp=(v,n)=>Math.max(n+.12,Math.min(n+.88,v));
  let points=Object.fromEntries([...cells].map(i=>[i,{x:i%map.width+.5,z:Math.floor(i/map.width)+.5}]));
  // Relax each chain over several neighboring cells. Pin the fork and deck,
  // and leave every waypoint inside its original slope-checked tile.
  for(let pass=0;pass<10;pass++){
    const next={...points};
    for(const [i,adjacent] of graph){
      if(adjacent.length!==2||fixed.has(i))continue;
      const [a,b]=adjacent.map(j=>points[j]),p=points[i];
      next[i]={x:clamp((a.x+2*p.x+b.x)/4,i%map.width),
        z:clamp((a.z+2*p.z+b.z)/4,Math.floor(i/map.width))};
    }
    points=next;
  }
  const lines=[];
  // Include all legal branch connections, including intersections that were
  // implicit in the raster network. Each shared node has one position.
  for(const [i,adjacent] of graph)for(const j of adjacent)if(i<j)lines.push([i,j]);
  map.pathNetwork.treadPoints=points;
  map.pathNetwork.treadLines=lines;
  map.pathNetwork.trailCells=[...cells].sort((a,b)=>a-b);
}

function selectBoulderFootprints(map) {
  const random=seedStream(map.generation.seed,'review-blocking-stones');
  const noise=createNoise2D(seedStream(map.generation.seed,'review-stone-pockets'));
  const wet=new Set(map.water?.wetCells??[]);
  for(const [i,cell] of map.cells.entries()){
    if(cell.terrain!=='obstacle')continue;
    const x=i%map.width+.5,z=Math.floor(i/map.width)+.5;
    const y=sampleTerrainHeight(map,x,z);
    const offsets=[[0,2],[2,0],[0,-2],[-2,0]];
    const ledge=offsets.some(([dx,dz])=>sampleTerrainHeight(map,x+dx,z+dz)-y>.43);
    const bank=offsets.some(([dx,dz])=>x+dx>=0&&x+dx<map.width&&z+dz>=0&&z+dz<map.height
      &&wet.has(i+dz*map.width+dx));
    const patch=Math.max(0,noise(x*.12,z*.12));
    if(random()<.035+.28*patch+(bank?.16:ledge?.09:0))continue;
    // Retired boulder imprints remain nonfuel. The 40° Flexible check
    // still rejects steep surfaces independently of obstacle artwork.
    map.cells[i]={...cell,terrain:'clearing',walkable:true};
  }
}

export function createTreadReview(value, generateBase = createGeneratedMap) {
  const map=generateBase(value);
  retireThirdCamp(map);
  selectBoulderFootprints(map);
  joinedTread(map);
  map.rendering.joinedTread=true;
  map.generation={...map.generation,version:TREAD_REVIEW_VERSION,settings:{...sizedSettings(TREAD_REVIEW_SETTINGS,map)}};
  return validateWaterMap(map);
}

export function createRockReview(value, generateBase = createGeneratedMap) {
  const map=createTreadReview(value, generateBase);
  map.rockPlacements=addGroundedRocks(map);
  map.generation={...map.generation,version:ROCK_REVIEW_VERSION,settings:{...sizedSettings(ROCK_REVIEW_SETTINGS,map)}};
  return validateWaterMap(map);
}

export function createFormationReview(value, generateBase = createGeneratedMap) {
  const map=createRockReview(value, generateBase);
  map.rockPlacements=addRockFormations(map);
  map.generation={...map.generation,version:FORMATION_REVIEW_VERSION,settings:{...sizedSettings(FORMATION_REVIEW_SETTINGS,map)}};
  return validateWaterMap(map);
}

export function createOriginReview(value, generateBase = createGeneratedMap) {
  const map = addModularOrigins(createFormationReview(value, generateBase));
  map.generation = { ...map.generation, version: ORIGIN_REVIEW_VERSION, settings: { ...sizedSettings(ORIGIN_REVIEW_SETTINGS,map) } };
  return validateWaterMap(map);
}

export function createOriginFireReview(value, generateBase = createGeneratedMap) {
  const map = createOriginReview(value, generateBase);
  const origins = map.buildings.filter(b => b.kind === 'origin');
  for (const b of origins) {
    b.nonburnable = false;
    b.burnableOrigin = true;
    b.modular.kit = ['cabin', 'bunkhouse', 'ranger'].includes(b.modular.design) ? 'mini-forest' : 'fantasy-town-kit';
  }
  if (origins.every(b => b.modular.kit === origins[0].modular.kit)) {
    origins.at(-1).modular.kit = origins[0].modular.kit === 'mini-forest' ? 'fantasy-town-kit' : 'mini-forest';
  }
  map.generation = { ...map.generation, version: ORIGIN_FIRE_VERSION, settings: { ...sizedSettings(ORIGIN_FIRE_SETTINGS,map) } };
  return validateWaterMap(map);
}

export function createVegetationBurnReview(value, generateBase = createGeneratedMap) {
  const map = createOriginFireReview(value, generateBase);
  map.generation.version = VEGETATION_BURN_VERSION;
  map.rendering.vegetationBurnArtwork = true;
  return map;
}

const COLLAPSE_SECONDS = { cabin: 18, lodge: 22, bunkhouse: 24, loft: 27, ranger: 29 };
const ORIGIN_FINISHES = [
  [0xa9855b, 0x594332, 0x524d43], // natural timber
  [0xa59882, 0x675b49, 0x454d51], // warm stone and slate
  [0x874837, 0xe2c59b, 0x423c35], // red oxide and cream
  [0x476760, 0xd3c7a6, 0x523f36], // deep green and timber
  [0xc3a267, 0x594339, 0x753b2f], // ochre and red tile
  [0x587082, 0xdbd3b8, 0x3e4748], // painted blue and slate
];

export function createOriginCollapseReview(value, generateBase = createGeneratedMap) {
  const map = createVegetationBurnReview(value, generateBase);
  map.generation.version = ORIGIN_COLLAPSE_VERSION;
  const random = seedStream(map.generation.seed, 'origin-finish-v29');
  // Sample both paint and natural finishes without pairing two identical
  // buildings. The stream is independent of layout and occupant assignment.
  const natural = [0, 1], painted = [2, 3, 4, 5];
  const firstNatural = random() < .5;
  for (const [i, building] of map.buildings.filter(b => b.burnableOrigin).entries()) {
    const finishes = (i % 2 === 0) === firstNatural ? natural : painted;
    const index = Math.floor(random() * finishes.length);
    building.modular.finish = [...ORIGIN_FINISHES[finishes.splice(index, 1)[0]]];
    building.fireTiming = { interior: 7.5, collapse: COLLAPSE_SECONDS[building.modular.design] };
  }
  return map;
}

export function createHikerReview(value, generateBase = createGeneratedMap) {
  const map = createOriginCollapseReview(value, generateBase);
  map.generation.version = HIKER_REVIEW_VERSION;
  map.generation.hikerResponses = 'close-fire-v1';
  return map;
}

export const createExpandedHikerReview = value =>
  createLargeReview(value, createExpandedWaterways, EXPANDED_REVIEW_VERSION);

export const createExpandedTerrainReview = value =>
  createLargeReview(value, createTerrainReviewWaterways, TERRAIN_REVIEW_VERSION);

export const createSummitReview = (value, samples) =>
  createLargeReview(value, seed => createSummitReviewWaterways(seed, samples), SUMMIT_REVIEW_VERSION);

export const createLakeReview = (value, samples) =>
  createLakeTerrainReview(value, samples, LAKE_REVIEW_VERSION);

export const createMountainReview = (value, samples) =>
  createLakeTerrainReview(value, samples, MOUNTAIN_REVIEW_VERSION, MOUNTAIN_REVIEW_SETTINGS);

export const createProceduralReview = (value, samples) =>
  createLakeTerrainReview(value, samples, PROCEDURAL_REVIEW_VERSION, PROCEDURAL_REVIEW_SETTINGS);

export const createLandformReview = (value, samples) =>
  createLakeTerrainReview(value, samples, LANDFORM_REVIEW_VERSION, LANDFORM_REVIEW_SETTINGS);

export const createBoulderReview = (value, samples, {varyPlateaus = true} = {}) =>
  createLakeTerrainReview(value, samples, BOULDER_REVIEW_VERSION,
    varyPlateaus ? BOULDER_REVIEW_SETTINGS : {...BOULDER_REVIEW_SETTINGS,varyPlateaus:false});

export async function loadOriginalGaeaAsset(value, read) {
  const selection = selectOriginalGaeaSite(normalizeSeed(value), BOULDER_REVIEW_SETTINGS);
  if (!selection) return null;
  const { id } = selection;
  const path = id === 'sandstone-butte' ? gaeaAssetPath(id) : 'gaea-v40/' + id + '.u16';
  return { ...selection, samples: await readGaeaAsset(id, read, path) };
}

export function createOriginalGaeaReview(value, asset) {
  return createGaeaTerrainReview(value, asset, GAEA_ORIGINALS_VERSION);
}

export function createGaeaReview(value, asset) {
  return createGaeaTerrainReview(value, asset, GAEA_REVIEW_VERSION);
}

export async function loadV42GaeaAsset(value, read) {
  const selection = selectV42GaeaSite(normalizeSeed(value), BOULDER_REVIEW_SETTINGS);
  if (!selection) return null;
  const { id } = selection;
  return { ...selection, samples: await readCatalogHeight(id, read) };
}

function readCatalogHeight(id, read) {
  const path = id === 'sandstone-butte' || GAEA_BATCH[id] ? gaeaAssetPath(id)
    : (GAEA_ROUTE_FORMS[id] ? 'gaea-v46/' : ORIGINAL_LANDFORMS[id] ? 'gaea-v40/' : 'gaea-v42/') + id + '.u16';
  return readGaeaAsset(id, read, path);
}

export async function loadV45GaeaTerrain(value, read, catalog) {
  const seed = normalizeSeed(value);
  const review = prepareTerrainFitReview(seed, BOULDER_REVIEW_SETTINGS, catalog);
  const site = review.selection.winner?.site;
  return site ? { ...review, seed, id:site.id, site, samples:await readCatalogHeight(site.id, read) } : { ...review, seed };
}

export const loadV46GaeaTerrain = (value, read, catalog = GAEA_ROUTE_CATALOG) =>
  loadV45GaeaTerrain(value, read, catalog);

export const createV46Review = (value, prepared, onRiver) => createFitReview(value, prepared, GAEA_ROUTE_FORMS_VERSION, onRiver);
export const createV47Review = (value, prepared, onRiver) => createFitReview(value, prepared, RIVER_PLACEMENT_VERSION, onRiver);
export const createV48Review = (value, prepared, onRiver) => createFitReview(value, prepared, RIVER_OUTLETS_VERSION, onRiver);
export const createV49Review = (value, prepared, onRiver) => createFitReview(value, prepared, LAKE_VARIETY_VERSION, onRiver);
export const createV50Review = (value, prepared, onRiver) => createFitReview(value, prepared, WATER_BODIES_VERSION, onRiver);
export const createV51Review = (value, prepared, onRiver) => createFitReview(value, prepared, TRIBUTARY_VERSION, onRiver);
export const createV55Waterways = (value, prepared, onRiver) => createFitReview(value, prepared, WATER_MOTION_VERSION, onRiver);
export const createV52Review = (value, prepared, onRiver) => createFitReview(value, prepared, NATURAL_WATER_VERSION, onRiver);
export const createV45Review = (value, prepared) => createFitReview(value, prepared, GAEA_FIT_VERSION);

function createFitReview(value, prepared, version, onRiver) {
  const seed = normalizeSeed(value);
  if (prepared?.seed !== seed) throw new Error('Prepared terrain selection does not match the requested seed.');
  const map = createElevationProfile(seed, prepared, version, onRiver);
  const {composition} = map.elevation.generation;
  const completed = composition.gaeaLandform?.id ?? (composition.summit ? 'sandstone-butte' : null);
  map.generation.gaeaFit = { ...prepared.selection, completed };
  return finishNaturalLayout(map);
}

export function createV44Review(value, asset, { ordinaryAlignment = true } = {}) {
  return finishNaturalLayout(createElevationProfile(value, asset, NATURAL_LAYOUT_VERSION), ordinaryAlignment);
}

function finishNaturalLayout(map, ordinaryAlignment = true) {
  const joins = ordinaryAlignment ? refineOrdinaryAlignment(map) : [];
  refineHillsideTread(map, joins);
  if (map.generation.lakeReview?.crossing) {
    map.generation.lakeReview.crossing = lakeCrossingProof(map, map.water.bridges[0]);
  }
  map.rendering.featheredBurnEdge = true;
  return validateWaterMap(map);
}

export function createV43Review(value, asset) {
  const map = createV42Review(value, asset);
  refineHillsideTread(map);
  map.generation.version = NATURAL_TREAD_VERSION;
  return validateWaterMap(map);
}

export function createV42Review(value, asset) {
  return createElevationProfile(value, asset, GAEA_NEXT_VERSION);
}

export function createElevationReview(value, asset) {
  return createElevationProfile(value, asset, ELEVATION_REVIEW_VERSION);
}

function createElevationProfile(value, asset, version, onRiver) {
  try {
    return createGaeaTerrainReview(value, asset, version, true, onRiver);
  } catch (error) {
    // Preserve ordinary terrain generation when no suitable elevated settlement
    // layout survives the existing camp, water and building validators.
    try {
      const map = createGaeaTerrainReview(value, asset, version, false, onRiver);
      map.generation.elevationFallback = error.message;
      return map;
    } catch (fallback) {
      if (![GAEA_NEXT_VERSION, NATURAL_LAYOUT_VERSION, GAEA_FIT_VERSION, GAEA_ROUTE_FORMS_VERSION, RIVER_PLACEMENT_VERSION, RIVER_OUTLETS_VERSION, LAKE_VARIETY_VERSION, WATER_BODIES_VERSION, TRIBUTARY_VERSION, NATURAL_WATER_VERSION, WATER_MOTION_VERSION].includes(version) || !asset?.id) throw fallback;
      const procedural = asset.preparedTerrain ? {preparedTerrain:asset.preparedTerrain} : null;
      const map = createElevationProfile(value, procedural, version, onRiver);
      map.generation.gaeaFallback = fallback.message;
      return map;
    }
  }
}

function createGaeaTerrainReview(value, asset, version, preferElevation = false, onRiver) {
  const sandstone = asset?.id === 'sandstone-butte' && !asset.preparedTerrain;
  return createLakeTerrainReview(value, sandstone ? asset.samples : null, version,
    BOULDER_REVIEW_SETTINGS, sandstone ? null : asset, preferElevation, onRiver);
}

function createLakeTerrainReview(value, samples, version, settings, gaeaAsset = null, preferElevation = false, onRiver) {
  const map = createLargeReview(value, seed => createSummitReviewWaterways(seed, samples, {reviewLakes:true, diverseRivers:[WATER_MOTION_VERSION, NATURAL_WATER_VERSION, TRIBUTARY_VERSION, WATER_BODIES_VERSION, LAKE_VARIETY_VERSION, RIVER_OUTLETS_VERSION,RIVER_PLACEMENT_VERSION].includes(version), broadOutlets:[RIVER_OUTLETS_VERSION,LAKE_VARIETY_VERSION, WATER_BODIES_VERSION, TRIBUTARY_VERSION, NATURAL_WATER_VERSION, WATER_MOTION_VERSION].includes(version), variedLakes:[LAKE_VARIETY_VERSION,WATER_BODIES_VERSION, TRIBUTARY_VERSION, NATURAL_WATER_VERSION, WATER_MOTION_VERSION].includes(version), separateWater:[WATER_BODIES_VERSION,TRIBUTARY_VERSION, NATURAL_WATER_VERSION, WATER_MOTION_VERSION].includes(version), tributaries:[TRIBUTARY_VERSION,NATURAL_WATER_VERSION,WATER_MOTION_VERSION].includes(version), naturalWater:[NATURAL_WATER_VERSION,WATER_MOTION_VERSION].includes(version), oxbows:version===WATER_MOTION_VERSION, onRiver}, settings, gaeaAsset, preferElevation), version);
  if (preferElevation && map.generation.elevationJourney) validateWaterMap(addMountainLink(map, [NATURAL_LAYOUT_VERSION, GAEA_FIT_VERSION, GAEA_ROUTE_FORMS_VERSION, RIVER_PLACEMENT_VERSION, RIVER_OUTLETS_VERSION, LAKE_VARIETY_VERSION, WATER_BODIES_VERSION, TRIBUTARY_VERSION, NATURAL_WATER_VERSION, WATER_MOTION_VERSION].includes(version)));
  // Origin construction can move entrances, and the review keeps two camps.
  // Report meaningful access against the final graph, not provisional sites.
  if (map.generation.lakeReview?.crossing) {
    map.generation.lakeReview.crossing = lakeCrossingProof(map, map.water.bridges[0]);
  }
  return map;
}

function createLargeReview(value, generateBase, version) {
  const map = createHikerReview(value, generateBase);
  map.generation.version = version;
  if ([ELEVATION_REVIEW_VERSION, GAEA_NEXT_VERSION, NATURAL_LAYOUT_VERSION, GAEA_FIT_VERSION, GAEA_ROUTE_FORMS_VERSION, RIVER_PLACEMENT_VERSION, RIVER_OUTLETS_VERSION, LAKE_VARIETY_VERSION, WATER_BODIES_VERSION, TRIBUTARY_VERSION, NATURAL_WATER_VERSION, WATER_MOTION_VERSION].includes(version)) map.generation.campArrival = 'clear-entrance';
  map.rendering.fullExtentCamera = true;
  return validateWaterMap(map);
}
