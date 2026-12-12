import { snowbankZ } from "./clearing.js";

export const waterY = -8.8;
export const bridgeZ = 54;
export const trackY = -2.65;
export const span = 7;
export const arches = 5;
export const bridgeEnd = span * arches / 2;

// Stable detail across reloads, including at the seams between terrain and trees.
export function noise(x, z) {
  const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

// Three overlapping ranges with the lowest saddle behind the middle arch.
const peaks = [
  [-61, 35, 19, .9], [-49, 52, 14, 1.2], [-48, 75, 24, 1.05],
  [-31, 72, 12, .93], [-18, 81, 19, 1.26], [-9, 77, 14, .86],
  [7, 85, 12, .86], [20, 79, 20, 1.14], [30, 74, 16, 1.1],
  [46, 67, 21, 1.25], [55, 47, 15, .94], [66, 29, 23, 1.05],
];

export const cottages = [
  // x, z, floor, size
  [-13, 41, -5.5, 1], [-18, 44, -4, .8], [16, 45, -5, .88],
  [10, 66, -4, .72], [5, 67, -4, .62], [-12, 65, -4, .7],
];

export function elevation(x, z) {
  const side = Math.abs(x);
  // The existing model ends at z=30. Preserve its floor and the full walking area.
  if (side <= 9 && z < snowbankZ(Math.max(0, side - .5))) return -6;
  if (side <= 9 && z < 30) return -5.875 + Math.floor(noise(x, z) * 3) * .125;

  const ridge = Math.sin(x * .48 + z * .18) + Math.cos(z * .42 - x * .34);
  const texture = noise(x, z) - .5;
  let summit = -Infinity;
  for (const [cx, cz, height, steepness] of peaks) {
    const dx = x - cx, dz = z - cz;
    const distance = Math.max(Math.abs(dx), Math.abs(dz)) + .38 * Math.min(Math.abs(dx), Math.abs(dz));
    summit = Math.max(summit, height - distance * steepness);
  }
  summit += ridge * 1.45 + Math.sin(x * 1.4 + z * .47) * .92 + texture * 1.6;

  // Continue the sides of the cut stone ravine down to the bay.
  const bank = -6 + Math.min(14, (side - 10) * .93) - (z - 24) * .69;
  const shore = side - 9 - (z - 34) * .31;
  const foot = Math.max(bank, -8.6 + shore * .68, (z - 61) * .54 - 8.8);
  let h = Math.max(summit, Math.min(8, foot + ridge * .85 + texture));
  // Keep the water visible through the arches, with a gradual rise beyond.
  if (side < 24 && z >= 54) {
    const slope = (z - 61) * 1.46 + Math.max(0, side - 13) * 1.2;
    h = Math.min(h, waterY + slope + ridge * .65 + texture);
  }
  if (z >= 30 && z < 36 && side < 10) {
    h = Math.max(h, -6.1 - (z - 30) * .98 + Math.sin(x * .53) * .55 + texture * .5);
  }
  if (z < 30 && side >= 9) h = Math.max(-5.5, Math.min(-5.5 + (side - 10) * .52, h));
  if (z === 30 && side < 8) h = Math.min(-6.25, h);
  if (Math.abs(z - bridgeZ) < 4) {
    if (side >= bridgeEnd) h = Math.max(h, trackY + Math.min(6, (side - bridgeEnd) * 1.1));
    else h = Math.min(h, waterY - 1);
  }
  for (const [cx, cz, floor, scale] of cottages) {
    const gap = Math.max(Math.abs(cx - x), Math.abs(cz - z)) - Math.ceil(2.8 * scale);
    if (gap <= 0) return floor;
    h = Math.max(floor - gap * 1.25, Math.min(floor + gap * 1.88 + (gap > 1 ? ridge + texture : 0), h));
  }
  return Math.round(h * 2) / 2;
}

export function spruceSites() {
  const trees = [
    [-12, 28, 6.5], [14, 27, 7.6], [-12, 32, 4.2], [10, 34, 4.8],
    [14, 32, 6], [-9, 37, 3.8], [11, 32, 2.7], [-14, 27, 7],
  ];
  for (let z = 28; z <= 72; z += 3) {
    for (let x = -46; x < 47; x += 3) {
      const tx = x + Math.floor(noise(x, z) * 3);
      const tz = z + Math.floor(noise(z, x) * 3);
      const y = elevation(tx, tz);
      if (y <= waterY || y > 6 || Math.abs(tz - bridgeZ) <= 2) continue;
      if (tz < 40 && Math.abs(tx) < 15) continue;
      if (cottages.some(([cx, cz]) => Math.abs(cx - tx) < 4 && Math.abs(cz - tz) < 4)) continue;
      if (noise(tx, tz) < .29) continue;
      trees.push([tx, tz, 2.6 + 3.3 * noise(tx + 2, tz)]);
    }
  }
  return trees;
}
