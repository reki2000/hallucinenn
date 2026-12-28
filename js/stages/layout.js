// What stands where. A stage is a journey through districts, each with its own density, skyline and one or two landmarks
// that appear nowhere else. Inside a district things grow in clusters and leave clearings, instead of being sprinkled evenly.

// ---------- noise shared with the shaders ----------
const _h = (x, y) => {
  const f = (v) => v - floor(v);
  let a = f(x * 0.1031),
    b = f(y * 0.1031),
    c = a;
  const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33);
  a += d;
  b += d;
  c += d;
  return f((a + b) * c);
};
const _n = (x, y) => {
  const i = floor(x),
    j = floor(y);
  let u = x - i,
    v = y - j;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  return lerp(lerp(_h(i, j), _h(i + 1, j), u), lerp(_h(i, j + 1), _h(i + 1, j + 1), u), v);
};
const _fb = (x, y) => {
  let a = 0.5,
    s = 0;
  for (let i = 0; i < 4; i++) {
    s += a * _n(x, y);
    [x, y] = [1.6 * x - 1.2 * y, 1.2 * x + 1.6 * y];
    a *= 0.5;
  }
  return s;
};
// how far the valley walls close in (+) or draw back (-) along the way; land(d) raises or drowns the islands.
// Both exist in GLSL_HEIGHT as well: change them together
const hump = (d, a, b) => smooth(a - 30, a + 20, d) * (1 - smooth(b - 20, b + 30, d));
const walls = (T, x, d) =>
  max(-x + 6 * sin(d * 0.0093 + 0.6), x - 34 + 6 * sin(d * 0.0117 + 2)) +
  (T === 2
    ? 20 * hump(d, 720, 940) - 24 * hump(d, 960, 1180)
    : T === 3
      ? 13 * smooth(1440, 1520, d)
      : T === 5
        ? 34 * smooth(1760, 1880, d)
        : 0);
const land = (d) => -8 * hump(d, 680, 900) + 6 * hump(d, 930, 1130) - 8 * hump(d, 1160, 1380) - 15 * smooth(1640, 1720, d);
const H1 = (x, z) => {
  const sx = walls(1, x, -z);
  let h = -21 + (_fb(x * 0.021 + 3, z * 0.021 + 3) - 0.37) * 46 + land(-z);
  h += smooth(26, 90, sx) * 26 * _fb(x * 0.04, z * 0.04) - smooth(4, 40, x) * 5;
  h = min(h, lerp(-9, 30, smooth(24, 60, sx)));
  return h - 13 * (1 - smooth(7, 13, abs(x))) - 13 * (1 - smooth(6, 13, abs(x + 27 + 5 * sin(z * 0.011))));
};

// ---------- placing things ----------
const S3 = (s, k = 1) => [s, s * k, s];
const pick2 = (R, a) => a[(R() * a.length) | 0];
// the kit handed to a district: put one thing, grow a wood, scatter a clump
function kit(R, k, A) {
  const K = {
    R,
    k,
    A,
    // ground 1 rides the terrain, 2 only on dry land, 0.5 stays at its own height
    put(n, x, z, s = 1, o = {}) {
      A(
        n,
        x,
        o.y ?? 0,
        z,
        o.rx || 0,
        o.ry ?? R() * TAU,
        o.rz || 0,
        s * (o.wx || 1),
        s * (o.sy || 1),
        s * (o.wz || 1),
        o.t || WHITE,
        o.g ?? 1,
        o.spin || 0,
        o.an || null,
      );
    },
    side: () => (R() < 0.6 ? -1 : 1),
    // noise decides where the wood is thick and where it opens up
    wood(names, n, x0, x1, thick, s0, s1, o = {}) {
      for (let i = 0; i < n; i++) {
        const x = lerp(x0, x1, R()),
          z = -R() * CH,
          v = _fb(x * 0.045 + (o.seed || 0), (k * CH - z) * 0.045);
        if (v < 0.62 - thick * 0.42 || (o.path && abs(x) < o.path)) continue;
        const s = lerp(s0, s1, R()) * (0.8 + v * 0.5);
        K.put(pick2(R, names), x, z, s, {
          y: o.y ?? -0.25,
          sy: 1 + R() * 0.3,
          g: o.g ?? 1,
          t: o.t ? o.t(R) : [0.75 + R() * 0.45, 0.85 + R() * 0.32, 0.78],
        });
      }
    },
    clump(n, x, z, r, f) {
      for (let i = 0; i < n; i++) {
        const a = R() * TAU,
          q = r * sqrt(R());
        f(x + cos(a) * q, z + sin(a) * q, q / r);
      }
    },
    rocks(n, x0, x1, s0, s1, t = WHITE, path = 0) {
      for (let i = 0; i < n; i++) {
        const s = s0 + R() * R() * R() * (s1 - s0),
          x = lerp(x0, x1, R());
        if (abs(x) >= path) K.put('rock', x, -R() * CH, s, { y: -0.35 * s, rx: R(), sy: 0.7 + R() * 0.7, t });
      }
    },
  };
  return K;
}
// districts are [number of chunks, builder]; the last one repeats for as long as the boss lasts
const districts = (list) => (R, k, A) => {
  let i = 0,
    a = 12;
  while (i < list.length - 1 && k >= a + list[i][0]) a += list[i++][0];
  list[i][1](kit(R, k, A), max(0, k - a));
};
const smoke =
  (h, k = 1) =>
  (x, y, z) => {
    if (often(0.16)) pt(SP.PUFF, x, y + h, z, rnd(1, 2), rnd(3, 5), SCR() * 0.95, k, k * 1.6, 0.4, 0.4, 0.44, 0.3, 2.4, 0.4);
  };
const flames =
  (h, k = 1) =>
  (x, y, z, t, o) => {
    S1.add(SP.GLOW, x, y + h, z, (2.6 + 0.3 * sin(t * 17 + o.o)) * k, 1.5, 0.62, 0.16, 0.9);
    if (often(0.35))
      pt(
        SP.PUFF,
        x + rnd(-0.4, 0.4) * k,
        y + h - 0.4,
        z + rnd(-0.4, 0.4) * k,
        0,
        rnd(3, 5),
        SCR(),
        0.7 * k,
        0.2,
        1.6,
        0.55,
        0.12,
        -1,
        rnd(0.3, 0.5),
      );
  };
// water over an edge: streaks falling h units, spray at the foot
const falls = (w, h) => (x, y, z, t) => {
  for (let i = 0; i < 9; i++) {
    const q = (t * 0.55 + i / 9) % 1;
    S1.add(SP.STREAK, x + sin(i * 5.1) * w * 0.5, y - q * q * h, z + 0.4, w * 0.16, 0.8, 0.9, 1, 0.5, 0, 0, 0, -h * 0.22, 0);
  }
  S1.add(SP.PUFF, x, y - h, z + 1, w * (1 + 0.1 * sin(t * 5)), 0.85, 0.92, 1, 0.5, t * 0.6, 0.4);
};

// ---------- 1: the city ----------
const paint = (R) =>
  pick2(R, [
    WHITE,
    [0.22, 0.24, 0.27],
    [0.22, 0.24, 0.27],
    [1.1, 0.3, 0.22],
    [0.3, 0.45, 0.8],
    [1.5, 1.5, 1.5],
    [1.5, 1.5, 1.5],
    [1.5, 1.15, 0.2],
  ]);
