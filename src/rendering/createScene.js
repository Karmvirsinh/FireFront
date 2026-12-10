import * as THREE from 'three';
import {applyLandscapePresentation,applyComparisonCamera} from './landscapePresentation.js';
import {configureLandscapeShadows,setLandscapeShadowFlags} from './landscapeShadows.js';
import { createCameraControls } from './createCameraControls.js';
import { createMapView } from './createMapView.js';
import { createGroundPicker } from './createGroundPicker.js';
import { createAgentView } from './createAgentView.js';
import { createKenneyAgentView } from './createKenneyAgentView.js';
import { createEndpointOverlay } from './endpointOverlay.js';
import { createAgentStatusMarkers } from './evacuationMarkers.js';
import { createLostMarkers } from './createLostMarkers.js';
import { createSurvivorBubbles } from '../ui/createSurvivorBubbles.js';
import { createViewportResize } from './createViewportResize.js';
import { getCameraBounds } from '../world/mapContract.js';
import { createAgentInspection } from './agentInspection.js';
import { createWoodlandSky } from './woodlandSky.js';
import { createWaterAnimationClock } from './waterMotion.js';
import { sampleTerrainHeight } from '../world/terrain.js';

// The camera's world-space right and up vectors give the screen orientation
// of a horizontal map vector. CSS angles increase toward screen-down.
export function screenWindAngle(matrix, [x,z]) {
  return Math.atan2(-(matrix[4]*x+matrix[6]*z),matrix[0]*x+matrix[2]*z) * 180/Math.PI;
}

