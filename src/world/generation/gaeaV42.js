import { seedStream } from './seed.js';
import { GAEA_BATCH } from './gaeaBatch.js';
import { ORIGINAL_LANDFORMS } from './gaeaOriginals.js';

const crop = [0, 0, 1, 1];
const datum = Math.round(.27 * 65535);

export const GAEA_V42_FORMS = {
  'asymmetric-upland': { crop, datum, span: 21500, scale: 3.3, radii: [16, 17] },
  'notched-crest': { crop, datum: 21800, span: 15000, scale: 2.7, radii: [19, 10] },
  'terraced-side-shelf': { crop, datum, span: 24000, scale: 3.6, radii: [18, 13] },
  'exit-ramp-basin': { crop, datum, span: 14000, scale: 2.7, radii: [15, 16] },
  'branching-spur': { crop, datum, span: 16400, scale: 3.0, radii: [15, 18] },
};

export function v42Candidates(seed) {
  const random = seedStream(seed, 'gaea-choice-v42');
  if (random() >= .72) return [];
  const available = Object.keys(GAEA_V42_FORMS);
  // A second independent candidate can fit a site the first could not use.
  const primary = available.splice(Math.floor(random() * available.length), 1)[0];
  return [primary, available[Math.floor(random() * available.length)]];
}

// Keep established V42 placements first. On a candidate miss, draw a
// bounded set of distinct historical candidates without a summit override.
export function olderV42Candidates(seed, newerNominated) {
  const random = seedStream(seed, 'gaea-older-choice-v42');
  if (!newerNominated && random() >= .55) return [];
  const available = [...Object.keys(GAEA_BATCH), ...Object.keys(ORIGINAL_LANDFORMS), 'sandstone-butte'];
  return Array.from({ length: 3 }, () => available.splice(Math.floor(random() * available.length), 1)[0]);
}

function fitScore(id, at) {
  const center = at(0, 0), back = at(0, -.58), toe = at(0, .94);
  const left = at(-.56, 0), right = at(.56, 0), shoulder = at(0, .55);
  const crossToe = Math.abs(at(-.22, .79) - at(.22, .79));
  switch (id) {
    case 'asymmetric-upland': {
      const highSide = Math.min(at(-.36, -.35), at(.36, -.35));
      if (highSide < center - .32 || center < toe + .54 || shoulder < toe - .16 || crossToe > .72) return null;
      return Math.min(highSide - toe, 2.4) - .35 * crossToe;
    }
    case 'notched-crest': {
      const crest = Math.min(left, center, right);
      const flank = Math.max(back, shoulder);
      if (crest < flank + .23 || Math.abs(right - left) > 1.2) return null;
      return Math.min(2, crest - flank) - .25 * Math.abs(right - left);
    }
    case 'terraced-side-shelf': {
      const wall = Math.min(at(-.48, -.45), at(.48, -.45));
      const valley = Math.max(at(-.48, .46), at(.48, .46));
      if (wall < valley + .62 || Math.abs(left - right) > 1.03 || shoulder < toe - .26) return null;
      return Math.min(wall - valley, 2.6) - .42 * Math.abs(left - right);
    }
    case 'exit-ramp-basin': {
      const rim = (back + left + right) / 3;
      if (rim < center + .22 || Math.min(left, right) < center - .32
        || center < toe + .36 || shoulder < toe - .25 || crossToe > .7) return null;
      return Math.min(rim - toe, 2.25) + .4 * Math.min(rim - center, 1.5) - .4 * crossToe;
    }
    case 'branching-spur': {
      const toes = Math.max(at(-.48, .65), at(.48, .65));
      const root = at(-.12, -.42);
      if (root < toes + .52 || root < center + .12 || center < toe - .24) return null;
      return Math.min(root - toes, 2.4) + .15 * Math.min(center - toe, 1.5);
    }
    default: return null;
  }
}

export function fitV42Landform(id, seed, attempt, extent, height, gentle) {
  const spec = GAEA_V42_FORMS[id];
  if (!spec || gentle) return null;
  const random = seedStream(seed, 'gaea-placement-v42:' + id, attempt);
  const [radiusX, radiusZ] = spec.radii.map(r => r * (.92 + random() * .16));
  const reach = extent / 2 - Math.max(radiusX, radiusZ) - 2;
  const rotation = random() * 2 * Math.PI;
  let best = null, score = -Infinity;
  for (let sample = 0; sample < 54; sample++) {
    const x = (2 * random() - 1) * reach, z = (2 * random() - 1) * reach;
    const jitter = random() * .018;
    for (let turn = 0; turn < 12; turn++) {
      const angle = rotation + turn * Math.PI / 6;
      const cos = Math.cos(angle), sin = Math.sin(angle);
      const at = (u, v) => height(x + cos * u * radiusX - sin * v * radiusZ,
        z + sin * u * radiusX + cos * v * radiusZ);
      const cross = [at(0, 0), at(-.68, 0), at(.68, 0), at(0, -.72), at(0, .72)];
      const relief = Math.max(...cross) - Math.min(...cross);
      if (relief > 3.7) continue;
      const fit = fitScore(id, at);
      if (fit === null) continue;
      const rank = fit - .17 * relief + jitter;
      if (rank <= score) continue;
      score = rank;
      best = { id, x, z, angle, radiusX, radiusZ };
    }
  }
  return best;
}