const LEAF = [0.6, 0.74, 0.58];
// one block between two avenues, filled from kerb to kerb with buildings of different width and height
function block(K, i, hgt, open = 0.07) {
  const { R, A, k } = K,
    x = i * 14,
    W = 8.7;
  let z = -2.9;
  while (z > -36.5) {
    let len = 5.5 + R() * 7;
    if (37.1 + z - len < 4.5) len = 37.1 + z;
    const c = z - len / 2;
    z -= len;
    if (R() < open) {
      // a gap: trees or parked cars between party walls
      if (R() < 0.6)
        for (let q = 0; q < 4; q++)
          A(
            R() < 0.5 ? 'tree' : 'tree2',
            x + (R() - 0.5) * 7,
            LAND,
            c + (R() - 0.5) * len * 0.8,
            0,
            R() * 6,
            0,
            ...S3(0.7 + R() * 0.35),
            LEAF,
          );
      else
        for (let q = -1; q < 2; q++)
          for (const s of [-1, 1])
            if (R() < 0.8) A('car', x + q * 2.6, -17.98, c + s * len * 0.2, 0, s > 0 ? PI : 0, 0, 1, 1, 1, paint(R));
      continue;
    }
    const h = max(3, hgt(x, k * CH - c, R)),
      set = h > 19 ? TOWERS : h > 9.5 ? MIDS : LOWS,
      [n, H, w, d] = pick2(R, set),
      turn = R() < 0.5,
      sx = turn ? (len - 0.12) / w : W / w,
      sz = turn ? W / d : (len - 0.12) / d;
    A(n, x, LAND - 0.2, c, 0, (turn ? PI / 2 : 0) + (R() < 0.5 ? PI : 0), 0, sx, clamp(h / H, 0.55, 1.5), sz, [
      0.78 + R() * 0.4,
      0.78 + R() * 0.34,
      0.78 + R() * 0.36,
    ]);
  }
}
// what lines the avenues: lamps, trees, parked cars, and traffic that never jumps at a chunk border
function street(K, i) {
  const { R, A } = K,
    x = i * 14 + 7;
  for (let j = 0; j < 4; j++) A('lamp', x + (j % 2 ? 2.7 : -2.7), LAND, -4 - j * 10, 0, j % 2 ? PI : 0, 0, 1.15, 1.15, 1.15);
  for (const s of [-1, 1]) {
    if (_h(i + 40, s + 9) > 0.35)
      for (let j = 0; j < 5; j++)
        if (R() < 0.7) A('tree', x + s * 2.95, LAND, -5.5 - j * 7.4, 0, R() * 6, 0, ...S3(0.5 + R() * 0.16), LEAF);
    for (let j = 0; j < 9; j++)
      if (R() < 0.55)
        A(R() < 0.1 ? 'truck' : 'car', x + s * 1.95, -17.98, -4.5 - j * 3.6, 0, s > 0 ? 0 : PI, 0, 1, 1, 1, paint(R));
    A('tlight', x + s * 2.6, LAND, s > 0 ? -2.6 : -37.4, 0, s > 0 ? PI : 0, 0, 1.1, 1.1, 1.1);
  }
  const v = 7 + 4 * _h(i + 40, 7);
  for (const [s, c, n] of [
    [-1, 6 + 9 * _h(i + 40, 1), 'car'],
    [-1, 25 + 9 * _h(i + 40, 2), i % 3 ? 'car' : 'bus'],
    [1, 4 + 9 * _h(i + 40, 3), 'car'],
    [1, 22 + 9 * _h(i + 40, 4), i % 4 ? 'car' : 'truck'],
  ])
    A(
      n,
      x + s * 0.68,
      -17.98,
      -c,
      0,
      s > 0 ? 0 : PI,
      0,
      1,
      1,
      1,
      [WHITE, [0.25, 0.27, 0.3], [1.4, 1.4, 1.4], [1.2, 0.35, 0.25]][(abs(i) + (c | 0)) % 4],
      0,
      0,
      { mz: -s * v },
    );
}
// roofs stay low under the flight path; the skyline behind rises and dips with the noise
const SKYLINE = {
  port: (x, d, R) => (x < -60 ? 12 + R() * 14 : 3.5 + R() * 3),
  old: (x, d, R) => (abs(x) < 30 ? 4.5 + 4.5 * R() : 7 + 9 * _fb(x * 0.05, d * 0.03) + 3 * R()) + smooth(60, 120, -x) * 22 * R(),
  canyon: (x, d, R) =>
    abs(x) < 8 ? 5 + 4 * R() : abs(x) < 20 ? 8 + 5 * R() : 16 + 62 * _fb(x * 0.04 + 5, d * 0.018) * (0.55 + 0.6 * R()),
  mid: (x, d, R) =>
    abs(x) < 20
      ? 6 + 5 * R()
      : 9 + 16 * _fb(x * 0.045, d * 0.025 + 9) * (0.6 + 0.8 * R()) + (R() < 0.1 ? 14 : 0) + smooth(56, 126, -x) * 26 * R(),
};
function quarter(K, h, { skip = () => false, bare = () => false, open } = {}) {
  for (let i = -9; i <= 7; i++) if (!skip(i)) block(K, i, h, open);
  for (let i = -5; i <= 4; i++) if (!bare(i)) street(K, i);
}
const onCanal = { skip: (c) => c === 0, bare: (c) => c === 0 || c === -1 };
const canalside = (K) => {
  for (let i = 0; i < 3; i++)
    K.A('boat', -5 + i * 4.6, -19.2, -6 - i * 12 - K.R() * 4, 0, i % 2 ? PI : 0, 0, 1.3, 1.3, 1.3, WHITE, 0, 0, { bob: 0.08 });
  for (const s of [-1, 1])
    for (let j = 0; j < 5; j++)
      K.A('tree2', s * 11.4, LAND, -4 - j * 8 - K.R() * 2, 0, K.R() * 6, 0, ...S3(0.6 + K.R() * 0.2), LEAF);
};
// containers piled n high
const stack = (K, x, z, ry, n) => {
  for (let i = 0; i < n; i++) K.A('cont', x + (K.R() - 0.5) * 0.1, LAND + i * 1.2, z, 0, ry, 0, 1, 1, 1, paint(K.R));
};
const heli = (K) =>
  K.A('heli', -40, 14 + K.R() * 8, -K.R() * 40, 0, -PI / 2, 0, 1.3, 1.3, 1.3, WHITE, 0, 0, {
    mx: 16,
    len: 260,
    f: (x, y, z, t) => {
      drawE('d_rot', x, y + 0.75, z, 0, t * 30, 0, 1.3);
      const p = at(LM, 0, 0, 0);
      S1.add(SP.STREAK, p.x, p.y - 7, p.z, 1.6, 0.32, 0.36, 0.45, 0.35, 0, 0, sin(t * 1.3) * 3, -7, cos(t * 0.9) * 3);
    },
  });
