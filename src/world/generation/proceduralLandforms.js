import { seedStream } from './seed.js';

export function refineProceduralLandforms(plan, extent) {
  const random = seedStream(plan.seed, 'procedural-relief-v36', plan.attempt);
  const range = (min, max) => min + random() * (max-min);
  const gentle = plan.emphasis === 'woodland' && random() < .58;
  plan.gentle = gentle;

  const hillCount = Math.floor(range(1, gentle ? 3 : 6));
  for (let i = 0; i < hillCount; i++) {
    plan.raised.push({
      type:'hill', x:range(-.46,.46)*extent, z:range(-.46,.46)*extent,
      angle:range(-Math.PI,Math.PI), height:range(.9,gentle?2.6:4.2),
      rx:range(5,16), rz:range(4,12), skew:range(-3,3),
    });
  }
  for (const form of plan.raised) {
    if (gentle) {
      form.height *= .65;
      if (form.type === 'ridge') {
        for (const point of [...form.spine, ...(form.branches ?? []).flatMap(branch=>branch.spine)]) point.y *= .65;
      }
    }
    if (form.type === 'tableland' || form.type === 'terrace') {
      const along = range(.9,1.55), across = range(.9,1.55);
      form.points = form.points.map(([x,z])=>[form.x+(x-form.x)*along,form.z+(z-form.z)*across]);
    }
  }
  if (!gentle || random()<.45) {
    const basinCount = Math.floor(range(1, gentle ? 2 : 4));
    for (let i = 0; i < basinCount; i++) {
      plan.basins.push({
        x:range(-.43,.43)*extent, z:range(-.43,.43)*extent,
        angle:range(-Math.PI,Math.PI), depth:range(.65,gentle?1.35:2.45),
        rx:range(7,17), rz:range(4,11),
      });
    }
  }
  if (plan.emphasis === 'ridge') addWoodedShoulder(plan, extent);
}

function addWoodedShoulder(plan, extent) {
  const random = seedStream(plan.seed, 'procedural-wooded-shoulder-v36', plan.attempt);
  const range = (min, max) => min + random() * (max-min);
  if (random() >= .58) return;
  const ridge = plan.raised.find(form=>form.type==='ridge');
  const angle = ridge.angle + range(-.32,.32);
  const c = Math.cos(angle), s = Math.sin(angle);
  const spur = ridge.spine[Math.floor(range(1,4))];
  const radius = range(10,16);
  const sides = random()<.5 ? [1,-1] : [-1,1];
  const margin = extent/2 - 9;
  for (const side of sides) {
    const x = spur.x-side*radius*s, z = spur.z+side*radius*c;
    if (Math.abs(x)>margin || Math.abs(z)>margin) continue;
    const rx = range(8.5,12), rz = range(3.6,5.8);
    const points = Array.from({length:10},(_,i)=>{
      const a = i * Math.PI/5;
      const u = rx*Math.cos(a)*range(.8,1.13), v = rz*Math.sin(a)*range(.82,1.16);
      return [x+u*c-v*s,z+u*s+v*c];
    });
    const height = ridge.height*range(.40,.52);
    // A cubic shoulder's maximum gradient is 1.5 * rise / width.
    // Leave room for blending and let the sampled graph decide access.
    const riser = Math.max(range(8,13), height*5.4);
    plan.raised.push({type:'tableland',x,z,angle,points,woodedShelf:true,
      height,riser,warp:range(.12,.4),
      approach:{angle:side*Math.PI/2,width:range(4,6),length:riser+range(1,5)}});
    return;
  }
}

export function addLocalCuts(plan, extent, uncutHeight) {
  if (plan.gentle) return;
  const random = seedStream(plan.seed, 'procedural-dry-cuts-v36', plan.attempt);
  const range = (min, max) => min + random() * (max-min);
  if (random() >= .66) return;
  const angle = range(-Math.PI,Math.PI), c = Math.cos(angle), s = Math.sin(angle);
  const cx = range(-.28,.28)*extent, cz = range(-.28,.28)*extent;
  const length = range(.29,.60)*extent, depth = range(1.15,3.15);
  const count = 7;
  const points = Array.from({length:count},(_,i)=>{
    const t = i/(count-1), u = (t-.5)*length, v = range(-2.5,2.5);
    return { x:cx+u*c-v*s, z:cz+u*s+v*c };
  });
  const ground = points.map(({x,z})=>uncutHeight(x,z));
  const spine = points.map((point,i)=>{
    const shoulder = Math.min(1,i/2,(count-1-i)/2);
    const localMean = (ground[Math.max(0,i-1)]+2*ground[i]+ground[Math.min(count-1,i+1)])/4;
    return {...point,y:ground[i]+shoulder*(localMean-ground[i]-depth)};
  });
  const cut = {type:'cut',spine,leftWidth:range(3,6),rightWidth:range(4,8),
    leftBank:range(.8,1.8),rightBank:range(1.4,2.7)};
  plan.cuts.push(cut);
  if (random() >= .60) return;
  const join = spine[Math.floor(range(2,5))], side = random()<.5 ? -1 : 1;
  const reach = range(8,15)*side, tail = range(-6,6);
  const branch = Array.from({length:4},(_,i)=>{
    const t = i/3, x = join.x+t*(tail*c-reach*s), z = join.z+t*(tail*s+reach*c);
    const groundHeight = uncutHeight(x,z);
    return {x,z,y:groundHeight-(1-t)*(uncutHeight(join.x,join.z)-join.y)};
  });
  plan.cuts.push({type:'tributary',spine:branch,leftWidth:range(1.8,3.2),rightWidth:range(2.2,4.2),
    leftBank:.85,rightBank:1.5});
}
