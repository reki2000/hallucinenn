// Bullets, beams, enemies and items

// ---------- enemy fire ----------
const PK = [1, 0.16, 0.48],
  OR = [1, 0.5, 0.1],
  VI = [0.62, 0.28, 1];
const aimA = (f, l) => atan2(P.l - l, -(P.f - f));
function eb(f, l, a, sp, ty = 0, c = PK, h = 0, r = 0.26) {
  if (ebs.length > 420) return;
  const q = sp * DIFF[gm.diff].sp * (view.F < 11 && view.asp < 1 ? 0.86 : 1);
  ebs.push({ f, l, vf: -cos(a) * q, vl: sin(a) * q, ty, c, h, r, t: 0 });
}
const ring = (f, l, n, sp, off = 0, ty = 0, c = PK) => {
  for (let i = 0; i < n; i++) eb(f, l, off + (i / n) * TAU, sp, ty, c);
};
const fan = (f, l, n, spr, sp, a, ty = 0, c = PK, h = 0) => {
  for (let i = 0; i < n; i++) eb(f, l, a + (n > 1 ? (i / (n - 1) - 0.5) * spr : 0), sp, ty, c, h);
};
// telegraphed beam; src is any object with f and l
function beam(src, a, o = {}) {
  beams.push({
    src,
    a,
    spin: o.spin || 0,
    w: o.w || 0.7,
    warn: o.warn || 0.9,
    dur: o.dur || 1.4,
    t: 0,
    c: o.c || PK,
    df: o.df || 0,
    dl: o.dl || 0,
  });
  sfx('charge');
}

