export function createNavigationControls(panel, simulation, onChange, { locked = false } = {}) {
  const select = panel.querySelector('#navigation-mode');
  if (!select) return { refresh() {}, dispose() {} };
  const note = panel.querySelector('#navigation-mode-note');
  function refresh() {
    select.value = simulation.agents.navigationMode;
    select.disabled = locked || simulation.started;
    if (note) note.textContent = locked ? 'Fixed benchmark: Path-first.' : select.value === 'flexible'
      ? 'Flexible agents can use suitable open ground and cooled brush as well as trails.'
      : 'Path-first agents stay on trails and use designated origin and arrival areas.';
  }
  function change() {
    if (!select.disabled && simulation.setNavigationMode(select.value)) onChange();
    refresh();
  }
  select.addEventListener('change', change);
  refresh();
  return { refresh, dispose() { select.removeEventListener('change', change); } };
}