export function createScene(canvas, map, onFrame = () => {}, agents = null, onRendered = () => {},
  { normalAnimation = false, benchmark = false,
    vegetationMotion = true, fullWeatherMotion = false, renderScale = 1, frameCap = 0,
    createRenderer = (options) => new THREE.WebGLRenderer(options) } = {}) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xdce8ef);

  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, Math.max(map.width,map.height)>64 ? Math.max(500, Math.hypot(map.width,map.height)*map.cellSize*20) : 500);
  camera.position.set(0, 40, 30);
  camera.lookAt(0, 0, 0);

  const renderer = createRenderer({ canvas, antialias: true });
  const comparison=new URLSearchParams(window.location?.search??'').has('comparison');
  const bounds=getCameraBounds(map);
  if (map.pathNetwork?.treadLines) {
    bounds.closeZoomFactor=.75;
    bounds.floorAt=(x,z)=>sampleTerrainHeight(map,x/map.cellSize+map.width/2,z/map.cellSize+map.height/2);
  }
  const toolbar = canvas.closest?.('.scene-column')?.querySelector('#camera-tools');
  const navigation = createCameraControls(camera, canvas, window, comparison?{...bounds,centerY:4}:bounds, toolbar);
  if(comparison){const frame=navigation.frameMap;navigation.frameMap=aspect=>{frame(aspect);applyComparisonCamera(camera,navigation.controls,canvas.parentElement.clientHeight);};}
  const mapView = createMapView(map);
  scene.add(mapView.group);
  const endpointOverlay = createEndpointOverlay(canvas, mapView.group, agents);
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const originalAgents = agents ? createAgentView(map, agents, { hideLost: !benchmark }) : null;
  const agentView = originalAgents && renderer.isWebGLRenderer
    ? createKenneyAgentView(map, agents, originalAgents, `${import.meta.env.BASE_URL}characters/kenney/`,
      { hideLost: !benchmark })
    : originalAgents;
  if (agentView) scene.add(agentView.group);
  const lostMarkers = agents && !benchmark ? createLostMarkers(map, agents,
    mapView.waterPicking?.filter(mesh => mesh.name === 'open-water')) : null;
  if (lostMarkers) scene.add(lostMarkers.group);
  const agentStatus = agents && !benchmark && map.rendering?.evacuationReadability
    ? createAgentStatusMarkers(canvas.ownerDocument, map, agents) : null;
  if (agentStatus) scene.add(agentStatus.group);
  const occluders = [mapView.ground];
  for (const camp of mapView.group.getObjectsByProperty('name', 'terrain-safe-camp')) {
    camp.traverse(node => { if (node.isMesh) occluders.push(node); });
  }
  const bubbles = agents && !benchmark && renderer.isWebGLRenderer && map.camps?.length
    ? createSurvivorBubbles(canvas, map, agents, camera, occluders, navigation.pointerInput) : null;

  const experience = !benchmark && map.rendering?.agentExperience;
  const inspection = experience && agents ? createAgentInspection(canvas,map,agents,camera,navigation.pointerInput,occluders,scene) : null;
  let shadowSetup=null, woodlandSky=null;
  if(map.generation?.settings?.terrainFirst){const sun=applyLandscapePresentation(renderer,scene);if(experience)woodlandSky=createWoodlandSky(map,scene,renderer,sun,canvas.ownerDocument.querySelector('#night-mode'));setLandscapeShadowFlags(mapView.group);if(agentView)setLandscapeShadowFlags(agentView.group);shadowSetup=configureLandscapeShadows(renderer,sun,map,{enabled:!comparison});}else{
  scene.add(new THREE.HemisphereLight(0xffffff, 0x526247, 2));
  const sunlight = new THREE.DirectionalLight(0xffffff, 3);
  sunlight.position.set(4, 8, 5);
  scene.add(sunlight);
  }

  const stopResizing = createViewportResize(canvas.parentElement, renderer, camera, navigation, window, ResizeObserver, () => renderScale);

  // The application owns simulation rules; rendering supplies elapsed wall time.
  let disposed = false, vegetationPaused = false, lastSimulationTime = 0, wasStarted = false;
  let weather, renderDeadline;
  const unifiedMotion = map.rendering?.environmentalMotion;
  const waterClock = unifiedMotion ? createWaterAnimationClock() : null;
  renderer.setAnimationLoop((time) => {
    if (disposed) return;
    navigation.update();
    onFrame(time);
    bubbles?.update(time);
    inspection?.update();
    const reducedMotion=motionPreference.matches && !normalAnimation;
    const weatherReducedMotion = reducedMotion && !(mapView.atmosphere && fullWeatherMotion);
    const environmentStill = weatherReducedMotion || Boolean(unifiedMotion && !vegetationMotion);
    const paused = vegetationPaused || canvas.ownerDocument.hidden;
    woodlandSky?.update(time / 1000, paused || environmentStill);
    const waterSeconds = waterClock?.advance(time / 1000, paused || environmentStill);
    mapView.animate(time / 1000, reducedMotion, waterSeconds, unifiedMotion ? environmentStill : reducedMotion, camera.position);
    mapView.vegetationWind?.advance(time / 1000,weather,{
      paused:vegetationPaused||canvas.ownerDocument.hidden,
      enabled:vegetationMotion&&!weatherReducedMotion,
    });
    mapView.atmosphere?.advance(time / 1000, weather, environmentStill, paused);
    if (frameCap) {
      const interval = 1000 / frameCap;
      if (renderDeadline === undefined || time - renderDeadline > interval * 2) renderDeadline = time;
      if (time + .20 < renderDeadline) return;
      renderDeadline += interval;
    }
    renderer.render(scene, camera);
    endpointOverlay?.draw(camera);
    onRendered(performance.now());
  });

  const pickCell = createGroundPicker(camera, canvas, map,map.elevation?.surface?mapView.ground:null,mapView.waterPicking);
  return {
    setInteractionEnabled(enabled) {
      navigation.setEnabled(enabled);
      vegetationPaused = !enabled;
      bubbles?.setEnabled(enabled);
      inspection?.setEnabled(enabled);
    },
    highlightEndpoints() { mapView.highlightEndpoints(performance.now() / 1000); },
    setVegetationMotionEnabled(enabled) { vegetationMotion = enabled; },
    setLightweightGraphics(enabled) {
      renderScale = enabled ? .75 : 1;
      frameCap = enabled ? 60 : 0;
      renderDeadline = undefined;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2) * renderScale);
    },
    setSmokeOpacity(value) { mapView.atmosphere?.setSmokeOpacity(value); },
    setFullWeatherMotion(enabled) { fullWeatherMotion = enabled; },
    mapDirectionAngles(direction) {
      camera.updateMatrixWorld();
      const matrix = camera.matrixWorld.elements;
      return { north:screenWindAngle(matrix,[0,-1]), wind:screenWindAngle(matrix,direction) };
    },
    performanceInfo() {
      const gl = renderer.getContext();
      const debug = gl.getExtension('WEBGL_debug_renderer_info');
      const rect = canvas.getBoundingClientRect();
      return {
        canvas: { cssWidth: rect.width, cssHeight: rect.height,
          bufferWidth: canvas.width, bufferHeight: canvas.height },
        cameraDefault: camera.position.distanceTo(navigation.controls.position0) < 1e-7
          && navigation.controls.target.distanceTo(navigation.controls.target0) < 1e-7
          && camera.zoom === navigation.controls.zoom0,
        renderScale, frameCap, gpuTimerSupported: Boolean(gl.getExtension('EXT_disjoint_timer_query_webgl2')),
        reducedMotion: motionPreference.matches && !normalAnimation,
        systemReducedMotion: motionPreference.matches, normalAnimationOverride: normalAnimation,
        graphics: { version: gl.getParameter(gl.VERSION),
          vendor: gl.getParameter(debug ? debug.UNMASKED_VENDOR_WEBGL : gl.VENDOR),
          renderer: gl.getParameter(debug ? debug.UNMASKED_RENDERER_WEBGL : gl.RENDERER),
          hardwareAcceleration: 'unknown; renderer string alone is not proof' },
      };
    },
    pickCell, pointerInput: navigation.pointerInput,
    syncFire(fire, seconds) {
      weather=fire.weather;
      if (seconds < lastSimulationTime || wasStarted && !fire.started) {
        waterClock?.reset();
        mapView.vegetationWind?.reset(weather);
        mapView.atmosphere?.reset(weather);
      }
      wasStarted = fire.started;
      lastSimulationTime=seconds;
      mapView.syncFire(fire, seconds);
      lostMarkers?.sync(fire.cells);
    },
    syncAgents() {
      agentView?.sync(motionPreference.matches && !normalAnimation);
      agentStatus?.sync();
      if (agents?.shelterStatus) mapView.syncShelters(agents.shelterStatus());
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      stopResizing();
      renderer.setAnimationLoop(null);
      navigation.dispose();
      pickCell.dispose();
      bubbles?.dispose();
      inspection?.dispose();
      woodlandSky?.dispose();
      lostMarkers?.dispose();
      endpointOverlay?.dispose();
      agentStatus?.dispose();
      mapView.dispose();
      agentView?.dispose();
      shadowSetup?.dispose();
      renderer.dispose();
    },
  };
}
