import { findCoolerGround } from './findCoolerGround.js';
import { canWitnessLoss, characterFor, noteAgentEvent } from './agentCharacter.js';
import { applyHeatExposure, heatDamageRate } from './heatExposure.js';
import { createShelterAdmissions } from './shelterCapacity.js';
import {getSafeCells} from '../world/mapContract.js';
import { allowsPathEdge, isNavigable } from '../world/navigationPolicy.js';
import { observeHazards, rememberHazard, isObservedNow } from './observeHazards.js';
import { AGENT_CONFIG } from './agentConfig.js';
import { findPath, findBufferExit, neighbors, distancesToGoals, pathFromDistances } from './findPath.js';
import { createFlexibleGraph } from './createFlexibleGraph.js';
import { createBodyTraffic } from './bodyTraffic.js';
import { createCampSettling } from './campSettling.js';
import { createOriginEgress } from './originEgress.js';
import { treadEdgeInterior, treadPoint } from '../world/generation/trailTread.js';
import { terrainTravelGrade } from '../world/terrain.js';
import { mountainLimit, refinedTreadStepAllowed, touchesRefinedTread } from '../world/generation/trailTerrain.js';
import { createHikerResponse, noteCloseFire } from './closeFireReaction.js';

export function createAgentSimulation(map, config = AGENT_CONFIG) {
  let awareness = config.awareness ?? 'global';
  let planner=config.planner??'astar';
  let navigationMode = config.navigationMode ?? 'path-first';
  const validNavigation = value => value === 'path-first' || value === 'flexible';
  if(!['astar','dijkstra'].includes(planner))throw new Error('Invalid planner');
  if (!validNavigation(navigationMode)) throw new Error('Invalid navigation mode');
  const detectionRadius = config.detectionRadius ?? 4;
  const retryDelay=config.retryDelaySeconds??5, retryInterval=config.retryIntervalSeconds??5;
  const memoryAge=config.hazardMemoryAgeSeconds??10;
  if(!Number.isFinite(retryDelay)||retryDelay<0||!Number.isFinite(retryInterval)||retryInterval<=0
    ||!Number.isFinite(memoryAge)||memoryAge<0) throw new Error('Invalid Local retry timing.');
  let elapsed=0;
  const validModel = value => ['global','local'].includes(value);
  if(!validModel(awareness)||!Number.isFinite(detectionRadius)||detectionRadius<0) {
    throw new Error('Invalid awareness model or detection radius.');
  }
  const goals=getSafeCells(map),goalSet=new Set(goals);
  const shelters = map.shelters ? createShelterAdmissions(map.shelters) : null;
  const individualResponses = map.generation?.hikerResponses === 'close-fire-v1';
  const spawns = config.spawnCells ?? map.spawnCells ?? Array.from({ length: config.population }, (_, i) =>
    (map.start.z - 2 + Math.floor(i / 5)) * map.width + map.start.x - 2 + i % 5);
  if (spawns.length !== config.population || spawns.some((index) => !isNavigable(map, index))) {
    throw new Error('Agent spawns must match the population and be walkable.');
  }
  const simulation = { agents: [], started: false, plans: 0, retries: 0 };
  const activeTread = new WeakMap();
  // Rendering observes contact timestamps. They are never used for routing.
  const crossingContacts = new WeakMap();
  const crossings = new Map();
  if (map.rendering?.evacuationReadability) {
    for (const bridge of map.water?.bridges ?? []) {
      for (const cell of [...bridge.cells, ...bridge.banks]) crossings.set(cell, bridge);
    }
  }
  const traffic = config.embodiedAgents ? createBodyTraffic(map, () => simulation.agents) : null;
  const egress = map.origins?.some(origin => origin.egress) ? createOriginEgress(map,
    traffic ?? createBodyTraffic(map, () => simulation.agents)) : null;
  const burnableOrigins = new Map((map.buildings ?? []).filter(b => b.burnableOrigin).map(b => [b.id, b]));
  const settling = traffic && map.camps?.length ? createCampSettling(map, traffic) : null;
  if (traffic && new Set(spawns).size !== spawns.length) throw new Error('Body-aware agents require distinct spawn cells.');
  let flexible = null;
  let actualBrush, actualGraph;
  let lastUnsafe = null;
  let lastDirect = null;
  let shelterReachability;
  const waypoint = cell => navigationMode === 'path-first' || map.pathNetwork?.refinedTreadCells ? treadPoint(map,cell)
    : {x:cell%map.width+.5,z:Math.floor(cell/map.width)+.5};
  function reset() {
    traffic?.reset();
    settling?.reset();
    shelters?.reset();
    egress?.reset();
    if (navigationMode === 'flexible') flexible ??= createFlexibleGraph(map);
    actualBrush = navigationMode === 'flexible' ? new Uint8Array(map.cells.length) : null;
    actualGraph = actualBrush ? flexible.withBrush(actualBrush) : undefined;
    simulation.agents = spawns.map((cell, id) => ({ id, cell, spawnCell: cell, ...waypoint(cell),
      ...(map.fireRules?.heatExposure ? {health:100, heatRate:0, lossCause:null, coolingStep:false, retreatedFrom:new Set()} : {}),
      state: 'waiting', path: [], target: null,
      needsPlan: true, centering: false, escaping: false, destination: null,
      observed: new Uint8Array(map.cells.length), observedUnsafe: new Uint8Array(map.cells.length),
      observedDirect: new Uint8Array(map.cells.length),
      lastObservedAt: new Float64Array(map.cells.length).fill(-Infinity),
      planningUnsafe: new Uint8Array(map.cells.length), planningDirect: new Uint8Array(map.cells.length),
      knownBrush: actualBrush && awareness === 'local' ? new Uint8Array(map.cells.length) : null,
      knownCollapsed: new Set(),
      uncertain: new Set(), trappedSince: null, lastRetryAt: -Infinity, retryCount: 0 }));
    for (const agent of simulation.agents) {
      agent.graph = agent.knownBrush ? flexible.withBrush(agent.knownBrush) : actualGraph;
      if (individualResponses) agent.fireResponse = createHikerResponse(map.generation.seed, agent.id);
      if (map.agentCharacters) {
        agent.thoughtSeed = map.generation?.seed ?? 0;
        agent.character = characterFor(agent.thoughtSeed,agent.id);
        noteAgentEvent(agent,'waiting',0);
      }
      egress?.seat(agent);
    }
    simulation.started = false;
    simulation.plans = simulation.retries = 0;
    elapsed=0;
    lastUnsafe = lastDirect = null;
    shelterReachability = undefined;
  }
  reset();
  function counts() {
    const result = { waiting: 0, evacuating: 0, trapped: 0, evacuated: 0, lost: 0 };
    simulation.agents.forEach((agent) => { result[agent.state] += 1; });
    return result;
  }
  function atCenter(agent) {
    const {x,z}=waypoint(agent.cell);
    return Math.abs(agent.x-x)<1e-9 && Math.abs(agent.z-z)<1e-9;
  }
  function plan(agent, unsafe, direct, sensedHeat, nearbyHeat) {
    simulation.plans += 1;
    agent.escaping = Boolean(unsafe[agent.cell]);
    const preference = agent.fireResponse?.preference;

    let routeUnsafe = unsafe;
    let heatAt;
    if (sensedHeat) {
      heatAt = cell => { const {x,z} = waypoint(cell); return sensedHeat(x,z); };
      // A failed hot approach must not become the next target merely because
      // the agent was able to step away. Reopen it as soon as it is no hotter.
      const heatHere = heatAt(agent.cell);
      for (const cell of agent.retreatedFrom) {
        if (cell === agent.cell || heatAt(cell) <= heatHere + 1e-6) agent.retreatedFrom.delete(cell);
        else {
          if (routeUnsafe === unsafe) routeUnsafe = unsafe.slice();
          routeUnsafe[cell] = 1;
        }
      }
      agent.coolingStep = false;
    }
    const available = shelters?.availableCells() ?? goals;
    let distances;
    if (awareness === 'global' && !agent.escaping) {
      // Share one reachability check per hazard snapshot and set of open shelters.
      // The normal planner still handles individual heat exclusions and tie breaks.
      const key = available.join(',');
      if (shelterReachability?.key !== key) {
        shelterReachability = {key, distances: distancesToGoals(map, available, unsafe, agent.graph)};
      }
      distances = shelterReachability.distances;
    }
    let path = null;
    if (agent.escaping) path = findBufferExit(map, agent.cell, unsafe, direct, agent.graph, preference);
    else if (!distances || distances[agent.cell] >= 0) {
      path = distances && preference && routeUnsafe === unsafe
        ? pathFromDistances(map, agent.cell, distances, agent.graph, preference)
        : findPath(map, agent.cell, available, routeUnsafe, planner, agent.graph, preference);
    }
    // Try a cooler legal first step before accepting the ordinary route.
    if (agent.character && !agent.escaping && path?.length > 1 && nearbyHeat) {
      const heatAt = cell => { const {x,z} = waypoint(cell); return nearbyHeat(x,z); };
      const nextHeat = heatAt(path[1]);
      if (nextHeat > heatAt(agent.cell) + 1 + 7 * agent.character.risk) {
        const coolerStarts = routeUnsafe.slice();
        for (const next of neighbors(map,agent.cell,agent.graph)) {
          if (heatAt(next) >= nextHeat) coolerStarts[next] = 1;
        }
        path = findPath(map,agent.cell,shelters?.availableCells() ?? goals,coolerStarts,planner,agent.graph,preference) ?? path;
      }
    }
    const previousDestination = agent.destination;
    agent.destination=!agent.escaping&&path?path.at(-1):null;
    if (!path && heatAt && map.agentCharacters) {
      const canAssess = cell => awareness === 'global' || isObservedNow(agent,map,cell,detectionRadius);
      path = findCoolerGround(map,agent.cell,unsafe,direct,agent.graph,heatAt,canAssess);
      if (path) {
        path.slice(0,-1).forEach(cell => agent.retreatedFrom.add(cell));
        agent.coolingStep = true;
      }
    } else if (!path && heatAt) {
      let bestHeat = heatAt(agent.cell) - 1e-6;
      let cooler = null;
      for (const next of neighbors(map, agent.cell, agent.graph)) {
        if (direct[next] || (unsafe[next] && !agent.escaping)) continue;
        const heat = heatAt(next);
        if (heat < bestHeat) { bestHeat = heat; cooler = next; }
      }
      if (cooler !== null) {
        agent.retreatedFrom.add(agent.cell);
        agent.coolingStep = true;
        path = [agent.cell,cooler];
      }
    }
    agent.path = path?.slice(1) ?? [];
    agent.target = null;
    agent.centering = false;
    agent.needsPlan = false;
    agent.state = path ? 'evacuating' : 'trapped';
    if (agent.character && shelters?.isFull(previousDestination)
      && isObservedNow(agent,map,previousDestination,detectionRadius)) {
      noteAgentEvent(agent,agent.destination===null?'full':'fullReroute',elapsed);
    } else if (!path && (agent.reaction?.event!=='blocked' || elapsed-agent.reaction.time>4)) {
      noteAgentEvent(agent,'trapped',elapsed);
    }
    else if (agent.coolingStep && !(agent.reaction?.event === 'blocked' && agent.reaction.time === elapsed))
      noteAgentEvent(agent,'cooling',elapsed);
    else if (previousDestination !== null && agent.destination !== null && previousDestination !== agent.destination)
      noteAgentEvent(agent,'rerouted',elapsed);
    else if (agent.reaction && (elapsed-agent.reaction.time > 4 || ['waiting','trapped'].includes(agent.reaction.event)))
      noteAgentEvent(agent,'moving',elapsed);
    if (shelters) agent.shelterWaitReason = !path && !agent.escaping ? 'No reachable shelter with room' : null;
  }
  function syncPlanningKnowledge(agent) {
    agent.planningUnsafe.set(agent.observedUnsafe);
    agent.planningDirect.set(agent.observedDirect);
    // Uncertain is persistent planning state, not a claim of observed clearance.
    for(const i of agent.uncertain) { agent.planningUnsafe[i]=0;agent.planningDirect[i]=0; }
  }
  function routeNeedsUpdate(agent, unsafe, direct) {
    if (agent.coolingStep && agent.state !== 'trapped') {
      const step = agent.target ?? agent.path[0];
      return [step,...agent.path].some(cell => direct[cell] || (unsafe[cell] && !agent.escaping));
    }
    if (agent.state === 'trapped') return true;
    if (agent.escaping && (navigationMode === 'flexible' || individualResponses)) {
      // Intermediate buffer cells are legal during an escape. A change away
      // from this route must not repeatedly pull the agent back to its center.
      const exit = agent.path.at(-1) ?? agent.target;
      return !unsafe[agent.cell] || direct[agent.target] || agent.path.some(cell => direct[cell])
        || (exit !== null && unsafe[exit]);
    }
    // Keep the established Path-first replay behavior.
    return agent.escaping || unsafe[agent.cell] || unsafe[agent.target] || agent.path.some(cell => unsafe[cell]);
  }
  function cautiousRetry(agent) {
    if(agent.state!=='trapped'||agent.trappedSince===null
      ||elapsed-agent.trappedSince+1e-9<retryDelay||elapsed-agent.lastRetryAt+1e-9<retryInterval) return;
    agent.lastRetryAt=elapsed;
    let changed=false;
    for(let i=0;i<map.cells.length;i++) {
      if(!(agent.graph ? agent.graph.allowsCell(i) : isNavigable(map,i))||!agent.observedUnsafe[i]||agent.uncertain.has(i)
        ||agent.knownCollapsed.has(i)
        ||elapsed-agent.lastObservedAt[i]+1e-9<memoryAge||isObservedNow(agent,map,i,detectionRadius)) continue;
      agent.uncertain.add(i);agent.planningUnsafe[i]=agent.planningDirect[i]=0;changed=true;
    }
    // If no belief changed, another identical A* search cannot help.
    if(changed) { agent.needsPlan=true;agent.retryCount++;simulation.retries++; }
  }
  function advance(seconds, unsafe, fireCells) {
    if (!simulation.started) return;
    elapsed+=Math.max(0,seconds);
    traffic?.setTime(elapsed);
    const direct = Uint8Array.from(fireCells, (cell) =>
      Number(cell.collapsed || cell.state === 'burning' || cell.state === 'burned-hot'));
    const changed = lastUnsafe === null || unsafe.some((value, i) => value !== lastUnsafe[i]
      || direct[i] !== lastDirect[i]);
    let cooledBrushChanged = false;
    if (actualBrush) {
      for (const index of flexible.brushCells) {
        if (!actualBrush[index] && flexible.opensBrush(index, fireCells)) {
          actualBrush[index] = 1;
          cooledBrushChanged = true;
        }
      }
    }
    const previousUnsafe = lastUnsafe;
    // A failed Global search cannot succeed after a closure alone. Only
    // openings on the actual movement graph can create a new shelter route.
    const globalOpening = awareness === 'global' && (cooledBrushChanged ||
      (changed && previousUnsafe && unsafe.some((value, index) =>
        ((previousUnsafe[index] && !value) || (lastDirect[index] && !direct[index]))
        && (actualGraph ? actualGraph.allowsCell(index) : isNavigable(map,index)))));
    if (changed || cooledBrushChanged) shelterReachability = undefined;
    lastUnsafe = unsafe.slice();
    lastDirect = direct;
    const losses = [];
    for (const agent of simulation.agents) {
      if (agent.state === 'evacuated' || agent.state === 'lost') continue;
      // Fire/hazards have already updated. Occupancy follows the actual position,
      // not the last visited center: check before any centering or escape movement.
      const occupied = burnableOrigins.size ? Math.floor(agent.z) * map.width + Math.floor(agent.x) : agent.cell;
      const fire = fireCells[occupied];
      const speed = config.speedCellsPerSecond * (agent.character?.pace ?? 1);
      const origin = burnableOrigins.get(fire?.originId);
      const inside = origin && (agent.x - origin.modular.threshold.x) * origin.dx
        + (agent.z - origin.modular.threshold.z) * origin.dz > 1e-8;
      const stillDeparting = origin && agent.originExit && agent.originId === origin.id;
      const lost = origin ? inside && (fire.persistentHeat
        || (fire.state === 'burning' && (fire.originInteriorLethal || !stillDeparting)))
        : fireCells[agent.cell].state === 'burning' && !fireCells[agent.cell].originId;
      const heatEnabled = map.fireRules?.heatExposure;
      const previousHeat = agent.heatRate;
      const heatLoss = heatEnabled && !lost && applyHeatExposure(agent,map,fireCells,seconds);
      if (lost || heatLoss) {
        if (heatEnabled) {
          agent.health = 0;
          agent.heatRate = 0;
          agent.lossCause = heatLoss ? 'Sustained heat exposure' : origin ? 'Burning structure or hot ruins' : 'Direct flame contact';
        }
        traffic?.clearPass(agent);
        if (map.agentCharacters && !agent.originExit) losses.push(agent);
        egress?.retire(agent);
        agent.cell = occupied;
        agent.state = 'lost';
        noteAgentEvent(agent,'lost',elapsed);
        agent.destination=null;
        agent.path = [];
        agent.target = null;
        agent.needsPlan = agent.centering = agent.escaping = false;
        continue;
      }
      if (agent.originExit) {
        egress.advance(agent, Math.max(0, seconds) * speed, unsafe);
        if (agent.state === 'evacuating') noteAgentEvent(agent,'moving',elapsed);
        continue;
      }
      if(awareness==='local') syncPlanningKnowledge(agent);
      const observeNavigation = (index, hazardChanged) => {
        // Cooling can clear fire and heat. A deck gap stays closed until reset.
        if (fireCells[index].collapsed || fireCells[index].persistentHeat) agent.knownCollapsed.add(index);
        if (agent.knownBrush && actualBrush[index] && !agent.knownBrush[index]) {
          agent.knownBrush[index] = 1;
          return true;
        }
        return hazardChanged && (agent.graph ? agent.graph.allowsCell(index) : isNavigable(map,index));
      };
      const observe = () => observeHazards(agent, map, detectionRadius, unsafe, direct, elapsed, observeNavigation);
      const see = () => {
        if (!individualResponses) return awareness === 'local' ? observe() : changed || cooledBrushChanged;
        const step = agent.target === agent.cell ? agent.path[0] : agent.target ?? agent.path[0];
        const prior = awareness === 'local' ? agent.planningUnsafe : previousUnsafe;
        const wasBuffered = prior?.[agent.cell], wasStepBlocked = prior?.[step];
        const updated = awareness === 'local' ? observe() : changed || cooledBrushChanged;
        if (agent.state === 'evacuating' || agent.state === 'trapped') {
          noteCloseFire(map, agent, step, wasBuffered, wasStepBlocked,
            awareness === 'local' ? agent.planningUnsafe : unsafe, fireCells, elapsed,
            awareness === 'local' ? detectionRadius : Infinity);
          if (agent.fireResponse.encounter?.time === elapsed) noteAgentEvent(agent,'danger',elapsed);
        }
        return updated;
      };
      const observedChanged = see();
      const knownUnsafe = awareness === 'local' ? agent.planningUnsafe : unsafe;
      const knownDirect = awareness === 'local' ? agent.planningDirect : direct;
      // Compare the heat felt on this tile and its immediate legal neighbors.
      // This does not reveal distant hazards to the shelter route planner.
      const nearbyHeat = heatEnabled && (agent.character || navigationMode === 'flexible')
        ? (x,z) => heatDamageRate(map,fireCells,x,z) : null;
      const sensedHeat = map.agentCharacters || navigationMode === 'flexible' ? nearbyHeat : null;
      if (sensedHeat && agent.state === 'trapped') {
        const oldApproachCooled = [...agent.retreatedFrom].some(cell => {
          const {x,z} = waypoint(cell);
          return sensedHeat(x,z) <= agent.heatRate + 1e-6;
        });
        if (oldApproachCooled || Math.abs(previousHeat-agent.heatRate) > 1e-6) agent.needsPlan = true;
      }
      if(awareness==='local') cautiousRetry(agent);
      const stillBlocked = awareness === 'global' && agent.state === 'trapped'
        && !globalOpening && !(unsafe[agent.cell] && !previousUnsafe?.[agent.cell]);
      if (observedChanged && !stillBlocked && routeNeedsUpdate(agent, knownUnsafe, knownDirect)) {
        if (agent.reaction?.time !== elapsed && !agent.escaping &&
          (knownUnsafe[agent.target] || agent.path.some(cell=>knownUnsafe[cell]))) noteAgentEvent(agent,'blocked',elapsed);
        agent.needsPlan = true;
      }
      let budget = Math.max(0, seconds) * speed;
      // Decisions still run with zero elapsed time (immediately after Start fire).
      for (;;) {
        if (direct[agent.cell]) {
          // Hot ground blocks movement but does not cause direct-fire loss.
          agent.state = 'trapped';
          agent.path = [];
          agent.needsPlan = true;
          break;
        }
        if (shelters?.isFull(agent.destination)) agent.needsPlan = true;
        if (agent.needsPlan) {
          activeTread.delete(agent);
          if (!atCenter(agent)) {
            // Stay inside the occupied cell while returning to its center.
            // Never snap to an endpoint or continue blindly into an unsafe next cell.
            agent.target = agent.cell;
            agent.path = [];
            agent.centering = true;
            agent.state = 'evacuating';
          } else plan(agent, knownUnsafe, knownDirect, sensedHeat, nearbyHeat);
        }
        if (agent.state === 'trapped') break;
        if (goalSet.has(agent.cell) && (traffic || atCenter(agent)) && !unsafe[agent.cell]
          && (!shelters || shelters.admit(agent, agent.cell))) {
          agent.state = 'evacuated';
          noteAgentEvent(agent,'safe',elapsed);
          activeTread.delete(agent);
          traffic?.clearPass(agent);
          agent.path = [];
          agent.target = null;
          settling?.arrive(agent, simulation.agents);
          break;
        }
        if (agent.target === null) {
          agent.target = agent.path.shift() ?? null;
          if (agent.target === null) { agent.needsPlan = true; continue; }
          const points = treadEdgeInterior(map, agent.cell, agent.target);
          if (points) activeTread.set(agent, { points, next: 0 });
        }
        const cannotStep = actualGraph ? !actualGraph.allowsCell(agent.target)
          || (agent.target !== agent.cell && !actualGraph.allowsEdge(agent.cell, agent.target))
          : !allowsPathEdge(map,agent.cell,agent.target) && agent.target !== agent.cell;
        if (cannotStep) {
          activeTread.delete(agent);
          agent.target = null;
          agent.path = [];
          agent.needsPlan = true;
          agent.state = 'trapped';
          break;
        }
        if (direct[agent.target] || (unsafe[agent.target] && !agent.escaping && !agent.centering)) {
          if (agent.reaction?.event!=='danger' || elapsed-agent.reaction.time>2) noteAgentEvent(agent,'blocked',elapsed);
          // Authoritative entry guard, independent of planning knowledge. An
          // unexpected blocked next step is a contact observation, never a tunnel.
          if(awareness==='local') {
            rememberHazard(agent,agent.target,unsafe,direct,elapsed);
            if (fireCells[agent.target].collapsed || fireCells[agent.target].persistentHeat) agent.knownCollapsed.add(agent.target);
          }
          agent.needsPlan = true;
          continue;
        }
        if (budget < 1e-9) break;
        let turn = activeTread.get(agent);
        // A passing hiker may already have crossed the cell boundary. Keep
        // progressing into the destination rather than sampling back across it.
        if (turn && agent.cell === agent.target) {
          while (turn.next < turn.points.length) {
            const point = turn.points[turn.next];
            if (Math.floor(point.z) * map.width + Math.floor(point.x) === agent.cell) break;
            turn.next++;
          }
        }
        const anchor = waypoint(agent.target);
        const steeringPoint = turn?.points[turn.next] ?? anchor;
        let {x:tx,z:tz} = steeringPoint;
        let aside = false;
        if (traffic) ({ x: tx, z: tz, aside } = traffic.waypoint(agent, tx, tz, unsafe));
        const links = map.navigation?.mountainLinks;
        const mountain = links?.[agent.cell] || links?.[agent.target];
        const refined = turn || touchesRefinedTread(map, agent.cell, agent.target);
        if (refined || mountain) {
          const legalSteering = (x, z) => refined
            ? refinedTreadStepAllowed(map, agent.cell, agent.target, agent, { x, z })
            : terrainTravelGrade(map, agent, { x, z }) <= mountainLimit;
          if (!legalSteering(tx, tz)) {
            traffic?.clearPass(agent);
            ({ x:tx, z:tz } = steeringPoint);
            aside = false;
            if (turn && !legalSteering(tx, tz)) {
              activeTread.delete(agent);
              turn = undefined;
              ({ x:tx, z:tz } = anchor);
            }
            if (!legalSteering(tx, tz)) {
              activeTread.delete(agent);
              agent.target = null;
              agent.path = [];
              agent.needsPlan = true;
              agent.state = 'trapped';
              break;
            }
          }
        }
        const distance = Math.hypot(tx - agent.x, tz - agent.z);
        let amount = Math.min(budget, distance);
        if (distance > 1e-9) {
          const dx = (tx - agent.x) / distance, dz = (tz - agent.z) / distance;
          let centerBlocked = false;
          let contact;
          if (traffic) amount = traffic.limit(agent, agent.x, agent.z, dx, dz, amount, blocker => {
            if (agent.target === agent.cell && !aside) centerBlocked = true;
            else if (!aside) contact = blocker;
          });
          if ((contact || centerBlocked) && amount <= 1e-9 && crossings.size) {
            const crossing = [agent.cell, agent.target, ...agent.path.slice(0, 4)]
              .map(cell => crossings.get(cell)).find(Boolean);
            if (crossing && crossing.cells.every(cell => !fireCells[cell]?.collapsed && !unsafe[cell])) {
              crossingContacts.set(agent, elapsed);
            }
          }
          if (contact && amount <= 1e-9) {
            traffic.tryPass(agent, contact, unsafe);
            traffic.turnAroundContact(agent, contact, unsafe);
          }
          if (centerBlocked && amount <= 1e-9) {
            if ((mountain || refined) && !(map.agentCharacters && agent.centering)) break;
            // A blocked center is not a prerequisite for replanning in the
            // occupied cell. The normal steering check still validates the
            // new segment from the agent's actual position.
            // The graph node has already been reached. A contested internal
            // center need not hold up a turn through a different edge.
            if (agent.centering) plan(agent, knownUnsafe, knownDirect, sensedHeat, nearbyHeat);
            else agent.target = null;
            traffic.clearTurn(agent);
            if (agent.path.length) continue;
            break;
          }
          agent.x += dx * amount;
          agent.z += dz * amount;
        }
        budget -= amount;
        agent.cell = Math.floor(agent.z) * map.width + Math.floor(agent.x);
        if(awareness==='local') {
          // A long test interval may traverse several centers in one call.
          // Observe the updated continuous position before the next decision.
          if (see() && routeNeedsUpdate(agent, knownUnsafe, knownDirect)) agent.needsPlan = true;
        }
        if (aside || amount + 1e-9 < distance) break;
        agent.x = tx;
        agent.z = tz;
        if (turn && turn.next < turn.points.length) {
          turn.next++;
          continue;
        }
        activeTread.delete(agent);
        agent.cell = agent.target;
        agent.target = null;
        traffic?.clearTurn(agent);
        const leftBuffer = agent.escaping && !unsafe[agent.cell];
        if (leftBuffer && agent.coolingStep) agent.escaping = false;
        if (agent.centering || (agent.coolingStep ? !agent.path.length : leftBuffer)) {
          agent.needsPlan = true;
          agent.centering = false;
        }
      }
      if (agent.state==='trapped' && elapsed-(agent.reaction?.time ?? Infinity)>4) noteAgentEvent(agent,'trapped',elapsed);
      if(awareness==='local') {
        if(agent.state==='trapped') { if(agent.trappedSince===null) agent.trappedSince=elapsed; }
        else agent.trappedSince=null;
      }
    }
    for (const loss of losses) for (const observer of simulation.agents) {
      if (canWitnessLoss(map,observer,loss,Math.min(detectionRadius,4))) noteAgentEvent(observer,'witnessed',elapsed);
    }
    settling?.advance(simulation.agents, seconds * config.speedCellsPerSecond, seconds);
  }
  Object.defineProperties(simulation, {
    time: { get: () => elapsed },
    planner:{get:()=>planner},
    navigationMode: { get: () => navigationMode },
    actualNavigationGraph: { get: () => actualGraph },
    awareness: { get: () => awareness }, detectionRadius: { get: () => detectionRadius },
  });
  return Object.assign(simulation, { reset, counts, advance,
    shelterStatus: shelters?.status,
    availableSafeCells: shelters?.availableCells,
    remainingRoute(agent) {
      if (!simulation.started || agent.state === 'lost' || agent.state === 'evacuated') return [];
      const points = [{x:agent.x,z:agent.z}];
      if (agent.originExit) return [...points, ...(agent.exitCenter ? [agent.exitCenter] : []), waypoint(agent.originExit.entrance)];
      let from = agent.cell;
      if (agent.target !== null) {
        const turn = activeTread.get(agent);
        if (turn) points.push(...turn.points.slice(turn.next));
        points.push(waypoint(agent.target));
        from = agent.target;
      }
      for (const next of agent.path) {
        points.push(...(treadEdgeInterior(map,from,next) ?? []),waypoint(next));
        from = next;
      }
      return points;
    },
    crossingQueue(agent) { return elapsed - (crossingContacts.get(agent) ?? -Infinity) < .18; },
    advanceCamp(seconds) {
      if (!settling) return;
      elapsed += seconds;
      traffic.setTime(elapsed);
      settling.advance(simulation.agents, seconds * config.speedCellsPerSecond, seconds);
    },
    setNavigationMode(value) {
      if (simulation.started || !validNavigation(value)) return false;
      navigationMode = value;
      reset();
      return true;
    },
    setPlanner(value){if(simulation.started||!['astar','dijkstra'].includes(value))return false;planner=value;reset();return true;},
    setAwareness(value) {
      if(simulation.started||!validModel(value)) return false;
      awareness=value;reset();return true;
    },
    start() { simulation.started = true; } });
}
