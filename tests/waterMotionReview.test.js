import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { Raycaster, Vector3 } from 'three';
import { loadV46GaeaTerrain } from '../src/world/generation/createTreadReview.js';
import { createV55Review } from '../src/world/generation/createCascadeReview.js';
import { sampleWaterMotion, applyWaterMotion } from '../src/rendering/waterMotion.js';
import { createWaterView } from '../src/rendering/createWaterView.js';
import { createFireSimulation } from '../src/simulation/createFireSimulation.js';

test('currents follow a bend, merge into the receiving direction, and leave pools undirected',()=>{
  const river={axis:'x',direction:1,points:Array.from({length:24},(_,i)=>
    ({x:i,z:10+Math.max(0,i-15),level:1,radius:1.6}))};
  const tributary={axis:'z',direction:1,points:Array.from({length:11},(_,i)=>
    ({x:8,z:i,level:1,radius:1.05}))};
  const water={river,tributary};
  const bend=sampleWaterMotion(water,20,15);
  const upstream=sampleWaterMotion(water,8,6);
  const mouth=sampleWaterMotion(water,8,8.2);
  const joined=sampleWaterMotion(water,8,10);
  assert.ok(bend[0]>.6&&bend[1]>.6);
  assert.deepEqual(upstream,[0,1,1]);
  assert.ok(mouth[0]>0&&mouth[1]>0);
  assert.deepEqual(joined,[1,0,1]);
  assert.deepEqual(sampleWaterMotion({basin:{}},3,4),[0,0,0]);
});

test('ordinary motion composes with cascade shading and supports reduced motion',()=>{
  const material={onBeforeCompile:shader=>{shader.uniforms.existingCascade={value:1};},customProgramCacheKey:()=> 'cascade'};
  const animate=applyWaterMotion(material);
  const shader={uniforms:{},vertexShader:'#include <common>\n#include <begin_vertex>',fragmentShader:'#include <common>\n#include <color_fragment>'};
  material.onBeforeCompile(shader);
  animate(1,false);
  assert.equal(shader.uniforms.currentActive.value,1);
  assert.equal(shader.uniforms.existingCascade.value,1);
  animate(2,true);
  assert.equal(shader.uniforms.currentActive.value,0);
});

test('natural seed 3 keeps the cutoff downhill, its oxbow separate, and bridge collapse functional',async()=>{
  const read=async path=>Uint8Array.from(await readFile(new URL('../public/'+path,import.meta.url))).buffer;
  const map=createV55Review(3,await loadV46GaeaTerrain(3,read));
  assert.ok(map.generation.oxbow?.prospectiveMeander);
  assert.ok(map.water.river.points.every((p,i,points)=>!i||p.level<=points[i-1].level));
  const loop=new Set(map.water.oxbowWetCells),wet=new Set(map.water.wetCells);
  const fire=createFireSimulation(map);
  for(const i of loop) {
    assert.ok(wet.has(i)&&!map.cells[i].walkable&&!fire.eligible(i));
    for(const dx of [-1,0,1])for(const dz of [-1,0,1]){
      const neighbor=i+dx+dz*map.width;
      assert.ok(loop.has(neighbor)||!wet.has(neighbor));
    }
  }
  const stationary=createWaterView({...map,rendering:{...map.rendering,waterMotion:false}});
  const moving=createWaterView(map);
  try {
    const a=stationary.picking[0],b=moving.picking[0];
    assert.deepEqual(a.geometry.attributes.position.array,b.geometry.attributes.position.array);
    assert.equal(stationary.group.children.length,moving.group.children.length);
    assert.ok(b.geometry.getAttribute('waterCurrent').array.every(Number.isFinite));
    for(const {x,z,level} of map.water.oxbow.points){
      const ray=new Raycaster(new Vector3((x-map.width/2)*map.cellSize,level+2,(z-map.height/2)*map.cellSize),new Vector3(0,-1,0));
      assert.ok(ray.intersectObject(b).length);
    }
    const bridge=map.water.bridges[0], mid=bridge.cells[bridge.cells.length>>1];
    assert.ok(fire.select(mid)&&fire.start());
    for(let time=0;time<28;time+=.05)fire.advance(.05);
    assert.ok(fire.cells[mid].collapsed);
    moving.sync(mid,fire.cells[mid]);
    assert.ok(moving.picking.some(mesh=>mesh.userData.bridgeCell===mid&&!mesh.visible));
  } finally {stationary.dispose();moving.dispose();}
});
