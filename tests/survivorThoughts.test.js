import assert from 'node:assert/strict';
import test from 'node:test';
import { OrthographicCamera, Vector3 } from 'three';
import { createSurvivorThoughts, THOUGHTS } from '../src/ui/survivorThoughts.js';
import { createSurvivorBubbles } from '../src/ui/createSurvivorBubbles.js';
import { createGeneratedMapV20 as createGeneratedMap } from '../src/world/generation/createGeneratedMap.js';
import { createEvacuationSimulation } from '../src/simulation/createEvacuationSimulation.js';
import { AGENT_CONFIG } from '../src/agents/agentConfig.js';
import { sampleTraversalHeight } from '../src/world/terrain.js';

function readBank(replay, agent, count) {
  return Array.from({ length: count }, () => replay.read(agent));
}

test('thoughts replay deterministically without repeats or unobserved experiences', () => {
  assert.equal(new Set(Object.values(THOUGHTS).flat()).size, 60);
  const map = { generation: { seed: 42 }, water: { bridges: [{ cells: [1, 2], banks: [0, 3] }] } };
  function replay(leavesOppositeBank) {
    const thoughts = createSurvivorThoughts(map);
    const agent = { id: 0, cell: 0, state: 'evacuating' };
    thoughts.observe([agent]);
    assert.equal(thoughts.read(agent), null);
    for (const cell of [1, 2, leavesOppositeBank ? 3 : 0]) {
      agent.cell = cell;
      thoughts.observe([agent]);
    }
    agent.state = 'evacuated';
    return { thoughts, agent };
  }
  const { thoughts, agent } = replay(true);
  const lines = readBank(thoughts, agent, THOUGHTS.general.length + THOUGHTS.bridge.length);
  assert.equal(new Set(lines).size, lines.length);
  assert.ok(lines.some(line => THOUGHTS.bridge.includes(line)));
  assert.ok(!lines.some(line => THOUGHTS.shelter.includes(line)));
  const reset = replay(true);
  assert.deepEqual(readBank(reset.thoughts, reset.agent, lines.length), lines);
  const retreat = replay(false);
  assert.equal(new Set(readBank(retreat.thoughts, retreat.agent, 46)).size, 46);
  retreat.agent.campDestination = 'table';
  retreat.agent.campWalking = true;
  assert.ok(readBank(retreat.thoughts, retreat.agent, 60).every(line => THOUGHTS.general.includes(line)));
  retreat.agent.campWalking = false;
  assert.ok(readBank(retreat.thoughts, retreat.agent, 100).some(line => THOUGHTS.shelter.includes(line)));
  retreat.agent.campHidden = true;
  assert.equal(retreat.thoughts.read(retreat.agent), null);
  const another = { id: 1, cell: 0, state: 'evacuated' };
  thoughts.observe([agent, another]);
  assert.ok(!lines.slice(0, 8).includes(thoughts.read(another, lines.slice(0, 8))));
});

