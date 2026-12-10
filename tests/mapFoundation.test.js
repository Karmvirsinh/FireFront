import { sampleTerrainHeight, sampleTraversalHeight, terrainCellGradients } from '../src/world/terrain.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { Color, Matrix4, Vector3 } from 'three';
import { createFixedMap } from '../src/world/createFixedMap.js';
import { createFixedMapDefinition } from '../src/world/createFixedMapDefinition.js';
import { normalizeMap, getCameraBounds } from '../src/world/mapContract.js';
import { createEvacuationSimulation } from '../src/simulation/createEvacuationSimulation.js';
import { createScene } from '../src/rendering/createScene.js';
import { createApplication } from '../src/app/createApplication.js';
import { measureScenario } from '../scripts/measurePacing.js';
import { createGeneratedMapV12 as createGeneratedMap } from '../src/world/generation/createGeneratedMap.js';
import { createTerracedValley } from '../src/world/generation/createTerracedValley.js';
import { createGenerationControls } from '../src/ui/createGenerationControls.js';

function smallMap() {
  const map = { name: 'Synthetic test map', width: 12, height: 8, cellSize: 0.5,
    cells: Array.from({ length: 96 }, () => ({ terrain: 'route', fuelType: 'none', walkable: true })),
    start: { x: 1, z: 2 }, safeZone: { x: 10, z: 5 }, spawnCells: [25, 26, 37],
    rendering: { decorationBounds: { x0: 2, x1: 8, z0: 1, z1: 6 },
      labels: [{ text: 'START', x: 1, z: 1, width: 1.2 }, { text: 'SAFE', x: 10, z: 6, width: 1.2 }] },
  };
  for (const index of [0, 56]) map.cells[index] = { terrain: 'obstacle', fuelType: 'none', walkable: false };
  map.cells[53] = { terrain: 'vegetation', fuelType: 'grass', walkable: false };
  return map;
}

