import { bridgeFireContacts } from '../../simulation/bridgeFireContacts.js';
import { terrainTrailEdge } from './trailTerrain.js';
import { findPath } from '../../agents/findPath.js';
import { getSafeCells } from '../mapContract.js';
import { riverSample } from '../riverSurface.js';
import { rasterWaterFootprint, sampleWaterSurface } from '../waterSurface.js';
import { sampleTerrainHeight } from '../terrain.js';
import { addSeededWater, validateWaterMap } from './addSeededWater.js';
import { V20_SETTINGS, V20_VERSION, V18_SETTINGS, V18_VERSION, V19_SETTINGS, V19_VERSION, seedStream } from './seed.js';

const SHOULDER = 1.55;
const MAX_RADIUS = 2.85;
const smooth = t => {
  const u = Math.min(1, Math.max(0,t));
  return u*u*(3-2*u);
};

export function lowlandPath(map, heights, protectedCells, axis, direction, random, anchor, mode, trailPenalty, corridor, natural = false) {
  const length = axis==='x' ? map.width : map.height;
  const breadth = axis==='x' ? map.height : map.width;
  const index = (u,v) => axis==='x' ? v*map.width+u : u*map.width+v;
  const fixedRow = anchor ? (direction===1 ? anchor.u : length-1-anchor.u) : null;
  const naturalStart = 9+Math.floor(random()*22);
  const first = mode ? 0 : Math.min(naturalStart, fixedRow===null ? Infinity : fixedRow-8);
  const lastRow = corridor?.lastRow ?? (mode === 'lake-inlet' ? length - 17 - Math.floor(random() * 22) : length - 1);
  if (mode && fixedRow !== null && fixedRow >= lastRow-5) return null;
  const start = corridor?.start ?? 11+random()*(breadth-22), end = corridor?.end ?? 11+random()*(breadth-22);
  const wave = (mode === 'meandering-reach' ? 14 : 6)+random()*10, phase = random()*Math.PI*2;
  const costs = new Float64Array(length*breadth).fill(Infinity);
  const parents = new Int16Array(length*breadth).fill(-1);
  const coord = row => direction===1 ? row : length-1-row;
  for (let row=first;row<=lastRow;row++) {
    const u = coord(row);
    const t = (row-first)/(lastRow-first);
    const guide = corridor?.middle != null && !anchor
      ? start+(end-start)*t+(corridor.middle-(start+end)/2)*4*t*(1-t)+(natural ? 0 : Math.sin(t*2*Math.PI+phase)*wave)
      : anchor
      ? anchor.v+(row<fixedRow ? (start-anchor.v)*(fixedRow-row)/Math.max(1,fixedRow-first)
        : (end-anchor.v)*(row-fixedRow)/Math.max(1,lastRow-fixedRow))
        +(natural ? 0 : Math.sin((row-fixedRow)*.09)*wave)
      : start+(end-start)*t+(natural ? 0 : Math.sin(t*2*Math.PI+phase)*wave);
    const margin = corridor?.end != null ? Math.max(0,Math.min(7,lastRow-row)) : 7;
    for (let v=margin;v<breadth-margin;v++) {
      if ((row===first && corridor?.start != null && v!==start)
        || (row===lastRow && corridor?.end != null && v!==end)) continue;
      const i = index(u,v);
      if (protectedCells[i] || (anchor && Math.abs(row-fixedRow)<=3 && v!==anchor.v)) continue;
      const cost = heights[i]*1.15+(v-guide)**2*(corridor?.strength ?? .012)
        + (map.navigation.allowedCells[i] ? 1.3 : 0) + (trailPenalty?.[i] ?? 0);
      if (row===first) {
        costs[i] = cost;
        continue;
      }
      for (let dv=-1;dv<=1;dv++) {
        if(v+dv<0 || v+dv>=breadth) continue;
        const previous = index(coord(row-1),v+dv);
        const next = costs[previous]+cost+Math.abs(dv)*.22
          + Math.max(0, heights[i]-heights[previous]) * 8;
        if (next >= costs[i]) continue;
        costs[i] = next;
        parents[i] = previous;
      }
    }
  }
  const edge = Array.from({length:breadth},(_,v)=>index(coord(lastRow),v));
  let last = edge.reduce((a,b)=>costs[a]<costs[b]?a:b);
  if (!Number.isFinite(costs[last])) return null;
  const points = [];
  for (;last>=0;last=parents[last]) points.push({x:last%map.width+.5,z:Math.floor(last/map.width)+.5});
  points.reverse();
  // Round the raster route's corners and give long straights small bends.
  // Keep the seeded crossing anchor straight where it meets a trail.
  const side=axis==='x'?'z':'x';
  const lateral=points.map(p=>p[side]);
  for (let i=1;i<points.length-1;i++) {
    const row=first+i;
    const freedom = fixedRow===null ? 1 : smooth((Math.abs(row-fixedRow)-3)/5);
    let sum=0, weights=0;
    for(let offset=-6;offset<=6;offset++) {
      const weight=7-Math.abs(offset);
      sum+=lateral[Math.max(0,Math.min(lateral.length-1,i+offset))]*weight;
      weights+=weight;
    }
    const edgeFade=smooth(Math.min(i,points.length-1-i)/7);
    const bend=natural ? 0 : Math.sin(i*.27+phase)*1.55 + Math.sin(i*.13+phase*.7)*1.8;
    points[i][side] += (sum/weights-lateral[i]+bend*edgeFade)*freedom;
  }
  if (mode) {
    const source = {...points[0]};
    source[axis] -= direction*.5;
    points.unshift(source);
  }
  if (mode !== 'lake-inlet') {
    const outlet = {...points.at(-1)};
    if (corridor?.end != null) outlet[side] += end === 0 ? -.5 : .5;
    else outlet[axis] += direction*.5;
    points.push(outlet);
  }
  // The water surface drops toward the outlet. Local low spots cap the
  // profile, while a cut limit below rejects uphill routes through ridges.
  let level = Infinity;
  const widthPhase = random()*Math.PI*2;
  const widths = natural ? points.map((p,i) => {
    const a=points[Math.max(0,i-2)], b=points[Math.min(points.length-1,i+2)];
    const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
    const nx=-dz/d,nz=dx/d;
    const ground=sampleTerrainHeight(map,p.x,p.z);
    const banks=[-1,1].map(side=>sampleTerrainHeight(map,p.x+nx*4*side,p.z+nz*4*side));
    const confinement=Math.max(0,Math.max(...banks)-ground);
    return Math.max(1.85,2.66-.78*confinement);
  }) : null;
  for (const [i,p] of points.entries()) {
    const window = widths?.slice(Math.max(0,i-5),i+6);
    p.radius = window ? window.reduce((sum,r)=>sum+r,0)/window.length
      : (mode === 'meandering-reach' ? 2.52 : 2.25)+.52*Math.sin(i*.095+widthPhase)+.08*Math.cos(i*.27);
    p.level = level = Math.min(level-.0025, sampleTerrainHeight(map,p.x,p.z)-.12);
  }
  return { axis, direction, points, ...(mode ? { kind:mode } : {}) };
}

