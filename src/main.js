import { createV64Review, createV65Review } from './world/generation/createFireSurvivalReview.js';
import { createV63Review } from './world/generation/createShelterReview.js';
import { createV62Review } from './world/generation/createEvacuationReview.js';
import { enableEvacuationReadability } from './ui/evacuationReadability.js';
import { createV61Review, loadV61Terrain } from './world/generation/createUplandReview.js';
import { createV54Review, createV55Review, createV56Review, createV57Review, createV58Review, createV60Review } from './world/generation/createCascadeReview.js';
import './styles.css';
import './rendering/comparison.css';
if(new URLSearchParams(location.search).has('comparison'))document.body.classList.add('terrain-comparison');
import { createFixedMapDefinition } from './world/createFixedMapDefinition.js';
import { createApplication } from './app/createApplication.js';
import { createGeneratedMap, createGeneratedMapV17, createGeneratedMapV18, createGeneratedMapV19, createGeneratedMapV20 } from './world/generation/createGeneratedMap.js';
import { createTerracedValley } from './world/generation/createTerracedValley.js';
import { createTreadReview, createRockReview, createFormationReview, createOriginReview, createOriginFireReview, createVegetationBurnReview, createOriginCollapseReview, createHikerReview, createExpandedHikerReview, createExpandedTerrainReview, createSummitReview, createLakeReview, createMountainReview, createProceduralReview, createLandformReview, createBoulderReview, createGaeaReview, createOriginalGaeaReview, createElevationReview, createV42Review, createV43Review, createV44Review, createV45Review, createV46Review, createV47Review, createV48Review, createV49Review, createV50Review, createV51Review, createV52Review, loadV46GaeaTerrain, loadV45GaeaTerrain, loadV42GaeaAsset, loadOriginalGaeaAsset } from './world/generation/createTreadReview.js';
import { GENERATOR_VERSION, EXPANDED_REVIEW_VERSION, TERRAIN_REVIEW_VERSION, SUMMIT_REVIEW_VERSION, LAKE_REVIEW_VERSION, MOUNTAIN_REVIEW_VERSION, PROCEDURAL_REVIEW_VERSION, LANDFORM_REVIEW_VERSION, BOULDER_REVIEW_VERSION, GAEA_REVIEW_VERSION, GAEA_ORIGINALS_VERSION, ELEVATION_REVIEW_VERSION, GAEA_NEXT_VERSION, FIRE_ATMOSPHERE_PROFILE, WATER_VISUAL_PROFILE, UPLAND_REVIEW_PROFILE, EVACUATION_REVIEW_PROFILE, AGENT_EXPERIENCE_PROFILE, FIRE_SURVIVAL_PROFILE, SHELTER_REVIEW_PROFILE, FIELD_VEGETATION_PROFILE, VEGETATION_WIND_PROFILE, WATER_MOTION_VERSION, CASCADE_VERSION, NATURAL_WATER_VERSION, TRIBUTARY_VERSION, WATER_BODIES_VERSION, LAKE_VARIETY_VERSION, RIVER_OUTLETS_VERSION, RIVER_PLACEMENT_VERSION, GAEA_ROUTE_FORMS_VERSION, GAEA_FIT_VERSION, NATURAL_LAYOUT_VERSION, NATURAL_TREAD_VERSION, HIKER_REVIEW_VERSION, ORIGIN_COLLAPSE_VERSION, VEGETATION_BURN_VERSION, ORIGIN_FIRE_VERSION, ORIGIN_REVIEW_VERSION, FORMATION_REVIEW_VERSION, ROCK_REVIEW_VERSION, TREAD_REVIEW_VERSION, VALLEY_VERSION } from './world/generation/seed.js';
import { createGenerationControls } from './ui/createGenerationControls.js';
import { startupOptions,generateInitialEnvironment } from './app/startup.js';
import { createLifecycleUI } from './ui/createLifecycleUI.js';
import { decodeGaeaHeight, GAEA_HEIGHT_ASSET } from './world/generation/gaeaSummit.js';
import { loadGaeaAsset } from './world/generation/gaeaBatch.js';
import { mountPlaytestFeedback } from './ui/mountPlaytestFeedback.js';

