import imported from './data/boulderReviewModels.json' with {type:'json'};
import kenney from './data/groundedRockModels.json' with {type:'json'};
import { sampleTerrainHeight } from '../terrain.js';
import { fitFormation, fitRock, measureRockExposure, rockGrade } from './rockContact.js';
import { seedStream } from './seed.js';

const tones={
  'layered-slab':.96,'forest-low':.74,'forest-ramp':.72,
  'weathered-boulder':1.04,'fractured-boulder':.88,'fallen-rocks':.92,
};

function protectedRockCells(map) {
  const bridges=map.water?.bridges??[];
  const entrances=map.buildings.map(building=>building.entrance);
  const banks=bridges.flatMap(bridge=>bridge.banks);
  const reserved=new Set([
    ...map.spawnCells,...(map.water?.wetCells??[]),
    ...map.camps.flatMap(camp=>[...camp.clearingCells,...camp.setbackCells,...camp.connectionCells]),
    ...map.buildings.flatMap(building=>building.cells),...bridges.flatMap(bridge=>bridge.cells),
  ]);
  for(const i of [...entrances,...banks]){
    const x=i%map.width,z=Math.floor(i/map.width);
    for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
      if(x+dx>=0&&x+dx<map.width&&z+dz>=0&&z+dz<map.height)reserved.add(i+dx+dz*map.width);
    }
  }
  return reserved;
}

