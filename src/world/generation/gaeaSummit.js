import { smooth } from './landformComposition.js';

export const GAEA_HEIGHT_ASSET = 'comparison/gaea-height.u16';
export const GAEA_HEIGHT_SIZE = 512;
const floor = 4028;
const range = 21766 - floor;

// The prepared asset is the full height export, in little-endian row order.
export function decodeGaeaHeight(buffer) {
  if (buffer.byteLength !== GAEA_HEIGHT_SIZE ** 2 * 2) throw new Error('Invalid Gaea height data size.');
  const source = new DataView(buffer);
  const samples = new Uint16Array(GAEA_HEIGHT_SIZE ** 2);
  for (let i = 0; i < samples.length; i++) samples[i] = source.getUint16(i * 2, true);
  return samples;
}

export function summitPlacement(composition) {
  if (composition.emphasis !== 'ridge and shelf') return null;
  const ridge = composition.raised.find(form => form.type === 'ridge');
  const summit = ridge.spine.reduce((highest, point) => point.y > highest.y ? point : highest);
  return {
    source: 'Gaea Sandstone Butte · Sandstone_Out.png',
    x: summit.x, z: summit.z, angle: ridge.angle,
    radiusX: 14, radiusZ: 10,
    rise: 12.6 + summit.y * .32,
  };
}

export function summitCoordinates(summit, x, z) {
  const dx = x - summit.x, dz = z - summit.z;
  const c = Math.cos(summit.angle), s = Math.sin(summit.angle);
  return [(dx * c + dz * s) / summit.radiusX, (-dx * s + dz * c) / summit.radiusZ];
}

export function sampleGaeaSummit(samples, u, v) {
  const radius = Math.hypot(u, v);
  if (radius >= 1) return 0;
  // Leave the woodland outside the footprint untouched. Preserve the
  // exported summit and eroded shoulders in the interior.
  const x = (u + 1) * (GAEA_HEIGHT_SIZE - 1) / 2;
  const z = (v + 1) * (GAEA_HEIGHT_SIZE - 1) / 2;
  const ix = Math.min(Math.floor(x), GAEA_HEIGHT_SIZE - 2);
  const iz = Math.min(Math.floor(z), GAEA_HEIGHT_SIZE - 2);
  const tx = x - ix, tz = z - iz;
  const i = iz * GAEA_HEIGHT_SIZE + ix;
  const north = samples[i] * (1 - tx) + samples[i + 1] * tx;
  const south = samples[i + GAEA_HEIGHT_SIZE] * (1 - tx) + samples[i + GAEA_HEIGHT_SIZE + 1] * tx;
  const h = (north * (1 - tz) + south * tz - floor) / range;
  return Math.max(0, h) * (1 - smooth((radius - .55) / .45));
}