const city = districts([
  // container port
  [
    5,
    (K, i) => {
      quarter(K, SKYLINE.port, { skip: (c) => c >= -4 && c <= -2, open: 0.14, bare: (c) => c === -3 || c === -4 });
      for (let a = 0; a < 4; a++)
        for (let q = 0; q < 20; q++)
          if (q % 5 < 4) stack(K, -31 - a * 6.4, -2.5 - q * 1.85, PI / 2, (5 * _fb(a * 0.9 + i * 7, q * 0.21)) | 0);
      if (i % 2 === 0) K.A('crane', -48, LAND, -20, 0, 1.2, 0, 1.25, 1.3, 1.25, WHITE, 0, 0, { sw: 0.9, w: 0.22 });
      if (i === 1) K.A('tanks', 42, LAND - 0.2, -20, 0, 0, 0, 1, 1, 1);
    },
  ],
  // old town: low, leafy, one big wheel
  [
    3,
    (K, i) => {
      quarter(K, SKYLINE.old, { open: 0.12, skip: (c) => i === 1 && (c === -3 || c === -2) });
      if (i === 1) {
        K.A('ferrisS', -36, LAND, -20, 0, 0.35, 0, 1.25, 1.25, 1.25);
        K.A('ferrisW', -36, 4.5, -20, 0, 0.35, 0, 1.25, 1.25, 1.25, WHITE, 0, 0, { rz: 0.22, ord: 'YXZ' });
      }
    },
  ],
  // Keep the canal open above the emerging ships.
  [
    4,
    (K, i) => {
      quarter(K, SKYLINE.old, onCanal);
      canalside(K);
    },
  ],
  // financial district: a canyon of towers, joined overhead at one point
  [
    8,
    (K, i) => {
      quarter(K, SKYLINE.canyon, { open: 0.03, skip: (c) => i === 5 && abs(c) === 2 });
      if (i === 5) K.A('twin', 0, LAND - 0.3, -20, 0, 0, 0, 0.92, 0.66, 0.92);
      if (i === 2) K.A('mega', -60, LAND, -21, 0, 0, 0, 1.15, 1.05, 1.15);
      if (i % 3 === 1) heli(K);
    },
  ],
  // the park, and the stadium behind it
  [
    4,
    (K, i) => {
      quarter(K, SKYLINE.mid, {
        skip: (c) => (c >= -1 && c <= 2) || (i >= 1 && i <= 2 && c <= -2 && c >= -5),
        bare: (c) => c >= -1 && c <= 1,
      });
      K.wood(['tree', 'tree', 'tree2'], 120, -20, 34, 0.75, 0.75, 1.35, { y: LAND, g: 0.5, t: () => LEAF });
      for (let q = 0; q < 12; q++) K.A('lamp', -18 + K.R() * 50, LAND, -K.R() * CH, 0, K.R() * 6, 0, 1.1, 1.1, 1.1);
      if (i === 1) K.A('stadium', -46, LAND, -38, 0, 0, 0, 1, 1.05, 1);
    },
  ],
  // midtown: an elevated expressway to one side, cranes over building sites
  [
    8,
    (K, i) => {
      quarter(K, SKYLINE.mid);
      K.A('way', -49, -9.2, -20);
      for (const [l, v, c] of [
        [-50.5, 13, 5],
        [-50.5, 13, 24],
        [-47.5, -17, 12],
        [-47.5, -17, 33],
      ])
        K.A(
          'car',
          l,
          -8.98,
          -c,
          0,
          v > 0 ? PI : 0,
          0,
          1,
          1,
          1,
          [WHITE, [0.3, 0.3, 0.33], [1.4, 0.4, 0.3], [1.5, 1.5, 1.5]][c % 4],
          0,
          0,
          { mz: v },
        );
      if (i === 2 || i === 6) K.A('crane', -30, -10, -14, 0, K.R() * 6, 0, 1.1, 1.2, 1.1, WHITE, 0, 0, { sw: 1.1, w: 0.25 });
      if (i === 4) K.A('mega', -76, LAND, -21, 0, 0, 0, 1.15, 0.9, 1.15);
      if (i % 4 === 1) heli(K);
    },
  ],
  // the river again, this time with towers down to the water
  [
    4,
    (K) => {
      quarter(K, (x, d, R) => (abs(x) < 20 ? 7 + 4 * R() : SKYLINE.canyon(x, d, R) * 0.8), onCanal);
      canalside(K);
    },
  ],
  // the arena: wide avenues, skyline held back
  [
    99,
    (K, i) => {
      const green = i % 7 === 3;
      quarter(K, (x, d, R) => (abs(x) < 20 ? 4 + 3 * R() : SKYLINE.mid(x, d, R)), {
        skip: (c) => green && abs(c) < 2,
        open: 0.1,
      });
      if (green) K.wood(['tree', 'tree2'], 70, -19, 20, 0.7, 0.7, 1.2, { y: LAND, g: 0.5, t: () => LEAF });
      if (i % 9 === 5) K.A('mega', -60, LAND, -21, 0, 0, 0, 1.15, 1.05, 1.15);
    },
  ],
]);

// ---------- 2: the islands ----------
function afloat(K, n, x0, x1, kinds) {
  const { R, k } = K;
  for (let i = 0; i < n; i++) {
    const x = lerp(x0, x1, R()),
      z = -R() * CH,
      m = pick2(R, kinds),
      buoy = m === 'buoy';
    if (H1(x, -k * CH + z) < -19.6)
      K.put(m, x, z, 1.1, {
        y: LAND,
        g: 0.5,
        ry: buoy ? R() * 6 : R() < 0.5 ? 0 : PI,
        an: buoy ? { bob: 0.25 } : { bob: 0.16, sw: 0.3 },
      });
  }
}
// two pale beams sweeping round
function beacon(x, y, z, t) {
  const Y = y + 17.6;
  for (const a of [t * 0.7, t * 0.7 + PI])
    for (const [w, b] of [
      [2.6, 0.055],
      [1.2, 0.075],
    ]) {
      for (let i = 0; i < 6; i++) {
        const q = (i / 5) * 38;
        _r[i * 3] = x + cos(a) * q;
        _r[i * 3 + 1] = Y - q * 0.03;
        _r[i * 3 + 2] = z + sin(a) * q;
      }
      RW.add(_r, 6, w, 0.9, 0.85, 0.7, b, 4);
    }
  S1.add(SP.GLOW, x, Y, z, 3.4, 1, 0.85, 0.55, 0.55 + 0.35 * sin(t * 1.4) ** 8);
}
const lighthouse = (K, x) =>
  K.put('light', x, -20, 2, { y: max(-19.5, H1(x, -K.k * CH - 20) - 0.5), g: 0.5, ry: 0, an: { f: beacon } });
