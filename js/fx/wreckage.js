// Staged damage, falling wreckage, impact scars

// ---- staged damage: parts tear off, holes keep burning ----
const BREAK = {
  gun: [
    [1, 'gunN', 1.5, 0.12, 0.1],
    [8, 'gunG', -2.2, -0.12, -0.45],
    [2, 'gunN', -1.5, 0.12, 0.1],
  ],
  bomber: [
    [2, 'bomN', -3.3, 0.16, 0.7],
    [4, 'bomN', 2, 0.16, 0.7],
    [16, 'bTurH', 0, 1.5, 0.2],
    [1, 'bomN', 3.3, 0.16, 0.7],
  ],
  frig: [
    [2, 'bTurH', 0, 0.76, -1.7],
    [1, 'chunk', 0.8, 0.3, 1],
  ],
  idol: [
    [1, 'idolAR', 1.15, 0.2, -0.2],
    [2, 'idolAL', -1.15, 0.2, -0.2],
  ],
};
function checkBreak(e) {
  const B = BREAK[e.k];
  if (!B || !e.M || SIM.on) return;
  const n = min(B.length, floor((1 - e.hp / e.mhp) * (B.length + 1)));
  while ((e.bi || 0) < n) {
    const b = B[e.bi || 0];
    e.bi = (e.bi || 0) + 1;
    e.br = (e.br || 0) | b[0];
    const p = at(e.M, b[2], b[3], b[4]);
    (e.holes = e.holes || []).push([b[2], b[3], b[4]]);
    boom(p.x, p.y, p.z, 1.1);
    wreck(b[1], p.x, p.y, p.z, {
      s: e.s * (b[1] === 'bTurH' ? 0.6 : 1),
      v: [(b[2] || rnd(-1, 1)) * 4, rnd(4, 9), rnd(-3, 5)],
      k: 0.9,
    });
    rubble(p.x, p.y, p.z, 0.6, 3);
  }
}
function burnHoles(e, dt) {
  if (e.holes && e.M) for (const h of e.holes) burn(at(e.M, ...h), 1, dt);
}

// ---- wreckage: falls, tumbles, trails smoke, then hits what is below ----
const wrecks = [],
  scars = [];
