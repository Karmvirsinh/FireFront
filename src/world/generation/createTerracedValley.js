import { createNoise2D } from 'simplex-noise';
import { sampleTerrainHeight, terrainCellGradients } from '../terrain.js';
import { sampleWaterSurface } from '../waterSurface.js';
import { carveWaterCourse, extendWoodenApproaches } from './addSeededRiver.js';
import { validateWaterMap } from './addSeededWater.js';
import { createCampMap } from './createCampMap.js';
import { createForestVegetation } from './createForestVegetation.js';
import { createSettlementMap } from './createSettlementMap.js';
import { smooth } from './landformComposition.js';
import { normalizeSeed, seedStream, VALLEY_SETTINGS, VALLEY_VERSION } from './seed.js';
import { basinForms, levelInletAtShore, terrainBasin } from './terrainBasins.js';
import { completeTread, traceTread } from './trailTread.js';
import { woodlandCharacter } from './woodlandCharacter.js';

const {width, height, cellSize} = VALLEY_SETTINGS;

function compose(seed, attempt, kind) {
  const random = seedStream(seed, 'terraced-valley-form', attempt);
  const axis = random() < .5 ? 'x' : 'z', direction = random() < .5 ? 1 : -1;
  const ridgeSide = random() < .5 ? 1 : -1;
  const world = (u,v) => axis === 'x' ? {x:direction > 0 ? u : width-u,z:v}
    : {x:v,z:direction > 0 ? u : height-u};
  const local = (x,z) => axis === 'x' ? [direction > 0 ? x : width-x,z]
    : [direction > 0 ? z : height-z,x];
  const crossing = Math.floor(34 + random()*13) + .5;
  const lakeU = 75 + Math.floor(random()*10);
  const channel = Math.floor(47+random()*10)+.5;
  const phase = random()*6.28;
  const shelfWidth = 30+random()*6;
  const ridgeHeight = 3.9+random()*2.6;
  const riverCenter = u => channel + (5*Math.sin(u*.095+phase)+2.2*Math.sin(u*.154-phase))
    * smooth((Math.abs(u-crossing)-4)/14);
  const noise = createNoise2D(seedStream(seed, 'terraced-valley-relief', attempt));
  const shelf = (u,v) => {
    const offset = v-channel;
    const flank = ridgeSide*offset;
    const floor = .55+(104-u)*.005;
    const middle = 1.55+.32*Math.sin(u*.06+phase);
    const ridgeEdge = shelfWidth+1.7*Math.sin(u*.09+phase);
    const rise = smooth((Math.abs(offset)-5)/17);
    const ridge = smooth((flank-ridgeEdge)/9);
    const shoulder = smooth((-flank-33)/13);
    return floor+middle*rise+ridge*(ridgeHeight+.38*noise(u*.06,v*.07))
      +shoulder*(1.1+noise(u*.048,v*.04)*.50)+noise(u*.065,v*.061)*(.13+.28*ridge+.18*shoulder);
  };
  const sampled = {
    width:256, height:256, cellSize:width*cellSize/256, units:'world', triangulation:'nw-se',
    cornerHeights:Array.from({length:257**2},(_,i)=>shelf(...local(i%257*width/256, Math.floor(i/257)*height/256))),
  };
  const elevation = { units:'world',triangulation:'nw-se',surface:sampled,
    generation:{version:VALLEY_SETTINGS.terrainVersion, axis,direction,ridgeSide,crossing,shelfWidth,ridgeHeight} };
  const map = {width,height,cellSize,elevation};
  elevation.cornerHeights=Array.from({length:(width+1)*(height+1)},(_,i)=>
    sampleTerrainHeight(map,i%(width+1),Math.floor(i/(width+1))));

  const river = kind === 'river' ? {axis,direction,kind:'lake-inlet',
    points:Array.from({length:lakeU+1},(_,u)=>({...world(u,riverCenter(u)),
      level:.27+(lakeU-u)*.003,radius:2.2+.44*Math.sin(u*.105+phase)}))} : null;
  const center = world(lakeU,riverCenter(lakeU));
  const basin = kind === 'dry' ? null : terrainBasin(map,center.x,center.z,
    basinForms[Math.floor(random()*basinForms.length)],random,river ? .27 : undefined);
  if (kind !== 'dry' && !basin) throw new Error('No basin fits the planned low valley.');
  if (river) {
    // Leave a recognizable receiving lake beyond the mouth, including for
    // the narrowest basin form. Its shoreline still follows sampled relief.
    basin.radii=basin.radii.map((r,i)=>Math.max(r,3.2+.26*Math.cos(i/32*Math.PI*4+phase)));
    basin.radius=Math.max(...basin.radii);
    levelInletAtShore(river,basin);
  }
  const water = basin ? river ? {river,basin} : {basin} : null;

  const road = side => channel+side*(23+random()*1.5);
  const near = Math.floor(road(ridgeSide))+.5, far = Math.floor(road(-ridgeSide))+.5;
  const landing = outer => channel+Math.sign(outer-channel)*(9+Math.floor(random()*2));
  const nearLanding=landing(near),farLanding=landing(far);
  function arm(v,u0,u1) {
    const bend = (random() < .5 ? 1 : -1)*(2+random()*3);
    const steps = Math.ceil(Math.abs(u1-u0)/4);
    return Array.from({length:steps+1},(_,i)=>{
      const t=i/steps;
      return world(u0+(u1-u0)*t,v+bend*Math.sin(Math.PI*t)**2);
    });
  }
  function bankApproach(outer,inner,sign,end) {
    const bendEnd=crossing+sign*(10.5+random()*4);
    const bend=Array.from({length:10},(_,i)=>{
      const t=i/9;
      // The landing's tangent follows the bridge. The far tangent follows
      // the shelf, so the approach turns gradually before the deck.
      return world(crossing+(bendEnd-crossing)*t*t,outer+(inner-outer)*(1-t)**2);
    });
    return [...bend,...arm(outer,bendEnd,end).slice(1)];
  }
  const alignments = [
    bankApproach(near,nearLanding,-1,10.5), bankApproach(near,nearLanding,1,92.5),
    bankApproach(far,farLanding,-1,13.5), bankApproach(far,farLanding,1,89.5),
    [world(crossing,nearLanding),world(crossing,farLanding)],
  ];
  const lines = alignments.map(points=>traceTread(points,width));
  if (lines.some(line=>line.some((p,i)=>i &&
    Math.abs(p.cell%width-line[i-1].cell%width)+Math.abs(Math.floor(p.cell/width)-Math.floor(line[i-1].cell/width))!==1))) {
    throw new Error('An alignment hit a logical grid corner.');
  }
  const toCell = p => ({x:Math.floor(p.x),z:Math.floor(p.z)});
  const origins = random()<.5 ? 2 : 3;
  const targets = [world(16,far),world(81,far),...(origins===3?[world(54,far)]:[]),
    world(21,near),world(77,near)].map(toCell);
  const siteAllowed = (x,z,onRidgeSide) => {
    const [u,v] = local(x+.5,z+.5);
    const rank = (v-channel)*ridgeSide;
    return u>10 && u<94 && (onRidgeSide ? rank>17 && rank<32 : rank< -17 && rank> -33)
      && (!water || sampleWaterSurface(water,x+.5,z+.5).edge>(onRidgeSide?12:5));
  };
  const cells = createForestVegetation(VALLEY_SETTINGS,seedStream(seed,'forest-regions-v2'),seedStream(seed,'rocks'));
  const trailCells = [...new Set(lines.flatMap(line=>line.map(p=>p.cell)))];
  const trails = new Set(trailCells);
  for (const [i,cell] of cells.entries()) {
    if (trails.has(i)) cells[i]={terrain:'route',walkable:true,fuelType:'none'};
    else if (Math.max(...terrainCellGradients(map,i))>.67) {
      cells[i]={...cell,fuelType:'none',surfaceCover:'mineral',surfaceReason:'terrace-riser'};
    } else cells[i]={...cell,surfaceCover:cell.terrain==='obstacle'?'mineral':cell.fuelType==='none'?'bare':'vegetated'};
  }
  Object.assign(map,{
    name:`Seed ${seed}`,generation:{seed,attempt,version:VALLEY_VERSION,settings:{...VALLEY_SETTINGS}},
    cells, start:toCell(world(16,far)), safeZone:toCell(world(21,near)),
    navigation:{mode:'path-first',allowedCells:cells.map((_,i)=>trails.has(i))},
    pathNetwork:{widthCells:1,trailCells,centerlines:lines.map(line=>line.map(toCell))},
    rendering:{canopyVersion:VALLEY_SETTINGS.canopyVersion,canopySeed:seed,compactEndpoints:true,
      woodlandArtwork:VALLEY_SETTINGS.woodlandArtwork,woodlandCharacter:woodlandCharacter(seed),labels:[]},
  });
  const settled = createSettlementMap(map,attempt,{profile:{counts:{origins,safe:2},targets,
    siteAllowed:(site,n)=>siteAllowed(site.x,site.z,n>=origins)}});
  const campMap = createCampMap(settled,map,attempt,{},(x,z)=>siteAllowed(x,z,true));
  const styleOrder = ['cabin','bunkhouse','ranger'];
  const startStyle = Math.floor(random()*styleOrder.length);
  campMap.buildings.filter(b=>b.kind==='origin').forEach((b,i)=>{b.artwork=styleOrder[(i+startStyle)%styleOrder.length];});
  const protectedCells = new Set([...campMap.spawnCells,...campMap.buildings.flatMap(b=>[...b.cells,b.entrance]),
    ...campMap.camps.flatMap(c=>[...c.clearingCells,...c.setbackCells,...c.connectionCells])]);
  const result = water ? carveWaterCourse(campMap,water,protectedCells,reason=>{
    throw new Error(reason);
  },true) : campMap;
  if (river && result.water.bridges.length!==1) throw new Error('Planned river crossing was not preserved.');
  if (river) extendWoodenApproaches(result,protectedCells);
  completeTread(result,lines);
  result.generation={...result.generation,version:VALLEY_VERSION,settings:{...VALLEY_SETTINGS},
    waterLayout:{intended:kind,actual:river?'lake-inlet':basin?basin.kind+'-lake':'dry'}};
  return validateWaterMap(result);
}

export function createTerracedValley(value) {
  const seed=normalizeSeed(value), random=seedStream(seed,'waterways-profile'), profile=random();
  const intended=profile>=.90?'dry':profile<.51?'river':'lake';
  let cause;
  for (let attempt=0;attempt<VALLEY_SETTINGS.maxAttempts;attempt++) {
    try { return compose(seed,attempt,intended); }
    catch (error) { cause=error; }
  }
  throw new Error(`Could not plan terraced valley for seed ${seed}. Current map retained.`,{cause});
}
