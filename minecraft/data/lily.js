// Petal curvature adapted from Kenzamn/lily. See lily-source.md.
// Solid surfaces, plant structure and material colors are generated locally.
export function createLily() {
  const TAU = Math.PI * 2;

  let _s = 20261110;
  function rand() { _s = (_s * 1664525 + 1013904223) >>> 0; return _s / 4294967296; }
  const rnd = (a, b) => a + rand() * (b - a);
  const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
  const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  function frame(center, axis) {
    const Z = norm(axis);
    let X = cross([0, 1, 0], Z); if (Math.hypot(...X) < 1e-3) X = [1, 0, 0]; X = norm(X);
    const Y = cross(Z, X);
    return {
      pt: p => [center[0] + X[0] * p[0] + Y[0] * p[1] + Z[0] * p[2], center[1] + X[1] * p[0] + Y[1] * p[1] + Z[1] * p[2], center[2] + X[2] * p[0] + Y[2] * p[1] + Z[2] * p[2]],
      dir: p => [X[0] * p[0] + Y[0] * p[1] + Z[0] * p[2], X[1] * p[0] + Y[1] * p[1] + Z[1] * p[2], X[2] * p[0] + Y[2] * p[1] + Z[2] * p[2]],
    };
  }

  function petalSurface(o) {
    const N = 140, R = new Float32Array(N + 1), Zt = new Float32Array(N + 1), PH = new Float32Array(N + 1);
    let r = 0.03 * o.L, z = 0;
    for (let i = 0; i <= N; i++) {
      const u = i / N, ph = o.phi0 + o.a1 * u + o.a2 * u * u * u;
      R[i] = r; Zt[i] = z; PH[i] = ph;
      r += Math.sin(ph) * o.L / N; z += Math.cos(ph) * o.L / N;
    }
    const ca = Math.cos(o.az), sa = Math.sin(o.az);
    const width = u => o.W * Math.pow(Math.sin(Math.PI * Math.pow(clamp(u, 0, 1), 0.78)), 0.72);
    function pos(u, v) {
      const uc = clamp(u, 0, 1), f = uc * N, i = Math.min(N - 1, f | 0), t = f - i;
      const rr = R[i] + (R[i + 1] - R[i]) * t, zz = Zt[i] + (Zt[i + 1] - Zt[i]) * t, ph = PH[i] + (PH[i + 1] - PH[i]) * t;
      const w = width(uc);
      const nr = -Math.cos(ph), nz = Math.sin(ph);
      const tw = o.tw * uc, ct = Math.cos(tw), st = Math.sin(tw);
      const off = w * (-o.k * v * v
        + o.ruf * Math.sin(uc * o.fr + o.ph + v * 1.3) * v * v * smooth(0.15, 0.6, uc)
        + o.ruf * 0.5 * Math.sin(uc * o.fr * 2.3 + o.ph * 2 - v * 2.0) * Math.abs(v) * v * v * uc
        - 0.10 * Math.exp(-(v * v) / 0.02));
      const sv = v * w;                      // across
      const sideAmt = sv * ct - off * st, nAmt = sv * st + off * ct;
      const rad = rr + nr * nAmt, zloc = zz + nz * nAmt, tang = sideAmt + o.bend * uc * uc * o.L;
      return [ca * rad - sa * tang, sa * rad + ca * tang, zloc];
    }
    function inner(u) { const i = Math.round(clamp(u, 0, 1) * N), ph = PH[i]; return [-Math.cos(ph) * ca, -Math.cos(ph) * sa, Math.sin(ph)]; }
    return { pos, width, inner };
  }


  const positions = [], colors = [], indices = [];
  const linear = x => x <= .04045 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4);
  function surface(rows, columns, point, color) {
    const offset = positions.length / 3;
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= columns; j++) {
      const u = i / rows, v = j / columns;
      const p = point(u, v);
      positions.push(p[0] - .12, p[1] + 2.5, p[2] + .35);
      colors.push(...color(u, v).map(linear));
    }
    for (let i = 0; i < rows; i++) for (let j = 0; j < columns; j++) {
      const a = offset + i * (columns + 1) + j, b = a + columns + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  function tube(at, radius, color, rows = 20) {
    surface(rows, 8, (u, v) => {
      const p = at(u), before = at(Math.max(0, u - .001)), after = at(Math.min(1, u + .001));
      const direction = norm(after.map((n, i) => n - before[i]));
      let side = norm(cross(direction, [0, 0, 1]));
      if (Math.hypot(...side) < .1) side = [1, 0, 0];
      const up = cross(direction, side), angle = v * TAU;
      return p.map((n, i) => n + radius * (side[i] * Math.cos(angle) + up[i] * Math.sin(angle)));
    }, () => color);
  }
  function ellipsoid(center, axes, color, basis = frame([0, 0, 0], [0, 0, 1])) {
    surface(12, 16, (u, v) => {
      const angle = v * TAU, latitude = Math.PI * u;
      const p = basis.dir([axes[0] * Math.sin(latitude) * Math.cos(angle), axes[1] * Math.sin(latitude) * Math.sin(angle), axes[2] * Math.cos(latitude)]);
      return center.map((n, i) => n + p[i]);
    }, () => color);
  }
  function addPetal(fr, o, leaf = false) {
    const S = petalSurface(o);
    const spots = Array.from({length: 45}, () => [rnd(.12, .63), rnd(-.72, .72), rnd(.012, .022)]);
    surface(72, 24, (u, v) => fr.pt(S.pos(Math.max(.0001, Math.min(.9999, u)), v * 2 - 1)), (u, v0) => {
      const v = v0 * 2 - 1, edge = Math.abs(v);
      if (leaf) {
        const vein = Math.exp(-v * v * 120) * .15;
        return mix3([.08, .22, .065], [.26, .43, .13], .25 + .4 * u + vein);
      }
      let c = mix3([.72, .42, .43], [.94, .88, .75], smooth(.35, .95, edge));
      c = mix3(c, [.96, .93, .83], smooth(.87, 1, edge) * .7);
      const throat = (1 - smooth(.08, .42, u)) * (1 - smooth(.05, .5, edge));
      c = mix3(c, [.63, .59, .25], throat);
      const vein = .025 * Math.cos(v * 42 + u * 3) * Math.sin(u * Math.PI);
      c = c.map(n => clamp(n + vein));
      for (const spot of spots) {
        const d = Math.hypot((u - spot[0]) * .8, (v - spot[1]) * .35);
        if (d < spot[2]) c = mix3(c, [.48, .25, .23], (1 - smooth(spot[2] * .5, spot[2], d)) * .75);
      }
      return c;
    });
  }
  function petalOpts(L, az, inner, droop) {
    return {
      L: L * rnd(0.9, 1.06), W: L * (inner ? rnd(0.2, 0.235) : rnd(0.15, 0.18)), az,
      phi0: droop ? rnd(0.05, 0.25) : rnd(0.7, 0.9),
      a1: droop ? rnd(0.3, 0.7) : rnd(0.9, 1.25),
      a2: droop ? rnd(0.2, 1.2) : rnd(1.2, 2.3),
      tw: rnd(-0.35, 0.35), bend: rnd(-0.18, 0.18), k: rnd(0.22, 0.4),
      ruf: rnd(0.025, 0.065), fr: rnd(16, 26), ph: rnd(0, TAU),
    };
  }


  function addStamens(fr, L) {
    const base = rnd(0, TAU);
    for (let i = 0; i < 7; i++) {
      const pistil = i === 6, angle = base + i * TAU / 6;
      const length = L * (pistil ? .76 : rnd(.53, .67));
      const at = t => fr.pt([Math.cos(angle) * .29 * length * t * t, Math.sin(angle) * .29 * length * t * t, length * t]);
      tube(at, L * (pistil ? .009 : .006), [.69, .72, .35], 12);
      ellipsoid(at(1), pistil ? [.022 * L, .022 * L, .025 * L] : [.065 * L, .018 * L, .022 * L], pistil ? [.34, .43, .16] : [.43, .22, .075], frame([0, 0, 0], fr.dir([0, 0, 1])));
    }
  }
  function addLily(center, axis, L) {
    const fr = frame(center, axis), base = rnd(0, TAU);
    for (let k = 0; k < 2; k++) for (let i = 0; i < 3; i++) {
      const az = base + i * TAU / 3 + (k ? TAU / 6 : 0) + rnd(-.08, .08);
      addPetal(fr, petalOpts(L, az, k === 1, false));
    }
    addStamens(fr, L);
  }
  function addLeaf(origin, axis, az, L) {
    addPetal(frame(origin, axis), {L, W: L * .13, az, phi0: 1.05, a1: .42, a2: .2, tw: rnd(-.25,.25), bend: .03, k: .3, ruf: .018, fr: 9, ph: rnd(0,TAU)}, true);
  }
  function stem(a, control, b, radius) {
    tube(t => a.map((n, i) => (1-t)*(1-t)*n + 2*(1-t)*t*control[i] + t*t*b[i]), radius, [.19,.36,.11]);
  }
  const root = [.12, -2.55, -.35], bud = [.23, 1.2, -.3];
  stem(root, [.1, -.6, -.35], bud, .027);
  const flowers = [
    {center: [.16,.25,0], axis: [-.18,.58,.8], length: 1.1},
  ];
  for (const f of flowers) {
    stem([.13,f.center[1]-.5,-.34], [f.center[0]*.6,f.center[1]-.35,-.32], f.center, .019);
    addLily(f.center, f.axis, f.length);
  }
  addLeaf([.13,.5,-.33],[.1,.9,.25],.3,.8);
  addLeaf([.12,-.3,-.34],[-.1,.9,.3],2.6,.9);
  addLeaf([.12,-.85,-.35],[.5,.7,.3],0,.9);
  addLeaf([.12,-1.5,-.35],[-.5,.6,.4],3.3,.8);
  addLeaf([.12,-2.05,-.35],[-.65,.35,.45],.4,.72);
  addLeaf([.12,-1.75,-.35],[.65,.4,.35],2.7,.76);
  ellipsoid([bud[0]+.04,bud[1]+.25,bud[2]+.02], [.12,.13,.4], [.43,.56,.2], frame([0,0,0],[.15,.98,.1]));
  return {positions: new Float32Array(positions), colors: new Float32Array(colors), indices};
}

