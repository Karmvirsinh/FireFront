import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { Raycaster, Vector3 } from 'three';
import { createV52Review, loadV46GaeaTerrain } from '../src/world/generation/createTreadReview.js';
import { createV54Review } from '../src/world/generation/createCascadeReview.js';
import { surveyWaterDrops } from '../src/world/generation/surveyWaterDrops.js';
import { createWaterView } from '../src/rendering/createWaterView.js';

test('controlled lip qualifies as a waterfall, and a nearby bridge keeps it quiet',()=>{
  const points=Array.from({length:17},(_,i)=>({x:3+i,z:10,level:i<8?1:.60,radius:1.35}));
  const map={width:24,height:24,cellSize:.5,
    water:{river:{axis:'x',direction:1,points},bridges:[]}};
  const {suitable,drops}=surveyWaterDrops(map);
  assert.equal(suitable,1);
  assert.equal(drops[0].kind,'waterfall');
  assert.equal(drops[0].fall,.4);
  map.water.bridges.push({cells:[10*map.width+10],banks:[]});
  assert.deepEqual(surveyWaterDrops(map),{suitable:0,drops:[]});
});

test('natural seed 10 animates only the existing water surface',async()=>{
  const read=async path=>Uint8Array.from(await readFile(new URL('../public/'+path,import.meta.url))).buffer;
  const data=await loadV46GaeaTerrain(10,read);
  const before=createV52Review(10,data);
  const after=createV54Review(10,data);
  const {waterDrops,...rendering}=after.rendering;
  assert.deepEqual({...after,rendering,generation:{...after.generation,version:before.generation.version}},before);
  assert.ok(waterDrops.drops.some(d=>d.kind==='cascade' && d.fall>.4));
  const oldView=createWaterView(before),newView=createWaterView(after);
  try{
    const oldMesh=oldView.picking[0],newMesh=newView.picking[0];
    assert.equal(oldView.picking.length,newView.picking.length);
    assert.equal(oldView.group.children.length,newView.group.children.length);
    for(const attribute of ['position','normal','color']){
      assert.deepEqual(oldMesh.geometry.getAttribute(attribute).array,newMesh.geometry.getAttribute(attribute).array);
    }
    for(const drop of waterDrops.drops){
      for(let i=1;i<drop.points.length;i++){
        const a=drop.points[i-1],b=drop.points[i];
        const origin=new Vector3(((a.x+b.x)/2-after.width/2)*after.cellSize,
          Math.max(a.level,b.level)+2,((a.z+b.z)/2-after.height/2)*after.cellSize);
        const ray=new Raycaster(origin,new Vector3(0,-1,0));
        assert.ok(ray.intersectObject(newMesh).length,'receiving water stays connected through the selected drop');
      }
    }
    const flow=newMesh.geometry.getAttribute('waterFlow');
    assert.equal(flow.count,newMesh.geometry.getAttribute('position').count);
    assert.ok(flow.array.every(Number.isFinite));
    assert.ok(flow.array.some((value,i)=>i%4===2&&value>.5));
    assert.ok(flow.array.some((value,i)=>i%4===3&&value>.1));
    const shader={uniforms:{},vertexShader:'#include <common>\n#include <begin_vertex>',
      fragmentShader:'#include <common>\n#include <color_fragment>'};
    newMesh.material.onBeforeCompile(shader);
    newView.animate(2,false);
    assert.equal(shader.uniforms.waterDropSeconds.value,2);
    newView.animate(3,true);
    assert.equal(shader.uniforms.waterDropSeconds.value,0);
  }finally{oldView.dispose();newView.dispose();}
});