function emit(target, type, props = {}) {
  const event = new Event(type, { cancelable: true });
  Object.assign(event, props);
  target.dispatchEvent(event);
  return event;
}
class Element extends EventTarget {
  constructor() {
    super(); this.listeners = new Map(); this.style = {}; this.attributes = {}; this.textContent = '';
    const classes = new Set();
    this.classList = { add: (v) => classes.add(v), remove: (v) => classes.delete(v),
      toggle(v, on) { if (on) classes.add(v); else classes.delete(v); } };
  }
  addEventListener(type, callback, options) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type).add(callback); super.addEventListener(type, callback, options);
  }
  removeEventListener(type, callback, options) {
    this.listeners.get(type)?.delete(callback); super.removeEventListener(type, callback, options);
  }
  listenerCount() { return [...this.listeners.values()].reduce((n, set) => n + set.size, 0); }
  setAttribute(name, value) { this.attributes[name] = value; }
  setPointerCapture() {}
  releasePointerCapture() {}
  remove() { this.removed = true; }
}
function fixture(benchmark = false, onStateChange = () => {}) {
  const saved = { window: globalThis.window, document: globalThis.document, ResizeObserver: globalThis.ResizeObserver };
  const doc = new Element(); const host = new Element(); const canvas = new Element();
  const viewport = { clientWidth: 920, clientHeight: 555 };
  const nodes = Object.fromEntries(['place-ignition', 'start-fire', 'reset-simulation', 'fire-status', 'ignition-label',
    'count-waiting', 'count-evacuating', 'count-trapped', 'count-evacuated', 'count-lost',
    'map-summary', 'population-summary', 'population-detail', 'awareness-mode', 'awareness-note', 'planner-mode', 'planner-note'].map((name) => [name, new Element()]));
  const panel = { querySelector: (id) => nodes[id.slice(1)] };
  const exports = [];
  const fps = Object.assign(new Element(), { parentElement: { append: (...items) => exports.push(...items) } });
  doc.documentElement = new Element(); doc.hidden = false; doc.hasFocus = () => true;
  doc.querySelector = panel.querySelector;
  doc.createElement = () => Object.assign(new Element(), { getContext: () => ({ fillRect() {}, fillText() {} }) });
  Object.assign(host, { devicePixelRatio: 1, innerWidth: 1280, innerHeight: 720,
    navigator: { userAgent: 'fixture', platform: 'fixture' }, matchMedia: () => ({ matches: true }) });
  Object.assign(canvas, { ownerDocument: doc, parentElement: viewport, clientWidth: 920, clientHeight: 555,
    getRootNode: () => doc, getBoundingClientRect: () => ({ left: 31, top: 87,
      width: viewport.clientWidth, height: viewport.clientHeight }) });
  const observers = new Set();
  class Observer {
    constructor(callback) { this.callback = callback; }
    observe() { observers.add(this); }
    disconnect() { observers.delete(this); }
  }
  globalThis.window = host; globalThis.document = doc; globalThis.ResizeObserver = Observer;
  const loops = new Set(); const renderers = []; const events = [];
  let peakLoops = 0; let disposedResources = 0;
  function rendererFactory() {
    events.push('construct');
    // Every previous renderer must be disposed before a replacement is constructed.
    assert.ok(renderers.every((renderer) => renderer.disposed));
    const renderer = { disposed: false, loop: null, draws: 0, tracked: new Set(), released: new Set(),
      setPixelRatio(ratio) { this.ratio = ratio; },
      setSize(width, height) { canvas.width = width * this.ratio; canvas.height = height * this.ratio; },
      setAnimationLoop(callback) {
        loops.delete(this); this.loop = callback;
        if (callback) loops.add(this);
        peakLoops = Math.max(peakLoops, loops.size);
      },
      render(scene, camera) {
        this.scene = scene; this.camera = camera; this.draws += 1;
        scene.traverse((object) => {
          // Sprite quad geometry is shared by Three.js itself, not owned by a map session.
          for (const resource of [object, object.isSprite ? null : object.geometry, object.material, object.material?.map]) {
            if (resource?.addEventListener && !this.tracked.has(resource)) {
              this.tracked.add(resource); resource.addEventListener('dispose', () => { disposedResources += 1; this.released.add(resource); });
            }
          }
        });
      },
      getContext: () => ({ getExtension: () => null, getParameter: () => 'fixture' }),
      dispose() { assert.equal(this.loop, null); this.disposed = true; events.push('dispose'); },
    };
    renderers.push(renderer); return renderer;
  }
  let failNext = false;
  const app = createApplication({ canvas, panel, fpsElement: fps, initialMap: createFixedMapDefinition(),
    buildInfo: { productionBuild: false }, benchmark, doc, host, onStateChange }, {
    sceneFactory(...args) {
      if (failNext) { failNext = false; throw new Error('controlled renderer failure'); }
      args[5] = { ...args[5], createRenderer: rendererFactory };
      return createScene(...args);
    },
  });
  let time = 0;
  const tick = () => { time += 50; renderers.at(-1).loop?.(time); };
  tick();
  return { app, doc, host, canvas, viewport, nodes, observers, loops, renderers, events, exports, tick,
    get peakLoops() { return peakLoops; }, get disposedResources() { return disposedResources; },
    fail() { failNext = true; },
    close() { app.dispose(); Object.assign(globalThis, saved); },
  };
}

