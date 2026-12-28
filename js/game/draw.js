// Drawing the player, enemies and shots

// ---------- drawing ----------
const _r = new Float32Array(90);
function drawShip(x, y, z, dx, dy, dz, ux, uy, uz, roll, s, thr = 1, fl = 0) {
  drawDir('ship', x, y, z, dx, dy, dz, ux, uy, uz, roll, s, WHITE, fl);
  const B = batches.ship,
    o = (B.n - 1) * 16,
    a = B.a;
  const t = gm.time,
    k = (0.85 + 0.15 * sin(t * 70)) * thr;
  for (const q of [-0.55, 0.55]) {
    const X = a[o] * q + a[o + 4] * 0.02 + a[o + 8] * 2.1 + a[o + 12],
      Y = a[o + 1] * q + a[o + 5] * 0.02 + a[o + 9] * 2.1 + a[o + 13],
      Z = a[o + 2] * q + a[o + 6] * 0.02 + a[o + 10] * 2.1 + a[o + 14],
      L = 1.9 * k;
    S1.add(SP.GLOW, X, Y, Z, 0.62 * s * k, 0.2, 0.8, 1, 1);
    for (let i = 0; i <= 8; i++) {
      const d = i * L * 0.2;
      _r[i * 3] = X + a[o + 8] * d;
      _r[i * 3 + 1] = Y + a[o + 9] * d;
      _r[i * 3 + 2] = Z + a[o + 10] * d;
    }
    RW.add(_r, 9, 0.24 * s, 0.35, 1.3, 1.6, 0.95, 4);
  }
}
// the main laser: width, colour and strength of its core and its halo
const BEAM_LAYERS = [
    [0.6, 0.04, 0.42, 0.6, 0.62],
    [1.18, 0.01, 0.12, 0.19, 0.35],
  ],
  BEAM_THROAT = 7, // points over which it opens from the muzzle to its full width
  BEAM_N = BEAM_THROAT + 11,
  _bw = new Float32Array(BEAM_N),
  _ba = new Float32Array(BEAM_N);
