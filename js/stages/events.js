// Set pieces, timed per stage

// ---------- set pieces: [time, action] per stage ----------
const bx = (a, b) => rnd(a, b);
const EVENTS = [
  [
    [
      7,
      () => {
        for (let i = 0; i < 4; i++)
          flyby('d_ally', 1.1, 4.2, arc([-60 - i * 7, 14 + i * 3, -150], [-8 - i * 10, 16 + i * 4, 46], 2), {
            eng: 2,
            ec: [0.3, 1.1, 1.4],
            dl: i * 0.35,
            roll: (u) => 0.3 * sin(u * 5),
          });
      },
    ],
    [
      16,
      () => {
        radio('Orbital strike on the city');
        for (let i = 0; i < 4; i++) {
          const x = -46 - i * 9,
            z = -70 + i * 22;
          cannon([x - 20, 95, z - 50], [x, -6, z], { c: [1.3, 0.35, 0.25], w: 1.3, dl: i * 0.55, hit: 2.6 });
          later(i * 0.55 + 1, () => mega(x, -4, z, 3.2));
        }
      },
    ],
    [
      29,
      () => {
        for (let i = 0; i < 9; i++)
          later(i * 0.22, () => {
            const z = -100 + i * 14;
            mega2(-30 - rnd(12), GY + rnd(4, 16), z, 1.8);
          });
      },
    ],
    [
      38,
      () => {
        flyby('d_efr', 2.6, 6, (u) => [-24, lerp(16, -22, u * u), lerp(-120, -10, u)], {
          roll: (u) => u * 1.2,
          f: (u, t, p) => {
            if (rnd() < 0.6) boom(p[0] + rnd(-3, 3), p[1] + rnd(-1, 2), p[2] + rnd(-6, 6), rnd(0.8, 1.8), undefined, rnd() < 0.7);
          },
        });
        later(5.6, () => {
          mega(-24, -14, -14, 5);
          erupt('street', -24, -14, 4);
        });
      },
    ],
    [
      53,
      () => {
        for (let i = 0; i < 6; i++)
          cannon([-90 + i * 4, 34, -130], [-34 + rnd(16), -8, -60 + i * 16], {
            c: i % 2 ? [1.3, 0.35, 0.25] : [0.25, 0.95, 1.3],
            w: 0.8,
            dl: i * 0.3,
            hit: 2,
          });
      },
    ],
  ],
  [
    [6, () => leap(-22, -70, -34, 'serp')],
    [
      15,
      () => {
        radio('Naval barrage incoming');
        for (let i = 0; i < 8; i++)
          later(i * 0.28, () => {
            const x = rnd(-26, 12),
              z = -rnd(8, 60);
            if (overSea(x, z)) {
              splash(x, z, 2.8);
              light(x, GY + 3, z, 0.6, 0.9, 1, 8, 0.4);
            } else {
              const y = groundAt(x, z);
              mega2(x, y + 1, z, 1.8);
              scar(x, z, 3.4);
              dust(x, y, z, 2, [0.5, 0.42, 0.3], 8);
            }
          });
      },
    ],
    [27, () => leap(-26, -90, -20, 'big')],
    [
      36,
      () => {
        for (let i = 0; i < 3; i++) spout(-34 - i * 13, -70 + i * 22, 5);
      },
    ],
    [
      47,
      () => {
        leap(-24, -60, -24, 'serp');
        later(0.8, () => leap(-38, -100, -40, 'serp'));
      },
    ],
    [
      55,
      () => {
        for (let i = 0; i < 5; i++)
          cannon([-90, 8, -90 + i * 24], [-30 + rnd(10), GY + 1, -70 + i * 22], {
            c: [1.3, 0.5, 0.2],
            w: 0.8,
            dl: i * 0.35,
            hit: 1.5,
          });
        for (let i = 0; i < 5; i++) later(i * 0.35 + 0.9, () => splash(-26, -70 + i * 22, 3));
      },
    ],
  ],
  [
    [
      3.5,
      () => {
        radio('Avalanche to port');
        avalanche(-70, -1, 8);
      },
    ],
    [
      9,
      () => {
        for (let i = 0; i < 5; i++)
          flyby('wing', 1.8, 4.5, arc([-70 + i * 5, 20, -140], [-12 - i * 7, 9 + i * 2, 50], -3), {
            eng: 1.5,
            ec: [0.3, 1.1, 1.4],
            dl: i * 0.25,
            roll: (u) => 1.2 * sin(u * 3),
          });
      },
    ],
    [
      36,
      () => {
        radio('Second slide, both flanks');
        avalanche(-80, -1, 8);
        later(1.2, () => avalanche(-90, 1, 7));
      },
    ],
    [
      30,
      () => {
        for (let i = 0; i < 8; i++)
          cannon([-80, -20, -110 + i * 18], [-50 + i * 4, 46, -90 + i * 14], {
            c: [1.3, 0.55, 0.2],
            w: 0.5,
            ch: 0.3,
            dl: i * 0.2,
            hit: 1.6,
          });
      },
    ],
    [
      43,
      () => {
        for (let i = 0; i < 6; i++) later(i * 0.4, () => mega2(-44 + rnd(-8, 8), -6 + rnd(-6, 10), -90 + i * 18, 2.6));
      },
    ],
    [
      56,
      () =>
        flyby('d_efr', 3, 6.5, (u) => [-34, lerp(26, -24, u ** 2), lerp(-140, 0, u)], {
          roll: (u) => -u,
          f: (u, t, p) => {
            if (rnd() < 0.5) boom(p[0] + rnd(-3, 3), p[1], p[2] + rnd(-7, 7), rnd(0.8, 1.8), undefined, rnd() < 0.7);
          },
        }),
    ],
  ],
  [
    [
      6,
      () => {
        for (let i = 0; i < 6; i++)
          later(i * 0.3, () => pillar((i % 2 ? 1 : -1) * (16 + i * 3), -30 - i * 12, 80, 1.6, [0.1, 0.8, 0.65], 2.6));
      },
    ],
    [
      15,
      () => {
        radio('The ruins are waking');
        for (let i = 0; i < 8; i++)
          later(i * 0.2, () => {
            const x = (i % 2 ? 1 : -1) * rnd(15, 30),
              z = -rnd(20, 90);
            erupt('ruin', x, z, 2);
          });
      },
    ],
    [
      27,
      () => {
        for (let i = 0; i < 3; i++)
          cannon([-60, 14 - i * 3, -110 + i * 40], [12, -16, -70 + i * 30], { c: [0.15, 1.2, 0.9], w: 1, dl: i * 0.5, hit: 2 });
      },
    ],
    [
      37,
      () => {
        for (let i = 0; i < 7; i++)
          flyby('d_isle', 3.4, 8, arc([-24 - i * 8, -24, -90 + i * 16], [-22 - i * 9, 22 + i * 2, -60 + i * 16], 2), {
            roll: (u) => u * 0.5,
            dl: i * 0.2,
          });
        for (let i = 0; i < 7; i++) later(i * 0.2 + 0.4, () => erupt('ruin', -24 - i * 8, -90 + i * 16, 2.2));
      },
    ],
    [
      52,
      () => {
        for (let i = 0; i < 10; i++)
          later(i * 0.14, () =>
            bolt([-50 + i * 4, 60, -120 + i * 10], [-30 + rnd(-12, 30), GY, -90 + i * 9], [0.2, 1.2, 0.95], 0.35),
          );
      },
    ],
  ],
  [
    [
      14,
      () =>
        flyby('d_ally', 4.2, 9, (u) => [lerp(-34, -26, u), lerp(-16, -14, u), lerp(60, -150, u)], {
          f: (u, t, p) => {
            if (rnd() < 0.05) cannon([p[0], p[1] + 3, p[2] - 14], [-60, 10, -150], { w: 0.7, ch: 0.25, du: 0.5, hit: 1.6 });
          },
        }),
    ],
    [
      21,
      () => {
        radio('Enemy flagship firing main gun');
        cannon([-70, 22, -170], [-20, -22, 30], { c: [1.3, 0.3, 0.3], w: 3.2, ch: 1.4, du: 1.8, hit: 0 });
        later(1.5, () => shakeIt(1.2));
      },
    ],
    [31, () => fleetDuel(9)],
    [
      42,
      () => {
        flyby('d_ally', 3, 7, (u) => [-40 + u * 8, 2 - u * u * 30, -70 + u * 20], {
          roll: (u) => u * 1.4,
          f: (u, t, p) => {
            if (rnd() < 0.5) boom(p[0] + rnd(-5, 5), p[1] + rnd(-2, 2), p[2] + rnd(-14, 14), rnd(1, 2.4), undefined, rnd() < 0.8);
          },
        });
        later(5.8, () => mega(-34, -22, -54, 6));
      },
    ],
    [55, () => fleetDuel(10)],
  ],
  [
    [
      23,
      () => {
        for (let i = 0; i < 4; i++)
          later(i * 0.5, () => {
            const x = -28 - i * 7,
              z = -80 + i * 18;
            flyby('d_mod', 1.3, 3.6, arc([x, GY + 4, z], [x - 12, 70, z - 70], 0), { eng: 6, ec: [0.5, 1.1, 1.5] });
            dust(x, GY, z, 3, DC.moon, 6);
          });
      },
    ],
    [
      25.5,
      () => {
        radio('Dome hit, decompressing');
        for (let i = 0; i < 4; i++)
          later(i * 0.6, () => {
            const x = -36 - rnd(18),
              z = -90 + i * 24;
            cannon([-10, 90, z - 60], [x, -14, z], { c: [1.3, 0.4, 0.3], w: 1, ch: 0.4, hit: 2.4 });
            later(1, () => mega(x, -12, z, 3.4));
          });
      },
    ],
    [
      28,
      () => {
        flyby('d_dish', 6, 4.4, (u) => [lerp(-70, -20, u), lerp(60, -18, u), lerp(-150, -30, u)], {
          roll: (u) => u * 5,
          f: (u, t, p) => {
            S1.add(SP.GLOW, ...p, 8, 1.6, 0.6, 0.2, 0.8);
            pt(SP.PUFF, ...p, 0, 0, 0, 2, 2.4, 1.1, 0.6, 0.3, -0.8, 0.8);
          },
        });
        later(4.2, () => {
          mega(-20, GY + 1, -30, 6);
          erupt('moon', -20, -30, 5);
        });
      },
    ],
    [
      41,
      () => {
        for (let i = 0; i < 7; i++)
          cannon([-90, -14, -120 + i * 20], [-30, 50, -150 + i * 22], {
            c: [0.5, 1, 1.5],
            w: 0.6,
            ch: 0.3,
            dl: i * 0.25,
            hit: 1.4,
          });
      },
    ],
    [
      53,
      () => {
        for (let i = 0; i < 9; i++) later(i * 0.2, () => erupt('moon', rnd(-34, 14), -rnd(15, 80), 2.4));
      },
    ],
  ],
  [
    [22, () => chain(-37, -6)],
    [
      24,
      () => {
        radio('Bulkheads closing, push through');
        for (let i = 0; i < 6; i++)
          later(i * 0.25, () => {
            cannon([-42, -10 + i * 5, -90], [-16, -14 + i * 3, -20 + i * 4], { c: [1.4, 0.5, 0.12], w: 0.6, ch: 0.35, hit: 1.4 });
          });
      },
    ],
    [
      26,
      () => {
        for (let i = 0; i < 14; i++) later(i * 0.12, () => erupt('fort', (i % 2 ? 1 : -1) * 6.4, -90 + i * 7, 1.4));
      },
    ],
    [36, () => chain(-37, 8)],
    [
      47,
      () => {
        for (let i = 0; i < 8; i++)
          later(i * 0.16, () => bolt([-40, 20, -100 + i * 12], [-12, -18, -96 + i * 12], [1.5, 0.7, 0.3], 0.3));
      },
    ],
    [
      58,
      () => {
        chain(-37, -8);
        chain(-36, 12);
      },
    ],
  ],
  [
    [
      20,
      () => {
        for (let i = 0; i < 9; i++)
          later(i * 0.18, () => bolt([-60 + i * 6, 50, -130 + i * 8], [-40 + rnd(40), GY, -90 + i * 8], [0.9, 0.3, 1.4], 0.4));
      },
    ],
    [
      22.5,
      () => {
        radio('Ark energy surging');
        for (let i = 0; i < 9; i++)
          later(i * 0.2, () => {
            const x = -rnd(10, 50),
              z = -rnd(20, 100);
            pillar(x, z, 70, 1.4, i % 2 ? [0.9, 0.15, 0.9] : [0.1, 1, 0.75], 2);
            dust(x, GY, z, 2, DC.portal, 8);
          });
      },
    ],
    [
      27,
      () => {
        for (let i = 0; i < 8; i++)
          flyby('b8O', 2.2, 5, arc([-30 - i * 5, -24, -60 - i * 8], [-10 - i * 7, 30, -80 + i * 10], 6), {
            roll: (u) => u * 6,
            dl: i * 0.15,
          });
      },
    ],
    [
      38,
      () => {
        cannon([-70, 24, -160], [-14, -20, 20], { c: [1.1, 0.25, 1.3], w: 2.6, ch: 1.3, du: 1.6, hit: 0 });
        later(1.4, () => shakeIt(1));
      },
    ],
    [
      50,
      () => {
        for (let i = 0; i < 14; i++)
          later(i * 0.13, () =>
            bolt(
              [rnd(-60, 0), 46, -rnd(40, 130)],
              [rnd(-40, 10), GY, -rnd(20, 90)],
              i % 2 ? [0.9, 0.3, 1.4] : [0.2, 1.2, 0.95],
              0.4,
            ),
          );
      },
    ],
  ],
];
function mega2(x, y, z, k) {
  boom(x, y, z, k);
  later(0.12, () => boom(x + rnd(-2, 2), y + rnd(3), z + rnd(-2, 2), k * 0.8, undefined, true));
  light(x, y, z, 1, 0.6, 0.3, 12, 0.5);
}
function chain(x, y) {
  sfx('big');
  for (let i = 0; i < 16; i++)
    later(i * 0.1, () => {
      boom(x + rnd(-1, 2), y + rnd(-3, 3), -110 + i * 9, rnd(1.4, 2.6), undefined, i % 4 > 0);
      if (i % 4 === 0) shakeIt(0.35);
    });
}
function spout(x, z, life) {
  const p = new Float32Array(14 * 3);
  fx(life, (u, t) => {
    const g = sin(u * PI) ** 0.5,
      zz = z + t * 8;
    for (let k = 0; k < 5; k++) {
      for (let i = 0; i < 14; i++) {
        const q = i / 13,
          a = t * 5 + q * 7 + (k * TAU) / 5,
          r = (1.2 + q * q * 5) * g;
        p[i * 3] = x + cos(a) * r + sin(t + q * 2) * 2 * q;
        p[i * 3 + 1] = GY + q * 40 * g;
        p[i * 3 + 2] = zz + sin(a) * r;
      }
      RW.add(p, 14, 0.8, 0.35, 0.6, 0.68, 0.32 * g);
    }
    for (let i = 0; i < 2; i++)
      pt(
        SP.PUFF,
        x + rnd(-2, 2),
        GY + rnd(1, 30) * g,
        zz + rnd(-2, 2),
        rnd(-4, 4),
        rnd(4, 12),
        6,
        rnd(1, 2.4),
        2,
        0.8,
        0.92,
        1,
        0.3,
        rnd(0.5, 1),
      );
    ringXZ(x, GY + 0.2, zz, 3.4 * g, 0.5, [0.6, 0.85, 0.9], 0.5 * g);
  });
}
// a serpent arching out of deep water in the background; the bed is opened beneath both ends
// a serpent arching over the left-hand strait, which is deep enough along its whole length
const strait = (z) => -27 - 5 * sin((z - gm.scroll) * 0.011);
function leap(x, z0, z1, kind) {
  const N = kind === 'big' ? 17 : 13,
    s = kind === 'big' ? 2.5 : 1.7,
    H = kind === 'big' ? 30 : 22,
    D = 4.4;
  boil(strait(z0), z0, s * 2.4, 1);
  const seen = [];
  fx(
    D,
    (u, t) => {
      const pos = (q) => {
        const w = clamp(q),
          z = lerp(z0, z1, w);
        return [strait(z) + sin(w * 9) * 1.2, GY - 11 + sin(w * PI) * (H + 11), z];
      };
      for (let i = N - 1; i >= 0; i--) {
        const q = u * 1.55 - i * 0.036;
        if (q <= 0 || q >= 1) continue;
        const p = pos(q),
          n = pos(q + 0.02);
        drawDir(
          i ? 'b2B' : 'b2S',
          ...p,
          n[0] - p[0],
          n[1] - p[1],
          n[2] - p[2],
          0,
          1,
          0.2,
          0.5 * sin(t * 3 - i * 0.4),
          (i ? 1 - i * 0.034 : 1) * s,
        );
        const M = saveM(),
          fp = 0.5 * sin(t * 5 - i * 0.6);
        if (!i) attach(M, 'b2J', 0, -0.5, -0.6, 0.15 + 0.4 * max(0, sin(t * 2.4)), 0, 0, 1);
        if (i === N - 1) drawLevTail(M, t, s);
        else if (i % 2 === 0) {
          attach(M, 'b2FR', 1.3, 0.1, -0.2, 0, 0, 0.3 + fp, i ? 0.62 : 1);
          attach(M, 'b2FL', -1.3, 0.1, -0.2, 0, 0, -0.3 - fp, i ? 0.62 : 1);
        }
        const up = p[1] > GY;
        if (seen[i] === undefined) seen[i] = false;
        if (up !== seen[i]) {
          seen[i] = up;
          splash(p[0], p[2], i ? s * 0.7 : s * 1.7);
          if (!i) shakeIt(0.4);
        }
        if (up && rnd() < 0.25)
          pt(SP.STREAK, p[0] + rnd(-2, 2), p[1] - 1, p[2] + rnd(-2, 2), 0, -5, 4, 0.06, 0, 0.7, 0.95, 1.1, 0.9, 0.7, 0.4, 0.05);
      }
    },
    1,
  );
}
// two battle lines trading fire across the background
function fleetDuel(n) {
  for (let i = 0; i < n; i++) {
    const al = i % 2,
      z = -150 + rnd(100);
    const A = [-58 - rnd(14), -14 + rnd(8), z],
      B = [-36 - rnd(20), 18 + rnd(12), z - 20 + rnd(40)];
    cannon(al ? A : B, al ? B : A, {
      c: al ? [0.25, 0.95, 1.4] : [1.4, 0.35, 0.25],
      w: rnd(0.7, 1.4),
      ch: rnd(0.3, 0.7),
      du: rnd(0.7, 1.2),
      dl: i * 0.32,
      hit: rnd(1.6, 2.8),
      v: 0.25,
      q: i % 3 > 0,
    });
  }
}
function runEvents(dt) {
  const L = EVENTS[gm.stage];
  while (gm.ei < L.length && gm.pt >= L[gm.ei][0]) L[gm.ei++][1]();
}
