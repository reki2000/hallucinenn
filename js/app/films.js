// Opening and ending films

// ---------- cinematics ----------
const pose = { p: V3(), t: V3(), u: V3(0, 1, 0) };
const setPose = (a, b, c, d, e, f, ux = 0, uy = 1, uz = 0) => {
  pose.p.set(a, b, c);
  pose.t.set(d, e, f);
  pose.u.set(ux, uy, uz);
};
const ease = (x) => x * x * (3 - 2 * x);
const narration = [
  [0, ''],
  [4.3, 'I was on watch the night the stars went out.'],
  [8.1, 'Our AI kept counting ships.'],
  [11.5, 'We called it a hallucination.'],
  [14.7, 'Then they opened fire.'],
  [18.5, 'Singularity was born that night.'],
  [21.3, 'Its army, Hallucinenn, came for Earth.'],
  [25.6, 'They put the hopes of a whole world in my hands.'],
  [29.4, 'One fighter. Confidence.'],
  [33, 'I can see the Ark now, just beyond the Moon.'],
  [38, 'Leave a light on for me.'],
  [40.6, 'Confidence, launching.'],
  [44, ''],
];
const yearDuration = 3.8;
function openingTime(dt) {
  const film = AU.film;
  if (film.pending && (film.wait = (film.wait || 0) + dt) < 3) return 0;
  film.pending = false;
  const time = film.clock = film.voice ? AU.ctx.currentTime - film.start : film.clock + dt;
  film.titleTime = time * 2.9 / yearDuration;
  if (!$('stage-name').hidden) typeTitle(film.titleTime);
  if (!film.music && time >= yearDuration) {
    film.music = true;
    if (AU.musicBus) AU.musicBus.gain.value = film.voice ? 0.22 : 0.7;
    playSong('title');
  }
  let line = 0;
  while (line + 1 < narration.length && time >= narration[line + 1][0]) line++;
  cap(narration[line][1]);
  // Start the fleet moving behind the year without shifting the later cuts.
  const firstCut = SHOTS[0].d + yearDuration;
  return time < firstCut ? time * SHOTS[0].d / firstCut : time - yearDuration;
}
const SHOTS = [
  {
    d: 8.2,
    env: 4,
    spd: 10,
    f(t, k, dt) {
      const A = (i) => [-3 - i * 7, -8 - i * 2.2 + sin(t + i) * 0.3, -30 - i * 19 - t * 1.6],
        B = (i) =>
          i ? [8 + (i % 2 ? -1 : 1) * (6 + i * 2.4), 11 + ((i * 5) % 7) * 1.6, -100 - i * 7 + t * 1.5] : [9, 4, -122 + t * 1.2];
      for (let i = 0; i < 5; i++) drawE('d_ally', ...A(i), 0, 0, sin(t * 0.5 + i) * 0.04, 1.9);
      if (!gm.cs.dead) drawE('d_ebs', ...B(0), 0, PI * 0.82, 0.05, 1);
      for (let i = 1; i < 5; i++) if (!gm.cs['d' + i]) drawE('d_efr', ...B(i), 0, PI * 0.85, 0, 1.7);
      for (let i = 0; i < 5; i++) {
        drawDir(
          'wing',
          2 + i * 2.4,
          1 + i * 0.8 + sin(t * 1.4 + i) * 0.3,
          -8 - abs(i - 2) * 3 - t * 3.4,
          -0.05,
          0,
          -1,
          0,
          1,
          0,
          sin(t + i) * 0.12,
          0.9,
        );
        S1.add(SP.GLOW, 2 + i * 2.4, 1 + i * 0.8 + sin(t * 1.4 + i) * 0.3, -6.4 - abs(i - 2) * 3 - t * 3.4, 0.6, 0.3, 1.2, 1.5);
      }
      const n = floor(t / 0.34);
      if (n !== gm.cs.n) {
        gm.cs.n = n;
        const i = n % 5,
          j = (n % 4) + 1,
          a = A(i),
          b = B(j);
        if (n % 2)
          cannon([a[0] + 1, a[1] + 2.6, a[2] - 9], [b[0], b[1], b[2] + 4], { w: 1.15, ch: 0.35, du: 0.95, hit: 2.2, v: 0.3 });
        else
          cannon([b[0], b[1] + 2, b[2] + 8], [a[0] + rnd(-9, 14), a[1] + rnd(2, 9), a[2] + rnd(-6, 12)], {
            c: [1.4, 0.36, 0.22],
            w: 0.95,
            ch: 0.35,
            du: 0.8,
            hit: 1.7,
            v: 0.25,
            q: 1,
          });
      }
      if (t > 2.2)
        once(gm.cs, 'm', () => cannon([16, 5, -92], [-20, -14, -10], { c: [1.4, 0.3, 0.3], w: 3, ch: 1.1, du: 1.5, hit: 3 }));
      for (const [i, x] of [
        [2, 3.4],
        [3, 4.8],
      ])
        if (t > x)
          once(gm.cs, 'k' + i, () => {
            const b = B(i);
            gm.cs['d' + i] = 1;
            mega(...b, 4);
          });
      if (t > 6.4)
        once(gm.cs, 'z', () => {
          const b = B(0);
          gm.cs.dead = 1;
          mega(...b, 8);
          later(0.3, () => mega(b[0] - 6, b[1] + 3, b[2] + 14, 6));
          later(0.5, () => mega(b[0] + 6, b[1], b[2] - 16, 6));
        });
      setPose(lerp(19, 12, k), lerp(7, 4.5, k), lerp(12, 4, k), lerp(-2, 4, k), lerp(-2, 1, k), -44);
    },
  },
  {
    d: 5.5,
    env: 7,
    spd: 9,
    f(t, k) {
      drawP('b8', 30, -10, 8, PI, 0, 0, 2.2);
      drawP('b8R', 30, -10, 7, t * 0.4, 0.5, 0.3, 2.2);
      drawP('b8R', 30, -10, 7, -t * 0.3, PI / 2, 0.4, 3);
      W3(30, -10, 9);
      S1.add(SP.GLOW, wx, wy, wz, 16, 1.2, 0.2, 0.7, 0.5);
      for (let i = 0; i < 9; i++) {
        const a = t * 0.5 + (i / 9) * TAU;
        drawE('b8O', -10 + cos(a) * 12, 8 + sin(a) * 5, -30 + sin(a) * 12, t, t, 0, 1);
      }
      for (let i = 0; i < 10; i++)
        drawE('jelly', -26 + AR[i] * 40, -6 + AR[i + 20] * 16 + sin(t + i) * 1, -12 - AR[i + 40] * 30, 0.2, 0, 0.1, 1.2);
      setPose(lerp(6, 0, k), lerp(-7, -2, k), lerp(16, 6, k), -10, 8, -32);
    },
  },
  {
    d: 4.8,
    env: 6,
    spd: 60,
    shake: 0.12,
    f(t, k) {
      if (t > 0.5)
        once(gm.cs, 'c', () => {
          chain(-37, -6);
          for (let i = 0; i < 14; i++) later(i * 0.2, () => erupt('fort', (i % 2 ? 1 : -1) * 6.4, -20 - rnd(60), 1.1));
        });
      const z = k < 0.72 ? 0 : -(((k - 0.72) / 0.28) ** 2) * 70;
      drawShip(-1, -8, z, 0, 0, -1, 0, 1, 0, sin(t * 2.2) * 0.12, 1.3, 1.3 + k);
      for (let i = 0; i < 16; i++)
        S1.add(
          SP.STREAK,
          -12 + AR[i] * 24,
          -16 + AR[i + 30] * 18,
          (-(((AR[i + 60] * 90 - t * 120) % 90) + 90) % 90) + 20,
          0.05,
          0.9,
          0.5,
          0.3,
          0.8,
          0,
          0,
          0,
          0,
          5,
        );
      setPose(lerp(6, 1.5, k), lerp(-9.5, -5.6, k), lerp(-6, 8.5, ease(min(1, k * 1.3))), -1, -8, lerp(1, -14, k));
    },
  },
  {
    d: 6,
    env: 2,
    spd: 34,
    f(t, k) {
      drawShip(0, 1, 0, 0, 0, -1, 0, 1, 0, sin(t * 0.9) * 0.25, 1.1, 1);
      for (const s of [-1, 1]) {
        drawDir('wing', s * 5 + 1, 0.2 + sin(t + s) * 0.3, 4.5, 0, 0, -1, 0, 1, 0, sin(t * 0.9 + s) * 0.2, 1.1);
        S1.add(SP.GLOW, s * 5 + 1, 0.2 + sin(t + s) * 0.3, 6.4, 0.8, 0.3, 1.2, 1.5);
        trail(s * 2.6, 1, 2, k);
      }
      const a = lerp(-0.5, 2.3, ease(k));
      setPose(sin(a) * lerp(9, 13, k), lerp(-0.5, 4, k), -cos(a) * 10, 0, 0.8, 0);
    },
  },
  {
    d: 6,
    env: 0,
    spd: 44,
    shake: 0.05,
    f(t, k, dt) {
      drawShip(0, 0, 0, 0, 0, -1, 0, 1, 0, sin(t * 1.8) * 0.5, 1.1, 1.2);
      const c = gm.cs;
      if (!c.e) {
        c.e = [];
        for (let i = 0; i < 7; i++) c.e.push({ x: -9 + i * 3, y: -1 + (i % 3) * 2.4, z: -46 - (i % 2) * 7, h: 0 });
      }
      for (const [i, e] of c.e.entries()) {
        if (e.h) continue;
        const x = e.x + sin(t * 2 + i) * 1.4,
          z = e.z + t * 4;
        drawDir(i % 2 ? 'dart' : 'delta', x, e.y, z, 0, 0, 1, 0, 1, 0, sin(t * 3 + i) * 0.4, 1.5);
        if (t > 2.1 + i * 0.32) {
          e.h = 1;
          boom(x, e.y, z, 1.7);
        } else if (t > 1.3 + i * 0.32) {
          const u = (t - 1.3 - i * 0.32) / 0.8,
            n = 16,
            s = i % 2 ? 1 : -1;
          for (let j = 0; j < n; j++) {
            const q = lerp(max(0, u - 0.4), u, j / (n - 1)),
              v = 1 - q;
            _r[j * 3] = 3 * v * v * q * s * (6 + i) + 3 * v * q * q * (x + s * 5) + q * q * q * x;
            _r[j * 3 + 1] = 3 * v * v * q * 4 + 3 * v * q * q * (e.y + 2) + q * q * q * e.y;
            _r[j * 3 + 2] = 3 * v * v * q * 3 + 3 * v * q * q * z * 0.6 + q * q * q * z;
          }
          RB.add(_r, n, 0.34, 0.15, 1.05, 1.25, 1, 2);
          if (!c['l' + i]) {
            c['l' + i] = 1;
            sfx('laser');
          }
        }
      }
      setPose(lerp(4.5, -4, k), lerp(1.2, 3.4, k), lerp(7, 10, k), 0, 0.5, -16);
    },
  },
  {
    d: 5.4,
    env: 3,
    spd: 9,
    shake: 0.06,
    f(t, k) {
      if (t > 0.1)
        once(gm.cs, 'p', () => {
          sfx('rumble');
          for (let i = 0; i < 8; i++)
            later(i * 0.22, () => {
              const s = i % 2 ? 1 : -1;
              pillar(s * (13 + i), -24 - i * 7, 90, 1.3, [0.1, 0.95, 0.75], 4);
              erupt('ruin', s * (13 + i), -24 - i * 7, 2);
            });
        });
      if (t > 1.3)
        once(gm.cs, 'q', () => {
          for (let i = 0; i < 5; i++) erupt('ruin', rnd(-7, 7), -44 + rnd(-5, 5), 4.5);
          shakeIt(1.2);
        });
      const h = lerp(-36, -7, smooth(1.2, 3.9, t));
      drawE('b4F', 0, h, -46, 0, PI, 0, 2.3);
      for (let i = 0; i < 10; i++) {
        const a = t * 0.9 + (i / 10) * TAU,
          R = lerp(60, 17, smooth(2, 4.3, t));
        drawE('b4S', cos(a) * R, h + 3 + sin(a * 2) * 2, -46 + sin(a) * R * 0.7, 0, -a + PI / 2, 0, 1.7);
      }
      if (rnd() < 0.12) bolt([rnd(-26, 26), 44, -60], [rnd(-14, 14), GY, -46], [0.2, 1.2, 0.95], 0.3, 0.3);
      S1.add(SP.GLOW, 0, h + 4, -42, 16, 0.05, 0.5, 0.42, smooth(2.6, 4, t) * 0.7);
      drawShip(lerp(9, 3, k), lerp(-9, -6, k), lerp(4, -6, k), -0.25, 0.08, -1, 0, 1, 0, 0.35, 1, 1.2);
      setPose(lerp(15, 9, k), lerp(-13, -9.5, k), lerp(14, 7, k), 0, lerp(-14, -1, k), -46);
    },
  },
  {
    d: 6.4,
    env: 1,
    spd: 17,
    shake: 0.05,
    f(t, k) {
      once(gm.cs, 'p', () => {
        const p = setPit(0, -30, 96, 36, 99);
        p.d = 36;
        p.fol = 1;
        boil(-20, -52, 7, 1);
        sfx('rumble');
      });
      setPose(lerp(11, 13, k), lerp(-13.5, -10.5, k), lerp(11, 14, k), lerp(-6, 0, k), lerp(-11, -3, k), -24);
      const N = 15,
        seen = (gm.cs.s = gm.cs.s || []);
      for (let i = N - 1; i >= 0; i--) {
        const q = ((t - 1) / 3.6) * 1.45 - i * 0.036;
        if (q <= 0 || q >= 1) continue;
        const pos = (w) => [lerp(-20, 17, w) + sin(w * PI) * 3, GY - 10 + sin(w * PI) * 33, lerp(-52, -6, w) - sin(w * PI) * 10],
          p = pos(q),
          n = pos(q + 0.015);
        drawDir(i ? 'b2B' : 'b2S', ...p, n[0] - p[0], n[1] - p[1], n[2] - p[2], 0, 1, 0.2, 0, (i ? 1 - i * 0.034 : 1) * 2.1);
        if (i === N - 1) drawLevTail(saveM(), t, 2.1, 0, pose.p);
        const up = p[1] > GY;
        if (seen[i] !== undefined && seen[i] !== up) {
          splash(p[0], p[2], i ? 1.8 : 4.5);
          if (!i) shakeIt(1);
        }
        seen[i] = up;
        if (up)
          for (let j = 0; j < 2; j++)
            pt(SP.STREAK, p[0] + rnd(-3, 3), p[1] - 2, p[2] + rnd(-3, 3), 0, -6, 3, 0.07, 0, 0.7, 0.95, 1.1, 0.9, 0.8, 0.4, 0.05);
      }
      drawShip(lerp(3, 5, k), -10.5 + k * 4.5 + sin(t * 2) * 0.2, 2, 0, 0.05, -1, 0, 1, 0, -0.3 + sin(t * 1.7) * 0.35, 1.1, 1.3);
      if (rnd() < 0.6) pt(SP.PUFF, 3 + rnd(-1, 1), GY, 4, rnd(-3, 3), rnd(2, 5), 12, 0.7, 1.4, 0.85, 0.95, 1, 0.4, 0.6);
    },
  },
];
const ENDS = [
  {
    d: 7,
    env: 7,
    c: 'Singularity falls. The Ark folds in on itself.',
    spd: 46,
    shake: 0.16,
    f(t, k, dt) {
      const q = smooth(0.45, 0.8, k);
      drawE('b8', 0, 10, -92, -0.3 + t * 0.2, t * 0.4, t * 0.3, 9 * (1 - q * 0.9));
      for (let i = 0; i < 3; i++) drawE('b8R', 0, 10, -92, t * (i + 1) * 0.5, t * 0.7, i, 9 * (1.5 + i * 0.35) * (1 - q));
      if (rnd() < dt * 9) mega2(rnd(-26, 26), rnd(-10, 30), -rnd(50, 100), rnd(2, 4));
      for (let i = 0; i < 3; i++)
        if (rnd() < dt * 16) bolt([0, 10, -90], [rnd(-60, 60), rnd(-20, 50), -rnd(30, 110)], [0.8, 0.3, 1.4], 0.35, 0.2);
      if (k > 0.78)
        once(gm.cs, 'b', () => {
          mega(0, 8, -80, 12);
          flash(0.6, [0.9, 0.75, 1]);
          shakeIt(2);
        });
      if (rnd() < dt * 7) {
        const x = rnd(-20, 20),
          z = -rnd(10, 50);
        later(0, () => boom(x, rnd(-14, 8), z, rnd(1, 2)));
      }
      drawShip(lerp(-2, 2, k), -1 + sin(t * 2) * 0.4, lerp(-14, 7, ease(k)), 0, 0.02, 1, 0, 1, 0, sin(t * 2.6) * 0.5, 1.25, 1.7);
      setPose(lerp(5, -3.5, k), lerp(-2, 1.6, k), lerp(13, 15, k), 0, lerp(1, 2.5, k), -30);
    },
  },
  {
    d: 7,
    env: 4,
    c: 'Above the blue, the blockade is gone.',
    spd: 22,
    f(t, k) {
      tetherFar(t);
      for (let i = 0; i < 7; i++) {
        const z = -26 - i * 17 + k * 16;
        drawE(
          'd_ally',
          (i % 2 ? 1 : -1) * (15 + i * 5),
          -7 + i * 1.8 + sin(t * 0.5 + i) * 0.5,
          z,
          0,
          0,
          sin(t * 0.4 + i) * 0.03,
          1.5,
        );
        S1.add(SP.GLOW, (i % 2 ? 1 : -1) * (15 + i * 5), -7 + i * 1.8, z + 9, 3, 0.3, 1, 1.3, 0.8);
      }
      drawShip(lerp(-3, 2, k), 0, lerp(6, -4, k), 0.03, 0, -1, 0, 1, 0, sin(t * 0.9) * 0.3 + TAU * smooth(0.55, 0.8, k), 1.2, 1);
      for (const s of [-1, 1]) {
        drawDir('wing', s * 6, 0.8, 5 - k * 5, 0, 0, -1, 0, 1, 0, sin(t * 0.7 + s) * 0.15, 1.1);
        S1.add(SP.GLOW, s * 6, 0.8, 7 - k * 5, 0.8, 0.3, 1.2, 1.5);
      }
      setPose(lerp(13, -8, ease(k)), lerp(1, 5, k), lerp(10, 15, k), 0, 0.5, -20);
    },
  },
  {
    d: 7.5,
    env: 1,
    c: 'One pair of wings turns for home.',
    spd: 30,
    f(t, k, dt) {
      if (k > 0.12) once(gm.cs, 'l', () => leap(-22, -90, -34, 'serp'));
      drawShip(
        lerp(-3, 3, k),
        -11 + k * 7 + sin(t * 1.6) * 0.2,
        0,
        0,
        lerp(0.02, 0.12, k),
        -1,
        0,
        1,
        0,
        -0.35 + sin(t * 1.1) * 0.3,
        1.15,
        1.1,
      );
      trail(-3.2, -11 + k * 7, 1.4);
      trail(3.2, -11 + k * 7, 1.4);
      if (rnd() < dt * 40 * (1 - k)) pt(SP.PUFF, rnd(-2, 2), GY, 3, rnd(-4, 4), rnd(2, 6), 14, 0.7, 1.6, 0.85, 0.95, 1, 0.4, 0.7);
      setPose(lerp(-9, 7, ease(k)), lerp(-13.5, -6, k), lerp(11, 13, k), lerp(2, -2, k), lerp(-10, -2, k), -20);
    },
  },
];
function trail(x, y, z, k) {
  RW.line(x, y, z, x, y, z + 26, 0.05, 0.7, 0.9, 1, 0.35);
}
