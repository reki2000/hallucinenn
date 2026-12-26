// Ground height on the CPU, altitude and cloud decks

// ---- terrain height on the CPU (same formulas as the shader) ----
const _rd = (x, y) => {
  let a = 0.55,
    s = 0;
  for (let i = 0; i < 4; i++) {
    const n = 1 - abs(2 * _n(x, y) - 1);
    s += a * n * n;
    [x, y] = [1.6 * x - 1.2 * y, 1.2 * x + 1.6 * y];
    a *= 0.45;
  }
  return s;
};
const crater = (x, y, s, k) => {
  x /= s;
  y /= s;
  const i = floor(x),
    j = floor(y);
  let h = 0;
  for (let b = -1; b <= 1; b++)
    for (let a = -1; a <= 1; a++) {
      const u = i + a,
        v = j + b,
        r = 0.18 + 0.3 * _h(u + 7.7, v + 7.7),
        d = hypot(x - u - 0.25 - 0.5 * _h(u, v), y - v - 0.25 - 0.5 * _h(u + 3.3, v + 3.3)) / r;
      if (d < 1.6) h += r * s * k * (d < 1 ? (d * d - 1) * 0.5 + 0.16 : 0.16 * exp(-(d - 1) * 5));
    }
  return h;
};
const AMP = [5, 0, 9, 6, 0, 7, 9, 7];
// the swell of the land, held flat (AMPK) while a stage passes through a gate
let AMPK = 1;
const prof = (z) => AMP[env ? env.i : 4] * AMPK * (sin(z * 0.0185 + 1) + 0.6 * sin(z * 0.0091 + 2.3));
let BASE = 0,
  SLOPE = 0,
  ALT = 0;
// planned flight altitude: smooth between [time, height] keys while the stage runs
function altPlan() {
  const a = STAGES[gm.stage].alt;
  if (gm.state !== 'play' || gm.phase !== 'run') return gm.phase === 'intro' && gm.state === 'play' ? a[0][1] : 0;
  const t = gm.pt;
  for (let i = a.length - 1; i >= 0; i--)
    if (t >= a[i][0]) {
      const n = a[i + 1];
      return n ? lerp(a[i][1], n[1], smooth(a[i][0], n[0], t)) : a[i][1];
    }
  return a[0][1];
}
const CLB = [13, 14, 14, 12, 0, 0, 0, 11],
  CLC = [[0.2, 0.15, 0.25], [1, 1.02, 1.05], [1.08, 0.8, 0.74], [0.6, 0.55, 0.4], 0, 0, 0, [0.22, 0.12, 0.36]];
