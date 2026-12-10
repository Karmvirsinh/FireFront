import * as THREE from 'three';
import { sampleTerrainHeight, terrainCellGradients } from '../world/terrain.js';
import { seedStream } from '../world/generation/seed.js';

export function createWindStreaks(map, weatherUniforms) {
  const geometry = new THREE.InstancedBufferGeometry();
  const strip = new THREE.PlaneGeometry(2, 2);
  geometry.copy(strip);
  strip.dispose();
  const samples = seedStream(map.generation?.seed ?? 0, 'weather streaks');
  const marks = [];
  const { width, height, cellSize, cells } = map;
  for (let i = 0; i < cells.length; i++) {
    if (samples() > .085 || cells[i].fuelType !== 'grass' || map.navigation.allowedCells[i]) continue;
    const x = i % width, z = Math.floor(i / width);
    if (x < 3 || z < 3 || x > width - 4 || z > height - 4) continue;
    let open = true;
    for (let dz = -2; dz <= 2 && open; dz++) for (let dx = -2; dx <= 2; dx++) {
      const n = (z + dz) * width + x + dx;
      if (['forest','brush'].includes(cells[n].fuelType) || ['water','building','bridge'].includes(cells[n].terrain)
        || map.navigation.allowedCells[n] ||
        terrainCellGradients(map,n).some(grade => grade > .27)) { open = false; break; }
    }
    if (!open) continue;
    const gx = x + .5, gz = z + .5;
    marks.push([(gx-width/2)*cellSize, sampleTerrainHeight(map,gx,gz)+.35,
      (gz-height/2)*cellSize, samples()]);
  }
  // Phase-based priority keeps the budget distributed across the entire map.
  marks.sort((a,b)=>(a[3]*37%1)-(b[3]*37%1));
  const anchors=marks.slice(0,160);
  geometry.instanceCount = anchors.length;
  geometry.setAttribute('anchor', new THREE.InstancedBufferAttribute(new Float32Array(anchors.flat()),4));
  const geometryUniforms = { ...weatherUniforms, transport: { value: 0 } };
  const material = new THREE.ShaderMaterial({
    uniforms: geometryUniforms,
    transparent:true, depthWrite:false, side:THREE.DoubleSide,
    vertexShader:`
      attribute vec4 anchor;
      uniform float moving, transport;
      uniform vec2 wind;
      varying vec2 stripUV;
      varying float visibleAlpha;
      void main(){
        float strength=length(wind);
        vec2 direction=wind/sqrt(.17+.83*strength*strength);
        float elapsed=fract(transport+anchor.w);
        float density = mix(.09, .82, smoothstep(.025,1.,strength));
        float chosen = 1. - smoothstep(density-.07,density+.07,anchor.w);
        float fade=smoothstep(.05,.20,elapsed)*(1.-smoothstep(.57,.95,elapsed));
        vec2 xz=anchor.xz+direction*((elapsed-.5)*1.38+position.x*(.19+.28*strength));
        vec4 base=viewMatrix*vec4(xz.x,anchor.y+position.y*.029,xz.y,1.);
        gl_Position=projectionMatrix*base;
        stripUV=uv*2.-1.;
        visibleAlpha=moving*chosen*pow(strength,.78)*fade*.56;
      }`,
    fragmentShader:`
      varying vec2 stripUV;
      varying float visibleAlpha;
      void main(){
        float taper=pow(max(0.,1.-abs(stripUV.x)),.85);
        float a=visibleAlpha*taper*exp(-stripUV.y*stripUV.y*4.5);
        if(a<.015)discard;
        gl_FragColor=vec4(.96,.98,1.,a);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'ground-wind-cues';
  mesh.frustumCulled = false;
  mesh.raycast = () => {};
  let previous = 0;
  return {
    mesh,
    advance(time, strength) {
      geometryUniforms.transport.value += (time - previous) * (.18 + strength * .42);
      previous = time;
    },
    reset() { geometryUniforms.transport.value = previous = 0; },
    dispose() { geometry.dispose(); material.dispose(); },
  };
}
