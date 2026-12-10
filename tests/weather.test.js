import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera } from 'three';
import { createGeneratedMapV20 as createGeneratedMap } from '../src/world/generation/createGeneratedMap.js';
import { createFireSimulation } from '../src/simulation/createFireSimulation.js';
import { DEFAULT_WEATHER } from '../src/simulation/weather.js';
import { screenWindAngle } from '../src/rendering/createScene.js';

const forest = {terrain:'vegetation',fuelType:'forest',walkable:false};
const corridor = {width:19,cells:Array(19).fill(forest)};
function run(settings, reverseAtTick = Infinity) {
  const sim=createFireSimulation(corridor);
  sim.setWeather(settings);
  assert.ok(sim.select(9)&&sim.start());
  const arrival={};
  for(let tick=0;tick<400;tick++){
    if(tick===reverseAtTick){
      const exposure=[sim.cells[8].exposure,sim.cells[10].exposure];
      assert.ok(exposure.every(value=>value>0));
      sim.setWeather({direction:'west'});
      assert.deepEqual([sim.cells[8].exposure,sim.cells[10].exposure],exposure);
      assert.equal(sim.started,true);
    }
    sim.advance(.05);
    for(const i of [6,8,10,12]) if(sim.cells[i].state==='burning')
      arrival[i]??=Number(((tick+1)*.05).toFixed(2));
  }
  return arrival;
}

test('matched forest corridors compare calm, east and west wind at equal distances', () => {
  assert.deepEqual(run({direction:'east'}),run({direction:'west'}));
  assert.deepEqual(run({}),{6:6,8:2,10:2,12:6});
  const east=run({direction:'east',speedKmh:40});
  const west=run({direction:'west',speedKmh:40});
  assert.deepEqual(east,{6:17.25,8:5.75,10:1.25,12:3.75});
  assert.deepEqual(west,{6:3.75,8:1.25,10:5.75,12:17.25});
});

test('speed and temperature each change spread independently', () => {
  const medium=run({direction:'east',speedKmh:20,temperatureC:20});
  const strong=run({direction:'east',speedKmh:40,temperatureC:20});
  assert.deepEqual([medium[6],medium[12],strong[6],strong[12]],[9,4.65,17.25,3.75]);
  const cool=run({direction:'east',speedKmh:20,temperatureC:0});
  const warm=run({direction:'east',speedKmh:20,temperatureC:40});
  assert.deepEqual([cool[6],cool[12],warm[6],warm[12]],[14.85,7.65,6.45,3.3]);
});

test('mid-run reversal updates the next step without zeroing exposure or restarting', () => {
  const arrival=run({direction:'east',speedKmh:40},10);
  assert.deepEqual([arrival[8],arrival[10]],[1.65,3.9]);
});

test('weather is bounded, preserved by reset and independent of fuel and cooling clocks', () => {
  const sim=createFireSimulation({width:1,cells:[forest]});
  assert.deepEqual(sim.weather,DEFAULT_WEATHER);
  sim.setWeather({direction:'west',speedKmh:99,temperatureC:-10});
  sim.setWeather({direction:'invalid',temperatureC:NaN});
  assert.deepEqual(sim.weather,{direction:'west',speedKmh:40,temperatureC:0});
  assert.ok(sim.select(0)&&sim.start());
  for(let n=0;n<600;n++)sim.advance(.05);
  assert.equal(sim.cells[0].state,'burned-hot');
  assert.equal(sim.cells[0].fuel,0);
  for(let n=0;n<160;n++)sim.advance(.05);
  assert.equal(sim.cells[0].state,'burned-cool');
  sim.reset();
  assert.deepEqual(sim.weather,{direction:'west',speedKmh:40,temperatureC:0});
  assert.equal(sim.cells[0].state,'unburned');
});

test('maximum favorable wind and heat cannot skip water or bare cliff cells', () => {
  for(const terrain of ['water','obstacle']){
    const sim=createFireSimulation({width:3,cells:[forest,
      {terrain,fuelType:'none',walkable:false},forest]});
    sim.setWeather({direction:'east',speedKmh:40,temperatureC:40});
    assert.equal(sim.select(1),false);
    assert.ok(sim.select(0)&&sim.start());
    for(let n=0;n<700;n++)sim.advance(.05);
    assert.equal(sim.cells[1].state,'unburned');
    assert.equal(sim.cells[2].state,'unburned');
  }
});

test('seed 42 west approach retains neutral ignition and collapse, and is a visible weather landmark', () => {
  const map=createGeneratedMap(42);
  const ignition=47*104+62, landmark=48*104+62;
  for(const [direction,speedKmh,arrival] of [['east',0,2],['south',40,1.25],['north',40,5.75]]){
    const sim=createFireSimulation(map);
    sim.setWeather({direction,speedKmh});
    assert.ok(sim.select(ignition)&&sim.start());
    for(let n=1;n<=Math.round(arrival/.05);n++){
      sim.advance(.05);
      assert.equal(sim.cells[landmark].state,n*.05<arrival?'unburned':'burning');
    }
    if(speedKmh===0){
      for(let n=40;n<399;n++)sim.advance(.05);
      assert.equal(sim.cells[landmark].state,'burning');
      sim.advance(.05);
      assert.equal(sim.cells[landmark].state,'burned-hot');
      assert.equal(sim.cells[landmark].collapsed,true);
    }
  }
});

test('map-relative arrows rotate with the camera while retaining their world directions', () => {
  const camera=new PerspectiveCamera();
  camera.position.set(0,10,10);
  camera.lookAt(0,0,0);
  camera.updateMatrixWorld();
  assert.ok(Math.abs(screenWindAngle(camera.matrixWorld.elements,[1,0]))<1e-6);
  assert.ok(Math.abs(screenWindAngle(camera.matrixWorld.elements,[0,-1])+90)<1e-6);
  camera.position.set(0,10,-10);
  camera.lookAt(0,0,0);
  camera.updateMatrixWorld();
  assert.ok(Math.abs(Math.abs(screenWindAngle(camera.matrixWorld.elements,[1,0]))-180)<1e-6);
  assert.ok(Math.abs(screenWindAngle(camera.matrixWorld.elements,[0,-1])-90)<1e-6);
});
