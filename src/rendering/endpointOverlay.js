import { Vector3 } from 'three';

export function createEndpointOverlay(canvas, group, agents) {
  const markers = group.getObjectsByProperty('name', 'evacuation-endpoint-marker');
  if (!markers.length) return null;
  const overlay = canvas.ownerDocument.createElement('canvas');
  const ctx = overlay.getContext('2d');
  if (!ctx) return null;
  overlay.className = 'endpoint-overlay';
  overlay.setAttribute('aria-hidden','true');
  canvas.after(overlay);
  for (const marker of markers) marker.traverse(part => part.layers.set(31));
  const screen = new Vector3();
  return {
    draw(camera) {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      const density = Math.min(2, canvas.ownerDocument.defaultView.devicePixelRatio || 1);
      const width = Math.round(w * density), height = Math.round(h * density);
      if (overlay.width !== width) overlay.width = width;
      if (overlay.height !== height) overlay.height = height;
      ctx.setTransform(density,0,0,density,0,0);
      ctx.clearRect(0,0,w,h);
      const pixels = h * camera.projectionMatrix.elements[5] / 2;
      const shelters = agents?.shelterStatus?.();
      for (const marker of markers) {
        screen.copy(marker.position).project(camera);
        if (screen.z < -1 || screen.z > 1) continue;
        const x = (1 + screen.x) * w / 2, y = (1 - screen.y) * h / 2;
        const sw = marker.scale.x * pixels, sh = marker.scale.y * pixels;
        const halo = marker.children[0];
        if (halo.visible && halo.material.opacity > 0) {
          ctx.globalAlpha = halo.material.opacity;
          ctx.drawImage(halo.material.map.image,x-sw*halo.scale.x/2,y-sh*halo.scale.y/2,sw*halo.scale.x,sh*halo.scale.y);
        }
        ctx.globalAlpha = 1;
        ctx.drawImage(marker.material.map.image,x-sw/2,y-sh/2,sw,sh);
        const shelter = shelters?.find(entry => entry.id === marker.userData.shelterId);
        if (shelter) {
          const text = shelter.occupants + '/' + shelter.capacity;
          ctx.font = 'bold 11px system-ui';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = '#183c36'; ctx.fillRect(x - 18,y + sh/2,36,15);
          ctx.fillStyle = '#fff5dc'; ctx.fillText(text,x,y + sh/2 + 7.5);
        }
      }
    },
    dispose() { overlay.remove(); },
  };
}
