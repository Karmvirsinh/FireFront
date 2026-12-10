import { BufferAttribute, MeshDepthMaterial, RGBADepthPacking, Vector2 } from 'three';
import { DEFAULT_WEATHER, WEATHER_LIMITS, WIND_DIRECTIONS } from '../simulation/weather.js';

const strengths={grass:.20,brush:.13,crown:.085,field:.32,fieldUnderstory:.12,sturdyBrush:.075};

export function windResponse(speed) {
  const ratio=Math.max(0,Math.min(1,speed/WEATHER_LIMITS.speedKmh.max));
  return ratio**1.12;
}

export function createWindClock() {
  let previous, phase=0, x=0, z=0;
  const target=weather=>{
    const [dx,dz]=WIND_DIRECTIONS[weather.direction];
    const strength=windResponse(weather.speedKmh);
    return [dx*strength,dz*strength];
  };
  return {
    reset(weather=DEFAULT_WEATHER) {
      phase=0;
      [x,z]=target(weather);
      previous=undefined;
    },
    advance(now,weather=DEFAULT_WEATHER,paused=false) {
      const dt=previous===undefined?0:Math.max(0,Math.min(.10,now-previous));
      previous=now;
      if(!paused){
        const [tx,tz]=target(weather);
        const easing=1-Math.exp(-dt/0.55);
        x+=(tx-x)*easing;
        z+=(tz-z)*easing;
        phase+=dt;
      }
      return {phase,x,z};
    },
  };
}

const declaration=`
  attribute float plantFlex;
  uniform vec2 plantWind;
  uniform float plantTime,plantWindEnabled,steadyGusts,treeMotionBoost;
  attribute float crownExposure;
`;

const bend=`
  #ifdef USE_INSTANCING
    if(plantWindEnabled>.5 && plantFlex!=0.0) {
      vec2 anchor=instanceMatrix[3].xz;
      float gust=sin(dot(anchor,vec2(.54,.39))-plantTime*2.3);
      float local=dot(anchor,vec2(2.07,1.63));
      vec2 idle=vec2(sin(local+plantTime*2.05),sin(local*1.09-plantTime*1.71))*.035;
      float amplitude=.76+.20*gust;
      if(plantFlex<0.0) {
        vec2 heading=plantWind/max(length(plantWind),.01);
        float wave=sin(dot(anchor,heading)*1.65+sin(dot(anchor,vec2(.20,.29)))*.65-plantTime*3.2);
        float xWave=sin(anchor.x*sign(plantWind.x)*1.65+sin(dot(anchor,vec2(.20,.29)))*.65-plantTime*3.2);
        float zWave=sin(anchor.y*sign(plantWind.y)*1.65+sin(dot(anchor,vec2(.20,.29)))*.65-plantTime*3.2);
        // Weight each travelling phase by its signed vector component's magnitude.
        // At reversal the old component falls to zero before its phase flips.
        float axisWave=dot(abs(plantWind),vec2(xWave,zWave))/max(.04,abs(plantWind.x)+abs(plantWind.y));
        amplitude=.63+.35*mix(wave,axisWave,steadyGusts);
      }
      float exposure = crownExposure;
      float windDrive = smoothstep(.25,.95,length(plantWind));
      float treeSize = length(instanceMatrix[1].xyz);
      float young = 1. - smoothstep(.55,.84,treeSize);
      float upperTree = 1. + treeMotionBoost * exposure * windDrive * (.38 + .28 * young);
      vec2 displacement=(plantWind*amplitude*upperTree+idle)*abs(plantFlex);
      vec2 localX=instanceMatrix[0].xz,localZ=instanceMatrix[2].xz;
      transformed.x+=dot(displacement,localX)/max(dot(localX,localX),.00001);
      transformed.z+=dot(displacement,localZ)/max(dot(localZ,localZ),.00001);
    }
  #endif
`;

export function attachWindMaterial(material,uniforms) {
  const compile=material.onBeforeCompile.bind(material);
  const key=material.customProgramCacheKey();
  material.onBeforeCompile=(shader,renderer)=>{
    compile(shader,renderer);
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>\n${declaration}`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>\n${bend}`);
  };
  material.customProgramCacheKey=()=>key+'-vegetation-wind-v56';
}

export function createVegetationWind(meshes, {emphasizeFields=false}={}) {
  const clock=createWindClock();
  const uniforms={plantWind:{value:new Vector2()},plantTime:{value:0},plantWindEnabled:{value:1},steadyGusts:{value:emphasizeFields?1:0},treeMotionBoost:{value:emphasizeFields?1:0}};
  const materials=new Map();
  const depth=new MeshDepthMaterial({depthPacking:RGBADepthPacking});
  attachWindMaterial(depth,uniforms);
  const maskedDepths = new Map();
  for(const mesh of meshes){
    const role=mesh.userData.vegetationRole;
    const wood=emphasizeFields && role==='wood';
    const strength=wood ? .028 : emphasizeFields && role==='field' ? .40 : strengths[role];
    if(!strength)continue;
    const geometry=mesh.geometry, position=geometry.getAttribute('position');
    const {min,max}=geometry.boundingBox, height=Math.max(.001,max.y-min.y);
    const flex=new Float32Array(position.count), canopy=new Float32Array(position.count);
    for(let i=0;i<flex.length;i++){
      const h=Math.max(0,Math.min(1,(position.getY(i)-min.y)/height));
      const bendHeight=wood ? Math.max(0,(h-.58)/.42) : h;
      flex[i]=(role.startsWith('field')?-strength:strength)*bendHeight*bendHeight;
      canopy[i]=role==='crown' ? .45+.55*h : 0;
    }
    geometry.setAttribute('crownExposure',new BufferAttribute(canopy,1));
    geometry.setAttribute('plantFlex',new BufferAttribute(flex,1));
    if(!materials.has(mesh.material)){
      const copy=mesh.material.clone();
      attachWindMaterial(copy,uniforms);
      materials.set(mesh.material,copy);
    }
    mesh.material=materials.get(mesh.material);
    const {map, alphaTest} = mesh.material;
    if (map && alphaTest > 0) {
      if (!maskedDepths.has(map)) {
        const masked = new MeshDepthMaterial({depthPacking:RGBADepthPacking,map,alphaTest});
        attachWindMaterial(masked,uniforms);
        maskedDepths.set(map,masked);
      }
      mesh.customDepthMaterial=maskedDepths.get(map);
    } else mesh.customDepthMaterial=depth;
  }
  return {
    reset:weather=>clock.reset(weather),
    advance(now,weather,{paused=false,enabled=true}={}){
      const motion=clock.advance(now,weather,paused);
      uniforms.plantTime.value=motion.phase;
      uniforms.plantWind.value.set(motion.x,motion.z);
      uniforms.plantWindEnabled.value=enabled?1:0;
    },
    dispose(){
      depth.dispose();
      for (const material of maskedDepths.values()) material.dispose();
      for(const material of materials.values())material.dispose();
    },
  };
}