function crossingRuns(map, affected, wet, reject) {
  const remaining = new Set(affected), bridges = [];
  while (remaining.size) {
    const trail = [remaining.values().next().value];
    remaining.delete(trail[0]);
    for (let k=0;k<trail.length;k++) {
      const i=trail[k], x=i%map.width;
      for (const j of [i-map.width,i+map.width,x?i-1:-1,x<map.width-1?i+1:-1]) {
        if (remaining.delete(j)) trail.push(j);
      }
    }
    trail.sort((a,b)=>a-b);
    const axis = trail.every(i=>Math.floor(i/map.width)===Math.floor(trail[0]/map.width)) ? 'x' : 'z';
    const step = axis==='x' ? 1 : map.width, side = axis==='x' ? map.width : 1;
    if (trail.some((i,n)=>i!==trail[0]+n*step)) return reject('bent or branched wet trail', trail);
    if (trail.some(i=>map.cells[i].terrain!=='route'
      || map.navigation.allowedCells[i-side] || map.navigation.allowedCells[i+side])) {
      return reject('lateral trail junction', trail);
    }
    const banks = [trail[0]-step,trail.at(-1)+step];
    if (banks.some(i=>!map.navigation.allowedCells[i] || wet.has(i))) return reject('no dry bridge approach');
    bridges.push({cells:trail,banks,axis});
  }
  return bridges;
}

