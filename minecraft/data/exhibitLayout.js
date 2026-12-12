import { journalPosition } from "./blogJournal.js";

export const interestsWallPosition = [5.9, 0, -10];
const deckHeight = 0.68;
export const turntablePosition = [0.53, deckHeight, 0.395];
export const turntableShelf = [
  [0.46, deckHeight - 0.09, 0.37, 2.76, 0.16, 0.89, "#865834"],
  ...[-0.55, 1.3].map(x => [x, deckHeight - 0.22, 0.27, 0.17, 0.19, 0.47, "#553522"]),
];
export const recordPosition = [turntablePosition[0] - 0.265, deckHeight + 0.339, turntablePosition[2]];
export const sleeveHeight = 1.97;
export const guitarPosition = [-1.13, 0.04, 0.92];
export const shoesPosition = [0.51, 0.009, 1.18];
export const footballStandPosition = [4.23, 0, -10.37];
export const footballStandBase = [0, 0.035, 0, 0.62, 0.07, 0.59, "#38342e"];
export const footballStandHeight = 0.27;

// The wall and lectern face the aisle, a quarter turn from their local axes.
function displayPoint([wallX, wallY, wallZ], [x, y, z]) {
  return [wallX - z, wallY + y, wallZ + x];
}

function displayBox(origin, block) {
  const [, , , width, height, depth] = block;
  return [...displayPoint(origin, block), depth, height, width];
}

export const recordSource = displayPoint(interestsWallPosition, recordPosition);

export const exhibitBoxes = [
  ...turntableShelf.map(block => displayBox(interestsWallPosition, block)),
  displayBox(interestsWallPosition, [turntablePosition[0], deckHeight + 0.18, 0.41, 1.91, 0.36, 0.95]),
  displayBox(interestsWallPosition, [turntablePosition[0], deckHeight + 0.59, -0.08, 1.88, 0.65, 0.24]),
  displayBox(interestsWallPosition, [guitarPosition[0] + 0.07, 0.61, guitarPosition[2] + 0.18, 0.9, 1.22, 0.43]),
  displayBox(interestsWallPosition, [guitarPosition[0] + 0.19, 1.67, guitarPosition[2] + 0.37, 0.33, 0.91, 0.36]),
  displayBox(interestsWallPosition, [shoesPosition[0] - 0.14, 0.19, shoesPosition[2] - 0.29, 0.83, 0.38, 0.54]),
  displayBox(interestsWallPosition, [shoesPosition[0] + 0.14, 0.19, shoesPosition[2] + 0.29, 0.9, 0.38, 0.38]),
  [footballStandPosition[0], footballStandHeight / 2, footballStandPosition[2], footballStandBase[3], footballStandHeight, footballStandBase[5]],
  displayBox(journalPosition, [0, 0.09, -0.08, 1.14, 0.18, 0.88]),
  displayBox(journalPosition, [0, 0.61, -0.22, 0.44, 0.86, 0.44]),
  displayBox(journalPosition, [0, 1.23, -0.04, 1.57, 0.48, 0.46]),
];

export function exhibitGapSquared(x, z, [centerX, , centerZ, width, , depth]) {
  const dx = Math.max(0, Math.abs(x - centerX) - width / 2);
  const dz = Math.max(0, Math.abs(z - centerZ) - depth / 2);
  return dx * dx + dz * dz;
}
