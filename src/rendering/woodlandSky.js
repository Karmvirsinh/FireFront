import { Color } from 'three';
import { createWoodlandBirds } from './woodlandBirds.js';


export function createWoodlandSky(map,scene,renderer,daySun,nightToggle) {
  const sky=scene.children.find(node=>node.isHemisphereLight);
  const day={background:scene.background.clone(),sky:sky.color.clone(),ground:sky.groundColor.clone(),
    sun:daySun.color.clone(),sunPower:daySun.intensity,skyPower:sky.intensity,exposure:renderer.toneMappingExposure};
  const apply=()=>{
    const dim=nightToggle.checked;
    scene.background.copy(dim?new Color(0x1d2b43):day.background);
    sky.color.copy(dim?new Color(0x8ca9e4):day.sky);
    sky.groundColor.copy(dim?new Color(0x46566f):day.ground);
    daySun.color.copy(dim?new Color(0xaac8fe):day.sun);
    sky.intensity=dim ? 1.05 : day.skyPower;
    daySun.intensity=dim ? 1.15 : day.sunPower;
    renderer.toneMappingExposure=dim ? 1.16 : day.exposure;
  };
  nightToggle.addEventListener('change',apply);
  apply();
  const birds=createWoodlandBirds(map,scene);
  return {
    update(now,paused){birds.update(now,paused,nightToggle.checked);},
    dispose(){nightToggle.removeEventListener('change',apply);birds.dispose();},
  };
}
