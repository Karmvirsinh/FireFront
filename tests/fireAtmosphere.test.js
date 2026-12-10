import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { createKenneyVegetationView } from '../src/rendering/createKenneyVegetationView.js';
import { createFireAtmosphere, SMOKE_LIMIT } from '../src/rendering/fireAtmosphere.js';
import { createV57Review, createV58Review } from '../src/world/generation/createCascadeReview.js';
import { loadV46GaeaTerrain } from '../src/world/generation/createTreadReview.js';
import { createEvacuationSimulation } from '../src/simulation/createEvacuationSimulation.js';

test('fire atmosphere batches by fuel, bounds smoke, pauses, and clears on reset', () => {
  const width = 16;
  const cells = Array.from({length:256}, (_,i) => ({fuelType:['grass','brush','forest','wood'][i % 4]}));
  const map = { width, height:16, cellSize:.5, cells };
  cells[5].surfaceCover = 'mineral';
  cells[11].fuelType = 'none';
  map.buildings = [{id:'lodge', burnableOrigin:true, cells:[11,12], baseY:0, modular:{floors:2}}];
  const layer = createFireAtmosphere(map);
  const [flames, smoke] = layer.group.children;
  const weather = {direction:'east', speedKmh:40};
  const burning = {state:'burning'};
  try {
    layer.sync(0,burning);
    layer.sync(1,burning);
    layer.sync(2,burning);
    layer.sync(5,burning);
    layer.sync(11,{...burning, originId:'lodge'});
    layer.sync(12,{...burning, originId:'lodge'});
    layer.advance(0,weather,false,false);
    assert.equal(flames.geometry.instanceCount,13);
    const attrs = flames.geometry.attributes.source;
    const lifetime = flames.geometry.attributes.shape;
    assert.equal(lifetime.getW(0),12);
    assert.equal(lifetime.getW(2),18);
    assert.equal(lifetime.getW(5),30);
    layer.setTime(4);
    layer.advance(.01,weather,false,false);
    assert.equal(flames.material.uniforms.simulationTime.value,4);
    const emitters = smoke.geometry.attributes.source.array.slice();
    layer.setSmokeOpacity(.35);
    assert.equal(smoke.material.uniforms.smokeOpacity.value,.35);
    assert.deepEqual(smoke.geometry.attributes.source.array,emitters);
    assert.ok(Math.max(...Array.from({length:5}, (_,i)=>attrs.getY(i+8))) > 1.4);
    for(let t=.05;t<1;t+=.05) layer.advance(t,weather,false,false);
    const { age, wind, moving } = flames.material.uniforms;
    assert.ok(wind.value.x > .7);
    const phase = age.value;
    layer.setTime(8);
    layer.advance(4,{direction:'west',speedKmh:40},false,true);
    assert.equal(age.value,phase);
    assert.equal(flames.material.uniforms.simulationTime.value,4);
    assert.ok(wind.value.x > .7);
    layer.advance(4.01,weather,true,false);
    assert.equal(moving.value,0);
    assert.equal(wind.value.length(),0);
    layer.reset(weather);
    assert.equal(flames.geometry.instanceCount,0);
    assert.equal(smoke.geometry.instanceCount,0);

    cells.forEach((_,i)=>layer.sync(i,burning));
    layer.advance(5,weather,false,false);
    assert.equal(smoke.geometry.instanceCount,SMOKE_LIMIT);
    layer.reset(weather);

    layer.sync(0,burning);
    layer.advance(6,weather,false,false);
    layer.sync(0,{state:'burned-hot'});
    layer.advance(6.05,weather,false,false);
    assert.equal(flames.geometry.instanceCount,0);
    assert.equal(smoke.geometry.instanceCount,1);
    for(let t=6.1;t<10.1;t+=.05) layer.advance(t,weather,false,false);
    assert.equal(smoke.geometry.instanceCount,0);
    layer.reset(weather);
    assert.equal(age.value,0);
  } finally { layer.dispose(); }
});