const cloudY = () => CLB[env.i] - ALT;
// a cloud deck at a fixed height: seen above when low, punched through in a climb, spread out below when high
function clouds(sc, t) {
  const T = env.i;
  if (!CLB[T] || (gm.state !== 'play' && gm.state !== 'over')) return;
  const y = cloudY(),
    c = CLC[T],
    top = view.th < 0.7,
    al = top ? smooth(7, -5, y) : smooth(16, 8, y);
  if (al > 0.01) {
    const n = (top ? 110 : 84) * quality.fx;
    for (let i = 0; i < n; i++) {
      const L = 230,
        z = ((((AR[(i * 3 + 2) % 900] * L + sc) % L) + L) % L) - L + 42,
        x = -104 + AR[(i * 3) % 900] * (top ? 190 : 122),
        big = 0.5 + 0.5 * sin(x * 0.07 + (z - sc) * 0.045 + sin((z - sc) * 0.021) * 2);
      if (big < 0.22) continue;
      const low = i % 2,
        sh = low ? 0.62 + 0.16 * big : 0.94 + 0.16 * big,
        r = (7 + AR[(i * 3 + 1) % 900] * 9) * (0.55 + 0.75 * big);
      S1.add(
        SP.PUFF,
        x + (low ? r * 0.28 : 0),
        y + (low ? -2.6 : big * 3.4) + sin(t * 0.2 + i) * 0.5,
        z + (low ? r * 0.2 : 0),
        r * (low ? 1.15 : 0.85),
        c[0] * sh,
        c[1] * sh,
        c[2] * (sh + 0.05 * low),
        (top ? 0.56 : 0.66) * al,
        AR[(i * 3 + 1) % 900] * 6 + t * 0.015 * ((i % 5) - 2),
        AR[i % 900],
      );
    }
  }
  const th = exp(-((y / 4.5) ** 2));
  if (th > 0.03) {
    for (let i = 0; i < 20; i++) {
      const L = 80,
        z = ((((AR[i * 5 + 3] * L + sc * 2.2) % L) + L) % L) - L + 34;
      S1.add(
        SP.PUFF,
        -24 + AR[i * 5] * 48,
        y * 0.7 - 7 + AR[i * 5 + 1] * 22,
        z,
        7 + AR[i * 5 + 2] * 8,
        ...c,
        0.42 * th,
        AR[i * 5] * 6,
        AR[i * 5 + 1],
      );
    }
    post.fade = min(1.0, post.fade);
  }
  if (gm.phase === 'run') {
    const up = y < -1;
    if (gm.up !== undefined && gm.up !== up && !SIM.on) {
      radio(up ? 'Breaking through the cloud deck' : 'Descending through cloud');
      sfx('fly');
    }
    gm.up = up;
  } else gm.up = undefined;
}
function updRelief(dt) {
  const s = gm.scroll,
    T = env.i;
  AMPK = gm.state !== 'play' ? 1 : T === 6 ? smooth(1390, 1800, s) : T === 7 ? smooth(1010, 1400, s) : 1;
  let b, sl;
  const calm = gm.boss || gm.phase === 'warn' || gm.state !== 'play' ? 0 : 1;
  updRelief.k = damp(updRelief.k ?? 0, calm, 0.9, dt);
  if (T === 1) {
    b = 1.2 * sin(s * 0.0085 - 1) * updRelief.k;
    sl = 1.2 * 0.0085 * cos(s * 0.0085 - 1) * updRelief.k * 2.2;
  } else {
    b = prof(-(s + 8));
    sl = (prof(-(s + 16)) - prof(-(s - 8))) / 24;
  }
  const pa = ALT;
  ALT = damp(ALT, altPlan(), 2.2, dt);
  const cl = dt > 0 ? clamp((ALT - pa) / dt / max(8, gm.spd), -0.5, 0.5) : 0;
  b += ALT;
  BASE = b;
  SLOPE = damp(SLOPE, sl + cl * 1.3, 3, dt);
  U.uBase.value = b;
  U.uAmp.value = AMP[T] * AMPK;
  GY = T === 1 ? -18 - b : -18 + prof(-(s + 28)) - b;
}
function HT(T, x, z) {
  const sx = walls(T, x, -z);
  switch (T) {
    case 0:
      return -18 - canalJ(-z) * smooth(9.6, 8.6, abs(x)) * 1.4;
    case 1:
      return H1(x, z);
    case 2:
      // the last term is the cutting the railway runs through
      return min(
        -29 + _rd(x * 0.018, z * 0.018) * lerp(20, 66, smooth(12, 75, sx)) - smooth(0, 30, x) * (1 - smooth(34, 60, x)) * 5,
        -14.5 + 80 * smooth(3.5, 26, abs(x + 31)),
      );
    case 3: {
      const w = smooth(30, 62, sx);
      return (
        -18.6 +
        _fb(x * 0.05, z * 0.05) * 2.5 * (1 - smooth(9, 16, 16 - abs(x) + 9)) +
        ((w * floor(_rd(x * 0.02 + 9, z * 0.02 + 9) * 7)) / 7) * 42
      );
    }
    case 5:
      return (
        -19 +
        crater(x, z, 46, 0.55) +
        crater(x + 17, z + 17, 17, 0.5) +
        _fb(x * 0.08, z * 0.08) * 1.6 +
        smooth(50, 120, sx) * 34 * _rd(x * 0.014, z * 0.014)
      );
    case 6:
      return -27 + smooth(8, 11, abs(x)) * (8 + floor(_h(floor(x / 8), floor(z / 8)) * 4) * 1.1) + smooth(38, 42, -x) * 10;
    case 7: {
      const r = _rd(x * 0.022 + 4, z * 0.022 + 4);
      return -25 + lerp(r, floor(r * 9) / 9, 0.75) * lerp(13, 46, smooth(16, 80, sx));
    }
  }
  return -400;
}
const canalJ = (d) => {
  const c = ((d % 960) + 960) % 960;
  return smooth(800, 808, c) * (1 - smooth(952, 960, c));
};
function groundAt(x, z) {
  const T = env.i;
  if (T === 4) return -999;
  const zw = z - gm.scroll;
  let y = HT(T, x, zw) + (T === 1 ? 0 : prof(zw)) - BASE;
  if (T === 1) y = max(y, -18 - BASE);
  if (T === 0) {
    const k0 = floor((gm.scroll - z) / CH);
    for (let k = k0; k <= k0 + 1; k++) {
      const c = env.chunks.get(k);
      if (c)
        for (const o of c)
          if (/^d_[tlm]\d$/.test(o.n) && models[o.n]) {
            const g = models[o.n],
              q = abs(cos(o.ry)) > 0.5;
            if (!g.boundingBox) g.computeBoundingBox();
            const b = g.boundingBox.max,
              hx = (q ? b.x * o.s[0] : b.z * o.s[2]) + 0.3,
              hz = (q ? b.z * o.s[2] : b.x * o.s[0]) + 0.3;
            if (abs(o.x - x) < hx && abs(o.z + gm.scroll - k * CH - z) < hz)
              y = max(y, -18 + b.y * o.s[1] * 0.96 + prof(zw) - BASE);
          }
    }
  }
  return y;
}
const overSea = (x, z) => env.i === 1 && H1(x, z - gm.scroll) < -18.2;
