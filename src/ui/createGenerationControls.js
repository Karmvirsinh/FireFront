import { createGeneratedMap } from '../world/generation/createGeneratedMap.js';
import { normalizeSeed } from '../world/generation/seed.js';

// One persistent form outside replaceable map sessions; no extra loop/listeners.
export function createGenerationControls(form, application, { generator = createGeneratedMap,
  lockedToFixture = false } = {}) {
  const input = form.querySelector('#seed-input');
  const button = form.querySelector('#generate-map');
  const active = form.querySelector('#active-seed') ?? form.ownerDocument?.querySelector('#active-seed');
  const status = form.querySelector('#generation-status');
  let pending = false;
  let disposed = false;
  function refresh() {
    const session = application.current;
    form.hidden = Boolean(session?.simulation.started);
    input.disabled = button.disabled = pending || lockedToFixture || !session || session.simulation.started;
    const generation = session?.map.generation;
    if (active) active.textContent = generation ? `Active seed ${generation.seed} · ${generation.version}`
      : 'Fixed regression fixture · no seed';
    if (lockedToFixture) status.textContent = 'Generation is disabled for the fixed benchmark workload.';
  }
  async function submit(event) {
    event.preventDefault();
    if (button.disabled || lockedToFixture || !application.current || application.current.simulation.started) return;
    const previous = application.current;
    let validSeed = false;
    try {
      const seed = normalizeSeed(input.value);
      validSeed = true;
      // Complete generation/validation BEFORE retiring the usable session.
      let candidate = generator(seed);
      if (candidate?.then) {
        pending = true;
        status.textContent = 'Preparing map…';
        refresh();
        candidate = await candidate;
        if (disposed || application.current !== previous || previous.simulation.started) return;
      }
      application.replaceMap(candidate);
      input.value = String(seed);
      input.setAttribute('aria-invalid', 'false');
      status.textContent = `Generated seed ${seed}.`;
    } catch (error) {
      if (disposed || application.current && application.current !== previous) return;
      // Generation errors leave the old session untouched. Recover its map if
      // constructing the new renderer failed after the lifecycle retired it.
      if (!application.current) {
        try { application.replaceMap(previous.map); }
        catch { status.textContent = 'Scene could not be restored. Reload the page.'; refresh(); return; }
      }
      input.setAttribute('aria-invalid', String(!validSeed));
      status.textContent = validSeed ? 'Generation failed; current map retained.' : error.message;
    } finally {
      pending = false;
      if (!disposed) refresh();
    }
  }
  form.addEventListener('submit', submit);
  refresh();
  return { refresh, dispose() { disposed = true; form.removeEventListener('submit', submit); } };
}
