import { createFireSimulation, isTransientFire } from './createFireSimulation.js';
import { getNavigationHazards } from './getNavigationHazards.js';
import { FIRE_CONFIG } from './fireConfig.js';
import { createAgentSimulation } from '../agents/createAgentSimulation.js';
import { AGENT_CONFIG } from '../agents/agentConfig.js';
import { createOutcomeTracker } from './createOutcomeTracker.js';

// One clock for fire and movement: fire -> hazards -> agents on every fixed step.
export function createEvacuationSimulation(map, agentConfig = { ...AGENT_CONFIG, population: map.spawnCells?.length ?? AGENT_CONFIG.population }) {
  const fire = createFireSimulation(map);
  const agents = createAgentSimulation(map, agentConfig);
  let accumulator = 0;
  let time = 0;
  let hazards = getNavigationHazards(fire);
  const canSettle = map.buildings?.some(b => b.burnableOrigin);
  let fireSettled = false;
  const results = createOutcomeTracker(map);
  const simulation = {
    fire, agents,
    get width() { return fire.width; },
    get weather() { return fire.weather; },
    setWeather: fire.setWeather,
    get cells() { return fire.cells; },
    get selected() { return fire.selected; },
    get started() { return fire.started; },
    get time() { return time; },
    get hazards() { return hazards; },
    get outcome() { return results.outcome; },
    get stalledAfterFire() { return results.stalled; },
    setPlanner(planner){return !fire.started&&agents.setPlanner(planner);},
    setNavigationMode(mode) { return !fire.started && agents.setNavigationMode(mode); },
    setAwareness(model) { return !fire.started && agents.setAwareness(model); },
    get ignitionMode() { return fire.ignitionMode; },
    get ignitionCells() { return fire.ignitionCells; },
    setIgnitionMode: fire.setIgnitionMode,
    select(index) { return !results.outcome && fire.select(index); },
    eligible: fire.eligible,
    start() {
      if (!fire.start()) return false;
      agents.start();
      accumulator = 0;
      hazards = getNavigationHazards(fire);
      agents.advance(0, hazards, fire.cells);
      results.update(simulation);
      return true;
    },
    reset() {
      fire.reset();
      agents.reset();
      accumulator = time = 0;
      fireSettled = false;
      hazards = getNavigationHazards(fire);
      results.reset();
    },
    advance(seconds) {
      if (!fire.started || !Number.isFinite(seconds) || seconds <= 0) return;
      accumulator += Math.min(seconds, FIRE_CONFIG.maxFrameSeconds);
      while (accumulator + 1e-9 >= FIRE_CONFIG.stepSeconds) {
        if (fire.hasPendingIgnitions) {
          fireSettled = false;
          results.reset();
        }
        if (fireSettled && results.outcome) {
          // Keep post-arrival camp presentation alive after fire and evacuation
          // settle. The permanent ruin hazard remains in the frozen mask.
          agents.advanceCamp(FIRE_CONFIG.stepSeconds);
        } else {
          if (!fireSettled) {
            fire.advance(FIRE_CONFIG.stepSeconds);
            hazards = getNavigationHazards(fire);
            fireSettled = Boolean(canSettle && !fire.cells.some(isTransientFire));
          }
          agents.advance(FIRE_CONFIG.stepSeconds, hazards, fire.cells);
          time += FIRE_CONFIG.stepSeconds;
          results.update(simulation);
        }
        accumulator = Math.max(0, accumulator - FIRE_CONFIG.stepSeconds);
      }
    },
  };
  return simulation;
}
