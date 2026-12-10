import { createV52Review, createV55Waterways } from './createTreadReview.js';
import { CASCADE_VERSION } from './seed.js';
import { surveyWaterDrops } from './surveyWaterDrops.js';

export function createV54Review(seed, prepared) {
  const map=createV52Review(seed,prepared);
  const waterDrops=surveyWaterDrops(map);
  return {...map,generation:{...map.generation,version:CASCADE_VERSION},
    rendering:{...map.rendering,waterDrops}};
}

export function createV55Review(seed, prepared, onRiver) {
  const map=createV55Waterways(seed,prepared,onRiver);
  return {...map,rendering:{...map.rendering,waterMotion:true,waterDrops:surveyWaterDrops(map)}};
}

// A presentation profile over the exact V55 generation and replay settings.
export function createV56Review(seed, prepared) {
  const map=createV55Review(seed,prepared);
  return {...map,rendering:{...map.rendering,vegetationWind:true}};
}

export function createV57Review(seed, prepared) {
  const map = createV56Review(seed, prepared);
  return {...map, rendering: {...map.rendering, fieldVegetation: true}};
}

export function createV60Review(seed, prepared) {
  const map = createV58Review(seed, prepared);
  return {...map, rendering: {...map.rendering, environmentalMotion: true}};
}

export function createV58Review(seed, prepared) {
  const map = createV57Review(seed, prepared);
  return {...map, rendering: {...map.rendering, fireAtmosphere: true}};
}
