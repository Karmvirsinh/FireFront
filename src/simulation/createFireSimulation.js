import { bridgeFireContacts } from './bridgeFireContacts.js';
import { DEFAULT_WEATHER, exposureWeights, normalizeWeather } from './weather.js';
import { FIRE_CONFIG } from './fireConfig.js';
import { grassExposureRates } from './grassExposure.js';
import { createOriginFire } from './originFire.js';

export function isHazardous(cell) {
  return cell.state === 'burning' || cell.state === 'burned-hot';
}

export function isTransientFire(cell) {
  return cell.state === 'burning' || (cell.state === 'burned-hot' && !cell.persistentHeat);
}

export function createFireSimulation(map, config = FIRE_CONFIG) {
  // Own copies: reset never changes the authoritative authored map.
  const contacts = bridgeFireContacts(map);
  const origins = createOriginFire(map, config);
  const grassRates = config.grassExposureVariation ? grassExposureRates(map) : null;
  const initial = map.cells.map((cell, index) => ({
    state: 'unburned', fuel: config.fuelByType[cell.fuelType] ?? 0,
    hotRemaining: 0, exposure: 0, walkable: cell.walkable,
    ...(origins.owners.has(index) ? { originId: origins.owners.get(index), persistentHeat: false } : {}),
  }));
  const simulation = { width: map.width, cells: [], selected: null, started: false };
  let ignitionMode = 'normal';
  const ignitionCells = new Set();
  const pendingIgnitions = new Set();
  function setIgnitionMode(mode) {
    if (!map.fireRules?.ignitionModes || simulation.started || !['normal', 'devil'].includes(mode)) return false;
    if (mode !== ignitionMode) {
      ignitionMode = mode;
      ignitionCells.clear();
      simulation.selected = null;
    }
    return true;
  }
  let accumulator = 0;
  let weather = DEFAULT_WEATHER;
  let weights = exposureWeights(weather);
  function setWeather(patch) {
    weather = normalizeWeather(patch,weather);
    weights = exposureWeights(weather);
    return weather;
  }
  const dirty = new Set();

  function reset() {
    origins.reset();
    simulation.cells.forEach((cell, index) => {
      if (cell.state !== 'unburned') dirty.add(index);
    });
    simulation.cells = initial.map((cell) => ({ ...cell }));
    simulation.selected = null;
    ignitionCells.clear();
    pendingIgnitions.clear();
    simulation.started = false;
    accumulator = 0;
  }
  reset();

  function eligible(index) {
    const cell = simulation.cells[index];
    return Number.isInteger(index) && cell?.state === 'unburned' && cell.fuel > 0
      && !pendingIgnitions.has(index);
  }
  function select(index) {
    if (!eligible(index)) return false;
    if (simulation.started) {
      if (ignitionMode !== 'devil') return false;
      pendingIgnitions.add(index);
      return true;
    }
    if (ignitionMode === 'normal') ignitionCells.clear();
    if (ignitionCells.delete(index)) simulation.selected = [...ignitionCells].at(-1) ?? null;
    else {
      ignitionCells.add(index);
      simulation.selected = index;
    }
    return true;
  }
  function start() {
    if (simulation.started || !eligible(simulation.selected)) return false;
    simulation.started = true;
    for (const index of ignitionCells) ignite(index);
    accumulator = 0;
    return true;
  }
  function ignite(index) {
    simulation.cells[index].state = 'burning';
    simulation.cells[index].exposure = 0;
    dirty.add(index);
  }
  function step() {
    // Freeze the sources before consuming fuel or changing states. A source that
    // burns out this step still contributes for this step; new fires start next step.
    const burning = simulation.cells.map((cell) => cell.state === 'burning' && !cell.originId);
    origins.begin();
    const ignitions = [];
    simulation.cells.forEach((cell, index) => {
      if (cell.originId) return;
      if (cell.state === 'burning') {
        cell.fuel = Math.max(0, cell.fuel - config.fuelPerSecond * config.stepSeconds);
        if (cell.fuel < 1e-9) {
          cell.fuel = 0;
          cell.state = 'burned-hot';
          cell.hotRemaining = config.coolingSeconds;
          if (map.cells[index].terrain === 'bridge') {
            cell.collapsed = true;
            cell.walkable = false;
          }
          dirty.add(index);
        }
      } else if (cell.state === 'burned-hot') {
        cell.hotRemaining = Math.max(0, cell.hotRemaining - config.stepSeconds);
        if (cell.hotRemaining < 1e-9) {
          cell.hotRemaining = 0;
          cell.state = 'burned-cool';
          dirty.add(index);
        }
      } else if (cell.state === 'unburned' && cell.fuel > 0) {
        const x = index % map.width;
        // Row guards prevent the right edge wrapping around to the next row.
        const linked = contacts.get(index);
        const neighborExposure = linked
          ? linked.reduce((sum,source) => {
            if (!burning[source]) return sum;
            // A linked edge is already eligible under the ground/deck rule.
            const sx = source % map.width;
            return sum + (sx < x ? weights.west : sx > x ? weights.east
              : source < index ? weights.north : weights.south);
          },0)
          : Number(x > 0 && burning[index - 1]) * weights.west
          + Number(x < map.width - 1 && burning[index + 1]) * weights.east
          + Number(index >= map.width && burning[index - map.width]) * weights.north
          + Number(index + map.width < burning.length && burning[index + map.width]) * weights.south;
        const exposure = neighborExposure + origins.exposure(index, weights);
        cell.exposure = exposure === 0 ? 0 : cell.exposure
          + exposure * config.exposurePerNeighborPerSecond * config.stepSeconds * (grassRates?.[index] ?? 1);
        if (cell.exposure + 1e-9 >= config.ignitionExposure) ignitions.push(index);
      }
    });
    origins.advance(burning, weights, simulation.cells, dirty);
    // Apply together after every target was evaluated: no same-step cascade.
    for (const index of ignitions) ignite(index);
    // Player ignitions join the front at this tick boundary with full fuel.
    for (const index of pendingIgnitions) {
      if (simulation.cells[index].state === 'unburned') ignite(index);
    }
    pendingIgnitions.clear();
  }
  function advance(frameSeconds) {
    if (!simulation.started || !Number.isFinite(frameSeconds) || frameSeconds <= 0) return;
    // Drop excess wall time after suspension; at most five 50ms steps per frame.
    accumulator += Math.min(frameSeconds, config.maxFrameSeconds);
    while (accumulator + 1e-9 >= config.stepSeconds) {
      step();
      accumulator = Math.max(0, accumulator - config.stepSeconds);
    }
  }
  function takeChanges() {
    const result = [...dirty];
    dirty.clear();
    return result;
  }
  Object.defineProperty(simulation,'weather',{get:()=>weather});
  Object.defineProperties(simulation, {
    ignitionMode: {get: () => ignitionMode}, ignitionCells: {get: () => [...ignitionCells]},
    hasPendingIgnitions: {get: () => pendingIgnitions.size > 0},
  });
  return Object.assign(simulation, { eligible, select, start, advance, reset, takeChanges, setWeather, setIgnitionMode });
}
