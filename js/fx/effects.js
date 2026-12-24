// Timed effects: splashes, dust, pillars, bolts, cannons

const FX = [];
const fx = (life, f, delay = 0) => {
  if (!SIM.on) FX.push({ t: -delay, life, f });
};
function runFx(dt) {
  for (let i = FX.length - 1; i >= 0; i--) {
    const e = FX[i],
      p = e.t;
    e.t += dt;
    if (e.t < 0) continue;
    e.f(clamp(e.t / e.life), e.t, dt, p <= 0);
    if (e.t >= e.life) FX.splice(i, 1);
  }
}
const later = (s, f) => {
  let d = 0;
  fx(
    0.01,
    () => {
      if (!d) {
        d = 1;
        f();
      }
    },
    s,
  );
};
let GY = -18;
const _rg = new Float32Array(51 * 3);
// a ring lying in the horizontal plane
function ringXZ(x, y, z, r, w, c, a) {
  for (let i = 0; i < 41; i++) {
    const q = (i / 40) * TAU;
    _rg[i * 3] = x + cos(q) * r;
    _rg[i * 3 + 1] = y;
    _rg[i * 3 + 2] = z + sin(q) * r;
  }
  RW.add(_rg, 41, w, c[0], c[1], c[2], a);
}
function ringUp(x, y, z, r, w, c, a, n = [0, 0, 1]) {
  // ring facing direction n
  const t = abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  let ux = n[1] * t[2] - n[2] * t[1],
    uy = n[2] * t[0] - n[0] * t[2],
    uz = n[0] * t[1] - n[1] * t[0];
  const l = hypot(ux, uy, uz);
  ux /= l;
  uy /= l;
  uz /= l;
  const vx = n[1] * uz - n[2] * uy,
    vy = n[2] * ux - n[0] * uz,
    vz = n[0] * uy - n[1] * ux;
  for (let i = 0; i < 41; i++) {
    const q = (i / 40) * TAU,
      C = cos(q) * r,
      S = sin(q) * r;
    _rg[i * 3] = x + ux * C + vx * S;
    _rg[i * 3 + 1] = y + uy * C + vy * S;
    _rg[i * 3 + 2] = z + uz * C + vz * S;
  }
  RW.add(_rg, 41, w, c[0], c[1], c[2], a);
}
const SCR = () =>
  gm.state === 'play'
    ? gm.spd * (gm.phase === 'boss' ? 0.8 : 1)
    : gm.state === 'opening'
      ? SHOTS[gm.si].spd
      : gm.state === 'end' && ENDS[gm.si]
        ? ENDS[gm.si].spd
        : 26;