test('map contract validates explicit spawns/endpoints/cells and owns a reset-safe data snapshot', () => {
  const input = smallMap(); const map = normalizeMap(input);
  assert.equal(map.width, 12); assert.equal(map.height, 8);
  assert.equal(map.vegetationPatch, undefined); assert.equal(map.zones, undefined);
  input.cells[53].fuelType = 'none'; input.spawnCells[0] = 0;
  assert.equal(map.cells[53].fuelType, 'grass'); assert.equal(map.spawnCells[0], 25);
  const simulation = createEvacuationSimulation(map);
  assert.equal(simulation.agents.agents.length, 3);
  assert.deepEqual(simulation.agents.agents.map((a) => a.cell), [25, 26, 37]);
  simulation.select(53); simulation.start();
  for (let i = 0; i < 500; i += 1) simulation.advance(0.05);
  assert.equal(simulation.agents.counts().evacuated, 3);
  simulation.reset(); assert.equal(simulation.agents.counts().waiting, 3);
  assert.equal(map.cells[53].fuelType, 'grass');
  for (const change of [
    (m) => { m.width = 0; }, (m) => m.cells.pop(), (m) => { delete m.cells[1]; }, (m) => { m.start.x = -1; },
    (m) => { m.safeZone.z = 8; }, (m) => { m.spawnCells = []; },
    (m) => { m.spawnCells = [0]; }, (m) => { m.spawnCells = [1.5]; }, (m) => { m.spawnCells = new Array(3); },
    (m) => { m.cells[1].fuelType = 'unknown'; },
    (m) => { m.rendering.decorationBounds.x1 = 20; },
    (m) => { m.rendering.labels[0].width = -1; }, (m) => { m.rendering.labels = new Array(2); },
    (m) => { m.zones = { start: { x0: -1, x1: 2, z0: 0, z1: 3 } }; },
  ]) { const invalid = smallMap(); change(invalid); assert.throws(() => normalizeMap(invalid)); }
});

test('fixed adapter preserves authored cells, exact default spawns and both scenario timelines', () => {
  const raw = createFixedMap(); const adapted = createFixedMapDefinition();
  for (const key of Object.keys(raw)) assert.deepEqual(adapted[key], raw[key]);
  const old = createEvacuationSimulation(raw); const next = createEvacuationSimulation(adapted);
  assert.deepEqual(next.agents.agents, old.agents.agents);
  for (const ignition of [[32, 32], [32, 25]]) {
    const expected = measureScenario(createEvacuationSimulation(raw), raw, ignition);
    const actual = measureScenario(createEvacuationSimulation(adapted), adapted, ignition);
    assert.deepEqual(actual, expected);
    assert.equal(actual.evacuationComplete, ignition[1] === 32 ? 60.8 : 47.35);
  }
});

test('synthetic map metadata drives labels, decoration bounds, framing and offset picking across sizes', () => {
  const f = fixture();
  try {
    f.app.replaceMap(smallMap()); f.tick();
    assert.match(f.nodes['map-summary'].textContent, /12×8/);
    assert.match(f.nodes['population-summary'].textContent, /3 agents/);
    assert.equal(f.nodes['count-waiting'].textContent, '3');
    const renderer = f.renderers.at(-1);
    const labels = renderer.scene.children[0].children.filter((object) => object.isSprite);
    assert.deepEqual(labels.map((label) => label.userData.text), ['START', 'SAFE']);
    for (let i = 0; i < labels.length; i += 1) {
      const item = smallMap().rendering.labels[i];
      assert.deepEqual(labels[i].position.toArray(), [(item.x + 0.5 - 6) * 0.5, 0.35, (item.z + 0.5 - 4) * 0.5]);
    }
    const rocks = renderer.scene.children[0].children.find((object) => object.isInstancedMesh
      && object.material.color.getHex() === 0x687276);
    assert.equal(rocks.count, 1, 'out-of-bounds decorative rock at (0,0) is excluded');
    const bounds = getCameraBounds(f.app.current.map);
    assert.equal(bounds.worldWidth, 6); assert.equal(bounds.worldDepth, 4);
    for (const [width, height] of [[920, 555], [360, 640], [1280, 360]]) {
      f.viewport.clientWidth = width; f.viewport.clientHeight = height;
      f.canvas.clientWidth = width; f.canvas.clientHeight = height;
      for (const observer of f.observers) observer.callback();
      emit(f.host, 'keydown', { key: 'r' }); f.tick();
      const camera = renderer.camera; camera.updateMatrixWorld();
      for (const label of labels) {
        const point = label.position.clone().project(camera);
        assert.ok(Math.abs(point.x) < 1 && Math.abs(point.y) < 1, 'label fits default overview');
      }
      for (const index of [25, 70, 53]) {
        const point = new Vector3((index % 12 + 0.5 - 6) * 0.5, 0,
          (Math.floor(index / 12) + 0.5 - 4) * 0.5).project(camera);
        assert.ok(Math.abs(point.x) < 1 && Math.abs(point.y) < 1);
        assert.equal(f.app.current.view.pickCell(31 + (point.x + 1) * width / 2,
          87 + (1 - point.y) * height / 2), index);
      }
      assert.equal(camera.aspect, width / height);
    }
  } finally { f.close(); }
});