function windmill(K, x, z, s) {
  const y = max(LAND - 0.5, H1(x, -K.k * CH + z)) - 0.5,
    a = 0.35;
  K.A('tpole', x, y, z, 0, a, 0, s, s, s);
  K.A('blade', x - sin(a) * 0.95 * s, y + 9.1 * s, z - cos(a) * 0.95 * s, 0, a, 0, s, s, s, WHITE, 0, 0, {
    rz: 1.3 + K.R() * 0.5,
    ord: 'YXZ',
  });
}
function flare(x, y, z, t) {
  const X = x + 16.5,
    Y = y + 19.2,
    Z = z - 15.5;
  S1.add(SP.GLOW, X, Y, Z, 3.6 + sin(t * 21), 1.6, 0.6, 0.15, 1);
  if (often(0.5)) pt(SP.PUFF, X, Y, Z, rnd(-1, 1), rnd(5, 9), SCR(), 1, 2, 1.5, 0.55, 0.14, -1, rnd(0.4, 0.8));
  if (often(0.2)) pt(SP.PUFF, X, Y + 3, Z, 2, rnd(4, 7), SCR() * 0.9, 1.6, 2.4, 0.05, 0.05, 0.06, 0.5, 2, 0.4);
}
const islands = districts([
  // fishing villages under palms
  [
    5,
    (K, i) => {
      K.wood(['palm', 'palm', 'tree2'], 90, -80, 38, 0.6, 1.1, 2, { g: 2 });
      K.wood(['fern'], 40, -50, 30, 0.8, 0.9, 1.6, { g: 2, seed: 4 });
      K.clump(9, -16 + (i % 2) * 34, -20, 9, (x, z) => K.put('hut', x, z, 1.1 + K.R() * 0.4, { g: 2 }));
      afloat(K, 8, -32, 24, ['boat', 'boat', 'buoy']);
      if (i === 2) lighthouse(K, -15);
      K.rocks(8, -60, 30, 0.6, 3);
    },
  ],
  // wind farm: ranks of turbines standing in shallow water
  [
    6,
    (K, i) => {
      for (const [x, s] of [
        [-88, 2.6],
        [-64, 2.5],
        [-42, 2.2],
        [24, 1.7],
        [46, 2.3],
      ])
        windmill(K, x + ((i % 2) - 0.5) * 9, -12 + 8 * sin(x), s);
      afloat(K, 4, -40, 26, ['buoy', 'boat']);
      K.wood(['palm'], 14, -80, 38, 0.5, 1, 1.7, { g: 2 });
      K.rocks(5, -70, 36, 1, 4.5);
    },
  ],
  // jungle strait: cliffs crowd in, water comes down them
  [
    6,
    (K, i) => {
      K.wood(['tree', 'tree2', 'tree', 'palm'], 190, -92, 40, 0.95, 1.2, 2.5, { g: 2 });
      K.wood(['fern'], 60, -60, 36, 1, 1, 2, { g: 2, seed: 2 });
      K.rocks(16, -70, 40, 1, 7, [0.9, 1, 0.9]);
      for (const x of i % 2 ? [-44] : [-52, 33]) {
        const z = -8 - K.R() * 24,
          top = H1(x + sign(x) * 6, -K.k * CH + z);
        if (top > -10) K.put('rock', x, z, 3.4, { y: top + 0.5, g: 0.5, sy: 0.8, an: { f: falls(3.4, top + 18.5) } });
      }
    },
  ],
  // offshore field: rigs, tankers, a wreck
  [
    6,
    (K, i) => {
      if (i === 1 || i === 4) K.A('rig', i === 1 ? -29 : -52, -21, -20, 0, 0.5, 0, 0.95, 0.95, 0.95, WHITE, 0, 0, { f: flare });
      if (i % 2 === 1 || i === 0) K.put('frt', [-22, 14, 0, 20, 0, -34][i], -20, 0.85, { y: LAND - 0.4, g: 0.5, ry: 0.3 + i });
      if (i === 2) K.A('wreck', -10, LAND - 0.6, -20, 0.12, 0.8, 0.16, 0.9, 0.9, 0.9);
      afloat(K, 9, -60, 30, ['buoy', 'buoy', 'boat']);
      K.rocks(4, -80, 40, 1, 5);
    },
  ],
  // a drowned temple town, half under water
  [
    6,
    (K, i) => {
      for (let q = 0; q < 6; q++)
        K.put(
          pick2(K.R, ['ruinA', 'pil', 'colon', 'stele', 'obel']),
          K.side() * (15 + K.R() * 26),
          -K.R() * CH,
          0.9 + K.R() * 0.6,
          {
            y: -21 - K.R() * 4,
            g: 0.5,
            rx: (K.R() - 0.5) * 0.3,
            rz: (K.R() - 0.5) * 0.3,
          },
        );
      if (i === 2) K.put('head', -24, -20, 3.4, { y: -22, g: 0.5, ry: 0.7, rz: 0.3 });
      if (i === 4) K.put('gate', 0, -20, 1.3, { y: -23, g: 0.5, ry: 0 });
      K.wood(['palm', 'tree2', 'fern'], 70, -85, 38, 0.55, 1, 2, { g: 2 });
      K.rocks(9, -60, 36, 0.6, 3.4);
    },
  ],
  // open sea: only stacks of rock and the horizon
  [
    99,
    (K, i) => {
      for (let q = 0; q < 3; q++)
        K.put('rock', K.side() * (20 + K.R() * 60), -K.R() * CH, 2 + K.R() ** 2 * 7, {
          y: -19,
          g: 0.5,
          sy: 1.6 + K.R() * 2,
          t: [0.8, 0.85, 0.8],
        });
      if (i === 5) lighthouse(K, -22);
      afloat(K, 3, -50, 30, ['buoy']);
    },
  ],
]);

