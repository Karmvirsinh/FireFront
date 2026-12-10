import { Color } from 'three';
import { seedStream } from '../world/generation/seed.js';

const themes = [
  [0x93644f,0xd09766,0xb29a70],
  [0x47665b,0x92a385,0x8b966c],
  [0x576d84,0xafb7b4,0xad916d],
  [0x796656,0xc1aa86,0x8e714d],
  [0x805356,0xc18d76,0x99866a],
];

export function campDressing(seed, campId) {
  const random = seedStream(seed, 'camp-art-v62:' + campId);
  const [tent, trim, table] = themes[Math.floor(random() * themes.length)];
  return { tent, trim, table, reverse: random() < .5,
    arrangement: Math.floor(random() * 3) };
}

export function recolorCampProp(source, kind, tint) {
  const geometry = source.clone();
  const color = geometry.getAttribute('color');
  const shade = new Color();
  const positions = geometry.getAttribute('position');
  const normals = geometry.getAttribute('normal');
  for (let i = 0; i < color.count; i++) {
    const red = color.getX(i);
    if (kind === 'tent' && red < .30) continue;
    const z = positions.getZ(i);
    const cutEnd = Math.abs(z) > .34 && Math.sign(z) * normals.getZ(i) > .85;
    shade.setHex(kind === 'tent' ? tint : cutEnd ? 0xa47a50 : 0x63422c);
    shade.multiplyScalar(kind === 'tent' ? red / .46 : red / (red < .25 ? .13 : .47));
    color.setXYZ(i,shade.r,shade.g,shade.b);
  }
  return geometry;
}
