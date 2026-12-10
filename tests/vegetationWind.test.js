import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { createVegetationWind,createWindClock,windResponse } from '../src/rendering/vegetationWind.js';
import { createV55Review,createV56Review } from '../src/world/generation/createCascadeReview.js';
import { loadV46GaeaTerrain } from '../src/world/generation/createTreadReview.js';
import { createEvacuationSimulation } from '../src/simulation/createEvacuationSimulation.js';

test('wind strength rises continuously and reverses through a neutral pose without advancing while paused',()=>{
  const values=[0,5,10,20,30,40].map(windResponse);
  assert.equal(values[0],0);assert.equal(values.at(-1),1);
  assert.ok(values.every((value,i)=>!i||value>values[i-1]));
  const clock=createWindClock();
  const east={direction:'east',speedKmh:40};
  const west={direction:'west',speedKmh:40};
  clock.reset(east);
  assert.deepEqual(clock.advance(0,east),{phase:0,x:1,z:0});
  const turning=clock.advance(.1,west);
  assert.ok(turning.x>0&&turning.x<1);
  assert.deepEqual(clock.advance(12,west,true),turning);
  const resumed=clock.advance(12.05,west);
  assert.ok(resumed.phase<.16&&resumed.x>0);
  for(let t=12.10;t<14;t+=.05)clock.advance(t,west);
  assert.ok(clock.advance(14,west).x<-.9);
  clock.reset({direction:'north',speedKmh:0});
  assert.deepEqual(clock.advance(15),{phase:0,x:0,z:0});
  clock.reset({direction:'south',speedKmh:20});
  assert.equal(clock.advance(16).z,windResponse(20));
});

test('vegetation wind shares color and shadow uniforms while leaving roots, wood, and matrices anchored',()=>{
  const original=new THREE.MeshStandardMaterial();
  const meshes=['grass','brush','crown','wood'].map(role=>{
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,0,.5,0,0,1,0],3));g.computeBoundingBox();
    const m=new THREE.InstancedMesh(g,original,1);
    m.userData.vegetationRole=role;
    m.setMatrixAt(0,new THREE.Matrix4().makeTranslation(2,0,4));
    return m;
  });
  const saved=meshes.map(m=>Array.from(m.instanceMatrix.array));
  const wind=createVegetationWind(meshes);
  try{
    const [grass,brush,crown,wood]=meshes;
    assert.equal(wood.material,original);
    assert.equal(grass.material,brush.material);
    assert.equal(grass.customDepthMaterial,crown.customDepthMaterial);
    const flex=m=>m.geometry.getAttribute('plantFlex');
    assert.equal(flex(grass).getX(0),0);
    assert.ok(flex(grass).getX(2)>flex(brush).getX(2)&&flex(brush).getX(2)>flex(crown).getX(2));
    const compile=material=>{
      const shader={uniforms:{},vertexShader:'#include <common>\n#include <begin_vertex>'};
      material.onBeforeCompile(shader,{});
      assert.match(shader.vertexShader,/displacement/);
      return shader.uniforms;
    };
    const light=compile(grass.material),depth=compile(grass.customDepthMaterial);
    assert.equal(light.plantWind,depth.plantWind);
    wind.reset({direction:'east',speedKmh:20});
    wind.advance(2,undefined,{enabled:false});
    assert.equal(light.plantWindEnabled.value,0);
    assert.deepEqual(meshes.map(m=>Array.from(m.instanceMatrix.array)),saved);
  }finally{wind.dispose();original.dispose();meshes.forEach(m=>{m.geometry.dispose();m.dispose();});}
});

test('V56 replays V55 exactly through changing weather and reset',async()=>{
  const load=async path=>Uint8Array.from(await readFile(new URL('../public/'+path,import.meta.url))).buffer;
  const terrain=await loadV46GaeaTerrain(9,load);
  const old=createV55Review(9,terrain), next=createV56Review(9,terrain);
  const {vegetationWind,...rendering}=next.rendering;
  assert.equal(vegetationWind,true);
  assert.deepEqual({...next,rendering},old);
  const a=createEvacuationSimulation(old),b=createEvacuationSimulation(next);
  const ignition=a.cells.findIndex((_,i)=>a.eligible(i));
  for(const run of [a,b]){assert.ok(run.select(ignition));assert.ok(run.start());}
  for(let i=0;i<80;i++){
    const weather={direction:i<40?'east':'west',speedKmh:i<20?5:i<60?20:40};
    for(const run of [a,b]){run.setWeather(weather);run.advance(.1);}
  }
  assert.deepEqual(a.cells,b.cells);
  assert.deepEqual(a.agents.agents,b.agents.agents);
  assert.deepEqual(a.outcome,b.outcome);
  b.reset();
  assert.equal(b.time,0);
  assert.equal(b.weather.speedKmh,40);
  assert.equal(b.agents.agents.length,20);
  assert.ok(b.agents.agents.every(agent=>agent.state==='waiting'));
});
