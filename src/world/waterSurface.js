import { riverSample } from './riverSurface.js';

export function basinSample(basin, x, z) {
  const dx = x - basin.x, dz = z - basin.z;
  const winding = (Math.atan2(dz, dx) + Math.PI * 2) % (Math.PI * 2);
  const position = winding * basin.radii.length / (Math.PI * 2);
  const i = Math.floor(position);
  const radius = basin.radii[i] + (basin.radii[(i + 1) % basin.radii.length] - basin.radii[i]) * (position - i);
  return { edge: Math.hypot(dx, dz) - radius, level: basin.level };
}

export function sampleWaterSurface(water, x, z) {
  let primary = samplePrimaryWater(water,x,z);
  if (water.tributary) {
    const branch = riverSample(water.tributary,x,z);
    // Keep the main water level inside its banks. Ease the tributary onto
    // that level at the mouth, where its own last samples are already level.
    if (branch.edge < primary.edge) {
      const blend = Math.max(0,Math.min(1,primary.edge / 1.4));
      primary = {...branch,level:primary.level+(branch.level-primary.level)*blend};
    }
  }
  if (water.oxbow) {
    const loop = riverSample(water.oxbow, x, z);
    if (loop.edge < primary.edge) primary = loop;
  }
  if (!water.secondaryBasin) return primary;
  const secondary = basinSample(water.secondaryBasin,x,z);
  return !primary || secondary.edge < primary.edge ? secondary : primary;
}

function samplePrimaryWater(water,x,z) {
  const river = water.river ? riverSample(water.river, x, z) : null;
  if (!water.basin?.radii) return river;
  const basin = basinSample(water.basin, x, z);
  if (!river) return basin;
  // The inlet is already level across the basin's entire axial extent.
  // Their union uses one water surface and keeps the lake at a constant level.
  return basin.edge<=0 ? {edge:Math.min(river.edge,basin.edge),level:basin.level}
    : {...river,edge:Math.min(river.edge,basin.edge)};
}

export function clipWaterPolygon(polygon, distance) {
  const result = [];
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i], b = polygon[(i + 1) % polygon.length];
    const da = distance(a), db = distance(b);
    if (da >= 0) result.push(a);
    if ((da >= 0) !== (db >= 0)) {
      const t = da / (da - db);
      result.push(a.map((value, j) => value + (b[j] - value) * t));
    }
  }
  return result;
}

// Reserve every logical cell whose area touches a visible fine-grid water
// triangle. The renderer uses this same sampled field and diagonal split.
export function rasterWaterFootprint(map, samples, bed) {
  const { width, height } = map.elevation.surface;
  const stride = width + 1, dx = map.width / width, dz = map.height / height;
  const wet = new Set();
  function reserve(triangle) {
    if (!triangle.some(point => point[2] > 0)) return;
    let shore = clipWaterPolygon(triangle, point => point[2]);
    if(bed)shore=clipWaterPolygon(shore,point=>point[3]);
    if(shore.length<3)return;
    const x0 = Math.max(0, Math.floor(Math.min(...shore.map(p => p[0]))));
    const x1 = Math.min(map.width - 1, Math.ceil(Math.max(...shore.map(p => p[0]))) - 1);
    const z0 = Math.max(0, Math.floor(Math.min(...shore.map(p => p[1]))));
    const z1 = Math.min(map.height - 1, Math.ceil(Math.max(...shore.map(p => p[1]))) - 1);
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      const index = z * map.width + x;
      if (wet.has(index)) continue;
      let shape = shore;
      for (const bounds of [[0, x, 1], [0, x + 1, -1], [1, z, 1], [1, z + 1, -1]]) {
        shape = clipWaterPolygon(shape, p => (p[bounds[0]] - bounds[1]) * bounds[2]);
      }
      const area = shape.reduce((sum, p, i) => {
        const q = shape[(i + 1) % shape.length];
        return sum + p[0] * q[1] - p[1] * q[0];
      }, 0);
      if (Math.abs(area) > 1e-10) wet.add(index);
    }
  }
  for (let z = 0; z < height; z++) for (let x = 0; x < width; x++) {
    const a = z * stride + x, b = a + stride;
    const ea = samples[a].edge, eb = samples[b].edge;
    const ec = samples[b + 1].edge, ed = samples[a + 1].edge;
    if (Math.min(ea, eb, ec, ed) >= 0) continue;
    const point=(x,z,i)=>[x*dx,z*dz,-samples[i].edge,bed?samples[i].level-bed[i]:0];
    const near=point(x,z,a),far=point(x,z+1,b);
    const opposite=point(x+1,z+1,b+1);
    reserve([near, far, opposite]);
    reserve([near, opposite, point(x+1,z,a+1)]);
  }
  return wet;
}