// ---------- 3: the mountains ----------
function cableway(K) {
  K.A('mast', -20, -0.5, -20, 0, 0, 0, 15, 15, 15, WHITE, 1);
  for (const s of [-1, 1])
    K.A('climb', -20 + s * 2.2, -5.5, -20 + s * 9, 0, s > 0 ? PI : 0, 0, 0.3, 0.3, 0.3, [1.3, 0.5, 0.3], 0.5, 0, {
      mz: s * 5,
      f: (x, y, z) => RW.line(x, y + 0.7, z - 21, x, y + 0.7, z + 21, 0.05, 0.05, 0.05, 0.06, 0.9),
    });
}
const STONE = [0.85, 0.8, 0.86];
const heights = districts([
  // pine valley with a hamlet
  [
    6,
    (K, i) => {
      K.wood(['pine'], 230, -92, 42, 0.95, 1, 2.1, { path: 5, t: (R) => [0.7 + R() * 0.4, 0.85 + R() * 0.3, 0.9] });
      if (i === 3)
        K.clump(14, -17, -20, 9, (x, z) =>
          K.put('hut', x, z, 1.2 + K.R() * 0.5, { t: [0.85, 0.72, 0.7], an: K.R() < 0.5 ? { f: smoke(3.4, 0.6) } : null }),
        );
      K.rocks(6, -60, 36, 0.7, 3, STONE);
    },
  ],
  // the gorge: bare rock, icefalls, pylons striding across
  [
    6,
    (K, i) => {
      K.rocks(34, -70, 44, 1.2, 9, [0.8, 0.74, 0.8]);
      K.wood(['pine'], 40, -80, 42, 0.4, 0.8, 1.5);
      if (i % 2) K.put('rock', -34, -20, 3, { y: 7, g: 0.5, an: { f: falls(4, 30) } });
      if (i === 2 || i === 4) for (const x of [-26, 24]) K.put('mast', x, -20, 22, { ry: 0 });
    },
  ],
  // the high plateau: open snow, a ski village under a cable line
  [
    7,
    (K, i) => {
      cableway(K);
      if (i >= 2 && i <= 4)
        for (const [n, x, r] of [
          [8, -33, 10],
          [5, 20, 7],
        ])
          K.clump(n, x, -20, r, (x, z) =>
            K.put('hut', x, z, 1.4 + K.R() * 0.6, { t: [1, 0.85, 0.75], an: K.R() < 0.6 ? { f: smoke(4, 0.6) } : null }),
          );
      K.wood(['pine'], 34, -90, 42, 0.55, 0.7, 1.3, { t: () => [1.1, 1.15, 1.2] });
      K.rocks(4, -70, 40, 1, 4);
    },
  ],
  // the dam
  [
    6,
    (K, i) => {
      if (i === 3) {
        K.A('dam', -58, -34, -20, 0, 0, 0, 1, 1, 1, WHITE, 0.5, 0, {
          f: (x, y, z, t, o) => {
            for (const q of [-13, 0, 13]) falls(4.6, 29)(x + q, y + 31, z + 5.4, t + q);
          },
        });
        K.A('mon', 44, 6, -20, 0, -0.7, 0, 0.8, 0.8, 0.8, WHITE, 1);
      }
      if (i > 3) K.put('mast', 17, -20, 20, { ry: 0 });
      K.wood(['pine'], 120, -92, 42, 0.7, 1, 1.9);
      K.rocks(10, -60, 40, 0.8, 5, STONE);
    },
  ],
  // yesterday's battlefield: scorched trunks, hulks still burning
  [
    7,
    (K, i) => {
      K.wood(['pine'], 90, -80, 42, 0.6, 0.6, 1.4, { t: () => [0.16, 0.13, 0.13] });
      for (const n of ['turr', 'efr'])
        K.put(n, K.side() * (13 + K.R() * 26), -8 - K.R() * 24, n === 'efr' ? 0.7 : 1.5, {
          y: n === 'efr' ? 0.6 : -0.6,
          rx: 0.25,
          rz: (K.R() - 0.5) * 0.9,
          t: [0.32, 0.3, 0.3],
          an: { f: flames(2, 1.5) },
        });
      if (i === 3)
        K.put('efr', -30, -20, 2.3, { y: 1, rx: 0.2, ry: 0.6, rz: 0.4, t: [0.3, 0.28, 0.28], an: { f: flames(5, 3) } });
      K.clump(12, K.side() * 18, -20, 12, (x, z) =>
        K.put('box', x, z, 0.7 + K.R(), { y: -0.5, rx: K.R(), rz: K.R(), t: [0.3, 0.28, 0.27] }),
      );
      K.rocks(9, -60, 40, 0.7, 4, [0.6, 0.55, 0.55]);
    },
  ],
  // the pass of the watchers: stone giants above the clouds
  [
    99,
    (K, i) => {
      if (i % 3 === 0) K.A('guard', -40, -2, -20, 0, PI * 1.5, 0, 2.2, 2.2, 2.2, [0.8, 0.76, 0.84], 1);
      if (i % 3 === 1) K.A('guard', 46, -2, -20, 0, PI / 2, 0, 2, 2, 2, [0.8, 0.76, 0.84], 1);
      if (i % 5 === 2) K.A('mon', -58, 9, -20, 0, 0.5, 0, 1.2, 1.2, 1.2, WHITE, 1);
      K.wood(['pine'], 60, -90, 44, 0.5, 0.9, 1.7, { t: () => [0.9, 0.95, 1] });
      K.rocks(13, -70, 42, 1, 7, STONE);
    },
  ],
]);

// the railway runs the whole length of the stage
const mountains = (R, k, A) => {
  // nothing grows on the line
  heights(R, k, (n, x, ...r) => (abs(x - RAILX) > 4.5 || n === 'dam' ? A(n, x, ...r) : 0));
  A('via', RAILX, -33, -10, 0, 0, 0, 1, 0.72, 1);
};

// ---------- 4: the temple valley ----------
const brazier = (K, x, z, s = 1.3) => K.A('braz', x, LAND - 0.4, z, 0, 0, 0, s, s, s, WHITE, 0, 0, { f: flames(3.5 * s) });
// a column that comes down across the road as the fight passes
function topple(K, s, z) {
  const { R } = K,
    h = 0.95 + R() * 0.55;
  K.A(R() < 0.7 ? 'pil' : 'pilb', s * (12.4 + R() * 3), LAND - 0.2, z, 0, R() * 6, 0, h, h * (1 + R() * 0.25), h, WHITE, 0, 0, {
    fall: s,
    at: -24 - R() * 26,
  });
}
const lean = (K, n, x, z, s, sy = 1, ry) =>
  K.A(n, x, LAND - 0.4 - K.R() * 0.8, z, (K.R() - 0.5) * 0.16, ry ?? K.R() * 6, (K.R() - 0.5) * 0.2, s, s * sy, s);