export function carveWaterCourse(base, water, protectedCells, reject, shaped = false, {preserveLowerBed=false} = {}) {
  const {river, basin} = water;
  const surface = base.elevation.surface, heights=surface.cornerHeights.slice();
  const rx=base.width/surface.width, rz=base.height/surface.height;
  const sample = shaped ? (x,z) => sampleWaterSurface(water,x,z) : (x,z) => riverSample(river,x,z);
  const affected = [];
  let wet = new Set(), samples;
  if (shaped) {
    for (const i of protectedCells) {
      if (sample(i%base.width+.5, Math.floor(i/base.width)+.5).edge <= SHOULDER+1.4) {
        return reject('camp or facility setback');
      }
    }
    samples = heights.map((_,i) => sample(i%(surface.width+1)*rx,Math.floor(i/(surface.width+1))*rz));
    wet = rasterWaterFootprint(base,samples);
    for (const i of wet) {
      if (protectedCells.has(i)) return reject('camp or facility setback');
      if (base.navigation.allowedCells[i]) affected.push(i);
    }
  } else for (let i=0;i<base.cells.length;i++) {
    const {edge} = sample(i%base.width+.5,Math.floor(i/base.width)+.5);
    // Reserve cells touched by the river's fine triangles and bank grading.
    if (edge <= .95) {
      wet.add(i);
      if (base.navigation.allowedCells[i]) affected.push(i);
    }
    if (edge > SHOULDER+1.29) continue;
    if (protectedCells.has(i)) return reject('camp or facility setback');
  }
  const bridges = crossingRuns(base,affected,wet,(reason,trail)=>reject(reason,trail,wet));
  if (!bridges) return null;
  // Preserve every vertex of every fine triangle used by a dry trail cell.
  // This lets the shoulder taper against curved approaches without changing
  // their already validated slope or deck-to-trail height at the joint.
  const stride = surface.width+1, locked = new Uint8Array(heights.length);
  for (let i=0;i<base.cells.length;i++) {
    if (!base.navigation.allowedCells[i] || wet.has(i)) continue;
    const x=i%base.width,z=Math.floor(i/base.width);
    for (let iz=Math.floor(z*surface.height/base.height);iz<=Math.ceil((z+1)*surface.height/base.height);iz++)
      for (let ix=Math.floor(x*surface.width/base.width);ix<=Math.ceil((x+1)*surface.width/base.width);ix++)
        locked[iz*stride+ix]=1;
  }
  for (let z=0;z<=surface.height;z++) for (let x=0;x<=surface.width;x++) {
    const i=z*(surface.width+1)+x;
    const {edge,level,offset:sectionOffset}=samples?.[i] ?? sample(x*rx,z*rz);
    if (edge>SHOULDER) continue;
    // A broad lake need not get deeper the farther it is from shore.
    // Keep the same bank grade and excavation limit for the bounded bed.
    const offset = sectionOffset ?? (!river && basin?.maxDepth != null ? Math.max(-basin.maxDepth, edge*.23) : edge*.23);
    const original=heights[i], target=level+offset;
    const weight=1-smooth(edge/SHOULDER);
    if (edge<=0 && original-target>2.15) return reject('cut too deep');
    const cx=Math.min(base.width-1,Math.floor(x*rx)), cz=Math.min(base.height-1,Math.floor(z*rz));
    if (edge<.35 && base.navigation.allowedCells[cz*base.width+cx] && original<level+.035) return reject('insufficient deck clearance');
    if (locked[i]) {
      // A candidate must leave a continuous wetted core through the crossing.
      if (shaped ? edge < -1e-7 && original >= level : edge < -.65 && original > level) {
        return reject('dry trail blocks channel core');
      }
      continue;
    }
    heights[i] += (preserveLowerBed ? Math.min(0,target-original) : target-original)*weight;
  }
  const map = {...base, cells:base.cells.slice(),
    elevation:{...base.elevation,surface:{...surface,cornerHeights:heights}},
    water:{...water,wetCells:[...wet],bridges,...(bridges.length?{trailElevation:base.elevation}:{})}};
  if (river?.points.some(p=>sampleTerrainHeight(map,p.x,p.z)>=(shaped?sample(p.x,p.z).level:p.level)-.05)
    || water.oxbow?.points.some(p=>sampleTerrainHeight(map,p.x,p.z)>=p.level-(p.section?.[2]<.13?.018:.05))
    || (basin && sampleTerrainHeight(map,basin.x,basin.z)>=basin.level-.05)) return reject('channel center too shallow');
  map.elevation.cornerHeights=base.elevation.cornerHeights.map((_,i)=>
    sampleTerrainHeight(map,i%(map.width+1),Math.floor(i/(map.width+1))));
  for (const i of wet) map.cells[i]={terrain:'water',walkable:false,fuelType:'none',surfaceCover:'bare'};
  for (const b of bridges) for (const i of b.cells) {
    map.cells[i]={terrain:'bridge',walkable:true,fuelType:'wood',surfaceCover:'bare'};
  }
  return map;
}

