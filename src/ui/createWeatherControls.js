import { WIND_DIRECTIONS, WEATHER_LIMITS } from '../simulation/weather.js';

export function createWeatherControls(panel, doc, simulation, view, { hidden = false, onChange, vegetationMotion, weatherMotion, smoke, unifiedMotion = false } = {}) {
  const fieldset = panel.querySelector('#fire-weather');
  const indicator = doc.querySelector('#map-wind');
  if (!fieldset) return null;
  fieldset.hidden = hidden;
  if (indicator) indicator.hidden = hidden;
  if (hidden) return null;

  const direction = panel.querySelector('#wind-direction');
  const speed = panel.querySelector('#wind-speed');
  const temperature = panel.querySelector('#air-temperature');
  const speedValue = panel.querySelector('#wind-speed-value');
  const temperatureValue = panel.querySelector('#air-temperature-value');
  const north = doc.querySelector('#map-north-arrow');
  const arrow = doc.querySelector('#map-wind-arrow');
  const readout = doc.querySelector('#map-wind-readout');
  for (const [key,input] of [['speedKmh',speed],['temperatureC',temperature]]) {
    input.min = String(WEATHER_LIMITS[key].min);
    input.max = String(WEATHER_LIMITS[key].max);
  }
  let northAngle, windAngle;
  function syncCompass() {
    if (!view.mapDirectionAngles || !north || !arrow) return;
    const angles = view.mapDirectionAngles(WIND_DIRECTIONS[simulation.weather.direction]);
    const nextNorth = Math.round(angles.north), nextWind = Math.round(angles.wind);
    if (nextNorth !== northAngle) {
      northAngle = nextNorth;
      north.style.transform = `rotate(${northAngle}deg)`;
    }
    if (nextWind !== windAngle) {
      windAngle = nextWind;
      arrow.style.transform = `rotate(${windAngle}deg)`;
    }
  }
  function refresh() {
    const weather = simulation.weather;
    direction.value = weather.direction;
    speed.value = String(weather.speedKmh);
    temperature.value = String(weather.temperatureC);
    speedValue.textContent = `${weather.speedKmh} km/h`;
    temperatureValue.textContent = `${weather.temperatureC} °C`;
    speed.setAttribute('aria-valuetext',speedValue.textContent);
    temperature.setAttribute('aria-valuetext',temperatureValue.textContent);
    if (arrow) arrow.hidden = weather.speedKmh === 0;
    if (readout) readout.textContent = weather.speedKmh === 0
      ? 'Calm' : `Toward ${weather.direction} · ${weather.speedKmh} km/h`;
    syncCompass();
    syncMotionStatus();
  }
  function change() {
    const weather = simulation.setWeather({
      direction:direction.value, speedKmh:Number(speed.value), temperatureC:Number(temperature.value),
    });
    onChange?.(weather);
    refresh();
  }
  const motion = panel.querySelector('#vegetation-motion');
  if(motion){
    motion.closest('label').hidden=!vegetationMotion;
    motion.checked=vegetationMotion?.enabled??true;
  }
  const smokeSlider = panel.querySelector('#smoke-opacity');
  const smokeLabel = panel.querySelector('#smoke-opacity-control');
  const smokeValue = panel.querySelector('#smoke-opacity-value');
  if (smokeLabel) smokeLabel.hidden = !smoke;
  function changeSmoke() {
    const value = Number(smokeSlider.value) / 100;
    smokeValue.value = value === 1 ? 'Normal' : Math.round(value * 100) + '%';
    smokeSlider.setAttribute('aria-valuetext', smokeValue.value);
    view.setSmokeOpacity?.(value);
    smoke.change(value);
  }
  if (smoke && smokeSlider && smokeValue) {
    smokeSlider.value = smoke.opacity * 100;
    changeSmoke();
    smokeSlider.addEventListener('input', changeSmoke);
  }
  const lightweight = panel.querySelector('#weather-lightweight');
  const lightweightRow = panel.querySelector('#weather-lightweight-row');
  if (lightweightRow) lightweightRow.hidden = !smoke;
  const changeGraphics = () => {
    view.setLightweightGraphics?.(lightweight.checked);
    smoke.changeGraphics(lightweight.checked);
  };
  if (lightweight && smoke) {
    lightweight.checked = smoke.lightweight;
    changeGraphics();
    lightweight.addEventListener('change', changeGraphics);
  }

  const override = panel.querySelector('#weather-motion-override');
  const status = panel.querySelector('#weather-motion-status');
  const motionLabel = panel.querySelector('#environmental-motion-label');
  const overrideLabel = panel.querySelector('#environmental-motion-override-label');
  if (motionLabel) motionLabel.textContent = unifiedMotion ? 'Full environmental motion' : 'Animate vegetation';
  if (overrideLabel) overrideLabel.textContent = unifiedMotion
    ? 'Allow environmental motion for this session' : 'Allow full wind and fire motion for this session';
  if (override) override.checked = weatherMotion?.full ?? false;
  function syncMotionStatus() {
    const systemReduced = weatherMotion?.preference.matches ?? false;
    if (override) override.closest('label').hidden = !weatherMotion || !systemReduced;
    if (!status) return;
    const message = unifiedMotion
      ? (!motion?.checked ? 'Environmental motion is off. The simulation still runs.'
        : systemReduced && !override?.checked ? 'System reduced motion is on. Water, wind, flames and smoke hold still.' : '')
      : systemReduced && !override?.checked
      ? 'System reduced motion is on. Vegetation, flames and smoke hold still.'
      : weatherMotion && motion && !motion.checked ? 'Vegetation animation is off. Fire and smoke still animate.' : '';
    status.hidden = !message;
    status.textContent = message;
  }
  const changeMotion = () => {
    vegetationMotion?.onChange(motion.checked);
    syncMotionStatus();
  };
  const changeOverride = () => {
    weatherMotion?.onChange(override.checked);
    syncMotionStatus();
  };
  override?.addEventListener('change', changeOverride);
  weatherMotion?.preference.addEventListener?.('change', syncMotionStatus);
  syncMotionStatus();
  motion?.addEventListener('change',changeMotion);
  const events = [[direction,'change'],[speed,'input'],[temperature,'input']];
  for (const [input,event] of events) input.addEventListener(event,change);
  refresh();
  return {
    syncCompass,
    dispose() {
      motion?.removeEventListener('change',changeMotion);
      lightweight?.removeEventListener('change', changeGraphics);
      smokeSlider?.removeEventListener('input', changeSmoke);
      override?.removeEventListener('change', changeOverride);
      weatherMotion?.preference.removeEventListener?.('change',syncMotionStatus);
      for (const [input,event] of events) input.removeEventListener(event,change);
    },
  };
}
