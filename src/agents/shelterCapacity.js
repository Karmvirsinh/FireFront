import { findPath } from './findPath.js';
import { createFlexibleGraph } from './createFlexibleGraph.js';

export function shelterAssignmentFits(choices, capacities) {
  const slots = capacities.flatMap((capacity, index) => Array(capacity).fill(index));
  const occupants = new Int32Array(slots.length).fill(-1);
  function assign(agent, seen) {
    for (const [slot, shelter] of slots.entries()) {
      if (seen.has(slot) || !choices[agent].includes(shelter)) continue;
      seen.add(slot);
      if (occupants[slot] < 0 || assign(occupants[slot], seen)) {
        occupants[slot] = agent;
        return true;
      }
    }
    return false;
  }
  return choices.every((_, agent) => assign(agent, new Set()));
}

export function fitShelterCapacities(map) {
  const clear = new Uint8Array(map.cells.length);
  const graphs = [undefined, createFlexibleGraph(map).withBrush(clear)];
  const options = graphs.map(graph => map.spawnCells.map((cell) => map.safeZones.flatMap((shelter,index) =>
    findPath(map, cell, shelter.arrivalCells, clear, 'astar', graph) ? [index] : [])));
  const population = map.spawnCells.length;
  const first = Math.floor(population / 2);
  for (let seats = population; seats <= 2 * population; seats++) {
    for (let offset = 0; offset <= population; offset++) {
      for (const direction of offset ? [-1,1] : [1]) {
        const a = first + offset * direction, b = seats - a;
        if (a < 1 || b < 1 || a > population || b > population) continue;
        if (options.every(set => shelterAssignmentFits(set,[a,b]))) return [a,b];
      }
    }
  }
  throw new Error('Initial groups cannot be assigned to reachable shelter spaces.');
}

export function createShelterAdmissions(shelters) {
  const byCell = new Map();
  const entries = shelters.map(shelter => ({ ...shelter, occupants: new Set() }));
  for (const entry of entries) for (const cell of entry.arrivalCells) byCell.set(cell, entry);
  const full = entry => entry.occupants.size >= entry.capacity;
  return {
    availableCells: () => [...byCell.keys()].filter(cell => !full(byCell.get(cell))),
    isFull(cell) { const entry = byCell.get(cell); return entry ? full(entry) : false; },
    admit(agent, cell) {
      const entry = byCell.get(cell);
      if (!entry || agent.admittedShelter || full(entry)) return false;
      entry.occupants.add(agent);
      agent.admittedShelter = entry.id;
      return true;
    },
    status: () => entries.map(entry => ({
      id: entry.id, capacity: entry.capacity, occupants: entry.occupants.size, full: full(entry),
      doorClosed: entry.kind === 'bunker' && full(entry) && [...entry.occupants].every(agent => agent.campHidden),
    })),
    reset() { for (const entry of entries) entry.occupants.clear(); },
  };
}
