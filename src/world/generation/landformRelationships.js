import { seedStream } from './seed.js';

const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
const project = (center,angle,along,across=0) => ({
  x:center.x+Math.cos(angle)*along-Math.sin(angle)*across,
  z:center.z+Math.sin(angle)*along+Math.cos(angle)*across,
});
const fits = (point,half,margin=0) => Math.max(Math.abs(point.x),Math.abs(point.z))<half-margin;
const numberBetween = random => (low,high)=>low+random()*(high-low);

function relateRidge(ridge, half, random) {
  const range=numberBetween(random);
  const spine=ridge.spine, first=spine[0], last=spine.at(-1);
  const mode=random();
  if (mode<.30 && [first,last].every(point=>fits(point,half,2))) {
    // A lower section binds two elevated portions of the same crest.
    const middle=Math.floor(range(1.2,3.8));
    const lip=Math.min(spine[middle-1].y,spine[middle+1].y);
    spine[middle].y=lip*range(.28,.43);
    ridge.branches=(ridge.branches??[]).filter(branch=>distance(branch.spine[0],spine[middle])>5);
    return 'ridge-saddle';
  }
  const side=random()<.5 ? 1 : -1;
  if (mode<.74) {
    const root=spine[Math.floor(range(1,4))], length=range(11,21), divergence=range(.67,1.35);
    for (const turn of [side,-side]) {
      const angle=ridge.angle+turn*divergence+(random()<.5 ? Math.PI : 0);
      const tip=project(root,angle,length,range(-3,3));
      if (!fits(tip,half,3)) continue;
      const elbow=project(root,angle,length*.53,range(-2,2));
      ridge.branches.push({width:range(2.7,4.7),spine:[
        {...root},{...elbow,y:root.y*range(.59,.87)},{...tip,y:root.y*range(.12,.36)},
      ]});
      return 'ridge-fork';
    }
  }
  // Keep falloff at both ends of the extension. A broad hill overlaps
  // the waning crest and carries its orientation into the low ground.
  const reach=range(7,13);
  for (const end of [side,-side]) {
    const root=end===1 ? last : first, angle=ridge.angle+(end===1 ? 0 : Math.PI);
    const tip=project(root,angle,reach,range(-3,3));
    if (!fits(tip,half,4)) continue;
    const toe={...tip,y:root.y*range(.16,.28)};
    if (end===1) spine.push(toe);
    else spine.unshift(toe);
    return {type:'hill',...tip,angle:angle+range(-.5,.5),height:toe.y*range(.85,1.2),
      rx:range(5,9),rz:range(4,7),skew:range(-1,1)};
  }
  return null;
}

function breakPlateauRim(table, half, random) {
  const range=numberBetween(random);
  const points=table.points, count=points.length;
  const start=Math.floor(random()*count);
  for (let step=0;step<count;step++) {
    const edge=(start+step)%count, next=(edge+1)%count;
    const [ax,az]=points[edge], [bx,bz]=points[next];
    const rim={x:(ax+bx)/2,z:(az+bz)/2};
    const distanceFromCenter=distance(rim,table);
    if (!fits(rim,half,6)||distanceFromCenter<2.5)continue;

    // Pull only part of one edge inwards, making a broken rim that
    // opens onto a partial shelf instead of a concentric lower ring.
    const inward=range(.26,.56);
    const notch={x:rim.x+(table.x-rim.x)*inward,z:rim.z+(table.z-rim.z)*inward};
    points.splice(edge+1,0,[notch.x,notch.z]);
    const direction=Math.atan2(rim.z-table.z,rim.x-table.x);
    const shelf=project(rim,direction,range(1.1,2.5));
    const angle=direction+Math.PI/2+range(-.2,.2);
    const length=range(3.8,7.6), width=range(2,3.8);
    const outline=Array.from({length:8},(_,i)=>{
      const theta=i*Math.PI/4;
      const p=project(shelf,angle,length*Math.cos(theta)*range(.76,1.14),width*Math.sin(theta)*range(.8,1.15));
      return [p.x,p.z];
    });
    return {type:'terrace',...shelf,angle,points:outline,riser:range(1.5,3.5),
      height:table.height*range(.35,.63),warp:range(.1,.3),approach:null};
  }
  return null;
}

