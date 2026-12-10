import { riverSample } from '../world/riverSurface.js';
import { basinSample } from '../world/waterSurface.js';

const smooth=(min,max,x)=>{
  const t=Math.max(0,Math.min(1,(x-min)/(max-min)));
  return t*t*(3-2*t);
};

export function sampleWaterMotion(water,x,z) {
  if(!water.river || (water.secondaryBasin&&basinSample(water.secondaryBasin,x,z).edge<=0)
    || (water.oxbow&&riverSample(water.oxbow,x,z).edge<=0))return [0,0,0];
  const main=riverSample(water.river,x,z,true);
  const branch=water.tributary && riverSample(water.tributary,x,z,true);
  const inlet=water.basin ? smooth(-2.1,.35,basinSample(water.basin,x,z).edge) : 1;
  const weight=branch ? smooth(-.25,1.5,main.edge)*(1-smooth(-.15,.7,branch.edge)) : 0;
  return [main.directionX+(branch ? (branch.directionX-main.directionX)*weight : 0),
    main.directionZ+(branch ? (branch.directionZ-main.directionZ)*weight : 0),inlet];
}

export function createWaterAnimationClock() {
  let previous, elapsed = 0;
  return {
    advance(seconds, paused = false) {
      if (previous !== undefined && !paused) elapsed += Math.max(0, Math.min(.1, seconds - previous));
      previous = seconds;
      return elapsed;
    },
    reset() { previous = undefined; elapsed = 0; },
  };
}

export function applyWaterMotion(material,enabled=true,vivid=false) {
  const time={value:0};
  const active={value:enabled?1:0};
  const earlier=material.onBeforeCompile.bind(material);
  const key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+(vivid?'-water-motion-v60':'-water-motion-v55');
  material.onBeforeCompile=(shader,renderer)=>{
    earlier(shader,renderer);
    shader.uniforms.currentTime=time;
    shader.uniforms.currentActive=active;
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
      attribute vec3 waterCurrent;
      varying vec3 vCurrent;
      varying vec2 vCurrentPosition;`).replace('#include <begin_vertex>',`#include <begin_vertex>
      vCurrent=waterCurrent;
      vCurrentPosition=position.xz;`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
      uniform float currentTime,currentActive;
      varying vec3 vCurrent;
      varying vec2 vCurrentPosition;
      float currentHash(vec2 p) { return fract(sin(dot(p,vec2(19.13,71.81)))*29741.39); }
      float currentNoise(vec2 p) {
        vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(currentHash(i), currentHash(i+vec2(1,0)), f.x),
          mix(currentHash(i+vec2(0,1)),currentHash(i+vec2(1,1)),f.x),f.y);
      }
`).replace('#include <color_fragment>',`#include <color_fragment>
        if(currentActive>.5) {
          ${vivid ? `
          vec2 p=vCurrentPosition;
          float flow=length(vCurrent.xy);
          vec2 direction=vCurrent.xy/max(.001,flow);
          vec2 normal=vec2(-direction.y,direction.x);
          float river=vCurrent.z*smoothstep(.1,.7,flow);

          // Transport two overlapping phases. Fading each phase before it
          // wraps keeps the individual streaks continuous between resets.
          float phase=fract(currentTime*.41);
          float shifted=fract(phase+.5);
          vec2 a=(p-direction*phase*1.65)*4.8;
          vec2 b=(p-direction*shifted*1.65)*4.8;
          vec2 widthOffset=normal*.50;
          float lineA=.49*currentNoise(a)+.34*currentNoise(a+direction*.72)
            +.17*currentNoise(a-widthOffset*1.3+direction*1.45);
          float lineB=.49*currentNoise(b)+.34*currentNoise(b+direction*.72)
            +.17*currentNoise(b-widthOffset*1.3+direction*1.45);
          float travel=mix(lineA,lineB,abs(2.*phase-1.));
          float streak=.19*smoothstep(.50,.82,travel)-.036;

          // Broken crests with two wave trains, separate from the current.
          float modulation=currentNoise(p*1.8);
          float warp=currentNoise(p*3.5+4.0);
          float wave=.61*sin(dot(p,vec2(12.3,6.9))-currentTime*2.45+modulation*5.3)
            +.39*sin(dot(p,vec2(-6.7,10.5))-currentTime*1.9+warp*4.5);
          float ripple=.105*smoothstep(.20,.89,wave)*smoothstep(.19,.60,modulation)-.016;
          diffuseColor.rgb+=vec3(.74,.94,.94)*mix(ripple,streak,river);
          ` : `
          vec2 positionOnWater=vCurrentPosition;
          vec2 downstream=vCurrent.xy;
          float lengthOfFlow=length(downstream);
          float riverStrength=vCurrent.z*smoothstep(.1,.7,lengthOfFlow);
          downstream/=max(lengthOfFlow,.01);
          float phase=fract(currentTime*.25);
          // The pattern stays in world space. Only its short translation
          // follows the local tangent, so a bend cannot rotate the entire
          // texture around the map origin and create a visible seam.
          vec2 positionScaled=positionOnWater*5.0;
          float streamA=currentNoise(positionScaled-downstream*phase*3.4);
          float streamB=currentNoise(positionScaled-downstream*fract(phase+.5)*3.4);
          float stream=mix(streamA,streamB,abs(2.0*phase-1.0));
          float wave=sin(dot(positionOnWater,vec2(6.4,4.0))-currentTime*1.35+
            sin(dot(positionOnWater,vec2(1.0,-1.8)))*1.8);
          float pondRipple=wave*(.28+.72*currentNoise(positionOnWater*.9));
          float tone=mix(pondRipple*.023,(stream-.48)*.085,riverStrength);
          diffuseColor.rgb+=vec3(.65,.86,.87)*tone;
          `}
        }`);
  };
  return (seconds,reducedMotion)=>{
    time.value=seconds;
    active.value=enabled&&(vivid||!reducedMotion)?1:0;
  };
}