const SAND = [1.1, 1.05, 0.9];
const temple = districts([
  // the road nobody uses: jungle over everything
  [
    5,
    (K, i) => {
      K.wood(['tree', 'tree2', 'tree'], 150, -80, 44, 0.95, 1.3, 2.7, { path: 13.5, t: () => [0.75, 0.95, 0.62] });
      K.wood(['fern'], 120, -50, 44, 1, 1, 2.2, { path: 9.5, seed: 3, t: () => [0.85, 1, 0.65] });
      for (let q = 0; q < 3; q++)
        lean(K, pick2(K.R, ['pilb', 'ruinA', 'pil']), K.side() * (13 + K.R() * 9), -K.R() * CH, 0.7 + K.R() * 0.6);
      if (i === 3) K.A('head', -17, -19.5, -20, 0.3, 0.9, 0.35, 2.6, 2.6, 2.6);
    },
  ],
  // the procession: roofed colonnades, fires, a gate at each end
  [
    5,
    (K, i) => {
      for (const s of [-1, 1]) {
        if (i !== 2 || s < 0) for (const z of [-10, -30]) K.A('colon', s * 14.6, LAND - 0.4, z, 0, s > 0 ? PI : 0, 0, 1, 1, 1);
        brazier(K, s * 11.4, -20);
      }
      if (i === 2) for (let q = 0; q < 3; q++) lean(K, 'ruinA', 15 + K.R() * 4, -6 - q * 13, 1.1);
      if (i === 0 || i === 4) K.A('gate', 0, LAND - 0.6, -20, 0, 0, 0, 1.2, 0.62, 1.2);
      if (i % 2) K.A('pyr', -56, LAND - 0.8, -20, 0, PI / 2, 0, 2.6, 3.2, 2.6);
      K.wood(['tree', 'tree2'], 40, -70, 44, 0.6, 1.3, 2.2, { path: 21 });
    },
  ],
  // the field of names: slabs leaning in the mist
  [
    5,
    (K, i) => {
      for (let q = 0; q < 15; q++) {
        const s = K.side();
        lean(
          K,
          K.R() < 0.75 ? 'stele' : 'obel',
          s * (12.8 + K.R() ** 2 * 42),
          -K.R() * CH,
          0.55 + K.R() * 0.8,
          0.8 + K.R() * 0.7,
          (s > 0 ? -PI / 2 : PI / 2) + K.R() * 0.4,
        );
      }
      if (i === 2) K.A('guard', -34, LAND, -20, 0, -PI / 2, 0, 2.6, 2.6, 2.6);
      for (let q = 0; q < 2; q++) brazier(K, K.side() * (12 + K.R() * 14), -K.R() * CH, 0.9);
      K.wood(['fern', 'tree2'], 40, -60, 44, 0.5, 0.9, 1.6, { path: 12 });
    },
  ],
  // the collapse: nothing here is standing for long
  [
    5,
    (K, i) => {
      for (let q = 0; q < 4; q++) topple(K, (q + i) % 2 ? 1 : -1, -4 - q * 9 - K.R() * 5);
      for (let q = 0; q < 6; q++)
        lean(K, pick2(K.R, ['ruinA', 'ruinA', 'pilb', 'pil']), K.side() * (14 + K.R() * 18), -K.R() * CH, 0.8 + K.R() * 0.8);
      if (i === 1) K.A('head', 17, -17.6, -22, 0.5, -1.2, 0.35, 2.4, 2.4, 2.4);
      if (i === 3) K.A('colon', -27, -19, -20, 0.05, 0.4, 0.22, 1.5, 1.5, 1.5);
      K.rocks(26, -44, 40, 0.5, 3, SAND, 11.5);
      K.wood(['tree', 'fern'], 30, -70, 44, 0.5, 1.2, 2, { path: 16 });
    },
  ],
  // the great plaza: pyramids, rings of obelisks, stones that have forgotten to fall
  [
    5,
    (K, i) => {
      if (i % 2 === 0) for (const x of [-44, 50]) K.A('pyr', x, LAND - 0.8, -20, 0, PI / 2, 0, 2.7, 3.6 - i * 0.2, 2.7);
      else
        for (let a = 0; a < TAU - 0.1; a += TAU / 9)
          K.A('obel', -33 + cos(a) * 11, LAND - 0.5, -20 + sin(a) * 11, 0, -a, 0, 0.9, 1.2, 0.9);
      for (const s of [-1, 1]) K.A('guard', s * 18.5, LAND - 0.4, -12, 0, s > 0 ? PI / 2 : PI * 1.5, 0, 0.7, 0.7, 0.7);
      for (let q = 0; q < 7; q++) {
        const s = 1.4 + K.R() * 3.6;
        K.A(
          'isle',
          K.side() * (26 + K.R() * 34),
          2 + K.R() * 24,
          -K.R() * CH,
          0,
          K.R() * 6,
          0,
          s,
          s * 0.9,
          s,
          [1.05, 1, 0.9],
          0,
          0.05,
        );
      }
    },
  ],
  // the valley of giants: carved cliffs either side of the last stretch
  [
    99,
    (K, i) => {
      const q = i % 6;
      if (q === 0) K.A('guard', -30, LAND, -24, 0, -PI / 2, 0, 2.3, 2.3, 2.3);
      if (q === 1) K.A('head', 32, LAND - 0.4, -22, 0, -0.9, 0, 3.3, 3.3, 3.3);
      if (q === 2) for (let j = 0; j < 4; j++) lean(K, 'pil', K.side() * (13 + K.R() * 6), -j * 10 - 4, 1 + K.R() * 0.4);
      if (q === 3) K.A('guard', 34, LAND, -24, 0, PI / 2, 0, 2.2, 2.2, 2.2);
      if (q === 4) K.A('head', -30, LAND - 0.4, -22, 0, 0.9, 0, 3.6, 3.6, 3.6);
      if (q === 5) topple(K, 1, -12);
      if (K.R() < 0.5) brazier(K, K.side() * 12.4, -K.R() * CH);
      K.wood(['tree', 'tree2', 'fern'], 60, -60, 46, 0.6, 1.1, 2.1, { path: 14 });
      K.rocks(9, -40, 42, 0.6, 3.4, SAND, 12);
    },
  ],
]);

// ---------- 5: up the tether, then orbit ----------
const PORT = 32;
function orbit(R, k, A) {
  if (k < PORT) {
    A('elev', -15, -14, -20);
    if (k > 20 && k % 5 === 0) A('ally', 20, LAND, -20, 0, 0, 0, 1.2, 1.2, 1.2);
    return;
  }
  const i = k - PORT,
    hulk = (n, x, y, s) => A(n, x, y, -R() * CH, R() * 6, R() * 6, R() * 6, s, s, s, [0.45, 0.43, 0.42], 0, 0.03 + R() * 0.05);
  if (i === 0) A('port', -11, -6, -20, 0, 0, 0, 1.12, 1.12, 1.12, WHITE, 0, 0, { rz: 0.05 });
  else if (i < 9) {
    // the first line of defence, what is left of it
    for (let q = 0; q < 3; q++) hulk(pick2(R, ['efr', 'ally', 'ebs']), -26 - R() * 70, -30 + R() * 40, 0.8 + R() * 1.4);
    hulk('ally', 8 + R() * 16, -16 - R() * 10, 0.9);
    for (let q = 0; q < 16; q++) hulk(pick2(R, ['box', 'mod', 'box']), -70 + R() * 95, -34 + R() * 26, 0.3 + R() * 0.9);
  } else if (i < 17) {
    // asteroid mine: a river of rock, lamps and modules bolted to the big ones
    for (let q = 0; q < 24; q++) {
      const s = 0.5 + R() ** 3 * 11,
        x = -90 + R() * 118;
      A(
        'rock',
        x,
        s > 3 && x > -24 ? -34 : -30 + (R() - 0.4) * 30 - abs(x) * 0.05,
        -R() * CH,
        R() * 6,
        R() * 6,
        0,
        s,
        s * (0.7 + R() * 0.6),
        s,
        [0.85, 0.8, 0.82],
        0,
        0.02 + 0.25 / (1 + s),
      );
    }
    if (i % 3 === 1) {
      A('rock', -52, -14, -20, 0.4, 1, 0, 13, 9, 13, [0.8, 0.76, 0.76]);
      for (let q = 0; q < 5; q++) A('mod', -46 + q * 4, -2 + sin(q) * 1.5, -20 - q * 2, 0.2, q, 0.1, 1.5, 1.5, 1.5);
      A('mast', -52, -6, -20, 0, 0, 0, 14, 14, 14);
    }
  } else {
    // clear space, the enemy line drawn up in the distance
    if (i % 4 === 0) A('ebs', -96, 6 - R() * 26, -20, 0, PI * 0.92, 0.1, 1.15, 1.15, 1.15);
    if (i % 4 === 2) A('efr', -60 - R() * 40, -20 + R() * 40, -20, 0, PI, 0, 1.6, 1.6, 1.6);
    for (let q = 0; q < 5; q++) {
      const s = 0.3 + R() ** 2 * 2.6;
      A('rock', -70 + R() * 96, -36 + R() * 24, -R() * CH, R() * 6, R() * 6, 0, s, s, s, [0.85, 0.8, 0.85], 0, 0.2);
    }
  }
}

