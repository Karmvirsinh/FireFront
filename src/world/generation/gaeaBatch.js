import { GAEA_HEIGHT_ASSET, decodeGaeaHeight } from './gaeaSummit.js';
import { smooth } from './landformComposition.js';
import { normalizeSeed, seedStream } from './seed.js';

const SIZE = 256;

// Source rectangles in fractional PNG coordinates. The wall uses one bank of
// the original canyon, and the pass uses the saddle between the two western peaks.
export const GAEA_BATCH = {
  'divided-ridge': { crop: [.08, .14, .92, .89], datum: 10500, span: 5000, scale: 4.2, radii: [15, 11] },
  'broad-saddle': { crop: [.09, .30, .47, .93], datum: 7900, span: 7100, scale: 4.2, radii: [12, 15] },
  'broken-escarpment': { crop: [.11, .20, .79, .82], datum: 22600, span: 14200, scale: 4.8, radii: [14, 10] },
  'stepped-valley-wall': { crop: [.11, .09, .89, .51], datum: 9800, span: 12700, scale: 4.8, radii: [16, 10] },
  'eroded-basin': { crop: [0, 0, 1, 1], datum: 64200, span: 15500, scale: 4.5, radii: [13, 12] },
};

export function isSandstoneSeed(seed, family) {
  return family === 'ridge' && seedStream(seed, 'procedural-authored-summit-v36')() < .24;
}

export function selectGaeaAsset(value) {
  const seed = normalizeSeed(value);
  const families = ['woodland', 'plateau', 'ridge'];
  const family = families[Math.floor(seedStream(seed, 'simulator-landform-family-v1')() * families.length)];
  if (isSandstoneSeed(seed, family)) return 'sandstone-butte';
  if (family === 'woodland' && seedStream(seed, 'procedural-relief-v36')() < .58) return null;
  const random = seedStream(seed, 'gaea-first-batch-v39');
  const options = Object.keys(GAEA_BATCH);
  return random() < .64 ? options[Math.floor(random() * options.length)] : null;
}

export function gaeaAssetPath(id) {
  return id === 'sandstone-butte' ? GAEA_HEIGHT_ASSET : 'gaea-v39/' + id + '.u16';
}

export function decodeBatchHeight(buffer) {
  if (buffer.byteLength !== SIZE ** 2 * 2) throw new Error('Invalid V39 Gaea height export size.');
  const samples = new Uint16Array(SIZE ** 2), source = new DataView(buffer);
  for (let i = 0; i < samples.length; i++) samples[i] = source.getUint16(i * 2, true);
  return samples;
}

export async function readGaeaAsset(id, read, path = gaeaAssetPath(id)) {
  const buffer = await read(path);
  return id === 'sandstone-butte' ? decodeGaeaHeight(buffer) : decodeBatchHeight(buffer);
}

export async function loadGaeaAsset(value, read) {
  const id = selectGaeaAsset(value);
  return id ? { id, samples: await readGaeaAsset(id, read) } : null;
}

export function placeGaeaLandform(id, seed, attempt, extent, height, gentle) {
  const entry = GAEA_BATCH[id];
  if (!entry || gentle) return null;
  const random = seedStream(seed, 'gaea-batch-placement-v39', attempt);
  const [radiusX, radiusZ] = entry.radii.map(radius => radius * (.91 + random() * .17));
  const startAngle = random() * Math.PI * 2;
  const reach = extent / 2 - Math.max(radiusX, radiusZ) - 3;
  let chosen = null, best = -Infinity;
  for (let i = 0; i < 48; i++) {
    const x = (2 * random() - 1) * reach, z = (2 * random() - 1) * reach;
    const center = height(x, z), variation = random() * .16;
    for (let step = 0; step < 8; step++) {
      const angle = startAngle + step * Math.PI / 4;
      const cos = Math.cos(angle), sin = Math.sin(angle);
      const side = radiusX * .6, end = radiusZ * .65;
      const west = height(x - cos * side, z - sin * side);
      const east = height(x + cos * side, z + sin * side);
      const north = height(x + sin * end, z - cos * end);
      const south = height(x - sin * end, z + cos * end);
      const spread = Math.max(west, east, north, south, center) - Math.min(west, east, north, south, center);
      if (spread > 3.6) continue;
      let score;
      switch (id) {
        case 'eroded-basin':
          if (center > (west + east + north + south) / 4 + .35) continue;
          score = (west + east + north + south) / 4 - center - center * .16 - spread * .12;
          break;
        case 'stepped-valley-wall':
          if (north - south < .48) continue;
          score = Math.min(north - south, 2.1) - Math.abs(west - east) * .32;
          break;
        case 'broad-saddle':
          if (Math.min(north, south) < center - .75) continue;
          score = Math.min(north, south) - Math.max(east, west) - Math.abs(north - south) * .25;
          break;
        default:
          if (spread < .26 && center < .45) continue;
          score = Math.min(center, 2) * .35 + Math.min(spread, 1.8) * .28
            + Math.abs(east - west) * .10;
      }
      if (score + variation <= best) continue;
      best = score + variation;
      chosen = { id, x, z, angle, radiusX, radiusZ };
    }
  }
  return chosen;
}

export function gaeaLandformDelta(site, samples, x, z, spec = GAEA_BATCH[site.id]) {
  const { crop, datum, span, scale } = spec;
  const dx = x - site.x, dz = z - site.z;
  if (dx * dx + dz * dz >= Math.max(site.radiusX, site.radiusZ) ** 2) return 0;
  const cos = Math.cos(site.angle), sin = Math.sin(site.angle);
  const u = (dx * cos + dz * sin) / site.radiusX;
  const v = (-dx * sin + dz * cos) / site.radiusZ;
  const radius = Math.hypot(u, v);
  if (radius >= 1) return 0;
  const [x0, z0, x1, z1] = crop;
  const px = (x0 + (u + 1) * .5 * (x1 - x0)) * (SIZE - 1);
  const pz = (z0 + (v + 1) * .5 * (z1 - z0)) * (SIZE - 1);
  const ix = Math.floor(px), iz = Math.floor(pz), tx = px - ix, tz = pz - iz;
  const i = iz * SIZE + ix;
  const north = samples[i] * (1 - tx) + samples[i + 1] * tx;
  const south = samples[i + SIZE] * (1 - tx) + samples[i + SIZE + 1] * tx;
  const h = (north * (1 - tz) + south * tz - datum) / span;
  const upperLimit = site.id === 'eroded-basin' ? 0 : 1;
  return scale * Math.max(-1, Math.min(upperLimit, h)) * (1 - smooth((radius - .53) / .47));
}
