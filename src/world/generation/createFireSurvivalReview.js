import { createV63Review } from './createShelterReview.js';
import { seedStream } from './seed.js';

export function addFlammableTrails(map) {
  const random = seedStream(map.generation.seed,'trail-fuel-v64');
  if (random() >= .62) return map;
  const protectedCells = new Set([
    ...map.spawnCells, ...map.camps.flatMap(camp => [...camp.clearingCells,...camp.setbackCells,...camp.connectionCells]),
    ...map.buildings.flatMap(building => [...building.cells,building.entrance]),
  ]);
  const candidates = map.pathNetwork.centerlines.flatMap(line => {
    const cells = line.map(point => point.z * map.width + point.x);
    return cells.slice(1,-3).flatMap((_, i) => {
      const run = cells.slice(i+1,i+4);
      const connected = run.every((cell,index) => index === 0
        || Math.abs(cell%map.width-run[index-1]%map.width)
          + Math.abs(Math.floor(cell/map.width)-Math.floor(run[index-1]/map.width)) === 1);
      return connected && run.every(cell => map.cells[cell]?.terrain === 'route' && map.cells[cell].fuelType === 'none'
        && !protectedCells.has(cell)) ? [run] : [];
    });
  });
  if (!candidates.length) return map;
  const patch = candidates[Math.floor(random()*candidates.length)];
  const cells = map.cells.slice();
  for (const cell of patch) cells[cell] = { ...cells[cell], fuelType:'grass', flammableTrail:true };
  return {...map,cells};
}

export function createV65Review(seed, prepared) {
  const map = createV64Review(seed,prepared);
  return { ...map, agentCharacters:true, rendering:{...map.rendering, agentExperience:true} };
}

export function createV64Review(seed, prepared) {
  const map = addFlammableTrails(createV63Review(seed,prepared,.2));
  return { ...map, rendering: { ...map.rendering, closedBackBunker:true },
    fireRules: { ignitionModes:true, heatExposure:true } };
}
