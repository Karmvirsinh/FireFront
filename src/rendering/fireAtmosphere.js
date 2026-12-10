import { createFlameFront, flameFrontEdges, isBurningGround } from './flameFront.js';
import { createWindStreaks } from './windStreaks.js';
import * as THREE from 'three';
import { sampleTraversalHeight } from '../world/terrain.js';
import { FIRE_CONFIG } from '../simulation/fireConfig.js';
import { createWindClock } from './vegetationWind.js';

export const SMOKE_LIMIT = 144;
const COOL_WISP_SECONDS = 3.8;
const flameProfiles = {
  grass: {height:.27, radius:.12, count:2, smoke:.37},
  brush: {height:.57, radius:.145, count:3, smoke:.63},
  forest: {height:1.14, radius:.22, count:3, smoke:1},
  wood: {height:.34, radius:.12, count:2, smoke:.48},
  structure: {height:.99, radius:.26, count:5, smoke:1.4},
};

function phaseFor(index) {
  const n = Math.imul(index + 1, 0x9e3779b1);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

const inputs = `
attribute vec4 source;
attribute vec4 shape;
uniform float age, moving;
uniform vec2 wind, upperWind;
`;

const flameVertex = inputs + `
uniform float simulationTime;
varying vec2 plume;
varying float phase, joined;
void main() {
  float t = age * 4. + fract(shape.z) * 23.;
  float burn = clamp((simulationTime - shape.y) / shape.w, 0., 1.);
  float envelope = mix(.31, 1., smoothstep(0., .20, burn)) * (1. - .78 * smoothstep(.68, 1., burn));
  float h = uv.y;
  float stretch = 1. + moving * (.20 * sin(t) + .11 * sin(t * 1.7));
  vec2 lean = wind * h * h * min(source.w,.76) * envelope * .56;
  vec4 view = viewMatrix * vec4(source.x + lean.x, source.y + h * source.w * envelope * stretch, source.z + lean.y, 1.);
  // At steep viewing angles the vertical rise projects almost to zero.
  // Give each separated tongue broad, soft volume even from directly above.
  float topDown = smoothstep(.55, .96, abs(viewMatrix[1].z));
  view.y += topDown * h * shape.x * 1.6;
  view.x += position.x * shape.x * (.65 + .35 * envelope);
  gl_Position = projectionMatrix * view;
  phase = fract(shape.z);
  joined = step(1.,shape.z);
  plume = vec2(uv.x * 2. - 1., h);
}
`;
const flameFragment = `
uniform float age, moving, forkedTips;
varying vec2 plume;
varying float phase, joined;
void main() {
  float y = plume.y;
  float t = age * moving;
  float flow = y * 9. - t * 8. + phase * 28.;
  float bend = (.27 * sin(flow * .63) + .14 * sin(flow * 1.29)) * y;
  float belly = .21 * exp(-12. * (y-.32)*(y-.32));
  float width = (.65 * pow(1. - y, .66) + belly + .054) * (.89 + .14 * sin(flow));
  float split = smoothstep(.35, .83, y) * (.12 + .09 * sin(flow * .83));
  float x = plume.x - bend;
  float mainTongue = 1. - smoothstep(width * .25, width + .13, abs(x));
  float looseTongue = (1. - smoothstep(.045, .25, abs(x - split))) *
    smoothstep(.22, .48, y) * (.48 + .45 * sin(flow * .52));
  float alpha = max(mainTongue, looseTongue) * smoothstep(0., .075, y) *
    (1. - smoothstep(.67 + .14 * sin(flow * .31), 1., y));
  float curl = (1.-smoothstep(.07,.34,abs(x+.35*sin(flow*.43)))) *
    smoothstep(.10,.29,y)*(1.-smoothstep(.42,.79,y));
  alpha=max(alpha,curl*.48);
  // Add side tips to the reviewed silhouette. The union keeps every
  // part of the original main tongue at its original opacity.
  if (forkedTips > .5 && phase < .57) {
    float variant = floor(phase * 9.);
    float handed = mod(variant, 2.) < .5 ? -1. : 1.;
    float sideTop = .76 + .07*sin(t*2.2 + phase*51.);
    float rise = clamp((y-.29)/(sideTop-.29),0.,1.);
    float sideCenter = -handed * (.34 + .45*rise);
    float sideWidth = mix(.29,.018,rise*rise);
    float side = (1.-smoothstep(sideWidth*.56,sideWidth+.05,abs(x-sideCenter))) *
      smoothstep(.25,.43,y)*(1.-smoothstep(sideTop-.09,sideTop,y));
    float thirdRise = clamp((y-.28)/.35,0.,1.);
    float thirdWidth = mix(.21,.014,thirdRise);
    float third = (1.-smoothstep(thirdWidth*.56,thirdWidth+.04,
      abs(x-handed*(.42+.33*thirdRise)))) * smoothstep(.27,.41,y)*(1.-smoothstep(.55,.63,y));
    alpha=max(alpha,max(side*.83,variant >= 3. ? third*.70 : 0.));
  }
  if (alpha < .04) discard;
  float core = clamp(1. - abs(x) / max(width, .01) - y * .75, 0., 1.);
  vec3 red = vec3(.79, .045, .009);
  vec3 gold = vec3(1., .30, .025);
  vec3 pale = vec3(1., .79, .29);
  vec3 tint = mix(red, gold, smoothstep(.08, .47, alpha));
  tint = mix(tint, pale, smoothstep(.38, .94, core) * (1. - y));
  gl_FragColor = vec4(tint, alpha * .76 * mix(1., .38 + .62 * smoothstep(.10,.40,y), joined));
  #include <colorspace_fragment>
}
`;

const smokeVertex = inputs + `
varying vec2 stamp;
varying float alpha;
varying float seed;
varying float charcoal;
void main() {
  charcoal = source.w;
  float cycle = mix(2.8 + shape.x * .9, 5.6, step(.5,charcoal));
  float life = mix(fract(shape.z+.27), fract(age / cycle + shape.z), moving);
  float chill = shape.y < 0. ? 1. : clamp(1. - (age - shape.y) / 3.8, 0., 1.);
  alpha = shape.w * chill * smoothstep(.0, mix(.18,.085,charcoal), life) * (1. - smoothstep(mix(.53,.82,charcoal), 1., life));
  float loft = mix(2.2, 20., charcoal);
  float rise = life * loft;
  vec2 drift = mix(wind, upperWind, smoothstep(.10,.85,life)*charcoal);
  vec2 offset = drift * life * (0.32 + life * .68) * (1.4 + 13. * charcoal);
  offset += moving * vec2(sin(life * 6. + shape.z * 35.), cos(life * 5. + shape.z * 37.)) * life * .24;
  vec4 view = viewMatrix * vec4(source.x + offset.x, source.y + rise, source.z + offset.y, 1.);
  float radius = (.23 + life * (1.0 + 1.13 * charcoal)) * shape.x;
  view.xy += position.xy * radius;
  // Soft vertically elongated layers overlap instead of reading as separated puffs.
  view.xyz += viewMatrix[1].xyz * position.y * charcoal * (2.45 + life * 1.05);
  gl_Position = projectionMatrix * view;
  stamp = uv * 2. - 1.;
  seed = shape.z;
}
`;
const smokeFragment = `
uniform float smokeOpacity;
varying vec2 stamp;
varying float alpha;
varying float seed;
varying float charcoal;
void main() {
  float broad = length(stamp * vec2(.94, 1.));
  float lobes = sin(stamp.x * 9. + seed * 17.) * sin(stamp.y * 6. - seed * 24.) * .12;
  float cloud = 1. - smoothstep(.24, .98, broad + lobes);
  if (cloud * alpha * smokeOpacity < .008) discard;
  vec3 color = mix(vec3(.22, .22, .20), vec3(.42, .43, .41), smoothstep(-.7, .8, stamp.y));
  gl_FragColor = vec4(mix(color, color * .19, charcoal), cloud * alpha * smokeOpacity);
  #include <colorspace_fragment>
}
`;

function createBatch(name, template, capacity, uniforms, smoke = false) {
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.copy(template);
  template.dispose();
  for (const name of ['source', 'shape']) geometry.setAttribute(name,
    new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(THREE.DynamicDrawUsage));
  geometry.instanceCount = 0;
  const material = new THREE.ShaderMaterial({
    uniforms, vertexShader: smoke ? smokeVertex : flameVertex,
    fragmentShader: smoke ? smokeFragment : flameFragment,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped:false,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.renderOrder = smoke ? 3 : 2;
  mesh.frustumCulled = false;
  mesh.raycast = () => {};
  return {
    mesh,
    write(i, point, shape) {
      geometry.attributes.source.setXYZW(i, ...point);
      geometry.attributes.shape.setXYZW(i, ...shape);
    },
    finish(count) {
      geometry.instanceCount = count;
      for (const name of ['source', 'shape']) {
        const attribute = geometry.attributes[name];
        attribute.clearUpdateRanges();
        if (count) {
          attribute.addUpdateRange(0, count * 4);
          attribute.needsUpdate = true;
        }
      }
    },
    dispose() { geometry.dispose(); material.dispose(); },
  };
}

export function createFireAtmosphere(map, vegetationPoses) {
  const group = new THREE.Group();
  group.name = 'animated-fire-and-smoke';
  const windClock = createWindClock();
  let previousPhase = 0, simulationTime = 0;
  const uniforms = {forkedTips:{value:map.rendering?.forkedFlameTips?1:0}, smokeOpacity:{value:1}, simulationTime:{value:0}, age:{value:0}, moving:{value:1}, wind:{value:new THREE.Vector2()},upperWind:{value:new THREE.Vector2()}};
  const tongues = new THREE.PlaneGeometry(2, 1, 1, 5).translate(0, .5, 0);
  const flames = createBatch('animated-flame-tongues', tongues, map.cells.length * 3 + 5 * (map.buildings?.length ?? 0), uniforms);
  const smoke = createBatch('drifting-smoke', new THREE.PlaneGeometry(2, 2), SMOKE_LIMIT, uniforms, true);
  const streaks = map.navigation ? createWindStreaks(map, uniforms) : null;
  const front = createFlameFront(map, {...uniforms,cellSize:{value:map.cellSize}});
  group.add(flames.mesh, smoke.mesh, front.mesh);
  if (streaks) group.add(streaks.mesh);
  const origins = new Map((map.buildings ?? []).filter(b => b.burnableOrigin).map(b => [b.id, b]));
  const originCells = new Map([...origins.values()].map(b => [b.cells[0], b]));
  const emitters = new Map();
  let dirty = false;
  let expires = Infinity;
  function getEmitter(index, building, kind, seconds) {
    const pose = vegetationPoses?.get(index);
    const gx = building ? building.cells.reduce((sum, i) => sum + (i % map.width + .5), 0) / building.cells.length
      : pose?.gx ?? index % map.width + .5;
    const gz = building ? building.cells.reduce((sum, i) => sum + (Math.floor(i / map.width) + .5), 0) / building.cells.length
      : pose?.gz ?? Math.floor(index / map.width) + .5;
    return {
      index, kind, profile: flameProfiles[kind], x:(gx-map.width/2)*map.cellSize, z:(gz-map.height/2)*map.cellSize,
      y: building?.baseY ?? sampleTraversalHeight(map,gx,gz), height: pose?.height, radius:pose?.radius, building,
      roof: building ? (building.modular?.floors === 2 ? 1.48 : .93) : 0,
      phase: phaseFor(index), coolAt: -1, started: seconds,
      duration: building ? building.fireTiming?.collapse ?? 6
        : FIRE_CONFIG.fuelByType[kind] / FIRE_CONFIG.fuelPerSecond,
    };
  }
  function flush() {
    let tongues = 0, wisps = 0;
    expires = Infinity;
    const sources = [...emitters.values()];
    const linksByCell=new Map();
    for (const emitter of sources) if(isBurningGround(map,emitter))
      linksByCell.set(emitter.index,flameFrontEdges(map,emitters,emitter.index));
    front.replace(emitters,linksByCell);
    for (const emitter of sources) {
      const {kind, profile, x, y, z, roof, phase, coolAt} = emitter;
      if (coolAt >= 0) {
        expires = Math.min(expires, coolAt + COOL_WISP_SECONDS);
        continue;
      }
      const joined=linksByCell.get(emitter.index)?.some(Boolean) ? 1 : 0;
      const height = kind === 'forest' && emitter.height ? Math.max(.7, emitter.height * .95) : profile.height;
      for (let i = 0; i < profile.count; i++) {
        const angle = i * 2.4 + phase * 6.28;
        const root = i ? profile.radius * (kind === 'structure' ? 2.3 : 1.75) : 0;
        const size = .72 + .44 * phaseFor(emitter.index + i * 103);
        const crown=kind==='forest'&&i===2;
        const radius=crown?Math.min(.48,emitter.radius ?? .28):root;
        let anchorX=x+Math.cos(angle)*radius, anchorZ=z+Math.sin(angle)*radius;
        let anchorY=y+.03+(crown?height*.51:0)+(i%2===0?roof:0);
        const building=emitter.building, info=building?.modular;
        if(info?.threshold&&info.width&&info.depth){
          const side=[-.45,.43,-.22,.29,.02][i]*info.width*map.cellSize;
          const depth=[.40,.65,.72,.80,.47][i]*info.depth*map.cellSize;
          const gx=info.threshold.x, gz=info.threshold.z;
          anchorX=(gx-map.width/2)*map.cellSize+side*building.dz+depth*building.dx;
          anchorZ=(gz-map.height/2)*map.cellSize-side*building.dx+depth*building.dz;
          anchorY=y+[.17,.53,roof,roof*.85,roof+.18][i];
        }
        flames.write(tongues++, [anchorX,anchorY,anchorZ,height*size*(crown?.64:1)],
          [profile.radius*size*(crown?1.48:1.75),emitter.started,(phase+i*.33)%1+joined,emitter.duration]);
      }
    }
    // A stable priority spreads smoke across the fire and spends more of the
    // budget on heavily burning fuel. Cooling wisps have the lowest opacity.
    sources.sort((a,b) => Number(a.coolAt >= 0)-Number(b.coolAt >= 0)
      || (b.profile.smoke * .32 + b.phase) - (a.profile.smoke * .32 + a.phase));
    const smokePatches = new Set();
    for (const {profile,x,y,z,roof,phase,coolAt} of sources) {
      const cooling = coolAt >= 0;
      if (cooling && uniforms.age.value >= coolAt + COOL_WISP_SECONDS) continue;
      if (wisps >= SMOKE_LIMIT) break;
      const charcoal = !cooling && profile.smoke >= 1 ? .85 : 0;
      if (charcoal) {
        const patch = Math.floor(x/1.1)+','+Math.floor(z/1.1);
        if (smokePatches.has(patch)) continue;
        smokePatches.add(patch);
      }
      const pairPhase = charcoal ? phaseFor(Math.floor(x/1.1) * 71 + Math.floor(z/1.1)) : phase;
      const size = cooling ? .42 : profile.smoke * (charcoal ? 1.65 : 1);
      smoke.write(wisps++, [x,y+(cooling ? .05 : roof + profile.height * .52),z,charcoal],
        [size,coolAt,pairPhase,cooling ? .07 : charcoal ? .33 : .12 + size * .073]);
      if (!cooling && size >= 1 && wisps < SMOKE_LIMIT) {
        smoke.write(wisps++, [x,y+roof+profile.height*.56,z,charcoal], [size*.92,-1,(pairPhase+.5)%1,.31]);
      }
    }
    flames.finish(tongues);
    smoke.finish(wisps);
    dirty = false;
  }
  return {
    group,
    setTime(seconds) { simulationTime = seconds; },
    setSmokeOpacity(value) { uniforms.smokeOpacity.value = Math.max(0, Math.min(1, value)); smoke.mesh.visible = value > 0; },
    sync(index, cell, seconds = 0) {
      const building = originCells.get(index);
      if (cell.originId && !building) return;
      const kind = building ? 'structure' : map.cells[index].fuelType;
      if (!flameProfiles[kind] || map.cells[index].surfaceCover === 'mineral') return;
      const previous = emitters.get(index);
      if (cell.state === 'burning') {
        if (previous?.coolAt === -1) return;
        emitters.set(index, getEmitter(index, building, kind, seconds));
      } else if (previous && !building && cell.state === 'burned-hot') {
        if (previous.coolAt >= 0) return;
        previous.coolAt = uniforms.age.value;
      } else if (!emitters.delete(index)) return;
      dirty = true;
    },
    advance(seconds, weather, reducedMotion, paused) {
      const motion = windClock.advance(seconds, weather, paused);
      uniforms.age.value = motion.phase;
      if (!paused) uniforms.simulationTime.value = simulationTime;
      uniforms.moving.value = reducedMotion ? 0 : 1;
      uniforms.wind.value.set(reducedMotion ? 0 : motion.x, reducedMotion ? 0 : motion.z);
      const weight = 1 - Math.exp(-(motion.phase - previousPhase) / 2.2);
      previousPhase = motion.phase;
      const high = uniforms.upperWind.value;
      high.x += (motion.x - high.x) * weight;
      high.y += (motion.z - high.y) * weight;
      if (reducedMotion) high.set(0,0);
      streaks?.advance(motion.phase, Math.hypot(motion.x, motion.z));
      if (motion.phase >= expires) {
        for (const [index, emitter] of emitters) {
          if (emitter.coolAt >= 0 && motion.phase >= emitter.coolAt + COOL_WISP_SECONDS) emitters.delete(index);
        }
        dirty = true;
      }
      if (dirty) flush();
    },
    reset(weather) {
      streaks?.reset();
      emitters.clear();
      uniforms.age.value = 0;
      uniforms.simulationTime.value = simulationTime = 0;
      windClock.reset(weather);
      previousPhase = 0;
      uniforms.upperWind.value.set(0,0);
      flush();
    },
    dispose() { front.dispose(); flames.dispose(); smoke.dispose(); streaks?.dispose(); },
  };
}