const { benchmark, fixedFixture, seed, normalAnimation } = startupOptions(location.search);
const query = new URLSearchParams(location.search);
const playtest = import.meta.env.MODE === 'playtest';
const profile = playtest ? HIKER_REVIEW_VERSION : AGENT_EXPERIENCE_PROFILE;
if ([EVACUATION_REVIEW_PROFILE, AGENT_EXPERIENCE_PROFILE, FIRE_SURVIVAL_PROFILE, SHELTER_REVIEW_PROFILE].includes(profile)) enableEvacuationReadability(document);
const standardGenerator = profile === TERRAIN_REVIEW_VERSION ? createExpandedTerrainReview
  : profile === EXPANDED_REVIEW_VERSION ? createExpandedHikerReview
  : profile === HIKER_REVIEW_VERSION ? createHikerReview
  : profile === ORIGIN_COLLAPSE_VERSION ? createOriginCollapseReview
  : profile === VEGETATION_BURN_VERSION ? createVegetationBurnReview
  : profile === ORIGIN_FIRE_VERSION ? createOriginFireReview
  : profile === ORIGIN_REVIEW_VERSION ? createOriginReview
  : profile === FORMATION_REVIEW_VERSION ? createFormationReview
  : profile === ROCK_REVIEW_VERSION ? createRockReview
  : profile === TREAD_REVIEW_VERSION ? createTreadReview
  : profile === VALLEY_VERSION ? createTerracedValley
  : profile === 'forest-wooden-crossings-v17' ? createGeneratedMapV17
  : profile === 'forest-rivers-v18' ? createGeneratedMapV18
  : profile === 'forest-rivers-v19' ? createGeneratedMapV19
  : profile === 'forest-rivers-v20' ? createGeneratedMapV20 : createGeneratedMap;
const replaySeed = [GENERATOR_VERSION,EXPANDED_REVIEW_VERSION,TERRAIN_REVIEW_VERSION,SUMMIT_REVIEW_VERSION,LAKE_REVIEW_VERSION,MOUNTAIN_REVIEW_VERSION,PROCEDURAL_REVIEW_VERSION,LANDFORM_REVIEW_VERSION,BOULDER_REVIEW_VERSION,GAEA_REVIEW_VERSION,GAEA_ORIGINALS_VERSION,ELEVATION_REVIEW_VERSION,GAEA_NEXT_VERSION,FIRE_ATMOSPHERE_PROFILE, WATER_VISUAL_PROFILE, UPLAND_REVIEW_PROFILE, EVACUATION_REVIEW_PROFILE, AGENT_EXPERIENCE_PROFILE, FIRE_SURVIVAL_PROFILE, SHELTER_REVIEW_PROFILE, FIELD_VEGETATION_PROFILE, VEGETATION_WIND_PROFILE, WATER_MOTION_VERSION, CASCADE_VERSION, NATURAL_WATER_VERSION, TRIBUTARY_VERSION, WATER_BODIES_VERSION, LAKE_VARIETY_VERSION, RIVER_OUTLETS_VERSION, RIVER_PLACEMENT_VERSION,GAEA_ROUTE_FORMS_VERSION,GAEA_FIT_VERSION,NATURAL_LAYOUT_VERSION,NATURAL_TREAD_VERSION,HIKER_REVIEW_VERSION,ORIGIN_COLLAPSE_VERSION,VEGETATION_BURN_VERSION,ORIGIN_FIRE_VERSION,ORIGIN_REVIEW_VERSION,FORMATION_REVIEW_VERSION,ROCK_REVIEW_VERSION,TREAD_REVIEW_VERSION,VALLEY_VERSION].includes(profile) && /^\d{1,10}$/.test(query.get('seed')??'')
  ? Number(query.get('seed')) : playtest ? 2 : seed;
