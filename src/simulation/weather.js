const diagonal = Math.SQRT1_2;
// Map coordinates: east is +x, south is +z.
export const WIND_DIRECTIONS = Object.freeze({
  north: [0,-1], northeast: [diagonal,-diagonal], east: [1,0],
  southeast: [diagonal,diagonal], south: [0,1], southwest: [-diagonal,diagonal],
  west: [-1,0], northwest: [-diagonal,-diagonal],
});
export const WEATHER_LIMITS = Object.freeze({
  speedKmh: { min:0, max:40 },
  temperatureC: { min:0, max:40 },
});
export const DEFAULT_WEATHER = Object.freeze({ direction:'east', speedKmh:0, temperatureC:20 });

export function normalizeWeather(input, previous = DEFAULT_WEATHER) {
  const result = { ...previous };
  if (Object.hasOwn(WIND_DIRECTIONS,input.direction)) result.direction = input.direction;
  for (const key of ['speedKmh','temperatureC']) {
    if (!Number.isFinite(input[key])) continue;
    const { min, max } = WEATHER_LIMITS[key];
    result[key] = Math.max(min,Math.min(max,input[key]));
  }
  return Object.freeze(result);
}

export function exposureWeights({direction,speedKmh,temperatureC}) {
  const [x,z] = WIND_DIRECTIONS[direction];
  const strength = .65 * speedKmh / WEATHER_LIMITS.speedKmh.max;
  const heat = 1 + .02 * (temperatureC-DEFAULT_WEATHER.temperatureC);
  // Names denote where the burning source sits relative to the target.
  return {
    west: (1+strength*x)*heat, east: (1-strength*x)*heat,
    north: (1+strength*z)*heat, south: (1-strength*z)*heat,
  };
}
