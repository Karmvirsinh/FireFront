import * as THREE from 'three';
import { sampleAgentHeight } from '../agents/originEgress.js';

function badge(doc, kind, text, outlineOnly = false) {
  const endpoint = kind === 'origin' || kind === 'safe';
  const canvas = doc.createElement('canvas');
  canvas.width = endpoint ? 448 : 96;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  const [fill, edge] = {
    origin: ['#262f4a', '#e8d0a0'], safe: ['#183c36', '#bce5ce'],
    queue: ['#223855', '#dcecff'], trapped: ['#632f26', '#fff3cf'],
  }[kind];
  const path = points => {
    ctx.beginPath();
    points.forEach(([x,y], i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
  };
  ctx.fillStyle = fill;
  ctx.strokeStyle = outlineOnly ? (kind === 'safe' ? '#a6ffe4' : '#ffe087') : edge;
  ctx.lineWidth = outlineOnly ? 11 : 5;
  if (outlineOnly) ctx.setTransform(.945, 0, 0, .80, 12.3, 9.6);
  if (kind === 'safe') {
    path([[4,9],[444,9],[444,68],[423,88],[22,88],[4,68]]); ctx.closePath();
  } else if (kind === 'trapped') {
    path([[48,5],[91,80],[5,80]]); ctx.closePath();
  } else {
    ctx.beginPath();
    ctx.roundRect(4, 9, canvas.width-8, 78, kind === 'queue' ? 38 : 6);
  }
  if (!outlineOnly) ctx.fill();
  ctx.stroke();
  if (outlineOnly) return badgeMaterial(canvas);
  ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (kind === 'origin') {
    ctx.strokeRect(22,30,24,36);
    path([[38,48],[67,48],[58,38],[67,48],[58,58]]); ctx.stroke();
  } else if (kind === 'safe') {
    path([[23,29],[43,22],[63,29],[60,54],[43,70],[26,54]]); ctx.closePath(); ctx.stroke();
    path([[34,46],[41,53],[52,39]]); ctx.stroke();
  } else if (kind === 'queue') {
    path([[38,34],[38,62]]); ctx.stroke();
    path([[58,34],[58,62]]); ctx.stroke();
  } else {
    path([[48,34],[48,53]]); ctx.stroke();
    ctx.fillStyle=edge;ctx.beginPath();ctx.arc(48,65,3.5,0,Math.PI*2);ctx.fill();
  }
  if (endpoint) {
    ctx.fillStyle = '#fff5dc';
    ctx.font = 'bold 43px system-ui';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 83, 48, 337);
  }
  return badgeMaterial(canvas);
}

function badgeMaterial(canvas) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({ map: texture, sizeAttenuation: false, depthTest: false, depthWrite: false });
  return { texture, material };
}

export function createEndpointMarker(doc, kind, text, legacyWidth) {
  const art = badge(doc, kind, text);
  const sprite = new THREE.Sprite(art.material);
  sprite.name = 'evacuation-endpoint-marker';
  sprite.userData = { kind, text };
  sprite.scale.set(.157, .0337, 1);
  sprite.renderOrder = 7;
  const outline = badge(doc, kind, '', true);
  const highlight = new THREE.Sprite(outline.material);
  highlight.name = 'endpoint-outline-highlight';
  highlight.raycast = () => {};
  highlight.renderOrder = 6;
  highlight.scale.set(1.08, 1.37, 1);
  sprite.add(highlight);
  return {
    sprite,
    resources: [art.texture, art.material, outline.texture, outline.material],
    animate(seconds, started, reducedMotion, elapsedSinceTour, cameraPosition) {
      const distance = cameraPosition?.distanceTo(sprite.position) ?? 50;
      const width = endpointMarkerWidth(legacyWidth, distance, elapsedSinceTour, reducedMotion);
      sprite.scale.set(width, width * 96 / 448, 1);
      highlight.visible = !started;
      outline.material.opacity = endpointOutlineOpacity(seconds, started, reducedMotion);
    },
  };
}

export function endpointMarkerWidth(legacyWidth, distance, elapsedSinceTour, reducedMotion) {
  const large = .157;
  const compact = THREE.MathUtils.clamp(legacyWidth / Math.max(1, distance), .058, large);
  const focus = reducedMotion ? Number(elapsedSinceTour < 4)
    : 1 - THREE.MathUtils.smoothstep(elapsedSinceTour, 4, 4.55);
  return THREE.MathUtils.lerp(compact, large, focus);
}

export function endpointOutlineOpacity(seconds, started, reducedMotion) {
  if (started) return 0;
  return reducedMotion ? .82 : seconds % 1.4 < .44 ? 1 : 0;
}

export function agentCueKind(agent, queueing) {
  if (agent.campHidden) return '';
  if (agent.state === 'trapped') return 'trapped';
  return agent.state === 'evacuating' && queueing ? 'queue' : '';
}

export function createAgentStatusMarkers(doc, map, simulation) {
  const group = new THREE.Group();
  group.name = 'evacuation-status-markers';
  const queue = badge(doc,'queue'), trapped = badge(doc,'trapped');
  const markers = simulation.agents.map(() => {
    const sprite = new THREE.Sprite(queue.material);
    sprite.scale.set(.033,.033,1);
    sprite.renderOrder = 8;
    sprite.visible = false;
    group.add(sprite);
    return sprite;
  });
  return {
    group,
    sync() {
      for (const agent of simulation.agents) {
        const marker = markers[agent.id];
        const kind = agentCueKind(agent, simulation.crossingQueue?.(agent));
        marker.visible = Boolean(kind);
        if (!kind) continue;
        marker.material = kind === 'queue' ? queue.material : trapped.material;
        marker.position.set((agent.x - map.width / 2) * map.cellSize,
          sampleAgentHeight(map, agent, agent.x, agent.z) + .77,
          (agent.z - map.height / 2) * map.cellSize);
      }
    },
    dispose() {
      for (const art of [queue,trapped]) { art.texture.dispose(); art.material.dispose(); }
      group.clear();
    },
  };
}
