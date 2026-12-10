import { sampleTerrainHeight } from '../terrain.js';

const tau = Math.PI * 2;
const forms = {
  valley: { length: [6.4, 8.6], width: [1.7, 2.5], skew: .17 },
  asymmetric: { length: [5.0, 6.0], width: [3.0, 4.4], skew: .35 },
  cove: { length: [5.6, 6.9], width: [3.1, 3.9], skew: .19 },
};

export const basinForms = Object.keys(forms);

export function terrainBasin(map, x, z, kind, random, outletLevel) {
  const form = forms[kind];
  const length = form.length[0] + random() * (form.length[1] - form.length[0]);
  const width = form.width[0] + random() * (form.width[1] - form.width[0]);
  const phase = random() * tau, coveAt = random() * tau;
  const height = (angle, offset) => sampleTerrainHeight(map, x + Math.cos(angle) * offset, z + Math.sin(angle) * offset);
  const center = height(0, 0);
  let angle = phase, lowest = Infinity;
  for (let i = 0; i < 8; i++) {
    const heading = phase + i * Math.PI / 8;
    const along = [height(heading, length * .78), height(heading, -length * .78)];
    // Prefer stretching along an existing low shelf or valley axis.
    const score = Math.max(...along) - center + Math.abs(along[0] - along[1]) * .5;
    if (score < lowest) { lowest = score; angle = heading; }
  }
  const radii = [], interior = [center];
  for (let i = 0; i < 32; i++) {
    const theta = i / 32 * tau;
    const axis = theta - angle;
    const ellipse = 1 / Math.hypot(Math.cos(axis) / length, Math.sin(axis) / width);
    const contour = Math.max(-.17, Math.min(.19, (center - height(theta, ellipse)) * .22));
    const skew = form.skew * (.63 * Math.cos(theta - phase) + .37 * Math.sin(3 * theta + phase));
    const notch = kind === 'cove' ? .51 * Math.pow(Math.max(0, Math.cos(theta - coveAt)), 14) : 0;
    const radius = ellipse * (1 + contour + skew - notch + .055 * Math.sin(5 * theta - phase));
    radii.push(radius);
    interior.push(height(theta, radius * .78));
  }
  const radius = Math.max(...radii);
  if (x < radius + 3 || z < radius + 3 || x > map.width - radius - 3 || z > map.height - radius - 3) return null;
  const level = outletLevel ?? Math.min(...interior) - .08;
  if (Math.max(...interior) - level > 1.38) return null;
  return { x, z, kind, radius, radii, level, shoulder: 1.55 };
}

export function levelInletAtShore(river, basin) {
  const { axis, direction } = river;
  const latitude = axis === 'x' ? Math.cos : Math.sin;
  const shore = Math.min(...basin.radii.map((radius, i) =>
    (basin[axis] + radius * latitude(i / basin.radii.length * tau)) * direction)) - .6;
  for (const point of river.points) {
    const reach = Math.max(0, Math.min(1, (shore - point[axis] * direction) / 4));
    point.level = basin.level + (point.level - basin.level) * reach * reach * (3 - 2 * reach);
  }
}