test('fire base joins live cardinal neighbors and clears gaps, protected ground and cooled cells', () => {
  const cells = Array.from({length:10}, () => ({terrain:'vegetation',fuelType:'grass'}));
  cells[2].terrain='water';
  cells[7].terrain='route';
  cells[8].terrain='camp';
  const layer=createFireAtmosphere({width:5,height:2,cellSize:.5,cells});
  const base=layer.group.getObjectByName('connected-fire-base').geometry;
  const weather={direction:'east',speedKmh:40};
  try {
    for(const index of [0,1,2,4,7,8,9])layer.sync(index,{state:'burning'});
    layer.advance(0,weather,false,false);
    assert.equal(base.instanceCount,4);
    const directions=base.attributes.links;
    assert.deepEqual(Array.from(directions.array.slice(0,16)),[
      0,1,0,0, 1,0,0,0, 0,0,0,1, 0,0,1,0,
    ]);
    layer.sync(1,{state:'burned-hot'});
    layer.advance(.02,weather,false,false);
    assert.equal(base.instanceCount,3);
    assert.deepEqual(Array.from(directions.array.slice(0,4)),[0,0,0,0]);
    layer.reset(weather);
    assert.equal(base.instanceCount,0);
  } finally { layer.dispose(); }
});

test('upper woodland smoke keeps its downwind direction briefly after a live reversal', () => {
  const layer=createFireAtmosphere({width:1,height:1,cellSize:.5,cells:[{fuelType:'forest'}]});
  const material=layer.group.getObjectByName('drifting-smoke').material;
  const east={direction:'east',speedKmh:40}, west={direction:'west',speedKmh:40};
  try {
    layer.sync(0,{state:'burning'});
    layer.reset(east);
    for(let i=0;i<=80;i++)layer.advance(i/20,east,false,false);
    assert.ok(material.uniforms.upperWind.value.x>.8);
    for(let i=81;i<=102;i++)layer.advance(i/20,west,false,false);
    assert.ok(material.uniforms.wind.value.x<0 && material.uniforms.upperWind.value.x>0);
    for(let i=103;i<=220;i++)layer.advance(i/20,west,false,false);
    assert.ok(material.uniforms.upperWind.value.x<-.8);
  } finally { layer.dispose(); }
});

test('same seed, weather changes and ignition preserve the V57 full evacuation replay in V58', async () => {
  const load = async p => Uint8Array.from(await readFile(new URL('../public/'+p,import.meta.url))).buffer;
  const prepared = await loadV46GaeaTerrain(9,load);
  const v57 = createV57Review(9,prepared), v58 = createV58Review(9,prepared);
  const {fireAtmosphere,...rendering} = v58.rendering;
  assert.equal(fireAtmosphere,true);
  assert.deepEqual({...v58,rendering},v57);
  const oldPlants = createKenneyVegetationView(v57), newPlants = createKenneyVegetationView(v58);
  try {
    assert.deepEqual(newPlants.layout,oldPlants.layout);
    assert.deepEqual(newPlants.firePoses,oldPlants.firePoses);
    assert.deepEqual(newPlants.group.getObjectByName('tall-grass-2').geometry.attributes.position.array,
      oldPlants.group.getObjectByName('tall-grass-2').geometry.attributes.position.array);
  } finally { oldPlants.dispose(); newPlants.dispose(); }
  const runs = [v57,v58].map(map=>createEvacuationSimulation(map));
  const layer = createFireAtmosphere(v58);
  try {
    const streaks=layer.group.getObjectByName('ground-wind-cues');
    assert.ok(streaks.geometry.instanceCount > 0 && streaks.geometry.instanceCount <= 160);
    assert.equal(streaks.material.uniforms.transport.value,0);
    for(const run of runs) {
      assert.ok(run.select(55*144+15));
      assert.ok(run.start());
    }
    for(let i=0;i<1300;i++){
      const weather = {direction:i<150?'east':'west',speedKmh:i<35?0:40};
      for(const run of runs) {
        run.setWeather(weather);
        run.advance(.2);
      }
      const run = runs[1];
      for(const index of run.fire.takeChanges()) layer.sync(index,run.cells[index]);
      layer.advance(i*.2,weather,false,false);
      if(runs[0].outcome && runs[1].outcome) break;
    }
    assert.ok(runs[0].outcome);
    assert.deepEqual(runs[0].cells,runs[1].cells);
    assert.deepEqual(runs[0].agents.agents,runs[1].agents.agents);
    assert.deepEqual(runs[0].outcome,runs[1].outcome);
    runs[1].reset();
    layer.reset(runs[1].weather);
    assert.ok(runs[1].agents.agents.every(agent=>agent.state==='waiting'));
    assert.equal(streaks.material.uniforms.transport.value,0);
    assert.ok(layer.group.children.slice(0,3).every(mesh=>mesh.geometry.instanceCount===0));
  } finally { layer.dispose(); }
});
