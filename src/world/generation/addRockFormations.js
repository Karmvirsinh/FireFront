import models from './data/groundedRockModels.json' with {type:'json'};
import { sampleTerrainHeight } from '../terrain.js';
import { seedStream, TERRAIN_REVIEW_LANDFORMS, SUMMIT_REVIEW_LANDFORMS, MOUNTAIN_REVIEW_LANDFORMS, PROCEDURAL_REVIEW_LANDFORMS, LANDFORM_REVIEW_COMPOSITION, BOULDER_REVIEW_COMPOSITION } from './seed.js';
import { addReviewBoulders } from './addReviewBoulders.js';
import { fitFormation,rockGrade } from './rockContact.js';

// Widths are the longest native plan axis before a uniform scale. Relative
// to the 0.49 m hiker, low/ramp profiles span a few body heights, while a
// high ledge or tall boulder can stand higher than a hiker.
const widths={
  'forest-low':[1.42,2.25],'forest-ramp':[1.40,1.95],'forest-high':[1.30,2.04],
  'grave-tall':[1.0,1.5],'town-wide':[.89,1.3],'town-large':[1.07,1.55],
  'grave-rounded':[.98,1.52],'nature-low':[1.17,1.59],
};

export function addRockFormations(map) {
  if(map.elevation?.generation?.composition?.version===BOULDER_REVIEW_COMPOSITION)return addReviewBoulders(map);
  const random=seedStream(map.generation.seed,'rock-formations-v1');
  const mountain=map.elevation?.generation?.composition?.raised?.some(form=>form.woodedShelf) ?? false;
  const terrainReview = [TERRAIN_REVIEW_LANDFORMS, SUMMIT_REVIEW_LANDFORMS, MOUNTAIN_REVIEW_LANDFORMS, PROCEDURAL_REVIEW_LANDFORMS, LANDFORM_REVIEW_COMPOSITION]
    .includes(map.elevation?.generation?.composition?.version);
  const protectedCells=new Set([
    ...map.spawnCells,...(map.water?.wetCells??[]),...(map.water?.bridges.flatMap(b=>[...b.cells,...b.banks])??[]),
    ...map.camps.flatMap(c=>[...c.clearingCells,...c.setbackCells]),
    ...map.buildings.flatMap(b=>[...b.cells,b.entrance]),
  ]);
  const clearOfRoutes=i=>!map.navigation.allowedCells[i]&&!protectedCells.has(i);
  const free=i=>clearOfRoutes(i)&&map.cells[i].fuelType==='none';
  function retire(p) {
    if(p.blocker)for(const i of p.cells)map.cells[i]={...map.cells[i],terrain:'clearing',walkable:true};
  }
  // Smooth, continuous steep faces are exposed material, not loose rubble.
  // At a gentle shelf the same small stones keep their original transforms.
  const retained=map.rockPlacements.filter(p=>{
    const grade=Math.hypot(...rockGrade(map,p.x,p.z,.36));
    if(p.width>.52||grade<.41)return true;
    retire(p);
    return false;
  });
  const added=[],used=new Set();
  const near=(p,x,z,d)=>Math.hypot(p.x-x,p.z-z)<d;
  function attach(site,model,role) {
    const {x,z,down}=site,[low,high]=widths[model];
    const width=(low+(high-low)*random())*(mountain?(role==='outcrop'?1.17:1.25):1);
    const sway=role==='outcrop'?(random()-.5)*(mountain?.65:.30):random()*Math.PI*2;
    const angle=Math.atan2(down[0],down[1])+sway;
    const embed=mountain&&role==='outcrop'?.035+random()*.085:0;
    const fitted=fitFormation(map,models[model],{x,z,width,role,down,angle,embed});
    const foothill=mountain&&role==='boulder'&&site.foot>.48;
    if(!fitted||fitted.cells.some(i=>!(foothill?clearOfRoutes(i):free(i))||used.has(i)))return false;
    // A prior multi-cell boulder can be replaced whole or left intact.
    // Partial replacement would leave unrealized cells behind.
    const claimed=new Set(fitted.cells);
    if(retained.some(p=>p.blocker&&p.width>.52&&p.cells.some(i=>claimed.has(i))
      &&!p.cells.every(i=>claimed.has(i))))return false;
    for(let n=retained.length-1;n>=0;n--)if(retained[n].cells.some(i=>claimed.has(i))){
      retire(retained[n]);retained.splice(n,1);
    }
    for(const i of claimed){
      const surface=mountain?{fuelType:'none',surfaceCover:'mineral'}:null;
      map.cells[i]={...map.cells[i],...surface,terrain:'obstacle',walkable:false};
      used.add(i);
    }
    const tone=mountain ? (role==='outcrop'?.62:.74)+random()*.22 : .89+random()*.15;
    added.push({...fitted,model,width,angle,role,blocker:true,tone,slab:false});
    return true;
  }

  const faces=[],feet=[];
  for(let j=0;j<map.cells.length;j++){
    if(!(mountain?clearOfRoutes(j):free(j)))continue;
    const x=j%map.width+.35+random()*.30,z=Math.floor(j/map.width)+.35+random()*.30;
    if(x<2.5||z<2.5||x>map.width-2.5||z>map.height-2.5)continue;
    const gradient=rockGrade(map,x,z,1.1),grade=Math.hypot(...gradient);
    const down=grade<1e-5?[0,1]:gradient.map(v=>-v/grade);
    const surface=sampleTerrainHeight(map,x,z);
    const exposed = !terrainReview || (map.cells[j].surfaceCover === 'mineral'
      && map.cells[j].surfaceReason !== 'exposed-dry-cut-bed'
      && sampleTerrainHeight(map,x-down[0]*2,z-down[1]*2)
        - sampleTerrainHeight(map,x+down[0]*2,z+down[1]*2) > .5);
    if(grade>.32&&grade<1.9&&exposed)faces.push({x,z,down,grade,rank:random()});
    if(grade<.39){
      const foot=mountain?Math.max(...[[6,0],[-6,0],[0,6],[0,-6]].map(([dx,dz])=>
        sampleTerrainHeight(map,x+dx,z+dz)-surface))
        : sampleTerrainHeight(map,x-down[0]*3.5,z-down[1]*3.5)-surface;
      if(mountain&&!free(j)&&foot<=.48)continue;
      const bank=(map.water?.bridges??[]).some(b=>b.banks.some(i=>
        Math.hypot(x-i%map.width-.5,z-Math.floor(i/map.width)-.5)<8));
      let nearTread=false;
      for(let dz=-4;dz<=4&&!nearTread;dz++)for(let dx=-4;dx<=4;dx++){
        if(Math.hypot(dx,dz)>4)continue;
        const gx=Math.floor(x)+dx,gz=Math.floor(z)+dz;
        if(gx>=0&&gx<map.width&&gz>=0&&gz<map.height
          &&map.navigation.allowedCells[gz*map.width+gx])nearTread=true;
      }
      if(foot>.23||bank||random()<.06)
        feet.push({x,z,down,foot,rank:mountain?random()+2*Math.min(2,foot)+(bank?.35:0)
          :random()+(bank?1.8:Math.min(.8,foot))+(nearTread?.9:0)});
    }
  }
  faces.sort((a,b)=>b.rank-a.rank);
  feet.sort((a,b)=>b.rank-a.rank);
  for(const site of faces.slice(0,1250)){
    if(added.length>=6)break;
    if(added.some(p=>near(p,site.x,site.z,12)))continue;
    const prefer=site.grade>.66?'forest-high':site.grade<.48?'forest-ramp':'forest-low';
    const faceModels = terrainReview && site.grade > .67
      ? ['forest-low', 'forest-high'] : ['forest-low', 'forest-high', 'forest-ramp'];
    const order=mountain
      ? ['forest-low','forest-ramp'].filter(model=>
        (site.grade<.76||model!=='forest-ramp')
        && added.filter(rock=>rock.model===model).length<3)
      : [prefer,...faceModels.filter(model=>model!==prefer)];
    order.some(model=>attach(site,model,'outcrop'));
  }
  const target=added.length+5;
  for(const site of feet.slice(0,680)){
    if(added.length>=target)break;
    if(added.some(p=>near(p,site.x,site.z,10)))continue;
    const order=mountain?['town-wide','grave-rounded','nature-low','town-large']:['town-wide','grave-tall','town-large'];
    const first=Math.floor(random()*order.length);
    order.some((_,i)=>{
      const model=order[(i+first)%order.length];
      return (!mountain||added.filter(rock=>rock.model===model).length<2)&&attach(site,model,'boulder');
    });
  }
  return [...retained,...added];
}
