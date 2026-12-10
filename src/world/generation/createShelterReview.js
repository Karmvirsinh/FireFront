import { createV62Review } from './createEvacuationReview.js';
import { fitShelterCapacities } from '../../agents/shelterCapacity.js';
import { seedStream } from './seed.js';

export function createV63Review(seed, prepared, bunkerChance = .4) {
  const map = createV62Review(seed, prepared);
  const capacities = fitShelterCapacities(map);
  const random = seedStream(seed,'shelter-types-v63');
  const bunker = random() < bunkerChance ? Math.floor(random() * map.safeZones.length) : -1;
  map.shelters = map.safeZones.map((zone,index)=>({
    id: zone.id, capacity: capacities[index], arrivalCells: zone.arrivalCells,
    kind: index === bunker ? 'bunker' : 'camp',
  }));
  return map;
}
