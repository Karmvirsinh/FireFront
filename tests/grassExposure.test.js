import assert from 'node:assert/strict';
import test from 'node:test';
import { createFireSimulation } from '../src/simulation/createFireSimulation.js';
import { FIRE_CONFIG } from '../src/simulation/fireConfig.js';
import { grassExposureRates } from '../src/simulation/grassExposure.js';

const config = { ...FIRE_CONFIG, grassExposureVariation: true };
const grass = { fuelType: 'grass', terrain: 'vegetation', walkable: true };
const fixture = (seed = 42) => ({
  width: 19, height: 19, cellSize: .5, generation: { seed }, cells: Array(361).fill(grass),
});

function arrivals(sim, ignition, weather, steps, reverseAt = 0) {
  sim.setWeather(weather);
  assert.ok(sim.select(ignition) && sim.start());
  const times = new Map();
  for (let tick = 0; tick <= steps; tick++) {
    if (tick === reverseAt && reverseAt > 0) {
      const exposure = sim.cells.map(cell => cell.exposure);
      sim.setWeather({ direction: 'west' });
      assert.deepEqual(sim.cells.map(cell => cell.exposure), exposure);
    }
    if (tick) sim.advance(.05);
    for (const i of sim.takeChanges()) if (sim.cells[i].state === 'burning') times.set(i, tick);
  }
  return times;
}

test('grass rates are seeded, centered, bounded and more alike among neighboring cells', () => {
  const map = fixture();
  const rates = grassExposureRates(map);
  assert.deepEqual(rates, grassExposureRates(fixture()));
  assert.notDeepEqual(rates, grassExposureRates(fixture(7)));
  assert.ok(rates.every(rate => rate >= .82 && rate <= 1.18));
  assert.ok(Math.abs(rates.reduce((sum, rate) => sum + rate, 0) / rates.length - 1) < 1e-12);
  const difference = distance => {
    let sum = 0;
    for (let z = 0; z < 19; z++) for (let x = 0; x < 19 - distance; x++) {
      const i = z * 19 + x;
      sum += Math.abs(rates[i] - rates[i + distance]);
    }
    return sum / (19 * (19 - distance));
  };
  assert.ok(difference(1) < difference(6));
});

test('trial changes actual reached cells and replays exactly after reset in either wind setting', () => {
  const map = fixture();
  const trial = createFireSimulation(map, config);
  for (const speedKmh of [0, 40]) {
    const weather = { direction: 'east', speedKmh, temperatureC: 20 };
    const old = arrivals(createFireSimulation(map), 180, weather, 240);
    const first = arrivals(trial, 180, weather, 240);
    const reached = times => [...times].filter(([, tick]) => tick <= 160).map(([i]) => i).sort((a, b) => a - b);
    assert.notDeepEqual(reached(first), reached(old));
    trial.reset();
    assert.deepEqual(arrivals(trial, 180, weather, 240), first);
    trial.reset();
  }
});

test('trial preserves wind acceleration, mid-run reversal and temperature response', () => {
  const run = (weather, reversal) => arrivals(createFireSimulation(fixture(), config), 180,
    { direction: 'east', speedKmh: 40, temperatureC: 20, ...weather }, 180, reversal);
  const east = run({});
  const west = run({ direction: 'west' });
  const reversed = run({}, 11); // Reverse after 0.50 simulated seconds.
  assert.ok(east.get(181) < east.get(179));
  assert.ok(west.get(179) < west.get(181));
  assert.ok(reversed.get(179) < reversed.get(181));
  assert.ok(run({ temperatureC: 40 }).get(183) < run({ temperatureC: 0 }).get(183));
});

test('trial preserves wood contact timing and cannot transmit fire through eligible-looking gaps', () => {
  const wood = { fuelType: 'wood', terrain: 'bridge', walkable: true };
  const map = { width: 2, height: 1, cellSize: .5, cells: [grass, wood],
    water: { bridges: [{ cells: [1] }] } };
  const fire = createFireSimulation(map, config);
  assert.equal(arrivals(fire, 0, {}, 400).get(1), 40);
  assert.equal(fire.cells[1].collapsed, true);
  for (const terrain of ['water', 'obstacle', 'bridge']) {
    const gap = { fuelType: 'none', terrain, walkable: false };
    const broken = createFireSimulation({ width: 3, height: 1, cellSize: .5,
      cells: [grass, gap, grass] }, config);
    assert.equal(broken.eligible(1), false);
    const reached = arrivals(broken, 0, { direction: 'east', speedKmh: 40, temperatureC: 40 }, 700);
    assert.deepEqual([...reached], [[0, 0]]);
  }
});
