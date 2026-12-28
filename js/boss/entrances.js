// Boss entrances

// ---------- boss entrances: return [forward, lateral, depth] offsets; cam = camera orbit during the scene ----------
const once = (b, k, f) => {
  b.on = b.on || {};
  if (!b.on[k]) {
    b.on[k] = 1;
    f();
  }
};
// The motor winds up for 550 ms before the latch hits in dock.mp3.
function coupling(b, id, contact) {
  if (b.t >= contact - 0.55) once(b, 'motor' + id, () => sfx('dock'));
}
// a part flies in on its own and locks on: called every step until it sits. dir = where it comes from (forward, lateral)
const dock = (b, p, t0, dur, df, dl) => {
  const u = clamp((b.t - t0) / dur),
    q = (1 - u) ** 2.2;
  if (q > 0) {
    p.f += df * q;
    p.l += dl * q;
    if (p.pf !== undefined) {
      p.pf += df * q;
      p.pl += dl * q;
    }
  }
  coupling(b, b.parts.indexOf(p), t0 + dur);
  if (u >= 1)
    once(b, 'k' + b.parts.indexOf(p), () => {
      W3(p.f, p.l, 1);
      clamped(wx, wy, wz, 1);
    });
};
const clamped = (x, y, z, k) => {
  shakeIt(0.25 * k);
  ringFx(x, y, z, 2.4 * k, [1.4, 0.9, 0.5]);
  for (let i = 0; i < 9 * k; i++)
    pt(SP.STREAK, x, y, z, rnd(-16, 16), rnd(2, 14), rnd(-16, 16), 0.06, 0, 2, 1.1, 0.4, 1, rnd(0.2, 0.5), 18, 0.05);
};
const ENTER = [
  {
    E: 6.2,
    cam: [0.9, -0.35, -0.05, 0.55, 34, 40],
    f(b, t) {
      const k = smooth(0.6, 4.7, t);
      W3(b.f, b.l);
      const x = wx,
        z = wz;
      once(b, 0, () => {
        sfx('rumble');
        for (let i = 0; i < 4; i++) {
          const sx = i < 2 ? -1 : 1;
          fx(5.4, (u, tt) => {
            const a = tt * 1.3 + i * 1.7,
              w = smooth(1.6, 3.4, tt);
            RW.line(
              x + sx * (12 + i * 3),
              GY,
              z + (i % 2 ? 6 : -6),
              lerp(x + sx * 8 + sin(a) * 26, x + sx * 2, w),
              lerp(70, 6, w),
              lerp(z + cos(a) * 26 - 10, z, w),
              1.1,
              0.55,
              0.7,
              1,
              0.28 * sin(u * PI),
            );
          });
        }
      });
      for (let i = 0; i < 3; i++)
        if (rnd() < b.dt * 20)
          pt(
            SP.PUFF,
            x + rnd(-11, 11),
            b.oh + rnd(-3, 1),
            z + rnd(-7, 7) - 34 * (1 - k),
            rnd(-3, 3),
            rnd(2, 6),
            4,
            3,
            3,
            ...STAGES[0].cloud.c,
            0.5,
            1.1,
          );
      if (t > 3.6 && t < 6 && rnd() < b.dt * 30) {
        const a = rnd(TAU);
        pt(
          SP.PUFF,
          x + cos(a) * 6,
          GY + 1,
          z + sin(a) * 6,
          cos(a) * 17,
          rnd(0, 2),
          sin(a) * 17,
          1.4,
          3,
          0.42,
          0.38,
          0.44,
          0.25,
          1.1,
        );
      }
      if (t > 4.6)
        once(b, 'w', () => {
          ringFx(x, GY, z, 6, [0.7, 0.8, 1]);
          shock(x, 0, z, 0.05);
          sfx('warp');
          shakeIt(1);
          flash(0.12, [1, 0.8, 0.6]);
        });
      // its gun mounts arrive separately and lock onto the hull
      b.parts.forEach((p, i) => p.tag && dock(b, p, 2.6 + i * 0.42, 1.5, 16, (i % 2 ? 1 : -1) * 34));
      return [34 * (1 - k), 0, 46 * (1 - k) - sin(clamp((t - 4.4) / 1.4) * PI) * 1.5];
    },
  },
  {
    E: 7.4,
    cam: [PI / 2, PI / 2, 0.07, 0.07, 46, 46],
    own: 1,
    f(b, t) {
      once(b, 0, () => {
        sfx('rumble');
        boil(0, -view.F * 0.8, 6, 1.1);
      });
      return [0, 0, 0];
    },
  },
  {
    E: 5.8,
    cam: [1.2, 1.9, 0.25, -0.05, 44, 40],
    f(b, t) {
      const k = smooth(0.7, 4.1, t);
      W3(b.f, b.l);
      const x = wx,
        z = wz;
      once(b, 0, () => {
        sfx('fly');
        for (let i = 0; i < 14; i++) later(i * 0.12, () => dust(rnd(-14, 4), 26 + rnd(8), z + rnd(-20, 14), 5, DC.snow, 2));
      });
      if (t > 1.6)
        once(b, 1, () => {
          sfx('warp');
          shock(x, 20, z, 0.05);
        });
      for (let i = 0; i < 4; i++) coupling(b, 'rail' + i, 3.7 + i * 0.32);
      if (t > 3.7)
        once(b, 2, () => {
          shakeIt(1.2);
          flash(0.25);
          for (let i = 0; i < 10; i++) dust(rnd(-14, 6), GY + 2, z + rnd(-26, 20), 4, DC.snow, 14);
          ringFx(x, -10, z, 6, [1, 0.9, 1]);
        });
      return [(1 - k) * 46 - sin(k * PI) * 12, -(1 - k) * 44 + sin(k * PI) * 15, sin(k * PI) * 13];
    },
  },
  {
    E: 6.8,
    cam: [0.5, -0.5, 0.35, 0.8, 38, 42],
    f(b, t) {
      const k = smooth(2, 5.2, t);
      b.rx = 1 + (1 - smooth(3.2, 6.2, t)) ** 2 * 5;
      W3(b.f, b.l);
      const x = wx,
        z = wz;
      once(b, 0, () => {
        sfx('rumble');
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU;
          later(0.25 * i, () => {
            pillar(x + cos(a) * 11, z + sin(a) * 11, 80, 1.2, [0.1, 0.95, 0.75], 5 - 0.25 * i);
            erupt('ruin', x + cos(a) * 11, z + sin(a) * 11, 1.6);
          });
        }
      });
      if (t < 5 && rnd() < b.dt * 9)
        bolt([x + rnd(-11, 11), 30, z + rnd(-11, 11)], [x + rnd(-5, 5), GY, z + rnd(-5, 5)], [0.2, 1.2, 0.95], 0.22, 0.25);
      if (t > 2.1)
        once(b, 1, () => {
          for (let i = 0; i < 4; i++) erupt('ruin', x + rnd(-6, 6), z + rnd(-6, 6), 4);
          shakeIt(1.3);
          sfx('big');
        });
      if (t > 5.2)
        once(b, 2, () => {
          shock(x, 0, z, 0.07);
          flash(0.3, [0.4, 1, 0.85]);
          ringFx(x, 0, z, 5, [0.2, 1.3, 1]);
          shakeIt(0.8);
          sfx('bomb');
        });
      return [0, 0, -30 * (1 - k)];
    },
  },
  {
    E: 6.4,
    cam: [0.55, 1.5, -0.12, 0.1, 46, 52],
    f(b, t) {
      const k = 1 - (1 - clamp((t - 1.6) / 1.5)) ** 4;
      W3(view.F * 0.4, 0, -2);
      const x = wx,
        y = wy,
        z = wz;
      once(b, 0, () => {
        fx(1.6, (u, tt) => {
          S1.add(SP.FLARE, x, y, z - 26, 22 * u, 0.4, 0.9, 1.7, u, tt * 3);
          for (let i = 0; i < 4; i++) ringUp(x, y, z - 26, 20 * (1.1 - u) * (1 + i * 0.3) + 2, 0.25, [0.4, 0.9, 1.7], u);
          if (often(0.4))
            bolt(
              [x + rnd(-14, 14), y + rnd(-9, 9), z - 26],
              [x + rnd(-14, 14), y + rnd(-9, 9), z - 26],
              [0.4, 0.8, 1.7],
              0.2,
              0.2,
            );
        });
        sfx('charge');
      });
      if (t > 1.6)
        once(b, 1, () => {
          flash(0.9, [0.7, 0.9, 1]);
          shock(x, y, z, 0.1);
          shakeIt(1.8);
          sfx('warp');
          sfx('big');
          fx(1, (u) => {
            for (let i = 0; i < 9; i++)
              RW.line(
                x + (i - 4) * 2.4,
                y + sin(i * 3) * 3,
                z - 240,
                x + (i - 4) * 2.4,
                y + sin(i * 3) * 3,
                z + 20,
                0.9 * (1 - u),
                0.35,
                0.8,
                1.5,
                0.8 * (1 - u),
              );
          });
        });
      if (t > 2.4)
        once(b, 2, () => {
          for (let i = 0; i < 5; i++)
            cannon([x - 6 + i * 3, y + 2, z - 10], [x - 60 + i * 10, y - 30 + i * 9, z + 70], {
              c: [1.4, 0.4, 0.25],
              w: 0.7,
              ch: 0.4,
              dl: i * 0.25,
              hit: 0,
            });
        });
      return [t < 1.6 ? 500 : (1 - k) * 190, 0, -2 * (1 - k)];
    },
  },
  {
    E: 5.6,
    cam: [1.3, 1.85, 0.02, 0.22, 42, 44],
    f(b, t) {
      W3(b.f, 0);
      const x = wx - 6,
        z = wz;
      once(b, 0, () => {
        sfx('rumble');
        fx(1.5, (u, tt) => {
          ringXZ(x, GY + 0.4, z, 12 - 6 * u, 0.4, [1.4, 0.5, 0.2], u * (0.6 + 0.4 * sin(tt * 24)));
          if (often(0.5)) dust(x + rnd(-6, 6), GY, z + rnd(-6, 6), 1.6, DC.moon, 6);
        });
      });
      if (t > 1.5)
        once(b, 1, () => {
          for (let i = 0; i < 8; i++) erupt('moon', x + rnd(-8, 8), z + rnd(-8, 8), 3.6);
          mega(x, GY + 2, z, 4.5);
          shakeIt(1.6);
        });
      const u = clamp((t - 1.5) / 1.5),
        d = clamp((t - 3) / 0.7);
      const l = t < 1.5 ? 40 : t < 3 ? lerp(34, -view.L * 0.75, 1 - (1 - u) ** 2.2) : lerp(-view.L * 0.75, 0, d * d);
      if (t > 3.68)
        once(b, 2, () => {
          shakeIt(1.8);
          sfx('big');
          ringFx(x, GY, z, 9, [0.9, 0.9, 1]);
          shock(x, -4, z, 0.08);
          for (let i = 0; i < 7; i++) dust(x + rnd(-14, 14), GY + 1, z + rnd(-12, 12), 4.5, DC.moon, 10);
        });
      return [0, l, 0];
    },
  },
  {
    E: 6,
    cam: [0.2, -1.3, 0.55, 0.95, 46, 44],
    f(b, t) {
      // the bare core rises on its lift, then shields and guns come in from all sides and close round it
      const k = smooth(0.7, 2.9, t);
      b.open = 1;
      b.sp = (1 - smooth(0.7, 5, t)) * 9;
      b.parts.forEach((p, i) => {
        if (!p.tag) return;
        const a = i * 2.4,
          g = p.tag === 't';
        dock(b, p, g ? 3.7 + (i % 4) * 0.22 : 2.3 + p.i * 0.17, g ? 1 : 1.2, cos(a) * 30, sin(a) * 38);
      });
      W3(b.f, b.l);
      const x = wx,
        z = wz;
      once(b, 0, () => {
        sfx('rumble');
        for (let i = 0; i < 9; i++)
          later(i * 0.18, () => {
            ringFx(x, GY - 6 + i * 1.5, z, 7, [1.5, 0.55, 0.15]);
            sfx('ui');
          });
      });
      if (t < 4.6 && rnd() < b.dt * 16) {
        const a = rnd(TAU);
        pt(SP.STREAK, x + cos(a) * 8, GY - 4, z + sin(a) * 8, 0, rnd(14, 34), 0, 0.09, 0, 2, 0.8, 0.25, 1, 0.8, 0.6, 0.05);
        dust(x + cos(a) * 9, GY - 3, z + sin(a) * 9, 0.8, [0.16, 0.1, 0.075], 12);
      }
      if (t > 5.1) b.open = 0;
      if (t > 5.1)
        once(b, 1, () => {
          shakeIt(1.4);
          sfx('bomb');
          flash(0.45, [1, 0.7, 0.4]);
          ringFx(x, 0, z, 8, [1.6, 0.7, 0.25]);
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * TAU;
            bolt([x, 1, z], [x + cos(a) * 15, rnd(-4, 4), z + sin(a) * 15], [1.6, 0.7, 0.25], 0.3, 0.5);
          }
        });
      return [0, 0, -48 * (1 - k)];
    },
  },
  {
    E: 7.6,
    cam: [-0.8, 0.6, 0.45, 0.95, 40, 42],
    f(b, t) {
      // the eye comes down the length of the Ark, folded shut; the rings close on it from both sides, then the arms open
      const k = 1 - (1 - clamp((t - 0.5) / 2.3)) ** 2.4,
        r = (t0) => (1 - clamp((t - t0) / 1.3)) ** 2.2 * 46;
      b.join = [r(2.4), r(3.1), smooth(4.7, 6.6, t)];
      W3(b.f, b.l, 0.5);
      const x = wx,
        y = wy,
        z = wz;
      post.fade = min(post.fade, 1 - 0.35 * sin(clamp(t / 5.6) * PI));
      once(b, 0, () => {
        sfx('rumble');
        sfx('charge');
      });
      for (const [i, t0] of [2.4, 3.1].entries()) {
        coupling(b, 'ring' + i, t0 + 1.28);
        if (t > t0 + 1.28) once(b, 'r' + i, () => clamped(x, y, z, 2));
      }
      b.parts.forEach((p, i) => p.tag && dock(b, p, 3.6 + p.i * 0.14, 1.1, cos(i * 2.4) * 34, sin(i * 2.4) * 34));
      if (t < 5.8 && rnd() < b.dt * 12)
        bolt(
          [x + rnd(-26, 26), rnd(10, 26), z + rnd(-26, 26)],
          [x + rnd(-4, 4), y, z + rnd(-4, 4)],
          rnd() < 0.5 ? [1, 0.3, 1.4] : [0.2, 1.2, 0.95],
          0.26,
          0.28,
        );
      if (t > 5.5)
        once(b, 1, () => {
          flash(0.4, [0.9, 0.7, 1]);
          shock(x, y, z, 0.12);
          shakeIt(2.2);
          sfx('big');
          sfx('warp');
          ringFx(x, 0, z, 7, [1.3, 0.4, 1.4]);
          later(0.25, () => ringFx(x, 0, z, 9, [0.2, 1.4, 1.1]));
        });
      return [150 * (1 - k), 0, 10 * (1 - k)];
    },
  },
];
// Leviathan breaches twice before the fight; lateral 18 is the sea surface in the side view
// Field coordinates: f along the sea, l positive down. Return position and
// velocity together so neither the apex nor the handoff depends on frame rate.
const levGravity = (L) => (8 * (18 + 0.24 * L)) / 3.25 ** 2;
function levPath(t, F, L) {
  const dive = 3.7,
    rise = 5.55,
    flight = 3.25,
    g = levGravity(L);
  const span = max(15, 1.12 * F),
    speed = (2 * span) / flight;
  const landV = (g * flight) / 2;
  if (t <= dive) {
    const dt = t - dive;
    return [-span - speed * dt, 18 + dt * (landV + (g * dt) / 2), -speed, landV + g * dt];
  }
  const duration = ENTER[1].E - rise;
  const vf = (0.58 * F) / duration,
    vl = -18 / duration - (g * duration) / 2;
  if (t >= rise) {
    const dt = t - rise;
    return [vf * dt, 18 + dt * (vl + (g * dt) / 2), vf, vl + g * dt];
  }
  // Turn underwater, matching both ballistic arcs at the waterline.
  const d = rise - dive,
    u = (t - dive) / d;
  const join = (a, z, m, n) => {
    const delta = (z - a) / d,
      k = 3 * delta - 2 * m - n,
      r = m + n - 2 * delta;
    return [a + d * u * (m + u * (k + u * r)), m + u * (2 * k + 3 * u * r)];
  };
  const [f, df] = join(-span, 0, -speed, vf);
  const [l, dl] = join(18, 18, landV, vl);
  return [f, l, df, dl];
}

