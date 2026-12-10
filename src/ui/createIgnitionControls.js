import { createIgnitionCursor } from './createIgnitionCursor.js';
import { createMapPointerInput } from './createMapPointerInput.js';

export function createIgnitionControls(canvas, panel, simulation, pickCell, onChange, keyboardTarget = window,
  { map, pointerInput } = {}) {
  const modeControl = panel.querySelector('#ignition-mode-control');
  const mode = panel.querySelector('#ignition-mode');
  const place = panel.querySelector('#place-ignition');
  const start = panel.querySelector('#start-fire');
  const reset = panel.querySelector('#reset-simulation');
  const status = panel.querySelector('#fire-status');
  const label = panel.querySelector('#ignition-label');
  const title = panel.querySelector('#simulation-title');
  const lockedSetup = panel.querySelector('#locked-setup');
  const details = panel.querySelector('#map-details');
  const inspection = panel.querySelector('#cell-inspection');
  const feedback = panel.querySelector('#action-feedback');
  const cursor = createIgnitionCursor(canvas, pickCell, simulation.eligible);
  const pointers = pointerInput ?? createMapPointerInput(canvas, null, keyboardTarget);
  let placing = false;
  let inspected = null;
  let message = '';

  function refreshInspection() {
    if (!details?.open || !inspection) return;
    const index = inspected ?? simulation.selected;
    const cell = simulation.cells[index];
    const original = map?.cells[index];
    const state = { unburned: 'Unburned', burning: 'Burning', 'burned-hot': 'Hot ash',
      'burned-cool': 'Cooled ash' }[cell?.state];
    const name = original?.flammableTrail ? 'Flammable trail straw' : original?.terrain === 'water' ? 'Open water' : original?.terrain === 'bridge'
      ? cell.collapsed ? 'Collapsed bridge' : 'Wooden bridge' : original?.fuelType !== 'none' && original?.fuelType
        ? original.fuelType : original?.terrain;
    const health = map?.fireRules?.heatExposure && cell
      ? simulation.agents.agents.filter(agent => agent.cell === index && agent.state !== 'evacuated').map(agent => {
        const cause = agent.lossCause ?? (agent.heatRate > 0 ? 'taking heat damage' : agent.health < 100 ? 'out of the heat' : 'no heat damage');
        return `Agent ${agent.id + 1} · ${Math.ceil(agent.health)}% health · ${cause}`;
      }).join(' | ') : '';
    const content = cell ? `Cell (${index % simulation.width}, ${Math.floor(index / simulation.width)}) · ${name ?? 'Ground'} · ${state}${health ? ` | ${health}` : ''}`
      : 'Tap the map to inspect a cell.';
    if (inspection.textContent !== content) inspection.textContent = content;
  }
  function refresh() {
    const { started, selected, outcome, stalledAfterFire } = simulation;
    const devil = simulation.ignitionMode === 'devil';
    const count = simulation.ignitionCells?.length ?? 0;
    if (modeControl) modeControl.hidden = !map?.fireRules?.ignitionModes;
    if (mode) { mode.value = simulation.ignitionMode ?? 'normal'; mode.disabled = started; }
    const ready = !started && selected !== null && (!placing || devil);
    place.hidden = place.disabled = started && (!devil || Boolean(outcome));
    if (place.disabled) placing = false;
    place.setAttribute('aria-pressed', String(placing));
    place.classList.toggle('ignition-active', placing);
    const placeLabel = placing ? devil ? 'Finish placement' : 'Cancel placement' : ready ? 'Change ignition' : 'Place ignition';
    place.setAttribute('aria-label', placeLabel);
    if (label) label.textContent = placeLabel;
    canvas.classList.toggle('placing-ignition', placing);
    cursor.setEnabled(placing);
    start.hidden = start.disabled = !ready;
    const heading = outcome ? 'Run finished' : started ? 'Run in progress' : placing ? 'Choose an ignition'
      : ready ? 'Ready to start' : 'Start an evacuation';
    if (title) title.textContent = heading;
    status.textContent = outcome ? 'Explore the map or reopen results.' : started
      ? placing ? 'Tap burnable ground to add ignition sites during the run.'
        : stalledAfterFire ? 'Agents are waiting for a known safe route.' : 'The agents find their own routes. You can adjust the weather as they move.'
      : devil && (placing || ready) ? `${count} ignition ${count === 1 ? 'site' : 'sites'} selected. Tap a selected site to remove it.`
      : placing ? 'Tap or click vegetation or an intact wooden deck.'
        : ready ? `Ignition selected at (${selected % simulation.width}, ${Math.floor(selected / simulation.width)}).`
          : 'Choose where the fire starts.';
    if (feedback) { feedback.textContent = message; feedback.hidden = !message; }
    if (lockedSetup) {
      lockedSetup.hidden = !started;
      const agents = simulation.agents;
      if (started && agents) lockedSetup.textContent = [
        map?.generation && `Seed ${map.generation.seed}`,
        agents.awareness === 'local' ? 'Local' : 'Global',
        agents.planner === 'dijkstra' ? 'Dijkstra' : 'A*',
        agents.navigationMode === 'flexible' ? 'Flexible' : 'Path-first',
      ].filter(Boolean).join(' · ');
    }
    refreshInspection();
  }
  function toggle() {
    if (place.disabled) return;
    placing = !placing;
    pointers.cancel();
    message = '';
    refresh();
  }
  function shortcut(event) {
    if (event.key?.toLowerCase() !== 'i' || event.repeat || event.isComposing
      || event.ctrlKey || event.altKey || event.metaKey || event.defaultPrevented
      || place.disabled) return;
    const typing = event.composedPath().some((element) => element.isContentEditable
      || ['INPUT', 'TEXTAREA', 'SELECT'].includes(element.tagName));
    if (typing) return;
    event.preventDefault();
    toggle();
  }
  function startFire() {
    if (!simulation.start()) return;
    placing = placing && simulation.ignitionMode === 'devil';
    pointers.cancel();
    message = '';
    onChange();
    refresh();
  }
  function resetSimulation() {
    simulation.reset();
    placing = false;
    pointers.cancel();
    inspected = null;
    message = '';
    onChange();
    refresh();
  }
  function tap(event) {
    if (!placing && !details?.open) return;
    const index = pickCell(event.clientX, event.clientY);
    inspected = index;
    if (!placing || place.disabled) { refreshInspection(); return; }
    if (index !== null && simulation.select(index)) {
      message = simulation.started ? 'Ignition added.' : '';
      placing = simulation.ignitionMode === 'devil';
      if (!simulation.started) onChange();
    } else message = map?.cells[index]?.terrain === 'water' ? 'Open water cannot ignite.'
      : index === null ? 'Choose a spot on the map.'
        : 'That cell cannot ignite. Try vegetation or an intact wooden deck.';
    refresh();
  }
  const unlisten = pointers.listen(tap);
  const listeners = [[place, 'click', toggle], [keyboardTarget, 'keydown', shortcut], [start, 'click', startFire],
    [reset, 'click', resetSimulation]];
  if (mode) listeners.push([mode, 'change', () => {
    if (!simulation.setIgnitionMode?.(mode.value)) return;
    placing = false;
    message = mode.value === 'devil' ? 'Choose ignition sites before starting, or add them during the run.' : '';
    pointers.cancel();
    onChange();
    refresh();
  }]);
  if (details) listeners.push([details, 'toggle', refreshInspection]);
  listeners.forEach(([target, type, handler]) => target.addEventListener(type, handler));
  refresh();
  return { refresh, refreshInspection, updateCursor: cursor.refresh, dispose() {
    listeners.forEach(([target, type, handler]) => target.removeEventListener(type, handler));
    canvas.classList.remove('placing-ignition');
    unlisten();
    if (!pointerInput) pointers.dispose();
    cursor.dispose();
  } };
}
