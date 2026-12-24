// How enemies come on stage

// ---- arrivals of medium craft. Each stage cycles through its own list
const MODES = [
  ['gate', 'sweep', 'tele', 'drop'],
  ['sea', 'sweep', 'drop', 'sea'],
  ['bg', 'gate', 'sweep', 'drop'],
  ['tele', 'sweep', 'bg', 'drop'],
  ['warp', 'bg', 'tele', 'sweep'],
  ['gate', 'drop', 'sweep', 'tele'],
  ['gate', 'tele', 'bg', 'sweep'],
  ['portal', 'tele', 'sweep', 'bg'],
];
const SAY = {
  gate: 'launching from a silo',
  sweep: 'overtaking from astern',
  drop: 'dropping from above',
  bg: 'closing from the horizon',
  tele: 'materialising',
  sea: 'surfacing',
  cloud: 'rising from the clouds',
  warp: 'jumping in',
  portal: 'crossing the rift',
};
const TIM = {
  gate: [1.2, 2.9],
  sweep: [0, 2.7],
  drop: [0, 2.1],
  bg: [0, 3.1],
  tele: [0.6, 1.9],
  sea: [1.3, 2.2],
  cloud: [0.3, 1.5],
  warp: [0.55, 0.7],
  portal: [0.9, 1.4],
};
function beginEnter(e) {
  const big = e.k === 'bomber',
    high = ALT > 10 && CLB[gm.stage],
    L = MODES[gm.stage];
  let m = L[gm.ec++ % L.length];
  if (m === 'gate' && (high || ALT > 10 || trip.out > 0.3)) m = high ? 'cloud' : 'sweep';
  if (high && m === 'sea') m = 'sweep';
  if (m === 'gate' && gm.hold > 0) m = 'sweep';
  if (m === 'bg' && view.th < 0.8 && view.to.tilt < 0.7) m = 'drop';
  const [w, T] = TIM[m];
  e.en = { t: 0, m, w, T: T * (big && m !== 'warp' ? 1.25 : 1), k: big ? 3 : 1.7, side: view.th > 0.8, s: e.i % 2 ? 1 : -1 };
  e.a = 0;
  ARR[m].begin?.(e, e.en, big);
  if (big) {
    radio('Heavy craft ' + SAY[m]);
    sfx('warn');
  }
}
// place a craft by world height above a lane, for either orientation of the field
const lift = (e, x, y) => {
  const c = cos(view.th),
    q = sin(view.th);
  e.l = x * c - y * q;
  e.h = x * q + y * c;
};
const heading = (n, yaw, s, h = 0) => {
  n.dir = [cos(yaw), s * sin(yaw), h];
};
const ARR = {
  // doors slide open on the ground, the scroll waits, and the craft climbs out on its lift fans
  gate: {
    begin(e, n, big) {
      gm.hold = n.w + n.T - 0.9;
      n.K = big ? 1.5 : 1;
      n.x = n.side ? 0 : e.l0 * view.L;
      n.sf = view.F * 0.5 + gm.spd / 2.6;
      const g = groundAt(n.x, -n.sf);
      n.y = g + 5.8 * n.K;
      sfx('ui');
      const o = { f: n.sf };
      n.o = o;
      fx(n.w + n.T + 5, (u, t, dt) => {
        o.f -= SCR() * dt;
        const z = -o.f,
          q = smooth(0.15, 1.1, t) * (1 - smooth(n.w + n.T + 0.6, n.w + n.T + 1.8, t)),
          K = n.K;
        if (z > 45) return;
        drawE('d_silo', n.x, n.y, z, 0, 0, 0, K, WHITE, 0);
        for (const s of [0, PI]) drawE('d_door', n.x + (s ? -1 : 1) * 4.9 * q * K, n.y + 1.45 * K, z, 0, s, 0, K, WHITE, 0);
        S1.add(SP.GLOW, n.x, n.y - 1, z, 8 * K * q, 1, 0.62, 0.28, 0.55 * q);
        for (const a of [-1, 1])
          for (const b of [-1, 1])
            S1.add(SP.GLOW, n.x + a * 5.6 * K, n.y + 2.2 * K, z + b * 6.1 * K, 1.6 * K, 1.5, 0.3, 0.1, 0.5 + 0.5 * sin(t * 14));
        if (t > n.w && t < n.w + n.T * 0.75 && rnd() < dt * 40) {
          const a = rnd(TAU);
          pt(
            SP.PUFF,
            n.x + cos(a) * 5 * K,
            n.y + 1.6 * K,
            z + sin(a) * 5 * K,
            cos(a) * rnd(5, 10),
            rnd(0, 2),
            sin(a) * rnd(5, 10) + SCR(),
            1.1,
            2.4,
            0.72,
            0.74,
            0.78,
            0.22,
            rnd(0.5, 1.1),
          );
        }
      });
    },
    f(e, n, u, tf, tl) {
      const v = clamp(u / 0.82),
        r = v * v * (3 - 2 * v),
        y0 = n.y - 2.6 * n.K;
      n.inside = u < 0.12;
      lift(e, n.side ? lerp(n.x, 0, u) : lerp(n.x, tl, smooth(0.82, 1, u)), lerp(y0, n.side ? -tl : 0, r));
      e.f = lerp(n.o.f, tf, smooth(0.62, 1, u));
      heading(n, PI, 1);
      if (u > 0.02 && !n.c) {
        n.c = 1;
        sfx('fly');
        shakeIt(0.2);
      }
    },
  },
  // passes over the player from behind, then swings round to face
  sweep: {
    begin(e, n) {
      sfx('fly');
    },
    f(e, n, u, tf, tl) {
      const a = [-view.vb - 10, n.side ? tl - 5 : tl * 0.2 - n.s * view.L * 0.5, n.side ? -16 : 11],
        b = [tf + 15, n.side ? tl - 3 : tl - n.s * 5, n.side ? -8 : 7],
        q = 1 - (1 - u) ** 1.7,
        w = 1 - q;
      e.f = w * w * a[0] + 2 * w * q * b[0] + q * q * tf;
      e.l = w * w * a[1] + 2 * w * q * b[1] + q * q * tl;
      e.h = w * w * a[2] + 2 * w * q * b[2];
      const y = smooth(0.5, 0.98, u);
      heading(n, PI * y, n.s, 0);
      n.roll = n.s * 1.1 * sin(y * PI);
      n.inside = u < 0.25;
    },
  },
  drop: {
    begin(e, n) {
      sfx('fly');
    },
    f(e, n, u, tf, tl) {
      const s = (1 - u) ** 2.4;
      if (n.side) {
        e.l = tl - (view.L + tl + 9) * s;
        e.h = 0;
      } else {
        e.l = tl + n.s * 6 * s;
        e.h = 34 * s;
      }
      e.f = tf + 7 * s;
      heading(n, PI + 0.5 * s, n.s);
      if (u > 0.55 && !n.c) {
        n.c = 1;
        W3(tf, tl);
        ringFx(wx, wy - 1.5, wz, n.k * 0.8, [0.5, 0.8, 1]);
      }
      n.inside = u < 0.3;
    },
  },
  bg: {
    begin(e, n) {
      sfx('fly');
    },
    f(e, n, u, tf, tl) {
      const s = (1 - u) ** 2,
        z = u + 0.02;
      const P = (u) => {
          const s = (1 - u) ** 2;
          return n.side
            ? [tf + 26 * s, tl + 5 * sin(u * PI) * n.s, -88 * s]
            : [tf + 95 * s, tl + n.s * (26 * s + 7 * sin(u * TAU) * (1 - u)), -5 * s + 5 * sin(u * PI)];
        },
        p = P(u),
        q = P(min(1, z));
      [e.f, e.l, e.h] = p;
      const y = smooth(0.7, 1, u);
      n.dir = [lerp(q[0] - p[0], -1, y), lerp(q[1] - p[1], 0, y), lerp(q[2] - p[2], 0, y)];
      n.roll = n.s * 0.8 * sin(u * TAU) * (1 - u);
      n.inside = u < 0.5;
    },
  },
  // built up cell by cell out of a wire grid
  tele: {
    begin(e, n) {
      n.tele = 0;
      sfx('warp');
      fx(n.w + n.T, (u, t) => {
        W3(e.f, e.l, e.h);
        const r = n.k * 1.9,
          a = sin(min(1, u * 1.06) * PI) ** 0.35,
          x = wx,
          y = wy,
          z = wz,
          c = [0.16, 0.95, 1.15];
        for (let i = 0; i < 4; i++) {
          const X = i < 2 ? -r : r,
            Z = i % 2 ? r : -r;
          RW.line(x + X, y - r * 0.7, z + Z, x + X, y + r * 0.7, z + Z, 0.05, ...c, 0.6 * a);
          RW.line(x + X, y - 34, z + Z, x + X, y + 34, z + Z, 0.03, ...c, 0.16 * a);
        }
        for (let j = 0; j < 3; j++) {
          const h = (((t * 0.9 + j / 3) % 1) * 2 - 1) * r * 0.7,
            q = r * (1 + 0.04 * sin(t * 30 + j));
          for (const [A, B, C, D] of [
            [-q, -q, q, -q],
            [q, -q, q, q],
            [q, q, -q, q],
            [-q, q, -q, -q],
          ])
            RW.line(x + A, y + h, z + B, x + C, y + h, z + D, 0.06, ...c, 0.75 * a);
        }
        if (rnd() < 0.7)
          pt(
            SP.STREAK,
            x + rnd(-r, r),
            y - r,
            z + rnd(-r, r),
            0,
            rnd(10, 26),
            SCR() * 0.1,
            0.04,
            0,
            0.2,
            1.4,
            1.7,
            0.9,
            rnd(0.2, 0.5),
            0,
            0.05,
          );
      });
    },
    f(e, n, u, tf, tl) {
      e.f = tf;
      e.l = tl;
      e.h = 0;
      n.tele = clamp(u * 1.02);
      heading(n, PI, 1);
      if (u > 0.94 && !n.c) {
        n.c = 1;
        W3(tf, tl);
        ringFx(wx, wy, wz, n.k * 0.7, [0.3, 1.3, 1.5]);
        sfx('lock');
      }
    },
  },
  warp: {
    begin(e, n) {
      fx(n.w, (q, t) => {
        W3(view.F * 0.5, e.l0 * view.L);
        S1.add(SP.FLARE, wx, wy, wz, n.k * 3 * q, 0.4, 0.9, 1.6, q, t * 4);
        ringUp(wx, wy, wz, n.k * (5 - 4 * q), 0.14, [0.4, 0.9, 1.6], q);
      });
    },
    f(e, n, u, tf, tl) {
      e.h = 0;
      e.l = tl;
      e.f = u <= 0 ? view.vf + 70 : lerp(view.vf + 60, tf, 1 - (1 - u) ** 4);
      e.str = 1 + (1 - u) ** 2 * (u > 0 ? 9 : 0);
      if (u > 0 && !n.c) {
        n.c = 1;
        W3(tf, tl);
        const x = wx,
          y = wy,
          z = wz;
        fx(0.5, (q) => {
          RW.line(x, y, z - 110, x, y, z, n.k * 0.9 * (1 - q), 0.35, 0.8, 1.5, 0.8 * (1 - q));
          ringUp(x, y, z, n.k * (1.4 + q * 6), 0.5 * (1 - q) + 0.05, [0.5, 1, 1.7], 1 - q);
        });
        shock(x, y, z, 0.03);
        light(x, y, z, 0.4, 0.9, 1.6, 9, 0.4);
        sfx('warp');
      }
    },
  },
  portal: {
    begin(e, n) {
      sfx('warp');
      fx(n.w + n.T, (q, t) => {
        W3(view.F * 0.5, e.l0 * view.L, -7.5);
        const g = sin(min(1, q * 1.15) * PI) ** 0.4,
          R = n.k * 2.4 * g,
          N = [sin(view.th), cos(view.th), 0];
        S1.add(SP.PUFF, wx, wy, wz, R * 1.25, 0.02, 0.0, 0.04, 0.95 * g, t * 2, 0.3);
        for (let i = 0; i < 4; i++)
          ringUp(
            wx,
            wy,
            wz,
            R * (1 + 0.12 * i + 0.05 * sin(t * 9 + i * 2)),
            0.2 - 0.03 * i,
            i % 2 ? [1.1, 0.2, 0.9] : [0.15, 1.1, 0.8],
            g,
            N,
          );
        if (rnd() < 0.25)
          bolt(
            [wx + rnd(-R, R), wy + rnd(-R, R) * 0.3, wz + rnd(-R, R)],
            [wx + rnd(-2, 2) * R, wy + rnd(3, 8), wz + rnd(-2, 2) * R],
            [0.9, 0.3, 1.3],
            0.12,
            0.2,
          );
      });
    },
    f(e, n, u, tf, tl) {
      e.f = tf;
      e.l = tl;
      // full size from the start: it climbs up through the rift from far below
      e.h = -34 * (1 - u) ** 2.4;
      e.scl = 1;
    },
  },
  // a dark shape under the water, then the breach
  sea: {
    begin(e, n) {
      const px = n.side ? 0 : e.l0 * view.L,
        pz = -view.F * 0.5,
        K = n.k;
      let sz = pz;
      boil(px, pz, K * 1.9, n.w);
      fx(n.w + n.T * 0.42, (q, t) => {
        const a = min(1, q * 1.7) * (1 - smooth(0.86, 1, q)),
          R = K * (1.1 + 0.5 * q);
        for (const [ox, oz, r] of [
          [0, -1.1, 1],
          [0, 0.9, 1.1],
          [-1.5, 0.3, 0.85],
          [1.5, 0.3, 0.85],
          [-2.4, 0.1, 0.5],
          [2.4, 0.1, 0.5],
        ])
          S1.add(SP.PUFF, px + ox * R, GY + 0.35, sz + oz * R, r * R * 1.15, 0.0, 0.012, 0.02, 0.85 * a, 0, 0.3);
        for (const ox of [-1.4, 1.4])
          S1.add(SP.GLOW, px + ox * R, GY + 0.5, sz - 1.2 * R, R * 0.8, 1.2, 0.5, 0.2, a * (0.6 + 0.4 * sin(t * 12)));
        S1.add(SP.GLOW, px, GY + 0.5, sz + 1.5 * R, R * 0.7, 1.3, 0.15, 0.45, a);
      });
    },
    f(e, n, u, tf, tl, dt) {
      breach(e, n, u, tf, tl, dt, GY, 'sea');
    },
  },
  cloud: {
    f(e, n, u, tf, tl, dt) {
      breach(e, n, u, tf, tl, dt, cloudY(), 'cloud');
    },
  },
};
function breach(e, n, u, tf, tl, dt, SY, st) {
  const s = u <= 0 ? 1 : (1 - u) ** 2.2,
    y = max(26, 8 - SY) * -s + sin(clamp((u - 0.55) / 0.45) * PI) * 1.4;
  if (n.side) {
    e.l = tl - y;
    e.h = 0;
  } else {
    e.l = tl;
    e.h = y;
  }
  e.f = tf;
  heading(n, PI, 1);
  W3(e.f, e.l, e.h);
  if (!n.c && wy > SY - 1.5 && u > 0) {
    n.c = 1;
    erupt(st, wx, wz, n.k * 1.25, SY);
    shakeIt(0.25 * n.k);
  }
  if (st === 'sea' && n.c && u < 0.8 && rnd() < dt * 26) {
    pt(SP.STREAK, wx + rnd(-2, 2) * n.k, wy - 1, wz + rnd(-2, 2) * n.k, 0, -6, 2, 0.05, 0, 0.7, 0.95, 1.1, 0.9, 0.7, 0.4, 0.05);
    pt(SP.PUFF, wx + rnd(-1, 1) * n.k, wy - 1, wz + rnd(-1, 1) * n.k, 0, -5, 4, n.k * 0.3, 0.8, 0.85, 0.95, 1, 0.4, 0.7);
  }
}
function enterEnemy(e, dt) {
  const n = e.en;
  n.t += dt;
  e.inv = true;
  const u = clamp((n.t - n.w) / n.T),
    tf = view.F * (0.62 - 0.18 * (e.i % 3)),
    tl = e.l0 * view.L;
  e.vf = -1;
  e.vl = 0;
  e.sh1 = 1;
  ARR[n.m].f(e, n, u, tf, tl, dt);
  if (n.t >= n.w + n.T) {
    e.en = null;
    e.inv = false;
    e.f = tf;
    e.l = tl;
    e.h = 0;
    e.str = 0;
    e.scl = 0;
    e.a = 1.4;
    W3(e.f, e.l);
    fx(0.4, (q) => ringUp(wx, wy, wz, n.k * (1 + q * 2), 0.1, [1, 0.5, 0.6], 1 - q));
  }
}
// small craft: arrive from under the field or from over the camera
function smallArc(e) {
  const st = gm.stage;
  if (e.deep || e.path === 'hold' || e.path === 'follow' || e.path === 'deep' || e.path === 'drift' || e.k === 'serpH') return;
  const m = (e.wv || 0) % 3;
  e.h0 = st === 4 ? (m ? -26 : 15) : m === 0 ? -15 : m === 1 ? 14 : 0;
  e.hT = e.path === 'rear' ? 0.8 : 1.25;
}
const pits = [
  { x: 0, z: 0, r: 1, d: 0, to: 0 },
  { x: 0, z: 0, r: 1, d: 0, to: 0 },
];
let pitI = 0;
function setPit(x, z, r, d = 30, hold = 5) {
  const p = pits[(pitI = (pitI + 1) % 2)];
  p.x = x;
  p.z = z;
  p.zw = z - gm.scroll;
  p.r = r;
  p.d = 0;
  p.to = d;
  p.h = hold;
  p.fol = 0;
  return p;
}
function updPits(dt) {
  for (let i = 0; i < 2; i++) {
    const p = pits[i];
    p.d = damp(p.d, p.to, p.to > p.d ? 4 : 1.2, dt);
    if (p.h !== undefined && (p.h -= dt) < 0) p.to = 0;
    if (p.fol) p.zw = p.z - gm.scroll;
    U.uPit.value[i].set(p.x, p.zw || 0, p.r, p.d);
  }
}
