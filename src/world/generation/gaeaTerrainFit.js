import { GAEA_BATCH } from './gaeaBatch.js';
import { ORIGINAL_LANDFORMS } from './gaeaOriginals.js';
import { GAEA_V42_FORMS } from './gaeaV42.js';
import { seedStream } from './seed.js';

export const GAEA_FIT_CATALOG = Object.freeze(Object.entries({
  ...GAEA_BATCH, ...ORIGINAL_LANDFORMS, ...GAEA_V42_FORMS,
  'sandstone-butte': { radii:[14,10], rise:7.2 },
}).map(([id,spec])=>Object.freeze({id,...spec})));

export const GAEA_ROUTE_FORMS = Object.freeze({
  'diagonal-plateau': {radii:[18,16], span:20500, scale:3.5},
  'two-pass-ridge': {radii:[21,11], span:22000, scale:3.6},
  'sunken-valley-bench': {radii:[15,19], span:22500, scale:3.8},
  'linked-depressions': {radii:[12,19], span:10000, scale:1.55},
  'breached-cliff-apron': {radii:[17,15], span:19500, scale:3.3},
});
export const GAEA_ROUTE_CATALOG = Object.freeze([...GAEA_FIT_CATALOG,
  ...Object.entries(GAEA_ROUTE_FORMS).map(([id, spec]) => ({id, crop:[0,0,1,1],
    datum:Math.round(.27*65535), ...spec})),
]);

export const gaeaOpportunity = seed => seedStream(seed,'gaea-fit-opportunity-v45')() < .80;
const tolerance = .035;
const minimumQuality = .53;
const clamp = t => Math.min(1,Math.max(0,t));

// Evaluate a height relationship in world units. At the eligibility limit
// the match has no margin; one means the desired relationship is supported.
const above = (label, value, minimum, ideal) =>
  ({label,value,minimum,ideal,quality:clamp((value-minimum)/(ideal-minimum)),valid:value>=minimum});
const below = (label, value, maximum, ideal=0) =>
  ({label,value,maximum,ideal,quality:clamp((maximum-value)/(maximum-ideal)),valid:value<=maximum});

