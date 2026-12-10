import { allowsPathEdge, isNavigable } from '../world/navigationPolicy.js';

const permitsCell = (map, index, graph) => graph ? graph.allowsCell(index) : isNavigable(map, index);

export function neighbors(map, index, graph) {
  const x = index % map.width;
  return [index - map.width, x < map.width - 1 ? index + 1 : -1,
    index + map.width, x > 0 ? index - 1 : -1]
    .filter(next => next >= 0 && next < map.cells.length && permitsCell(map, next, graph)
      && (graph ? graph.allowsEdge(index, next) : allowsPathEdge(map,index,next)));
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
  const open = new Set([start]);
  const cost = new Map([[start, 0]]);
  // Among equally short routes, prefer the first edge on which they differ.
  // Compare it after f, but before h, so either planner honors this choice.
  const routeRanks = preference ? new Map([[start, '']]) : null;
  const rank = index => routeRanks?.get(index) ?? '';
  const parent = new Map();
  while (open.size) {
    let current = null;
    for (const index of open) {
      const h = heuristic(index);
      const bestH = current === null ? Infinity : heuristic(current);
      const f = cost.get(index) + h;
      const bestF = current === null ? Infinity : cost.get(current) + bestH;
      if (f < bestF || (f === bestF && (rank(index) < rank(current)
        || (rank(index) === rank(current) && (h < bestH || (h === bestH && index < current)))))) current = index;
    }
    if (goalSet.has(current)) {
      const path = [current];
      while (parent.has(path[0])) path.unshift(parent.get(path[0]));
      return path;
    }
    open.delete(current);
    for (const next of neighbors(map, current, graph)) {
      const nextCost = cost.get(current) + 1;
      const oldCost = cost.get(next) ?? Infinity;
      const nextRank = preference ? rank(current) + edgeRank(current, next, map.width, preference) : '';
      if (unsafe[next] || nextCost > oldCost || (nextCost === oldCost && nextRank >= rank(next))) continue;
      cost.set(next, nextCost);
      routeRanks?.set(next, nextRank);
      parent.set(next, current);
      open.add(next);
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
