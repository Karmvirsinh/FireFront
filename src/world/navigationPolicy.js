// Physical traversability is map data; the selected navigation policy is separate.
// Legacy/fixed fixtures have no mask and retain exactly their previous behavior.
export function isNavigable(map, index) {
  return Boolean(map.cells[index]?.walkable
    && (map.navigation?.mode !== 'path-first' || map.navigation.allowedCells[index]));
}

// Optional selected mountain tread links are explicit. A nearby switchback
// cell does not create a new edge just because the raster cells touch.
export function allowsPathEdge(map, from, to) {
  const links = map.navigation?.mountainLinks;
  return (!links?.[from] || links[from].includes(to)) && (!links?.[to] || links[to].includes(from));
}
