// Jointed craft: moving parts, attitude, contact shadow

// Bend each filament behind its attachment point as the bell pulses.
const jellyPoints = new Float32Array(18);
function drawJelly(x, y, z, rx, ry, rz, scale, tint = WHITE, flash = 0) {
  drawE('jelly', x, y, z, rx, ry, rz, scale, tint, flash);
  const body = saveM();
  for (let leg = 0; leg < 10; leg++) {
    const angle = leg * TAU / 10;
    const phase = gm.time * 5 + leg * 0.85 + x * 0.16;
    for (let j = 0; j < 6; j++) {
      const t = j / 5;
      const bend = angle + t * (0.4 + sin(phase - t * 3) * 0.7);
      const radius = 0.75 + t * (0.19 + 0.29 * sin(phase - t * 4));
      const p = at(body, cos(bend) * radius, -0.05 - t * (1.5 + leg % 3 * 0.48), sin(bend) * radius);
      jellyPoints[j * 3] = p.x;
      jellyPoints[j * 3 + 1] = p.y;
      jellyPoints[j * 3 + 2] = p.z;
    }
    RW.add(jellyPoints, 6, 0.095 * (typeof scale === 'number' ? scale : scale[0]), 0.63, 0.28, 1.05, 0.9, 4);
  }
}
// Heavy and escort craft wear the hulls named in STAGES.
function capitalHull(bomber) {
  const n = STAGES[gm.stage].hulls?.[bomber ? 0 : 1];
  return n == null ? (bomber ? 'bomB' : 'frig') : 'capital' + n;
}
// ---- joints: hang a child model on the matrix pushed last ----
const _pmx = new THREE.Matrix4(),
  _cmx = new THREE.Matrix4(),
  _v = V3();
const saveM = () => Float32Array.from(LM);
function attach(M, n, x, y, z, rx = 0, ry = 0, rz = 0, s = 1, tint = WHITE, fl = 0, sy = 1) {
  _eu.set(rx, ry, rz, 'YXZ');
  _q.setFromEuler(_eu);
  _p.set(x, y, z);
  _s.set(s, s * sy, s);
  _cmx.compose(_p, _q, _s);
  _pmx.fromArray(M).multiply(_cmx);
  pushRaw(n, _pmx.elements, tint[0], tint[1], tint[2], fl);
}
const at = (M, x, y, z) =>
  _v.set(M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14]);