test('repeated real scene/control replacement releases loops, observers, GPU resources and UI bindings', () => {
  const f = fixture(true);
  try {
    for (let i = 0; i < 6; i += 1) {
      const old = f.app.current; const renderer = f.renderers.at(-1); const staleFrame = renderer.loop;
      const keyCount = f.host.listeners.get('keydown').size;
      const invalid = smallMap(); invalid.spawnCells = [0];
      assert.throws(() => f.app.replaceMap(invalid)); assert.equal(f.app.current, old);
      emit(f.canvas, 'pointerdown', { pointerId: 100 + i, pointerType: 'mouse',
        button: i % 2 === 0 ? 2 : 1, buttons: i % 2 === 0 ? 2 : 4, clientX: 400, clientY: 300 });
      f.app.replaceMap(i % 2 === 0 ? smallMap() : createFixedMapDefinition()); f.tick();
      assert.equal(renderer.disposed, true);
      const oldTime = old.simulation.time; const draws = renderer.draws;
      staleFrame(100000); assert.equal(old.simulation.time, oldTime); assert.equal(renderer.draws, draws);
      assert.equal(f.loops.size, 1); assert.equal(f.observers.size, 1);
      const people = f.renderers.at(-1).scene.getObjectsByProperty('name', 'human-agents');
      assert.equal(people.length, 1);
      assert.equal(people[0].getObjectByName('agent-jackets').count, f.app.current.map.spawnCells.length);
      assert.equal(f.host.listeners.get('keydown').size, keyCount);
      assert.equal(f.doc.listeners.get('visibilitychange').size, 3,
        'one FPS visibility handler and one each for legacy drags and primary map input');
      assert.equal(f.exports.filter((element) => !element.removed).length, 2);
      emit(f.host, 'keydown', { key: 'i' });
      assert.equal(f.nodes['place-ignition'].attributes['aria-pressed'], 'true', 'one shortcut handler, one toggle');
      emit(f.nodes['reset-simulation'], 'click');
      assert.equal(f.nodes['place-ignition'].attributes['aria-pressed'], 'false');
      assert.equal(f.nodes['count-waiting'].textContent, String(f.app.current.map.spawnCells.length));
    }
    assert.equal(f.peakLoops, 1); assert.ok(f.disposedResources > 100);
    for (const renderer of f.renderers.slice(0, -1)) {
      for (const resource of renderer.tracked) {
        if (resource.isBufferGeometry || resource.isMaterial || resource.isTexture || resource.isInstancedMesh) {
          assert.ok(renderer.released.has(resource), `tracked resource not disposed: ${resource.type} ${resource.name ?? ''}`);
        }
      }
    }
    assert.deepEqual(f.events.slice(0, 5), ['construct', 'dispose', 'construct', 'dispose', 'construct']);
    f.app.dispose(); f.app.dispose();
    assert.equal(f.loops.size, 0); assert.equal(f.observers.size, 0);
    assert.equal(f.canvas.listenerCount(), 0); assert.equal(f.host.listenerCount(), 0);
    assert.equal(f.doc.listenerCount(), 0);
    assert.equal(f.exports.filter((element) => !element.removed).length, 0);
    assert.equal(f.canvas.style.cursor, 'auto');
    assert.throws(() => f.app.replaceMap(smallMap()), /disposed/);
  } finally { f.close(); }
});

