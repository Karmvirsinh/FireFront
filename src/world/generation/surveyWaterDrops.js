import { sampleWaterSurface } from '../waterSurface.js';
import { sampleTerrainHeight } from '../terrain.js';

function reaches(map, channel, course, ledges) {
  const bridges=map.water.bridges.flatMap(b=>[...b.cells,...b.banks]);
  const points=channel.points.map(p=>({...p,level:sampleWaterSurface(map.water,p.x,p.z).level}));
  const grades=points.slice(1).map((p,i)=>(points[i].level-p.level)/
    (map.cellSize*Math.hypot(p.x-points[i].x,p.z-points[i].z)));
  const result=[];
  // Leave an approach and a receiving station. At the same time, avoid
  // mistaking a tapered head or another channel's confluence for a drop.
  for(let start=2;start<grades.length-3;start++){
    if(grades[start]<.22)continue;
    let end=start+1;
    while(end<grades.length-2 && grades[end]>=.17)end++;
    const span=points.slice(start-1,end+2);
    const fall=points[start].level-points[end].level;
    if(fall>=.135 && span.every(p=>p.level-sampleTerrainHeight(map,p.x,p.z)>.035)
      && span.every(p=>!bridges.some(i=>Math.hypot(p.x-i%map.width-.5,p.z-Math.floor(i/map.width)-.5)<p.radius+2))){
      const lip=grades[start]>=.68 && end===start+1 && fall>=.32
        && grades[start-1]<.11 && grades[end]<.11;
      const steep = ledges ? supportedLip(map, points, grades, start, end) : null;
      result.push(steep ? {course,...steep} : {course,kind:lip&&!ledges?'waterfall':'cascade',fall,
        points:span,start:1,base:end-start+1,cellSize:map.cellSize});
    }
    start=end-1;
  }
  return result;
}

function supportedLip(map, points, grades, start, end) {
  const steepSegment = (top, foot) => [.25,.5,.75].every(t => {
    const x = top.x + (foot.x - top.x) * t, z = top.z + (foot.z - top.z) * t;
    const { edge, level } = sampleWaterSurface(map.water, x, z);
    return edge < -.15 && level - sampleTerrainHeight(map, x, z) > .035;
  });
  for (let i = start; i < end; i++) {
    if (grades[i - 1] > .30) continue;
    // A sharply defined face can straddle two generated stations. Require
    // both segments to be steep before treating that short reach as one lip.
    for (const length of [1,2]) {
      const landing = i + length;
      if (landing > end || grades[landing] > .30) continue;
      const path = points.slice(i, landing + 1);
      const face = grades.slice(i, landing);
      const fall = path[0].level - path.at(-1).level;
      if (fall < .44 || face.some(grade => grade < .88)
        || length === 2 && Math.max(...face) < 1.2) continue;
      if (path.slice(1).every((point,j)=>steepSegment(path[j],point))) {
        return { kind: 'waterfall', fall, points: points.slice(i - 1, landing + 3),
          start: 1, base: length + 1, cellSize: map.cellSize };
      }
    }
  }
  return null;
}

export function surveyWaterDrops(map, { ledges = false } = {}) {
  if(!map.water?.river)return {suitable:0,drops:[]};
  const candidates=reaches(map,map.water.river,'river',ledges);
  if(map.water.tributary)candidates.push(...reaches(map,map.water.tributary,'tributary',ledges));
  candidates.sort((a,b)=>(ledges ? Number(b.kind==='waterfall')-Number(a.kind==='waterfall') : 0) || b.fall-a.fall);
  return {suitable:candidates.length,drops:candidates.slice(0,2)};
}
