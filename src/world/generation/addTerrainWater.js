import { shapeRiverBanks } from './shapeRiverBanks.js';
import { considerFloodplainOxbow } from './considerFloodplainOxbow.js';
import { addTributary } from './addTributary.js';
import { addSeparatePond } from './addSeparatePond.js';
import { selectTerrainLake } from './selectTerrainLake.js';
import { relocateRiverCrossing } from './relocateRiverCrossing.js';
import { findPath } from '../../agents/findPath.js';
import { getSafeCells } from '../mapContract.js';
import { sampleTerrainHeight } from '../terrain.js';
import { carveWaterCourse, extendWoodenApproaches, lowlandPath, narrowCrossing } from './addSeededRiver.js';
import { validateWaterMap } from './addSeededWater.js';
import { basinForms, levelInletAtShore, terrainBasin } from './terrainBasins.js';
import { GENERATOR_SETTINGS, GENERATOR_VERSION, seedStream, sizedSettings } from './seed.js';

import { selectReviewLake } from './reviewLakes.js';

const channels = ['edge-reach', 'lake-inlet', 'meandering-reach'];

function crossingCosts(map, axis) {
  const penalties = new Float32Array(map.cells.length);
  const step = axis === 'x' ? map.width : 1, side = axis === 'x' ? 1 : map.width;
  for (const i of map.pathNetwork.trailCells) {
    const x = i % map.width, z = Math.floor(i / map.width);
    const crossing = [-2,-1,0,1,2].every(offset => {
      const cell = i + offset * step;
      return map.cells[cell]?.terrain === 'route'
        && !map.navigation.allowedCells[cell - side] && !map.navigation.allowedCells[cell + side];
    });
    if (crossing) continue;
    for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
      const distance = Math.hypot(dx,dz);
      if (distance >= 3.5 || x+dx < 0 || x+dx >= map.width || z+dz < 0 || z+dz >= map.height) continue;
      const cell = (z+dz)*map.width+x+dx;
      penalties[cell] = Math.max(penalties[cell], (3.5-distance)*3.4);
    }
  }
  return penalties;
}

export function addTerrainWater(base, options = {}) {
  const primary = addPrimaryWater(base, options);
  const map = options.oxbows ? considerFloodplainOxbow(base,primary,options.onRiver) : primary;
  const ponds = options.separateWater ? addSeparatePond(map,options.naturalWater) : map;
  const system=options.tributaries ? addTributary(ponds,options.onRiver,options.naturalWater) : ponds;
  return options.oxbows ? shapeRiverBanks(base,system,options.onRiver) : system;
}

