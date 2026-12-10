import {createPlannerControls} from '../ui/createPlannerControls.js';
import { createNavigationControls } from '../ui/createNavigationControls.js';
import { normalizeMap } from '../world/mapContract.js';
import { createScene } from '../rendering/createScene.js';
import { createEvacuationSimulation } from '../simulation/createEvacuationSimulation.js';
import { createIgnitionControls } from '../ui/createIgnitionControls.js';
import { AGENT_CONFIG } from '../agents/agentConfig.js';
import { createAwarenessControls } from '../ui/createAwarenessControls.js';
import { createAgentCounts } from '../ui/createAgentCounts.js';
import { createWeatherControls } from '../ui/createWeatherControls.js';
import { DEFAULT_WEATHER } from '../simulation/weather.js';
import { createPerformanceReadout } from '../performance/createPerformanceReadout.js';

// Own exactly one map session. Replacement is an internal API, not a new UI control.
export function createApplication({ canvas, panel, fpsElement, initialMap, buildInfo,
  benchmark = false, normalAnimation = false, host = window, doc = document, onStateChange = () => {}, onFrame = () => {} },
{ sceneFactory = createScene } = {}) {
  let current = null;
  let disposed = false;
  let generatedAwareness = 'local';
  let generatedPlanner='astar';
  let navigationMode = 'path-first';
  let weather = DEFAULT_WEATHER;
  let vegetationMotion = true;
  let fullWeatherMotion = false;
  let smokeOpacity = 1;
  let lightweightGraphics = false;
  const motionPreference = host.matchMedia?.('(prefers-reduced-motion: reduce)');
  doc.documentElement.classList.toggle('benchmark-normal-animation', normalAnimation);

  function createSession(map) {
    const lockedToGlobal=benchmark||!map.generation;
    const simulation = createEvacuationSimulation(map,{...AGENT_CONFIG,population:map.spawnCells.length,
      awareness:lockedToGlobal?'global':generatedAwareness,planner:benchmark?'astar':generatedPlanner,
      embodiedAgents: !benchmark && Boolean(map.camps?.length),
      navigationMode: benchmark ? 'path-first' : navigationMode});
    if (!benchmark) simulation.setWeather(weather);
    const refreshCounts = createAgentCounts(panel, simulation.agents);
    let view = null;
    let ignition = null;
    let awarenessControls = null;
    let plannerControls=null;
    let navigationControls = null;
    let weatherControls=null;
    let readout = null;
    let closed = false;
    let previousTime = null;
    let previousOutcome, previousStall;
    function dispose() {
      if (closed) return;
      closed = true;
      ignition?.dispose();
      awarenessControls?.dispose();
      plannerControls?.dispose();
      navigationControls?.dispose();
      weatherControls?.dispose();
      readout?.dispose();
      view?.dispose();
    }
    try {
      refreshCounts();
      view = sceneFactory(canvas, map, (time) => {
        if (closed || !ignition) return;
        if (previousTime !== null) simulation.advance((time - previousTime) / 1000);
        previousTime = time;
        view.syncFire(simulation.fire, simulation.time);
        view.syncAgents();
        refreshCounts();
        if (map.shelters) {
          const notice = panel.querySelector('#shelter-route-notice');
          const stranded = simulation.agents.agents.filter(agent => agent.state === 'trapped' && agent.shelterWaitReason).length;
          if (notice) {
            notice.hidden = !stranded;
            const text = stranded + ' unable to reach a shelter with room';
            if (notice.textContent !== text) notice.textContent = text;
          }
        }
        weatherControls?.syncCompass();
        ignition.updateCursor();
        if (simulation.outcome !== previousOutcome || simulation.stalledAfterFire !== previousStall) {
          previousOutcome = simulation.outcome;
          previousStall = simulation.stalledAfterFire;
          ignition.refresh();
        }
        ignition.refreshInspection();
        onFrame(current);
      }, simulation.agents, (now) => readout?.frame(now), { normalAnimation, benchmark, vegetationMotion, fullWeatherMotion });
      readout = createPerformanceReadout({ element: fpsElement, canvas, simulation, benchmark, doc, host,
        environment: () => ({ ...view.performanceInfo(), build: buildInfo,
          viewport: { width: host.innerWidth, height: host.innerHeight }, devicePixelRatio: host.devicePixelRatio,
          visible: !doc.hidden, focused: doc.hasFocus(), browser: host.navigator.userAgent,
          os: host.navigator.platform, automationHint: host.navigator.webdriver,
          cpu: 'unknown', gpu: 'see WebGL renderer', ram: 'unknown',
          browserType: 'unknown; operator must record physical/automated/headless status',
          planner:simulation.agents.planner, awareness: simulation.agents.awareness, detectionRadius: simulation.agents.detectionRadius,
          navigation: simulation.agents.navigationMode,
          grid: { width: map.width, height: map.height }, population: map.spawnCells.length,
        }),
      });
      function changed() {
        readout.changed();
        previousTime = null;
        view.syncFire(simulation.fire, simulation.time);
        view.syncAgents();
        refreshCounts();
        if (map.shelters) {
          const notice = panel.querySelector('#shelter-route-notice');
          const stranded = simulation.agents.agents.filter(agent => agent.state === 'trapped' && agent.shelterWaitReason).length;
          if (notice) {
            notice.hidden = !stranded;
            const text = stranded + ' unable to reach a shelter with room';
            if (notice.textContent !== text) notice.textContent = text;
          }
        }
        awarenessControls?.refresh();
        plannerControls?.refresh();
        navigationControls?.refresh();
        onStateChange(current);
      }
      ignition = createIgnitionControls(canvas, panel, simulation, view.pickCell, changed, host,
        { map, pointerInput: view.pointerInput });
      awarenessControls=createAwarenessControls(panel,simulation,()=>{
        generatedAwareness=simulation.agents.awareness;
        changed();
      },{lockedToGlobal});
      plannerControls=createPlannerControls(panel,simulation,()=>{generatedPlanner=simulation.agents.planner;changed();},{lockedToAstar:benchmark});
      navigationControls = createNavigationControls(panel, simulation, () => {
        navigationMode = simulation.agents.navigationMode;
        changed();
      }, { locked: benchmark });
      weatherControls = createWeatherControls(panel,doc,simulation,view,
        {hidden:benchmark,onChange:settings=>{weather=settings;},
          unifiedMotion: Boolean(map.rendering?.environmentalMotion),
          vegetationMotion:map.rendering?.vegetationWind?{
            enabled:vegetationMotion,onChange:enabled=>{
              vegetationMotion=enabled;
              view.setVegetationMotionEnabled?.(enabled);
            },
          }:null,
          smoke: map.rendering?.fireAtmosphere ? {
            opacity: smokeOpacity, change(value) { smokeOpacity = value; },
            lightweight: lightweightGraphics, changeGraphics(value) { lightweightGraphics = value; },
          } : null,
          weatherMotion: map.rendering?.fireAtmosphere && motionPreference ? {
            preference: motionPreference, full: fullWeatherMotion,
            onChange(enabled) {
              fullWeatherMotion = enabled;
              view.setFullWeatherMotion?.(enabled);
            },
          } : null,
        });
      const text = (selector, value) => {
        const node = doc.querySelector(selector);
        if (node) node.textContent = value;
      };
      const count = map.spawnCells.length;
      const routeHint = map.navigation?.mode === 'path-first' ? 'Path-first · '
        : map.routes?.length === 2 ? 'Two routes · '
        : map.routes?.length ? `${map.routes.length} routes · ` : '';
      text('#map-summary', `· ${map.name ?? 'Map'} · ${map.width}×${map.height} grid`);
      const endpointsHint=map.origins?`${map.origins.length} origins / ${map.safeZones.length} destinations · `:routeHint;
      text('#population-summary', `${count} agents · ${endpointsHint}${map.fireRules?.ignitionModes ? "Choose ignition sites" : "One ignition"}`);
      text('#population-detail', `${count} agents`);
      const stagedCollapse = map.buildings?.some(building => building.fireTiming);
      text('#building-note', stagedCollapse
        ? 'Burning origins become lethal inside before they collapse. Collapsed origins stay hot until reset.'
        : map.generation?.settings?.originFire
          ? 'Origin walls block movement. Adjacent burning vegetation can ignite an origin. Collapsed origins remain lethal until reset.'
          : 'Buildings block movement and do not burn in this version.');
      doc.documentElement.classList.toggle('generated-environment', Boolean(map.generation));
      text('#navigation-note', map.fireRules?.ignitionModes
        ? 'Pale straw marks trail sections that can burn. Bare paths, open water and protected camp ground have no surface fuel.'
        : map.generation && map.elevation
        ? (map.generation.settings?.surfaceFuelVersion ? 'Green and leaf-litter ground show continuous fuel between models. Vegetated slopes can burn; exposed mineral faces, bare paths and clearings have no fuel. The torch checks eligibility. Path-first agents stay on paths and endpoint areas.' : 'Regional green, earth and litter show surface cover; brown woodland and exposed slopes can contain fuel. Bare dirt paths and earth/gravel clearings have no fuel. The torch cursor checks ignition eligibility. Path-first agents stay on paths and endpoint areas.')
        : 'Ground color shows fuel coverage. Models do not mark fuel boundaries.');
      canvas.setAttribute('aria-label', `${map.name ?? 'Map'} with ${map.origins?.length??1} origins, ${map.safeZones?.length??1} safe destinations, vegetation and blocked ground`);
      return { map, simulation, view, dispose };
    } catch (error) { dispose(); throw error; }
  }

  function replaceMap(input, { awareness } = {}) {
    if (disposed) throw new Error('Application is disposed.');
    // Validation can fail without interrupting the active session.
    const map = normalizeMap(input);
    if (['local', 'global'].includes(awareness)) generatedAwareness = awareness;
    current?.dispose();
    current = null;
    current = createSession(map);
    onStateChange(current);
    return current;
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    current?.dispose();
    current = null;
    doc.documentElement.classList.remove('benchmark-normal-animation');
    doc.documentElement.classList.remove('generated-environment');
  }
  try { replaceMap(initialMap); } catch (error) { dispose(); throw error; }
  return { replaceMap, dispose, get current() { return current; } };
}
