import { BufferGeometry, Color, Float32BufferAttribute } from "three";
import { elevation, noise, waterY } from "../data/valley.js";

// Emit only the visible tops and risers. A tall cliff costs the same as a snow step.
export function valleyTerrain() {
  const positions = [], colors = [], indices = [];
  const palette = new Map();
  function pigment(tint) {
    if (!palette.has(tint)) palette.set(tint, new Color(tint));
    return palette.get(tint);
  }
  function face(a, b, c, d, tint, brightness) {
    const i = positions.length / 3;
    positions.push(...a, ...b, ...c, ...d);
    const { r, g, b: blue } = pigment(tint);
    for (let n = 0; n < 4; n++) colors.push(r * brightness, g * brightness, blue * brightness);
    indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }

  const rows = Array.from({ length: 69 }, (_, j) =>
    Array.from({ length: 139 }, (_, i) => elevation(i - 69, j + 23)));
  for (let j = 1; j < rows.length - 1; j++) {
    for (let i = 1; i < rows[j].length - 1; i++) {
      const x = i - 69, z = j + 23, y = rows[j][i];
      if (y <= waterY || (z < 30 && y === -6)) continue;
      const l = x - .5, r = x + .5;
      const light = .82 + .18 * noise(x, z);
      const ice = y > 9 + Math.sin(x * .39 + z) * 2;
      const snow = ice ? "#f0f8ff" : "#dfeaf0";
      const stone = y > 3 ? "#60728b" : "#66717a";
      const shade = Math.max(rows[j][i - 1], rows[j][i + 1], rows[j + 1][i]) > y + 1;
      face([l,y,z], [l,y,z+1], [r,y,z+1], [r,y,z], snow, light * (shade ? .67 : 1));
      function wall(ax, az, bx, bz, bottom, sideLight) {
        if (bottom >= y) return;
        const base = Math.max(bottom, waterY - .25);
        const cap = Math.max(base, y - (ice ? 1.4 : .28));
        const tint = light * sideLight;
        if (cap > base) face([ax,base,az], [ax,cap,az], [bx,cap,bz], [bx,base,bz], stone, tint);
        face([ax,cap,az], [ax,y,az], [bx,y,bz], [bx,cap,bz], "#c6d8e5", tint);
      }
      // No camera can get behind the far bank or outside the clearing.
      wall(l, z, r, z, rows[j - 1][i], .84);
      if (z < 30) wall(r, z + 1, l, z + 1, rows[j + 1][i], .81);
      if (x < 9) wall(r, z, r, z + 1, rows[j][i + 1], .96);
      if (x > -9) wall(l, z + 1, l, z, rows[j][i - 1], .65);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
