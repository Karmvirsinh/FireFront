import { createV61Review } from './createUplandReview.js';

export function createV62Review(seed, prepared) {
  const map = createV61Review(seed, prepared);
  return { ...map, rendering: { ...map.rendering, evacuationReadability: true } };
}