// ---------- enemy kinds: hp, radius, score, speed, model scale, fire [pattern,count,speed,cooldown,first] ----------
const KIND = {
  dart: { hp: 2, r: 0.9, sc: 100, sp: 13, s: 1.05, fire: ['aim', 1, 9, 2.4, 0.9] },
  delta: { hp: 5, r: 1.2, sc: 200, sp: 10, s: 1.05, fire: ['fan', 3, 9, 2.2, 0.8] },
  drone: { hp: 4, r: 1, sc: 150, sp: 8, s: 1, spin: 3 },
  gun: { hp: 60, r: 2, sc: 1500, sp: 7, s: 1.05, fire: ['burst', 5, 10, 1.7, 1] },
  bomber: { hp: 170, r: 3.4, sc: 5000, sp: 5, s: 1.05, fire: ['mix', 9, 8, 1.5, 1.2] },
  turret: { hp: 14, r: 1.5, sc: 500, sp: 0, s: 1.3, deep: 1, fire: ['aim', 2, 9, 2.2, 0.9] },
  frig: { hp: 44, r: 2.3, sc: 1600, sp: 0, s: 1.15, deep: 1, fire: ['fan', 5, 8.5, 2, 0.8] },
  mine: { hp: 7, r: 0.95, sc: 200, sp: 5, s: 1, spin: 1.4, die: 'ring' },
  idol: { hp: 42, r: 1.5, sc: 1200, sp: 6, s: 1.05, fire: ['ring', 12, 7.5, 2, 1.1] },
  jelly: { hp: 10, r: 1.1, sc: 300, sp: 5, s: 1.1, fire: ['ring', 6, 6, 2.6, 1] },
  crys: { hp: 14, r: 1.1, sc: 400, sp: 9, s: 1.1, spin: 4, fire: ['cross', 4, 10, 1.3, 0.7] },
  rock: { hp: 16, r: 1.5, sc: 250, sp: 8, s: 1.5, spin: 0.9 },
  serpH: { hp: 26, r: 1.1, sc: 800, sp: 9, s: 1.1, fire: ['fan', 3, 9, 1.4, 0.7] },
  serpB: { hp: 10, r: 0.85, sc: 150, sp: 9, s: 1.05 },
};
function spawn(k, path, i, n, l0, o = {}) {
  const K = KIND[k];
  const e = {
    k,
    m: k,
    path,
    i,
    n,
    l0,
    a: 0,
    f: view.vf + 3,
    l: l0 * view.L,
    h: K.deep ? -11 : 0,
    vf: -1,
    vl: 0,
    hp: K.hp * DIFF[gm.diff].hp * (1 + gm.stage * 0.09),
    r: K.r,
    sc: K.sc,
    sp: K.sp,
    s: K.s,
    deep: K.deep,
    fl: 0,
    roll: 0,
    ft: K.fire ? K.fire[4] + rnd(0.5) : 9e9,
    K,
    dead: false,
    drop: o.drop,
    seed: rnd(),
    ang: 0,
  };
  if (path === 'side') {
    e.l = sign(l0 || 1) * (min(view.vl, view.L + 9) + 2);
    e.f = view.F * 0.72;
  }
  if (path === 'rear') {
    e.f = -view.vb - 3;
  }
  if (path === 'vee' || path === 'wall') {
    const c = i - (n - 1) / 2,
      gap = min(2.3, (view.L * 1.7) / n);
    e.lg = c * gap;
    e.l = clamp(l0 * view.L * 0.6, -view.L + ((n - 1) / 2) * gap, view.L - ((n - 1) / 2) * gap) + e.lg;
    if (path === 'vee') e.f += abs(c) * 1.7;
    e.lb = e.l;
  }
  if (path === 'cross') e.l = (i % 2 ? 1 : -1) * view.L * 0.86;
  if (o.lead) e.lead = o.lead;
  if (o.f !== undefined) e.f = o.f;
  e.of = e.f;
  ens.push(e);
  e.wv = gm.wi;
  e.mhp = e.hp;
  e.gnd = k === 'turret' && gm.stage !== 4;
  if (e.gnd) {
    e.f = min(e.f, 34 + i * 5);
    e.ft = 0.35 + rnd(0.5);
    e.lx = e.l0 * min(view.L * 1.05, 11);
    if (gm.stage === 1) e.lx = clamp(e.lx, -7.5, 7.5);
    placeGround(e);
  }
  if (path === 'hold') beginEnter(e);
  else smallArc(e);
  return e;
}
// ground units ride the terrain, whatever angle the field is seen from
function placeGround(e) {
  const c = cos(view.th),
    s = sin(view.th),
    X = lerp(e.lx, (gm.stage === 1 ? -1 : -3) - abs(e.lx) * 0.8, s),
    Y = groundAt(X, -e.f);
  e.l = X * c - Y * s;
  e.h = X * s + Y * c;
}
// how far forward a craft on the 'hold' path stops: three ranks
const holdLine = (e) => view.F * (0.62 - 0.18 * (e.i % 3));
function updEnemy(e, dt) {
  const oh = e.h;
  updEnemy0(e, dt);
  e.vh = damp(e.vh || 0, (e.h - oh) / dt, 8, dt);
  e.rc = max(0, (e.rc || 0) - dt * 5);
  checkBreak(e);
}
function updEnemy0(e, dt) {
  if (e.en) {
    e.fl = max(0, e.fl - dt * 7);
    return enterEnemy(e, dt);
  }
  if (e.f > view.F + 1 && e.path !== 'hold' && e.path !== 'deep') e.f -= (e.f - view.F) * 1.5 * dt;
  const F = view.F,
    L = view.L,
    a = (e.a += dt),
    of = e.f,
    ol = e.l,
    s = e.sp;
  e.fl = max(0, e.fl - dt * 7);
  e.lk = max(0, (e.lk || 0) - dt);
  if (e.h0) {
    const u = smooth(0, e.hT, e.a);
    e.h = e.h0 * (1 - u);
    if (u >= 1) e.h0 = 0;
  }
  if (e.k === 'dart' || e.k === 'delta') {
    (e.tl = e.tl || []).unshift(e.f, e.l, e.h);
    if (e.tl.length > 30) e.tl.length = 30;
  }
  switch (e.path) {
    case 'down':
      e.f -= s * dt;
      e.l = e.l0 * L;
      break;
    case 'sine':
      e.f -= s * 0.72 * dt;
      e.l = clamp(e.l0 * L + sin(a * 2.3) * L * 0.36, -L, L);
      break;
    case 'swoop': {
      const d = -sign(e.l0 || 1);
      if (e.f < F * 0.62 && abs(e.ang) < PI * 1.1) e.ang += d * 2.1 * dt;
      e.f -= cos(e.ang) * s * 1.15 * dt;
      e.l += sin(e.ang) * s * 1.15 * dt;
      break;
    }
    case 'side': {
      const d = -sign(e.l0 || 1);
      e.l += d * s * 0.85 * dt;
      e.f = e.of + sin(a * 2.4) * F * 0.22 - a * 1.2;
      break;
    }
    case 'hold': {
      const tf = holdLine(e);
      if (a < 9.4) {
        const q = smooth(1.4, 2.6, a);
        e.f = tf + sin(a * 1.05 + e.i * 2) * F * 0.2 * q;
        e.l = e.l0 * L + sin((a - 1.4) * 0.8) * L * 0.3;
      } else e.f += s * 1.3 * dt * (a - 8.4);
      break;
    }
    case 'orbit': {
      const x = min(1, a / 1.6),
        A = a * 1.25 + (e.i / e.n) * TAU,
        R = min(F, L) * 0.52;
      const cf = lerp(view.vf + R + 2, F * 0.32, 1 - (1 - x) ** 2) + (a > 11 ? (a - 11) * 9 : 0);
      e.f = cf + cos(A) * R * 0.8;
      e.l = e.l0 * L * 0.4 + sin(A) * R;
      break;
    }
    case 'rear': {
      if (e.f < F * 0.55 && !e.up) e.f += s * 1.25 * dt;
      else {
        e.up = 1;
        e.f -= s * 0.5 * dt;
      }
      e.l = e.l0 * L + sin(a * 1.6) * 1.5;
      break;
    }
    case 'deep':
      if (e.gnd) {
        e.f -= gm.spd * (gm.stage === 1 ? 0.62 : 1) * dt;
        placeGround(e);
      } else {
        e.f -= gm.spd * 0.32 * dt;
        e.l = e.l0 * L * 1.1 + sin(a * 0.7 + e.seed * 6) * 1.6;
        e.h = -9 + sin(a * 1.1 + e.seed * 5) * 2.2;
      }
      break;
    case 'drift':
      e.f -= s * (0.7 + e.seed * 0.7) * dt;
      e.l += sin(e.seed * 40) * 1.6 * dt;
      break;
    // a wedge that comes straight in, swaying as one, and opens up as it goes by
    case 'vee': {
      const u = smooth(1.6, 3, a);
      e.f -= s * lerp(0.62, 1.05, u) * dt;
      e.l = e.lb + sin(a * 1.5) * L * 0.1 + e.lg * u * 0.7;
      break;
    }
    // a rank that takes up position, holds for a volley, then charges
    case 'wall':
      e.f =
        a < 3 ? lerp(e.of, F * 0.58, 1 - (1 - min(1, a / 1.3)) ** 3) : e.f - s * 1.25 * smooth(3, 3.8, a - abs(e.lg) * 0.05) * dt;
      e.l = e.lb + sin(a * 1.2) * L * 0.08;
      break;
    case 'cross':
      e.f -= s * 0.6 * dt;
      e.l = (e.i % 2 ? 1 : -1) * L * 0.86 * cos(a * 1.35);
      break;
    case 'chase': {
      e.f -= s * 0.55 * dt;
      e.l += clamp(P.l - e.l, -1, 1) * 3.2 * dt;
      break;
    }
    case 'serp': {
      const A = a;
      e.f = F * 0.9 - s * 0.5 * max(0, A - 1.2) + (view.vf - F + 6) * (1 - smooth(0, 1.6, A)) + sin(A * 1.5) * F * 0.28;
      e.l = clamp(e.l0 * L * 0.4 + sin(A * 1.9) * L * 0.66, -L, L);
      break;
    }
    case 'follow': {
      const h = e.lead;
      if (h.dead && !e.fr) {
        e.fr = 1;
      }
      const T = h.tr;
      if (T && !h.dead) {
        const q = T[min(T.length - 1, e.i * 15)];
        if (q) {
          e.f = q[0];
          e.l = q[1] + (e.i % 2 ? 0.9 : -0.9);
        }
      } else {
        e.f -= s * 0.8 * dt;
        e.l += sin(e.seed * 30) * 4 * dt;
      }
      break;
    }
  }
  if (e.k === 'serpH') {
    (e.tr = e.tr || []).unshift([e.f, e.l]);
    if (e.tr.length > 80) e.tr.pop();
  }
  e.vf = damp(e.vf, (e.f - of) / dt, 10, dt);
  e.vl = damp(e.vl, (e.l - ol) / dt, 10, dt);
  if (e.f < -view.vb - 4 || (a > 4 && (abs(e.l) > view.vl + 5 || (!e.gnd && e.f > view.vf + 6))))
    return ((e.dead = true), (e.gone = true));
  if (e.K.fire && e.f < F && e.f > P.f + (e.deep ? -2 : 3) && abs(e.l) < L) {
    e.ft -= dt;
    if (e.ft <= 0) {
      const [p, n, sp, cd] = e.K.fire;
      const g = aimA(e.f, e.l);
      e.ft = cd * DIFF[gm.diff].rt * rnd(0.85, 1.2);
      const v = sp * (1 + gm.stage * 0.025),
        h = e.h;
      sfx('eshot');
      e.rc = 1;
      if (p === 'aim') fan(e.f, e.l, n, 0.16, v, g, 1, OR, h);
      else if (p === 'fan') fan(e.f, e.l, n, 0.24 * n * 0.6, v, g, 0, PK, h);
      else if (p === 'ring') ring(e.f, e.l, n, v, g);
      else if (p === 'cross') ring(e.f, e.l, n, v, a * 1.5, 1, VI);
      else if (p === 'burst') {
        e.bn = n;
        e.bt = 0;
        e.ba = g;
        e.bv = v;
      } else if (p === 'mix') {
        e.q = (e.q || 0) + 1;
        if (e.q % 2) fan(e.f, e.l, n, 1.5, v, g, 0, PK);
        else {
          fan(e.f, e.l + 2.4, 3, 0.2, v * 1.3, g, 1, OR);
          fan(e.f, e.l - 2.4, 3, 0.2, v * 1.3, g, 1, OR);
        }
      }
    }
  }
  if (e.bn > 0) {
    e.bt -= dt;
    if (e.bt <= 0) {
      e.bt = 0.1;
      e.bn--;
      const w = 2.1 * e.s;
      eb(e.f - 1.5, e.l - w, e.ba, e.bv, 1, OR);
      eb(e.f - 1.5, e.l + w, e.ba, e.bv, 1, OR);
    }
  }
}
function hurt(e, d, soft) {
  if (e.inv) {
    if (!soft && rnd() < 0.3) spark(e.f - e.r, e.l, e.h, [1, 1, 1]);
    return;
  }
  e.hp -= d;
  e.fl = soft ? max(e.fl, 0.1 + rnd(0.08)) : min(0.42, e.fl + 0.2);
  if (!soft) sfx('hit', 1.08);
  if (e.hp <= 0 && !e.dead) kill(e);
}
function kill(e) {
  e.dead = true;
  gm.chainT = 2.2;
  gm.score += e.sc * gm.chain;
  sfx('big', 0.77, false, 'enemyBlast');
  deathOf(e);
  if (e.r > 1.7) shakeIt(0.35);
  if (e.K && e.K.die === 'ring' && e.f > P.f + 4) ring(e.f, e.l, 10, 7, rnd(1), 0, OR);
  if (e.drop) items.push({ f: e.f, l: e.l, k: e.drop, a: 0, vl: rnd(-3, 3), vf: 3 });
  if (e.onDie) e.onDie(e);
}
const ITEM = {
  P: ['POWER UP', [1, 0.35, 0.2]],
  O: ['OPTION ADDED', [1, 0.7, 0.2]],
  S: ['SHIELD RESTORED', [0.3, 1, 0.75]],
  B: ['BOMB SUPPLIED', [0.45, 0.6, 1]],
};
function take(k) {
  sfx('item');
  gm.score += 500;
  if (k === 'P') P.pow = min(MAX.pow, P.pow + 1);
  if (k === 'O') P.opt = min(MAX.opt, P.opt + 1);
  if (k === 'S') P.sh = min(MAX.sh, P.sh + 2);
  if (k === 'B') P.bomb = min(MAX.bomb, P.bomb + 1);
  toast(ITEM[k][0]);
}