test('failed replacement construction leaves no old scene or half-active session and permits recovery', () => {
  const f = fixture();
  try {
    f.fail(); assert.throws(() => f.app.replaceMap(smallMap()), /controlled renderer failure/);
    assert.equal(f.app.current, null); assert.equal(f.loops.size, 0); assert.equal(f.observers.size, 0);
    assert.equal(f.canvas.listenerCount(), 0); assert.equal(f.host.listenerCount(), 0);
    assert.equal(f.doc.listenerCount(), 0);
    f.app.replaceMap(smallMap()); f.tick();
    assert.equal(f.loops.size, 1); assert.equal(f.app.current.simulation.agents.counts().waiting, 3);
  } finally { f.close(); }
});


test('camera-only R and simulation reset remain distinct after replacement', () => {
  const f = fixture();
  try {
    f.app.replaceMap(smallMap()); f.tick();
    const current = f.app.current;
    const camera = f.renderers.at(-1).camera;
    const overview = camera.position.clone();
    emit(f.canvas, 'wheel', { deltaY: -120, deltaMode: 0, clientX: 400, clientY: 300 });
    f.tick();
    const zoomed = camera.position.clone();
    assert.ok(zoomed.distanceTo(overview) > 0.01);
    current.simulation.select(53); emit(f.nodes['start-fire'], 'click'); f.tick(); f.tick();
    assert.equal(current.simulation.started, true);
    emit(f.nodes['reset-simulation'], 'click');
    assert.equal(current.simulation.started, false); assert.equal(current.simulation.selected, null);
    assert.equal(current.simulation.time, 0); assert.equal(current.simulation.agents.counts().waiting, 3);
    assert.ok(camera.position.distanceTo(zoomed) < 1e-9, 'simulation reset keeps the camera');
    current.simulation.select(53); emit(f.nodes['start-fire'], 'click'); f.tick(); f.tick();
    const time = current.simulation.time;
    emit(f.host, 'keydown', { key: 'r' });
    assert.ok(camera.position.distanceTo(overview) < 1e-9);
    assert.equal(current.simulation.started, true); assert.equal(current.simulation.selected, 53);
    assert.equal(current.simulation.time, time, 'R changes no simulation state');
  } finally { f.close(); }
});


test('off-center relevant regions remain valid default/reset targets within navigation limits', () => {
  const f = fixture();
  try {
    const map = { width: 40, height: 16, cellSize: 0.5,
      cells: Array.from({ length: 640 }, () => ({ terrain: 'obstacle', fuelType: 'none', walkable: false })),
      start: { x: 1, z: 2 }, safeZone: { x: 3, z: 4 }, spawnCells: [81] };
    map.cells[81].walkable = true; map.cells[163].walkable = true;
    f.app.replaceMap(map); f.tick();
    assert.equal(f.app.current.view.performanceInfo().cameraDefault, true);
    const renderer = f.renderers.at(-1);
    const overview = renderer.camera.position.clone();
    emit(f.canvas, 'wheel', { deltaY: 120, deltaMode: 0 }); f.tick();
    emit(f.host, 'keydown', { key: 'r' }); f.tick();
    assert.ok(renderer.camera.position.distanceTo(overview) < 1e-9);
    assert.equal(f.app.current.view.performanceInfo().cameraDefault, true);
  } finally { f.close(); }
});

