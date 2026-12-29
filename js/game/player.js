// Player craft, weapons and controls

// ---------- player ----------
const P = {
  f: -6,
  l: 0,
  vf: 0,
  vl: 0,
  bank: 0,
  pow: 1,
  opt: 1,
  form: 0,
  wp: 0,
  sh: 5,
  bomb: 3,
  inv: 0,
  cd: 0,
  locks: [],
  lcd: 0,
  hist: [],
  o: [],
  rel: 0,
  beam: 0,
  oa: 0,
  dead: 0,
};
// pixels moved on screen per unit forward (a,b) and per unit sideways (c,d)
function screenAxes() {
  const o = (f, l) => {
      W3(f, l);
      _c.set(wx, wy, wz).project(camera);
      return [(_c.x * innerWidth) / 2, (_c.y * innerHeight) / 2];
    },
    p = o(P.f, P.l),
    u = o(P.f + 1, P.l),
    v = o(P.f, P.l + 1);
  return { a: u[0] - p[0], b: u[1] - p[1], c: v[0] - p[0], d: v[1] - p[1] };
}
const MAX = { pow: 5, opt: 4, sh: 5, bomb: 5 };
const SHOT = { every: 0.078, speed: 60 };
const BOMB = { time: 1.7, spread: 24 };
const bombRadius = () => (BOMB.time - gm.bombT) * BOMB.spread;
// half width of the laser: i < 0 is the ship, the rest are its options
const laserWidth = (i) => (i < 0 ? 0.45 + P.pow * 0.12 : 0.25);
const SHIP_SCALE = 0.95,
  NOSE = 2.75; // from the origin of the model to its tip
// where the ship points, as x and y for z = -1: swept slightly into the turn, and up or down with the ground
function shipAim() {
  const vl = P.vl * 0.35;
  return [vl * 0.02 * cos(view.th), -vl * 0.09 * sin(view.th) + SLOPE * 0.55];
}
// leaves the tip of the nose in wx, wy, wz
function shipNose() {
  const [dx, dy] = shipAim(),
    k = (NOSE * SHIP_SCALE) / hypot(dx, dy, 1);
  W3(P.f, P.l);
  wx += dx * k;
  wy += dy * k;
  wz -= k;
}
const FORMS = ['TRAIL', 'WING', 'ORBIT'];
const pshots = [],
  homs = [],
  ebs = [],
  ens = [],
  items = [],
  beams = [];
