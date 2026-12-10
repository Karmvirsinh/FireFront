import { sampleTerrainHeight, sampleTraversalHeight } from '../world/terrain.js';

// Mixed deck/ground edges can carry surface fire when the two surfaces
// come within 0.25 world units vertically along their shared cell edge.
export const WOOD_CONTACT_HEIGHT = .25;

export function bridgeFireContacts(map) {
  const candidates = new Set();
  const linked = new Map();
  const wood = i => map.cells[i]?.terrain === 'bridge';
  function adjacent(i) {
    const x = i % map.width;
    return [i-map.width, x+1<map.width ? i+1 : -1, i+map.width, x>0 ? i-1 : -1]
      .filter(j => j >= 0 && j < map.cells.length);
  }
  map.cells.forEach((cell, i) => {
    if (cell.terrain !== 'bridge' || cell.fuelType !== 'wood') return;
    candidates.add(i);
    for (const j of adjacent(i)) candidates.add(j);
    for (const j of adjacent(i)) {
      if (!wood(j)) continue;
      const sections = linked.get(i) ?? new Set();
      if (map.water?.bridges.some(b => {
        const position = b.cells.indexOf(i);
        return position >= 0 && (b.cells[position-1] === j || b.cells[position+1] === j);
      })) sections.add(j);
      linked.set(i, sections);
    }
  });

  function contact(i, j) {
    if (!wood(i) && !wood(j)) return true;
    if (wood(i) && wood(j)) return linked.get(i)?.has(j) ?? false;
    const deck = wood(i) ? i : j;
    const x = (i%map.width + j%map.width)/2 + .5;
    const z = (Math.floor(i/map.width) + Math.floor(j/map.width))/2 + .5;
    // Sample slightly inside the deck cell for unambiguous surface selection.
    const dx = Math.sign(deck%map.width + .5 - x) * 1e-7;
    const dz = Math.sign(Math.floor(deck/map.width) + .5 - z) * 1e-7;
    for (const t of [-.4, 0, .4]) {
      const gx = x + (dz ? t : 0), gz = z + (dx ? t : 0);
      if (Math.abs(sampleTraversalHeight(map,gx+dx,gz+dz) - sampleTerrainHeight(map,gx,gz)) <= WOOD_CONTACT_HEIGHT) return true;
    }
    return false;
  }
  return new Map([...candidates].map(i => [i, adjacent(i).filter(j => contact(i,j))]));
}