export function addReviewBoulders(map) {
  let random=seedStream(map.generation.seed,'rock-formations-v38');
  const range=(min,max)=>min+(max-min)*random();
  const reserved=protectedRockCells(map);
  const retained=map.rockPlacements.filter(rock=>{
    if(rock.width<=.56&&(rock.width>.52||Math.hypot(...rockGrade(map,rock.x,rock.z,.36))<.41))return true;
    if(rock.blocker)for(const i of rock.cells)map.cells[i]={...map.cells[i],terrain:'clearing',walkable:true};
    return false;
  });
  const occupied=new Set(retained.filter(rock=>rock.blocker).flatMap(rock=>rock.cells));
  const substantial=new Set();
  const clear=i=>!map.navigation.allowedCells[i]&&!reserved.has(i)&&!occupied.has(i);
  const free=i=>clear(i)&&map.cells[i].fuelType==='none';
  const h=(x,z)=>sampleTerrainHeight(map,x,z);
  const faces=[], feet=[];
  for(let i=0;i<map.cells.length;i++){
    if(!free(i))continue;
    const x=i%map.width+range(.32,.68),z=Math.floor(i/map.width)+range(.32,.68);
    if(x<4||z<4||x>map.width-4||z>map.height-4)continue;
    const gradient=rockGrade(map,x,z,1.1),grade=Math.hypot(...gradient);
    const down=grade>.00001?gradient.map(v=>-v/grade):[0,1];
    if(grade>.33&&grade<1.55&&map.cells[i].surfaceCover==='mineral'
      &&map.cells[i].surfaceReason!=='exposed-dry-cut-bed'
      &&h(x-down[0]*2,z-down[1]*2)-h(x+down[0]*2,z+down[1]*2)>.42){
      faces.push({x,z,down,grade,rank:random()+Math.min(grade,.75)*.17});
    }
    if(grade>.29)continue;
    const rim=Math.max(h(x+7,z),h(x-7,z),h(x,z+7),h(x,z-7))-h(x,z);
    if(rim>.42||random()<.14)feet.push({x,z,down,rim,grade,rank:random()+Math.min(rim,1)*.48});
  }

  const placed=[], groups=[];
  const spaced=(site,distance)=>groups.every(group=>Math.hypot(group.x-site.x,group.z-site.z)>distance);

  function fit(site,model,role,width,angle,embed=0) {
    const {x,z,down}=site, geometry=imported[model]??kenney[model];
    const pose=role==='outcrop'||model==='weathered-boulder'||model==='fallen-rocks'
      ? fitFormation(map,geometry,{x,z,width,angle,role,down,embed})
      : fitRock(map,geometry,{x,z,width,angle,burial:.035});
    // Reject even buried portions near doors, marked paths and other placements.
    if(!pose||pose.cells.some(i=>!clear(i)))return null;
    const exposure=measureRockExposure(map,geometry,pose);
    if(!exposure.cells.length||exposure.cells.some(i=>!free(i)))return null;
    const {cells,...visible}=exposure;
    return {...pose,cells,model,role,width,angle,blocker:true,slab:false,
      exposed:visible,tone:tones[model]+range(-.045,.045)};
  }

  function install(site,kind,pieces) {
    const formation=groups.length;
    groups.push({...site,kind});
    for(const piece of pieces){
      placed.push({...piece,formation,formationKind:kind});
      for(const i of piece.cells){
        map.cells[i]={...map.cells[i],terrain:'obstacle',walkable:false};
        occupied.add(i);
        substantial.add(i);
      }
    }
  }

  function offset(site,tangent,downhill) {
    const [dx,dz]=site.down;
    return {...site,x:site.x+(dz*tangent+dx*downhill)/map.cellSize,
      z:site.z+(-dx*tangent+dz*downhill)/map.cellSize};
  }

  function ledge(site) {
    const heading=Math.atan2(...site.down);
    const arm=random()<.5?1:-1;
    const model=random()<.43?'forest-low':'layered-slab';
    const width=range(2.15,3.25);
    const anchor=fit(site,model,'outcrop',width,heading+range(-.28,.28),range(.015,.075));
    if(!anchor||anchor.exposed.peak<.30||anchor.exposed.width<1.45)return false;

    const companion=model==='forest-low'?'layered-slab':'forest-low';
    const trimModels=random()<.5?[companion,'forest-ramp']:['forest-ramp',companion];
    const touches=(a,b)=>b.cells.some(i=>a.cells.includes(i));
    const pieces=[anchor];
    for(const side of [arm,-arm]){
      const seam=offset(site,side*width*range(.28,.43),range(-.39,-.10));
      for(const other of trimModels){
        const trim=fit(seam,other,'outcrop',width*range(.54,.77),
          heading+side*range(.19,.46),range(.012,.07));
        if(trim&&trim.exposed.peak>.14&&touches(anchor,trim)){
          pieces.push(trim);
          break;
        }
      }
      if(pieces.length>1)break;
    }
    if(pieces.length<2)return false;
    if(random()<.43){
      const toe=offset(site,-arm*width*range(.25,.38),range(.20,.42));
      const remaining=[companion,'forest-ramp'].find(candidate=>candidate!==pieces[1].model);
      const fragment=fit(toe,remaining,'outcrop',width*range(.48,.66),heading-arm*.38,.037);
      if(fragment&&fragment.exposed.peak>.13&&pieces.some(piece=>touches(piece,fragment)))pieces.push(fragment);
    }
    install(site,'broken-ledge',pieces);
    return true;
  }

  faces.sort((a,b)=>b.rank-a.rank);
  feet.sort((a,b)=>b.rank-a.rank);
  const wantedLedges=Math.floor(range(1,4));
  for(const site of faces.slice(0,500)){
    if(groups.length>=wantedLedges)break;
    if(spaced(site,15))ledge(site);
  }

  random=seedStream(map.generation.seed,'rock-foothill-arrangements-v38');
  const target=groups.length+Math.floor(range(3,6));
  for(const site of feet.slice(0,550)){
    if(groups.length>=target)break;
    if(!spaced(site,13))continue;

    // Talus can share the same local slope as the face without mechanically
    // filling the full hillside. Keep at least one actual grounded fragment.
    if(site.rim>.42&&random()<.43){
      const main=fit(site,'fractured-boulder','boulder',range(1.72,2.6),range(-Math.PI,Math.PI));
      if(main&&main.exposed.peak>.42){
        const side=random()<.5?1:-1;
        const scatter=offset(site,side*range(.45,1.05),range(.42,.80));
        const chips=fit(scatter,'fallen-rocks','boulder',range(.85,1.38),range(-Math.PI,Math.PI));
        if(chips&&chips.exposed.peak>.10){
          install(site,'fallen-group',[main,chips]);
          continue;
        }
      }
    }

    const solo=fit(site,'weathered-boulder','boulder',range(2.2,3.45),range(-Math.PI,Math.PI));
    if(solo&&solo.exposed.peak>=.75&&solo.exposed.width>=1.55)install(site,'solo-boulder',[solo]);
  }
  return [...retained.filter(rock=>!rock.cells.some(i=>substantial.has(i))),...placed];
}