// Steer with bounded thrust. The same vector drives the exhaust and the head.
function levSteer(b, gf, gl, boost, dt) {
  const h = b.hd,
    x = gf - h[0],
    y = gl - h[1];
  const speed = hypot(b.vf, b.vl);
  const error = atan2(y, x) - h[2],
    radius = 4.6 * b.s;
  const turn = clamp(atan2(sin(error), cos(error)) * 4, -speed / radius, speed / radius);
  b.om = damp(b.om || 0, turn, 7, dt);
  const alignment = max(0, cos(error));
  const desired = min(22, (7 + alignment * min(12, hypot(x, y))) * boost);
  const along = clamp((desired - speed) * 4, -36, 24);
  const across = clamp(speed * b.om, -53, 53),
    g = levGravity(b.launchL);
  const c = cos(h[2]),
    s = sin(h[2]);
  const af = along * c - across * s,
    al = along * s + across * c - g;
  // A dive cuts lift. Gravity carries the head through the surface even
  // when the dive order arrives midway through a turn.
  const diving = gl > 18 && h[1] < 18;
  const lift = diving ? clamp((21 - b.vl) * 2 - g, -g, 12) : al;
  const thrustF = diving ? clamp(((b.vf < 0 ? -5 : 5) - b.vf) * 2, -24, 24) : af;
  const power = min(1, 82 / max(1, hypot(thrustF, lift))) * smooth(0, 0.32, b.t - b.E);
  b.jetF = thrustF * power;
  b.jetL = lift * power;
  const df = b.jetF * dt,
    dl = (b.jetL + g) * dt;
  h[0] += (b.vf + df / 2) * dt;
  h[1] += (b.vl + dl / 2) * dt;
  b.vf += df;
  b.vl += dl;
}

