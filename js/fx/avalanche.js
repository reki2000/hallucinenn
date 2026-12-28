// ---- avalanche: a breaking slab, then a front of powder, rocks and torn pines down the slope ----
function avalanche(z0 = -60, side = -1, life = 7.5) {
  sfx('big');
  sfx('rumble');
  shakeIt(0.5);
  const pcs = Array.from({ length: 46 }, () => ({
    z: rnd(-75, 60),
    o: rnd(0.0, 0.22),
    r: rnd(6),
    s: rnd(0.7, 1.8),
    p: rnd() < 0.45,
  }));
  const X = (u) => (side < 0 ? lerp(-69, 10, u) : lerp(78, -8, u));
  fx(
    life,
    (u, t, dt) => {
      const zc = z0 + t * SCR() * 0.55,
        fr = smooth(0, 0.85, u);
      shakeIt(0.13 + sin(PI * fr) * 0.32);
      if (t < 1.1) {
        const p = new Float32Array(60);
        for (let i = 0; i < 20; i++) {
          const z = zc - 70 + i * 7;
          p[i * 3] = X(0) + sin(i * 2.3) * 2;
          p[i * 3 + 1] = groundAt(X(0), z) + 1;
          p[i * 3 + 2] = z;
        }
        RW.add(p, 20, 0.8 * t, 1, 1.1, 1.4, 1 - t / 1.1);
      }
      for (let i = times(13); i > 0; i--) {
        const z = zc + rnd(-75, 60),
          lag = rnd() * rnd(0.0, 0.34),
          q = max(0, fr - lag),
          x = X(q) + rnd(-3, 3),
          y = groundAt(x, z);
        pt(
          SP.PUFF,
          x,
          y + rnd(0.5, 3),
          z,
          (side < 0 ? 1 : -1) * rnd(8, 17),
          rnd(1, lag < 0.09 ? 17 : 8),
          SCR() * 0.8,
          rnd(4, 7),
          rnd(6, 10),
          0.8,
          0.82,
          0.92,
          0.62,
          rnd(0.8, 1.7),
          0.9,
        );
      }
      for (const o of pcs) {
        const q = fr - o.o;
        if (q < 0 || q > 1.02) continue;
        const x = X(q),
          z = zc + o.z,
          y = groundAt(x, z) + abs(sin(t * 5 + o.r)) * 5.2;
        drawE(o.p ? 'd_pine' : 'rock', x, y, z, t * 4 + o.r, o.r, t * 3, o.s * (o.p ? 1.2 : 1.1));
      }
    },
    0.35,
  );
}
