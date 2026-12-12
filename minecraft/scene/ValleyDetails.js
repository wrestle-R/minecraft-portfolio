import { arches, bridgeEnd, bridgeZ, cottages, elevation, noise, span, spruceSites, trackY, waterY } from "../data/valley.js";

const snow = "#edf6fc";
const timber = "#533832";
const slate = "#374150";
const glow = "#ffd48c";

function spruce(blocks, x, z, size) {
  const ground = elevation(x, z);
  const greens = ["#1d4543", "#245554", "#274345", "#24504b"];
  const green = greens[Math.floor(noise(x, z) * greens.length)];
  blocks.push([x, ground + size * .31, z + .5, .085 * size, .67 * size, .085 * size, timber]);
  for (let tier = 0; tier < 4; tier++) {
    const w = size * (.51 - .103 * tier);
    const y = ground + size * (.29 + tier * .196);
    const thick = size * .155;
    // Offset a few tips so neighbouring trees don't all have the same outline.
    if (z < 49 && tier < 3) {
      const side = noise(x + tier, z) > .5 ? 1 : -1;
      blocks.push([x + w * .36 * side, y - thick * .22, z + .5 - w * .28, w * .34, thick * .74, w * .35, green]);
      blocks.push([x + w * .36 * side, y + thick * .2, z + .5 - w * .28, w * .34, thick * .24, w * .35, snow]);
    }
    for (const [a, b] of [[1, .66], [.62, 1]]) {
      blocks.push([x, y, z + .5, w * a, thick, w * b, green]);
      blocks.push([x, y + thick * .57, z + .5, w * a * .94, thick * .33, w * b * .94, snow]);
    }
  }
  blocks.push([x, ground + size, z + .5, size * .067, size * .12, size * .067, snow]);
}

function cottage(blocks, lights, x, z, floor, scale) {
  function box(dx, y, dz, w, h, d, tint, lit = false) {
    (lit ? lights : blocks).push([x + dx * scale, floor + y * scale, z + dz * scale, w * scale, h * scale, d * scale, tint]);
  }
  box(0, .16, 0, 4.4, .32, 3.8, "#68717a");
  box(0, 1.3, 0, 4, 2.1, 3.6, "#935035");
  for (let i = 0; i < 6; i++) {
    box(0, .42 + i * .34, 0, 4.08, .065, 3.69, "#633528");
    const width = 4.9 - i * .8;
    box(0, 2.45 + i * .34, 0, Math.max(width - .9, .12), .35, 3.6, timber);
    for (const sign of [-1, 1]) {
      box(sign * (width / 2 - .24), 2.39 + i * .34, 0, .54, .34, 4.38, slate);
      box(sign * (width / 2 - .24), 2.63 + i * .34, 0, .56, .19, 4.42, snow);
    }
  }
  for (const sign of [-1, 1]) {
    box(sign * 1.82, 1.3, 0, .2, 2.1, 3.86, timber);
    for (const pane of [-.18, .18]) {
      box(sign * 1.14 + pane, 1.4, -1.86, .29, .73, .05, glow, true);
      box(sign * 2.05, 1.4, pane, .06, .73, .29, glow, true);
    }
    box(sign * 1.14, .97, -1.92, .95, .1, .22, snow);
  }
  box(0, 1.09, -1.88, .81, 1.58, .08, timber);
  box(0, 3, -1.815, .54, .59, .04, "#ffb562", true);
  box(1.25, 3.7, .88, .53, 1.75, .61, "#6d5046");
  box(1.25, 4.59, .88, .68, .18, .73, slate);
}

function lookout(blocks, lights) {
  // Short railings flank the view. Their posts sit beyond the walking limit.
  for (const side of [-1, 1]) {
    for (const [x, z] of [[5.5, 29.35], [7.5, 29.35], [9.2, 27.8], [9.2, 25.5]]) {
      const px = side * x;
      blocks.push([px, -5.45, z, .31, 1.14, .31, timber]);
      blocks.push([px, -4.88, z, .4, .12, .4, "#886042"]);
      if (x === 5.5 || z === 25.5) {
        blocks.push([px, -4.77, z, .38, .1, .38, slate]);
        lights.push([px, -4.56, z, .3, .32, .3, "#ffbf63"]);
        blocks.push([px, -4.36, z, .38, .09, .38, slate]);
        blocks.push([px, -4.27, z, .22, .12, .22, snow]);
        for (const dx of [-.14, .14]) for (const dz of [-.14, .14])
          blocks.push([px + dx, -4.56, z + dz, .038, .32, .038, slate]);
      } else blocks.push([px, -4.77, z, .41, .1, .41, snow]);
    }
    for (const y of [-5.44, -5.06]) {
      blocks.push([side * 6.5, y, 29.35, 2, .15, .15, "#815336"]);
      blocks.push([side * 9.2, y, 26.65, .15, .15, 2.3, "#815336"]);
    }
    blocks.push([side * 6.5, -4.96, 29.35, 2, .06, .155, snow]);
    blocks.push([side * 9.2, -4.96, 26.65, .155, .06, 2.3, snow]);
  }
}

