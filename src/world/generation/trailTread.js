// Intersect a continuous alignment with the logical lattice. Each traversed
// cell gets one interior walking point. Adjacent points stay in their two
// cells, so the movement guard and the drawn tread describe the same route.
export function traceTread(points, width) {
  const runs = [];
  for (let n = 1; n < points.length; n++) {
    const a = points[n - 1], b = points[n], dx = b.x - a.x, dz = b.z - a.z;
    const cuts = [0, 1];
    for (const [from, delta] of [[a.x, dx], [a.z, dz]]) {
      for (let edge = Math.floor(Math.min(from, from + delta)) + 1; edge < Math.max(from, from + delta); edge++) {
        const t = (edge - from) / delta;
        if (t > 0 && t < 1) cuts.push(t);
      }
    }
    cuts.sort((a, b) => a - b);
    for (let i = 1; i < cuts.length; i++) {
      if (cuts[i] - cuts[i - 1] < 1e-8) continue;
      const t = (cuts[i] + cuts[i - 1]) / 2;
      const point = { x: a.x + dx * t, z: a.z + dz * t };
      const cell = Math.floor(point.z) * width + Math.floor(point.x);
      if (runs.at(-1)?.cell !== cell) runs.push({ cell, ...point });
    }
  }
  for (const [i, point] of [[0, points[0]], [runs.length - 1, points.at(-1)]]) {
    Object.assign(runs[i], point);
  }
  return runs;
}

export const treadEdgeKey = (a, b) => Math.min(a, b) + ':' + Math.max(a, b);

export function treadEdgeInterior(map, from, to) {
  const points = map.pathNetwork?.treadCurves?.[treadEdgeKey(from, to)];
  return from < to || !points ? points : points.slice().reverse();
}

export function* treadSegments(map, line) {
  for (let i = 1; i < line.length; i++) {
    const from = line[i - 1], to = line[i];
    let a = treadPoint(map, from);
    for (const b of [...(treadEdgeInterior(map, from, to) ?? []), treadPoint(map, to)]) {
      yield [a, b];
      a = b;
    }
  }
}

export function treadPoint(map, cell) {
  return map.pathNetwork?.treadPoints?.[cell]
    ?? { x: cell % map.width + .5, z: Math.floor(cell / map.width) + .5 };
}

// Attach building and camp approaches only after their footprints are
// approved. The final straight links use the same nodes the hiker targets.
export function completeTread(map, lines) {
  const treadPoints = {};
  const trailLines = lines.map(line => line.map(({cell,x,z}) => {
    treadPoints[cell] = {x,z};
    return cell;
  }));
  map.pathNetwork.treadPoints = treadPoints;
  for (const link of map.pathNetwork.attachments) {
    if (link.cells.length > 1) trailLines.push(link.cells);
  }
  map.pathNetwork.treadLines = trailLines;
}