function planValley(plan, half, random) {
  const range=numberBetween(random);
  const table=plan.raised.find(form=>form.type==='tableland'&&!form.woodedShelf&&fits(form,half,13));
  const side=random()<.5 ? 1 : -1;
  if (table&&random()<.52) {
    const across=side*range(.28,.63), start=project(table,table.angle,-2,0);
    const middle=project(table,table.angle,range(1,4),across*4.5);
    const outletDirection=table.angle+side*range(.71,1.45)+(random()<.4?Math.PI:0);
    const points=[start,middle,project(middle,outletDirection,5),project(middle,outletDirection,10),
      project(middle,outletDirection,range(14,20))];
    if (points.every(point=>fits(point,half,1))) {
      return {kind:'tableland-cut',points,depth:range(1.3,Math.min(3.5,table.height+.8)),width:range(2.2,3.9)};
    }
  }

  const hill=plan.raised.find(form=>form.type==='hill'&&fits(form,half,13));
  if (!hill)return null;
  const angle=hill.angle+range(-1.4,1.4)+(side===1?0:Math.PI);
  const middle=project(hill,angle,range(3,6),range(3,5));
  const length=range(16,27), curvature=range(-3,3);
  const points=Array.from({length:5},(_,i)=>{
    const t=i/4;
    return project(middle,angle,(t-.5)*length,curvature*Math.sin(t*Math.PI));
  });
  const companion=project(middle,angle,range(-5,5),range(5,8));
  if (!fits(companion,half,4)||!points.every(point=>fits(point,half,1)))return null;
  plan.raised.push({type:'hill',...companion,angle:angle+range(-.9,.9),
    height:range(1.6,3.5),rx:range(6,12),rz:range(4,7.5),skew:range(-2,2)});
  return {kind:'interlocking-valley',points,depth:range(.55,1.5),width:range(3.1,5.4)};
}

// Independent draws let the relationships coexist and leave ordinary maps
// alone. Their operators still run through the v36 heightfield and validators.
export function composeLandformRelationships(plan, extent, linkTerraces = false) {
  if (plan.gentle)return null;
  const {seed,attempt}=plan, half=extent/2;
  const patterns=plan.relationships=[];
  const ridges=seedStream(seed,'landform-ridge-relationships-v37',attempt);
  const ridge=plan.raised.find(form=>form.type==='ridge'&&form.spine.some(p=>fits(p,half,7)));
  if (ridge&&ridges()<.76) {
    const relationship=relateRidge(ridge,half,ridges);
    if (typeof relationship==='string')patterns.push(relationship);
    else if (relationship) {
      plan.raised.push(relationship);
      patterns.push('ridge-foothill');
    }
  }

  const plateaus=seedStream(seed,'landform-plateau-relationships-v37',attempt);
  const table=plan.raised.find(form=>form.type==='tableland'&&!form.woodedShelf&&fits(form,half,3));
  if (table&&plateaus()<.68) {
    const shelf=breakPlateauRim(table,half,plateaus);
    if (shelf) {
      if (linkTerraces) shelf.parentPlateau=plan.raised.indexOf(table);
      plan.raised.push(shelf);
      patterns.push('broken-plateau');
    }
  }

  const valleys=seedStream(seed,'landform-valley-relationships-v37',attempt);
  return valleys()<.59 ? planValley(plan,half,valleys) : null;
}

export function addValleyCut(plan, valley, groundHeight) {
  const {kind, points, depth, width}=valley;
  const spine=points.map((point,i)=>{
    const taper=Math.sin(Math.PI*i/(points.length-1));
    return {...point,y:groundHeight(point.x,point.z)-depth*taper};
  });
  plan.cuts.push({type:'cut',spine,leftWidth:width,rightWidth:width*1.25,leftBank:1.2,rightBank:2.3});
  plan.relationships.push(kind);
}
