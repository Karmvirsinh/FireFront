import { seedStream } from './seed.js';

const smooth = value => {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
};

export function wantsUpland(seed) {
  return seedStream(seed, 'terrain-family-upland-v61')() < .36;
}

export function createUpland(seed, world) {
  const random = seedStream(seed, 'upland-shape-v61');
  const angle = random() * Math.PI * 2;
  const side = random() < .5 ? -1 : 1;
  return {
    angle, side, world,
    rim: (-.21 + .19 * random()) * world,
    bend: (random() - .5) * .24 * world,
    pass: (random() - .5) * .46 * world,
    skew: (random() - .5) * .26,
    rise: 4.4 + 2.6 * random(),
    shelf: .24 + .27 * random(),
    spacing: 6 + 7 * random(),
    phase: random() * Math.PI * 2,
    shoulder: 9 + 7 * random(),
  };
}

// An irregular rim divides a connected interior from a lower drainage floor.
// One end grades into a broad pass; exposed sectors can carry a short scarp.
export function uplandLevels(form, x, z) {
  const cos = Math.cos(form.angle), sin = Math.sin(form.angle);
  const across = x * cos + z * sin;
  const along = -x * sin + z * cos;
  const scale = along / (form.world * .5);
  const rim = form.rim + form.bend * scale * scale + form.skew * along
    + 2.0 * Math.sin(scale * 3 + form.phase);
  const pass = Math.exp(-(((along - form.pass) / (form.world * .19)) ** 2));
  const shoulder = smooth((form.side * (along - form.pass) + 6) / 22);
  const upperRise = form.rise * (1 - form.shelf);
  const rampWidth = Math.max(form.shoulder + 2.2, upperRise * 5.9);
  const width = 2.2 + (rampWidth - 2.2) * Math.max(pass, shoulder * .94);
  const fromRim = across - rim;
  const upper = smooth((fromRim + width * .34) / width);
  const middleWidth = Math.max(6.8 + 5.6 * pass, form.rise * form.shelf * 5.6);
  const middle = smooth((fromRim + form.spacing + middleWidth * .5) / middleWidth);
  return { upper, middle, relief: form.rise * (form.shelf * middle + (1 - form.shelf) * upper) };
}