const input = { x: 0, y: 0, dx: 0, dy: 0, lock: false };
function resetPlayer(full) {
  const st = gm.stage;
  P.f = -view.F * 0.55;
  P.l = 0;
  P.vf = P.vl = 0;
  P.inv = 2;
  P.locks = [];
  P.dead = 0;
  P.hist = [];
  if (full) {
    P.pow = min(MAX.pow, 1 + ((st * 0.6) | 0));
    P.opt = min(MAX.opt, 1 + ((st * 0.7) | 0));
    P.bomb = 3;
    P.form = 0;
    P.wp = 0;
  } else P.pow--;
  P.sh = MAX.sh;
  const { least } = DIFF[gm.diff];
  for (const k in least) P[k] = max(least[k], P[k]);
  for (let i = 0; i < MAX.opt; i++) P.o[i] = { f: P.f - 1, l: 0, h: 0 };
}
function updPlayer(dt, ctrl) {
  const F = view.F,
    L = view.L;
  P.inv = max(0, P.inv - dt);
  let sx = 0,
    sy = 0;
  const of = P.f,
    ol = P.l;
  if (ctrl) {
    if (gm.auto || gm.demo) {
      const a = aiMove(dt);
      P.f += a[0] * dt;
      P.l += a[1] * dt;
    } else {
      sx = input.x;
      sy = input.y;
      const m = hypot(sx, sy);
      if (m > 1) {
        sx /= m;
        sy /= m;
      }
      const J = screenAxes();
      const sp = 17;
      if (sx || sy) {
        let df = sx * J.d - sy * J.c,
          dl = -sx * J.b + sy * J.a;
        const q = hypot(df, dl) || 1,
          m2 = min(1, hypot(sx, sy));
        P.f += (df / q) * sp * m2 * dt;
        P.l += (dl / q) * sp * m2 * dt;
      }
      const mx = input.dx * 1.25,
        my = -input.dy * 1.25;
      input.dx = input.dy = 0;
      if (mx || my) {
        const D = J.a * J.d - J.b * J.c;
        let df = (mx * J.d - my * J.c) / D,
          dl = (-mx * J.b + my * J.a) / D;
        const q = hypot(df, dl),
          lim = 5;
        if (q > lim) {
          df *= lim / q;
          dl *= lim / q;
        }
        P.f += df;
        P.l += dl;
      }
    }
  }
  P.f = clamp(P.f, -F + 1, F - 1.5);
  P.l = clamp(P.l, -L + 0.8, L - 0.8);
  P.vf = damp(P.vf, (P.f - of) / dt, 12, dt);
  P.vl = damp(P.vl, (P.l - ol) / dt, 12, dt);
  P.bank = damp(P.bank, clamp(-P.vl * 0.05, -0.9, 0.9), 9, dt);
  const h = P.hist;
  if (!h.length || hypot(h[0][0] - P.f, h[0][1] - P.l) > 0.22) {
    h.unshift([P.f, P.l]);
    if (h.length > 60) h.pop();
  }
  P.oa += dt * 3.4;
  for (let i = 0; i < MAX.opt; i++) {
    let f, l;
    if (P.form === 0) {
      const q = h[min(h.length - 1, (i + 1) * 8)] || [P.f, P.l];
      f = q[0];
      l = q[1];
      if (h.length < (i + 1) * 8) {
        f -= 0.2;
      }
    } else if (P.form === 1) {
      const s = i % 2 ? 1 : -1,
        k = (i >> 1) + 1;
      f = P.f - 0.5 * k;
      l = P.l + s * k * 1.9;
    } else {
      const a = P.oa + (i * TAU) / P.opt;
      f = P.f + cos(a) * 2.3;
      l = P.l + sin(a) * 2.3;
    }
    const o = P.o[i];
    o.f = damp(o.f, f, 16, dt);
    o.l = damp(o.l, l, 16, dt);
  }
  if (!ctrl || P.dead || gm.bk > 0.25) {
    P.locks.length = 0;
    P.beam = max(0, P.beam - dt * 6);
    return;
  }
  // main weapon
  P.cd -= dt;
  if (P.wp === 0) {
    P.beam = max(0, P.beam - dt * 8);
    if (P.cd <= 0) {
      P.cd = SHOT.every;
      const w = P.pow,
        s = (dl, a, d) =>
          pshots.push({ f: P.f + 1, l: P.l + dl, vf: cos(a) * SHOT.speed, vl: sin(a) * SHOT.speed, d, o: 0, t: 0 });
      const d = 1 + (w >= 5 ? 0.4 : 0);
      s(-0.35, 0, d);
      s(0.35, 0, d);
      if (w > 1) {
        s(-0.6, -0.1, d * 0.8);
        s(0.6, 0.1, d * 0.8);
      }
      if (w > 3) {
        s(-0.8, -0.22, d * 0.8);
        s(0.8, 0.22, d * 0.8);
      }
      if (w === 3 || w === 5) s(0, 0, d);
      for (let i = 0; i < P.opt; i++) {
        const o = P.o[i];
        pshots.push({ f: o.f + 0.5, l: o.l, vf: SHOT.speed, vl: 0, d: 0.7, o: 1, t: 0 });
      }
      sfx('shot', 1.6);
    }
  } else {
    P.beam = min(1, P.beam + dt * 7);
    if (P.cd <= 0) {
      P.cd = 0.12;
      sfx('eshot', 0.9, false, 'playerLaser');
    }
    for (let i = -1; i < P.opt; i++) {
      const o = i < 0 ? P : P.o[i];
      const w = laserWidth(i),
        dps = (i < 0 ? 30 + P.pow * 9 : 13) * dt;
      for (const e of ens)
        if (!e.dead && !e.deep && e.f > o.f && e.f < view.vf + 1 && abs(e.h) < 3.5 && abs(e.l - o.l) < e.r + w) {
          hurt(e, dps, true);
          if (rnd() < 0.25) spark(e.f - e.r * 0.6, clamp(o.l, e.l - e.r, e.l + e.r));
        }
    }
  }
  // lock-on lasers
  P.lcd -= dt;
  P.rel -= dt;
  const maxL = 4 + min(4, P.pow + (P.opt >> 1));
  P.locks = P.locks.filter((e) => !e.dead && e.f > -F - 2 && (e.boss || e.f < view.vf + 2));
  if (P.lcd <= 0 && P.locks.length < maxL && P.rel < 0.0) {
    let b = null,
      bs = 1e9;
    for (const e of ens) {
      if (
        e.dead ||
        e.nolock ||
        e.f < P.f + 1 ||
        e.f > max(F + 1, view.vf * 0.8) ||
        abs(e.l) > (e.gnd ? view.vl + 3 : L + 1) ||
        e.inv
      )
        continue;
      const n = P.locks.filter((x) => x === e).length;
      if (n >= min(4, max(1, e.hp / 16))) continue;
      const dl = abs(e.l - P.l);
      if (dl > 8 + e.r) continue;
      const s = dl + (e.f - P.f) * 0.35 + n * 5 - (e.deep ? 4 : 0);
      if (s < bs) {
        bs = s;
        b = e;
      }
    }
    if (b) {
      P.locks.push(b);
      b.lk = 0.2;
      P.lcd = 0.085;
      sfx('lock');
    } else P.lcd = 0.05;
  }
  const fire = input.lock || ((gm.auto || gm.demo) && (P.locks.length >= min(maxL, 5) || (P.locks.length && rnd() < dt * 1.6)));
  if (fire && P.locks.length && P.rel <= 0) {
    P.rel = 0.42;
    const n = P.locks.length;
    P.locks.forEach((e, i) => {
      shipNose();
      const s = i % 2 ? 1 : -1,
        k = 1 + (i >> 1);
      homs.push({
        e,
        x: wx,
        y: wy,
        z: wz,
        t: -i * 0.025,
        T: 0.42 + 0.04 * k,
        s: s * (4 + k * 2.2),
        b: -3 - k * 1.6,
        u: rnd(-3, 3),
        n,
        ex: 0,
        ey: 0,
        ez: 0,
      });
    });
    P.locks = [];
    sfx('laser', 1.6);
  }
}

