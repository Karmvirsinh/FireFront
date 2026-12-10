import { seedStream } from '../world/generation/seed.js';
import { sampleTerrainHeight } from '../world/terrain.js';
import { trailCoverageAt } from './trailFinish.js';

const FUELS = new Set(['grass', 'brush', 'forest']);
export const leavesBurnRemains = cell => cell?.terrain === 'vegetation'
  && cell.surfaceCover !== 'mineral' && FUELS.has(cell.fuelType);

export function createVegetationBurnLayout(map, index, plant, tread) {
  const cell = map.cells[index];
  if (!leavesBurnRemains(cell)) return null;
  const x = index % map.width, z = Math.floor(index / map.width);
  const { gx = x + .5, gz = z + .5, family = cell.fuelType, model = 'ground' } = plant ?? {};
  const random = seedStream(map.generation?.seed ?? 0,
    `burn-remains:${index}:${gx.toFixed(4)}:${gz.toFixed(4)}:${model}`);
  const angle = (plant?.angle ?? 0) + random() * Math.PI * 2;
  const wood = [], ash = [], glow = [];
  const clear = (px, pz, radius) => px - radius >= x && px + radius <= x + 1
    && pz - radius >= z && pz + radius <= z + 1
    && [[0, 0], [radius, 0], [-radius, 0], [0, radius], [0, -radius]].every(([dx, dz]) =>
      trailCoverageAt(map, tread, px + dx, pz + dz) < .20);
  const world = (px, pz, lift) => [
    (px - map.width / 2) * map.cellSize, sampleTerrainHeight(map, px, pz) + lift,
    (pz - map.height / 2) * map.cellSize,
  ];
  function stem(atX, atZ, dir, reach, rise, radius, lift = 0) {
    if (!clear(atX, atZ, radius / map.cellSize)) return null;
    let extent = 0;
    for (let step = 1; step <= 8; step++) {
      const d = reach * step / 8;
      if (!clear(atX + Math.cos(dir) * d, atZ + Math.sin(dir) * d, radius / map.cellSize)) break;
      extent = d;
    }
    if (!rise && extent < .14) return null;
    const endX = atX + Math.cos(dir) * extent, endZ = atZ + Math.sin(dir) * extent;
    const a = world(atX, atZ, lift + (lift === 0 && rise > .08 ? -.009 : radius * .53));
    const b = world(endX, endZ, lift + rise + radius);
    wood.push({ a, b, radius, tone: random() });
    return [endX, endZ];
  }

  let fallen;
  if (plant && family === 'conifer') {
    const height = (.57 + random() * .58) * Math.min(1.25, plant.height / 2);
    const radius = .036 + random() * .021;
    const tip = stem(gx, gz, angle, .12, height, radius);
    if (tip) for (let n = 0; n < 3; n++) {
      // Narrow needle-tree snag with tiered side stubs and needle litter.
      stem(gx + (tip[0] - gx) * (.32 + .19 * n), gz + (tip[1] - gz) * (.32 + .19 * n),
        angle + n * 2.39, .18 + random() * .20, .035, .015, height * (.32 + .19 * n));
    }
    fallen = stem(gx, gz, angle + 2.5, .44 + random() * .21, 0, .018);
  } else if (plant && family === 'broadleaf') {
    const height = (.29 + random() * .37) * Math.min(1.26, plant.height / 1.7);
    const radius = .055 + random() * .025;
    const tip = stem(gx, gz, angle, .14, height, radius);
    if (tip) for (const direction of [-1, 1]) {
      stem(tip[0], tip[1], angle + direction * 1.16, .29 + random() * .17,
        .10 + random() * .22, radius * .50, height * .83);
    }
    fallen = stem(gx, gz, angle + Math.PI, .51 + random() * .30, 0, .032);
    if (fallen) stem(...fallen, angle + .85, .28, 0, .013);
  } else if (plant && family === 'brush') {
    const count = 2 + Math.floor(random() * 4);
    for (let n = 0; n < count; n++) {
      const dir = angle + n * 2.39996;
      stem(gx + Math.cos(dir) * .08, gz + Math.sin(dir) * .08, dir,
        .10 + random() * .14, .095 + random() * Math.min(.23, plant.height * .60), .012 + random() * .010);
    }
    fallen = stem(gx, gz, angle - .7, .39, 0, .011);
  }

  const spread = random(), grass = family === 'grass';
  const pockets = 1 + Math.floor(spread * (grass ? 4 : 5));
  const center = fallen ?? [gx + Math.cos(angle) * .16, gz + Math.sin(angle) * .16];
  function chip(target, px, pz, radius, yaw, height, tone) {
    // The shard's full footprint must stay in the burned owner's cell and
    // clear the rasterized curved tread, including its blended shoulder.
    if (clear(px, pz, radius)) target.push({
      position: world(px, pz, height), radius: radius * map.cellSize, yaw, tone,
    });
  }
  for (let n = 0; n < pockets; n++) {
    const dir = angle + n * 2.39996 + random() * .90;
    const distance = .04 + random() * (.12 + .44 * spread);
    const px = center[0] + Math.cos(dir) * distance, pz = center[1] + Math.sin(dir) * distance;
    const radius = (grass ? .029 : .049) + random() * (grass ? .035 : .062);
    chip(glow, px, pz, radius, dir, .013, random());
  }
  // Scorch detail is fine and flat for grass. Woody litter is coarser,
  // with elongated needles or broader jagged chips depending on the plant.
  const litter = (grass ? 3 : 4) + Math.floor(random() * 5);
  for (let n = 0; n < litter; n++) {
    const dir = angle + n * 2.39996, distance = .052 + random() * (.25 + spread * .22);
    const px = gx + Math.cos(dir) * distance, pz = gz + Math.sin(dir) * distance;
    const radius = (grass ? .033 : .064) + random() * (grass ? .038 : .056);
    chip(ash, px, pz, radius, dir, grass ? .009 : .013, random());
  }
  return { family, model, anchor: world(gx, gz, 0), wood, ash, glow };
}
