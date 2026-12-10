import * as THREE from 'three';
import { seedStream } from '../world/generation/seed.js';

// Small tilted shards and ash pockets, shared by terrain and origin ruins.
export function createEmberPatch(size, seed = 0) {
  const random = seedStream(seed, 'ember-shards');
  const positions = [], colors = [], glow = [];
  function shard(x, z, radius, height, shades, glowAmount) {
    const start = random() * Math.PI * 2;
    const edges = [0, 1, 2, 3].map(n => {
      const a = start + n * Math.PI / 2 + (random() - .5) * .45;
      const r = radius * (.65 + random() * .35);
      return [x + Math.cos(a) * r, .006 + random() * height * .28, z + Math.sin(a) * r];
    });
    for (let i = 0; i < edges.length; i++) {
      const c = new THREE.Color(shades[i % shades.length]);
      positions.push(x, height + .007, z, ...edges[(i + 1) % 4], ...edges[i]);
      for (let j = 0; j < 3; j++) { colors.push(c.r, c.g, c.b); glow.push(glowAmount); }
    }
  }
  for (let i = 0; i < 8; i++) {
    const angle = i * 2.39996 + random() * .4;
    const r = (.09 + random() * .22) * size;
    const x = Math.cos(angle) * r, z = Math.sin(angle) * r;
    if (i < 5) shard(x, z, size * (.10 + random() * .078), .008,
      [0x736461, 0x514749, 0x696465, 0x453a37], 0);
    else shard(x, z, size * (.06 + random() * .054), .028,
      [0x191719, 0x2a2222, 0x373032], 0);
    if (i % 2 === 0) shard(x + size * .035, z - size * .035, size * (.068 + random() * .029), .019,
      [0xa63926, 0xdc542b, 0xff8539, 0x862e27], .24 + random() * .63);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('cinderGlow', new THREE.Float32BufferAttribute(glow, 1));
  return geometry;
}

export function createEmberMaterial() {
  const pulse = { value: 0 };
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false });
  material.onBeforeCompile = shader => {
    shader.uniforms.emberTime = pulse;
    shader.vertexShader = 'attribute float cinderGlow; varying float vCinderGlow;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCinderGlow = cinderGlow;');
    shader.fragmentShader = 'uniform float emberTime; varying float vCinderGlow;\n' + shader.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        float breathe = .89 + .11 * sin(emberTime * 1.25 + 8.0 * vCinderGlow);
        diffuseColor.rgb *= mix(1.0, breathe, vCinderGlow);`);
  };
  return { material, animate(seconds, reducedMotion) { pulse.value = reducedMotion ? 0 : seconds; } };
}