function drawPlayer() {
  if (P.dead) return;
  const vis = !(P.inv > 0 && gm.phase !== 'intro' && gm.phase !== 'clear' && floor(gm.time * 16) % 2);
  const th = view.th,
    c = cos(th),
    fly = gm.fly || 0;
  W3(P.f + fly, P.l);
  const [dx, dy] = shipAim();
  const x = wx,
    y = wy,
    z = wz;
  if (vis)
    (cshadow(P.f + fly, P.l, 0, 1.5),
      drawShip(
        x,
        y,
        z,
        dx,
        dy,
        -1,
        0,
        1,
        0,
        P.bank * c + (gm.roll || 0) - (gm.tilt || 0) * 1.5,
        SHIP_SCALE,
        1 + clamp(P.vf * 0.03, -0.3, 0.6) + fly * 0.02,
      ));
  for (let i = 0; i < P.opt; i++) {
    const o = P.o[i];
    W3(o.f + fly * 0.9, o.l);
    drawE('option', wx, wy, wz, gm.time * 3, gm.time * 4 + i, 0, 0.9);
    S1.add(SP.GLOW, wx, wy, wz, 1.15 + 0.15 * sin(gm.time * 20 + i), 1, 0.45, 0.1, 0.8);
  }
  if (gm.phase !== 'intro' && gm.phase !== 'clear') {
    S2.add(SP.ORB, x, y, z, 0.17, 0.3, 1.4, 1.5);
    if (P.inv > 0.3 && P.sh > 0 && gm.bombT <= 0) S2.add(SP.SHIELD, x, y, z, 2.1, 0.3, 1.2, 1.4, 0.9);
    if (P.beam > 0.02)
      for (let i = -1; i < P.opt; i++) {
        const o = i < 0 ? P : P.o[i],
          w = laserWidth(i) * P.beam;
        if (i < 0) shipNose();
        else W3(o.f + 1, o.l);
        const X = wx,
          Y = wy,
          Z = wz;
        // straight ahead, fading out beyond the edge of the screen
        for (let j = BEAM_THROAT; j < BEAM_N; j++) {
          W3(view.vf + 6 + (j - BEAM_THROAT) * 3, o.l);
          _r[j * 3] = wx;
          _r[j * 3 + 1] = wy;
          _r[j * 3 + 2] = wz;
        }
        const ex = _r[BEAM_THROAT * 3],
          ey = _r[BEAM_THROAT * 3 + 1],
          ez = _r[BEAM_THROAT * 3 + 2];
        // each layer starts as a small rounded glow at the muzzle, so none of it lies over the craft
        for (const [k, r, g, b, a] of BEAM_LAYERS) {
          const W = w * k;
          for (let j = 0; j < BEAM_N; j++) {
            const t = min(1, j / (BEAM_THROAT - 1));
            _bw[j] = W * lerp(0.2, 1, sin((t * PI) / 2));
            _ba[j] = P.beam * a * (1 - max(0, j - BEAM_THROAT) / (BEAM_N - 1 - BEAM_THROAT)) ** 2;
            if (j >= BEAM_THROAT) continue;
            const u = (W * 0.1 + t * w * 2.6) / (Z - ez);
            _r[j * 3] = lerp(X, ex, u);
            _r[j * 3 + 1] = lerp(Y, ey, u);
            _r[j * 3 + 2] = lerp(Z, ez, u);
          }
          RB.add(_r, BEAM_N, _bw, r, g, b, _ba, 1, 1);
        }
        S1.add(SP.FLARE, X, Y, Z - w * 0.5, w * 0.7, 0.1, 0.42, 0.52, 0.8, gm.time * 9);
      }
  }
}
const DEEP = [0.8, 0.8, 0.88];
function drawEntities(dt) {
  for (const e of ens) {
    HO = 0;
    if (e.boss) {
      HO = e.boss.oh || 0;
      const bp = e.pf !== undefined;
      if (bp) BT = e.boss;
      DMG = DMGK(e);
      if (!e.own) {
        if (e.m === 'bTur') {
          const aa = aimA(e.f, e.l),
            a = PI + aa * cos(view.th) - (e.boss.at ? e.boss.at[2] : 0);
          const H = sin(view.th);
          e.ty = (e.ty ?? a) + Math.atan2(sin(a - (e.ty ?? a)), cos(a - (e.ty ?? a))) * min(1, dt * 4);
          drawP('bTurB', e.pf, e.pl, e.h, PI, 0, 0, e.boss.s, WHITE, e.fl);
          drawP('bTurH', e.pf, e.pl, e.h + 0.02, e.ty, -aa * H * 0.8 - 0.1 * sin(gm.time * 2 + e.lf), 0, e.boss.s, WHITE, e.fl);
        } else drawP(e.m, bp ? e.pf : e.f, bp ? e.pl : e.l, e.h, PI + (e.yaw || 0), 0, 0, e.boss.s * (e.s || 1), WHITE, e.fl);
      }
      BT = null;
      DMG = 0;
      if (e === e.boss.core && !e.dead) {
        W3(e.f, e.l, (e.h || 0) + 1);
        S1.add(
          SP.GLOW,
          wx,
          wy,
          wz,
          (3 + 0.5 * sin(gm.time * 6)) * e.boss.s,
          e.inv ? 0.3 : 1.6,
          e.inv ? 0.4 : 0.25,
          e.inv ? 0.6 : 0.35,
          0.55,
        );
        if (e.inv && gm.boss && gm.boss.t > gm.boss.E) S2.add(SP.SHIELD, wx, wy, wz, e.r * 1.6, 0.5, 0.6, 1.2, 0.8);
      }
    } else {
      const sp = e.K.spin;
      if (CRAFT[e.k]) (drawCraft(e), burnHoles(e, dt));
      else if (sp) {
        W3(e.f, e.l, e.h);
        DMG = DMGK(e);
        drawE(
          e.m,
          wx,
          wy,
          wz,
          e.a * sp * 0.7 + e.seed * 6,
          e.a * sp,
          0,
          e.s * (e.k === 'rock' ? 0.9 + e.seed * 0.4 : 1),
          WHITE,
          e.fl,
        );
        DMG = 0;
        cshadow(e.f, e.l, e.h, e.r);
      }
      if (e.drop) {
        W3(e.f, e.l, 0.5);
        S1.add(SP.RING, wx, wy, wz, e.r * 1.7 + 0.2 * sin(gm.time * 8), 1.4, 0.7, 0.2, 0.8, 0, 0.12);
      }
    }
    if (e.tl && e.tl.length > 8) {
      const n = (e.tl.length / 3) | 0;
      for (let i = 0; i < n; i++) {
        W3(e.tl[i * 3], e.tl[i * 3 + 1], e.tl[i * 3 + 2]);
        _r[i * 3] = wx;
        _r[i * 3 + 1] = wy;
        _r[i * 3 + 2] = wz;
      }
      RB.add(_r, n, 0.13, 1, 0.42, 0.15, 0.75, 4);
    }
    if (e.dead) continue;
  }
  HO = 0;
  // locks
  P.locks.forEach((e, i) => {
    W3(e.f, e.l, e.h);
    const j = P.locks.indexOf(e),
      k = i - j;
    S2.add(
      SP.LOCK,
      wx,
      wy,
      wz,
      max(1.1, e.r * 0.85) + k * 0.35 + (e.lk || 0) * 6,
      0.25,
      1.5,
      1.1,
      0.9,
      gm.time * (k % 2 ? -2 : 2) + k * 0.5,
    );
  });
  // homing lasers follow a bezier; the ribbon is a window of the curve
  for (const h of homs) {
    if (h.t < 0) continue;
    const a = max(0, h.t / h.T - 0.42),
      b = min(1, h.t / h.T);
    if (a >= b) continue;
    const c = cos(view.th),
      q = sin(view.th);
    const X1 = h.x + c * h.s + q * h.u,
      Y1 = h.y - q * h.s + c * h.u,
      Z1 = h.z + h.b * 0.4, // fan out ahead of the nose, clear of the wings
      X2 = lerp(h.x, h.ex, 0.6) + c * h.s * 1.3,
      Y2 = lerp(h.y, h.ey, 0.6) - q * h.s * 1.3 + h.u,
      Z2 = lerp(h.z, h.ez, 0.55);
    const n = 16;
    for (let i = 0; i < n; i++) {
      const t = lerp(a, b, i / (n - 1)),
        u = 1 - t,
        k0 = u * u * u,
        k1 = 3 * u * u * t,
        k2 = 3 * u * t * t,
        k3 = t * t * t;
      _r[i * 3] = k0 * h.x + k1 * X1 + k2 * X2 + k3 * h.ex;
      _r[i * 3 + 1] = k0 * h.y + k1 * Y1 + k2 * Y2 + k3 * h.ey;
      _r[i * 3 + 2] = k0 * h.z + k1 * Z1 + k2 * Z2 + k3 * h.ez;
    }
    RB.add(_r, n, 0.32, 0.1, 0.66, 0.82, 0.7, 2, 2);
    if (b < 1) S2.add(SP.GLOW, _r[n * 3 - 3], _r[n * 3 - 2], _r[n * 3 - 1], 0.9, 0.25, 0.8, 0.95, 0.8);
  }
  // shots
  for (const s of pshots) {
    W3(s.f, s.l);
    const c = cos(view.th),
      q = sin(view.th),
      k = 0.022;
    S1.add(
      SP.STREAK,
      wx,
      wy,
      wz,
      s.o ? 0.16 : 0.22,
      s.o ? 1.5 : 0.35,
      s.o ? 0.8 : 1.5,
      s.o ? 0.25 : 1.6,
      1 - smooth(view.vf + 4, view.vf + 36, s.f),
      0,
      0,
      s.vl * k * c,
      -s.vl * k * q,
      -s.vf * k,
    );
  }
  for (const b of ebs) {
    W3(b.f, b.l, b.h);
    const v = 1 + 0.12 * sin(gm.time * 22 + b.f),
      far = b.h ? 0.8 : 1;
    if (b.ty === 1) {
      const k = 0.05,
        c = cos(view.th),
        q = sin(view.th);
      S2.add(SP.NEEDLE, wx, wy, wz, 0.25 * far, ...b.c, 1, 0, 0, b.vl * k * c, -b.vl * k * q, -b.vf * k);
    } else S2.add(SP.ORB, wx, wy, wz, 0.52 * v * far, ...b.c);
  }
  for (const b of beams) {
    const f = b.src.f + b.df,
      l = b.src.l + b.dl,
      L = 95;
    W3(f, l);
    const x = wx,
      y = wy,
      z = wz;
    W3(f - cos(b.a) * L, l + sin(b.a) * L);
    if (b.t < b.warn) {
      const k = b.t / b.warn;
      RB.line(x, y, z, wx, wy, wz, 0.09 + 0.05 * sin(gm.time * 50), ...b.c, 0.5 + 0.4 * k);
      S2.add(SP.GLOW, x, y, z, 2.6 * k, ...b.c.map((v) => v * 2), 1);
    } else {
      const e = min(1, (b.t - b.warn) * 9, (b.warn + b.dur - b.t) * 7);
      RB.line(x, y, z, wx, wy, wz, b.w * 2 * e * (1 + 0.07 * sin(gm.time * 60)), ...b.c.map((v) => v * 1.3), 1);
      S2.add(SP.FLARE, x, y, z, b.w * 5 * e, ...b.c.map((v) => v * 1.7), 1, gm.time * 4);
    }
  }
  for (const t of items) {
    W3(t.f, t.l);
    const c = ITEM[t.k][1],
      s = 1 + 0.08 * sin(gm.time * 8);
    S2.add(SP.ITEM, wx, wy, wz, 1.15 * s, ...c, 1, sin(gm.time * 2) * 0.15);
    S2.add(SP.GLOW, wx, wy, wz, 2.2, ...c, 0.5);
    tag(t.k, wx, wy, wz);
  }
  if (gm.bombT > 0) {
    const r = bombRadius(),
      a = clamp(gm.bombT);
    S2.add(SP.RING, gm.bx, gm.by, gm.bz, r + 1, 0.3, 1.6, 1.4, a, 0, 0.12);
    S2.add(SP.RING, gm.bx, gm.by, gm.bz, r * 0.7 + 1, 1.4, 0.7, 0.2, a * 0.8, 0, 0.08);
    S2.add(SP.GLOW, gm.bx, gm.by, gm.bz, r * 1.1, 0.1, 0.5, 0.45, a * 0.8);
    for (let i = 0; i < 14; i++) {
      const g = (i / 14) * TAU + gm.bombT * 2.4;
      const c = cos(view.th),
        q = sin(view.th),
        l = sin(g),
        f = cos(g);
      RB.line(gm.bx, gm.by, gm.bz, gm.bx + l * c * r, gm.by - l * q * r, gm.bz - f * r, 0.3, 0.3, 1.4, 1.2, a * 0.7);
    }
  }
  if (gm.boss) {
    const b = gm.boss;
    HO = b.oh || 0;
    BT = ATT[gm.stage] ? b : null;
    DMG = clamp((1 - b.hpk) * 0.75);
    b.S.draw(b, b.t);
    DMG = 0;
    stumps(b, dt);
    BT = null;
    HO = 0;
    if (b.parts.length) cshadow(b.f, b.l, b.oh || 0, 6.5 * b.s);
  }
}
// item letters are drawn as simple strokes
const GLY = {
  P: [
    [-0.3, -0.5, -0.3, 0.5],
    [-0.3, 0.5, 0.25, 0.5],
    [0.25, 0.5, 0.25, 0],
    [0.25, 0, -0.3, 0],
  ],
  O: [
    [-0.3, -0.5, -0.3, 0.5],
    [-0.3, 0.5, 0.3, 0.5],
    [0.3, 0.5, 0.3, -0.5],
    [0.3, -0.5, -0.3, -0.5],
  ],
  S: [
    [0.3, 0.5, -0.3, 0.5],
    [-0.3, 0.5, -0.3, 0],
    [-0.3, 0, 0.3, 0],
    [0.3, 0, 0.3, -0.5],
    [0.3, -0.5, -0.3, -0.5],
  ],
  B: [
    [-0.3, -0.5, -0.3, 0.5],
    [-0.3, 0.5, 0.2, 0.5],
    [0.2, 0.5, 0.2, 0.05],
    [-0.3, 0.02, 0.3, 0.02],
    [0.3, 0, 0.3, -0.5],
    [0.3, -0.5, -0.3, -0.5],
  ],
};
const _x = V3(),
  _y = V3();