// In asset coordinates +v faces the valley, outlet, or ramp where applicable.
function relationships(id, at, heights) {
  const {c,n,s,w,e,foot,apron,relief}=heights;
  const sideSplit=Math.abs(w-e), head=n-foot, rim=(n+w+e)/3;
  const acrossMouth=Math.abs(at(-.22,.83)-at(.22,.83));
  const spread=above('local relief',relief,.24,1.55);
  switch(id){
    case 'divided-ridge':
      return [above('crest above flanks',Math.min(n,s,c)-Math.max(w,e),.13,1.15),
        above('crest above surrounding ground',c-(w+e)/2,.22,1.15)];
    case 'broad-saddle':
      return [above('two shoulders above the pass',Math.min(n,s)-c,.12,.85),
        above('shoulders above flank approaches',Math.min(n,s)-Math.max(w,e),.14,.95),
        below('shoulder imbalance',Math.abs(n-s),1.4)];
    case 'broken-escarpment':
      return [above('high side above foot',head,.48,1.9),
        above('breadth of upper shoulder',Math.min(at(-.45,-.36),at(.45,-.36))-s,.17,.95)];
    case 'stepped-valley-wall':
      return [above('wall above valley',n-s,.48,1.8),below('slope along wall',sideSplit,1.2)];
    case 'eroded-basin':
      return [above('rim above basin center',rim-c,.21,.9),
        above('lowest flank relative to basin center',Math.min(w,e)-c,-.29,.55)];
    case 'crescent-hollow':
      return [above('rim above hollow',rim-c,.23,.9),above('back above open side',head,.42,1.45),
        above('lowest arm relative to hollow',Math.min(w,e)-c,-.52,.45)];
    case 'mesa-ramp':
      return [above('mesa shoulder above ramp toe',head,.45,1.75),
        above('inner ramp above toe',s-foot,-.18,.55),below('ramp toe cross-slope',acrossMouth,.54),
        below('height change on last ramp section',Math.abs(s-foot),.88,.32)];
    case 'ravine-mouth': {
      const bank=(at(-.34,.36)+at(.34,.36))/2;
      return [above('head above mouth',head,1.1,2.45),above('cut center above outlet',c-foot,.92,1.8),
        above('inner mouth above outlet',s-foot,.62,1.3),
        above('banks above channel',bank-at(0,.36),.14,.9),
        above('mouth relative to downstream apron',foot-apron,-.12,.35)];
    }
    case 'low-knolls':
      return [below('roughness of receiving ground',relief,1.32,.52),
        below('cross-knoll imbalance',sideSplit,.76),above('rolling ground relief',relief,.15,.48)];
    case 'offset-peaks': {
      const a=at(-.53,-.39),b=at(.53,.39),flank=Math.max(at(-.35,.52),at(.35,-.52));
      return [above('two peaks above flanks',Math.min(a,b)-flank,.19,1.1),
        above('two peaks relative to pass',Math.min(a,b)-c,-.24,.55),
        below('peak imbalance',Math.abs(a-b),1.64)];
    }
    case 'asymmetric-upland':
      return [above('upland above descent',c-foot,.54,1.8),
        above('upper shoulder relative to center',Math.min(at(-.36,-.35),at(.36,-.35))-c,-.32,.36),
        above('descent above toe',s-foot,-.16,.5),below('cross-slope at foot',acrossMouth,.72)];
    case 'notched-crest':
      return [above('crossing crest above flanks',Math.min(w,c,e)-Math.max(n,s),.23,1.0),
        below('crest imbalance',sideSplit,1.2)];
    case 'terraced-side-shelf':
      return [above('wall above valley',Math.min(at(-.48,-.45),at(.48,-.45))-
        Math.max(at(-.48,.46),at(.48,.46)),.62,1.85),
        below('grade along shelf',sideSplit,1.03),above('shelf toe relative to valley',s-foot,-.26,.48)];
    case 'exit-ramp-basin':
      return [above('rim above bowl',rim-c,.22,.85),above('center above exit toe',c-foot,.36,1.25),
        above('lowest flank relative to bowl',Math.min(w,e)-c,-.32,.42),
        above('exit shoulder above toe',s-foot,-.25,.4),below('exit cross-slope',acrossMouth,.7)];
    case 'branching-spur': {
      const root=at(-.12,-.42);
      return [above('spur root above both shoulders',root-Math.max(at(-.48,.65),at(.48,.65)),.52,1.65),
        above('root above spur center',root-c,.12,.7),above('spur center relative to foot',c-foot,-.24,.6)];
    }
    case 'diagonal-plateau':
      return [above('upper tier above lower shelf',at(-.47,-.43)-at(.47,.38),.48,1.7),
        above('middle ramp above lower shelf',c-at(.47,.38),.12,.66),
        above('upper tier above middle ramp',at(-.47,-.43)-c,.15,.8),
        below('ramp toe imbalance',acrossMouth,.75,.20)];
    case 'two-pass-ridge': {
      const crest=Math.min(at(-.7,0),c,at(.7,0));
      return [above('crest above approach slopes',crest-Math.max(n,s),.32,1.24),
        above('difference between pass approaches',at(.40,0)-at(-.40,0),.13,.65),
        below('pass approach imbalance',Math.abs(at(-.40,-.55)-at(-.40,.55)),1.5,.38)];
    }
    case 'sunken-valley-bench':
      return [above('bench side above valley axis',w-c,.28,.92),
        above('opposing wall above valley axis',e-c,.48,1.55),
        below('longitudinal bench grade',Math.abs(at(-.55,-.54)-at(-.55,.54)),.96,.22),
        below('valley outlet above floor',foot-c,.42)];
    case 'linked-depressions':
      return [above('outer banks above connected lows',Math.min(w,e)-Math.max(n,c,s),.17,.68),
        below('height difference between lows',Math.max(n,c,s)-Math.min(n,c,s),1.0,.30),
        below('relief across shallow footprint',relief,2.0,.80)];
    case 'breached-cliff-apron':
      return [above('cliff crest above apron',head,.6,1.95),
        above('cliff sides above breach',Math.min(at(-.6,-.24),at(.63,-.24))-at(.28,.14),.25,.95),
        below('cross slope on the apron',Math.abs(at(-.37,.68)-at(.53,.68)),.90,.20),
        above('apron meets lower ground',s-foot,-.12,.58)];
    case 'sandstone-butte':
      return [above('shoulder above surrounding foothills',c-(w+e+n+s)/4,.28,1.5),
        above('shoulder above low side',c-Math.min(w,e,n,s),.56,1.95),spread];
    default:
      return [];
  }
}

// Sample only the procedural field. Interpolation is for comparison, never
// used to render terrain, carve paths or decide a navigation hazard.
function terrainDescriptor(extent, height) {
  const intervals=Math.ceil(extent/2), stride=intervals+1, half=extent/2;
  const values=new Float64Array(stride*stride);
  for(let z=0;z<=intervals;z++)for(let x=0;x<=intervals;x++){
    values[z*stride+x]=height(x*extent/intervals-half,z*extent/intervals-half);
  }
  return (x,z)=>{
    const u=Math.min(intervals,Math.max(0,(x+half)*intervals/extent));
    const v=Math.min(intervals,Math.max(0,(z+half)*intervals/extent));
    const ix=Math.min(intervals-1,Math.floor(u)),iz=Math.min(intervals-1,Math.floor(v));
    const a=u-ix,b=v-iz,i=iz*stride+ix;
    return (values[i]*(1-a)+values[i+1]*a)*(1-b)+(values[i+stride]*(1-a)+values[i+stride+1]*a)*b;
  };
}

