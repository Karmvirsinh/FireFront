import * as THREE from 'three';
import models from './data/quaterniusFoliage.json' with {type:'json'};

const unpack = (value, Type) => new Type(Uint8Array.from(atob(value), character => character.charCodeAt(0)).buffer);

export function createQuaterniusFoliage(resources) {
  const materials = new Map();
  return (name, pale = false) => models[name].map(part => {
    const geometry = new THREE.BufferGeometry();
    const positions = Float32Array.from(unpack(part.position, Int16Array), n => n / 16000);
    const colors = new Float32Array(positions.length).fill(1);
    if (pale) {
      const tint = new THREE.Color();
      for (let i = 0; i < positions.length; i += 3) {
        const tip = THREE.MathUtils.smoothstep(positions[i + 1], .25, .415);
        tint.setRGB(1.0 + .42 * tip, 1.0 + .28 * tip, .97 - .31 * tip);
        colors.set([tint.r, tint.g, tint.b], i);
      }
    }
    geometry.setAttribute('position', new THREE.BufferAttribute(positions,3));
    geometry.setAttribute('uv', new THREE.BufferAttribute(unpack(part.uv, Float32Array),2));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors,3));
    geometry.setIndex(new THREE.BufferAttribute(unpack(part.index, Uint16Array),1));
    geometry.computeVertexNormals();
    if (!materials.has(part.texture)) {
      const material = new THREE.MeshStandardMaterial({side:THREE.DoubleSide, vertexColors:true,
        alphaTest:part.mask ? .23 : 0, roughness:1});
      if (typeof document !== 'undefined') {
        const texture = new THREE.TextureLoader().load(import.meta.env.BASE_URL + 'vegetation/quaternius/' + part.texture);
        texture.flipY = false;
        texture.colorSpace = THREE.SRGBColorSpace;
        material.map = texture;
        resources.add(texture);
      }
      resources.add(material);
      materials.set(part.texture,material);
    }
    return {geometry,material:materials.get(part.texture)};
  });
}