// ---- water ----
function splash(x, z, k = 1, y = GY) {
  if (SIM.on) return;
  const n = min(40, (14 * k) | 0);
  for (let i = 0; i < n; i++) {
    const a = rnd(TAU),
      r = rnd(0.9, 1.7) * k * 1.3,
      v = rnd(8, 17) * sqrt(k);
    pt(
      SP.PUFF,
      x + cos(a) * r,
      y,
      z + sin(a) * r,
      cos(a) * rnd(1, 5) * sqrt(k),
      v,
      sin(a) * rnd(1, 5) * sqrt(k) + SCR() * 0.5,
      k * rnd(0.35, 0.8),
      k * 1.2,
      0.8,
      0.9,
      0.97,
      0.5,
      rnd(0.6, 1.2),
      1.5,
    );
    parts.length && ((parts[parts.length - 1].g = 0.95), (parts[parts.length - 1].gv = 22));
  }
  for (let i = 0; i < n * 1.6; i++) {
    const a = rnd(TAU),
      v = rnd(8, 24) * sqrt(k);
    pt(
      SP.STREAK,
      x,
      y,
      z,
      cos(a) * rnd(2, 9) * sqrt(k),
      v,
      sin(a) * rnd(2, 9) * sqrt(k),
      0.05 + 0.03 * k,
      0,
      0.7,
      0.95,
      1.1,
      0.9,
      rnd(0.6, 1.2),
      0.6,
      0.035,
    );
    parts.length && (parts[parts.length - 1].gv = 26);
  }
  let zz = z;
  fx(1.7, (u, t, dt) => {
    zz += SCR() * dt;
    ringXZ(x, y + 0.15, zz, k * (1.5 + u * 6), k * 0.45 * (1 - u) + 0.1, [0.45, 0.68, 0.78], (k > 2 ? 0.5 : 0.16) * (1 - u));
  });
  sfx('splash', min(1, 0.3 + k * 0.2));
}
function boil(x, z, k, life) {
  fx(life, (u, t, dt) => {
    const w = u * k;
    for (let i = 0; i < 3; i++) {
      const a = rnd(TAU),
        r = sqrt(rnd()) * w * 1.2;
      pt(
        SP.PUFF,
        x + cos(a) * r,
        GY + 0.2,
        z + t * SCR() * 0 + sin(a) * r,
        0,
        rnd(1, 4),
        SCR() * 0.9,
        rnd(0.5, 1.2),
        1.4,
        0.75,
        0.9,
        0.95,
        0.5,
        rnd(0.4, 0.9),
      );
    }
    ringXZ(x, GY + 0.2, z, w * (1.1 + 0.1 * sin(t * 14)), 0.3, [0.35, 0.75, 0.8], 0.5 * u);
    S1.add(SP.GLOW, x, GY + 0.6, z, w * 1.9, 0.05, 0.32, 0.36, u * 0.8);
  });
}
// ---- dust, snow, sparks, light pillars ----
function dust(x, y, z, k, c = [0.42, 0.36, 0.3], up = 6) {
  if (SIM.on) return;
  for (let i = 0; i < min(26, 9 * k); i++) {
    const a = rnd(TAU),
      v = rnd(2, 8) * sqrt(k);
    pt(
      SP.PUFF,
      x + cos(a) * k * 0.6,
      y + rnd(k * 0.4),
      z + sin(a) * k * 0.6,
      cos(a) * v,
      rnd(1, up),
      sin(a) * v + SCR() * 0.6,
      k * rnd(0.7, 1.4),
      k * 2.2,
      ...c,
      0.55,
      rnd(1, 2.2),
      1.5,
    );
  }
}
function rubble(x, y, z, k, n = 6) {
  if (!SIM.on)
    for (let i = 0; i < n && debris.length < 120; i++)
      debris.push({
        x: x + rnd(-k, k),
        y,
        z: z + rnd(-k, k),
        vx: rnd(-6, 6),
        vy: rnd(8, 20),
        vz: rnd(-6, 6),
        rx: rnd(6),
        ry: rnd(6),
        vr: rnd(3, 9),
        s: rnd(0.3, 0.8) * k,
        t: rnd(1.2, 2.2),
        rk: 1,
      });
}
function pillar(x, z, h, w, c, life, y = GY) {
  fx(life, (u, t) => {
    const a = sin(u * PI) ** 0.5;
    RW.line(x, y, z, x, y + h, z, w * (1 + 0.1 * sin(t * 30)), ...c, 0.55 * a);
    RW.line(x, y, z, x, y + h, z, w * 0.35, ...c, 0.9 * a);
    ringXZ(x, y + 0.3, z, w * (1 + u * 2.4), 0.25, c, a * 0.8);
  });
}
function bolt(a, b, c = [0.6, 0.5, 1.6], w = 0.3, life = 0.38) {
  const pts = new Float32Array(16 * 3),
    sd = Array.from({ length: 32 }, () => rnd(-1, 1));
  const L = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  fx(life, (u, t) => {
    const fl = t % 0.07 < 0.045 ? 1 : 0.3;
    for (let i = 0; i < 16; i++) {
      const q = i / 15,
        j = sin(q * PI) * L * 0.09;
      pts[i * 3] = lerp(a[0], b[0], q) + sd[(i + ((t * 18) | 0)) % 32] * j;
      pts[i * 3 + 1] = lerp(a[1], b[1], q) + sd[(i * 3 + 5 + ((t * 18) | 0)) % 32] * j;
      pts[i * 3 + 2] = lerp(a[2], b[2], q) + sd[(i * 7 + 2) % 32] * j;
    }
    RW.add(pts, 16, w * 3, ...c, 0.35 * fl * (1 - u));
    RW.add(pts, 16, w, ...c.map((v) => v * 1.3), fl * (1 - u * 0.6));
  });
  light(...b, ...c, 7, 0.3);
}
// ---- capital-ship cannon: charge, lance, helix, chained impacts ----
function cannon(a, b, o = {}) {
  const c = o.c || [0.25, 0.95, 1.3],
    w = o.w || 1.1,
    ch = o.ch ?? 0.7,
    du = o.du || 1.1,
    A = [...a],
    B = [...b],
    d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]],
    L = hypot(...d),
    D = d.map((v) => v / L);
  const h1 = new Float32Array(40 * 3);
  fx(
    ch,
    (u, t) => {
      const s = u * u;
      S1.add(SP.FLARE, ...A, w * 7 * s, ...c, 1, t * 3);
      S1.add(SP.GLOW, ...A, w * 5 * s, ...c, 0.8);
      for (let i = 0; i < 3; i++) {
        const q = rnd(TAU),
          r = w * rnd(3, 7) * (1.1 - u);
        S1.add(
          SP.STREAK,
          A[0] + cos(q) * r,
          A[1] + sin(q) * r,
          A[2] + rnd(-r, r) * 0.5,
          0.08,
          ...c,
          0.9,
          0,
          0,
          -cos(q) * 1.2,
          -sin(q) * 1.2,
          0,
        );
      }
      ringUp(...A, w * (5 - 4 * u), 0.12, c, u, D);
    },
    o.dl || 0,
  );
  let hit = 0;
  fx(
    du,
    (u, t, dt) => {
      const g = min(1, t * 9) * (1 - smooth(0.75, 1, u)),
        e = min(1, t * 5.5),
        f = 1 + 0.09 * sin(t * 70);
      const E = [A[0] + d[0] * e, A[1] + d[1] * e, A[2] + d[2] * e];
      RW.line(...A, ...E, w * 3.4 * g * f, ...c.map((v) => v * 0.55), 0.38 * g);
      RW.line(...A, ...E, w * 1.5 * g, ...c, 0.85 * g);
      RW.line(...A, ...E, w * 0.55 * g, 1.3, 1.4, 1.5, g);
      for (let k = 0; k < 2; k++) {
        for (let i = 0; i < 40; i++) {
          const q = (i / 39) * e,
            an = q * L * 0.55 - t * 16 + k * PI,
            r = w * 1.5 * g * (0.7 + 0.3 * sin(q * 9));
          const sx = -D[2] * cos(an) + D[0] * D[1] * 0,
            sy = sin(an),
            sz = D[0] * cos(an);
          h1[i * 3] = A[0] + d[0] * q + sx * r;
          h1[i * 3 + 1] = A[1] + d[1] * q + sy * r;
          h1[i * 3 + 2] = A[2] + d[2] * q + sz * r;
        }
        RW.add(h1, 40, w * 0.13, ...c.map((v) => v * 1.2), 0.8 * g);
      }
      S1.add(SP.FLARE, ...A, w * 7 * g, ...c, 1, -t * 2);
      S1.add(SP.GLOW, ...A, w * 6 * g, ...c, 0.8);
      if (e >= 1) {
        S1.add(SP.FLARE, ...B, w * 8 * g * f, ...c.map((v) => v * 1.2), 1, t * 5);
        if (!hit) {
          hit = 1;
          if (o.hit !== 0) {
            boom(...B, w * (o.hit || 2), undefined, o.q);
            for (let i = 1; i < 4; i++)
              later(i * 0.16, () =>
                boom(B[0] + rnd(-3, 3) * w, B[1] + rnd(-2, 2) * w, B[2] + rnd(-3, 3) * w, w * rnd(0.9, 1.7), undefined, true),
              );
          }
          light(...B, ...c, 16, 0.6);
        }
        for (let i = 0; i < 2; i++)
          pt(
            SP.STREAK,
            ...B,
            rnd(-20, 20),
            rnd(-14, 14),
            rnd(-20, 20),
            0.1 * w,
            0,
            ...c.map((v) => v * 1.3),
            1,
            rnd(0.2, 0.5),
            1.5,
            0.05,
          );
      }
      light(...A, ...c, 3, 0.08);
    },
    (o.dl || 0) + ch,
  );
  later((o.dl || 0) + ch, () => sfx('beam', o.v || 0.5));
}
// ---- a very large explosion in stages ----
function mega(x, y, z, k = 3, c = [1, 0.55, 0.22]) {
  if (SIM.on) return;
  flash(0.16, [1, 0.9, 0.75]);
  shakeIt(0.7);
  sfx('big');
  shock(x, y, z, 0.05);
  light(x, y, z, ...c, 10, 1);
  for (let i = 0; i < 9; i++)
    later(i * 0.09, () =>
      boom(x + rnd(-1, 1) * k * 1.5, y + rnd(-0.6, 1.4) * k, z + rnd(-1, 1) * k * 1.5, k * rnd(0.5, 0.95), c, true),
    );
  let zz = z;
  fx(1.5, (u, t, dt) => {
    zz += SCR() * dt * 0.6;
    ringXZ(x, y, zz, k * (1 + u * 11), k * 0.5 * (1 - u) + 0.1, [1.2, 0.75, 0.4], (1 - u) * 0.8);
    S1.add(SP.GLOW, x, y + k * u * 2, zz, k * (4 + u * 3), ...c, (1 - u) * 0.9);
  });
  for (let i = 0; i < 22; i++)
    pt(
      SP.PUFF,
      x + rnd(-k, k) * 0.6,
      y,
      z + rnd(-k, k) * 0.6,
      rnd(-2, 2),
      rnd(3, 11) * sqrt(k) * 0.6,
      6,
      k * rnd(0.5, 0.9),
      k * 0.9,
      0.12,
      0.1,
      0.1,
      0.6,
      rnd(1.6, 2.8),
      1,
    );
}
// ---- background actors ----
const flyby = (n, s, life, path, o = {}) =>
  fx(
    life,
    (u, t, dt, first) => {
      const p = path(u, t),
        q = path(min(1, u + 0.01), t + 0.01 * life);
      if (u > 0.985) return;
      drawDir(n, ...p, q[0] - p[0], q[1] - p[1], q[2] - p[2] - 1e-4, 0, 1, 0, o.roll ? o.roll(u) : 0, s);
      if (o.eng) {
        S1.add(
          SP.GLOW,
          p[0] - (q[0] - p[0]) * o.eng,
          p[1] - (q[1] - p[1]) * o.eng,
          p[2] - (q[2] - p[2]) * o.eng,
          s * 1.2,
          ...(o.ec || [1.2, 0.5, 0.2]),
          1,
        );
      }
      if (o.f) o.f(u, t, p, dt);
    },
    o.dl || 0,
  );
