import { BufferGeometry, Float32BufferAttribute, Color } from 'three';
import { createNoise2D } from 'simplex-noise';
import { seedStream } from '../world/generation/seed.js';
import { sampleTerrainHeight, terrainCellGradients } from '../world/terrain.js';

export function designateFieldCells(map) {
  const seed = map.generation.seed;
  const region = createNoise2D(seedStream(seed, 'v57 meadow regions'));
  const occupied = new Set([...(map.water?.wetCells ?? []),
    ...(map.camps?.flatMap(camp => [...camp.clearingCells, ...camp.setbackCells]) ?? [])]);
  const cells = [];
  const { width, height, cellSize } = map;
  for (let cell = 0; cell < map.cells.length; cell++) {
    if (map.cells[cell].fuelType !== 'grass' || occupied.has(cell) || map.navigation.allowedCells[cell]) continue;
    const col = cell % width, row = Math.floor(cell / width);
    const cover = region(col * .052, row * .052);
    if (cover < .22 || terrainCellGradients(map, cell).some(g => g > .66)) continue;
    let clearance = true;
    for (let dz = -2; dz <= 2 && clearance; dz++) for (let dx = -2; dx <= 2; dx++) {
      const x = col + dx, z = row + dz, index = z * width + x;
      if (x < 0 || x >= width || z < 0 || z >= height || map.navigation.allowedCells[index] ||
        occupied.has(index) || ['building', 'rock'].includes(map.cells[index].terrain)) { clearance = false; break; }
    }
    if (clearance) cells.push({cell, col, row, cover});
  }
  return cells;
}

export function createFieldLayout(map) {
  const seed = map.generation.seed;
  const plumes = createNoise2D(seedStream(seed, 'v57 meadow plumes'));
  const fields = [[], [], [], []];
  const {width, height, cellSize} = map;
  for (const {cell, col, row, cover} of designateFieldCells(map)) {
    const random = seedStream(seed, 'v57 blades ' + cell);
    function add(variant, gx, gz, wide, tall, angle) {
      fields[variant].push({
        cell, gx, gz, x: (gx - width / 2) * cellSize, z: (gz - height / 2) * cellSize,
        y: sampleTerrainHeight(map, gx, gz), scale: [wide, tall, wide], angle,
        tint: .87 + random() * .22,
      });
    }
    // A short, spread-out layer makes every eligible cell read as meadow.
    // Quarter-cell anchors keep the layer grounded on uneven terrain.
    for (let j = 0; j < 4; j++) {
      const gx = col + .25 + (j % 2) * .5 + (random() - .5) * .19;
      const gz = row + .25 + Math.floor(j / 2) * .5 + (random() - .5) * .19;
      add(3, gx, gz, .96 + random() * .15, .79 + random() * .44, random() * Math.PI * 2);
    }
    const seeding = plumes(col * .075, row * .075) > .34;
    for (let i = 0; i < (cover > .48 ? 3 : 2); i++) {
      const gx = col + random(), gz = row + random();
      const variant = seeding && random() < .22 ? 2 : Math.floor(random() * 2);
      add(variant, gx, gz, .89 + random() * .24, .75 + random() * .47 + cover * .24, random() * Math.PI * 2);
    }
  }
  return fields;
}

