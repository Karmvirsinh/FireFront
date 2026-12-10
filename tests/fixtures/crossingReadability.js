// Controlled one-bridge map. Equidistant paths merge before the crossing.
export function crossingReadabilityFixture(rendering = { evacuationReadability: true }) {
  const width = 15, height = 9, at = (x,z) => z * width + x;
  const cells = Array.from({ length: width * height }, () => ({
    terrain: 'clearing', fuelType: 'none', walkable: false,
  }));
  const wetCells = [];
  for (let z=0; z<height; z++) for (let x=6; x<=8; x++) {
    wetCells.push(at(x,z));
    cells[at(x,z)] = { terrain: 'water', fuelType: 'none', walkable: false };
  }
  const deck = [6,7,8].map(x=>at(x,4));
  const allowedCells = cells.map(()=>false);
  const route = (x,z) => {
    const i = at(x,z), bridge = deck.includes(i);
    cells[i] = { terrain: bridge ? 'bridge' : 'route', fuelType: bridge ? 'wood' : 'none', walkable: true };
    allowedCells[i] = true;
  };
  for(let x=1;x<=13;x++)route(x,4);
  for(const z of [3,5])for(const x of [2,3,4])route(x,z);
  cells[at(12,7)] = { terrain: 'vegetation', fuelType: 'grass', walkable: false };
  const start = { x:2,z:4 }, safeZone = { x:13,z:4 };
  const spawnCells = [at(2,3),at(2,5),at(3,4),at(1,4)];
  const field = y => ({width,height,cellSize:.5,units:'world',triangulation:'nw-se',cornerHeights:Array((width+1)*(height+1)).fill(y)});
  const bed = field(.24), deckSurface = field(.24);
  for(let z=0;z<=height;z++)for(let x=6;x<=9;x++)bed.cornerHeights[z*(width+1)+x]=-.12;
  const river={axis:'z',direction:1,points:Array.from({length:height+1},(_,z)=>({x:7.5,z,level:.08,radius:1.48}))};
  const water = { river, wetCells, bridges: [{ axis:'x', cells:deck, banks:[at(5,4),at(9,4)] }],
    trailElevation:{ ...deckSurface, surface:deckSurface } };
  return { width,height,cellSize:.5,cells,
    start,safeZone,spawnCells,buildings:[],
    origins:[{id:'origin-1',...start,spawnCells}],safeZones:[{id:'safe-1',...safeZone}],
    navigation:{mode:'path-first',allowedCells}, rendering,
    elevation:{...bed,surface:bed}, water };
}
