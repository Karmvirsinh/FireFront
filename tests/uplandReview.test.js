import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { Raycaster, Vector3 } from 'three';
import { createV61Review, loadV61Terrain } from '../src/world/generation/createUplandReview.js';
import { createWaterView } from '../src/rendering/createWaterView.js';
import { surveyWaterDrops } from '../src/world/generation/surveyWaterDrops.js';
import { sampleTerrainHeight } from '../src/world/terrain.js';

test('a distinct wet lip on a stepped course is a waterfall; a nearby bridge excludes it', () => {
  const points=Array.from({length:17},(_,i)=>({x:3+i,z:10,
    level:i<7?1.9:i===7?1.77:i===8?1.21:1.08,radius:1.35}));
  const map={width:24,height:24,cellSize:.5,water:{river:{axis:'x',direction:1,points},bridges:[]}};
  assert.equal(surveyWaterDrops(map).drops[0].kind,'cascade');
  const drop=surveyWaterDrops(map,{ledges:true}).drops[0];
  assert.equal(drop.kind,'waterfall');
  assert.ok(drop.fall>.5 && drop.points[drop.base].level===1.21);
  map.water.bridges.push({cells:[10*map.width+10],banks:[]});
  assert.equal(surveyWaterDrops(map,{ledges:true}).drops.length,0);
});

test('natural upland seed is reproducible with a sizable upper and lower tier', async () => {
  const read=async path=>Uint8Array.from(await readFile(new URL('../public/'+path,import.meta.url))).buffer;
  const prepared=await loadV61Terrain(6701,read), map=createV61Review(6701,prepared);
  assert.deepEqual(createV61Review(6701,prepared),map);
  assert.ok(map.elevation.generation.composition.upland);
  const height=o=>sampleTerrainHeight(map,o.x+.5,o.z+.5);
  assert.ok(height(map.origins[0])-Math.min(...map.safeZones.map(height))>2);
  assert.equal(map.spawnCells.length,20);
  assert.ok(map.rendering.environmentalMotion);
});

test('V61 leaves the seed 10 natural descent a cascade on its existing wet surface', async () => {
  const read=async path=>Uint8Array.from(await readFile(new URL('../public/'+path,import.meta.url))).buffer;
  const map=createV61Review(10,await loadV61Terrain(10,read));
  const drop=map.rendering.waterDrops.drops[0];
  assert.equal(drop.kind,'cascade');
  const view=createWaterView(map);
  try {
    const mesh=view.picking[0];
    assert.ok(mesh.geometry.hasAttribute('waterfallSheet'));
    for(const p of drop.points.slice(drop.start,drop.base+1)){
      const ray=new Raycaster(new Vector3((p.x-map.width/2)*map.cellSize,p.level+2,
        (p.z-map.height/2)*map.cellSize),new Vector3(0,-1,0));
      assert.ok(ray.intersectObject(mesh).length);
    }
    const shader={uniforms:{},vertexShader:'#include <common>\n#include <begin_vertex>',fragmentShader:'#include <common>\n#include <color_fragment>'};
    mesh.material.onBeforeCompile(shader);
    view.animate(.8,false);
    assert.equal(shader.uniforms.waterDropSeconds.value,.8);
    assert.match(shader.vertexShader,/attribute float waterfallSheet/);
  } finally { view.dispose(); }
});

test('natural seed 1 keeps its short waterfall connected on the rendered channel', async () => {
  const read=async path=>Uint8Array.from(await readFile(new URL('../public/'+path,import.meta.url))).buffer;
  const map=createV61Review(1,await loadV61Terrain(1,read));
  const drop=map.rendering.waterDrops.drops.find(d=>d.kind==='waterfall');
  assert.ok(drop && drop.fall>1);
  const view=createWaterView(map);
  try {
    const mesh=view.picking[0], ribbon=mesh.geometry.getAttribute('waterfallSheet');
    assert.ok(ribbon.array.some(weight=>weight>.55));
    for(let i=drop.start;i<drop.base;i++){
      const a=drop.points[i], b=drop.points[i+1];
      for(const t of [.25,.5,.75]){
        const x=a.x+t*(b.x-a.x), z=a.z+t*(b.z-a.z);
        const ray=new Raycaster(new Vector3((x-map.width/2)*map.cellSize,a.level+2,
          (z-map.height/2)*map.cellSize),new Vector3(0,-1,0));
        assert.ok(ray.intersectObject(mesh).length);
        assert.ok(map.water.wetCells.includes(Math.floor(z)*map.width+Math.floor(x)));
      }
    }
  } finally { view.dispose(); }
});