function spark(f, l, h = 0, c = [0.6, 1.6, 1.8]) {
  if (SIM.on) return;
  W3(f, l, h);
  for (let i = 0; i < 2; i++)
    pt(SP.STREAK, wx, wy, wz, rnd(-14, 14), rnd(-9, 9), rnd(0, 18), 0.06, 0, ...c, 1, rnd(0.1, 0.22), 1, 0.05);
}
function useBomb() {
  if (P.bomb <= 0 || gm.phase === 'intro' || P.dead || gm.bombT > 0) return;
  P.bomb--;
  gm.bombT = BOMB.time;
  P.inv = max(P.inv, 2.4);
  sfx('bomb');
  shakeIt(1.1);
  flash(0.55, [0.6, 1, 0.95]);
  W3(P.f, P.l);
  gm.bx = wx;
  gm.by = wy;
  gm.bz = wz;
  shock(wx, wy, wz, 0.07);
  light(wx, wy, wz, 0.3, 1.4, 1.3, 26, 1.4);
}
function hitPlayer() {
  if (P.inv > 0 || P.dead || gm.phase === 'clear') return;
  P.inv = DIFF[gm.diff].safe;
  P.sh--;
  if (gm.demo && P.sh < 1) P.sh = 1;
  W3(P.f, P.l);
  sfx('hurt');
  shakeIt(0.9);
  flash(0.3, [1, 0.3, 0.2]);
  gm.chain = 1;
  clearNear(6);
  if (P.sh <= 0) {
    P.dead = 0.001;
    boom(wx, wy, wz, 3.2, [0.5, 1.2, 1.4]);
    gm.slow = 0.3;
    gm.slowT = 1.1;
  } else boom(wx, wy, wz, 0.9, [0.5, 1.1, 1.3], true);
}
function clearNear(r) {
  for (let i = ebs.length - 1; i >= 0; i--)
    if (hypot(ebs[i].f - P.f, ebs[i].l - P.l) < r) {
      ebs.splice(i, 1);
    }
}
function cancelBullets() {
  for (const b of ebs) {
    W3(b.f, b.l, b.h);
    pt(SP.FLARE, wx, wy, wz, 0, 0, 3, 0.7, -0.4, 0.5, 1.5, 1.4, 1, 0.5, 0);
    gm.score += 20;
  }
  ebs.length = 0;
  beams.length = 0;
}