// ---------- 6: the moon ----------
const GREY = [0.95, 0.95, 1];
const convoy = (K) => {
  // two lanes of the haul road, each with its own speed
  for (const [x, v] of [
    [-1.35, 5],
    [1.35, -7],
  ])
    K.A('rover', x, LAND - 0.2, -9 + v, 0, v > 0 ? PI : 0, 0, 0.82, 0.82, 0.82, WHITE, 0, 0, { mz: v, road: x });
};
const square = (R) => (((R() * 4) | 0) * PI) / 2;
const moonbase = districts([
  // highlands, first seen from orbit: lone outposts in all that grey
  [
    16,
    (K, i) => {
      K.rocks(34, -90, 60, 0.5, 9, GREY);
      convoy(K);
      if (i % 5 === 1) {
        K.clump(6, (i % 2 ? -1 : 1) * 22 - 4, -20, 9, (x, z) => K.put('dome', x, z, 2 + K.R() * 2, { y: -0.5 }));
        K.put('mast', -34, -20, 22, { ry: 0 });
      }
    },
  ],
  // the settlement: domes grown together around one great dome
  [
    5,
    (K, i) => {
      convoy(K);
      if (i === 2) K.put('dome2', -50, -20, 15, { y: -1 });
      K.clump(7, -30, -20, 19, (x, z, q) => K.put(K.R() < 0.7 ? 'dome' : 'dome2', x, z, lerp(6, 2.2, q), { y: -0.5 }));
      K.clump(5, 21, -20, 9, (x, z, q) => K.put('dome', x, z, lerp(3.6, 1.8, q), { y: -0.5 }));
      for (let q = 0; q < 9; q++) K.put('mod', K.side() * (17 + K.R() * 24), -K.R() * CH, 1.3, { y: -0.5, ry: square(K.R) });
      K.A('pipe', -17, -16.6, -20, 0, 0, 0, 1.2, 1.2, 40);
    },
  ],
  // the foundry: tanks, pipework, spoil heaps
  [
    5,
    (K, i) => {
      convoy(K);
      if (i % 2 === 0) K.put('tanks', -28, -20, 1.05, { y: -0.4, ry: 0 });
      if (i === 3) K.put('tanks', 24, -20, 0.8, { y: -0.4, ry: 0 });
      for (const [x, y, s] of [
        [-17, -16.6, 1.2],
        [-19.4, -15.2, 0.7],
        [15, -16.8, 0.9],
      ])
        K.A('pipe', x, y, -20, 0, 0, 0, s, s, 40);
      for (let q = 0; q < 10; q++)
        K.put('box', K.side() * (18 + K.R() * 30), -K.R() * CH, 1.4 + K.R() * 2.4, { y: -0.6, ry: square(K.R), sy: 0.6 + K.R() });
      K.clump(9, 26, -20, 8, (x, z, q) => K.put('rock', x, z, lerp(4, 1.2, q), { y: -1, t: [0.55, 0.53, 0.52] }));
      if (i % 3 === 1) K.A('crane', -42, LAND, -20, 0, 1, 0, 0.8, 0.7, 0.8, WHITE, 0, 0, { sw: 0.8, w: 0.2 });
    },
  ],
  // launch field
  [
    5,
    (K, i) => {
      convoy(K);
      K.put('pad', i % 2 ? -34 : -52, -20, 1.05, { y: -0.4, ry: 0.4 });
      if (i % 2 === 0) K.put('pad', 23, -20, 0.8, { y: -0.4, ry: 0.4 });
      K.put('lander', i % 2 ? 17 : -21, -20, 1.6, { y: -0.2 });
      for (let q = 0; q < 3; q++) K.put('mast', -26 - K.R() * 40, -K.R() * CH, 16 + K.R() * 14, { y: -0.5, ry: 0 });
      K.rocks(7, -70, 50, 0.4, 2, GREY);
    },
  ],
  // the listening ground: dishes turning together
  [
    4,
    (K, i) => {
      convoy(K);
      [-20, -36, -52, 18, 34].forEach((x, a) => {
        for (const z of [-10, -30]) K.A('dish', x, -0.5, z + (a % 2) * 5, 0, 0.6, 0, 2.1, 2.1, 2.1, WHITE, 1, 0, { ry: 0.12 });
      });
      if (i === 2) K.put('dome2', -70, -20, 9, { y: -1 });
    },
  ],
  // the rim: hills close in, wreckage of earlier landings
  [
    99,
    (K, i) => {
      convoy(K);
      K.rocks(26, -80, 60, 0.6, 10, [0.9, 0.9, 0.95]);
      if (i % 5 === 1) K.put('lander', -20, -20, 1.8, { y: -0.6, rz: 0.5, rx: 0.3, t: [0.6, 0.58, 0.56] });
      if (i % 5 === 3) K.put('mast', 18, -20, 20, { ry: 0, rz: 0.25 });
      if (i % 6 === 4) K.clump(4, -32, -20, 9, (x, z) => K.put('dome', x, z, 2 + K.R() * 2, { y: -0.5 }));
    },
  ],
]);

