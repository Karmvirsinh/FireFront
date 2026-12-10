import { createNoise2D } from 'simplex-noise';
import { seedStream } from '../world/generation/seed.js';

const PATCH_SCALE = 2; // World units, or four cells at the current cell size.
const MAX_DEVIATION = 0.18;

export function grassExposureRates(map) {
  const rates = new Float64Array(map.cells.length).fill(1);
  const grass = [];
  const noise = createNoise2D(seedStream(map.generation?.seed ?? 0, 'grass-exposure-trial-v1'));
  const spacing = (map.cellSize ?? .5) / PATCH_SCALE;
  let sum = 0;
  map.cells.forEach((cell, index) => {
    if (cell.fuelType !== 'grass' || cell.terrain === 'bridge') return;
    const x = index % map.width + .5;
    const z = Math.floor(index / map.width) + .5;
    rates[index] = noise(x * spacing, z * spacing);
    grass.push(index);
    sum += rates[index];
  });
  if (!grass.length) return rates;
  const mean = sum / grass.length;
  let peak = 1;
  for (const index of grass) peak = Math.max(peak, Math.abs(rates[index] - mean));
  // Recenter within this map's grass coverage, then scale symmetrically to
  // stay within bounds without clipping away one side of the distribution.
  for (const index of grass) rates[index] = 1 + MAX_DEVIATION * (rates[index] - mean) / peak;
  return rates;
}