function buildPlant(make) {
  const positions = [], colors = [];
  const color = new Color();
  make((a, b, c, tint) => {
    color.setHex(tint);
    positions.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) colors.push(color.r, color.g, color.b);
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

export function makeTallGrass(variant, refined = false) {
  return buildPlant(triangle => {
    const forms = [
      {height:.36, arch:.082, width:.018, green:0x748637, tip:0xa4ad54},
      {height:.42, arch:.193, width:.025, green:0x67803b, tip:0x9dad55},
      {height:.51, arch:.103, width:.012, green:0x899847, tip:0xcfc48d},
      {height:.19, arch:.14, width:.034, green:0x78883d, tip:0x9b9e44},
    ];
    const form = forms[variant];
    if (refined && variant === 1) Object.assign(form, {width:.017, arch:.185, tip:0x8da048});
    if (refined && variant === 3) Object.assign(form, {width:.021, arch:.151, tip:0x92994a});
    for (let blade = 0; blade < (variant === 2 ? 3 : refined && variant === 3 ? 8 : 6); blade++) {
      const theta = blade * 2.4 + variant;
      const dx = Math.cos(theta), dz = Math.sin(theta);
      const h = form.height * (.72 + ((blade * 7 + variant) % 5) * .08);
      const w = form.width;
      const x = dx * .043, z = dz * .043;
      const point = (reach, y, across) => [x + dx * reach - dz * across, y, z + dz * reach + dx * across];
      const left = point(0, 0, w), right = point(0, 0, -w);
      const midHeight = h * (variant === 1 ? .9 : .65);
      const midReach = form.arch * .28;
      const edge = point(midReach, midHeight, w * .7), middle = point(midReach, midHeight, -w * .7);
      const tip = point(form.arch, h, 0);
      triangle(left, right, middle, form.green);
      triangle(left, middle, edge, form.green);
      triangle(edge, middle, tip, variant === 2 ? form.green : form.tip);
      if (variant === 2) {
        const plume = point(form.arch + .022, h + .093, 0);
        const leftFluff = point(form.arch, h + .036, .021), rightFluff = point(form.arch, h + .036, -.021);
        triangle(tip, rightFluff, leftFluff, 0xc2ae75);
        triangle(leftFluff, rightFluff, plume, form.tip);
      }
    }
  });
}

export function makeShrub(variant) {
  return buildPlant(triangle => {
    const lobes = [3, 5, 7][variant];
    for (let i = 0; i < lobes; i++) {
      const angle = 2.4 * i;
      const spread = [.084, .119, .13][variant] * (i ? 1 : 0);
      const x = Math.cos(angle) * spread, z = Math.sin(angle) * spread;
      const height = [.32, .225, .165][variant] * (i ? .68 + (i % 3) * .11 : 1);
      const radius = [.095, .077, .055][variant];
      for (let j = 0; j < 5; j++) {
        const ring = k => [x + Math.cos(k * Math.PI * .4) * radius, height * .57, z + Math.sin(k * Math.PI * .4) * radius];
        triangle(ring(j), [x + .015, height, z], ring(j + 1), j % 2 ? 0x739348 : 0x567636);
        triangle(ring(j + 1), [x * .47, 0, z * .47], ring(j), 0x496333);
      }
    }
  });
}


// Small overlapping folded leaves replace the solid hull while staying in
// the original shrub footprint. Angled branches give each form a silhouette.
export function makeLeafShrub(variant) {
  return buildPlant(triangle => {
    const form = [
      {branches:7, height:.32, spread:.16, width:.026, color:0x688b42},
      {branches:9, height:.24, spread:.185, width:.033, color:0x537c3a},
      {branches:8, height:.17, spread:.175, width:.024, color:0x77954a},
    ][variant];
    for (let branch = 0; branch < form.branches; branch++) {
      const angle = branch * 2.4 + variant, dx = Math.cos(angle), dz = Math.sin(angle);
      const tall = form.height * (.68 + (branch % 4) * .105);
      const reach = form.spread * (.58 + (branch % 3) * .16);
      const point = (distance, y, side) => [dx * distance - dz * side, y, dz * distance + dx * side];
      triangle(point(0,0,-.007), point(0,0,.007), point(reach,tall,0), 0x605837);
      for (let leaf = 0; leaf < 5; leaf++) {
        const t = .18 + leaf * .16, side = leaf % 2 ? 1 : -1;
        const x = reach * t, y = tall * t;
        const root = point(x,y,0), tip = point(x + .055,y + .029,form.width * side * 1.45);
        const ridge = point(x + .025,y + .028,form.width * side);
        const edge1 = point(x + .008,y + .015,form.width * side * 1.56);
        const edge2 = point(x + .054,y + .02,form.width * side * .36);
        triangle(root,edge1,ridge,form.color);
        triangle(edge1,tip,ridge,0x78964c);
        triangle(tip,edge2,ridge,form.color);
        triangle(edge2,root,ridge,0x4b692f);
      }
    }
  });
}