const flame = (M, x, y, z, s, c = [1.5, 0.6, 0.2]) => {
  const p = at(M, x, y, z);
  S1.add(SP.GLOW, p.x, p.y, p.z, s * (0.9 + 0.15 * sin(gm.time * 60 + x * 9)), ...c, 0.95);
};
// Follow the last segment's tangent, keeping the fork broadside to the viewer.
function drawLevTail(M, t, scale, flash = 0, eye = camera.position) {
  const x = M[12],
    y = M[13],
    z = M[14];
  drawDir(
    'levFluke',
    x,
    y,
    z,
    -M[8],
    -M[9],
    -M[10],
    eye ? eye.x - x : sin(view.th),
    eye ? eye.y - y : cos(view.th),
    eye ? eye.z - z : 0,
    0.23 * sin(t * 4),
    1.65 * scale,
    WHITE,
    flash,
  );
  flame(M, 0, 0, 1.9, 0.65 * scale, [0.1, 1.2, 2]);
}
const burn = (p, k, dt) => {
  if (rnd() < dt * 22) {
    pt(
      SP.PUFF,
      p.x + rnd(-0.3, 0.3) * k,
      p.y,
      p.z,
      rnd(-1, 1),
      rnd(1, 3),
      SCR() * 0.45,
      k * 0.45,
      k * 0.9,
      1.5,
      0.55,
      0.15,
      -1,
      rnd(0.25, 0.5),
    );
    pt(SP.PUFF, p.x, p.y, p.z, rnd(-1, 1), rnd(2, 4), SCR() * 0.55, k * 0.5, k * 1.5, 0.07, 0.065, 0.07, 0.5, rnd(0.7, 1.3));
  }
};
const DMGK = (e) => (e.mhp ? clamp(1 - e.hp / e.mhp) * 0.85 : 0);
// ---- how each craft is posed and what moves on it ----
function aimLocal(e) {
  const a = atan2(P.l - e.l, max(0.5, e.f - P.f));
  const v = clamp(a, -1.25, 1.25);
  e.am = damp(e.am ?? 0, v * cos(view.th), 5, frameDt);
  e.ap = damp(e.ap ?? 0, -v * sin(view.th), 5, frameDt);
  return e.am;
}
const lost = (e, b) => (e.br || 0) & b;
const CRAFT = {
  dart(e, s, T, fl) {
    const roll =
      clamp(e.vl * 0.1, -1.2, 1.2) +
      (e.path === 'swoop' || e.path === 'side'
        ? TAU * smooth(1, 1.7, e.a + e.seed * 0.6)
        : e.path === 'sine'
          ? 0.5 * sin(e.a * 3)
          : 0);
    const sw = clamp((abs(e.vf) + abs(e.vl) - 7) * 0.09, 0, 0.75);
    poseF('dart', e, roll, s, T, fl);
    const M = saveM();
    attach(M, 'dartWR', 0.2, 0, 0.12, 0, -sw, 0.12 * sin(e.a * 7), 1, T, fl);
    attach(M, 'dartWL', -0.2, 0, 0.12, 0, sw, -0.12 * sin(e.a * 7), 1, T, fl);
    flame(M, 0, 0.02, 1.5, 0.62);
  },
  delta(e, s, T, fl) {
    const roll = clamp(e.vl * 0.11, -1.3, 1.3) + (e.path === 'swoop' ? TAU * smooth(1.2, 2, e.a) : 0.35 * sin(e.a * 2.2 + e.i));
    poseF('delta', e, roll, s, T, fl);
    const M = saveM(),
      q = 0.6 * sin(e.a * 4) + clamp(e.vl * 0.06, -0.5, 0.5);
    attach(M, 'flapR', 0.7, 0.02, 0.98, q, 0, 0, 1, T, fl);
    attach(M, 'flapL', -0.7, 0.02, 0.98, -q, 0, 0, 1, T, fl);
    attach(M, 'flapR', 0.3, 0.06, -0.95, -q * 0.6, 0.2, 0.1, 0.6, T, fl);
    attach(M, 'flapL', -0.3, 0.06, -0.95, q * 0.6, -0.2, -0.1, 0.6, T, fl);
    for (const x of [-0.42, 0.42]) flame(M, x, 0.04, 1.4, 0.55);
  },
  drone(e, s, T, fl) {
    W3(e.f, e.l, e.h);
    drawE(
      'drone',
      wx,
      wy,
      wz,
      view.th * 0.6 + 0.55 * sin(e.a * 1.7 + e.seed * 6),
      -e.a * 2.2,
      0.55 * cos(e.a * 1.3 + e.seed * 4),
      s,
      T,
      fl,
    );
    const M = saveM();
    attach(M, 'droneR', 0, 0.12 * sin(e.a * 5), 0, 0.25 * sin(e.a * 3), e.a * 6.5, 0, 1, T, fl);
  },
  gun(e, s, T, fl) {
    const en = e.en ? 1 - clamp((e.en.t - e.en.w) / e.en.T) : 0,
      y = clamp((P.l - e.l) * 0.05, -0.55, 0.55) + 0.45 * sin(e.a * 0.8 + e.i * 2);
    poseF('gunB', e, clamp(e.vl * 0.13, -0.8, 0.8) + 0.28 * sin(e.a * 1.5 + e.i), s, T, fl, [
      -1,
      y,
      0.28 * sin(e.a * 1.1) + en * 0.5,
    ]);
    const M = saveM(),
      a = aimLocal(e) - y * 0.8,
      tl = -1.25 * en - 0.35 * sin(e.a * 1.3);
    for (const [x, b, g] of [
      [1.5, 1, 4],
      [-1.5, 2, 8],
    ]) {
      if (!lost(e, b)) {
        attach(M, 'gunN', x, 0.12, 0.1, tl, 0, 0, 1, T, fl);
        flame(LM, 0, 0, 2.2, 1.1);
      }
      if (!lost(e, g))
        attach(M, 'gunG', x * 1.47, -0.12, -0.45 + (e.bn > 0 ? 0.18 * sin(gm.time * 70) : 0), e.ap, a, 0, 1, T, fl);
    }
    e.M = M;
  },
  bomber(e, s, T, fl) {
    const en = e.en ? 1 - clamp((e.en.t - e.en.w) / e.en.T) : 0,
      y = clamp((P.l - e.l) * 0.03, -0.3, 0.3) + 0.3 * sin(e.a * 0.55);
    poseF(capitalHull(true), e, clamp(e.vl * 0.1, -0.5, 0.5) + 0.32 * sin(e.a * 0.8), s, T, fl, [
      -1,
      y,
      0.2 * sin(e.a * 0.7) + en * 0.4,
    ]);
    const M = saveM(),
      a = aimLocal(e) - y;
    [
      [3.3, 1],
      [-3.3, 2],
      [2, 4],
      [-2, 8],
    ].forEach(([x, b], i) => {
      if (!lost(e, b)) {
        attach(M, 'bomN', x, 0.16, 0.7, -1.2 * en - 0.22 * sin(e.a * 1.2 + i), 0, 0, 1, T, fl);
        flame(LM, 0, 0, 2.6, 1.5);
      }
    });
    if (!lost(e, 16)) attach(M, 'bTurH', 0, 1.5, 0.2, e.ap, a, 0, 0.62, T, fl);
    attach(M, 'bTurH', 0, -0.95, -1.9, PI, -a, 0, 0.45, T, fl);
    const op = 0.15 + 1.35 * smooth(0.7, 0.2, e.ft || 1);
    attach(M, 'bomD', -0.66, -0.92, 0.3, 0, 0, -op, 1, T, fl);
    attach(M, 'bomD', 0.66, -0.92, 0.3, 0, PI, op, 1, T, fl);
    attach(M, 'radar', 0, 1.55, 1.7, 0, e.a * 3, 0, 0.8, T, fl);
    e.M = M;
  },
  frig(e, s, T, fl) {
    const y = 0.35 * sin(e.a * 0.7 + e.seed * 6);
    poseF(capitalHull(false), e, 0.22 * sin(e.a * 0.9 + e.seed * 5) + y * 0.5, s, T, fl, [-1, y, 0.12 * sin(e.a)], 0.15);
    const M = saveM(),
      a = aimLocal(e) - y;
    attach(M, 'bTurH', 0, 0.72, -3.2, 0, lost(e, 1) ? 0.9 : a, 0, 0.4, T, fl);
    if (!lost(e, 2)) attach(M, 'bTurH', 0, 0.76, -1.7, 0, a, 0, 0.44, T, fl);
    attach(M, 'radar', 0, 2.5, 1.75, 0, e.a * 2.6, 0, 1, T, fl);
    for (const x of [-0.5, 0.5]) flame(M, x, -0.1, 5.2, 1.3);
    e.M = M;
  },
  turret(e, s, T, fl) {
    W3(e.f, e.l, e.h);
    const x = wx,
      y = wy,
      z = wz;
    let M;
    if (env.i === 1) {
      drawE('boatG', x, y - 0.15, z, 0.05 * sin(e.a * 2.1), PI + 0.12 * sin(e.a * 0.6), 0.09 * sin(e.a * 1.6), 1, T, fl);
      for (const q of [-1, 1]) {
        RW.line(x + q * 1.3, y + 0.25, z + 3.5, x + q * 4.6, y + 0.2, z - 15, 0.5, 0.75, 0.88, 0.95, 0.17);
        RW.line(x + q * 0.6, y + 0.22, z - 4, x + q * 1.5, y + 0.2, z - 19, 0.9, 0.7, 0.85, 0.92, 0.13);
      }
      for (let i = 0; i < 4; i++)
        S1.add(
          SP.PUFF,
          x + sin(e.a * 9 + i * 2) * 0.7,
          y + 0.4,
          z - 5.5 - i * 2.6,
          1.3 + i * 0.45,
          0.8,
          0.9,
          0.95,
          0.42 - i * 0.08,
          i + e.a,
          i * 0.23,
        );
      M = saveM();
      attach(M, 'bTurB', 0, 1.7, -1.6, 0, 0, 0, 0.72, T, fl);
      attach(M, 'radar', 0, 3.4, 3.1, 0, e.a * 3, 0, 0.8, T, fl);
    } else {
      drawE('bTurB', x, y + 0.25, z, 0, PI, 0, 1.35, T, fl);
      M = saveM();
    }
    const a = aimLocal(e);
    env.i === 1
      ? attach(M, 'bTurH', 0, 1.8, -1.6 + 0.25 * (e.rc || 0), -0.12 + e.ap, a, 0, 0.72, T, fl)
      : attach(M, 'bTurH', 0, 0.0, 0.3 * (e.rc || 0), -0.15 + e.ap, a, 0, 1, T, fl);
  },
  serpH(e, s, T, fl) {
    trooper(e, s * 1.25, T === WHITE ? [1.5, 0.95, 0.8] : T, fl, 0);
  },
  serpB(e, s, T, fl) {
    trooper(e, s, T, fl, e.i);
  },
  idol(e, s, T, fl) {
    W3(e.f, e.l, e.h);
    drawE(
      'idol',
      wx,
      wy,
      wz,
      -0.8 * cos(view.th) ** 2 + 0.35 * sin(e.a * 1.2),
      PI + 0.6 * sin(e.a * 0.9) + 0.5 * sin(view.th),
      0.4 * sin(e.a * 1.5),
      s,
      T,
      fl,
    );
    const M = saveM(),
      j = 0.12 + 0.22 * max(0, sin(e.a * 3));
    attach(M, 'idolJ', 0, -1.02 - j, -0.5, 0, 0, 0, 1, T, fl);
    if (!lost(e, 1)) attach(M, 'idolAR', 1.15 + 0.15 * sin(e.a * 2), 0.2, -0.2, -0.9 + 0.9 * sin(e.a * 2.2), 0, 0.3, 1, T, fl);
    if (!lost(e, 2)) attach(M, 'idolAL', -1.15 - 0.15 * sin(e.a * 2), 0.2, -0.2, -0.9 - 0.9 * sin(e.a * 2.2), 0, -0.3, 1, T, fl);
    e.M = M;
  },
  jelly(e, s, T, fl) {
    const q = sin(e.a * 3.4 + e.seed * 6);
    W3(e.f, e.l, e.h);
    const c = cos(view.th),
      k = sin(view.th);
    drawJelly(
      wx,
      wy,
      wz,
      -0.9 * c + 0.4 * sin(e.a * 1.1),
      e.a * 0.5,
      0.5 * sin(e.a * 0.9 + e.seed * 3),
      [s * (1 + 0.16 * q), s * (1 - 0.2 * q), s * (1 + 0.16 * q)],
      T,
      fl,
    );
  },
};
// the belly always faces the ground: seen from the side a craft shows its flank, seen from above its back
// a flying humanoid: prone when seen from above, upright from the side; legs trail, rifles track the player
function trooper(e, s, T, fl, n) {
  const q = sin(view.th),
    b = sin(e.a * 2.3 - n * 0.7),
    push = clamp(-e.vf * 0.05, -0.4, 0.5),
    a = aimLocal(e);
  W3(e.f, e.l, e.h);
  drawE(
    'mechB',
    wx,
    wy - 0.5 * s,
    wz,
    lerp(0.95, 0.3, q) + push * 0.4 + 0.08 * b,
    PI + a * 0.35,
    clamp(e.vl * 0.06, -0.7, 0.7) * (1 - q * 0.6) + 0.1 * b,
    s,
    T,
    fl,
  );
  const M = saveM();
  attach(M, 'mechH', 0, 1.24, -0.04, -lerp(0.55, 0.15, q) + e.ap * 0.4, a * 0.5, 0, 1, T, fl);
  for (const k of [-1, 1]) {
    const S = k > 0 ? 'R' : 'L',
      lift = 0.35 + 0.12 * sin(e.a * 1.7 + k + n) + e.ap * 0.5;
    if (!lost(e, k > 0 ? 1 : 2)) {
      attach(M, 'mechA' + S, k * 0.6, 0.98, 0, lift, a * 0.3, k * 0.22, 1, T, fl);
      attach(saveM(), 'mechF' + S, k * 0.12, -0.6, 0, 0.95 - lift * 0.3, a * 0.4, 0, 1, T, fl);
      if (e.rc > 0.5) flame(LM, 0, -0.67, -1.6, 0.8, [1.6, 0.9, 0.4]);
    }
    const swing = -0.35 - push + 0.22 * sin(e.a * 2.1 + k * 1.3 + n);
    attach(M, 'mechT' + S, k * 0.2, -0.08, 0, swing + (k > 0 ? 0.35 : 0), 0, k * 0.1, 1, T, fl);
    attach(saveM(), 'mechS', k * 0.04, -0.72, 0, -0.55 - 0.25 * sin(e.a * 2.1 + k * 1.3 + n + 0.8), 0, 0, 1, T, fl);
    flame(LM, 0, -0.95, 0.3, 0.5);
    flame(M, k * 0.27, 0.2, 0.72, 0.95 + 0.3 * push);
  }
  e.M = M;
}
function poseF(n, e, roll, s, T, fl, d) {
  if (e.en && e.en.dir) d = e.en.dir;
  const c = cos(view.th),
    q = sin(view.th),
    vl = d ? d[1] : e.vl,
    vh = d ? d[2] : (e.vh || 0) * 0.8;
  let vf = d ? d[0] : e.vf - 0.01;
  const lim = abs(vl) * 1.1 * q;
  if (abs(vf) < lim) vf = vf > 0 ? lim : -lim;
  W3(e.f, e.l, e.h);
  drawDir(
    n,
    wx,
    wy,
    wz,
    vl * c + vh * q,
    -vl * q + vh * c,
    -vf,
    0,
    1,
    0,
    roll * (0.4 + 0.6 * c) + ((e.en && e.en.roll) || 0),
    s,
    T,
    fl,
    1,
    1,
    e.str || 1,
  );
}
// soft contact shadow so that height above the ground can be read
function cshadow(f, l, h, r) {
  if (view.th > 0.7 || env.i === 4 || view.tilt > 1.2) return;
  W3(f, l, h);
  const g = groundAt(wx, wz);
  const d = wy - g;
  if (d > 0.8 && d < 30)
    S1.add(SP.PUFF, wx + d * 0.12, g + 0.35, wz + d * 0.06, r * (1.05 + d * 0.02), 0, 0.005, 0.02, 0.55 * (1 - d / 34), 0, 0.31);
}
function drawCraft(e) {
  const s = e.s * (e.scl || 1),
    T = e.deep && !e.gnd ? DEEP : WHITE;
  DMG = e.en && e.en.tele !== undefined ? 2 + e.en.tele : DMGK(e);
  CRAFT[e.k](e, s, T, e.fl);
  DMG = 0;
  if (e.en && (e.en.inside || e.en.tele !== undefined)) return;
  if (!e.gnd && !e.boss) cshadow(e.f, e.l, e.h, e.r);
}