function scoreSite(id, at) {
  const c=at(0,0),n=at(0,-.59),s=at(0,.59),w=at(-.56,0),e=at(.56,0);
  const relief=Math.max(n,s,w,e,c)-Math.min(n,s,w,e,c);
  if(relief>3.7)return null;
  const foot=at(0,.94),apron=at(0,1.12);
  const evidence=relationships(id,at,{c,n,s,w,e,foot,apron,relief});
  if(!evidence.length||!evidence.every(item=>item.valid))return null;
  const matches=evidence.map(item=>item.quality);
  // Common scale across assets, with a modest penalty for rough blends and
  // one weak relationship being hidden by several good ones.
  const quality=.72*matches.reduce((sum,value)=>sum+value,0)/matches.length
    +.18*Math.min(...matches)+.10*(1-relief/3.7);
  return quality>=minimumQuality?{quality,evidence,relief}:null;
}

function rank(candidates, seed, floor) {
  return candidates.filter(candidate=>candidate.quality>=floor)
    .map(candidate=>({candidate,tie:seedStream(seed,'gaea-fit-tie:'+candidate.site.id+':'+candidate.site.key)()}))
    .sort((a,b)=>a.tie-b.tie || compareKey(a.candidate,b.candidate))[0]?.candidate;
}
const compareKey=(a,b)=>{
  const left=a.site.id+':'+a.site.key, right=b.site.id+':'+b.site.key;
  return left<right?-1:left>right?1:0;
};

export function selectTerrainFit(seed, extent, height, gentle, catalog=GAEA_FIT_CATALOG) {
  const nominated=gaeaOpportunity(seed);
  if(!nominated||gentle)return {nominated,eligible:false,reason:nominated?'gentle':'procedural-by-design'};
  const sample=terrainDescriptor(extent,height);
  const rotation=seedStream(seed,'gaea-fit-oriented-grid-v45')()*Math.PI/6;
  const sites=[];
  for(const entry of catalog){
    const random=seedStream(seed,'gaea-fit-size-v45:'+entry.id);
    const [radiusX,radiusZ]=entry.radii.map(r=>r*(.94+.12*random()));
    const accepted=[];
    for(let turn=0;turn<12;turn++){
      const angle=rotation+turn*Math.PI/6, sin=Math.sin(angle),cos=Math.cos(angle);
      const boundX=Math.hypot(radiusX*cos,radiusZ*sin),boundZ=Math.hypot(radiusX*sin,radiusZ*cos);
      for(let row=-5;row<=5;row++)for(let col=-5;col<=5;col++){
        const x=col*extent/14,z=row*extent/14;
        if(Math.abs(x)+1.12*boundX>extent/2-1||Math.abs(z)+1.12*boundZ>extent/2-1)continue;
        const at=(u,v)=>sample(x+u*radiusX*cos-v*radiusZ*sin,z+u*radiusX*sin+v*radiusZ*cos);
        const score=scoreSite(entry.id,at);
        if(!score)continue;
        const site={id:entry.id,key:col+':'+row+':'+turn,x,z,angle,radiusX,radiusZ};
        if(entry.id==='ravine-mouth')site.outletHeight=at(.12,1);
        if(entry.rise)site.rise=entry.rise;
        accepted.push({...score,site});
      }
    }
    if(accepted.length){
      accepted.sort((a,b)=>b.quality-a.quality||compareKey(a,b));
      sites.push({strongest:accepted[0],accepted});
    }
  }
  if(!sites.length)return {nominated,eligible:true,reason:'no-site',qualifiedForms:0};
  const bestScore=Math.max(...sites.map(site=>site.strongest.quality));
  const floor=bestScore-tolerance;
  const winningForm=rank(sites.map(site=>site.strongest),seed,floor);
  const winner=rank(sites.find(site=>site.strongest===winningForm).accepted,seed,floor);
  const alternative=sites.filter(site=>site.strongest!==winningForm).map(site=>site.strongest)
    .sort((a,b)=>b.quality-a.quality||compareKey(a,b))[0]??null;
  return {nominated,eligible:true,reason:'selected',qualifiedForms:sites.length,winner,alternative,
    bestScore};
}
