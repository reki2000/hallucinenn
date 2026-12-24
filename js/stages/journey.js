// ===== journeys: how a stage gets from its opening place to its main one =====
// Everything is driven by distance travelled, so a pause in the scroll holds the journey as well.
const START = 500; // scroll position at which every stage begins
const JOURNEY = {
  4: {
    len: 780,
    turn: [1330, 1500, 1],
    from: {
      fog: [0.42, 0.56, 0.72],
      top: [0.05, 0.17, 0.45],
      low: [0.4, 0.52, 0.64],
      aT: [0.24, 0.32, 0.46],
      aB: [0.26, 0.3, 0.34],
      sunC: [1.7, 1.5, 1.2],
      fd: 0.006,
      hz: 0.32,
    },
  },
  5: { far: 510 },
  6: {
    gate: 1240,
    turn: [800, 960, PI / 3],
    from: {
      fog: [0.003, 0.004, 0.009],
      top: [0.004, 0.006, 0.014],
      low: [0.002, 0.003, 0.008],
      aT: [0.05, 0.06, 0.1],
      aB: [0.1, 0.05, 0.035],
      sunC: [1.5, 1.25, 1.05],
      fd: 0.0022,
      hz: 0,
    },
  },
  7: { gate: 1000, turn: [640, 790, -PI / 4] },
};
const trip = { asc: 1, out: 0, yaw: 0, gate: 0, turn: 0, cap: -1 };
const travelled = () => gm.scroll - START;
function updJourney(dt) {
  const J = gm.state === 'play' || gm.state === 'over' ? JOURNEY[gm.stage] : null,
    s = env.st;
  let k = 1;
  trip.asc = 1;
  trip.out = trip.yaw = trip.turn = 0;
  U.uGate.value = 1e6;
  U.uGrow.value = 1;
  U.uCurve.value = smooth(12, 110, ALT) * 0.0011;
  if (J) {
    if (J.len) {
      trip.asc = clamp(travelled() / J.len);
      k = smooth(0.05, 0.85, trip.asc);
    }
    if (J.far) {
      // the moon as a ball in the sky, until the ground under it is close enough to be real
      trip.asc = clamp(travelled() / J.far);
      trip.out = max(1 - smooth(0.98, 1, trip.asc), smooth(3, 16, ALT));
      U.uGrow.value = smooth(0.8, 1, trip.asc);
    }
    if (J.gate) {
      const d = J.gate - gm.scroll;
      trip.out = 1 - smooth(6, -34, d);
      U.uGate.value = -J.gate;
      k = 1 - trip.out;
      U.uGrow.value = gm.stage === 7 ? smooth(190, 20, d) : 1;
    }
    if (J.turn) {
      const [a, b, y] = J.turn,
        q = smooth(a, b, gm.scroll);
      trip.yaw = y * (1 - q);
      trip.turn = sin(q * PI) * sign(y);
    }
    if (J.from) {
      const f = J.from,
        mix = (u, a, b) => U[u].value.set(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k));
      mix('uFog', f.fog, s.fog);
      mix('uTop', f.top, s.top);
      mix('uLow', f.low, s.low);
      mix('uAmbT', f.aT, s.aT);
      mix('uAmbB', f.aB, s.aB);
      mix('uSunC', f.sunC, s.sunC);
      U.uFogD.value = lerp(f.fd, s.fd, k);
      U.uHz.value = lerp(f.hz, HAZE[s.type], k);
    }
    if (J.from && abs(k - trip.cap) > 0.24) {
      trip.cap = k;
      U.uAsc.value = trip.asc;
      U.uOut.value = trip.out;
      updEnvMap(env.sky);
    }
  } else trip.cap = -1;
  U.uAsc.value = trip.asc;
  U.uOut.value = trip.out;
  U.uYaw.value = trip.yaw;
  gm.tilt = damp(gm.tilt || 0, trip.turn * 0.42, 3, dt);
  if (J && DRAWTRIP[gm.stage]) DRAWTRIP[gm.stage](dt);
}
// a point ahead of the player, seen before the turn is complete
const bearing = (x, y, z) => {
  const c = cos(trip.yaw),
    q = sin(trip.yaw);
  return [x * c + z * q, y, -x * q + z * c];
};
const say = (id, at, text) => {
  if (gm.phase === 'run' && !gm.said?.[id] && gm.scroll > at) {
    (gm.said = gm.said || {})[id] = 1;
    radio(text);
  }
};
const DRAWTRIP = {
  4(dt) {
    // the shipyard hangs far off, so it barely moves
    if (gm.scroll > 1290)
      drawE('d_station', -190 - (gm.scroll - 1290) * 0.015, 34, -210 + (gm.scroll - 1290) * 0.05, 0.3, gm.time * 0.02, 0.12, 2.6);
    const A = trip.asc,
      t = gm.time,
      air = 1 - smooth(0.12, 0.46, A);
    say('a', 620, 'Climbing the tether');
    say('b', START + 500, 'Leaving the atmosphere');
    say('c', START + 800, 'Orbital port. Breaking off the tether');
    // cloud and vapour rush past while there is still air
    if (air > 0.01)
      for (let i = 0; i < 46 * quality.fx; i++) {
        const L = 170,
          z = ((((AR[i * 4] * L + gm.scroll * 1.5) % L) + L) % L) - L + 40,
          s = i % 3 ? -1 : 1;
        S1.add(
          SP.PUFF,
          (s < 0 ? -60 : 14) + AR[i * 4 + 1] * 46,
          -30 + AR[i * 4 + 2] * 44,
          z,
          9 + AR[i * 4 + 3] * 13,
          0.92,
          0.95,
          1,
          0.4 * air,
          AR[i * 4 + 1] * 6,
          AR[i * 4 + 2],
        );
      }
    if (A > 0.2 && A < 0.62 && rnd() < dt * 30)
      pt(SP.STREAK, rnd(-24, 24), rnd(-16, 10), -90, 0, 0, rnd(60, 90), 0.04, 0, 1.2, 0.7, 0.4, 0.5, 1.4, 0, 0.06);
  },
  5() {
    say('d', 540, 'Moon dead ahead');
    say('d2', 800, 'Orbit reached. Going down');
    if (ALT > 12 && trip.asc > 0.7)
      for (let i = 0; i < 14; i++) {
        const L = 150,
          z = ((((AR[i * 4] * L + gm.scroll * 2) % L) + L) % L) - L + 30;
        S1.add(SP.STREAK, -40 + AR[i * 4 + 1] * 70, -26 + AR[i * 4 + 2] * 36, z, 0.03, 0.6, 0.65, 0.8, 0.35, 0, 0, 0, 0, 3);
      }
  },
  6() {
    const d = JOURNEY[6].gate - gm.scroll;
    say('e', 560, 'Enemy stronghold on the scope');
    say('f', 790, 'Come left sixty degrees');
    say('g', 1010, 'That is their spaceport. Going in');
    say('h', 1250, 'Inside the port');
    if (d < -30) return;
    const k = min(1, 300 / max(1, d)),
      z = -max(1, d) * k,
      dip = z * 0.4 * smooth(20, 240, d),
      p = bearing(-10 * (1 - k), dip, z);
    drawE('fort', p[0], p[1] - BASE * k, p[2], 0, trip.yaw, 0, k);
    for (let i = 0; i < 8; i++) {
      const a = bearing((i % 2 ? 17 : -37) * k, -20 * k + dip, z + (i >> 1) * 26 * k);
      if (d > 20) S1.add(SP.GLOW, a[0], a[1], a[2], 3 * k, 1.5, 0.5, 0.15, 0.4 + 0.6 * max(0, sin(gm.time * 6 - (i >> 1) * 1.2)));
    }
    // traffic holding outside the gate
    for (let i = 0; i < 5; i++) {
      const a = bearing(-90 + i * 44, -62 - i * 9 + sin(gm.time * 0.3 + i) * 2, -150 - i * 34 + min(60, d * 0.02));
      if (d > 60) drawE(i % 2 ? 'd_ebs' : 'd_efr', a[0], a[1], a[2], 0, trip.yaw + PI / 2 + i, 0, i % 2 ? 0.5 : 1.6);
    }
  },
  7(dt) {
    const d = JOURNEY[7].gate - gm.scroll;
    say('i', 540, 'The Ark. It is larger than the moon');
    say('j', 650, 'Come right forty five');
    say('k', 870, 'Space is folding. Hold your course');
    const u = clamp((gm.scroll - START) / 500),
      far = smooth(-60, -260, d),
      s = lerp(5, 13, u * u),
      p = bearing(0, lerp(-120, -92, u) + far * 230, -270);
    if (far < 0.98) {
      const t = gm.time;
      drawE('b8', p[0], p[1], p[2], -0.5, trip.yaw, t * 0.05, s);
      for (let i = 0; i < 3; i++) drawE('b8R', p[0], p[1], p[2], t * 0.12 * (i - 1) + i, t * 0.1, i * 1.1, s * (1.4 + i * 0.35));
      S1.add(SP.GLOW, p[0], p[1], p[2] + 6, s * 9, 0.8, 0.15, 0.6, 0.5);
    }
    if (d > -10)
      for (let i = 0; i < 12; i++) {
        const L = 150,
          z = ((((AR[i * 4] * L + gm.scroll * 0.7) % L) + L) % L) - L + 30,
          a = bearing(-34 + AR[i * 4 + 1] * 60, -22 + AR[i * 4 + 2] * 30, z);
        drawE(
          i % 4 ? 'jelly' : 'd_octa',
          a[0],
          a[1] + sin(gm.time + i) * 1.5,
          a[2],
          0.3,
          gm.time * 0.3 + i,
          0.2,
          i % 4 ? 1.5 : 2,
        );
      }
    if (d < 190 && d > 0 && rnd() < dt * 9)
      bolt([rnd(-40, 30), GY + 2, -rnd(20, 130)], [rnd(-40, 30), rnd(-6, 26), -rnd(20, 130)], [0.6, 0.3, 1.4], 0.3, 0.3);
  },
};
// ---- a train that keeps pace with the fight, instead of one that belongs to a stretch of track
const RAIL = { 2: [-31, -10.6, 0.8] };
function runTrain(t) {
  const r = RAIL[env.i];
  if (!r) return;
  {
    const u = ((t + 8) % 58) / 58,
      z =
        u < 0.16
          ? lerp(95, 4, 1 - (1 - u / 0.16) ** 2)
          : u < 0.78
            ? 4 - 14 * sin(((u - 0.16) / 0.62) * PI * 1.5) - (u - 0.16) * 26
            : lerp(-12, -300, ((u - 0.78) / 0.22) ** 2);
    drawE('d_train', r[0], r[1], z, 0, 0, 0, r[2], WHITE, 0.5);
    S1.add(SP.GLOW, r[0], r[1] + 0.8, z - 6.2, 2, 1.3, 1.1, 0.8, 0.7);
  }
}
// the tether as seen from orbit: a line of truss running down to the planet, with cars that never leave it in view
function tetherFar(t) {
  const c = [-0.66, -0.6, -0.62],
    o = [-34, 2, -120],
    on = (q) => [o[0] + c[0] * q, o[1] + c[1] * q, o[2] + c[2] * q];
  for (let i = 0; i < 9; i++) drawDir('d_elev', ...on(20 + i * 40), ...c, 0, 1, 0, 0, 1);
  drawDir('d_port', ...on(-4), ...c, 0, 1, 0, t * 0.05, 1);
  for (let i = 0; i < 5; i++) {
    const q = 360 - ((t * 9 + i * 74) % 370),
      p = on(q);
    drawDir('d_climb', p[0] + (i % 2 ? 5 : -5), p[1], p[2], -c[0], -c[1], -c[2], 0, 1, 0, 0, 0.62);
  }
}
