import { continuousPlan } from './continuousLandforms.js';
import { polygonDistance } from './landformComposition.js';
import { seedStream } from './seed.js';

const median = values => {
  const sorted = values.toSorted((a,b)=>a-b);
  const middle = Math.floor(sorted.length/2);
  return (sorted[middle]+sorted[Math.floor((sorted.length-1)/2)])/2;
};

// Report a representative plateau top and its local toe, using the same
// world coordinates and measurement for historical and review profiles.
export function measurePlateau(form, heightAt, extent) {
  const insideMap = (x,z)=>Math.max(Math.abs(x),Math.abs(z))<extent/2-.15;
  const tops=[], toes=[];
  for(const [x,z] of form.points) {
    const dx=x-form.x,dz=z-form.z,length=Math.hypot(dx,dz);
    const tx=form.x+dx*.47,tz=form.z+dz*.47;
    if (insideMap(tx,tz)&&polygonDistance(tx,tz,form.points)>0)tops.push(heightAt(tx,tz));
    const run=Math.max(2.8,form.riser+1.4);
    const bx=x+dx*run/length,bz=z+dz*run/length;
    if (insideMap(bx,bz))toes.push(heightAt(bx,bz));
  }
  if (tops.length<3||toes.length<3)return null;
  const top=median(tops), foot=median(toes);
  return {top,foot,rise:top-foot};
}

export function varyPlateauRelief(plan, extent, noise) {
  const independent=[];
  let previous=null;
  for(const [index,form] of plan.raised.entries()) {
    if (form.type==='tableland') {
      previous=form.woodedShelf ? null : {index,form,shelves:[]};
      if (previous)independent.push(previous);
    } else if (form.type==='terrace') {
      const parent=form.parentPlateau===undefined ? previous : independent.find(p=>p.index===form.parentPlateau);
      parent?.shelves.push(form);
    } else previous=null;
  }
  if (independent.length<2)return;
  const baseline=continuousPlan(plan,noise).height;
  const random=seedStream(plan.seed,'independent-plateau-relief-v38',plan.attempt);
  const candidates=independent.map(p=>({...p,original:measurePlateau(p.form,baseline,extent),rank:random()}))
    .filter(p=>p.original&&p.original.rise>.6&&p.original.rise<p.form.height+1.4)
    .sort((a,b)=>a.rank-b.rank);
  const separated=[];
  let surface=baseline;
  for(const plateau of candidates) {
    const {form,shelves}=plateau;
    const original=measurePlateau(form,surface,extent);
    const neighbors=separated.map(previous=>measurePlateau(previous,surface,extent).rise);
    separated.push(form);
    if(original.rise<.6||!neighbors.some(rise=>Math.abs(rise-original.rise)<.85))continue;

    // Keep the sculpted cuts in place. Try seeded relief targets against
    // the actual composite, including overlap with the surrounding forms.
    const low=1.05+random()*.95, middle=2.5+random()*1.28, bluff=4.65+random()*1.20;
    const alternatives=random()<.22 ? [bluff,low,middle] : random()<.5 ? [low,middle,bluff] : [middle,low,bluff];
    const previousHeight=form.height;
    const shelfHeights=shelves.map(shelf=>shelf.height);
    let resolved=false;
    for(const goal of alternatives){
      if(neighbors.some(rise=>Math.abs(rise-goal)<.85))continue;
      form.height=Math.max(.85,Math.min(6.35,previousHeight+goal-original.rise));
      shelves.forEach((shelf,i)=>{shelf.height=shelfHeights[i]*form.height/previousHeight;});
      const proposal=continuousPlan(plan,noise).height;
      const rise=measurePlateau(form,proposal,extent).rise;
      const visibleSeparation=separated.slice(0,-1).every(previous=>
        Math.abs(measurePlateau(previous,proposal,extent).rise-rise)>=.8);
      if(rise>.65&&visibleSeparation){
        surface=proposal;
        resolved=true;
        break;
      }
    }
    if(!resolved){
      form.height=previousHeight;
      shelves.forEach((shelf,i)=>{shelf.height=shelfHeights[i];});
    }
  }
}
