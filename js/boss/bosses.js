// ===== bosses: eight large machines, each built from destructible parts =====
function bpart(b, m, f, l, hp, r, o = {}) {
  const e = {
    k: m,
    m,
    boss: b,
    lf: f,
    ll: l,
    f: 99,
    l: 0,
    h: o.h || 0,
    hp: hp * b.hs,
    mhp: hp * b.hs,
    r: r * b.s,
    sc: o.sc || 3000,
    s: o.s || 1,
    vf: 0,
    vl: 0,
    fl: 0,
    a: 0,
    dead: false,
    inv: true,
    yaw: 0,
    ...o,
    K: {},
  };
  ens.push(e);
  b.parts.push(e);
  if (o.core) b.core = e;
  return e;
}
const alive = (b, t) => b.parts.filter((e) => !e.dead && e.tag === t);
// parts keep their place on the hull (pf, pl); the tilted hull then decides where they really are on the field
const put = (b, e, f = e.lf, l = e.ll) => {
  e.pf = b.f + f * b.s;
  e.pl = b.l + l * b.s;
  _bv.set(l * b.s, e.h || 0, -f * b.s).applyQuaternion(b.q);
  e.f = b.f - _bv.z;
  e.l = b.l + _bv.x;
};
const tick = (b, n, p, fn) => {
  if (b.c[n] === undefined) b.c[n] = p * 0.4;
  b.c[n] -= b.dt;
  if (b.c[n] <= 0) {
    b.c[n] += p * DIFF[gm.diff].rt;
    fn((b.ct[n] = (b.ct[n] || 0) + 1));
    sfx('eshot');
  }
};
const BOSS = [
  {
    hf: 0.5,
    init(b) {
      for (const [x, z] of [
        [4.4, 1.6],
        [7.4, 0.2],
      ])
        for (const s of [-1, 1]) bpart(b, 'bTur', z, s * x, 130, 1.3, { tag: 't' });
      bpart(b, 'bCore', -3.6, 0, 780, 1.8, { core: 1, h: 0.6 });
      b.guard = 't';
    },
    upd(b, t) {
      b.l = sin(t * 0.55) * view.L * 0.3;
      const T = alive(b, 't');
      b.parts.forEach((e) => put(b, e));
      const c = b.core;
      if (T.length)
        tick(b, 'a', 1.5 / max(1, T.length * 0.5), (n) => {
          const e = T[n % T.length];
          fan(e.f - 1, e.l, 3 + (n % 3 === 0 ? 2 : 0), 0.5, 9.5, aimA(e.f, e.l), n % 2, n % 2 ? OR : PK);
        });
      if (b.hpk < 0.75 || !T.length) {
        tick(b, 's', 0.13, (n) => {
          if (n % 46 < 30) {
            eb(c.f - 1, c.l, n * 0.29, 8, 0, PK);
            eb(c.f - 1, c.l, -n * 0.29 + PI, 8, 0, PK);
          }
        });
        tick(b, 'b', 6, (n) => {
          for (const s of [-1, 1]) beam(c, s * 0.55, { spin: -s * 0.33, dur: 1.9, w: 0.55, dl: s * 2 });
        });
      } else tick(b, 'r', 3.4, (n) => ring(c.f, c.l, 18, 7, n * 0.1));
    },
    draw(b, t) {
      drawP('b1', b.f, b.l, -1.2, PI, 0, 0, b.s, WHITE, b.fl);
      {
        const M = saveM();
        attach(M, 'radar', 0, 3.5, -0.1, 0, t * 2.4, 0, 2);
        for (const s of [-1, 1]) {
          attach(M, 'bTurH', s * 1.5, 0.65, -3.4, 0, 0.6 * sin(t * 1.3 + s), 0, 0.7);
          attach(M, 'bTurH', s * 2.4, 0.5, 5, 0, PI + 0.8 * sin(t * 0.9 + s), 0, 0.6);
          attach(M, s > 0 ? 'flapR' : 'flapL', s * 4.6, -0.55, 4.1, 0.5 * sin(t * 1.6 + s), 0, 0, 3);
        }
      }
      for (const s of [-1, 1]) {
        if ((b.brk || 0) >= 3 && s > 0) continue;
        drawP('rotor', b.f - 0.5 * b.s, b.l + s * 9.6 * b.s, -1.5, t * 16 * s, 0, 0, b.s);
        drawP('rotor', b.f - 0.5 * b.s, b.l + s * 9.6 * b.s, -1.3, -t * 13 * s, 0, 0, b.s);
      }
    },
  },
  {
    hf: 0.4,
    noP: 1,
    init(b) {
      // Give the entire tail a submerged trail before frame one.
      const [f, l] = levPath(0, view.F, view.L);
      const [nf, nl] = levPath(0.01, view.F, view.L);
      const angle = atan2(nl - l, nf - f);
      b.hd = [f, l, angle];
      b.h = Array.from({ length: 72 }, (_, i) => [f - i * 0.5 * cos(angle), l - i * 0.5 * sin(angle)]);
      bpart(b, 'b2H', 0, 0, 820, 1.9, { core: 1, own: 1 });
      for (let i = 1; i <= 12; i++) bpart(b, 'b2B', 0, 0, 95, 1.35, { tag: 'g', i, own: 1, s: 1.05 - i * 0.035 });
    },
    upd(b, t) {
      const F = view.F,
        L = view.L,
        sp = b.hpk < 0.4 ? 1.3 : 1,
        T = (b.tt = (b.tt || 0) + b.dt * (t > b.E ? sp : 0));
      // where it wants to go; the head can only steer there, never turn on the spot
      let gf = F * 0.34 + sin(T * 1.13 + 0.6) * F * 0.42,
        gl = sin(T * 0.77) * L * 0.72,
        fast = 1;
      if (t < b.E) {
        [gf, gl] = levPath(t, F, L);
      } else {
        const c = (t - b.E) % 19;
        if (c < 12.5) b.dv = 0;
        else if (c < 14.4) gl = 31;
        else if (c < 16.6 && b.dv < 3) {
          if (!b.dv) {
            b.dv = 1;
            b.df = clamp(P.f + 7, -F * 0.3, F * 0.7);
            W3(b.df, 18);
            boil(wx, wz, 4, 1.4);
          }
          gf = b.df;
          gl = b.dv === 1 ? 31 : -L * 0.5;
          if (abs(b.hd[0] - b.df) < 5 || c > 15.2) b.dv = max(b.dv, 2);
          fast = 1.5;
        }
      }
      const h = (b.hd = b.hd || [gf, gl, -PI / 2]),
        tx = gf - h[0],
        ty = gl - h[1],
        far = hypot(tx, ty),
        v = clamp(far * 1.7 + 5, 8, 24) * fast * sp,
        R = 4.6 * b.s;
      const l0 = h[1];
      if (t < b.E) {
        h[2] = atan2(ty, tx);
        h[0] = gf;
        h[1] = gl;
      } else {
        const da = atan2(ty, tx) - h[2];
        b.om = damp(b.om || 0, clamp(atan2(sin(da), cos(da)) * 4, -v / R, v / R), 7, b.dt);
        h[2] += b.om * b.dt;
        h[0] += cos(h[2]) * v * b.dt;
        h[1] += sin(h[2]) * v * b.dt;
      }
      b.f = h[0];
      b.l = h[1];
      if (b.dv === 2 && l0 > 18 && h[1] <= 18) {
        b.dv = 3;
        ring(b.f, L + 1, 22, 8, 0, 0, OR);
      }
      b.h.unshift([b.f, b.l]);
      if (b.h.length > 420) b.h.pop();
      // points at even spacing along that track
      {
        let d = 0,
          j = 1;
        b.sp2 = [[b.f, b.l]];
        for (let i = 1; i <= 13; i++) {
          const want = i * 1.95 * b.s;
          let q = 0;
          while (j < b.h.length - 1 && ((q = hypot(b.h[j][0] - b.h[j - 1][0], b.h[j][1] - b.h[j - 1][1])), d + q < want)) {
            d += q;
            j++;
          }
          const A = b.h[j - 1],
            B = b.h[min(j, b.h.length - 1)],
            u = q > 1e-5 ? clamp((want - d) / q) : 0;
          b.sp2[i] = [lerp(A[0], B[0], u), lerp(A[1], B[1], u)];
        }
      }
      const c = b.core;
      c.vf = cos(b.hd[2]);
      c.vl = sin(b.hd[2]);
      c.f = b.f;
      c.l = b.l;
      for (const g of b.parts)
        if (g.tag === 'g') {
          const q = b.sp2[g.i],
            a = b.sp2[g.i - 1],
            z = b.sp2[g.i + 1];
          g.f = q[0];
          g.l = q[1];
          g.vf = a[0] - z[0] || -0.1;
          g.vl = a[1] - z[1];
        }
      levWater(b);
      const G = alive(b, 'g');
      tick(b, 'h', 1.7, (n) => {
        const a = aimA(c.f, c.l);
        n % 3 ? fan(c.f, c.l, 7, 1.1, 9, a, 0, PK) : fan(c.f, c.l, 5, 0.12, 13, a, 1, OR);
      });
      if (G.length)
        tick(b, 'g', 0.5, (n) => {
          const g = G[(n * 5) % G.length];
          if (g.f < F && g.f > P.f + 3) n % 2 ? eb(g.f, g.l, aimA(g.f, g.l), 8, 0, VI) : ring(g.f, g.l, 5, 6.5, n);
        });
      if (b.hpk < 0.55)
        tick(b, 'r', 4.2, (n) => {
          ring(c.f, c.l, 24, 7, 0);
          ring(c.f, c.l, 24, 9, 0.13, 0, OR);
        });
    },
    draw(b, t) {
      // Keep the field line on the original spine, including destroyed segments.
      let tip = 0;
      for (const e of b.parts) if (!e.dead && e.i) tip = max(tip, e.i);
      if (b.sp2 && b.die === undefined) {
        W3(...b.sp2[0]);
        for (let i = 1; i <= tip; i++) {
          const x = wx, y = wy, z = wz;
          W3(...b.sp2[i]);
          if (!b.parts[i - 1].dead && !b.parts[i].dead) continue;
          const pulse = 0.5 + 0.5 * cos(i * 0.95 - t * 6);
          RB.line(x, y, z, wx, wy, wz, 0.32, 0.03, 0.45, 1.5, 0.38);
          RB.line(x, y, z, wx, wy, wz, 0.075, 0.4, 1.6, 2, 0.6 + pulse * 0.4);
          if (b.parts[i].dead) S1.add(SP.GLOW, wx, wy, wz, 0.65, 0.1, 1, 1.8, pulse);
        }
      }
      for (const e of b.parts) {
        if (e.dead) continue;
        W3(e.f, e.l);
        const c = cos(view.th),
          q = sin(view.th);
        DMG = DMGK(e);
        const g = e.i || 0,
          rl = t * 2.1 - g * 0.36 + 0.9 * sin(t * 0.8 - g * 0.2),
          s = b.s * (e.s || 1);
        drawDir(e === b.core ? 'b2S' : 'b2B', wx, wy, wz, e.vl * c, -e.vl * q, -e.vf - 0.001, 0, 1, 0, rl, s, WHITE, e.fl);
        const M = saveM(),
          fp = 0.5 * sin(t * 4.4 - g * 0.6);
        if (e === b.core) {
          attach(M, 'b2J', 0, -0.5, -0.6, 0.1 + 0.42 * max(0, sin(t * 2.1)), 0, 0, 1, WHITE, e.fl);
          attach(M, 'b2FR', 1.6, 0.3, -0.4, 0, 0, 0.3 + fp, 1, WHITE, e.fl);
          attach(M, 'b2FL', -1.6, 0.3, -0.4, 0, 0, -0.3 - fp, 1, WHITE, e.fl);
        } else if (g === tip) {
          // The field normal is the fluke's up vector, so the fan spans the screen.
          drawDir('levFluke', wx, wy, wz, e.vl * c, -e.vl * q, -e.vf,
            q, c, 0, 0.23 * sin(t * 4), 1.65 * b.s, WHITE, e.fl);
          flame(M, 0, 0, 1.9, 0.65, [0.1, 1.2, 2]);
        } else if (g % 2) {
          attach(M, 'b2FR', 1.2, 0.05, -0.2, 0, 0, 0.25 + fp, 0.62, WHITE, e.fl);
          attach(M, 'b2FL', -1.2, 0.05, -0.2, 0, 0, -0.25 - fp, 0.62, WHITE, e.fl);
        }
        if (!SIM.on && e.hp < e.mhp * 0.5 && rnd() < 0.35) {
          _v.set(M[12], M[13], M[14]);
          burn(_v, 1.1, 1 / 60);
        }
        DMG = 0;
      }
    },
  },
  {
    hf: 0.46,
    noP: 1,
    init(b) {
      bpart(b, 'bCore', -1.5, 0, 900, 1.9, { core: 1, own: 1 });
      for (const s of [-1, 1])
        for (let i = 0; i < 3; i++)
          bpart(b, `b3w${i}R`, 0.4, s * (2.6 + i * 3.2), 150 - i * 20, 1.5, { tag: 'w', i, sd: s, own: 1 });
    },
    upd(b, t) {
      if (!b.docking && t >= 1.8) {
        b.docking = true;
        radio("The train! Those cars are forming ROC's wings!");
      }
      b.l = sin(t * 0.6) * view.L * 0.32;
      b.fo = sin(t * 0.43) * view.F * 0.12;
      b.f += b.fo;
      put(b, b.core);
      // each wing is a chain: a section hangs on the end of the one before it, and is lost with it
      for (const s of [-1, 1]) {
        let X = 1,
          H = 0.25,
          cut = false;
        for (let i = 0; i < 3; i++) {
          const e = b.parts.find((p) => p.tag && p.sd === s && p.i === i);
          if (e.dead || cut) {
            if (!e.dead) kill(e);
            cut = true;
            continue;
          }
          const a = (e.ra = 0.1 + (0.34 + 0.13 * i) * sin(t * 2.2 - i * 0.75) - i * 0.05);
          e.h = (H + sin(a) * 1.6) * b.s;
          e.ll = s * (X + cos(a) * 1.6);
          put(b, e);
          X += cos(a) * 3.2;
          H += sin(a) * 3.2;
        }
      }
      const c = b.core,
        W = alive(b, 'w');
      if (W.length)
        tick(b, 'w', 0.62, (n) => {
          const e = W[n % W.length];
          fan(e.f - 1, e.l, 3, 0.35, 9.5, sin(t * 1.3) * 0.5, 1, OR);
        });
      tick(b, 'a', 2.1, (n) => fan(c.f - 3, c.l, 9, 1.5, 8.6, aimA(c.f, c.l)));
      if (b.hpk < 0.6)
        tick(b, 'c', 0.11, (n) => {
          if (n % 34 < 18) {
            const x = ((n % 34) / 18) * 2 - 1;
            eb(c.f - 1, c.l, x * 1.25, 8.5, 1, PK);
            eb(c.f - 1, c.l, -x * 1.25, 8.5, 1, PK);
          }
        });
      if (b.hpk < 0.35 && !b.v) {
        b.v = 1;
        setView(gm.stage === 2 ? 'V' : 'H');
      }
    },
    draw(b, t) {
      railCars(-34, b, t);
      const F0 = sin(t * 2.3) * 0.2;
      drawP('b3B', b.f, b.l, -0.4 + F0, PI, 0.12 * sin(t * 2.3 + 1), 0, b.s, WHITE, b.fl);
      {
        const M = saveM();
        for (const s of [-1, 1]) {
          attach(M, s > 0 ? 'sfinR' : 'sfinL', s * 0.7, 0.1, 4.6, 0.3 * sin(t * 2.3), 0, s * (0.2 + 0.3 * sin(t * 2.3)), 2.4);
          attach(M, 'bTurH', s * 1.05, 0.7, -0.4, 0, 0.8 * sin(t * 1.4 + s), 0, 0.5);
        }
      }
      const c = b.core;
      if (!c.dead) drawP('bCore', c.pf, c.pl, 1.2, t, 0, 0, b.s * 0.8, WHITE, c.fl);
      for (const e of b.parts)
        if (e.tag && !e.dead) {
          DMG = max(DMG, DMGK(e));
          drawP(
            `b3w${e.i}${e.sd > 0 ? 'L' : 'R'}`,
            e.pf,
            e.pl,
            e.h,
            PI,
            0.12 * cos(t * 2.2 - e.i * 0.75),
            -e.sd * e.ra,
            b.s * smooth(2.6 + e.i * 0.32, 4 + e.i * 0.32, t),
            WHITE,
            e.fl,
          );
          DMG = clamp((1 - b.hpk) * 0.75);
        }
    },
  },
  {
    hf: 0.42,
    init(b) {
      bpart(b, 'b4F', 0, 0, 1150, 2.9, { core: 1, own: 1 });
      for (let i = 0; i < 10; i++) bpart(b, 'b4S', 0, 0, 95, 1.05, { tag: 's', i });
      for (const s of [-1, 1]) bpart(b, 'b4H', -2, s * 8.4, 230, 1.5, { tag: 'h', sd: s });
    },
    upd(b, t) {
      b.l = sin(t * 0.5) * view.L * 0.16;
      const c = b.core;
      put(b, c);
      for (const e of b.parts) {
        if (e.tag === 's') {
          const a = t * 0.75 + (e.i / 10) * TAU,
            R = b.rx * (1 + 0.08 * sin(t * 0.9));
          put(b, e, -1 + cos(a) * R * 5.6, sin(a) * R * 8.4);
          e.yaw = -a;
        } else if (e.tag === 'h')
          put(b, e, -3 + sin(t * 1.1 + e.sd) * 2.4, e.sd * (8 + sin(t * 0.8) * 0.8) * (1 + (b.rx - 1) * 0.35));
      }
      const S = alive(b, 's'),
        H = alive(b, 'h');
      tick(b, 'r', 2.3, (n) => ring(c.f, c.l, 16 + (n % 2) * 6, 7.2, n * 0.17, 0, n % 2 ? PK : VI));
      if (S.length)
        tick(b, 's', 0.42, (n) => {
          const e = S[n % S.length];
          eb(e.f, e.l, aimA(e.f, e.l), 9, 1, OR);
        });
      if (H.length)
        tick(b, 'h', 4.6, (n) => {
          for (const e of H)
            beam(e, e.sd * (n % 2 ? 0.0 : -0.35), { w: 0.6, dur: 1.5, spin: n % 2 ? -e.sd * 0.28 : 0, c: [0.2, 1, 0.8] });
        });
      if (!S.length || b.hpk < 0.5)
        tick(b, 'f', 0.16, (n) => {
          const k = n % 60;
          if (k < 40) for (let i = 0; i < 3; i++) eb(c.f - 1, c.l, n * 0.11 + (i * TAU) / 3, 7.6, 0, VI);
        });
    },
    draw(b, t) {
      const c = b.core,
        s = b.s,
        I = [1.35, 1.3, 1.22];
      drawP('b4D', b.f + 5.5 * s, b.l, 6.4 * s, PI, 0, t * 0.12, s * 1.15, I);
      // a colossus standing in the valley: chest at the height of the fight, head above it, waist lost in rubble
      drawP('b4T', b.f + 2.6 * s, b.l, 0.9 * s, PI, 0, 0, s, I, c.fl);
      drawP('b4F', b.f + 2.8 * s, b.l, 6.6 * s, PI + 0.22 * sin(t * 0.7), -0.16 + 0.05 * sin(t * 1.1), 0, s * 0.92, I, c.fl);
      attach(saveM(), 'b4J', 0, -3.0 - 0.55 * max(0, sin(t * 2.6)), -1.75, 0.1 * sin(t * 2.6), 0, 0, 1, I, c.fl);
      for (const e of b.parts)
        if (e.tag === 'h' && !e.dead)
          drawLimb('b4L', [b.f + 1.8 * s, b.l + e.sd * 8.6 * s, -6.4 * s], [e.pf + 2.4 * s, e.pl, -0.5 * s], s * 0.95, I, e.fl);
    },
  },
  {
    hf: 0.4,
    long: 1,
    init(b) {
      for (const [z, x, h] of [
        [-24, 0, -1.1],
        [-16, 2.4, -0.8],
        [-16, -2.4, -0.8],
        [-8, 2.9, -0.6],
        [-8, -2.9, -0.6],
        [0, 3.2, -0.5],
        [0, -3.2, -0.5],
        [8, 4.2, -1.1],
        [8, -4.2, -1.1],
        [13, 4.3, -1.1],
        [13, -4.3, -1.1],
      ])
        bpart(b, 'bTur', z, x, 110, 1.3, { tag: 't', h });
      bpart(b, 'bCore', 13, 0, 1250, 2, { core: 1 });
    },
    upd(b, t) {
      const F = view.F,
        s = b.s,
        e = clamp(t / 21);
      const end = F * 0.42 - 13 * s;
      b.f = lerp(F + 36 * s, end, e * (2 - e) * 0.25 + e * 0.75);
      b.arr = e >= 1;
      b.l = b.arr ? sin((t - 21) * 0.6) * view.L * 0.22 : sin(t * 0.3) * view.L * 0.12 * (1 - 0);
      const T = alive(b, 't').filter((x) => x.f < F && x.f > P.f + 2);
      b.parts.forEach((x) => {
        put(b, x);
        if (x.f < -F - 4 && x.tag) {
          x.dead = true;
          x.gone = 1;
        }
      });
      b.core.inv = b.core.inv0 = !b.arr;
      const c = b.core;
      if (T.length)
        tick(b, 'a', 1.1 / max(1, T.length * 0.4), (n) => {
          const x = T[n % T.length];
          n % 4 ? fan(x.f - 1, x.l, 3, 0.3, 9.5, aimA(x.f, x.l), 1, OR) : ring(x.f, x.l, 10, 7, n);
        });
      if (b.arr) {
        tick(b, 'w', 0.2, (n) => {
          if (n % 40 < 26) for (const s of [-1, 1]) eb(c.f - 1, c.l + s * 3, s * sin(n * 0.21) * 0.9, 9, 0, PK);
        });
        tick(b, 'b', 5, (n) => {
          for (const q of [-1, 0, 1]) beam(c, q * 0.42 + (n % 2 ? 0.2 : -0.2), { w: 0.6, dur: 1.2, warn: 1.1, c: OR });
        });
        tick(b, 'r', 3.1, (n) => ring(c.f, c.l, 22, 7.5, n * 0.2, 0, VI));
        if (b.hpk < 0.45 && !b.v) {
          b.v = 1;
          setView('V');
        }
      }
    },
    draw(b, t) {
      drawP('b5', b.f, b.l, -0.4, PI, 0, 0, b.s, WHITE, b.fl);
      {
        const M = saveM();
        for (let i = 0; i < 10; i++) {
          const s = i % 2 ? 1 : -1;
          attach(
            M,
            'bTurH',
            s * (i < 4 ? 1.9 : 3.1),
            i < 4 ? -0.55 : -0.25,
            -24 + i * 4.6,
            0,
            0.9 * sin(t * 0.8 + i * 1.3),
            0,
            0.62,
          );
        }
        for (const s of [-1, 1]) {
          attach(M, 'bTurH', s * 4.2, -0.75, 18, 0, 0.8 * sin(t * 0.7 + s), 0, 0.9);
          attach(M, 'bTurH', s * 4.2, -3.5, 7 + 6 * s, PI, 0.8 * sin(t * 0.9 + s), 0, 0.8);
        }
        attach(M, 'radar', 0, 5.2, 16.4, 0, t * 1.6, 0, 2.4);
        attach(M, 'radar', 0, 0.7, -8, 0, -t * 2, 0, 1.5);
      }
    },
  },
  {
    hf: 0.44,
    init(b) {
      bpart(b, 'bCore', -2.6, 0, 1000, 2, { core: 1, h: 1.2, s: 0.9 });
      for (const s of [-1, 1]) bpart(b, 'b6C', -4, s * 5.4, 220, 1.6, { tag: 'c', sd: s, own: 1 });
    },
    upd(b, t) {
      b.l = lerp(sin(t * 0.7) * view.L * 0.4, view.L * (0.22 + 0.3 * sin(t * 0.7)), sin(view.th));
      b.f += sin(t * 1.1) * view.F * 0.1;
      const c = b.core;
      for (const e of b.parts) {
        if (e.tag) (put(b, e, -4 + sin(t * 1.7 + e.sd) * 1.6, e.sd * (5.4 + sin(t * 1.2) * 0.8)), (e.yaw = PI + e.sd * 0.25));
        else put(b, e);
      }
      const C = alive(b, 'c');
      if (C.length)
        tick(b, 'c', 0.9, (n) => {
          const e = C[n % C.length];
          fan(e.f - 1.5, e.l, 5, 0.7, 10, aimA(e.f, e.l), 1, OR);
        });
      tick(b, 'r', 2.7, (n) => {
        for (let k = 0; k < 3; k++) ring(c.f, c.l, 12, 6.2 + k * 1.5, n * 0.3 + k * 0.13, 0, k % 2 ? VI : PK);
      });
      if (b.hpk < 0.65)
        tick(b, 'b', 5.5, (n) => {
          beam(c, -0.9, { spin: 0.75, w: 0.7, dur: 2.2, c: [0.3, 0.8, 1] });
          if (gm.diff > 1 || b.hpk < 0.3) beam(c, 0.9, { spin: -0.75, w: 0.5, dur: 2.2, warn: 1.6, c: [0.3, 0.8, 1] });
        });
      if (b.hpk < 0.5)
        tick(b, 'm', 4, () => {
          for (const s of [-1, 1]) spawn('mine', 'chase', 0, 1, s * 0.5, { f: b.f });
        });
    },
    draw(b, t) {
      const s = b.s;
      drawP('b6', b.f, b.l, -0.8 + sin(t * 2.2) * 0.25, PI, 0, -b.dl * 0.02, s, WHITE, b.fl);
      {
        const M = saveM();
        attach(M, 'radar', 0, 3.1, 1, 0, t * 2.2, 0, 1.6);
        for (const s of [-1, 1]) attach(M, 'bTurH', s * 1.9, 1.75, -0.6, 0, 0.8 * sin(t * 1.2 + s), 0, 0.55);
      }
      for (const q of [-1, 1])
        for (let i = 0; i < 4; i++) {
          if ((b.brk || 0) > (q > 0 ? i * 2 : i * 2 + 1) && i > 1) continue;
          const ph = t * 3 + i * 1.7 + (q > 0 ? PI : 0),
            st = max(0, sin(ph)) * 2,
            z = -2.4 + i * 1.7;
          const A = [b.f + z * s, b.l + q * 3 * s, -0.8],
            K = [b.f + z * 1.9 * s, b.l + q * 6.8 * s, 2.2 + st * 0.5],
            T = [b.f + (z * 2.5 + cos(ph) * 1.1) * s, b.l + q * 9 * s, -7 + st];
          drawLimb('limb', A, K, 0.8 * s, WHITE, b.fl);
          drawLimb('limb', K, T, 0.55 * s);
          // it flies on its feet: a jet under each, pushing harder as the leg comes up
          W3(...T);
          const y = wy - 0.4 * s,
            j = (0.75 + 0.35 * st) * (0.9 + 0.1 * sin(t * 47 + i * 3));
          RW.line(wx, y, wz, wx, y - 6.5 * j, wz, 1.3 * s, 0.25, 0.6, 1.5, 0.35);
          RW.line(wx, y, wz, wx, y - 3.6 * j, wz, 0.7 * s, 0.9, 1.2, 1.6, 0.8);
          S1.add(SP.GLOW, wx, y - 0.3, wz, 2.2 * j, 0.6, 1, 1.8, 0.9);
          S1.add(SP.FLARE, wx, y - 0.2, wz, 1.4 * j, 0.6, 0.9, 1.4, 0.7, t);
          if (!SIM.on && rnd() < 0.12) {
            const g = groundAt(wx, wz),
              a = rnd(TAU);
            if (y - g < 22)
              pt(
                SP.PUFF,
                wx + cos(a) * 2,
                g + 0.5,
                wz + sin(a) * 2,
                cos(a) * 9,
                rnd(1, 3),
                sin(a) * 9 + SCR(),
                1.2,
                2.6,
                0.62,
                0.61,
                0.6,
                0.3,
                1.2,
              );
          }
          drawP('drone', K[0], K[1], K[2], t, 0, 0, 0.8 * s);
        }
      for (const e of b.parts)
        if (e.tag && !e.dead) {
          drawLimb('limb', [b.f - 1.5 * s, b.l + e.sd * 2.6 * s, 0], [e.pf + s, e.pl, 0], 0.7 * s);
          DMG = max(DMG, DMGK(e));
          drawP('b6A', e.pf, e.pl, e.h, e.yaw, 0, 0, s, WHITE, e.fl);
          const M = saveM(),
            o = 0.12 + 0.5 * (0.5 + 0.5 * sin(t * 3.2 + e.sd));
          attach(M, 'b6PR', 0.75, 0, -0.4, 0, -o, 0, 1, WHITE, e.fl);
          attach(M, 'b6PL', -0.75, 0, -0.4, 0, o, 0, 1, WHITE, e.fl);
        }
    },
  },
  {
    hf: 0.3,
    init(b) {
      b.s *= 0.86;
      bpart(b, 'bCore', 0, 0, 900, 1.9, { core: 1, h: 1 });
      for (let i = 0; i < 8; i++) bpart(b, 'b7S', 0, 0, 90, 1.25, { tag: 's', i });
      for (let i = 0; i < 4; i++) {
        const a = (i * PI) / 2 + PI / 4;
        bpart(b, 'bTur', sin(a) * 10.5, cos(a) * 10.5, 190, 1.4, { tag: 't' });
      }
    },
    upd(b, t) {
      b.l = sin(t * 0.35) * view.L * 0.14;
      const c = b.core;
      for (const e of b.parts) {
        if (e.tag === 's') {
          const a = t * 0.6 + b.sp + (e.i / 8) * TAU;
          put(b, e, cos(a) * 4.6, sin(a) * 4.6);
          e.yaw = PI - a;
        } else put(b, e);
      }
      const T = alive(b, 't').filter((e) => e.f > P.f + 2 && e.f < view.F + 1),
        S = alive(b, 's');
      if (T.length)
        tick(b, 't', 1.2, (n) => {
          const e = T[n % T.length];
          fan(e.f, e.l, 4, 0.5, 9.5, aimA(e.f, e.l), 1, OR);
        });
      tick(b, 'x', 9, (n) => {
        const s = n % 2 ? 1 : -1;
        for (let i = 0; i < 4; i++)
          beam(c, PI / 4 + (i * PI) / 2, { spin: 0.36 * s, w: 0.45, warn: 1.3, dur: 4.2, c: [1, 0.45, 0.12] });
      });
      tick(b, 's', b.hpk < 0.5 ? 0.12 : 0.2, (n) => {
        const k = n % 50;
        if (k < 28) for (let i = 0; i < 2; i++) eb(c.f, c.l, n * 0.21 + i * PI, 7.8, 0, PK);
      });
      if (S.length < 4 || b.hpk < 0.5) tick(b, 'r', 3, (n) => ring(c.f, c.l, 20, 7, n * 0.1, 0, VI));
    },
    draw(b, t) {
      drawP('b7', b.f, b.l, -1.6, b.sp * 0.35, 0, 0, b.s, WHITE, b.fl);
      if (!b.open) drawP('d_halo', b.f, b.l, -1, 0, PI / 2, 0, b.s * (6 + sin(t * 3) * 0.2), [1.6, 0.6, 0.4]);
      if (!b.open) drawP('d_halo', b.f, b.l, 0.4, t * 1.1, PI / 2 + 0.5 * sin(t * 0.9), 0, b.s * 3.2, [1.6, 0.7, 0.4]);
      {
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU + PI / 8,
            u = 0.5 + 0.5 * sin(t * 3 - i * 0.8);
          drawP('d_greb1', b.f + cos(a) * 3.9 * b.s, b.l + sin(a) * 3.9 * b.s, -1.6 + u * 1.1, -a, 0, 0, [
            b.s * 0.9,
            b.s * 1.1,
            b.s * 0.9,
          ]);
        }
      }
    },
  },
  {
    hf: 0.36,
    last: 1,
    init(b) {
      bpart(b, 'b8', 0, 0, 2700, 2.4, { core: 1, own: 1 });
      for (let i = 0; i < 8; i++) bpart(b, 'b8O', 0, 0, 190, 1.2, { tag: 'o', i });
    },
    upd(b, t) {
      b.l = sin(t * 0.45) * view.L * 0.25;
      const c = b.core;
      put(b, c);
      for (const e of b.parts)
        if (e.tag) {
          const s = e.i % 2 ? 1 : -1,
            a = t * 0.8 * s + (e.i / 8) * TAU,
            R = e.i % 2 ? 7.6 : 5.4;
          put(b, e, cos(a) * R * 0.8, sin(a) * R);
        }
      const O = alive(b, 'o');
      const p = b.hpk > 0.66 ? 0 : b.hpk > 0.33 ? 1 : 2;
      if (p !== b.p) {
        b.p = p;
        b.c = {};
        if (p) {
          cancelBullets();
          setView(p === 1 ? 'H' : 'C');
          W3(b.f, b.l);
          shock(wx, wy, wz, 0.08);
          flash(0.5, [0.8, 0.6, 1]);
          shakeIt(1);
          radio(p === 1 ? 'The Ark is shifting phase. Gravity inverted' : 'Last form. Finish it, Confidence');
        }
      }
      if (O.length)
        tick(b, 'o', 0.7, (n) => {
          const e = O[n % O.length];
          if (e.f > P.f + 2) fan(e.f, e.l, 2, 0.2, 9, aimA(e.f, e.l), 1, [0.2, 1, 0.75]);
        });
      if (p === 0) {
        tick(b, 'f', 0.17, (n) => {
          const k = n % 56;
          if (k < 34) for (let i = 0; i < 4; i++) eb(c.f, c.l, sin(n * 0.05) * 3 + (i * PI) / 2, 7.5, 0, i % 2 ? VI : PK);
        });
        tick(b, 'r', 4.5, (n) => ring(c.f, c.l, 26, 9, 0, 1, OR));
      } else if (p === 1) {
        tick(b, 'r', 1.5, (n) => {
          for (let i = 0; i < 20; i++) {
            const a = (i / 20) * TAU;
            eb(c.f, c.l, a + n * 0.2, 6.5 + 1.6 * sin(a * 5), 0, n % 2 ? PK : VI);
          }
        });
        tick(b, 'b', 5.2, (n) => {
          for (const s of [-1, 1]) beam(c, s * 0.8, { spin: -s * 0.5, w: 0.6, dur: 2, c: [0.75, 0.3, 1] });
        });
      } else {
        tick(b, 's', 0.1, (n) => {
          const k = n % 70;
          if (k < 46) {
            eb(c.f, c.l, n * 0.19, 8.2, 0, PK);
            eb(c.f, c.l, -n * 0.23 + 2, 7.2, 0, VI);
          }
        });
        tick(b, 'b', 7, (n) => {
          for (let i = 0; i < 5; i++)
            beam(c, (i - 2) * 0.5, { w: 0.45, dur: 2.4, warn: 1.4, spin: n % 2 ? 0.14 : -0.14, c: [0.2, 1, 0.75] });
        });
        tick(b, 'a', 2.6, () => fan(c.f, c.l, 7, 0.5, 11, aimA(c.f, c.l), 1, OR));
      }
    },
    draw(b, t) {
      const c = b.core;
      drawP(
        'b8',
        c.pf,
        c.pl,
        -0.3,
        PI + sin(t) * 0.2,
        0,
        0,
        b.s * (1 + 0.03 * sin(t * 5)),
        b.p === 2 ? [1.7, 0.6, 1.2] : WHITE,
        c.fl,
      );
      const [r1, r2, un] = b.join || [0, 0, 1];
      drawP('b8R', b.f + r1 * 0.5, b.l - r1, -0.8, t * 0.5, sin(t * 0.4) * 0.35 + r1 * 0.09, cos(t * 0.3) * 0.35, b.s);
      drawP('b8R', b.f + r2 * 0.5, b.l + r2, -0.8, -t * 0.35, PI / 2 + sin(t * 0.3) * 0.3 + r2 * 0.09, t * 0.22, b.s * 1.35);
      for (let i = 0; i < 6; i++) {
        let f = b.f + sin((i / 6) * TAU) * 2 * b.s,
          l = b.l + cos((i / 6) * TAU) * 2 * b.s,
          h = -1.5;
        const a0 = (i / 6) * TAU;
        let a = a0;
        for (let j = 0; j < 7; j++) {
          a += sin(t * 1.4 + j * 0.7 + i) * 0.28 * un + (1 - un) * 1.15;
          const n = [f + sin(a) * 1.9 * b.s, l + cos(a) * 1.9 * b.s, h - 1.1];
          drawLimb('tent', [f, l, h], n, (1.1 - j * 0.13) * b.s);
          [f, l, h] = n;
        }
      }
    },
  },
];
function startBoss() {
  gm.phase = 'boss';
  gm.pt = 0;
  const S = BOSS[gm.stage],
    b = (gm.boss = {
      S,
      t: 0,
      f: view.F + 16,
      l: 0,
      dl: 0,
      parts: [],
      c: {},
      ct: {},
      s: clamp(min(view.L / 9.8, view.F / 10), 0.78, 1.12),
      oh: 0,
      rx: 1,
      sp: 0,
      q: new THREE.Quaternion(),
      hs: (1.6 - gm.stage * 0.03) * DIFF[gm.diff].hp,
      hpk: 1,
      fl: 0,
      dt: 0,
      p: -1,
    });
  b.s0 = b.s;
  b.N = ENTER[gm.stage];
  b.E = b.N.E;
  S.init(b);
  b.s0 = b.s;
  b.max = b.parts.reduce((a, e) => a + e.mhp, 0);
  playSong(S.last ? 'last' : 'boss');
  b.name = STAGES[gm.stage].boss;
  gm.hold = b.E - 0.5;
}
function stepBoss(b, dt) {
  b.t += dt;
  b.dt = dt;
  const S = b.S,
    t = b.t;
  if (b.die !== undefined) return dieBoss(b, dt);
  const ol = b.l;
  if (!S.long) b.f = view.F * S.hf;
  const ready = t > b.E;
  if (!ready) b.c = {};
  attitude(b, t);
  S.upd(b, S.long ? max(0, t - b.E * 0.5) : t);
  b.oh = 0;
  if (!ready) {
    const o = b.N.f(b, t);
    b.oh = o[2];
    b.f += o[0];
    b.l += o[1];
    for (const p of b.parts) {
      p.f += o[0];
      p.l += o[1];
      if (p.pf !== undefined) {
        p.pf += o[0];
        p.pl += o[1];
      }
    }
    P.inv = max(P.inv, 0.3);
    ebs.length = 0;
    beams.length = 0;
  } else {
    b.dl = damp(b.dl, (b.l - ol) / dt, 5, dt);
    b.rx = 1;
    b.sp = 0;
    if (!b.rd) {
      b.rd = 1;
      b.s = b.s0;
      b.dl = 0;
      b.join = null;
      b.open = 0;
    }
  }
  for (const p of b.parts) p.inv = !ready || !!p.inv0 || (p === b.core && S.guard && alive(b, S.guard).length > 2);
  let h = 0;
  for (const p of b.parts) if (!p.dead) h += max(0, p.hp);
  b.hpk = h / b.max;
  if (ready) bossBreak(b);
  b.fl = max(0, b.fl - dt * 4);
  for (const p of b.parts)
    if (p.dead && !p.cnt && !p.gone) {
      p.cnt = 1;
      b.fl = 0.35;
      if (!SIM.on) {
        W3(p.f, p.l, 0.6);
        const n = p.m === 'bTur' ? 'bTurH' : p.m === 'b6C' ? 'b6A' : p.m;
        mega2(wx, wy, wz, 2);
        wreck(n, wx, wy, wz, { s: b.s * (p.s || 1), k: 1.7, pop: 4, v: [rnd(-6, 6), rnd(5, 11), rnd(-5, 5)] });
        wreck('chunk', wx, wy, wz, { s: 0.8, k: 0.7, v: [rnd(-9, 9), rnd(4, 10), rnd(-6, 6)] });
      }
      shakeIt(0.6);
      if (rnd() < 0.4) items.push({ f: p.f, l: p.l, k: pick(['P', 'S', 'O', 'B']), a: 0, vl: rnd(-2, 2), vf: 2 });
    }
  if (b.core.dead) {
    b.die = 0;
    sfx('down');
    b.bn = 0;
    cancelBullets();
    P.inv = 9;
    playSong(null);
    gm.slow = 0.35;
    gm.slowT = 1.2;
    for (const p of b.parts)
      if (!p.dead && p !== b.core) {
        p.dead = true;
        p.cnt = 1;
      }
    for (const x of ens) if (!x.boss) kill(x);
  }
}
function dieBoss(b, dt) {
  b.die += dt;
  b.bn -= dt;
  b.t += dt;
  b.dt = dt;
  const R = 6 * b.s,
    L = b.S.long,
    sp = gm.stage === 4,
    q = b.die,
    fall = sp ? 0 : max(0, q - 1.5) ** 2 * 7,
    H = sin(view.th);
  b.fl = q < 1.5 ? 0.12 + 0.12 * sin(q * 40) : 0;
  b.f -= dt * 0.8;
  if (b.q && ATT[gm.stage])
    b.q.multiply(_q.setFromEuler(_eu.set(dt * 0.16 * min(3, q), dt * 0.05, dt * 0.24 * min(3, q) * (gm.stage % 2 ? 1 : -1))));
  b.l += (fall - (b.fa || 0)) * H;
  b.oh = -fall * cos(view.th);
  b.fa = fall;
  for (const p of b.parts) {
    if (p.pf !== undefined) put(b, p);
    else {
      p.l += dt * max(0, q - 1.2) * 9;
    }
  }
  const X = () => {
    BT = b.q && ATT[gm.stage] ? b : null;
    HO = b.oh;
    W3(b.f + rnd(-R, R) * (L ? 1.6 : 0.7) + (L ? 8 : 0), b.l + rnd(-R, R) * 0.8, rnd(-0.5, 1.5));
    BT = null;
    HO = 0;
  };
  X();
  const y = wy,
    gy = sp ? -999 : groundAt(wx, wz);
  if (b.bn <= 0) {
    b.bn = lerp(0.22, 0.07, min(1, q / 3));
    X();
    boom(wx, wy, wz, rnd(0.8, 1.9));
    if (rnd() < 0.45) wreck('chunk', wx, wy, wz, { s: rnd(0.5, 1.2), k: 0.9, v: [rnd(-9, 9), rnd(3, 11), rnd(-8, 8)] });
    shakeIt(0.3);
  }
  W3(b.f + (L ? 8 : 0), b.l);
  const cy = wy + cos(view.th) * b.oh;
  if (q > 1.5 && !b.f1) {
    b.f1 = 1;
    radio(sp ? 'Core breach. Stand clear' : 'It is going down');
  }
  if (!b.fin && (sp ? q > 4 : cy < groundAt(wx, wz) + 3 || q > 5)) {
    b.fin = 1;
    sfx('impact');
    const x = wx,
      z = wz,
      Y = sp ? wy : groundAt(x, z) + 1;
    mega(x, Y, z, 7);
    if (overSea(x, z)) {
      splash(x, z, 7);
      for (let i = 0; i < 6; i++) later(i * 0.12, () => splash(x + rnd(-12, 12), z + rnd(-12, 12), 4));
    } else if (!sp) {
      scar(x, z, 17);
      for (let i = 0; i < 8; i++) dust(x + rnd(-14, 14), Y, z + rnd(-12, 12), 4.5, DC[STY[gm.stage]], 9);
    }
    for (let i = 0; i < 9; i++)
      wreck('chunk', x + rnd(-4, 4), Y + 2, z + rnd(-4, 4), {
        s: rnd(0.8, 1.8),
        k: 1.2,
        v: [rnd(-15, 15), rnd(10, 24), rnd(-13, 13)],
      });
    for (let i = 0; i < 4; i++) later(0.15 + i * 0.16, () => mega2(x + rnd(-9, 9), Y + rnd(4), z + rnd(-9, 9), 3.4));
    fx(1.6, (u) => {
      for (let i = 0; i < 3; i++) ringXZ(x, Y + 0.5 + i, z, 5 + u * (46 - i * 9), 2.2 * (1 - u) + 0.1, [1.4, 0.9, 0.45], 1 - u);
    });
    shock(x, Y, z, 0.1);
    flash(0.3);
    shakeIt(2);
    light(x, Y + 3, z, 1.4, 0.8, 0.45, 9, 1.4);
    gm.score += 50000 * (gm.stage + 1);
    if (b.pit) {
      b.pit.to = 0;
      b.pit.fol = 0;
    }
    gm.boss = null;
    startClear();
  }
}