function wreck(n, x, y, z, o = {}) {
  if (SIM.on || wrecks.length > 46) return;
  const v = o.v || [rnd(-5, 5), rnd(1, 6), rnd(-4, 3)];
  wrecks.push({
    n,
    x,
    y,
    z,
    vx: v[0],
    vy: v[1],
    vz: v[2],
    rx: o.rx ?? rnd(6),
    ry: o.ry ?? rnd(6),
    rz: o.rz ?? 0,
    wx: o.w ?? rnd(-3, 3),
    wy: rnd(-2, 2),
    wz: o.w ?? rnd(-3, 3),
    s: o.s || 1,
    k: o.k || 1,
    t: 0,
    g: o.g || 15,
    pop: o.pop || 0,
    float: env.i === 4,
    life: env.i === 4 ? rnd(1.1, 2.2) : 9,
  });
}
function scar(x, z, r) {
  if (scars.length > 7) scars.shift();
  scars.push({ x, zw: z - gm.scroll, r, h: 1 });
}
function impact(w) {
  const g = w.y,
    k = w.k;
  if (overSea(w.x, w.z)) {
    splash(w.x, w.z, 0.9 + k * 0.8);
    if (k > 1.4) {
      later(0.35, () => {
        splash(w.x, w.z + SCR() * 0.35, k * 1.5);
        light(w.x, GY, w.z, 1, 0.6, 0.3, 9, 0.4);
      });
      let z = w.z;
      fx(2.6, (u, t, dt) => {
        z += SCR() * dt;
        S1.add(SP.GLOW, w.x, GY + 0.3, z, k * 2.4 * (1 - u), 0.7, 0.35, 0.1, 0.7);
        if (rnd() < dt * 14)
          pt(
            SP.PUFF,
            w.x + rnd(-1, 1) * k,
            GY + 0.2,
            z + rnd(-1, 1) * k,
            0,
            rnd(2, 5),
            SCR() * 0.9,
            k * 0.5,
            k * 1.3,
            0.12,
            0.12,
            0.13,
            0.5,
            1.4,
          );
      });
    }
    return;
  }
  if (k > 1.9) {
    mega(w.x, g + 0.6, w.z, k * 1.15);
  } else boom(w.x, g + 0.4, w.z, k * 1.25);
  dust(w.x, g, w.z, k * 1.1, DC[env.st.ground] || [0.4, 0.35, 0.3], 7);
  rubble(w.x, g + 0.4, w.z, k * 0.55, k > 1.5 ? 8 : 3);
  if (k > 1.1) shakeIt(0.12 * k);
  if (env.i !== 0 || g < -16.5 + prof(w.z - gm.scroll) - BASE) scar(w.x, w.z, 1.5 + k * 2.1);
  if (k > 0.8) {
    let z = w.z;
    fx(k > 1.5 ? 6 : 3, (u, t, dt) => {
      z += SCR() * dt;
      if (z > 42) return;
      S1.add(SP.GLOW, w.x, g + 0.6, z, k * (1.7 + 0.3 * sin(t * 23)), 1.1, 0.42, 0.1, (1 - u) * 0.85);
      if (rnd() < dt * 16)
        pt(
          SP.PUFF,
          w.x + rnd(-0.5, 0.5) * k,
          g + 0.4,
          z,
          rnd(-0.6, 0.6),
          rnd(2, 4),
          SCR() * 0.95,
          k * 0.45,
          k * 0.4,
          1.4,
          0.5,
          0.12,
          -(1 - u),
          rnd(0.3, 0.6),
        );
      if (rnd() < dt * 9)
        pt(
          SP.PUFF,
          w.x,
          g + 1,
          z,
          rnd(-1, 2),
          rnd(5, 9),
          SCR() * 0.86,
          k * 0.7,
          k * 1.4,
          0.06,
          0.055,
          0.06,
          0.6 * (1 - u * 0.6),
          rnd(1.6, 2.8),
          0.5,
        );
    });
  }
}
function runWrecks(dt) {
  for (let i = wrecks.length - 1; i >= 0; i--) {
    const w = wrecks[i];
    w.t += dt;
    if (!w.float) w.vy -= w.g * dt;
    w.vx *= 1 - 0.4 * dt;
    w.vz = damp(w.vz, SCR() * 0.62, 0.7, dt);
    w.x += w.vx * dt;
    w.y += w.vy * dt;
    w.z += w.vz * dt;
    w.rx += w.wx * dt;
    w.ry += w.wy * dt;
    w.rz += w.wz * dt;
    _v.set(w.x, w.y, w.z);
    burn(_v, w.k * 0.8, dt * 1.3);
    if (w.pop && rnd() < dt * w.pop) {
      boom(
        w.x + rnd(-1.5, 1.5) * w.k,
        w.y + rnd(-1, 1),
        w.z + rnd(-1.5, 1.5) * w.k,
        rnd(0.5, 1) * w.k * 0.6,
        undefined,
        rnd() < 0.6,
      );
    }
    const g = w.float ? -999 : groundAt(w.x, w.z);
    if (w.y <= g + 0.2) {
      w.y = g;
      impact(w);
      wrecks.splice(i, 1);
      continue;
    }
    if (w.t > w.life || w.z > 46 || w.y < -70) {
      if (w.t > w.life && w.float) w.k > 1.7 ? mega(w.x, w.y, w.z, w.k) : boom(w.x, w.y, w.z, w.k * 1.2);
      wrecks.splice(i, 1);
      continue;
    }
    DMG = 0.8;
    drawE(w.n, w.x, w.y, w.z, w.rx, w.ry, w.rz, w.s);
    DMG = 0;
    S1.add(SP.GLOW, w.x, w.y, w.z, w.k * 1.5, 1.2, 0.45, 0.1, 0.6);
  }
  for (let i = scars.length - 1; i >= 0; i--) {
    const s = scars[i];
    s.h = max(0, s.h - dt * 0.13);
    if (s.zw + gm.scroll > 60) scars.splice(i, 1);
  }
  for (let i = 0; i < 8; i++) {
    const s = scars[i];
    s ? U.uScar.value[i].set(s.x, s.zw, s.r, s.h) : U.uScar.value[i].set(0, 0, 0.001, 0);
  }
}
// what happens when a craft is finished off
function deathOf(e) {
  if (SIM.on) return;
  W3(e.f, e.l, e.h);
  const x = wx,
    y = wy,
    z = wz,
    S = e.s,
    side = () => rnd(-1, 1);
  if (e.gnd) {
    boom(x, y + 1, z, 1.9);
    if (env.i === 1) {
      splash(x, z, 2);
      wreck('bTurH', x, y + 2, z, { v: [side() * 6, rnd(12, 18), rnd(-2, 4)], k: 0.9, s: 0.72 });
      let zz = z;
      fx(3, (u, t, dt) => {
        zz += SCR() * dt * 0.9;
        DMG = 0.9;
        drawE('boatG', x, GY - u * 5, zz, 0.7 * u, PI, 0.5 * u, 1);
        DMG = 0;
        _v.set(x, GY + 0.5, zz);
        burn(_v, 1.8 * (1 - u), dt);
        if (rnd() < dt * 10)
          pt(SP.PUFF, x + rnd(-2, 2), GY + 0.2, zz + rnd(-3, 3), 0, 2, SCR() * 0.9, 0.8, 1.4, 0.8, 0.9, 0.95, 0.45, 0.9);
      });
    } else {
      wreck('bTurH', x, y + 1, z, { v: [side() * 6, rnd(13, 20), rnd(-2, 4)], k: 1, s: 1.35 });
      scar(x, z, 4);
      let zz = z;
      fx(5, (u, t, dt) => {
        zz += SCR() * dt;
        if (zz > 40) return;
        DMG = 0.95;
        drawE('bTurB', x, y + 0.25, zz, 0.06, PI, 0.08, 1.35);
        DMG = 0;
        _v.set(x, y + 1, zz);
        burn(_v, 1.5 * (1 - u * 0.5), dt);
      });
    }
    return;
  }
  switch (e.k) {
    case 'dart':
    case 'delta':
    case 'drone':
      if (rnd() < 0.72) {
        boom(x, y, z, 0.75);
        wreck(e.k, x, y, z, {
          s: S,
          k: 0.85,
          v: [e.vl * 0.4 * cos(view.th) + side() * 3, rnd(1, 5) - e.vl * 0.3 * sin(view.th), rnd(-6, 2)],
        });
        if (e.k === 'dart') {
          wreck('dartWR', x, y, z, { s: S, k: 0.35, v: [6, rnd(3, 8), side() * 5] });
          wreck('dartWL', x, y, z, { s: S, k: 0.35, v: [-6, rnd(3, 8), side() * 5] });
        } else if (e.k === 'drone') wreck('droneR', x, y, z, { s: S, k: 0.5, v: [side() * 7, rnd(4, 9), side() * 5] });
      } else boom(x, y, z, 1.3);
      break;
    case 'gun': {
      boom(x, y, z, 1.5);
      shakeIt(0.2);
      wreck('gunB', x, y, z, { s: S, k: 1.9, pop: 7, rx: 0, ry: PI, w: rnd(0.7, 1.5) * sign(side()), v: [side() * 3, 2.5, 0] });
      for (const [b, n, px] of [
        [1, 'gunN', 1],
        [2, 'gunN', -1],
        [4, 'gunG', 1],
        [8, 'gunG', -1],
      ])
        if (!lost(e, b))
          later(rnd(0.05, 0.5), () => wreck(n, x + px * 2, y, z, { s: S, k: 0.8, v: [px * rnd(4, 8), rnd(3, 8), rnd(-4, 4)] }));
      break;
    }
    case 'bomber': {
      boom(x, y, z, 1.9);
      shock(x, y, z, 0.03);
      shakeIt(0.35);
      gm.slow = 0.55;
      gm.slowT = 0.35;
      wreck(capitalHull(true), x, y, z, {
        s: S,
        k: 3.1,
        pop: 12,
        g: 9,
        rx: 0,
        ry: PI,
        w: rnd(0.35, 0.6) * sign(side()),
        v: [side() * 2, 1.5, -1],
      });
      for (const [b, px] of [
        [1, 3.3],
        [2, -3.3],
        [4, 2],
        [8, -2],
      ])
        if (!lost(e, b))
          later(rnd(0.1, 0.9), () => wreck('bomN', x + px, y, z, { s: S, k: 1.1, v: [px * 1.8, rnd(3, 8), rnd(-4, 5)] }));
      for (let i = 0; i < 5; i++)
        later(i * 0.13, () =>
          wreck('chunk', x + side() * 3, y, z + side() * 3, {
            s: rnd(0.4, 0.8),
            k: 0.6,
            v: [side() * 9, rnd(3, 10), side() * 6],
          }),
        );
      break;
    }
    case 'frig':
      boom(x, y, z, 1.9);
      wreck(capitalHull(false), x, y, z, {
        s: S,
        k: 2.5,
        pop: 9,
        g: 8,
        rx: 0,
        ry: PI,
        w: 0.5 * sign(side()),
        v: [side() * 2, 1, 0],
      });
      for (let i = 0; i < 3; i++)
        wreck('chunk', x, y, z + side() * 3, { s: 0.6, k: 0.6, v: [side() * 8, rnd(3, 9), side() * 5] });
      break;
    case 'idol':
      boom(x, y, z, 1.4, [0.4, 1.2, 1]);
      wreck('idol', x, y, z, { s: S, k: 1.7, w: 1.2 });
      wreck('idolJ', x, y - 1, z, { s: S, k: 0.4 });
      if (!lost(e, 1)) wreck('idolAR', x + 1, y, z, { s: S, k: 0.6 });
      if (!lost(e, 2)) wreck('idolAL', x - 1, y, z, { s: S, k: 0.6 });
      break;
    case 'serpH':
    case 'serpB': {
      const lead = e.k === 'serpH';
      boom(x, y, z, lead ? 1.3 : 0.7);
      if (lead || rnd() < 0.7) wreck('mechB', x, y, z, { s: S, k: lead ? 1.3 : 0.7, pop: lead ? 5 : 0 });
      for (const n of ['mechFR', 'mechAL', 'mechTR', 'mechS', 'mechH'])
        if (rnd() < (lead ? 1 : 0.4)) wreck(n, x, y, z, { s: S, k: 0.3, v: [side() * 8, rnd(3, 9), side() * 6] });
      break;
    }
    case 'rock':
      boom(x, y, z, 1.1);
      rubble(x, y, z, 1, 7);
      break;
    default:
      boom(x, y, z, e.r * 1.05, e.k === 'jelly' || e.k === 'crys' ? [0.5, 0.5, 1.4] : undefined);
  }
}