test('terraced-valley zoom and orbit retain surface clearance, picking and the reset view', () => {
  const f=fixture();
  try {
    f.app.replaceMap(createTerracedValley(5));f.tick();
    const {map,view}=f.app.current,camera=f.renderers.at(-1).camera,overview=camera.position.clone();
    for(let n=0;n<60;n++)emit(f.canvas,'wheel',{deltaY:-120,deltaMode:0,clientX:480,clientY:350});
    f.tick();
    const zoomed=camera.position.clone();
    assert.ok(zoomed.distanceTo(overview)>55);
    for(let n=0;n<6;n++){
      const gesture={pointerId:1,pointerType:'mouse',button:1,buttons:4};
      emit(f.canvas,'pointerdown',{...gesture,clientX:480,clientY:350});
      emit(f.doc,'pointermove',{...gesture,clientX:580,clientY:300});
      emit(f.doc,'pointerup',gesture);
      f.tick();
      const surface=sampleTerrainHeight(map,camera.position.x/map.cellSize+map.width/2,
        camera.position.z/map.cellSize+map.height/2);
      assert.ok(camera.position.y>=surface+.7-1e-8);
    }
    assert.ok(camera.position.distanceTo(zoomed)>1);
    emit(f.host,'keydown',{key:'r'});f.tick();
    assert.ok(camera.position.distanceTo(overview)<1e-8);
    for(const i of [43,map.camps[0].entrance,map.water.bridges[0].cells[2]]){
      const x=i%map.width+.5,z=Math.floor(i/map.width)+.5;
      const p=new Vector3((x-map.width/2)*map.cellSize,sampleTraversalHeight(map,x,z),
        (z-map.height/2)*map.cellSize).project(camera);
      assert.equal(view.pickCell(31+(p.x+1)*f.viewport.clientWidth/2,87+(1-p.y)*f.viewport.clientHeight/2),i);
    }
  } finally { f.close(); }
});

test('generation form validates/retains failures, locks active runs, and repeatedly replaces/reset sessions without stale bindings', () => {
  let ui;
  const f = fixture(false, () => ui?.refresh());
  const form = new Element();
  const nodes = Object.fromEntries(['seed-input','generate-map','active-seed','generation-status'].map(id=>[id,new Element()]));
  form.querySelector = id=>nodes[id.slice(1)];
  let fail = false;
  ui = createGenerationControls(form, f.app, { generator(seed) {
    if(fail) throw new Error('controlled generation failure');
    return createGeneratedMap(seed);
  }});
  function submit(value) { nodes['seed-input'].value=value;emit(form,'submit');f.tick(); }
  try {
    const original=f.app.current;
    submit('1e3');assert.equal(f.app.current,original);assert.match(nodes['generation-status'].textContent,/Seed must/);
    fail=true;submit('7');assert.equal(f.app.current,original);assert.match(nodes['generation-status'].textContent,/retained/);fail=false;
    const keys=f.host.listeners.get('keydown').size;
    for(const seed of [0,7,42,2026,1,4294967295]) {
      submit(` 00${seed} `);
      assert.equal(nodes['seed-input'].value,String(seed));
      assert.equal(f.app.current.map.generation.seed,seed);assert.match(nodes['active-seed'].textContent,new RegExp(`Active seed ${seed}`));
      assert.equal(f.app.current.simulation.selected,null);assert.equal(f.nodes['count-waiting'].textContent,'20');
      assert.equal(f.loops.size,1);assert.equal(f.observers.size,1);assert.equal(f.host.listeners.get('keydown').size,keys);
      const current=f.app.current, camera=f.renderers.at(-1).camera;
      const foliage=f.renderers.at(-1).scene.children[0].children.filter(mesh=>mesh.userData.fuelDecoration
        || (mesh.isInstancedMesh && mesh.material.color.getHex()===0x687276));
      // Existing rendering must not decorate the generated bare network.
      for(const mesh of foliage) for(let slot=0;slot<mesh.count;slot++) {
        const position=new Vector3().setFromMatrixPosition(new Matrix4().fromArray(mesh.instanceMatrix.array,slot*16));
        const index=Math.floor(position.z/current.map.cellSize+current.map.height/2)*current.map.width+Math.floor(position.x/current.map.cellSize+current.map.width/2);
        assert.equal(current.map.navigation.allowedCells[index],false);
      }
      const tiles=f.renderers.at(-1).scene.getObjectByName('ground-tiles'), color=new Color();
      let blue=0,green=0;
      current.map.cells.forEach((cell,index)=>{
        tiles.getColorAt(index,color);const hex=color.getHex();
        if(hex===0x478ecb) blue++;if(hex===0x55b69b) green++;
        const exposed = ['terrain-structure-v3','terrain-routed-v4','simulator-composition-v1','simulator-composition-v2'].includes(current.map.elevation?.generation?.version)
          && terrainCellGradients(current.map,index)[0] > Math.tan(28*Math.PI/180);
        if(cell.terrain==='route') assert.equal(hex,0x806247);
        if(cell.terrain==='clearing'&&!exposed) assert.equal(hex,current.map.rendering.terrainColors.clearing);
        if(cell.fuelType==='grass'&&!exposed) assert.equal(hex,0x91aa59);
        if(['route','clearing','start','safe'].includes(cell.terrain)) assert.equal(current.simulation.eligible(index),false);
      });
      assert.equal(blue,1,'compact origin indicator, not a twenty-cell blue pad');assert.equal(green,1);
      const ignition=current.map.cells.findIndex(c=>c.fuelType!=='none');
      assert.equal(current.simulation.select(ignition),true);emit(f.nodes['start-fire'],'click');f.tick();
      assert.equal(nodes['generate-map'].disabled,true);assert.equal(nodes['seed-input'].disabled,true);
      submit('123');assert.equal(f.app.current,current,'active run cannot regenerate even through form submission');
      const view=camera.position.clone();emit(f.nodes['reset-simulation'],'click');f.tick();
      assert.equal(nodes['generate-map'].disabled,false);assert.equal(current.simulation.selected,null);
      assert.equal(current.simulation.agents.counts().waiting,20);assert.equal(current.simulation.time,0);
      assert.ok(camera.position.distanceTo(view)<1e-9);assert.equal(f.app.current.map.generation.seed,seed);
    }
    const oldMap=structuredClone(f.app.current.map);
    f.fail();submit('17');assert.deepEqual(f.app.current.map,oldMap,'restore previous usable map after renderer construction failure');
    assert.match(nodes['generation-status'].textContent,/retained/);assert.equal(f.loops.size,1);assert.equal(f.observers.size,1);
    ui.dispose();assert.equal(form.listenerCount(),0);f.app.dispose();
    assert.equal(f.canvas.listenerCount(),0);assert.equal(f.doc.listenerCount(),0);assert.equal(f.host.listenerCount(),0);
    assert.equal(f.loops.size,0);assert.equal(f.observers.size,0);
  } finally { ui.dispose();f.close(); }
});