// Sample the source petal surfaces onto the same small block grid as the world.
// Palette quantization keeps the flower readable instead of producing noisy pixels.
export function createVoxelLily() {
  const source = createLily();
  const cell = .17;
  const voxels = new Map();
  for (let i = 0; i < source.positions.length; i += 3) {
    const x = Math.round(source.positions[i] / cell);
    const y = Math.round(source.positions[i + 1] / cell);
    const z = Math.round(source.positions[i + 2] / cell);
    const key = `${x},${y},${z}`;
    const voxel = voxels.get(key) || { x, y, z, r: 0, g: 0, b: 0, n: 0 };
    voxel.r += source.colors[i];
    voxel.g += source.colors[i + 1];
    voxel.b += source.colors[i + 2];
    voxel.n++;
    voxels.set(key, voxel);
  }
  const linear = x => x <= .04045 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4);
  const palette = [
    [.91,.88,.76], [.79,.76,.60], [.94,.91,.82],
    [.76,.53,.49], [.65,.39,.37], [.82,.66,.57],
    [.25,.36,.18], [.34,.44,.22], [.17,.28,.14], [.57,.51,.25],
  ].map(color => color.map(linear));
  return Array.from(voxels.values(), voxel => {
    const average = [voxel.r / voxel.n, voxel.g / voxel.n, voxel.b / voxel.n];
    const color = palette.reduce((best, next) => {
      const distance = c => c.reduce((sum, n, i) => sum + (n - average[i]) ** 2, 0);
      return distance(next) < distance(best) ? next : best;
    });
    return { position: [voxel.x * cell, voxel.y * cell, voxel.z * cell], color, size: cell };
  });
}
