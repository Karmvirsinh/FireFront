import {createNoise2D} from 'simplex-noise';
import {createLandformPlan} from './landformComposition.js';
import {seedStream, TERRAIN_REVIEW_LANDFORMS, SUMMIT_REVIEW_LANDFORMS, MOUNTAIN_REVIEW_LANDFORMS, PROCEDURAL_REVIEW_LANDFORMS, LANDFORM_REVIEW_COMPOSITION, BOULDER_REVIEW_COMPOSITION} from './seed.js';
import {createExpandedLandforms} from './expandedLandforms.js';
import {sampleGaeaSummit, summitCoordinates, summitPlacement} from './gaeaSummit.js';
import {gaeaLandformDelta, isSandstoneSeed, placeGaeaLandform} from './gaeaBatch.js';
import {ORIGINAL_LANDFORMS, fitOriginalLandform, fitRavineFloor, originalLandformChoice} from './gaeaOriginals.js';
import {GAEA_V42_FORMS, fitV42Landform, olderV42Candidates, v42Candidates} from './gaeaV42.js';
import {widenMountainShelf} from './mountainShelf.js';
import {refineProceduralLandforms, addLocalCuts} from './proceduralLandforms.js';
import {composeLandformRelationships, addValleyCut} from './landformRelationships.js';
import {varyPlateauRelief} from './plateauRelief.js';
import {continuousPlan} from './continuousLandforms.js';
import {GAEA_ROUTE_CATALOG,selectTerrainFit} from './gaeaTerrainFit.js';
import {createUpland, uplandLevels} from './uplandTerrain.js';
import {validateTerrain} from '../terrain.js';

function fineFamily(seed) {
 return ['woodland','plateau','ridge'][Math.floor(seedStream(seed,'simulator-landform-family-v1')()*3)];
}

function planFineTerrain(world,seed,attempt,{extraLandforms=0,terrainVersion,varyPlateaus=true},summitSamples){
 const boulderReview=terrainVersion===BOULDER_REVIEW_COMPOSITION;
 const landformReview=boulderReview||terrainVersion===LANDFORM_REVIEW_COMPOSITION;
 const proceduralReview=landformReview||terrainVersion===PROCEDURAL_REVIEW_LANDFORMS;
 const mountainReview=terrainVersion===MOUNTAIN_REVIEW_LANDFORMS;
 const summitReview=mountainReview||terrainVersion===SUMMIT_REVIEW_LANDFORMS;
 const variation=summitReview||terrainVersion===TERRAIN_REVIEW_LANDFORMS;
 const stream=variation?TERRAIN_REVIEW_LANDFORMS:'simulator-landform-composition-v1';
 const family=fineFamily(seed);
 const raw=variation?createExpandedLandforms(seed,attempt,world,stream)
   :createLandformPlan(family,seed,attempt,{extent:world,fullMap:true,refine:true,stream,extraLandforms,localCuts:proceduralReview});
 const emphasis=raw.emphasis;
 if(proceduralReview)refineProceduralLandforms(raw,world);
 const occasionalSummit=proceduralReview&&summitSamples&&isSandstoneSeed(seed,family);
 const summit=summitReview?summitPlacement(raw):occasionalSummit?summitPlacement({...raw,emphasis:'ridge and shelf'}):null;
 if(occasionalSummit&&summit)summit.rise=Math.min(summit.rise,10.5);
 if(mountainReview&&summit)widenMountainShelf(raw,summit);
 const valley=landformReview&&!summit ? composeLandformRelationships(raw,world,boulderReview&&varyPlateaus) : null;
 const noise=createNoise2D(seedStream(seed,`${stream}:${emphasis}`,attempt));
 let plan=continuousPlan(raw,noise);
 if(proceduralReview){
  addLocalCuts(raw,world,plan.height);
  if(valley)addValleyCut(raw,valley,plan.height);
  if(boulderReview&&varyPlateaus&&!summit&&!raw.gentle)varyPlateauRelief(raw,world,noise);

  plan=continuousPlan(raw,noise);
 }
 if(summit&&!summitSamples)throw new Error('The summit review requires the prepared Gaea height export.');
 return {raw,plan,summit,stream,emphasis,summitReview,proceduralReview};
}

export function prepareTerrainFitReview(seed, settings, catalog) {
 const world=settings.width*settings.cellSize;
 const preparedTerrain=planFineTerrain(world,seed,0,settings,null);
 const {raw,plan}=preparedTerrain;
 const selection=selectTerrainFit(seed,world,plan.height,raw.gentle,catalog);
 return {preparedTerrain,selection};
}

export function selectOriginalGaeaSite(seed, settings) {
 if(isSandstoneSeed(seed,fineFamily(seed)))return {id:'sandstone-butte'};
 const id=originalLandformChoice(seed);
 if(!id)return null;
 const world=settings.width*settings.cellSize;
 const {raw,plan}=planFineTerrain(world,seed,0,settings,null);
 const site=fitOriginalLandform(id,seed,0,world,plan.height,raw.gentle);
 return site?{id,site}:null;
}