function tag(k, x, y, z) {
  _x.setFromMatrixColumn(camera.matrixWorld, 0);
  _y.setFromMatrixColumn(camera.matrixWorld, 1);
  const s = 0.85;
  for (const [a, b, c, d] of GLY[k])
    RB.line(
      x + (_x.x * a + _y.x * b) * s,
      y + (_x.y * a + _y.y * b) * s,
      z + (_x.z * a + _y.z * b) * s,
      x + (_x.x * c + _y.x * d) * s,
      y + (_x.y * c + _y.y * d) * s,
      z + (_x.z * c + _y.z * d) * s,
      0.12,
      1.5,
      1.5,
      1.5,
      1,
    );
}
function drawFx(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.age += dt;
    if (p.age >= p.life) {
      parts[i] = parts[parts.length - 1];
      parts.pop();
      continue;
    }
    const d = exp(-p.drag * dt);
    p.vx *= d;
    p.vy *= d;
    p.vz *= d;
    if (p.gv) p.vy -= p.gv * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;
    p.s = max(0.01, p.s + p.ds * dt);
    const k = 1 - p.age / p.life;
    let r = p.r,
      g = p.g,
      b = p.b;
    if (p.t === SP.PUFF && p.a < 0) {
      g *= 0.35 + 0.65 * k;
      b *= k;
    }
    (p.t === SP.FLARE ? S2 : S1).add(
      p.t,
      p.x,
      p.y,
      p.z,
      p.s,
      r,
      g,
      b,
      p.a * (p.t === SP.PUFF ? min(1, k * 1.8) : k),
      p.rot + p.age,
      p.t === SP.PUFF ? p.sd : 0.22,
      p.vx * p.st,
      p.vy * p.st,
      p.vz * p.st,
    );
  }
  for (let i = debris.length - 1; i >= 0; i--) {
    const d = debris[i];
    d.t -= dt;
    if (d.t < 0) {
      debris.splice(i, 1);
      continue;
    }
    d.vy -= (d.rk ? 26 : 12) * dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.z += (d.vz + 8) * dt;
    d.rx += d.vr * dt;
    d.ry += d.vr * 0.7 * dt;
    drawE(d.rk ? 'rock' : 'shard', d.x, d.y, d.z, d.rx, d.ry, 0, d.s * (d.rk ? 0.6 : 1) * min(1, d.t * 3));
    if (rnd() < dt * 14) pt(SP.PUFF, d.x, d.y, d.z, 0, 0, 6, 0.25, 0.9, 1.4, 0.6, 0.25, -1, 0.35);
  }
}
