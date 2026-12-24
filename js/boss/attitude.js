// Boss attitude and break-up

// ---- boss attitude, break-up and fall ----
const spinEvery = (t, p, d) => {
  const c = t % p;
  return c > p - d ? TAU * smooth(p - d, p, c) : 0;
};
const ATT = [
  (b, t) => [-b.dl * 0.05 + 0.24 * sin(t * 0.7), 0.14 * sin(t * 0.9), 0.5 * sin(t * 0.45) + spinEvery(t, 17, 2.8)],
  null,
  (b, t) => [0.55 * sin(t * 0.62) + spinEvery(t, 11, 1.6), 0.2 * sin(t * 0.8), 0.32 * sin(t * 0.41)],
  (b, t) => [0.03 * sin(t * 0.6), 0.03 * sin(t * 0.5), 0.16 * sin(t * 0.36)],
  (b, t) => [0.26 * sin(t * 0.38), 0.05 * sin(t * 0.5), 0.13 * sin(t * 0.29)],
  (b, t) => [0.1 * sin(t * 1.1), 0.08 * sin(t * 0.9), 0.45 + 0.5 * sin(t * 0.5)],
  (b, t) => [0.34 * cos(t * 0.55), 0.34 * sin(t * 0.55), t * 0.24],
  (b, t) => [0.55 * sin(t * 0.43), 0.55 * cos(t * 0.37), t * 0.32],
];
const BVW = ['B', null, 'H', null, null, null, 'C', null];
function attitude(b, t) {
  const f = ATT[gm.stage];
  if (!f) return;
  const k = smooth(b.E - 1.2, b.E + 2, t),
    a = f(b, t);
  b.at = b.at || [0, 0, 0];
  for (let i = 0; i < 3; i++) b.at[i] = i === 2 && gm.stage > 5 ? a[i] * k : a[i] * k;
  const li = b.list || 0;
  b.q.setFromEuler(_eu.set(b.at[1], b.at[2], b.at[0] + li, 'YXZ')).premultiply(_q.setFromAxisAngle(ZAX, view.th));
  if (!b.vw && b.hpk < 0.62 && BVW[gm.stage] && t > b.E + 6) {
    b.vw = 1;
    setView(BVW[gm.stage]);
  }
}
function bossBreak(b) {
  const n = floor((1 - b.hpk) * 5);
  while ((b.brk || 0) < n) {
    b.brk = (b.brk || 0) + 1;
    if (SIM.on) continue;
    const R = (b.S.long ? 14 : 6) * b.s,
      f = b.f + rnd(-R, R) * 0.6 + (b.S.long ? 6 : 0),
      l = b.l + rnd(-R, R) * 0.6;
    W3(f, l, 0.5);
    const x = wx,
      y = wy,
      z = wz;
    mega(x, y, z, 2.6);
    for (let i = 0; i < 5; i++) wreck('chunk', x, y, z, { s: rnd(0.7, 1.4), k: 1.1, v: [rnd(-9, 9), rnd(4, 13), rnd(-7, 7)] });
    (b.fires = b.fires || []).push([f - b.f, l - b.l]);
    b.fl = 0.3;
    gm.slow = 0.6;
    gm.slowT = 0.25;
    if (gm.stage === 0) b.list = [0, 0.1, 0.18, 0.3, 0.36][min(4, b.brk)];
  }
  if (b.fires && !SIM.on)
    for (const [f, l] of b.fires) {
      BT = b.q ? b : null;
      HO = b.oh || 0;
      W3(b.f + f, b.l + l, 0.8);
      BT = null;
      HO = 0;
      _v.set(wx, wy, wz);
      burn(_v, 1.8, b.dt);
    }
}
function stumps(b, dt) {
  for (const p of b.parts)
    if (p.dead && p !== b.core && p.pf !== undefined && !p.own && p.f > -view.vb) {
      DMG = 0.95;
      if (p.m === 'bTur') drawP('bTurB', p.pf, p.pl, p.h, PI, 0, 0, b.s, WHITE, 0);
      DMG = 0;
      W3(p.pf, p.pl, p.h + 0.6);
      _v.set(wx, wy, wz);
      if (p.m === 'bTur' || p.m === 'b6C') burn(_v, 1.3, dt);
    }
}