function fitterForGaeaForm(id) {
 return GAEA_V42_FORMS[id] ? fitV42Landform
  : ORIGINAL_LANDFORMS[id] ? fitOriginalLandform : placeGaeaLandform;
}

export function selectV42GaeaSite(seed, settings) {
 const newer = v42Candidates(seed);
 const candidates = [...newer, ...olderV42Candidates(seed, newer.length > 0)];
 if (!candidates.length) return null;
 const world = settings.width * settings.cellSize;
 const {raw, plan} = planFineTerrain(world, seed, 0, settings, null);
 if (raw.gentle) return null;
 for (const id of candidates) {
  if (id === 'sandstone-butte') {
   if (isSandstoneSeed(seed, fineFamily(seed))) return { id };
   continue;
  }
  const site = fitterForGaeaForm(id)(id, seed, 0, world, plan.height, raw.gentle);
  if (site) return { id, site };
 }
 return null;
}

export function createFineComposedTerrain(map,seed,attempt=0,settings={},summitSamples=null,gaeaAsset=null){
 const {surfaceCorners=257,terrainVersion}=settings;
 const world=map.width*map.cellSize;
 const {raw,plan,summit,stream,emphasis,summitReview,proceduralReview}=
  (attempt===0 && gaeaAsset?.preparedTerrain) || planFineTerrain(world,seed,attempt,settings,summitSamples);
 const upland = gaeaAsset?.uplandCandidate && attempt < 2 ? createUpland(seed, world) : null;
 const nextSpec = GAEA_V42_FORMS[gaeaAsset?.id] ?? GAEA_ROUTE_CATALOG.find(entry=>entry.id===gaeaAsset?.id);
 const originalSpec = ORIGINAL_LANDFORMS[gaeaAsset?.id];
 let gaeaLandform = null, fittedSummit = null;
 if (gaeaAsset?.id) {
  const { id, site } = gaeaAsset;
  if (gaeaAsset.preparedTerrain) {
   // A selected transform is valid on the surveyed procedural candidate.
   // A later terrain attempt cannot inherit its footprint or orientation.
   if (attempt === 0) {
    if (id === 'sandstone-butte') fittedSummit = { ...site, source:'Gaea Sandstone Butte · Sandstone_Out.png' };
    else gaeaLandform = site;
   }
  } else gaeaLandform = attempt === 0 && site ? site
   : fitterForGaeaForm(id)(id, seed, attempt, world, plan.height, raw.gentle);
 }
 const intervals=surfaceCorners-1;
 const sample=(x,z)=>{
  const px=x-world/2,pz=z-world/2,base=plan.height(px,pz);
  if(upland){
   const levels=uplandLevels(upland,px,pz);
   return base * (1 - .52 * levels.middle) + levels.relief;
  }
  if(gaeaLandform){
   const delta=gaeaLandformDelta(gaeaLandform,gaeaAsset.samples,px,pz,nextSpec ?? originalSpec);
   return base + fitRavineFloor(gaeaLandform,px,pz,base,delta);
  }
  if(fittedSummit){
   const [u,v]=summitCoordinates(fittedSummit,px,pz);
   return base+fittedSummit.rise*sampleGaeaSummit(gaeaAsset.samples,u,v);
  }
  if(!summit)return base;
  const [u,v]=summitCoordinates(summit,px,pz);
  return Math.max(base, summit.rise*sampleGaeaSummit(summitSamples,u,v));
 };
 const fine=[];let low=Infinity,high=-Infinity;
 for(let z=0;z<=intervals;z++)for(let x=0;x<=intervals;x++){const h=sample(x/intervals*world,z/intervals*world);if(!Number.isFinite(h))throw new Error('Non-finite fine terrain');fine.push(h);low=Math.min(low,h);high=Math.max(high,h);}
 if(high-low>(summit||gaeaLandform||fittedSummit?19:12)||high-low<.5)throw new Error('Fine relief outside bounds');
 const corners=[];for(let z=0;z<=map.height;z++)for(let x=0;x<=map.width;x++)corners.push(sample(x*map.cellSize,z*map.cellSize)-low);
 const {height,...composition}=raw;
 if(summitReview||proceduralReview){composition.version=terrainVersion;if(summit||fittedSummit)composition.summit=summit??fittedSummit;}
 if(gaeaLandform)composition.gaeaLandform=gaeaLandform;
 if(upland)composition.upland=upland;
 const elevation={units:'world',triangulation:'nw-se',cornerHeights:corners,surface:{width:intervals,height:intervals,cellSize:world/intervals,units:'world',triangulation:'nw-se',cornerHeights:fine.map(h=>h-low)},
  generation:{version:'simulator-continuous-surface-v3',family:upland?'broad upland and valley':emphasis,composition,parameters:{stream,surfaceCorners,trailSlopeDegrees:20,continuity:'continuous-caps-v1'},heightOffset:-low,relief:high-low,terrainAttempt:attempt,gradingMaxDisplacement:0}};
 validateTerrain({...map,elevation});return elevation;
}