export function narrowCrossing(river, trail, width, minimum = 1.15) {
  const points = river.points.map(point => {
    const distance = Math.min(...trail.map(i=>Math.hypot(point.x-i%width-.5,
      point.z-Math.floor(i/width)-.5)));
    const taper = 1-smooth((distance-2)/4);
    return {...point,radius:point.radius+(minimum-point.radius)*taper};
  });
  return {...river,points};
}

export function extendWoodenApproaches(map, protectedCells) {
  const wet = new Set(map.water.wetCells);
  const allowed = map.navigation.allowedCells;
  for (const bridge of map.water.bridges) {
    const step = bridge.axis === 'x' ? 1 : map.width;
    const side = bridge.axis === 'x' ? map.width : 1;
    for (const end of [0, 1]) {
      const approach = bridge.banks[end];
      const next = approach + (end === 0 ? -step : step);
      const deckEnd = end === 0 ? bridge.cells[0] : bridge.cells.at(-1);
      const original = map.cells[approach];
      // Keep a dry trail landing and keep the plank run clear of junctions.
      if (original.terrain !== 'route' || map.cells[next]?.terrain !== 'route'
        || !allowed[next] || wet.has(approach) || wet.has(next) || protectedCells.has(approach)
        || map.water.bridges.some(other => other !== bridge && other.banks.includes(approach))
        || allowed[approach-side] || allowed[approach+side]) continue;

      map.cells[approach] = {...original, terrain:'bridge', fuelType:'wood', surfaceCover:'bare'};
      const contacts = bridgeFireContacts(map).get(approach) ?? [];
      const reachesVegetation = contacts.some(i => map.cells[i].terrain === 'vegetation'
        && map.cells[i].fuelType !== 'none');
      if (!reachesVegetation || !terrainTrailEdge(map,approach,next)
        || !terrainTrailEdge(map,approach,deckEnd)) {
        map.cells[approach] = original;
        continue;
      }
      if (end === 0) bridge.cells.unshift(approach);
      else bridge.cells.push(approach);
      bridge.banks[end] = next;
    }
  }
}

