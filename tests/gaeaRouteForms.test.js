import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {createV46Review,loadV46GaeaTerrain} from '../src/world/generation/createTreadReview.js';
import {GAEA_ROUTE_CATALOG} from '../src/world/generation/gaeaTerrainFit.js';
import {validateTrailTerrain} from '../src/world/generation/trailTerrain.js';

test('V46 extends the shared selector and loads just the fitted export', async()=>{
  assert.equal(new Set(GAEA_ROUTE_CATALOG.map(form=>form.id)).size,21);
  const reads=[];
  const read=async path=>{
    reads.push(path);
    return Uint8Array.from(await readFile(new URL('../public/'+path,import.meta.url))).buffer;
  };
  const a=await loadV46GaeaTerrain(3,read);
  const b=await loadV46GaeaTerrain(3,read,[...GAEA_ROUTE_CATALOG].reverse());
  assert.deepEqual(a.selection,b.selection);
  assert.deepEqual(reads,['gaea-v46/diagonal-plateau.u16','gaea-v46/diagonal-plateau.u16']);
  const map=createV46Review(3,a);
  assert.equal(map.generation.gaeaFit.completed,'diagonal-plateau');
  assert.equal(map.spawnCells.length,20);
  validateTrailTerrain(map);
  const procedural=await loadV46GaeaTerrain(8,()=>assert.fail('Unexpected height read'));
  assert.equal(procedural.selection.reason,'procedural-by-design');
});