const arc = (a, b, h) => (u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u) + 4 * h * u * (1 - u), lerp(a[2], b[2], u)];

// ---------- entrances ----------
const STY = ['street', 'sea', 'snow', 'ruin', 'warp', 'moon', 'fort', 'portal'];
const DC = {
  cloud: [0.95, 0.93, 0.97],
  street: [0.36, 0.33, 0.36],
  sea: [0.8, 0.92, 0.96],
  snow: [0.85, 0.86, 0.95],
  ruin: [0.42, 0.36, 0.24],
  moon: [0.42, 0.42, 0.43],
  fort: [0.15, 0.11, 0.09],
  warp: [0.5, 0.8, 1.2],
  portal: [0.3, 0.16, 0.5],
};
function erupt(st, x, z, k, y = GY) {
  if (st === 'cloud') {
    for (let i = 0; i < 4; i++) dust(x + rnd(-2, 2) * k, y, z + rnd(-2, 2) * k, k * 1.1, CLC[gm.stage], 9);
  } else if (st === 'sea') splash(x, z, k, y);
  else if (st === 'snow') dust(x, y, z, k * 1.4, DC.snow, 12);
  else if (st === 'street') {
    dust(x, y, z, k, DC.street, 5);
    rubble(x, y, z, k * 0.6, 7);
    ringFx(x, y, z, k, [1, 0.6, 0.3]);
  } else if (st === 'ruin') {
    dust(x, y, z, k * 1.2, DC.ruin, 7);
    rubble(x, y, z, k * 0.8, 9);
    pillar(x, z, 60, k * 0.8, [0.1, 0.75, 0.62], 1.6, y);
  } else if (st === 'moon') {
    dust(x, y, z, k * 1.5, DC.moon, 9);
    rubble(x, y, z, k * 0.7, 8);
  } else if (st === 'fort') {
    dust(x, y, z, k * 0.8, [0.2, 0.13, 0.1], 10);
    for (let i = 0; i < 20; i++)
      pt(SP.STREAK, x, y, z, rnd(-9, 9), rnd(8, 24), rnd(-9, 9), 0.07, 0, 2, 0.8, 0.25, 1, rnd(0.4, 0.9), 1, 0.04);
    ringFx(x, y, z, k, [1.4, 0.5, 0.15]);
  }
  if (st !== 'sea') sfx('boom', 0.6);
}
function ringFx(x, y, z, k, c) {
  fx(0.9, (u) => ringXZ(x, y + 0.3, z, k * (1 + u * 7), k * 0.4 * (1 - u) + 0.1, c, (1 - u) * 0.8));
}
