import { Body, Equator, Horizon, Illumination, Observer } from "astronomy-engine";
import { Color } from "three";

// A fixed reference for every visitor. From spawn the camera looks south (-Z),
// so the Sun rises on the left (-X) and sets on the right (+X).
export const observer = new Observer(12.97, 77.59, 0);
const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
const radians = Math.PI / 180;

const twilight = [
  { altitude: -18, sky: "#0c1732", horizon: "#34425e", fog: "#29384f", sun: "#adc5f4", sunPower: 0, ambient: 0.63, lampPower: 65, glow: 0.55 },
  { altitude: -8, sky: "#243458", horizon: "#645675", fog: "#56516d", sun: "#b0c7f4", sunPower: 0, ambient: 0.72, lampPower: 58, glow: 0.49 },
  { altitude: -2, sky: "#4c608d", horizon: "#b98886", fog: "#8c859b", sun: "#ffae7d", sunPower: 0, ambient: 0.93, lampPower: 46, glow: 0.42 },
  { altitude: 7, sky: "#6990b9", horizon: "#e9bfa4", fog: "#b3a9b0", sun: "#ffbf84", sunPower: 1.35, ambient: 1.17, lampPower: 32, glow: 0.3 },
  { altitude: 28, sky: "#6fa3ce", horizon: "#d9e7ec", fog: "#cad9e4", sun: "#ffe7bb", sunPower: 2.25, ambient: 1.47, lampPower: 21, glow: 0.22 },
  { altitude: 90, sky: "#689ed0", horizon: "#d7e7ef", fog: "#d3dfe7", sun: "#fff3df", sunPower: 2.55, ambient: 1.63, lampPower: 16, glow: 0.16 },
];
const colors = ["sky", "horizon", "fog", "sun"];
const levels = ["sunPower", "ambient", "lampPower", "glow"];
const bearings = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];

function positionOf(body, date) {
  const { ra, dec } = Equator(body, date, observer, true, true);
  const { altitude, azimuth } = Horizon(date, observer, ra, dec, "normal");
  const vertical = altitude * radians;
  const bearing = azimuth * radians;
  const ground = Math.cos(vertical);
  return {
    altitude,
    azimuth,
    bearing: bearings[Math.round(azimuth / 45) % 8],
    direction: [-ground * Math.sin(bearing), Math.sin(vertical), ground * Math.cos(bearing)],
  };
}

function blendSky(altitude) {
  const upper = Math.max(1, twilight.findIndex(stop => stop.altitude >= altitude));
  const from = twilight[upper - 1], to = twilight[upper];
  const mix = Math.min(1, Math.max(0, (altitude - from.altitude) / (to.altitude - from.altitude)));
  const preset = {};
  for (const key of colors) preset[key] = new Color(from[key]).lerp(new Color(to[key]), mix);
  for (const key of levels) preset[key] = from[key] + (to[key] - from[key]) * mix;
  const light = Math.min(1, Math.max(0, (altitude + 9) / 30));
  preset.ambientSky = new Color("#90acd7").lerp(new Color("#dbe8f3"), light);
  preset.ground = new Color("#434b67").lerp(new Color("#9b9690"), light);
  preset.cloud = new Color("#53617a").lerp(new Color("#f4f3e9"), light);
  return preset;
}

export function skyAt(date) {
  const sun = positionOf(Body.Sun, date);
  const moon = positionOf(Body.Moon, date);
  const illumination = Illumination(Body.Moon, date, observer);
  moon.phaseAngle = illumination.phase_angle * radians;
  const period = sun.altitude < -9 ? "night" : sun.altitude < 12 ? sun.azimuth < 180 ? "dawn" : "dusk" : "day";
  return {
    date,
    sun,
    moon,
    period,
    time: clock.format(date),
    starlight: Math.min(1, Math.max(0, (-sun.altitude - 5) / 13)),
    preset: blendSky(sun.altitude),
  };
}