function viaduct(blocks, lights) {
  const length = span * arches;
  const stone = "#536073";
  const trim = "#99abb7";
  const put = (x, y, z, w, h, d, tint) => blocks.push([x, trackY + y, bridgeZ + z, w, h, d, tint]);
  put(0, -.52, 0, length + 2, .85, 2, stone);
  put(0, -.16, 0, length + 2, .18, 2.28, snow);
  for (const side of [-1, 1]) put(0, -.04, side * .47, length + 2, .1, .1, slate);
  for (let i = 0; i <= arches; i++) {
    const x = i * span - bridgeEnd;
    put(x, -3.6, 0, 1.44, 5.6, 2.13, stone);
    put(x, -5.8, 0, 1.9, 1.1, 2.48, "#485461");
    put(x, -3.68, 0, 1.76, .24, 2.38, trim);
    for (let row = 0; row < 5; row++) {
      put(x, -1.25 - row * .5, -1.07, 1.45, .065, .06, "#475263");
    }
    put(x, .22, -.94, .15, .65, .15, slate);
    lights.push([x, trackY + .55, bridgeZ - .94, .22, .28, .22, glow]);
    for (const sign of [-1, 1]) {
      if ((i === 0 && sign < 0) || (i === arches && sign > 0)) continue;
      for (let step = 0; step < 6; step++) {
        const reach = (step + .5) / 6;
        const rise = 2.7 * (1 - Math.sqrt(1 - (1 - reach) ** 2));
        const dx = x + sign * (.72 + reach * (span / 2 - .72));
        put(dx, -.88 - rise / 2, 0, .47, rise + .12, 2, stone);
        put(dx, -1.05 - rise, 0, .47, .38, 2.14, trim);
      }
    }
  }
  for (const sign of [-1, 1]) {
    put(sign * (bridgeEnd + 1.55), 1.28, 0, 3.2, 3.25, 4, stone);
    put(sign * (bridgeEnd - .06), 1, 0, .06, 2.21, 2, "#151e29");
    put(sign * (bridgeEnd + 1.5), 2.96, 0, 3.4, .22, 4.22, snow);
  }
}

export function valleyDetails() {
  const blocks = [], lights = [];
  for (const site of spruceSites()) spruce(blocks, ...site);
  for (const site of cottages) cottage(blocks, lights, ...site);
  viaduct(blocks, lights);
  lookout(blocks, lights);
  for (let x = -10; x <= 10; x++) {
    const z = 33 + Math.floor(noise(x, 11) * 3);
    if (elevation(x, z) <= waterY) {
      blocks.push([x, waterY, z + .5, .8 + noise(3, x), .12, .6 + noise(x, 8), "#bbdce6"]);
    }
  }
  return { blocks, lights };
}

export function alpineTrain() {
  const blocks = [], lights = [];
  for (const x of [-5.2, 0, 5.2]) {
    blocks.push(
      [x, .27, 0, 4.8, .29, 1.19, "#232d39"],
      [x, .96, 0, 5, 1.18, 1.52, "#bb3224"],
      [x, .76, 0, 5.01, .115, 1.54, "#f9d49a"],
      [x, 1.57, 0, 5.04, .19, 1.58, slate],
      [x, 1.7, 0, 4.84, .1, 1.43, snow],
    );
    for (let i = -2; i <= 2; i++) {
      blocks.push([x + i * .91, 1.17, 0, .81, .62, 1.55, "#492a2c"]);
      lights.push([x + i * .91, 1.17, 0, .66, .47, 1.56, i === 1 ? "#efad60" : glow]);
    }
    for (const side of [-1, 1]) blocks.push([x + side * 1.54, .18, 0, .83, .34, 1.35, "#192029"]);
  }
  for (const sign of [-1, 1]) {
    blocks.push([sign * 7.74, 1.19, 0, .12, .53, 1.25, "#263443"]);
    for (const z of [-.46, .46]) lights.push([sign * 7.78, .6, z, .12, .18, .19, "#fff6c7"]);
  }
  return { blocks, lights };
}