// ---------- 7: the fortress ----------
const pipes = (K, list) => {
  for (const [x, y, s] of list) K.A('pipe', x, y, -20, 0, 0, 0, s, s, 40);
};
function hull(K, tint = 1) {
  for (let y = 0; y < 5; y++)
    for (let z = 0; z < 4; z++)
      K.A('wallp', -44 + K.R() * 2.4, -19 + y * 9.2, -z * 10 - 5, 0, 0, 0, 1.6, 1.02, 1.04, [
        (0.85 + K.R() * 0.3) * tint,
        0.9 * tint,
        0.95 * tint,
      ]);
}
function machines(K, n, x0, w, h0, h1) {
  for (let i = 0; i < n; i++) {
    const h = h0 + K.R() * (h1 - h0);
    K.A(
      'greb' + pick2(K.R, ['', '1', '2']),
      K.side() * (x0 + K.R() * w),
      -0.15,
      -K.R() * CH,
      0,
      square(K.R),
      0,
      1.4 + K.R() * 3,
      h,
      1.4 + K.R() * 3,
      [0.85 + K.R() * 0.3, 0.87 + K.R() * 0.3, 0.9 + K.R() * 0.3],
      1,
    );
  }
}
function vent(K, x, y, s) {
  K.A('turb2', x, y, -20, 0, PI / 2, 0, s, s, s * 0.8);
  K.A('fan', x + 0.9, y, -20, 0, PI / 2, 0, s * 1.16, s * 1.16, s, WHITE, 0, 0, { rz: 3.4, ord: 'YXZ' });
}
// a ladle of molten metal
function melt(x, y, z, t) {
  S1.add(SP.GLOW, x, y + 2, z, 13 + sin(t * 3), 1.6, 0.5, 0.1, 0.8);
  if (often(0.5))
    pt(SP.GLOW, x + rnd(-4, 4), y + 2, z + rnd(-4, 4), rnd(-2, 2), rnd(5, 13), SCR(), 0.2, 0, 2.4, 0.9, 0.2, 1, rnd(0.6, 1.3), 6);
}
const fortress = districts([
  [22, (K) => hull(K)],
  // the port: warships in their berths
  [
    8,
    (K, i) => {
      hull(K);
      pipes(K, [[-38, 10, 1.6]]);
      for (const s of [-1, 1]) {
        if ((i + (s > 0)) % 2)
          K.A(i % 3 ? 'efr' : 'ally', s * 20 - 3, -11 + K.R() * 3, -20, 0, s * 0.12 + (i % 2 ? PI : 0), 0, 1.7, 1.7, 1.7);
        else {
          K.A('crane', s * 21 - 3, LAND - 0.4, -20, 0, s * 1.4, 0, 0.62, 0.6, 0.62, WHITE, 0, 0, { sw: 0.8, w: 0.35 });
          K.A('pad', s * 20 - 3, LAND - 0.6, -16, 0, 0, 0, 0.8, 0.8, 0.8);
        }
        for (let q = 0; q < 5; q++) {
          K.A('lite', s * 9.6, LAND - 0.4, -q * 8 - 4, 0, 0, 0, 0.12, 0.1, 1.6, [2, 0.9, 0.3]);
          if (K.R() < 0.5) stack(K, s * (13.5 + K.R() * 2), -q * 8 - 4, 0, 1 + ((K.R() * 3) | 0));
        }
      }
    },
  ],
  // the foundry: presses hammering beside the trench, glowing ladles
  [
    8,
    (K, i) => {
      hull(K, 0.8);
      pipes(K, [
        [-38, -9, 2.4],
        [-13, -17, 1.3],
        [14.5, -17, 1.6],
      ]);
      machines(K, 26, 16, 18, 0.6, 2.4);
      for (let q = 0; q < 6; q++)
        K.A('greb1', (q % 2 ? -1 : 1) * (13.4 + (q % 3) * 1.7), -19, -4 - q * 6, 0, 0, 0, 2, 5, 2, [1.1, 0.9, 0.75], 0, 0, {
          up: 4.4,
          w: 1.1 + q * 0.23,
        });
      if (i % 2) K.A('tanks', -25, LAND - 0.4, -20, 0, 0, 0, 0.95, 0.95, 0.95);
      K.A('dome2', i % 2 ? 24 : -30, -16, -20, PI, 0, 0, 7, 3, 7, [0.6, 0.5, 0.45], 0, 0, { f: melt });
    },
  ],
  // the lungs: a hall of fans
  [
    8,
    (K, i) => {
      hull(K, 1.1);
      vent(K, -38.5, i % 2 ? 9 : -4, 1.7);
      if (i % 2 === 0) vent(K, -38.5, 16, 1);
      machines(K, 18, 12, 24, 0.4, 1);
      for (let q = 0; q < 8; q++)
        K.A('lite', K.side() * (12 + K.R() * 18), -0.1, -q * 5, 0, 0, 0, 0.14, 3 + K.R() * 7, 0.14, [0.2, 1, 2.2], 1);
    },
  ],
  // the arsenal: turrets and hulls racked in rows
  [
    7,
    (K, i) => {
      hull(K, 0.9);
      pipes(K, [[-38, 14, 1.6]]);
      for (let q = 0; q < 4; q++) for (const x of [-16, -24, 17]) K.A('turr', x, LAND - 0.8, -5 - q * 10, 0, 0, 0, 1.1, 1.1, 1.1);
      for (let y = 0; y < 3; y++) K.A(i % 2 ? 'ally' : 'efr', -34, -12 + y * 10, -20, 0, i % 2 ? 0 : PI, 0, 1.3, 1.3, 1.3);
      machines(K, 10, 28, 8, 0.8, 1.8);
    },
  ],
  // the last corridor: ribs closing round the core
  [
    99,
    (K, i) => {
      hull(K, 0.85);
      pipes(K, [
        [-38, -9, 2.4],
        [-38, 10, 1.6],
        [-13, -17, 1.3],
        [14.5, -17, 1.6],
      ]);
      for (const z of i % 2 ? [-10, -30] : [-20]) K.A('rib', -36, -20, z);
      machines(K, 38, 11, 22, 0.5, 1.9);
      if (i % 4 === 2) vent(K, -38.5, 2, 1.5);
    },
  ],
]);

// ---------- 8: the Ark ----------
const glass = (R) => pick2(R, [WHITE, [0.7, 1.3, 1.2], [1.4, 0.8, 1.2]]);
const spires = (K, n, x0, x1, thick, s0, s1) => K.wood(['spire'], n, x0, x1, thick, s0, s1, { path: 9, y: -0.6, t: glass });
const ark = districts([
  [14, (K) => spires(K, 30, -60, 40, 0.6, 2, 5)],
  // a thicket of glass
  [
    5,
    (K, i) => {
      spires(K, 110, -80, 46, 0.9, 2, 7);
      if (i === 2) K.A('arch', -36, -20, -20, 0, 0, 0, 1.3, 1.9, 1.5);
    },
  ],
  // the measured plain: slabs on an exact grid, which nothing natural would do
  [
    6,
    (K, i) => {
      [-20, -32, -44, -56, -68, 20, 32].forEach((x, a) => {
        for (let q = 0; q < 4; q++)
          K.A('mono', x, -1, -5 - q * 10, 0, 0, 0, 3.4, 9 + 26 * abs(sin(a * 1.7 + (K.k * 4 + q) * 0.35)), 3.4, WHITE, 1);
      });
      if (i === 3) K.A('halo', 0, -17, -20, PI / 2, 0, 0, 9, 9, 9, WHITE, 0, 0.1);
    },
  ],
  // the nursery: pods that breathe
  [
    6,
    (K) => {
      K.clump(9, -26, -20, 20, (x, z, q) => K.put('pods', x, z, lerp(2.1, 0.8, q), { y: -0.5, t: glass(K.R), an: { br: 0.09 } }));
      K.clump(4, 20, -20, 9, (x, z) => K.put('pods', x, z, 1 + K.R() * 0.6, { y: -0.5, t: glass(K.R), an: { br: 0.12 } }));
      spires(K, 14, -70, 40, 0.5, 1.4, 3);
    },
  ],
  // the cathedral: arches and turning rings
  [
    6,
    (K, i) => {
      K.A('arch', i % 2 ? -36 : -30, -20, -20, 0, 0, 0, 1.3, 1.9, 1.5);
      if (i % 2) K.A('halo', -52, 10, -20, 0, 0.5, 0, 15, 15, 15, WHITE, 0, 0.1);
      else K.A('halo', 0, -17, -20, PI / 2, 0, 0, 9, 9, 9, WHITE, 0, 0.1);
      for (let q = 0; q < 9; q++) {
        const s = 1 + K.R() * 2.6;
        K.A(
          'octa',
          K.side() * (18 + K.R() * 44),
          -4 + K.R() * 28,
          -K.R() * CH,
          0,
          K.R() * 6,
          0,
          s,
          s * 1.6,
          s,
          glass(K.R),
          0,
          0.6,
        );
      }
      spires(K, 16, -70, 44, 0.6, 2, 5);
    },
  ],
  // the threshold: almost empty
  [
    99,
    (K, i) => {
      spires(K, 26, -80, 46, 0.45, 2, 6);
      if (i % 4 === 1) K.A('halo', -46, 8, -20, 0, 0.5, 0, 13, 13, 13, WHITE, 0, 0.1);
      if (i % 5 === 3) K.A('mono', -34, -1, -20, 0, 0.3, 0, 7, 40, 7, WHITE, 1);
    },
  ],
]);

const decorGen = [city, islands, mountains, temple, orbit, moonbase, fortress, ark];
