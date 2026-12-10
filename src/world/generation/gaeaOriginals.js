import { normalizeSeed, seedStream } from './seed.js';

const wholeExport = [0, 0, 1, 1];
const datum = Math.round(.27 * 65535);
export const ORIGINAL_LANDFORMS = {
  'crescent-hollow': { crop: wholeExport, datum, span: 18100, scale: 4.5, radii: [14, 14] },
  'mesa-ramp': { crop: wholeExport, datum, span: 20000, scale: 4.0, radii: [15, 16] },
  'ravine-mouth': { crop: wholeExport, datum, span: 14200, scale: 3.1, radii: [12, 16] },
  'low-knolls': { crop: wholeExport, datum, span: 10500, scale: 2.3, radii: [16, 9.5] },
  'offset-peaks': { crop: wholeExport, datum, span: 22000, scale: 4.8, radii: [15, 14] },
};

export function originalLandformChoice(value) {
  const random = seedStream(normalizeSeed(value), 'gaea-original-landform-v40');
  const options = Object.keys(ORIGINAL_LANDFORMS);
  return random() < .76 ? options[Math.floor(random() * options.length)] : null;
}

// Scores reward the physical relationship depicted by each export. A null
// score rejects the site before the browser reads any height data.
function fitScore(id, at) {
  const center = at(0, 0), back = at(0, -.65);
  const left = at(-.59, 0), right = at(.59, 0);
  const innerMouth = at(0, .58), mouth = at(0, .94);
  switch (id) {
    case 'crescent-hollow': {
      const rim = (back + left + right) / 3;
      if (rim < center + .23 || back < mouth + .42 || Math.min(left, right) < center - .52) return null;
      return rim - center + .4 * Math.min(back - mouth, 2);
    }
    case 'mesa-ramp': {
      const toeLeft = at(-.19, .86), toeRight = at(.19, .86);
      const rampGrade = Math.abs(innerMouth - mouth);
      if (back < mouth + .45 || innerMouth < mouth - .18 || rampGrade > .88
        || Math.abs(toeLeft - toeRight) > .54) return null;
      return Math.min(2, back - mouth) - rampGrade * .28 - Math.abs(toeLeft - toeRight) * .5;
    }
    case 'ravine-mouth': {
      const banks = (at(-.34, .36) + at(.34, .36)) / 2;
      if (back < mouth + 1.1 || center < mouth + .92 || innerMouth < mouth + .62
        || banks < at(0, .36) + .14 || mouth < at(0, 1.12) - .12) return null;
      return Math.min(2.7, center - mouth) + Math.min(1.4, banks - at(0, .36));
    }
    case 'low-knolls': {
      const rise = Math.max(left, right, back, mouth, center) - Math.min(left, right, back, mouth, center);
      if (rise > 1.32 || center < -.9 || Math.abs(left - right) > .76) return null;
      return .8 - rise * .46 + Math.min(center, 1.8) * .14;
    }
    case 'offset-peaks': {
      const highA = at(-.53, -.39), highB = at(.53, .39);
      const flank = Math.max(at(-.35, .52), at(.35, -.52));
      if (Math.min(highA, highB) < center - .24 || Math.min(highA, highB) < flank + .19
        || Math.abs(highA - highB) > 1.64) return null;
      return Math.min(highA, highB) - flank - Math.abs(highA - highB) * .28;
    }
    default: return null;
  }
}

export function fitOriginalLandform(id, seed, attempt, extent, height, gentle) {
  const spec = ORIGINAL_LANDFORMS[id];
  if (!spec || gentle) return null;
  const random = seedStream(seed, 'gaea-original-placement-v40', attempt);
  const [radiusX, radiusZ] = spec.radii.map(radius => radius * (.93 + random() * .14));
  const reach = extent / 2 - Math.max(radiusX, radiusZ) * 1.12 - 1;
  const angleOffset = random() * Math.PI * 2;
  let best = null, bestScore = -Infinity;
  for (let i = 0; i < 64; i++) {
    const x = (2 * random() - 1) * reach, z = (2 * random() - 1) * reach;
    const tie = random() * .015;
    for (let step = 0; step < 12; step++) {
      const angle = angleOffset + step * Math.PI / 6;
      const cos = Math.cos(angle), sin = Math.sin(angle);
      const at = (u, v) => height(x + cos * u * radiusX - sin * v * radiusZ,
        z + sin * u * radiusX + cos * v * radiusZ);
      const ring = [at(-.7, 0), at(.7, 0), at(0, -.7), at(0, .7), at(0, 0)];
      const roughness = Math.max(...ring) - Math.min(...ring);
      if (roughness > 3.7) continue;
      const score = fitScore(id, at);
      if (score === null) continue;
      const rank = score - roughness * .13 + tie;
      if (rank > bestScore) {
        bestScore = rank;
        best = { id, x, z, angle, radiusX, radiusZ };
        if (id === 'ravine-mouth') best.outletHeight = at(.12, 1);
      }
    }
  }
  return best;
}

// Keep a cut from becoming a closed depression when it blends back to ground.
// The floor rises gently toward the head from the existing outlet elevation.
export function fitRavineFloor(site, x, z, base, delta) {
  if (site.outletHeight === undefined || delta >= 0) return delta;
  const distance = (-(x - site.x) * Math.sin(site.angle) + (z - site.z) * Math.cos(site.angle)) / site.radiusZ;
  const bed = site.outletHeight + .55 * Math.max(0, 1 - distance);
  return Math.max(delta, Math.min(0, bed - base));
}
