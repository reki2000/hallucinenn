// Air: cloud decks and what drifts through each stage

const AR = (() => {
  const r = rng(5);
  return Array.from({ length: 900 }, () => r());
})();
function ambience(sc, t) {
  const T = env.st.type,
    a = AR;
  const each = (n, L, f) => {
    for (let i = 0; i < n; i++) f(a[i * 4], a[i * 4 + 1], wrap(a[i * 4 + 2] * L + sc, L) - L + 40, a[i * 4 + 3], i);
  };
  if (T === 0) {
    each(70, 120, (x, y, z, r) => {
      const h = wrap(y * 60 - t * (46 + r * 20), 60) - 20;
      S1.add(SP.STREAK, -40 + x * 70, h, z, 0.035, 0.5, 0.65, 1, 0.35, 0, 0, 0.12, -1.1, 0.5);
    });
    each(16, 200, (x, y, z, r) =>
      S1.add(SP.PUFF, -90 + x * 110, -13 - ALT + y * 5, z, 11 + r * 9, 0.12, 0.07, 0.14, 0.35, r * 6, r),
    );
  } else if (T === 1) {
    each(22, 220, (x, y, z, r) =>
      S1.add(SP.PUFF, -80 + x * 96, -9 - ALT - y * 4 + (x < 0.35 ? 14 : 0), z, 6 + r * 9, 0.95, 1, 1.05, 0.26, r * 6, r),
    );
    each(26, 150, (x, y, z, r) => S1.add(SP.GLOW, -30 + x * 50, -10 + y * 18, z, 0.18, 1.2, 1.2, 0.7, 0.8));
  } else if (T === 2) {
    each(44, 220, (x, y, z, r) =>
      S1.add(SP.PUFF, -96 + x * 118, -20 - ALT + y * (x < 0.5 ? 14 : 5), z, 9 + r * 13, 1.05, 0.56, 0.48, 0.26, r * 6, r),
    );
    each(90, 110, (x, y, z, r) => {
      const h = wrap(y * 44 - t * 4, 44) - 20;
      S1.add(SP.GLOW, -34 + x * 60 + sin(t + r * 9) * 2, h, z, 0.13 + r * 0.1, 1.2, 1, 1, 1);
    });
  } else if (T === 3) {
    each(26, 220, (x, y, z, r) =>
      S1.add(SP.PUFF, -80 + x * 100, -17 - ALT + y * 5, z, 9 + r * 9, 0.55, 0.47, 0.3, 0.26, r * 6, r),
    );
    each(70, 130, (x, y, z, r) => {
      const h = ((y * 34 + t * 1.8) % 34) - 19;
      S1.add(SP.GLOW, -38 + x * 60 + sin(t * 0.6 + r * 20) * 2, h, z, 0.22 + 0.14 * sin(t * 2 + r * 30), 0.3, 1.3, 1, 1);
    });
    each(9, 260, (x, y, z, r) => S1.add(SP.STREAK, -62 + x * 40, 8, z, 3 + r * 3, 0.55, 0.42, 0.2, 0.18, 0, 0, -14, 30, 0));
  } else if (T === 4) {
    each(60, 170, (x, y, z, r) =>
      S1.add(SP.STREAK, -50 + x * 80, -26 + y * 40, z, 0.04, 0.6, 0.8, 1, 0.7, 0, 0, 0, 0, 1.6 + r * 2),
    );
    if (gm.state === 'play' && t > (ambience.n || 0)) {
      ambience.n = t + 2.6;
      fleetDuel(2);
    }
  } else if (T === 5) each(30, 140, (x, y, z, r) => S1.add(SP.GLOW, -40 + x * 60, -16 + y * 12, z, 0.1, 0.8, 0.8, 0.9, 0.8));
  else if (T === 6) {
    each(50, 120, (x, y, z, r) => {
      const h = ((y * 40 + t * (5 + r * 6)) % 40) - 24;
      S1.add(SP.GLOW, -34 + x * 56, h, z, 0.13, 2.4, 0.9, 0.3, 1);
    });
    each(18, 200, (x, y, z, r) => S1.add(SP.PUFF, -40 + x * 56, -24 - ALT + y * 4, z, 7 + r * 5, 0.5, 0.16, 0.06, 0.3, r * 6, r));
  } else if (T === 7) {
    each(80, 130, (x, y, z, r) => {
      const h = ((y * 40 + t * 1.4) % 40) - 20;
      const p = r < 0.5;
      S1.add(
        SP.GLOW,
        -40 + x * 62 + sin(t * 0.5 + r * 20) * 2,
        h,
        z,
        0.25 + 0.15 * sin(t * 2 + r * 40),
        p ? 0.2 : 1.2,
        p ? 1.3 : 0.2,
        p ? 1 : 1.3,
        1,
      );
    });
    each(20, 220, (x, y, z, r) =>
      S1.add(SP.PUFF, -90 + x * 110, -20 - ALT + y * 7, z, 10 + r * 9, 0.16, 0.06, 0.28, 0.4, r * 6, r),
    );
  }
}
const cloudY = () => env.st.cloud.y - ALT;
// a cloud deck at a fixed height: seen above when low, punched through in a climb, spread out below when high
function clouds(sc, t) {
  if (!env.st.cloud || (gm.state !== 'play' && gm.state !== 'over')) return;
  const y = cloudY(),
    { c } = env.st.cloud,
    top = view.th < 0.7,
    al = top ? smooth(7, -5, y) : smooth(16, 8, y);
  if (al > 0.01) {
    const n = (top ? 110 : 84) * quality.fx;
    for (let i = 0; i < n; i++) {
      const L = 230,
        z = wrap(AR[(i * 3 + 2) % 900] * L + sc, L) - L + 42,
        x = -104 + AR[(i * 3) % 900] * (top ? 190 : 122),
        big = 0.5 + 0.5 * sin(x * 0.07 + (z - sc) * 0.045 + sin((z - sc) * 0.021) * 2);
      if (big < 0.22) continue;
      const low = i % 2,
        sh = low ? 0.62 + 0.16 * big : 0.94 + 0.16 * big,
        r = (7 + AR[(i * 3 + 1) % 900] * 9) * (0.55 + 0.75 * big);
      S1.add(
        SP.PUFF,
        x + (low ? r * 0.28 : 0),
        y + (low ? -2.6 : big * 3.4) + sin(t * 0.2 + i) * 0.5,
        z + (low ? r * 0.2 : 0),
        r * (low ? 1.15 : 0.85),
        c[0] * sh,
        c[1] * sh,
        c[2] * (sh + 0.05 * low),
        (top ? 0.56 : 0.66) * al,
        AR[(i * 3 + 1) % 900] * 6 + t * 0.015 * ((i % 5) - 2),
        AR[i % 900],
      );
    }
  }
  const th = exp(-((y / 4.5) ** 2));
  if (th > 0.03) {
    for (let i = 0; i < 20; i++) {
      const L = 80,
        z = wrap(AR[i * 5 + 3] * L + sc * 2.2, L) - L + 34;
      S1.add(
        SP.PUFF,
        -24 + AR[i * 5] * 48,
        y * 0.7 - 7 + AR[i * 5 + 1] * 22,
        z,
        7 + AR[i * 5 + 2] * 8,
        ...c,
        0.42 * th,
        AR[i * 5] * 6,
        AR[i * 5 + 1],
      );
    }
    post.fade = min(1.0, post.fade);
  }
  if (gm.phase === 'run') {
    const up = y < -1;
    if (gm.up !== undefined && gm.up !== up && !SIM.on) {
      radio(up ? 'Breaking through the cloud deck' : 'Descending through cloud');
      sfx('fly');
    }
    gm.up = up;
  } else gm.up = undefined;
}
