import { seedStream } from './seed.js';
import { polygonDistance } from './landformComposition.js';
import { sampleTerrainHeight } from '../terrain.js';

// Extend the interior shoulder away from the crest, with a distinct
// bench and a broad lower apron. Leave slopes for the normal trail graph
// to evaluate rather than flattening a route after generation.
export function widenMountainShelf(composition, summit) {
  const shelf = composition.raised.find(form => form.type === 'tableland');
  const random = seedStream(composition.seed, 'mountain-shelf-v35', composition.attempt);
  const along = .96 + .29 * random();
  const across = 1.34 + .46 * random();
  const dx = shelf.x - summit.x, dz = shelf.z - summit.z, distance = Math.hypot(dx, dz) || 1;
  const move = 1.1 + 2.1 * random(), ox = move * dx / distance, oz = move * dz / distance;
  const c = Math.cos(shelf.angle), s = Math.sin(shelf.angle);
  shelf.points = shelf.points.map(([x,z]) => {
    const u = ((x-shelf.x)*c + (z-shelf.z)*s) * along;
    const v = (-(x-shelf.x)*s + (z-shelf.z)*c) * across;
    return [shelf.x+ox+u*c-v*s, shelf.z+oz+u*s+v*c];
  });
  shelf.x += ox;
  shelf.z += oz;
  shelf.height = 3.5 + 1.25 * random();
  shelf.riser = 15.5 + 3.5 * random();
  shelf.approach = {...shelf.approach, width: 8 + 2 * random(), length: 22 + 4 * random()};
  shelf.woodedShelf = true;
  // Seeded proportions and angle expose different parts of the local
  // heightfield without imposing a shelf along the map boundary.
  summit.radiusX = 13.5 + 4 * random();
  summit.radiusZ = 8.8 + 3 * random();
  summit.angle += (random()-.5)*.48;
}

// Pick two points along the bench and verify the actual climbable surface
// between them before reserving the connection for the forest network.
export function mountainShelfAnchors(map, shelf, routing, endpoints, settings) {
  const { width, height, cellSize } = map;
  const offset = map.elevation.generation.heightOffset;
  const c = Math.cos(shelf.angle), s = Math.sin(shelf.angle);
  const target = (side, across) => [shelf.x + side*5.2*c - across*s, shelf.z + side*5.2*s + across*c];
  const onBench = (x,z) => polygonDistance((x+.5-width/2)*cellSize,(z+.5-height/2)*cellSize,shelf.points) >= 0
    && Math.abs(sampleTerrainHeight(map,x+.5,z+.5)-offset-shelf.height) <= .4;
  const around = ([tx,tz]) => {
    const gx = Math.floor(tx/cellSize+width/2), gz = Math.floor(tz/cellSize+height/2);
    const candidates=[];
    const margin=settings.nodeMargin;
    for(let z=Math.max(margin,gz-5);z<=Math.min(height-margin-1,gz+5);z++)
      for(let x=Math.max(margin,gx-5);x<=Math.min(width-margin-1,gx+5);x++)
        if(routing.allowed[z*width+x]&&onBench(x,z)
          && endpoints.every(p=>Math.hypot(x-p.x,z-p.z)>=7))candidates.push({x,z});
    return candidates.sort((a,b)=>Math.hypot(a.x-gx,a.z-gz)-Math.hypot(b.x-gx,b.z-gz)).slice(0,7);
  };
  for(const across of [0,-3,3,-5,5]){
    const first=around(target(-1,across)), second=around(target(1,across));
    for(const a of first)for(const b of second){
      if(Math.hypot(a.x-b.x,a.z-b.z)<settings.nodeSpacing)continue;
      const line=routing.route(a,b,new Set());
      if(line&&line.length>=15&&line.every(p=>onBench(p.x,p.z)))return [a,b];
    }
  }
  return [];
}
