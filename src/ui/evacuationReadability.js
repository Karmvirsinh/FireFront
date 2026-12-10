export function enableEvacuationReadability(doc) {
  for (const [control, note] of [
    ['awareness-mode','awareness-note'], ['planner-mode','planner-note'], ['navigation-mode','navigation-mode-note'],
  ]) {
    const row = doc.getElementById(control).closest('.awareness-setting');
    row.after(doc.getElementById(note));
  }
  doc.querySelector('#setup-details > .setup-explanations').hidden = true;
  doc.getElementById('evacuation-marker-legend').hidden = false;
  doc.getElementById('help-tour').textContent = 'Replay tour';
}
