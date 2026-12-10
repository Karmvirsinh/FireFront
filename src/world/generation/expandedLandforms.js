import { seedStream } from './seed.js';

// World-space operators for the 72-unit map. The terrain evaluator, trail
// construction and hydrology are shared with the v31 profile.
export function createExpandedLandforms(seed, attempt, extent, stream) {
  const random = seedStream(seed, stream, attempt);
  const range = (min, max) => min + (max - min) * random();
  const angle = () => range(-Math.PI, Math.PI);
  const siteRange = extent / 2 - 13;
  const site = () => ({ x: range(-siteRange, siteRange), z: range(-siteRange, siteRange), angle: angle() });
  const localPoint = (p, u, v) => ({
    x: p.x + u * Math.cos(p.angle) - v * Math.sin(p.angle),
    z: p.z + u * Math.sin(p.angle) + v * Math.cos(p.angle),
  });
  // Keep the landscape character on retries, but vary its sites and form.
  const character = seedStream(seed, stream + ':character')();
  const emphasis = character < .34 ? 'rolling woodland' : character < .62 ? 'asymmetric basin' : 'ridge and shelf';
  const raised = [], basins = [];

  function hill(p, height, rx, rz) {
    raised.push({ ...p, type: 'hill', height, rx, rz, skew: range(-2.4, 2.4) });
  }

  function ridge(p, length, height, broadSide) {
    const width = range(2.5, 4.3);
    const spine = [], bend = range(-4.5, 4.5);
    const crest = range(.34, .65);
    const count = Math.floor(range(5, 8));
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const taper = t <= crest ? t / crest : (1 - t) / (1 - crest);
      spine.push({
        ...localPoint(p, (t - .5) * length, bend * Math.sin(t * Math.PI) + range(-1.1, 1.1)),
        y: height * Math.sin(taper * Math.PI / 2) * range(.90, 1.12),
      });
    }
    raised.push({ ...p, type: 'ridge', spine, leftWidth: broadSide ? width * 2 : width,
      rightWidth: broadSide ? width : width * range(1.5, 2.5), profile: range(1.65, 2.3) });
  }

  if (emphasis === 'ridge and shelf') {
    const axis = { x: range(-8, 8), z: range(-8, 8), angle: angle() };
    const side = random() < .5 ? -1 : 1;
    // Put the walkable shelf between the high ridge and a broader lowland.
    // Its outline is broken and slants toward a broad approach at one end.
    const shelf = { ...localPoint(axis, range(-4, 4), side * range(5, 9)), angle: axis.angle };
    const length = range(13, 19), width = range(4, 7);
    const points = [[-1,-.65],[-.56,-1],[.18,-.82],[.66,-1],[1,-.26],
      [.81,.70],[.39,1],[-.22,.72],[-.77,1],[-1,.34]].map(([u, v]) => {
      const point = localPoint(shelf, (u + range(-.10, .10)) * length, v * width * range(.78, 1.18));
      return [point.x, point.z];
    });
    raised.push({ ...shelf, type: 'tableland', points, height: range(1.8, 2.8),
      riser: range(3.8, 5.5), warp: range(.16, .35), shoulder: range(.95, 1.35),
      approach: { angle: random() < .5 ? 0 : Math.PI, width: range(4, 6), length: range(11, 16) } });
    ridge({ ...localPoint(axis, range(-7, 7), -side * range(5, 11)), angle: axis.angle + range(-.36, .36) },
      range(23, 43), range(4.1, 6.8), side > 0);
    if (random() < .48) ridge(site(), range(12, 27), range(1.9, 3.6), random() < .5);
    basins.push({ ...localPoint(axis, range(-9, 9), side * range(18, 24)), angle: axis.angle + range(-.22, .22),
      depth: range(.55, 1.25), rx: range(20, 29), rz: range(7, 12) });
    hill(site(), range(.8, 2), range(7, 12), range(4, 8));
  } else if (emphasis === 'asymmetric basin') {
    const bowl = { x: range(-11, 11), z: range(-11, 11), angle: angle() };
    basins.push({ ...bowl, depth: range(1.2, 2.3), rx: range(18, 25), rz: range(8, 13) });
    basins.push({ ...localPoint(bowl, range(6, 13), range(2, 7)), angle: bowl.angle + range(.3, .8),
      depth: range(.35, .75), rx: range(8, 14), rz: range(6, 10) });
    hill({ ...localPoint(bowl, range(-13, 4), range(-21, -15)), angle: bowl.angle },
      range(2.1, 3.8), range(12, 18), range(7, 11));
    hill({ ...localPoint(bowl, range(1, 13), range(11, 18)), angle: bowl.angle + range(.4, 1.1) },
      range(.9, 2.7), range(7, 14), range(6, 11));
    if (random() < .65) ridge(site(), range(14, 26), range(2.3, 4.4), random() < .5);
  } else {
    const count = Math.floor(range(3, 7));
    for (let i = 0; i < count; i++) hill(site(), range(.65, 2.55), range(8, 17), range(5, 12));
    basins.push({ ...site(), depth: range(.4, 1.1), rx: range(9, 16), rz: range(6, 10) });
  }
  return { version: 'expanded-landforms-v1', seed, attempt, emphasis, raised, basins, flats: [], cuts: [] };
}