export function addSeededRiver(base, { onRejection, legacy = false, woodenApproaches = true } = {}) {
  const settings = legacy ? V18_SETTINGS : woodenApproaches ? V20_SETTINGS : V19_SETTINGS;
  const profileVersion = legacy ? V18_VERSION : woodenApproaches ? V20_VERSION : V19_VERSION;
  const version = map => ({...map,generation:{...map.generation,version:profileVersion,settings:{...settings}}});
  const reject = reason => { onRejection?.(reason); return null; };
  const seed = base.generation.seed, random = seedStream(seed,'river-profile-v1');
  const profile = random();
  if (profile >= .9) return validateWaterMap(version(base));
  if (profile < .7) {
    const protectedCells = new Set([...base.spawnCells,...base.camps.flatMap(c=>[
      ...c.clearingCells,...c.setbackCells,...c.connectionCells,
    ]),...base.buildings.flatMap(b=>[...b.cells,b.entrance])]);
    const exclusion = new Uint8Array(base.cells.length);
    for (const i of protectedCells) {
      const x=i%base.width,z=Math.floor(i/base.width);
      const pad=Math.ceil(MAX_RADIUS+SHOULDER+1.29);
      for (let dx=-pad;dx<=pad;dx++) for (let dz=-pad;dz<=pad;dz++) {
        if (Math.hypot(dx,dz)>pad || x+dx<0 || x+dx>=base.width || z+dz<0 || z+dz>=base.height) continue;
        exclusion[(z+dz)*base.width+x+dx]=1;
      }
    }
    const heights = base.cells.map((_,i)=>sampleTerrainHeight(base,i%base.width+.5,Math.floor(i/base.width)+.5));
    const goals=getSafeCells(base), clear=new Uint8Array(base.cells.length), used=new Set();
    for (const spawn of base.spawnCells) for (const i of findPath(base,spawn,goals,clear)??[]) used.add(i);
    const anchors = [];
    for (const i of used) {
      if (base.cells[i].terrain!=='route') continue;
      const x=i%base.width,z=Math.floor(i/base.width);
      if (x<12 || z<12 || x>=base.width-12 || z>=base.height-12 || exclusion[i]) continue;
      for (const axis of ['x','z']) {
        const step=axis==='x'?base.width:1, side=axis==='x'?1:base.width;
        if ([-4,-3,-2,-1,0,1,2,3,4].some(n=>{
          const j=i+n*step;
          return base.cells[j].terrain!=='route' || base.navigation.allowedCells[j-side]
            || base.navigation.allowedCells[j+side];
        })) continue;
        const u=axis==='x'?x:z,v=axis==='x'?z:x;
        anchors.push({axis,u,v,rank:heights[i]*.25+random()});
      }
    }
    anchors.sort((a,b)=>a.rank-b.rank);
    const finish = map => {
      if (!legacy && woodenApproaches) {
        extendWoodenApproaches(map,protectedCells);
        return validateWaterMap(map);
      }
      return map;
    };
    let firstValid = null;
    const narrowRetries = [];
    for (let attempt=0;attempt<12+Math.min(anchors.length,12)*2;attempt++) {
      const stream=seedStream(seed,'river-channel-v1',attempt);
      const anchor=attempt<12 ? null : anchors[Math.floor((attempt-12)/2)];
      const axis=anchor?.axis ?? (attempt%2===0?'x':'z');
      const direction=anchor ? (attempt%2===0?1:-1) : (attempt%4<2?1:-1);
      const river=lowlandPath(base,heights,exclusion,axis,direction,stream,anchor);
      if (!river) {
        reject('no route to outlet');
        continue;
      }
      const candidate=carveWaterCourse(base,{river},protectedCells,(reason,trail)=>{
        if (!legacy && trail) narrowRetries.push({river,trail});
        return reject(reason);
      });
      if (!candidate) continue;
      const map=validateWaterMap(version(candidate));
      if (map.water.bridges.some(b=>b.cells.some(i=>used.has(i)))) return finish(map);
      firstValid??=map;
    }
    if (firstValid) return finish(firstValid);
    // Retry only after the original search failed. The narrow section widens
    // back into the existing channel over several cells on both approaches.
    // A bend or junction that still intersects the wet channel is rejected.
    for (const {river,trail} of narrowRetries) {
      const candidate=carveWaterCourse(base,{river:narrowCrossing(river,trail,base.width)},protectedCells,
        reason=>reject('narrow retry: '+reason));
      if (!candidate) continue;
      const map=validateWaterMap(version(candidate));
      if (map.water.bridges.some(b=>b.cells.some(i=>used.has(i)))) return finish(map);
      firstValid??=map;
    }
    if (firstValid) return finish(firstValid);
  }
  return version(addSeededWater(base));
}
