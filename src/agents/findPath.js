import { allowsPathEdge, isNavigable } from '../world/navigationPolicy.js';

const permitsCell = (map, index, graph) => graph ? graph.allowsCell(index) : isNavigable(map, index);

export function neighbors(map, index, graph) {
  const x = index % map.width;
  return [index - map.width, x < map.width - 1 ? index + 1 : -1,
    index + map.width, x > 0 ? index - 1 : -1]
    .filter(next => next >= 0 && next < map.cells.length && permitsCell(map, next, graph)
      && (graph ? graph.allowsEdge(index, next) : allowsPathEdge(map,index,next)));
}

// Traverse inbound edges so this is also correct for directed movement graphs.
export function distancesToGoals(map, goals, unsafe, graph) {
  const distances = new Int32Array(map.cells.length).fill(-1);
  const queue = [];
  const inbound = {
    allowsCell: cell => permitsCell(map, cell, graph),
    allowsEdge: (to, from) => graph ? graph.allowsEdge(from, to) : allowsPathEdge(map, from, to),
  };
  for (const goal of goals) {
    if (unsafe[goal] || distances[goal] >= 0 || !inbound.allowsCell(goal)) continue;
    distances[goal] = 0;
    queue.push(goal);
  }
  for (let i = 0; i < queue.length; i++) {
    for (const from of neighbors(map, queue[i], inbound)) {
      if (unsafe[from] || distances[from] >= 0) continue;
      distances[from] = distances[queue[i]] + 1;
      queue.push(from);
    }
  }
  return distances;
}

// With a unique direction ranking, the original planner prefers the
// lexicographically first shortest route. Follow that ranking downhill.
export function pathFromDistances(map, start, distances, graph, preference) {
  const path = [start];
  while (distances[start] > 0) {
    let best = -1;
    let bestRank = Infinity;
    for (const next of neighbors(map, start, graph)) {
      if (distances[next] !== distances[start] - 1) continue;
      const rank = edgeRank(start, next, map.width, preference);
      if (rank < bestRank) {
        best = next;
        bestRank = rank;
      }
    }
    if (best < 0) return null;
    path.push(best);
    start = best;
  }
  return path;
}

// Improvements enqueue a new entry. Outdated entries are discarded on pop.
function priorityQueue(compare) {
  const entries = [];
  return {
    push(entry) {
      let index = entries.length;
      entries.push(entry);
      while (index > 0) {
        const parent = (index - 1) >> 1;
        if (compare(entries[parent], entry) <= 0) break;
        entries[index] = entries[parent];
        index = parent;
      }
      entries[index] = entry;
    },
    pop() {
      const first = entries[0];
      const last = entries.pop();
      if (!entries.length) return first;
      let index = 0;
      while (2 * index + 1 < entries.length) {
        let child = 2 * index + 1;
        if (child + 1 < entries.length && compare(entries[child + 1], entries[child]) < 0) child++;
        if (compare(last, entries[child]) <= 0) break;
        entries[index] = entries[child];
        index = child;
      }
      entries[index] = last;
      return first;
    },
  };
}

// Shared four-neighbor search: nearest-goal Manhattan A*, or zero-heuristic
// Dijkstra. Stable f/h/index tie-breaking preserves the single-goal A* fixtures.
// Normal planning never permits an unsafe start, destination or intermediate cell.
function edgeRank(from, to, width, preference) {
  const offset = to - from;
  const direction = offset === -width ? 0 : offset === width ? 2 : offset === 1 ? 1 : 3;
  return preference[direction];
}

export function findPath(map, start, goal, unsafe, planner='astar', graph, preference) {
  if(!['astar','dijkstra'].includes(planner)) throw new Error('Unknown route planner');
  const goals=[...new Set(Array.isArray(goal)?goal:[goal])].filter(i=>permitsCell(map,i,graph)&&!unsafe[i]);
  if (!permitsCell(map, start, graph) || unsafe[start] || !goals.length) return null;
  const goalSet=new Set(goals);
  // Minimum Manhattan distance is admissible for unit-cost edge-sharing moves.
  const estimates=planner==='astar'?new Int32Array(map.cells.length).fill(-1):null;
  const heuristic=index=>{
    if(planner==='dijkstra')return 0;
    if(estimates[index]>=0)return estimates[index];
    let distance=Infinity;
    for(const goal of goals)distance=Math.min(distance,Math.abs(index%map.width-goal%map.width)+Math.abs(Math.floor(index/map.width)-Math.floor(goal/map.width)));
    return estimates[index]=distance;
  };
  const open = priorityQueue((a, b) => a.f - b.f
    || (a.rank < b.rank ? -1 : a.rank > b.rank ? 1 : 0)
    || a.h - b.h || a.cell - b.cell);
  const enqueue = (cell, cost, rank) => {
    const h = heuristic(cell);
    open.push({cell, cost, rank, h, f: cost + h});
  };
  enqueue(start, 0, '');
  const cost = new Map([[start, 0]]);
  // Among equally short routes, prefer the first edge on which they differ.
  // Compare it after f, but before h, so either planner honors this choice.
  const routeRanks = preference ? new Map([[start, '']]) : null;
  const rank = index => routeRanks?.get(index) ?? '';
  const parent = new Map();
  for (let entry; (entry = open.pop());) {
    const current = entry.cell;
    if (entry.cost !== cost.get(current) || entry.rank !== rank(current)) continue;
    if (goalSet.has(current)) {
      const path = [current];
      while (parent.has(path[0])) path.unshift(parent.get(path[0]));
      return path;
    }
    for (const next of neighbors(map, current, graph)) {
      const nextCost = cost.get(current) + 1;
      const oldCost = cost.get(next) ?? Infinity;
      const nextRank = preference ? rank(current) + edgeRank(current, next, map.width, preference) : '';
      if (unsafe[next] || nextCost > oldCost || (nextCost === oldCost && nextRank >= rank(next))) continue;
      cost.set(next, nextCost);
      routeRanks?.set(next, nextRank);
      parent.set(next, current);
      enqueue(next, nextCost, nextRank);
    }
  }
  return null;
}

// Emergency exit only for an already-buffered occupant. BFS finds the nearest
// safe cell through walkable buffer cells, never burning/hot cells. This is not
// permission for normal evacuation paths to enter buffers from safe ground.
export function findBufferExit(map, start, unsafe, direct, graph, preference) {
  if (!permitsCell(map, start, graph) || direct[start]) return null;
  const queue = [start];
  const parent = new Map([[start, null]]);
  for (let head = 0; head < queue.length; head += 1) {
    const current = queue[head];
    if (!unsafe[current]) {
      const path = [current];
      while (parent.get(path[0]) !== null) path.unshift(parent.get(path[0]));
      return path;
    }
    const steps = neighbors(map, current, graph);
    if (preference) steps.sort((a, b) =>
      edgeRank(current, a, map.width, preference) - edgeRank(current, b, map.width, preference));
    for (const next of steps) {
      if (direct[next] || parent.has(next)) continue;
      parent.set(next, current);
      queue.push(next);
    }
  }
  return null;
}