function start(generator, initial = fixedFixture ? {map:createFixedMapDefinition(),notice:''}
  : generateInitialEnvironment(replaySeed,generator)) {
  if (playtest) mountPlaytestFeedback(document);
  let generationControls;
  let lifecycle;
  const application = createApplication({
    canvas: document.querySelector('#scene'), panel: document.querySelector('#simulation-panel'),
    fpsElement: document.querySelector('#fps-readout'),
    initialMap: initial.map,
    buildInfo: __BUILD_INFO__, benchmark,
    normalAnimation,
    onStateChange: () => { generationControls?.refresh(); lifecycle?.refresh(); },
    onFrame: () => lifecycle?.refresh(),
  });
  generationControls = createGenerationControls(document.querySelector('#generation-form'), application,
    { lockedToFixture: benchmark, generator });
  if (!fixedFixture) document.querySelector('#seed-input').value = String(initial.map.generation.seed);
  if(initial.notice)document.querySelector('#generation-status').textContent=initial.notice;
  lifecycle = createLifecycleUI({ application, benchmark, generator });

  if (import.meta.hot) import.meta.hot.dispose(() => { lifecycle.dispose(); generationControls.dispose(); application.dispose(); });
}

if ([GAEA_REVIEW_VERSION, GAEA_ORIGINALS_VERSION, ELEVATION_REVIEW_VERSION, GAEA_NEXT_VERSION, FIRE_ATMOSPHERE_PROFILE, WATER_VISUAL_PROFILE, UPLAND_REVIEW_PROFILE, EVACUATION_REVIEW_PROFILE, AGENT_EXPERIENCE_PROFILE, FIRE_SURVIVAL_PROFILE, SHELTER_REVIEW_PROFILE, FIELD_VEGETATION_PROFILE, VEGETATION_WIND_PROFILE, WATER_MOTION_VERSION, CASCADE_VERSION, NATURAL_WATER_VERSION, TRIBUTARY_VERSION, WATER_BODIES_VERSION, LAKE_VARIETY_VERSION, RIVER_OUTLETS_VERSION, RIVER_PLACEMENT_VERSION, GAEA_ROUTE_FORMS_VERSION, GAEA_FIT_VERSION, NATURAL_LAYOUT_VERSION, NATURAL_TREAD_VERSION].includes(profile) && !fixedFixture) {
  const original = profile !== GAEA_REVIEW_VERSION;
  const load = [UPLAND_REVIEW_PROFILE, EVACUATION_REVIEW_PROFILE, AGENT_EXPERIENCE_PROFILE, FIRE_SURVIVAL_PROFILE, SHELTER_REVIEW_PROFILE].includes(profile) ? loadV61Terrain
    : [FIRE_ATMOSPHERE_PROFILE, WATER_VISUAL_PROFILE, FIELD_VEGETATION_PROFILE, VEGETATION_WIND_PROFILE, WATER_MOTION_VERSION, CASCADE_VERSION, NATURAL_WATER_VERSION, TRIBUTARY_VERSION, WATER_BODIES_VERSION, LAKE_VARIETY_VERSION, RIVER_OUTLETS_VERSION, RIVER_PLACEMENT_VERSION, GAEA_ROUTE_FORMS_VERSION].includes(profile) ? loadV46GaeaTerrain
    : profile === GAEA_FIT_VERSION ? loadV45GaeaTerrain
    : [GAEA_NEXT_VERSION, NATURAL_LAYOUT_VERSION, NATURAL_TREAD_VERSION].includes(profile) ? loadV42GaeaAsset : original ? loadOriginalGaeaAsset : loadGaeaAsset;
  const create = profile === AGENT_EXPERIENCE_PROFILE ? createV65Review
    : profile === FIRE_SURVIVAL_PROFILE ? createV64Review
    : profile === SHELTER_REVIEW_PROFILE ? createV63Review
    : profile === EVACUATION_REVIEW_PROFILE ? createV62Review
    : profile === UPLAND_REVIEW_PROFILE ? createV61Review
    : profile === WATER_VISUAL_PROFILE ? createV60Review
    : profile === FIRE_ATMOSPHERE_PROFILE ? createV58Review
    : profile === FIELD_VEGETATION_PROFILE ? createV57Review
    : profile === VEGETATION_WIND_PROFILE ? createV56Review
    : profile === WATER_MOTION_VERSION ? createV55Review
    : profile === CASCADE_VERSION ? createV54Review
    : profile === NATURAL_WATER_VERSION ? createV52Review
    : profile === TRIBUTARY_VERSION ? createV51Review
    : profile === WATER_BODIES_VERSION ? createV50Review
    : profile === LAKE_VARIETY_VERSION ? createV49Review
    : profile === RIVER_OUTLETS_VERSION ? createV48Review
    : profile === RIVER_PLACEMENT_VERSION ? createV47Review
    : profile === GAEA_ROUTE_FORMS_VERSION ? createV46Review
    : profile === GAEA_FIT_VERSION ? createV45Review
    : profile === NATURAL_LAYOUT_VERSION ? createV44Review
    : profile === NATURAL_TREAD_VERSION ? createV43Review
    : profile === GAEA_NEXT_VERSION ? createV42Review
    : profile === ELEVATION_REVIEW_VERSION ? createElevationReview
    : original ? createOriginalGaeaReview : createGaeaReview;
  const generate = async seed => {
    const asset = await load(seed, async path => {
      const response = await fetch(import.meta.env.BASE_URL + path);
      if (!response.ok) throw new Error('Missing Gaea export: ' + path);
      return response.arrayBuffer();
    });
    const map = create(seed, asset);
    if (profile === FIRE_ATMOSPHERE_PROFILE && query.get('flameTips') === 'forked')
      map.rendering = {...map.rendering, forkedFlameTips: true};
    return map;
  };
  generate(replaySeed).then(map => ({ map, notice: '' })).catch(async error => {
    if (replaySeed === 0) throw error;
    const map = await generate(0);
    return { map, notice: `Initial seed ${replaySeed} could not generate; loaded seed 0. You can try another seed.` };
  }).then(initial => start(generate, initial)).catch(error => {
    console.error(error);
    const message = document.createElement('p');
    message.setAttribute('role', 'alert');
    message.textContent = 'The local Gaea review could not start. Check that the height exports are available, then reload.';
    document.body.prepend(message);
  });
} else if ([SUMMIT_REVIEW_VERSION, LAKE_REVIEW_VERSION, MOUNTAIN_REVIEW_VERSION, PROCEDURAL_REVIEW_VERSION, LANDFORM_REVIEW_VERSION, BOULDER_REVIEW_VERSION].includes(profile) && !fixedFixture) {
  const generate = profile === BOULDER_REVIEW_VERSION ? createBoulderReview
    : profile === LANDFORM_REVIEW_VERSION ? createLandformReview
    : profile === PROCEDURAL_REVIEW_VERSION ? createProceduralReview
    : profile === MOUNTAIN_REVIEW_VERSION ? createMountainReview
    : profile === LAKE_REVIEW_VERSION ? createLakeReview : createSummitReview;
  fetch(import.meta.env.BASE_URL + GAEA_HEIGHT_ASSET)
    .then(response => {
      if (!response.ok) throw new Error('Gaea height export is unavailable.');
      return response.arrayBuffer();
    })
    .then(decodeGaeaHeight)
    .catch(error => {
      if (![PROCEDURAL_REVIEW_VERSION, LANDFORM_REVIEW_VERSION, BOULDER_REVIEW_VERSION].includes(profile)) throw error;
      console.warn('Prepared summit unavailable. Using procedural terrain.', error);
      return null;
    })
    .then(samples => start(seed => generate(seed, samples)))
    .catch(error => {
      console.error(error);
      const message = document.createElement('p');
      message.setAttribute('role', 'alert');
      message.textContent = 'The summit review could not start. Check that the local Gaea height export is available, then reload.';
      document.body.prepend(message);
    });
} else start(standardGenerator);
