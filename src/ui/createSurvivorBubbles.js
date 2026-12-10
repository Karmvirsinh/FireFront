import { Raycaster, Vector3 } from 'three';
import { sampleTraversalHeight } from '../world/terrain.js';
import { campDistance } from '../world/generation/campLayout.js';
import { createSurvivorThoughts } from './survivorThoughts.js';
import { createMapPointerInput } from './createMapPointerInput.js';

export function visibleSurvivorCamp(map, agent) {
  if (agent.state !== 'evacuated' || agent.campHidden) return null;
  return map.camps?.find(camp => campDistance(map, camp, agent.x - .5, agent.z - .5) <= 0) ?? null;
}

export function createSurvivorBubbles(canvas, map, simulation, camera, occluders, mapPointers) {
  const owner = canvas.ownerDocument;
  const thoughts = createSurvivorThoughts(map);
  const recent = [];
  const layer = owner.createElement('div');
  layer.className = 'survivor-thoughts';
  const camps = new Map(map.camps.map((camp, index) => {
    const bubble = owner.createElement('div');
    bubble.className = 'survivor-thought';
    bubble.setAttribute('role', 'status');
    bubble.hidden = true;
    const indicator = owner.createElement('button');
    indicator.type = 'button';
    indicator.className = 'survivor-thought-indicator';
    indicator.setAttribute('aria-label', 'Read survivor thought');
    indicator.textContent = '…';
    indicator.hidden = true;
    const state = { bubble, indicator, index, active: null, next: null };
    const pointerInput = createMapPointerInput(indicator, null, null);
    pointerInput.listen(() => openIndicator(state));
    indicator.addEventListener('click', event => { if (event.detail === 0) openIndicator(state); });
    state.pointerInput = pointerInput;
    layer.append(bubble);
    layer.append(indicator);
    return [camp, state];
  }));
  canvas.parentElement.append(layer);
  const ray = new Raycaster();
  const point = new Vector3(), eye = new Vector3(), direction = new Vector3();
  let enabled = true, agents = null, time = 0;
  const overviewSize = 10;

  function worldPoint(agent, height, target) {
    return target.set((agent.x - map.width / 2) * map.cellSize,
      sampleTraversalHeight(map, agent.x, agent.z) + height,
      (agent.z - map.height / 2) * map.cellSize);
  }

  function project(agent, rect, height) {
    worldPoint(agent, height, point).applyMatrix4(camera.matrixWorldInverse);
    const distance = camera.isPerspectiveCamera ? -point.z : 1;
    const size = rect.height * camera.projectionMatrix.elements[5] * .49 / (2 * distance);
    point.applyMatrix4(camera.projectionMatrix);
    if (point.z < -1 || point.z > 1 || Math.abs(point.x) > 1 || Math.abs(point.y) > 1) return null;
    return { x: (point.x + 1) * rect.width / 2, y: (1 - point.y) * rect.height / 2,
      depth: point.z, size };
  }

  function hasLineOfSight(agent) {
    eye.setFromMatrixPosition(camera.matrixWorld);
    // Try the head and shoulders so a shelter roof can obscure occupants
    // without blocking selections from an open side of the shelter.
    return [.43, .29].some(height => {
      worldPoint(agent, height, point);
      direction.subVectors(point, eye);
      ray.far = Math.max(0, direction.length() - .05);
      ray.set(eye, direction.normalize());
      return !ray.intersectObjects(occluders, false).length;
    });
  }

  function hide(state) {
    state.bubble.hidden = true;
    state.indicator.hidden = true;
    state.bubble.removeAttribute('data-survivor');
    state.indicator.removeAttribute('data-survivor');
    state.active = null;
  }

  function show(state, agent, rect, manual = false) {
    const anchor = project(agent, rect, .62);
    if (!anchor || !hasLineOfSight(agent)) return false;
    const eventThought = map.agentCharacters && ['witnessed','safe'].includes(agent.reaction?.event) ? agent.reaction.thought : null;
    const line = eventThought && !recent.includes(eventThought) ? eventThought : thoughts.read(agent, recent);
    if (!line) return false;
    recent.unshift(line);
    if (recent.length > 8) recent.pop();
    state.lastAgent = agent.id;
    state.bubble.dataset.survivor = String(agent.id + 1);
    state.indicator.dataset.survivor = state.bubble.dataset.survivor;
    state.bubble.textContent = line;
    state.active = { agent, until: time + (anchor.size < overviewSize && !manual ? 7800 : 5500),
      checkAt: time + 350, expandedAtOverview: manual && anchor.size < overviewSize };
    state.next = time + 12500 + state.index * 1800;
    present(state, anchor, rect);
    return true;
  }

  function openIndicator(state) {
    if (!enabled || !state.active) return;
    const rect = canvas.getBoundingClientRect();
    const anchor = project(state.active.agent, rect, .62);
    if (!anchor) return;
    state.active.expandedAtOverview = true;
    state.active.until = time + 5500;
    state.next = time + 12500;
    present(state, anchor, rect);
  }

  function present(state, anchor, rect) {
    const overview = anchor.size < overviewSize;
    if (!overview) state.active.expandedAtOverview = false;
    const icon = overview && !state.active.expandedAtOverview;
    state.bubble.hidden = icon;
    state.indicator.hidden = !icon;
    const element = icon ? state.indicator : state.bubble;
    if (!icon) {
      const width = overview ? 180 : Math.max(145, Math.min(210, 110 + anchor.size * 4));
      element.style.setProperty('--thought-width', width + 'px');
    }
    position(element, anchor, rect);
  }

  function position(bubble, anchor, rect) {
    const margin = bubble.offsetWidth / 2 + 6;
    const center = Math.max(margin, Math.min(rect.width - margin, anchor.x));
    bubble.style.left = center + 'px';
    bubble.style.top = Math.max(bubble.offsetHeight + 8, anchor.y) + 'px';
    bubble.style.setProperty('--thought-tail', `calc(50% + ${anchor.x - center}px)`);
  }

  function update(now) {
    time = now;
    if (agents !== simulation.agents) {
      agents = simulation.agents;
      recent.length = 0;
      for (const state of camps.values()) {
        hide(state);
        state.next = state.lastAgent = null;
      }
    }
    thoughts.observe(agents);
    if (!enabled) return;
    camera.updateMatrixWorld();
    const rect = canvas.getBoundingClientRect();
    for (const [camp, state] of camps) {
      if (state.active) {
        const { agent, until } = state.active;
        const anchor = project(agent, rect, .62);
        if (!anchor || time >= until || visibleSurvivorCamp(map, agent) !== camp
          || (time >= state.active.checkAt && !hasLineOfSight(agent))) hide(state);
        else {
          if (time >= state.active.checkAt) state.active.checkAt = time + 350;
          present(state, anchor, rect);
        }
      }
      if (state.active || (state.next !== null && time < state.next)) continue;
      const visible = agents.filter(agent => visibleSurvivorCamp(map, agent) === camp && project(agent, rect, .62));
      if (!visible.length) continue;
      state.next ??= time + 5200 + state.index * 1800;
      if (time < state.next) continue;
      const choices = [...visible.filter(agent => agent.id > state.lastAgent),
        ...visible.filter(agent => !(agent.id > state.lastAgent))];
      if (!choices.some(agent => show(state, agent, rect))) state.next = time + 3000;
    }
  }

  function selectSurvivor(event) {
    if (!enabled || !simulation.started) return;
    camera.updateMatrixWorld();
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left, y = event.clientY - rect.top;
    const candidates = [];
    for (const agent of simulation.agents) {
      const camp = visibleSurvivorCamp(map, agent);
      if (!camp) continue;
      const center = project(agent, rect, .26), head = project(agent, rect, .49);
      if (!center || !head) continue;
      const size = Math.hypot(head.x - center.x, head.y - center.y);
      const dx = (x - center.x) / Math.max(event.pointerType === 'touch' ? 16 : 8, size * .8);
      const dy = (y - center.y) / Math.max(event.pointerType === 'touch' ? 16 : 9, size * 1.3);
      const distance = dx * dx + dy * dy;
      if (distance <= 1) candidates.push({ agent, camp, distance, depth: center.depth });
    }
    candidates.sort((a, b) => a.distance - b.distance || a.depth - b.depth);
    candidates.some(({ agent, camp }) => show(camps.get(camp), agent, rect, true));
  }
  const ownPointers = mapPointers ? null : createMapPointerInput(canvas, null, owner.defaultView);
  const unlisten = (mapPointers ?? ownPointers).listen(selectSurvivor);
  return { update, setEnabled(value) {
    enabled = value;
    if (!enabled) {
      ownPointers?.cancel();
      for (const state of camps.values()) { state.pointerInput.cancel(); hide(state); }
    }
  }, dispose() {
    unlisten();
    ownPointers?.dispose();
    for (const state of camps.values()) state.pointerInput.dispose();
    layer.remove();
  } };
}
