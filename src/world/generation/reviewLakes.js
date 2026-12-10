import { findPath } from '../../agents/findPath.js';
import { getSafeCells } from '../mapContract.js';
import { sampleTerrainHeight } from '../terrain.js';
import { basinSample } from '../waterSurface.js';
import { carveWaterCourse } from './addSeededRiver.js';
import { seedStream } from './seed.js';

const tau = 2 * Math.PI;
const forms = {
  valley: { ratio: .44, skew: .12 },
  cove: { ratio: .57, skew: .24 },
  'broad-armed': { ratio: .71, skew: .16 },
};
const sizes = {
  medium: [13, 18],
  large: [23, 29],
};

function lakeShape(map, x, z, kind, size, random, crossing) {
  const { ratio, skew } = forms[kind];
  const [min, max] = sizes[size];
  const length = min + random() * (max - min);
  const width = length * ratio * (.85 + random() * .22);
  const phase = random() * tau;
  const h = (a, d) => sampleTerrainHeight(map, x + Math.cos(a) * d, z + Math.sin(a) * d);
  let angle = crossing?.heading ?? phase;
  if (!crossing) {
    let best = Infinity;
    for (let i = 0; i < 8; i++) {
      const a = phase + i * Math.PI / 8;
      const west = h(a, length * .68), east = h(a, -length * .68);
      const score = Math.max(west, east) + .6 * Math.abs(west - east);
      if (score < best) { best = score; angle = a; }
    }
  }
  const count = 48;
  // For a crossing the arm is anchored to a short, straight existing
  // trail. Shift the basin to put its tapered tip across that reservation.
  if (crossing) {
    x -= Math.cos(angle) * (length - 1.25);
    z -= Math.sin(angle) * (length - 1.25);
  }
  const center = h(0, 0);
  const radii = Array.from({length: count}, (_, i) => {
    const direction = i / count * tau, axis = direction - angle;
    const ellipse = 1 / Math.hypot(Math.cos(axis) / length, Math.sin(axis) / width);
    const directionFromTip = Math.abs(Math.atan2(Math.sin(axis), Math.cos(axis)));
    const blend = crossing ? Math.min(1, directionFromTip / .40) : 1;
    const contour = Math.max(-.19, Math.min(.17, (center - h(direction, ellipse)) * .21));
    const irregular = skew * (.62 * Math.cos(direction - phase) + .38 * Math.sin(3 * direction + phase));
    const notch = kind === 'cove' ? -.48 * Math.max(0, Math.cos(direction - phase)) ** 16 : 0;
    const arms = kind === 'broad-armed' ? .55 * Math.max(0, Math.cos(3 * axis + phase)) ** 13 : 0;
    return ellipse * (1 + blend * (contour + irregular + notch + arms + .05 * Math.sin(7 * direction + phase)));
  });
  const radius = Math.max(...radii);
  const interior = [center], rim = [];
  for (const [i,r] of radii.entries()) {
    const direction = i / count * tau, dx = Math.cos(direction) * r, dz = Math.sin(direction) * r;
    if (x+dx < 3 || z+dz < 3 || x+dx > map.width-3 || z+dz > map.height-3) return null;
    rim.push(h(direction,r));
    for (const fraction of [.37,.74]) interior.push(h(direction,r*fraction));
  }
  const level = Math.min(...interior) - .08;
  if (Math.max(...interior) - level > 1.45) return null;
  return { x,z,kind,size,radius,radii,level,shoulder:1.55,maxDepth:.85,
    rank: center * .32 + Math.max(...rim) - level };
}

function crossingSites(map, trails, random, used) {
  const result = [];
  const allowed = map.navigation.allowedCells;
  for (const i of trails) {
    if (!used.has(i)) continue;
    const x = i % map.width + .5, z = Math.floor(i / map.width) + .5;
    if (x < 9 || x > map.width-9 || z < 9 || z > map.height-9) continue;
    for (const axis of ['x', 'z']) {
      const step = axis === 'x' ? 1 : map.width, side = axis === 'x' ? map.width : 1;
      const clear = Array.from({length: 11}, (_, n) => i + (n-5)*step).every(j =>
        map.cells[j]?.terrain === 'route' && !allowed[j-side] && !allowed[j+side]);
      if (!clear) continue;
      const cells = new Set(Array.from({length: 9}, (_, n) => i + (n-4)*step));
      const heading = axis === 'x' ? Math.PI/2 : 0;
      for (const turn of [0,Math.PI]) result.push({x,z,axis,cells,heading:heading+turn,rank:random()});
    }
  }
  return result.sort((a,b)=>a.rank-b.rank);
}

