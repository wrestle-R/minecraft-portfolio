import { HOUSE } from "./layout.js";

// Floor footprints in house.glb, measured in world units.
export function footstepSurface(x, z) {
  const across = Math.abs(x);
  if (z >= HOUSE.stairEnd) return "snow";
  if (z >= 1 && across < 0.5) return "quartz";
  if (z >= HOUSE.stairStart) return "deepslate";
  if (z >= -28 && z < -27 && across < 3) return "wood";
  if (z >= -27 && z < 1) {
    if (across < 1) return "wood";
    if (across < 2) return "brick";
  }
  return "stone";
}

// Pitch and filter the recorded impacts to match each block's resonance.
export const stepSounds = {
  snow: { sample: "snow", pitch: 1, cutoff: 3400, volume: 0.27 },
  wood: { sample: "wood", pitch: 1, cutoff: 3400, volume: 0.42 },
  stone: { sample: "hard", pitch: 1, cutoff: 3400, volume: 0.42 },
  brick: { sample: "hard", pitch: 1.2, cutoff: 2200, volume: 0.39 },
  quartz: { sample: "hard", pitch: 1.55, cutoff: 6600, volume: 0.35 },
  deepslate: { sample: "hard", pitch: 0.73, cutoff: 1650, volume: 0.48 },
};