test('fixed benchmark workload disables generation independently of input and submit events', () => {
  const f=fixture(), form=new Element();
  const nodes=Object.fromEntries(['seed-input','generate-map','active-seed','generation-status'].map(id=>[id,new Element()]));
  form.querySelector=id=>nodes[id.slice(1)];
  const ui=createGenerationControls(form,f.app,{lockedToFixture:true,generator(){assert.fail('benchmark must stay fixed');}});
  try {
    nodes['seed-input'].value='7';const current=f.app.current;emit(form,'submit');
    assert.equal(f.app.current,current);assert.equal(nodes['generate-map'].disabled,true);
    assert.match(nodes['generation-status'].textContent,/fixed benchmark/);
  } finally {ui.dispose();f.close();}
});


test('awareness setup preserves installed map/seed/camera/fire selection, locks in-run, resets memory and cleans listeners',()=>{
  const f=fixture();
  try {
    f.app.replaceMap(createGeneratedMap(7));f.tick();
    const current=f.app.current, map=current.map, renderer=f.renderers.at(-1), camera=renderer.camera;
    assert.equal(current.simulation.agents.awareness,'local');assert.equal(f.nodes['awareness-mode'].disabled,false);
    current.simulation.select(map.cells.map((cell,i)=>({cell,i,d:Math.hypot(i%map.width-map.start.x,Math.floor(i/map.width)-map.start.z)})).filter(p=>p.cell.fuelType!=='none').sort((a,b)=>a.d-b.d)[0].i);const selected=current.simulation.selected;
    camera.position.multiplyScalar(.9);const position=camera.position.clone();
    f.nodes['awareness-mode'].value='global';emit(f.nodes['awareness-mode'],'change');
    assert.equal(current.simulation.agents.awareness,'global');assert.equal(f.app.current,current);assert.equal(current.map,map);
    assert.equal(f.renderers.at(-1),renderer);assert.ok(camera.position.distanceTo(position)<1e-9);assert.equal(current.simulation.selected,selected);
    emit(f.nodes['start-fire'],'click');assert.equal(f.nodes['awareness-mode'].disabled,true);
    f.nodes['awareness-mode'].value='local';emit(f.nodes['awareness-mode'],'change');assert.equal(current.simulation.agents.awareness,'global');
    emit(f.nodes['reset-simulation'],'click');assert.equal(f.nodes['awareness-mode'].disabled,false);
    f.nodes['awareness-mode'].value='local';emit(f.nodes['awareness-mode'],'change');
    current.simulation.select(selected);emit(f.nodes['start-fire'],'click');f.tick();f.tick();
    assert.ok(current.simulation.agents.agents.some(a=>a.observed.some(Boolean)));
    emit(f.nodes['reset-simulation'],'click');assert.ok(current.simulation.agents.agents.every(a=>a.observed.every(v=>!v)));
    assert.equal(current.simulation.agents.awareness,'local');assert.equal(current.map.generation.seed,7);
    assert.ok(camera.position.distanceTo(position)<1e-9);
    f.app.replaceMap(createGeneratedMap(2026));assert.equal(f.app.current.simulation.agents.awareness,'local');
    assert.equal(f.nodes['awareness-mode'].listeners.get('change').size,1);
    f.app.replaceMap(createFixedMapDefinition());assert.equal(f.app.current.simulation.agents.awareness,'global');assert.equal(f.nodes['awareness-mode'].disabled,true);
    f.app.dispose();assert.equal(f.nodes['awareness-mode'].listenerCount(),0);
  } finally {f.close();}
});

