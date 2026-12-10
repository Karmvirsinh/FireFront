import { seedStream } from '../world/generation/seed.js';
import { isObservedNow } from './observeHazards.js';

const CUE_SECONDS = 1;
const CLEAR_SECONDS = 1.5;
const CLOSE_RADIUS = 2.5;

export function createHikerResponse(seed, id) {
  const random = seedStream(seed, 'hiker-route-v30', id);
  const order = [0, 1, 2, 3];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return { preference: [0, 1, 2, 3].map(direction => order.indexOf(direction)),
    encounter: null, lastCloseAt: -Infinity, count: 0 };
}

function closeSource(map, agent, site, fireCells, sensingRadius) {
  const { width, height } = map;
  const x = site % width, z = Math.floor(site / width);
  for (let row = Math.max(0, z - 1); row <= Math.min(height - 1, z + 1); row++) {
    for (let column = Math.max(0, x - 1); column <= Math.min(width - 1, x + 1); column++) {
      const i = row * width + column;
      if (fireCells[i].state === 'burning' && (!fireCells[i].originId || i === site)
        && isObservedNow(agent, map, i, CLOSE_RADIUS)
        && isObservedNow(agent, map, i, sensingRadius)) return i;
    }
  }
  return null;
}

// Observe the occupied cell or an imminent step, using the same fire buffer
// geometry as navigation. A hot tile or a collapsed deck alone is not a fire encounter.
export function noteCloseFire(map, agent, step, wasBuffered, wasStepBlocked,
  knownUnsafe, fireCells, elapsed, sensingRadius) {
  const position = agent.cell;
  const here = !agent.escaping && knownUnsafe[position]
    ? closeSource(map, agent, position, fireCells, sensingRadius) : null;
  const ahead = step != null && step !== position && knownUnsafe[step]
    ? closeSource(map, agent, step, fireCells, sensingRadius) : null;
  const response = agent.fireResponse;
  const continuing = elapsed - response.lastCloseAt < CLEAR_SECONDS;
  // Include the occupied buffer during escape to keep one encounter latched.
  if (continuing) {
    if (here !== null || ahead !== null || (agent.escaping && knownUnsafe[position]
      && closeSource(map, agent, position, fireCells, sensingRadius) !== null)) response.lastCloseAt = elapsed;
    return;
  }
  const cutOff = ahead !== null && !wasStepBlocked;
  if (!cutOff && (here === null || wasBuffered)) return;
  const site = cutOff ? step : position;
  const source = cutOff ? ahead : here;
  response.lastCloseAt = elapsed;
  const random = seedStream(map.generation.seed, `near-miss-v30:${agent.id}:${site}:${source}`, response.count++);
  const reacts = random() < .4;
  response.encounter = { site, source, time: elapsed, reacts,
    until: reacts ? elapsed + CUE_SECONDS : elapsed, reason: cutOff ? 'step-blocked' : 'buffer-advanced' };
}
