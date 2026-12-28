// ===== journeys: how a stage gets from its opening place to its main one =====
// Everything is driven by distance travelled, so a pause in the scroll holds the journey as well.
const START = 500; // scroll position at which every stage begins
const JOURNEY = {
  4: {
    len: 780,
    turn: [1330, 1500, 1],
    cues: [
      [620, 'Climbing the tether'],
      [1000, 'Leaving the atmosphere'],
      [1300, 'Orbital port. Breaking off the tether'],
    ],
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
  5: {
    far: 510,
    cues: [
      [540, 'Moon dead ahead'],
      [800, 'Orbit reached. Going down'],
    ],
  },
  6: {
    gate: 1240,
    lock: 132,
    swell: [1390, 1800], // the land lies flat until here
    turn: [760, 930, PI / 3],
    cues: [
      [560, 'Enemy stronghold on the scope'],
      [750, 'Come left sixty degrees'],
      [985, 'That gate is the way in'],
      [1246, 'Inside the lock. Inner doors opening'],
      [1382, 'This is their port'],
    ],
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
  7: {
    gate: 1000,
    ring: 52,
    swell: [1010, 1400],
    turn: [560, 705, -PI / 4],
    cues: [
      [540, 'The Ark. It is larger than the moon', 3.45],
      [580, 'Its rings are turning to face us', 3.45],
      [800, 'Go through the first ring. Hold your course', 4],
      [1008, 'We are inside the Ark', 3.45],
    ],
  },
};
const RINGX = -5,
  RINGY = 9;
// how far the journey has got: k from the first place (0) to the main one (1), asc the same for climb and descent,
// out 1 outside a gate, d distance to it, yaw turn still to come, turn how hard it is turning
const trip = { k: 1, asc: 1, out: 0, d: 0, yaw: 0, turn: 0, cap: -1 };
const travelled = () => gm.scroll - START;
const journey = () => (gm.state === 'play' || gm.state === 'over' ? JOURNEY[gm.stage] : null);
function stepJourney() {
  const J = journey();
  trip.k = trip.asc = 1;
  trip.out = trip.yaw = trip.turn = 0;
  if (!J) return;
  if (J.len) {
    trip.asc = clamp(travelled() / J.len);
    trip.k = smooth(0.05, 0.85, trip.asc);
  }
  if (J.far) {
    // the moon as a ball in the sky, until the ground under it is close enough to be real
    trip.asc = clamp(travelled() / J.far);
    trip.out = 1 - smooth(420, 700, travelled());
  }
  if (J.gate) {
    trip.d = J.gate - gm.scroll;
    // everything changes at the moment the camera, not the ship, goes through
    trip.out = trip.d < -cam.p.z ? 0 : 1;
    // the port exists only once the lock has closed the view behind us
    if (J.lock) trip.k = trip.out ? 0 : smooth(-30, -95, trip.d);
  }
  if (J.turn) {
    const [a, b, y] = J.turn,
      q = smooth(a, b, gm.scroll);
    trip.yaw = y * (1 - q);
    trip.turn = sin(q * PI) * sign(y);
  }
  if (J.cues && gm.phase === 'run') runCues(J.cues);
}
// radio calls along the way: [scroll position, text, seconds for a spoken one]
function runCues(cues) {
  const c = cues[gm.cue];
  if (!c || gm.scroll <= c[0]) return;
  if (gm.stage === LAST && !gm.demo) {
    // The first two distance marks can both be behind us on gaining control.
    if (AU.line || gm.pt < gm.nextArkLine) return;
    pilotRadio('ark' + gm.cue, c[1], c[2]);
    gm.nextArkLine = gm.pt + c[2];
  } else radio(c[1]);
  gm.cue++;
}
// put the journey into the shaders and draw what belongs to it
function drawJourney(dt) {
  const J = journey(),
    s = env.st,
    k = trip.k;
  U.uGate.value = 1e6;
  U.uGrow.value = J?.far ? smooth(0.68, 1, trip.asc) : 1;
  U.uCurve.value = J?.far ? smooth(12, 110, ALT) * 0.0011 * trip.out : 0;
  if (J?.gate) U.uGate.value = !J.lock ? -J.gate : trip.out ? -1e7 : -J.gate - J.lock;
  U.uAsc.value = trip.asc;
  U.uOut.value = trip.out;
  U.uYaw.value = trip.yaw;
  if (J?.from) {
    const f = J.from,
      mix = (u, a, b) => U[u].value.set(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k));
    mix('uFog', f.fog, s.fog);
    mix('uTop', f.top, s.top);
    mix('uLow', f.low, s.low);
    mix('uAmbT', f.aT, s.aT);
    mix('uAmbB', f.aB, s.aB);
    mix('uSunC', f.sunC, s.sunC);
    U.uFogD.value = lerp(f.fd, s.fd, k);
    U.uHz.value = lerp(f.hz, s.haze, k);
    if (abs(k - trip.cap) > 0.24) {
      trip.cap = k;
      updEnvMap(env.sky);
    }
  }
  if (!J) trip.cap = -1;
  if (J?.ring && trip.out) {
    const near = min(1, 300 / max(1, trip.d)),
      p = bearing(RINGX * near, RINGY * near, -max(-60, trip.d) * near);
    U.uPort.value.set(p[0], p[1], p[2], J.ring * 0.93 * near);
  } else U.uPort.value.w = 0;
  gm.tilt = damp(gm.tilt || 0, trip.turn * 0.42, 3, dt);
  if (J && DRAWTRIP[gm.stage]) DRAWTRIP[gm.stage](dt);
}
// a point ahead of the player, seen before the turn is complete
const bearing = (x, y, z) => {
  const c = cos(trip.yaw),
    q = sin(trip.yaw);
  return [x * c + z * q, y, -x * q + z * c];
};
const DRAWTRIP = {
  4(dt) {
    // the shipyard hangs far off, so it barely moves
    if (gm.scroll > 1290)
      drawE('d_station', -190 - (gm.scroll - 1290) * 0.015, 34, -210 + (gm.scroll - 1290) * 0.05, 0.3, gm.time * 0.02, 0.12, 2.6);
    const A = trip.asc,
      t = gm.time,
      air = 1 - smooth(0.12, 0.46, A);
    // cloud and vapour rush past while there is still air
    if (air > 0.01)
      for (let i = 0; i < 46 * quality.fx; i++) {
        const L = 170,
          z = wrap(AR[i * 4] * L + gm.scroll * 1.5, L) - L + 40,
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
    // a station drifting by over the horizon, and another one further round
    const s = gm.scroll - START,
      up = smooth(0.55, 0.95, trip.asc),
      q = (s * 0.012 + gm.time * 0.5) % 150;
    if (up > 0.01) {
      drawE('d_station', -232, 70 + 60 * (1 - up) - ALT * 0.2, 62 - q, 0.35, gm.time * 0.03, 0.2, 1.7);
      drawE('d_station', 70 - q * 0.3, 74 + 60 * (1 - up) - ALT * 0.2, -272, 1.1, 0.4 - gm.time * 0.025, 0.5, 1.2);
    }
    if (ALT > 12 && trip.asc > 0.7)
      for (let i = 0; i < 14; i++) {
        const L = 150,
          z = wrap(AR[i * 4] * L + gm.scroll * 2, L) - L + 30;
        S1.add(SP.STREAK, -40 + AR[i * 4 + 1] * 70, -26 + AR[i * 4 + 2] * 36, z, 0.03, 0.6, 0.65, 0.8, 0.35, 0, 0, 0, 0, 3);
      }
  },
  6() {
    const { gate, lock } = JOURNEY[6],
      d = gate - gm.scroll;
    if (d < -lock - 50) return;
    const k = min(1, 300 / max(1, d)),
      z = -max(-400, d) * k,
      dip = z * 0.16 * smooth(20, 260, d),
      at = (x, y, dz) => bearing(x * k, y * k + dip - (d < 40 ? BASE : BASE * k), z + dz * k),
      p = at(0, 0, 0);
    // the station: a gate in its bow, and the long hull behind it
    if (d > -60) {
      drawE('fort', ...p, 0, trip.yaw, 0, k);
      drawE('fortB', ...p, 0, trip.yaw, 0, k);
      for (let i = 0; i < 12; i++) {
        const a = at(i % 2 ? 16 : -36, -19, 12 + (i >> 1) * 24);
        S1.add(SP.GLOW, ...a, 2.4 * k, 1.5, 0.5, 0.15, 0.4 + 0.6 * max(0, sin(gm.time * 6 + (i >> 1) * 1.1)));
      }
      // traffic holding outside
      for (let i = 0; i < 6; i++) {
        const a = at(-150 + i * 58, -52 + (i % 3) * 46 + sin(gm.time * 0.3 + i) * 3, 50 + (i % 2) * 60);
        if (d > 90) drawE(i % 2 ? 'd_ebs' : 'd_efr', ...a, 0, trip.yaw + PI / 2 + i, 0, (i % 2 ? 0.5 : 1.7) * k);
      }
    }
    // the lock: a tunnel of frames ending in a pair of doors
    if (d < 260) {
      for (let i = 0; i < 12; i++) if (z - i * 11 * k < 60) drawE('lockR', ...at(0, 0, -6 - i * 11), 0, trip.yaw, 0, k);
      const o = smooth(94, 46, d + lock) * 27.6;
      if (d > -lock - 44) {
        for (const s of [-1, 1]) drawE('lockD', ...at(-10 + s * (14 + o), 3, -lock), 0, trip.yaw + (s > 0 ? PI : 0), 0, k);
        if (o > 0.5 && o < 27) {
          const c = at(-10, 3, -lock);
          S1.add(SP.GLOW, ...c, 10 + o, 1.2, 0.75, 0.45, 0.35 * sin((o / 27.6) * PI));
          if (often(0.5))
            pt(
              SP.PUFF,
              c[0] + (rnd() < 0.5 ? -o : o),
              LAND,
              c[2] + 3,
              rnd(-6, 6),
              rnd(2, 5),
              rnd(4, 12),
              2,
              4,
              0.7,
              0.65,
              0.6,
              0.3,
              1.2,
            );
        }
      }
    }
  },
  7() {
    const { gate, ring } = JOURNEY[7],
      d = gate - gm.scroll,
      t = gm.time;
    // an avenue of rings leads up to the hub. They tumble at rest and swing into line one by one as we close in
    const far = (q) => min(1, 300 / max(1, q));
    for (let i = 0; i < 4; i++) {
      const q = d + i * 190,
        k = far(q);
      if (q < -70) continue;
      const w = (1 - smooth(620, 330, q)) * (trip.out ? 1 : 0),
        p = bearing(RINGX * k, RINGY * k - (trip.out ? 0 : BASE), -q * k),
        a = t * 0.35 + i * 1.9,
        n = bearing(w * 1.6 * sin(a), w * 1.3 * cos(a * 0.8), -1);
      if (trip.out || i < 3) drawDir('ringG', ...p, ...n, 0, 1, 0, t * (i % 2 ? 0.1 : -0.13), ring * k);
      if (!i && d > 0)
        for (let j = 0; j < 12; j++) {
          const g = (j / 12) * TAU + t * 0.13,
            e = bearing((RINGX + cos(g) * ring) * k, (RINGY + sin(g) * ring) * k, -q * k + 1);
          if (w < 0.05) S1.add(SP.GLOW, ...e, 5 * k, 0.2, 1.3, 1, 0.35 + 0.35 * sin(t * 5 - j));
        }
    }
    const q = d + 760,
      k = 300 / q;
    if (trip.out && k > 0) {
      const p = bearing(RINGX * k, 26 * k, -q * k),
        s = 22 * k;
      drawE('b8', ...p, -0.5, trip.yaw, t * 0.05, s);
      for (let i = 0; i < 3; i++) drawE('b8R', ...p, t * 0.12 * (i - 1) + i, t * 0.1, i * 1.1, s * (1.5 + i * 0.5));
      S1.add(SP.GLOW, p[0], p[1], p[2] + 6, s * 8, 0.8, 0.15, 0.6, 0.4);
    }
    if (d > -10)
      for (let i = 0; i < 14; i++) {
        const L = 150,
          z = wrap(AR[i * 4] * L + gm.scroll * 0.7, L) - L + 30,
          a = bearing(-40 + AR[i * 4 + 1] * 72, -26 + AR[i * 4 + 2] * 34, z);
        const y = a[1] + sin(t + i) * 1.5;
        if (i % 4) drawJelly(a[0], y, a[2], 0.3, t * 0.3 + i, 0.2, 1.5);
        else drawE('crys', a[0], y, a[2], 0.3, t * 0.3 + i, 0.2, 1.1);
      }
  },
};
// The same eight cars run alongside the player and dock with ROC.
const railRotation = new THREE.Quaternion();
function runTrain(t) {
  if (env.i !== 2 || gm.state !== 'play' || gm.phase === 'boss' || gm.phase === 'clear') return;
  const approach = gm.phase === 'warn' ? smooth(0, 3.35, gm.pt) : 0;
  railCars(lerp(-28 + 64 * sin(t * 0.27), -34, approach));
}
// Match the viaduct deck and the same world-space bend as the ground shader.
function railHeight(z) {
  return -33 + 31.7 * 0.72 + prof(z - gm.scroll) - BASE - U.uCurve.value * (RAILX ** 2 + z * z);
}
function railCars(front, b, t = 0) {
  for (let i = 0; i < 8; i++) {
    const cab = i === 0 || i === 7,
      side = i < 4 ? -1 : 1;
    const section = min(i, 7 - i) - 1;
    const z = front + i * 8.48;
    const nose = railHeight(z - 2.8),
      rear = railHeight(z + 2.8);
    const slope = atan2(nose - rear, 5.6);
    const y = (nose + rear) / 2 + 1.28 / cos(slope);
    let x1 = RAILX,
      y1 = y,
      z1 = z,
      roll = 0,
      yaw = i === 7 ? PI : 0,
      u = 0;
    const pitch = i === 7 ? -slope : slope;
    let scale = 0.8;
    if (b) {
      const start = 1.15 + (section + 1) * 0.32;
      const lift = smooth(start - 0.9, start, t);
      u = smooth(start, start + 2.55, t);
      if (cab) {
        W3(b.f + 1.4 * b.s, b.l + side * b.s, 1.1 * b.s);
      } else {
        const e = b.parts.find((p) => p.sd === side && p.i === section);
        if (e.dead) continue;
        W3(e.pf, e.pl, e.h + 0.55 * b.s);
        yaw = side * PI * 0.5 * u;
        roll = -side * e.ra * u;
      }
      x1 = lerp(RAILX, wx, u);
      y1 = lerp(y + lift * 12, wy, u) + (9 + i) * sin(PI * u);
      z1 = lerp(z, wz, u);
      const thrust = smooth(start - 1, start - 0.65, t) * (1 - smooth(0.03, 0.38, u));
      if (thrust > 0)
        for (const offset of [-2.6, 2.6]) {
          const length = thrust * (4.2 + 0.65 * sin(t * 42 + i));
          S1.add(SP.GLOW, x1, y1 - 1, z1 + offset, 2.8 * thrust, 0.25, 1, 2, 1);
          RW.line(x1, y1 - 1, z1 + offset, x1, y1 - 1 - length, z1 + offset, 0.48, 0.2, 1, 2, thrust);
        }
      qPl.setFromAxisAngle(ZAX, -view.th).multiply(b.q);
      railRotation.identity().slerp(qPl, u);
      scale = [lerp(0.8, 0.54 * b.s, u), lerp(0.8, 0.25 * b.s, u), lerp(0.8, 0.29 * b.s, u)];
      if (u > 0 && u < 1) S1.add(SP.GLOW, x1, y1 - 0.6, z1, 4 * sin(PI * u), 0.4, 1, 1.6, 0.9);
    }
    drawE(cab ? 'rocCab' : 'rocCar', x1, y1, z1, pitch * (1 - u), yaw, roll, scale, WHITE, 0.5 * sin(PI * u), b && railRotation);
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
