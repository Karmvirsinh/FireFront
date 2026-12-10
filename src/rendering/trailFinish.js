import { createNoise2D } from 'simplex-noise';
import { seedStream } from '../world/generation/seed.js';
import { treadPoint, treadSegments } from '../world/generation/trailTread.js';

// Match the tread texture's linear sampling at a world/grid position.
export function trailCoverageAt(map, texture, x, z) {
  if (!texture) return 0;
  const { data, width, height } = texture;
  const px = x * width / map.width - .5, pz = z * height / map.height - .5;
  const ax = Math.floor(px), az = Math.floor(pz), u = px - ax, v = pz - az;
  const at = (i, j) => data[(Math.min(height - 1, Math.max(0, j)) * width + Math.min(width - 1, Math.max(0, i))) * 4] / 255;
  return (at(ax, az) * (1 - u) + at(ax + 1, az) * u) * (1 - v)
    + (at(ax, az + 1) * (1 - u) + at(ax + 1, az + 1) * u) * v;
}

export function createTrailFinish(map, size = 512) {
  const pixels = new Uint8Array(size * size * 4);
  const noise = createNoise2D(seedStream(map.generation.seed, 'tread-wear'));
  const joined=map.rendering?.joinedTread;
  const activity = map.buildings.map(b=>({x:b.entrance%map.width+.5,z:Math.floor(b.entrance/map.width)+.5}));
  for (const bridge of map.water?.bridges ?? []) {
    activity.push(...bridge.banks.map(i=>treadPoint(map,i)));
  }
  const scale=size/map.width;
  for (const line of map.pathNetwork.treadLines) {
    for (const [a,b] of treadSegments(map, line)) {
      const dx=b.x-a.x,dz=b.z-a.z, length2=dx*dx+dz*dz;
      if (!length2) continue;
      const core=activity.reduce((max,p)=>Math.max(max,1-Math.hypot(p.x-a.x,p.z-a.z)/9),0);
      const earth=Math.min(1,Math.max(core*.9,noise(a.x*.055,a.z*.055)*.55+.48));
      const halfWidth=.19+.26*earth;
      const pad=joined?.95:halfWidth+.45;
      const bounds=(a,b)=>[Math.max(0,Math.floor((Math.min(a,b)-pad)*scale)),
        Math.min(size-1,Math.ceil((Math.max(a,b)+pad)*scale))];
      const [x0,x1]=bounds(a.x,b.x),[z0,z1]=bounds(a.z,b.z);
      for(let pz=z0;pz<=z1;pz++)for(let px=x0;px<=x1;px++){
        const x=(px+.5)/scale,z=(pz+.5)/scale;
        const cell=map.cells[Math.floor(z)*map.width+Math.floor(x)];
        if (cell.terrain==='building' || cell.terrain==='water' || cell.terrain==='bridge') continue;
        const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/length2));
        const d=Math.hypot(x-a.x-t*dx,z-a.z-t*dz);
        const busyness=joined?activity.reduce((max,p)=>Math.max(max,1-Math.hypot(p.x-x,p.z-z)/9),0):0;
        const wear=joined?Math.min(1,Math.max(busyness*.90,.44+noise(x*.061,z*.061)*.50)):earth;
        const radius=joined?.22+.16*wear:halfWidth;
        const jitter=noise(x*.73,z*.73)*.055;
        const alpha=Math.max(0,Math.min(1,(radius+.21+jitter-d)/.35));
        let cover=joined?alpha*alpha*(3-2*alpha):Math.max(0,Math.min(1,(halfWidth+.23+jitter-d)/.30));
        if(!joined&&!['route','start','camp'].includes(cell.terrain))cover*=.33;
        const k=(pz*size+px)*4;
        if(cover*255<=pixels[k])continue;
        pixels[k]=Math.round(cover*255);pixels[k+1]=Math.round(wear*255);
        pixels[k+2]=Math.round(Math.max(0,1-Math.abs(d-radius)/.33)*255);
        pixels[k+3]=255;
      }
    }
  }
  return pixels;
}