export function lakeCrossingProof(map, bridge) {
  const goals = getSafeCells(map), clear = new Uint8Array(map.cells.length);
  const blocked = clear.slice();
  for (const i of bridge.cells) blocked[i] = 1;
  const deck = new Set(bridge.cells);
  for (const origin of map.origins) {
    const spawn = origin.egress?.entrance ?? origin.spawnCells[0];
    const route = findPath(map, spawn, goals, clear);
    if (!route?.some(i => deck.has(i))) continue;
    const detour = findPath(map, spawn, goals, blocked);
    if (!detour || detour.length > route.length)
      return { origin: origin.id, intactSteps: route.length-1, closedSteps: detour ? detour.length-1 : null };
  }
  return null;
}

export function selectReviewLake(map, protectedCells, accept, reject) {
  const seed = map.generation.seed, random = seedStream(seed,'review-lake-site-v34');
  const profile = seedStream(seed,'review-lake-size-v34');
  const draw=profile(), intendedSize=draw<.24?'pond':draw<.56?'medium':'large';
  if(intendedSize==='pond')return {selected:null,intendedSize};
  const shapes = Object.keys(forms), preferred = Math.floor(profile()*shapes.length);
  const kind = shapes[preferred];
  const trail = map.pathNetwork.trailCells;
  const facilities = [...protectedCells];
  const sites = Array.from({length:180},()=>({x:8+random()*(map.width-16),z:8+random()*(map.height-16)}));
  const goals = getSafeCells(map), clear = new Uint8Array(map.cells.length), used = new Set();
  const pair = profile() < .82;
  if (pair) for (const origin of map.origins)
    for (const i of findPath(map, origin.spawnCells[0], goals, clear) ?? []) used.add(i);
  const crossings = pair ? crossingSites(map,trail,random,used).slice(0,120) : [];
  const at = (basin,i) => basinSample(basin,i%map.width+.5,Math.floor(i/map.width)+.5).edge;
  for(const size of intendedSize==='large'?['large','medium']:['medium']){
    const carve = (plans, requireCrossing) => {
      for(const {basin,crossing} of plans.sort((a,b)=>a.basin.rank-b.basin.rank).slice(0,14)){
        const candidate = carveWaterCourse(map,{basin},protectedCells,reject,true);
        if(!candidate)continue;
        const bridges=candidate.water.bridges;
        if(requireCrossing && (bridges.length!==1 || !bridges[0].cells.every(i=>crossing.cells.has(i)))) {
          reject('lake crossing misses reserved narrows'); continue;
        }
        const accepted=accept(candidate, kind+'-lake');
        if(!accepted)continue;
        const crossingProof=requireCrossing?lakeCrossingProof(accepted,accepted.water.bridges[0]):null;
        if(requireCrossing&&!crossingProof){reject('lake crossing does not improve an origin route');continue;}
        return {selected:accepted,intendedSize,size,crossing:crossingProof};
      }
      return null;
    };
    const fit = (points, isCrossing) => {
      const candidates = [];
      for (const [i,point] of points.entries()) {
        const crossing=isCrossing?point:null;
        const shapeRandom=seedStream(seed,'review-lake-shape-'+size,i);
        const basin=lakeShape(map,point.x,point.z,kind,size,shapeRandom,crossing);
        if(!basin){reject('lake relief or margin');continue;}
        if(facilities.some(j=>at(basin,j)<3.6)){
          reject('lake facility margin');continue;
        }
        if(trail.some(j=>at(basin,j)<.82&&!crossing?.cells.has(j))){
          reject('lake intersects unreserved trail');continue;
        }
        candidates.push({basin,crossing});
      }
      return candidates;
    };
    const paired=pair&&carve(fit(crossings,true),true);
    if(paired)return paired;
    const clear=carve(fit(sites,false),false);
    if(clear)return clear;
  }
  return {selected:null,intendedSize};
}
