import { allowsPathEdge, isNavigable } from '../world/navigationPolicy.js';
import { terrainCellGradients } from '../world/terrain.js';

export const FLEXIBLE_SLOPE_DEGREES = 40;
const maxGradient = Math.tan(FLEXIBLE_SLOPE_DEGREES * Math.PI / 180) + 1e-8;
const routeTerrain = new Set(['route', 'start', 'safe', 'camp', 'bridge']);

export function createFlexibleGraph(map) {
  const network = map.cells.map((cell, index) => isNavigable(map, index)
    && (map.navigation?.mode === 'path-first' || routeTerrain.has(cell.terrain)));
  const ground = new Uint8Array(map.cells.length);
  const slopes = new Int8Array(map.cells.length);
  const brushCells = [];
  function slopePermitted(index) {
    if (!slopes[index]) slopes[index] = terrainCellGradients(map, index)
      .every(gradient => gradient <= maxGradient) ? 1 : -1;
    return slopes[index] === 1;
  }
  map.cells.forEach((cell, index) => {
    if (network[index]) return;
    const brush = cell.terrain === 'vegetation' && cell.fuelType === 'brush';
    const open = cell.walkable && (cell.terrain === 'clearing'
      || (cell.terrain === 'vegetation' && ['grass', 'none'].includes(cell.fuelType)));
    if ((!open && !brush) || !slopePermitted(index)) return;
    ground[index] = brush ? 2 : 1;
    if (brush) brushCells.push(index);
  });

  // A center-to-center ground edge crosses a shared boundary on the continuous
  // mesh. Bounding all touched triangle gradients on both sides bounds every
  // segment, including fine ledges a center-to-center height check would miss.
  // Decks use a separate surface; keep their original network entrances only.
  function allowsEdge(from, to) {
    if (Math.abs(from % map.width - to % map.width)
      + Math.abs(Math.floor(from / map.width) - Math.floor(to / map.width)) !== 1) return false;
    if (network[from] && network[to]) return allowsPathEdge(map, from, to);
    return map.cells[from].terrain !== 'bridge' && map.cells[to].terrain !== 'bridge'
      && slopePermitted(from) && slopePermitted(to);
  }
  function opensBrush(index, fireCells) {
    return ground[index] === 2 && fireCells[index].state === 'burned-cool' && fireCells[index].fuel === 0;
  }
  function withBrush(openBrush) {
    return {
      allowsCell: index => Boolean(network[index] || ground[index] === 1
        || (ground[index] === 2 && openBrush[index])),
      allowsEdge,
    };
  }
  return { brushCells, opensBrush, withBrush };
}
