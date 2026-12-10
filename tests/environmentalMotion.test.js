import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { createV58Review, createV60Review } from '../src/world/generation/createCascadeReview.js';
import { loadV46GaeaTerrain } from '../src/world/generation/createTreadReview.js';
import { createWaterView } from '../src/rendering/createWaterView.js';
import { createWaterAnimationClock } from '../src/rendering/waterMotion.js';
import { createEvacuationSimulation } from '../src/simulation/createEvacuationSimulation.js';

test('the V60 clock freezes without catch-up and resets at the start of a new scene', () => {
  const clock = createWaterAnimationClock();
  assert.equal(clock.advance(5), 0);
  const before = clock.advance(5.05);
  assert.ok(before > 0);
  assert.equal(clock.advance(6, true), before);
  assert.equal(clock.advance(30, true), before);
  assert.ok(clock.advance(30.02) - before < .03);
  clock.reset();
  assert.equal(clock.advance(33), 0);
});

test('V60 animates the existing cascade surface and preserves the V58 map, fire and evacuation', async () => {
  const read = async path => Uint8Array.from(await readFile(new URL('../public/' + path, import.meta.url))).buffer;
  const asset = await loadV46GaeaTerrain(10, read);
  const prior = createV58Review(10, asset), current = createV60Review(10, asset);
  const { environmentalMotion, ...rendering } = current.rendering;
  assert.equal(environmentalMotion, true);
  assert.deepEqual({ ...current, rendering }, prior);
  const prevView = createWaterView(prior), view = createWaterView(current);
  try {
    assert.deepEqual(view.picking[0].geometry.attributes.position.array,
      prevView.picking[0].geometry.attributes.position.array);
    const shader = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>',
      fragmentShader: '#include <common>\n#include <color_fragment>' };
    view.picking[0].material.onBeforeCompile(shader);
    view.animate(.4, false);
    assert.equal(shader.uniforms.currentTime.value, .4);
    assert.equal(shader.uniforms.waterDropSeconds.value, .4);
    view.animate(.4, true);
    assert.equal(shader.uniforms.currentTime.value, .4);
    assert.equal(shader.uniforms.waterDropSeconds.value, .4);
    const a = createEvacuationSimulation(prior), b = createEvacuationSimulation(current);
    const ignition = prior.cells.findIndex((cell, i) => i > 500 && a.eligible(i));
    for (const s of [a,b]) {
      assert.ok(s.select(ignition) && s.start());
      for (let i = 0; i < 4800 && !s.outcome; i++) s.advance(.05);
    }
    assert.ok(a.outcome && b.outcome);
    assert.deepEqual(a.outcome,b.outcome);
    assert.deepEqual(a.cells,b.cells);
    assert.deepEqual(a.agents.agents,b.agents.agents);
    assert.deepEqual(a.agents.counts(),b.agents.counts());
  } finally { prevView.dispose(); view.dispose(); }
});