function addPrimaryWater(base, { reviewLakes = false, diverseRivers = false, broadOutlets = false, variedLakes = false, separateWater = false, naturalWater = false, onRiver } = {}) {
  const seed = base.generation.seed;
  const pick = seedStream(seed, 'waterways-profile');
  const profile = pick();
  const lake = basinForms[Math.floor(pick() * basinForms.length)];
  const intended = profile >= .90 ? 'dry' : profile < .51
    ? channels[Math.floor(pick() * channels.length)] : lake + '-lake';
  const rejected = {};
  onRiver?.({event:'intent',intended,base});
  const reject = reason => { rejected[reason] = (rejected[reason] ?? 0) + 1; onRiver?.({event:'rejection',reason}); return null; };
  function finish(map, actual) {
    return validateWaterMap({ ...map, generation: { ...map.generation, version: GENERATOR_VERSION,
      settings: { ...sizedSettings(GENERATOR_SETTINGS, map) }, waterLayout: { intended, actual, rejected: { ...rejected } } } });
  }
  if (intended === 'dry') return finish(base, 'dry');
  const protectedCells = new Set([...base.spawnCells, ...base.camps.flatMap(camp => [
    ...camp.clearingCells, ...camp.setbackCells, ...camp.connectionCells,
  ]), ...base.buildings.flatMap(building => [...building.cells, building.entrance])]);
  for (const [index, edge] of base.pathNetwork.connections.entries()) {
    if (!edge.shelf) continue;
    for (const {x,z} of base.pathNetwork.centerlines[index]) protectedCells.add(z*base.width+x);
  }
  const heights = base.cells.map((_,i) => sampleTerrainHeight(base, i % base.width + .5, Math.floor(i / base.width) + .5));
  function accept(candidate, actual) {
    if (!candidate) return null;
    try {
      if (separateWater && candidate.water.river) {
        const bridges = candidate.water.bridges;
        if (bridges.length > 2 || bridges.some((a,i)=>bridges.slice(i+1).some(b=>
          a.cells.some(m=>b.cells.some(n=>Math.hypot(m%base.width-n%base.width,
            Math.floor(m/base.width)-Math.floor(n/base.width))<6))))) {
          return reject('river crossings too close or numerous');
        }
      }
      extendWoodenApproaches(candidate, protectedCells);
      return finish(candidate, actual);
    } catch { return reject('trail or camp validation'); }
  }

  if (channels.includes(intended)) {
    const exclusion = new Uint8Array(base.cells.length);
    for (const i of protectedCells) {
      const x = i % base.width, z = Math.floor(i / base.width);
      for (let dz = -6; dz <= 6; dz++) for (let dx = -6; dx <= 6; dx++) {
        if (Math.hypot(dx,dz) > 6 || x + dx < 0 || x + dx >= base.width || z + dz < 0 || z + dz >= base.height) continue;
        exclusion[(z+dz)*base.width+x+dx] = 1;
      }
    }
    const free = new Uint8Array(base.cells.length), used = new Set();
    for (const spawn of base.spawnCells) for (const i of findPath(base, spawn, getSafeCells(base), free) ?? []) used.add(i);
    const anchors = [];
    for (const i of used) {
      const x = i % base.width, z = Math.floor(i / base.width);
      if (exclusion[i] || x < 12 || z < 12 || x >= base.width - 12 || z >= base.height - 12) continue;
      for (const axis of ['x', 'z']) {
        const step = axis === 'x' ? base.width : 1, side = axis === 'x' ? 1 : base.width;
        if ([-4,-3,-2,-1,0,1,2,3,4].some(offset => {
          const cell = i + offset * step;
          return base.cells[cell].terrain !== 'route' || base.navigation.allowedCells[cell - side]
            || base.navigation.allowedCells[cell + side];
        })) continue;
        anchors.push({ axis, u: axis === 'x' ? x : z, v: axis === 'x' ? z : x, height: heights[i] });
      }
    }
    anchors.sort((a,b) => a.height - b.height);
    const penalties = { x: crossingCosts(base,'x'), z: crossingCosts(base,'z') };
    // Try the chosen shape first, then a shorter channel or another reach.
    // Candidates are bounded and keep the original network or get rejected.
    function findRiver(useWaypoints) {
      const kinds = useWaypoints ? [intended] : [intended, ...channels.filter(kind => kind !== intended)];
      const limit = useWaypoints ? 5 : 20;
      for (const kind of kinds) {
        let valid = null;
        const narrowed = [];
        for (let attempt = 0; attempt < limit; attempt++) {
          const random = seedStream(seed, 'waterways-' + kind, attempt);
          const anchor = attempt < 12 || !anchors.length ? null : anchors[(attempt-12) % anchors.length];
          const axis = anchor?.axis ?? (attempt % 2 ? 'z' : 'x');
          // A separate seed stream explores interior waypoints independently
          // of the endpoint draws.
          const breadth = axis === 'x' ? base.height : base.width;
          const guideRandom = seedStream(seed, 'river-interior-v47:'+kind, attempt);
          const corridor = useWaypoints
            ? {middle:11+guideRandom()*(breadth-22),strength:.045}
            : undefined;
          const river = lowlandPath(base, heights, exclusion, axis,
            Math.floor(attempt / 2) % 2 ? -1 : 1, random, anchor, kind, penalties[axis], corridor, naturalWater);
          if (!river) { reject('no low corridor'); continue; }
          onRiver?.({event:'proposal',river,attempt,kind});
          if (kind === 'meandering-reach') {
            const side = river.axis === 'x' ? 'z' : 'x';
            const start = river.points[0][side], end = river.points.at(-1)[side];
            if (!river.points.some((point,i) =>
              Math.abs(point[side] - start - (end - start) * i / (river.points.length - 1)) >= 8)) {
              reject('reach too straight'); continue;
            }
          }
          const outlet = river.points.at(-1);
          const basin = kind === 'lake-inlet' ? terrainBasin(base, outlet.x, outlet.z, lake, random, outlet.level) : null;
          if (kind === 'lake-inlet' && !basin) { reject('no suitable receiving basin'); continue; }
          if (basin) levelInletAtShore(river, basin);
          const water = basin ? { river, basin } : { river };
          const candidate = carveWaterCourse(base, water, protectedCells, (reason, trail, wet) => {
            if (trail && narrowed.length < 4) narrowed.push({ water, trail, wet });
            return reject(reason);
          }, true);
          const accepted = accept(candidate, kind);
          if (accepted?.water.bridges.some(bridge => bridge.cells.some(i => used.has(i)))) return accepted;
          valid ??= accepted;
        }
        if (valid) return valid;
        for (const { water, trail, wet } of narrowed) {
          if (separateWater) {
            const shifted = relocateRiverCrossing(base,trail,wet,protectedCells);
            if (!shifted) continue;
            const repaired = accept(carveWaterCourse(shifted.base,water,protectedCells,reject,true),kind);
            if (repaired) {
              repaired.generation.riverCrossingRepair = shifted.repair;
              return repaired;
            }
            continue;
          }
          let river = water.river, next = trail;
          for (let attempt = 0; attempt < 3 && next; attempt++) {
            river = narrowCrossing(river, next, base.width, .95);
            next = null;
            const candidate = carveWaterCourse(base, { ...water, river }, protectedCells, (reason, blocked) => {
              next = blocked;
              return reject(reason);
            }, true);
            const accepted = accept(candidate, kind);
            if (accepted) return accepted;
          }
        }
      }
      return null;
    }

    function findBoundaryRiver() {
      const random = seedStream(seed, 'adjacent-river-outlets-v48');
      const pairs = Array.from({length:32}, () => {
        const axis = random()<.5 ? 'x' : 'z';
        const direction = random()<.5 ? -1 : 1;
        const length = axis==='x' ? base.width : base.height;
        const breadth = axis==='x' ? base.height : base.width;
        const start = Math.floor(breadth*(.20+.60*random()));
        const end = random()<.5 ? 0 : breadth-1;
        const lastRow = Math.floor(length*(.40+.45*random()));
        const at = (row,v) => {
          const u = direction===1 ? row : length-1-row;
          return axis==='x' ? heights[v*base.width+u] : heights[u*base.width+v];
        };
        const descent = at(0,start)-at(lastRow,end);
        return {axis,direction,corridor:{start,end,lastRow,strength:.017},descent,rank:descent*.3+random()};
      }).filter(pair=>pair.descent>=.18).sort((a,b)=>b.rank-a.rank);
      for (const [attempt,{axis,direction,corridor}] of pairs.slice(0,4).entries()) {
        const river = lowlandPath(base,heights,exclusion,axis,direction,
          seedStream(seed,'adjacent-river-shape-v48',attempt),null,'adjacent-reach',penalties[axis],corridor,naturalWater);
        if(!river){reject('no adjacent-side corridor');continue;}
        onRiver?.({event:'proposal',river,attempt,kind:river.kind});
        const water = {river};
        let conflict;
        const candidate = carveWaterCourse(base,water,protectedCells,(reason,trail,wet)=>{
          if (trail && wet) conflict={trail,wet};
          return reject(reason);
        },true);
        const accepted = accept(candidate,river.kind);
        if(accepted)return accepted;
        if(!conflict)continue;
        const shifted=relocateRiverCrossing(base,conflict.trail,conflict.wet,protectedCells);
        if(!shifted){reject('no short crossing relocation');continue;}
        const moved=accept(carveWaterCourse(shifted.base,water,protectedCells,reject,true),river.kind);
        if(moved){
          moved.generation.riverCrossingRepair=shifted.repair;
          return moved;
        }
      }
      return null;
    }

    // Reuse a viable original corridor. Before a lake fallback, try a small
    // set of waypoint corridors for the intended channel kind only.
    let riverMap = broadOutlets && intended!=='lake-inlet' ? findBoundaryRiver() : null;
    riverMap ??= findRiver(false);
    if (!riverMap && diverseRivers) riverMap = findRiver(true);
    if (riverMap) return riverMap;
  }

  let lakeReview;
  if(reviewLakes){
    const {selected,...selection}=(variedLakes && selectTerrainLake(base,protectedCells,accept,reject))
      || selectReviewLake(base,protectedCells,accept,reject);
    lakeReview=selection;
    if(selected){
      selected.generation.lakeReview=selection;
      return selected;
    }
  }

  // Sample terrain before shaping. Lower, gentler pockets get the first
  // opportunities, but a small seed priority prevents identical site order.
  const random = seedStream(seed, 'terrain-basin-sites');
  const sites = Array.from({ length: 100 }, () => {
    const x = 12 + random() * (base.width - 24), z = 12 + random() * (base.height - 24);
    const y = sampleTerrainHeight(base, x, z);
    const shoulders = [[-5,0],[5,0],[0,-5],[0,5]].map(([dx,dz]) => sampleTerrainHeight(base,x+dx,z+dz));
    const rank = y * .20 + Math.max(...shoulders, y) - Math.min(...shoulders, y) + random() * .6;
    return {x,z,rank};
  }).sort((a,b) => a.rank - b.rank);
  for (const kind of [lake, ...basinForms.filter(kind => kind !== lake)]) {
    for (const [index, {x,z}] of sites.slice(0, 30).entries()) {
      const basin = terrainBasin(base, x, z, kind, seedStream(seed, 'terrain-basin-' + kind, index));
      if (!basin) { reject('basin relief or margin'); continue; }
      const candidate = accept(carveWaterCourse(base, {basin}, protectedCells, reject, true), kind + '-lake');
      if (candidate) {
        if(lakeReview)candidate.generation.lakeReview={...lakeReview,size:'pond'};
        return candidate;
      }
    }
  }
  const dry=finish(base,'dry');
  if(lakeReview)dry.generation.lakeReview={...lakeReview,size:'dry'};
  return dry;
}
