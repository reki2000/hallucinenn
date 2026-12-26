// Particles, explosions, shake and flash

// ---------- particles ----------
const parts = [],
  MAXP = 1500;
// returns the new particle, or null when it was left out
function pt(t, x, y, z, vx, vy, vz, s, ds, r, g, b, a, life, drag = 1.5, st = 0) {
  if (parts.length >= MAXP || SIM.on || (t === SP.PUFF && quality.fx !== 1 && rnd() >= quality.fx)) return null;
  const p = { t, x, y, z, vx, vy, vz, s, ds, r, g, b, a, life, age: 0, drag, st, rot: rnd(6), sd: rnd() };
  parts.push(p);
  return p;
}
// Drawing code that throws out particles every frame goes through these two, so that the amount follows the time that
// passed (frameDt, 0 while paused) and not the frame rate. p and n are per 1/60 s.
let frameDt = 1 / 60;
const often = (p) => rnd() < p * frameDt * 60;
const times = (n) => floor(n * frameDt * 60 + rnd());
const debris = [];
function boom(x, y, z, k = 1, c = [1, 0.55, 0.2], quiet) {
  if (SIM.on) return;
  const n = min(16, (4 + k * 4) | 0);
  for (let i = 0; i < n; i++) {
    const a = rnd(TAU),
      b = rnd(-1, 1),
      v = rnd(1, 5) * sqrt(k);
    pt(
      SP.PUFF,
      x,
      y,
      z,
      cos(a) * v,
      b * v,
      sin(a) * v + 5,
      k * rnd(0.5, 1.1),
      k * 1.6,
      c[0] * 1.25,
      c[1] * 1.05,
      c[2] * 0.9,
      -1,
      rnd(0.3, 0.65),
    );
  }
  for (let i = 0; i < n * 0.5; i++) {
    const a = rnd(TAU),
      v = rnd(1, 3) * sqrt(k);
    pt(SP.PUFF, x, y, z, cos(a) * v, rnd(-1, 2), sin(a) * v + 7, k * rnd(0.6, 1.1), k * 1.8, 0.1, 0.09, 0.1, 0.55, rnd(0.7, 1.4));
  }
  for (let i = 0; i < n * 1.4; i++) {
    const a = rnd(TAU),
      b = rnd(-1, 1),
      v = rnd(8, 26) * sqrt(k);
    pt(
      SP.STREAK,
      x,
      y,
      z,
      cos(a) * v,
      b * v,
      sin(a) * v,
      0.07 + 0.04 * k,
      0,
      c[0] * 2,
      c[1] * 2,
      c[2] * 2,
      1,
      rnd(0.25, 0.6),
      2.6,
      0.05,
    );
  }
  pt(SP.RING, x, y, z, 0, 0, 4, k * 0.8, k * 9, c[0], c[1] * 1.1, c[2] * 1.3, 0.8, 0.42, 0);
  pt(SP.FLARE, x, y, z, 0, 0, 0, k * 2.8, -k * 4, 1.1, 0.9, 0.7, 1, 0.18, 0);
  for (let i = 0; i < min(6, k * 2); i++)
    if (debris.length < 120)
      debris.push({
        x,
        y,
        z,
        vx: rnd(-9, 9),
        vy: rnd(-6, 10),
        vz: rnd(-7, 12),
        rx: rnd(6),
        ry: rnd(6),
        vr: rnd(4, 12),
        s: rnd(0.3, 0.7) * sqrt(k),
        t: rnd(0.8, 1.7),
      });
  light(x, y, z, c[0], c[1], c[2], min(9, 1.6 + k * 2), 0.45);
  if (k > 1.8) shock(x, y, z, 0.02 * min(2, k / 2));
  if (!quiet && k > 2.5) sfx('big', min(1, 0.45 + k * 0.3));
}
function shock(x, y, z, a) {
  a *= gm.state === 'play' ? 0.42 : 0.1;
  _c.set(x, y, z).project(camera);
  post.shocks.push({ x: _c.x * 0.5 + 0.5, y: _c.y * 0.5 + 0.5, r: 0, a0: a, a, t: 0 });
  if (post.shocks.length > 4) post.shocks.shift();
}
function shakeIt(a) {
  gm.shake = max(gm.shake, a * (REDUCE ? 0.25 : 1));
}
const REDUCE = matchMedia('(prefers-reduced-motion:reduce)').matches;
function flash(a, c = [1, 1, 1]) {
  post.flash = max(post.flash, REDUCE ? a * 0.35 : a);
  post.flashC = c;
}