test('benchmark forces explicit Global Awareness even if given a generated session',()=>{
  const f=fixture(true);
  try {f.app.replaceMap(createGeneratedMap(7));assert.equal(f.app.current.simulation.agents.awareness,'global');
    assert.equal(f.nodes['awareness-mode'].disabled,true);f.nodes['awareness-mode'].value='local';emit(f.nodes['awareness-mode'],'change');
    assert.equal(f.app.current.simulation.agents.awareness,'global');}
  finally{f.close();}
});


test('planner setup preserves scene, ignition and camera, locks/reset retains choice and replacement cleans listeners',()=>{
 const f=fixture();
 try{
  f.app.replaceMap(createGeneratedMap(0));f.tick();const current=f.app.current,camera=f.renderers.at(-1).camera;
  camera.position.multiplyScalar(.9);const position=camera.position.clone(),i=current.map.cells.findIndex(c=>c.fuelType!=='none');current.simulation.select(i);
  f.nodes['planner-mode'].value='dijkstra';emit(f.nodes['planner-mode'],'change');
  assert.equal(f.app.current,current);assert.equal(current.simulation.selected,i);assert.equal(current.simulation.agents.planner,'dijkstra');assert.ok(camera.position.distanceTo(position)<1e-9);
  emit(f.nodes['start-fire'],'click');assert.equal(f.nodes['planner-mode'].disabled,true);
  f.nodes['planner-mode'].value='astar';emit(f.nodes['planner-mode'],'change');assert.equal(current.simulation.agents.planner,'dijkstra');
  emit(f.nodes['reset-simulation'],'click');assert.equal(f.nodes['planner-mode'].disabled,false);assert.equal(f.nodes['planner-mode'].value,'dijkstra');
  f.app.replaceMap(createGeneratedMap(7));assert.equal(f.app.current.simulation.agents.planner,'dijkstra');assert.equal(f.nodes['planner-mode'].listeners.get('change').size,1);
  f.app.dispose();assert.equal(f.nodes['planner-mode'].listenerCount(),0);
 }finally{f.close();}
});