const levPlume = new Float32Array(15);
function levJets(b, t) {
  const force = hypot(b.jetF, b.jetL);
  if (force < 1 || b.l >= 18 || b.die !== undefined) return;
  const f = -b.jetF / force,
    l = -b.jetL / force;
  const k = smooth(0, 42, force) * smooth(18, 16, b.l);
  const length = (1.2 + 4.2 * k) * b.s * (1 + 0.06 * sin(39 * t));
  for (const side of [-1, 1]) {
    const x = b.f - b.core.vf * b.s + (f * 1.2 - side * l * 0.58) * b.s;
    const y = b.l - b.core.vl * b.s + (l * 1.2 + side * f * 0.58) * b.s;
    for (let i = 0; i < 5; i++) {
      W3(x + (f * length * i) / 4, y + (l * length * i) / 4, 0.85 * b.s);
      levPlume[3 * i] = wx;
      levPlume[3 * i + 1] = wy;
      levPlume[3 * i + 2] = wz;
      if (!i) S1.add(SP.GLOW, wx, wy, wz, 1.8 * b.s, 0.18, 1.1, 2, k);
    }
    RW.add(levPlume, 5, 0.42 * b.s, 0.07, 0.7, 2, k, 4);
    RW.add(levPlume, 5, 0.17 * b.s, 1, 1.8, 2, k, 4);
  }
}
function levWater(b) {
  for (const e of b.parts) {
    if (e.dead || view.th < 1) continue;
    const un = e.l > 18;
    if (e.un !== undefined && un !== e.un) {
      W3(e.f, 18);
      splash(wx, wz, e === b.core ? 3.2 : 1.3);
      if (e === b.core) {
        shakeIt(un ? 0.45 : 0.9);
        if (!un) sfx('breach');
      }
    }
    e.un = un;
  }
}
