export function createDropField(drops,vivid=false) {
  const areas=drops.map(drop=>{
    const {points,cellSize}=drop;
    const padding=Math.max(...points.map(p=>p.radius))+(vivid?.85/cellSize:0);
    const left=Math.min(...points.map(p=>p.x))-padding;
    const right=Math.max(...points.map(p=>p.x))+padding;
    const top=Math.min(...points.map(p=>p.z))-padding;
    const bottom=Math.max(...points.map(p=>p.z))+padding;
    let walked=0;
    const segments=points.slice(1).map((b,i)=>{
      const a=points[i],dx=b.x-a.x,dz=b.z-a.z,span=Math.hypot(dx,dz);
      const offset=walked;
      walked+=span*cellSize;
      return {a,b,dx,dz,span,offset};
    });
    return {drop,segments,left,right,top,bottom};
  });
  const calm=[0,0,0,0,0];
  return (x,z,edge)=>{
    if(edge>.12)return calm;
    for(const {drop,segments,left,right,top,bottom} of areas){
      if(x<left||x>right||z<top||z>bottom)continue;
      let best, distance=Infinity, t=0;
      for(const segment of segments){
        const {a,dx,dz,span}=segment;
        const projected=((x-a.x)*dx+(z-a.z)*dz)/(span*span);
        const extension=vivid && segment===segments.at(-1) ? .85/(span*drop.cellSize) : 0;
        const u=Math.max(0,Math.min(1+extension,projected));
        const d=Math.hypot(x-a.x-u*dx,z-a.z-u*dz);
        if(d<distance){best=segment;distance=d;t=u;}
      }
      const {a,b,span,offset,dx,dz}=best;
      const radius=a.radius+(b.radius-a.radius)*Math.min(t,1);
      if(distance>=radius)continue;
      const traveled=offset+t*span*drop.cellSize;
      const lip=segments[drop.start].offset;
      const base=segments[drop.base].offset;
      const intensity=drop.kind==='waterfall'?1:.78;
      const grade=(a.level-b.level)/(span*drop.cellSize);
      const agitation=.35+.65*Math.max(0,Math.min(1,(grade-.10)/.45));
      const flow=Math.max(0,Math.min(1,(traveled-lip+.28)/.30,(base+.40-traveled)/.36));
      const foam=vivid ? Math.max(0,1-Math.abs(traveled-base-.26)/.60)
        : Math.max(0,1-Math.abs(traveled-base-.11)/.39);
      const cross=((z-a.z)*dx-(x-a.x)*dz)/(span*radius);
      const sheet = drop.kind==='waterfall' && grade>.65 ? flow : 0;
      return [traveled,cross,flow*intensity*agitation,foam*intensity,sheet];
    }
    return calm;
  };
}

export function applyWaterDropMaterial(material,vivid=false,sheets=false) {
  const clock={value:0};
  material.onBeforeCompile=shader=>{
    shader.uniforms.waterDropSeconds=clock;
    shader.vertexShader=shader.vertexShader.replace('#include <common>',
      '#include <common>\nattribute vec4 waterFlow; varying vec4 vWaterFlow;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvWaterFlow=waterFlow;');
    if (sheets) shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float waterfallSheet; varying float vWaterfallSheet;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWaterfallSheet=waterfallSheet;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
      uniform float waterDropSeconds;
      ${sheets ? 'varying float vWaterfallSheet;' : ''}
      varying vec4 vWaterFlow;
      float dropHash(vec2 p) { return fract(sin(dot(p,vec2(13.37,97.11)))*15731.77); }
      float dropNoise(vec2 p) {
        vec2 i=floor(p), f=fract(p);
        f=f*f*(3.0-2.0*f);
        return mix(mix(dropHash(i),dropHash(i+vec2(1.0,0.0)),f.x),
          mix(dropHash(i+vec2(0.0,1.0)),dropHash(i+vec2(1.0,1.0)),f.x),f.y);
      }`)
      .replace('#include <color_fragment>',`#include <color_fragment>
        if (vWaterFlow.z>0.0 || vWaterFlow.w>0.0) {
          float along=vWaterFlow.x, across=vWaterFlow.y;
          float middle=1.0-smoothstep(.53,.94,abs(across));
          ${vivid ? `
          // Longer threads read as a connected sheet on the steep face.
          // Shorter high-frequency patches form at impact and separate.
          float drift=along-waterDropSeconds*1.42;
          float sheet=dropNoise(vec2(drift*3.8,across*15.0));
          float ribbon=dropNoise(vec2(drift*8.3,across*20.0)+4.0);
          float streaks=vWaterFlow.z*middle*(.09+.50*smoothstep(.36,.76,sheet)
            +.14*smoothstep(.48,.89,ribbon));
          float poolDrift=along-waterDropSeconds*.84;
          float turbulence=dropNoise(vec2(poolDrift*16.0,across*13.0));
          float foam=dropNoise(vec2(poolDrift*25.0,across*22.0)+17.0);
          float spread=1.-smoothstep(.28+.29*(1.-vWaterFlow.w),.90,abs(across));
          float bubbles=vWaterFlow.w*spread*smoothstep(.39,.75,.67*foam+.33*turbulence)*.72;
          ${sheets ? `
          // The steep face pulls the surface highlights into quicker ribbons.
          // The receiving reach still uses the slower advected foam.
          float fallThread=dropNoise(vec2((along-waterDropSeconds*2.3)*2.8,across*24.0));
          streaks=mix(streaks,middle*(.35+.44*smoothstep(.27,.83,fallThread)),vWaterfallSheet);
          ` : ''}
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.67,.88,.85),min(${sheets ? '.83' : '.78'},streaks+bubbles));
          ` : `
          float drift=along-waterDropSeconds*.65;
          float ribbon=dropNoise(vec2(drift*3.0,across*13.0));
          float foam=dropNoise(vec2(drift*19.0,across*24.0)+17.0);
          float streaks=vWaterFlow.z*middle*(.085+.25*smoothstep(.46,.84,ribbon));
          float bubbles=vWaterFlow.w*middle*smoothstep(.42,.87,foam)*.39;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.52,.74,.70),min(.47,streaks+bubbles));
          `}
        }`);
  };
  material.customProgramCacheKey=()=> sheets ? 'water-drop-v61' : vivid ? 'water-drop-v60' : 'water-drop-v54';
  return (seconds,reducedMotion)=>{clock.value=!vivid&&reducedMotion?0:seconds;};
}