test('seed 42 selects the tapped survivor, skips hidden tents and leaves evacuation unchanged', () => {
  const map = createGeneratedMap(42);
  const sim = createEvacuationSimulation(map, { ...AGENT_CONFIG, awareness: 'local', embodiedAgents: true });
  assert.ok(sim.select(94 * map.width + 32) && sim.start());
  for (let n = 0; n < 4800; n++) {
    sim.advance(.05);
    if (sim.outcome && sim.agents.agents.every(agent => agent.campDestination && !agent.campWalking)) break;
  }
  const { agents } = sim.agents;
  const outcome = sim.outcome;
  assert.equal(outcome?.counts.evacuated, 20);
  assert.equal(outcome.time.toFixed(2), '168.85');
  const tent = agents.find(agent => agent.campHidden);
  const survivor = agents.find(agent => agent.campDestination === 'overflow');
  assert.ok(tent && survivor);

  const camera = new OrthographicCamera(-3.5, 3.5, 3.5, -3.5, .1, 50);
  const rect = { left: 40, top: 30, width: 700, height: 700 };
  const position = agent => new Vector3((agent.x - map.width / 2) * map.cellSize,
    sampleTraversalHeight(map, agent.x, agent.z) + .26, (agent.z - map.height / 2) * map.cellSize);
  function lookAt(agent) {
    const center = position(agent);
    camera.position.copy(center).add(new Vector3(0, 5, 1.5));
    camera.lookAt(center);
    camera.updateMatrixWorld();
  }
  function node() {
    const attrs = new Map(), handlers = new Map();
    return { children: [], dataset: {}, style: { setProperty() {} }, offsetWidth: 185, offsetHeight: 36,
      append(child) { this.children.push(child); },
      addEventListener(type, listener) { handlers.set(type, listener); },
      removeEventListener(type) { handlers.delete(type); },
      click() { handlers.get('click')?.({ detail: 0 }); },
      setAttribute(name, value) { attrs.set(name, value); },
      removeAttribute(name) { attrs.delete(name); if (name === 'data-survivor') delete this.dataset.survivor; },
      remove() { this.removed = true; } };
  }
  const parent = node(), listeners = new Map();
  const canvas = { ownerDocument: { createElement: node }, parentElement: parent,
    getBoundingClientRect: () => rect,
    addEventListener(type, listener) { listeners.set(type, listener); },
    removeEventListener(type) { listeners.delete(type); } };
  const bubbles = createSurvivorBubbles(canvas, map, sim.agents, camera, []);
  const visible = name => parent.children[0].children.filter(item => item.className === name && !item.hidden);
  const getVisible = () => visible('survivor-thought');
  function clickCenter(drag = false) {
    const tap = { pointerId: 1, button: 0, buttons: 1, isPrimary: true, pointerType: 'touch',
      clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2 };
    listeners.get('pointerdown')(tap);
    if (drag) listeners.get('pointermove')({ ...tap, clientX: tap.clientX + 80 });
    listeners.get('pointerup')(tap);
  }
  try {
    lookAt(tent);
    bubbles.update(0);
    clickCenter();
    assert.equal(getVisible().length, 0);
    lookAt(survivor);
    bubbles.update(100);
    clickCenter(true);
    assert.equal(getVisible().length, 0, 'releasing a drag over a survivor does not open a thought');
    clickCenter();
    assert.equal(getVisible().length, 1);
    assert.equal(getVisible()[0].dataset.survivor, String(survivor.id + 1));
    const first = getVisible()[0].textContent;
    clickCenter();
    assert.equal(getVisible().length, 1);
    assert.notEqual(getVisible()[0].textContent, first);
    bubbles.setEnabled(false);
    assert.equal(getVisible().length, 0);
    clickCenter();
    assert.equal(getVisible().length, 0);
    bubbles.setEnabled(true); // Inspect scene re-enables canvas interaction.
    bubbles.update(16000);
    assert.equal(getVisible().length, 1, 'auto bubble after the tap cooldown');
    assert.ok(!agents[+getVisible()[0].dataset.survivor - 1].campHidden);
    clickCenter();
    assert.equal(getVisible()[0].dataset.survivor, String(survivor.id + 1));
    camera.zoom = .15;
    camera.updateProjectionMatrix();
    bubbles.update(16100);
    assert.equal(getVisible().length, 0);
    const indicators = visible('survivor-thought-indicator');
    assert.equal(indicators.length, 1);
    indicators[0].click();
    assert.equal(getVisible()[0].dataset.survivor, String(survivor.id + 1));
    assert.equal(visible('survivor-thought-indicator').length, 0);
    const opened = getVisible()[0].textContent;
    const center = position(survivor);
    camera.position.copy(center).add(new Vector3(4, 3.2, -2));
    camera.lookAt(center);
    rect.width = 310;
    rect.height = 360;
    bubbles.update(16200);
    assert.equal(getVisible()[0].textContent, opened, 'open thought follows the same survivor after orbit and resize');
    assert.ok(parseFloat(getVisible()[0].style.left) < rect.width);
    assert.equal(sim.outcome, outcome);
    sim.reset();
    bubbles.update(16100);
    assert.equal(getVisible().length, 0);
    assert.equal(sim.agents.counts().waiting, 20);
  } finally { bubbles.dispose(); }
  assert.equal(listeners.size, 0);
  assert.equal(parent.children[0].removed, true);
});
