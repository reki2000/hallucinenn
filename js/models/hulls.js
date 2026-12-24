// ===== hulls: sculta-modelled bodies (baked.js) dressed with nozzles, sensors and fittings =====
const MATID = { e9: 1, 0: 0 };
Mk.prototype.bake = function (n, o = {}) {
  const B = BAKED[n],
    bin = atob(B.d),
    L = bin.length,
    u = new Uint8Array(L);
  for (let i = 0; i < L; i++) u[i] = bin.charCodeAt(i);
  const p = new Int16Array(u.buffer, 0, B.v * 3),
    ix = new Uint16Array(u.buffer, B.v * 6, B.i),
    nr = new Int8Array(u.buffer, B.v * 6 + B.i * 2, B.v * 3);
  const P = new Float32Array(B.i * 3),
    N = new Float32Array(B.i * 3),
    C = new Float32Array(B.i * 4),
    s = (B.s / 32767) * (o.s || 1),
    y = o.y || 0;
  let k = 0;
  for (const [pi, ct] of B.g) {
    const [c, id] = B.p[pi],
      m = id in MATID ? MATID[id] : +id;
    for (let e = k + ct; k < e; k++) {
      const i = ix[k] * 3;
      P[k * 3] = p[i] * s;
      P[k * 3 + 1] = p[i + 1] * s + y;
      P[k * 3 + 2] = p[i + 2] * s;
      N[k * 3] = nr[i] / 127;
      N[k * 3 + 1] = nr[i + 1] / 127;
      N[k * 3 + 2] = nr[i + 2] / 127;
      C.set(c, k * 4);
      C[k * 4 + 3] = m;
    }
  }
  (this.bk = this.bk || []).push([P, N, C]);
  return this;
};
const _geo0 = Mk.prototype.geo;
Mk.prototype.geo = function () {
  if (!this.bk) return _geo0.call(this);
  const parts = [[Float32Array.from(this.P), Float32Array.from(this.N), Float32Array.from(this.C)], ...this.bk],
    cat = (k) => {
      const n = parts.reduce((a, p) => a + p[k].length, 0),
        r = new Float32Array(n);
      let o = 0;
      for (const p of parts) {
        r.set(p[k], o);
        o += p[k].length;
      }
      return r;
    };
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(cat(0), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(cat(1), 3));
  g.setAttribute('col', new THREE.BufferAttribute(cat(2), 4));
  return g;
};
const eyeOn = (m, x, y, z, r, o = {}) =>
  m.sph(cPk, r, x, y, z, { id: 0.9, n: 14, m: 10, ...o }).lathe(
    '#8f96a0',
    [
      [r * 1.02, 0],
      [r * 1.45, -r * 0.3],
      [r * 1.5, r * 0.3],
      [r * 1.1, r * 0.45],
    ],
    x,
    y,
    z,
    { id: 17, n: 18, r: [-PI / 2, 0, 0], ...o },
  );
const HULLS = {
  ship(m) {
    m.bake('ship');
    const J = '#a9b4b9';
    m.noz(0.215, 0.56, 0.04, 1.86, { mir: true, c: '#4a5056', g: '#8ffcff', l: 0.4 });
    m.fin(
      J,
      [
        [0, 0, 0, 0.95, 0.08],
        [0.5, 0, 0.3, 0.66, 0.055],
        [0.82, 0, 0.52, 0.44, 0.034],
      ],
      0.62,
      0.22,
      0.75,
      0.62,
      { mir: true, id: 18 },
    ).fin(
      cOr,
      [
        [0.66, 0, 0.41, 0.535, 0.046],
        [0.825, 0, 0.525, 0.44, 0.036],
      ],
      0.62,
      0.22,
      0.75,
      0.62,
      { mir: true, id: 18 },
    );
    m.box('#9dffb0', 0.012, 0.012, 0.3, 0.62, 0.26, -0.02, { mir: true, b: 0, id: 0.45 })
      .sph('#ff5a4a', 0.02, 2.5, 0.0, -0.05, { id: 1, n: 8, m: 6 })
      .sph('#5affa0', 0.02, -2.5, 0.0, -0.05, { id: 1, n: 8, m: 6 });
  },
  wing(m) {
    m.loft(
      cWhite,
      [
        [-2, 0.02, 0.02, 0],
        [-1.3, 0.15, 0.13, 0],
        [-0.2, 0.27, 0.24, 0.02],
        [0.9, 0.27, 0.22, 0.02],
        [1.4, 0.2, 0.18, 0.02],
      ],
      { id: 18, n: 24 },
    )
      .loft(
        '#16262c',
        [
          [-1.2, 0.04, 0.03, 0.1],
          [-0.8, 0.13, 0.15, 0.14],
          [-0.3, 0.12, 0.12, 0.2],
          [0, 0.05, 0.04, 0.22],
        ],
        { id: 8, n: 16 },
      )
      .loft(
        '#7f8d95',
        [
          [-0.5, 0.12, 0.13, 0, 0.34, 3.5],
          [0.8, 0.15, 0.15, 0, 0.36, 2.5],
        ],
        { mir: true, capc: cDk, capid: 9, n: 16, id: 18 },
      )
      .foil(
        '#8a969d',
        [
          [0.4, 0, -0.2, 1.3, 0.12],
          [1.8, -0.03, 0.75, 0.55, 0.05],
        ],
        { mir: true, id: 18 },
      )
      .fin(
        '#8a969d',
        [
          [0, 0, 0, 0.7, 0.07],
          [0.7, 0, 0.45, 0.36, 0.03],
        ],
        0.24,
        0.14,
        0.6,
        1.2,
        { mir: true, id: 18 },
      )
      .foil(
        cTeal,
        [
          [1.55, -0.025, 0.58, 0.65, 0.065],
          [1.82, -0.03, 0.76, 0.55, 0.055],
        ],
        { mir: true, id: 18 },
      )
      .noz(0.17, 0, 0.02, 1.42, { g: '#9fe8ff', l: 0.34 });
  },
  frig(m) {
    m.bake('frig');
    m.noz(0.4, 0.5, -0.1, 4.4, { mir: true, l: 0.65 })
      .greeble(cEn, 40, 1.6, 2, 0.64, 0.24, 3, 0, -0.2, { lit: cPk })
      .greeble(cEn, 24, 1, 2, 1.5, 0.22, 4, 0, 2.8, { lit: '#ffd7a0' });
    for (const z of [-3.2, -1.7])
      m.lathe(
        cEn,
        [
          [0, -0.12],
          [0.5, -0.12],
          [0.44, 0.1],
          [0, 0.1],
        ],
        0,
        0.66,
        z,
        { n: 20 },
      );
  },
  b1(m) {
    m.bake('b1');
    for (const x of [0.8, 2]) m.noz(0.64, x, -0.8, 6.2, { mir: true, l: 1.1 });
    m.tor(ORG, 1.99, 0.05, 9.6, -0.12, -0.5, { mir: true, r: [PI / 2, 0, 0], id: 0.9, n: 48 })
      .greeble(cEnD, 90, 4.2, 5.4, 0.36, 0.36, 11, 0, -3.6, { lit: '#ffcf8a' })
      .greeble(cEnD, 50, 2.6, 3, 1.55, 0.32, 14, 0, 3.8, { lit: '#ffcf8a' })
      .greeble(cEnD, 70, 4.4, 4.6, 0.02, 0.3, 12, 4.9, 1.2, { lit: cPk })
      .greeble(cEnD, 70, 4.4, 4.6, 0.02, 0.3, 13, -4.9, 1.2, { lit: cPk });
    for (const x of [2.6, 2.85, 3.1]) m.pipe('#7b828c', [x, 0.3, -1.4], [x, 0.34, 4.4], 0.08, { mir: true });
    for (let i = 0; i < 6; i++) m.box('#ffcf8a', 0.06, 0.1, 0.5, 3.22, -0.5, -1.4 + i * 1.25, { mir: true, id: 0.8, b: 0 });
  },
  b2B(m) {
    m.bake('b2B');
    m.fin(
      cTeal,
      [
        [0, 0, 0, 1.4, 0.22],
        [1, 0, 0.9, 0.8, 0.1],
        [1.8, 0, 1.7, 0.35, 0.03],
      ],
      1.2,
      0.05,
      -0.6,
      0.1,
      { mir: true },
    )
      .fin(
        cEnD,
        [
          [0, 0, 0, 1.1, 0.18],
          [1, 0, 1, 0.35, 0.04],
        ],
        0,
        1.12,
        -0.5,
        PI / 2,
      )
      .box('#ffcf5c', 0.3, 0.08, 0.7, 0.92, 0.82, 0, { mir: true, id: 0.8, r: [0, 0, -0.55] });
    for (let i = 0; i < 3; i++)
      m.pipe('#7b828c', [0.5 + i * 0.18, -0.82 + i * 0.07, -1.1], [0.5 + i * 0.18, -0.82 + i * 0.07, 1.2], 0.06, { mir: true });
  },
  b3B(m) {
    m.bake('b3B');
    m.sph('#ff5a3c', 0.24, 0.72, 0.42, -4.55, { mir: true, id: 1 })
      .lathe(
        '#8f96a0',
        [
          [0.25, 0],
          [0.36, -0.04],
          [0.38, 0.1],
          [0.28, 0.14],
        ],
        0.74,
        0.43,
        -4.6,
        { mir: true, id: 17, r: [-1, 0.6, 0] },
      )
      .fin(
        cEnD,
        [
          [0, 0, 0, 1.5, 0.14],
          [1.1, 0, 1.5, 0.5, 0.04],
        ],
        0.35,
        0.6,
        -4.3,
        0.95,
        { mir: true },
      )
      .fin(
        cEnD,
        [
          [0, 0, 0, 1.2, 0.14],
          [1.3, 0, 1.8, 0.4, 0.04],
        ],
        0,
        0.75,
        -4,
        PI / 2,
      )
      .noz(0.56, 0, 0.4, 4.75, { l: 0.9 })
      .greeble(cEnD, 26, 0.9, 3.6, 1.52, 0.2, 31, 0, 1.2, { lit: '#ffb34d' })
      .tube('#6f7681', 0.12, 0.15, 2, 0.8, -0.5, -3.6, { mir: true, id: 17 });
  },
  b5(m) {
    m.bake('b5');
    for (const x of [1.25, 3.6]) m.noz(1.02, x, -2.2, 26, { mir: true, l: 1.7 });
    m.greeble(cEnD, 110, 4.6, 12, -0.62, 0.42, 51, 0, -27, { lit: '#ffcf8a' })
      .greeble(cEnD, 90, 1.6, 26, -0.5, 0.36, 54, 3, 3, { lit: '#ffcf8a' })
      .greeble(cEnD, 90, 1.6, 26, -0.5, 0.36, 55, -3, 3, { lit: '#ffcf8a' })
      .greeble(cEn, 110, 3.4, 26, 0.48, 0.42, 52, 0, 2, { lit: cPk })
      .dome('#c9ced4', 0.7, 0, 3.7, 19, { n: 20 })
      .tor('#8f96a0', 0.7, 0.05, 0, 3.72, 19, { id: 17, r: [PI / 2, 0, 0] });
  },
  b6(m) {
    m.bake('b6');
    m.noz(0.45, 0.8, 0.6, 3.5, { mir: true, l: 0.6, g: '#9fe8ff' }).greeble(cEnD, 30, 2, 2.2, 2.72, 0.3, 61, 0, 0.9, {
      lit: '#9fe8ff',
    });
    for (let i = 0; i < 5; i++)
      m.pipe('#7b828c', [1.1 + i * 0.24, 1.75 - i * 0.12, -1.8], [1.1 + i * 0.24, 1.78 - i * 0.12, 2.4], 0.07, { mir: true });
  },
  b7(m) {
    m.bake('b7');
    m.tor(ORG, 3.65, 0.09, 0, -0.44, 0, { r: [PI / 2, 0, 0], id: 0.9, n: 60 }).tor(ORG, 2.35, 0.06, 0, 0.14, 0, {
      r: [PI / 2, 0, 0],
      id: 0.9,
      n: 48,
    });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU + 0.13;
      m.pipe('#7b828c', [cos(a) * 3.1, 0.12, sin(a) * 3.1], [cos(a) * 4.85, -1.1, sin(a) * 4.85], 0.1).box(
        cRed,
        0.4,
        0.26,
        0.26,
        cos(a) * 2.85,
        0.16,
        sin(a) * 2.85,
        { r: [0, -a, 0] },
      );
    }
    m.greeble(cEnD, 40, 3, 3, 0.0, 0.2, 71, 0, 0);
  },
  d_ally(m) {
    m.bake('ally');
    m.noz(0.5, 0.62, 0, 5.45, { mir: true, l: 0.8, g: '#7ff4ff' })
      .greeble('#4d555c', 60, 1.7, 4, 0.84, 0.26, 91, 0, 1.9, { lit: '#ffd9a0' })
      .greeble('#4d555c', 30, 1.1, 2.4, 0.62, 0.22, 92, 0, -4, { lit: '#ffd9a0' });
    for (const z of [-3.4, -1.9])
      m.lathe(
        '#5d646b',
        [
          [0, -0.1],
          [0.44, -0.1],
          [0.38, 0.12],
          [0, 0.12],
        ],
        0,
        0.98,
        z,
        { n: 20 },
      )
        .box('#3f464d', 0.5, 0.24, 0.55, 0, 1.2, z)
        .tube('#6f7681', 0.05, 0.06, 1, 0.13, 1.22, z - 0.7, { mir: true, id: 17 });
  },
};
// extra set dressing: name -> [batch capacity, builder]
const EXTRA = {
  d_elev: [10, (m) => m.bake('elev')],
  d_climb: [24, (m) => m.bake('climb')],
  d_port: [2, (m) => m.bake('port')],
  d_colon: [14, (m) => m.bake('colon')],
  d_ruinA: [24, (m) => m.bake('ruinA')],
  d_stele: [16, (m) => m.bake('stele')],
  d_silo: [4, (m) => m.bake('silo')],
  d_door: [8, (m) => m.bake('door')],
  d_rover: [14, (m) => m.bake('rover')],
  d_braz: [
    14,
    (m) =>
      m
        .box('#8f866f', 1.7, 0.4, 1.7, 0, 0.2, 0, { id: 3, b: 0.08 })
        .lathe(
          '#8f866f',
          [
            [0.62, 0.4],
            [0.42, 0.9],
            [0.4, 2.2],
            [0.6, 2.6],
          ],
          0,
          0,
          0,
          { id: 3, n: 16 },
        )
        .lathe(
          '#6b4a22',
          [
            [0.3, 2.6],
            [0.95, 3],
            [1.15, 3.5],
            [1.05, 3.5],
            [0.85, 3.15],
            [0, 3.05],
          ],
          0,
          0,
          0,
          { id: 17, n: 24 },
        )
        .sph('#ffb45a', 0.6, 0, 3.3, 0, { id: 1, n: 12, m: 6, s: [1.3, 0.5, 1.3] }),
  ],
  d_rig: [5, (m) => m.bake('rig')],
  d_frt: [8, (m) => m.bake('freighter')],
  d_via: [10, (m) => m.bake('viaduct')],
  d_train: [6, (m) => m.bake('train')],
  d_mon: [5, (m) => m.bake('monast')],
  d_crane: [12, (m) => m.bake('crane')],
  d_pad: [6, (m) => m.bake('pad')],
  d_tanks: [12, (m) => m.bake('tanks')],
  d_turb2: [10, (m) => m.bake('turbine')],
  d_guard: [24, (m) => m.bake('guard')],
  d_pods: [40, (m) => m.bake('pods')],
  d_mega: [14, (m) => m.bake('mega')],
  d_ebs: [
    3,
    (m) => {
      m.bake('b5');
      for (const x of [1.25, 3.6]) m.noz(1.02, x, -2.2, 26, { mir: true, l: 1.7 });
      m.greeble(cEnD, 50, 4.6, 12, -0.62, 0.42, 51, 0, -27, { lit: '#ffcf8a' }).greeble(cEn, 50, 3.4, 26, 0.48, 0.42, 52, 0, 2, {
        lit: cPk,
      });
    },
  ],
  d_efr: [8, (m) => HULLS.frig(m)],
  d_wreck: [
    8,
    (m) => {
      m.loft(
        '#5a4a40',
        [
          [-9, 0.3, 1.2, 1.2, 0, 3],
          [-6, 1.6, 1.7, 0.8, 0, 3.5],
          [2, 2.2, 1.8, 0.7, 0, 3.5],
          [4, 2.1, 1.7, 0.7, 0, 3.5],
        ],
        { n: 24, capid: 9 },
      ).box('#6a584a', 2.6, 1.6, 2, 0, 3, 1.4, { r: [0, 0, 0.1] });
      for (let i = 0; i < 8; i++)
        m.pipe('#5a4a40', [-1.9, 0.4, 4.4 + i * 0.9], [-1.6 + i * 0.05, 2.6 - i * 0.16, 4.4 + i * 0.9], 0.13, {
          id: 9,
          mir: true,
        });
    },
  ],
  d_buoy: [
    60,
    (m) =>
      m
        .lathe(
          '#b03a32',
          [
            [0, -0.5],
            [0.7, -0.4],
            [0.8, 0.1],
            [0.3, 0.5],
            [0.12, 1.9],
          ],
          0,
          0,
          0,
          { n: 18 },
        )
        .sph('#ffcf8a', 0.16, 0, 2.05, 0, { id: 1, n: 8 }),
  ],
  d_boat: [
    40,
    (m) => {
      m.loft(
        '#c9c4b6',
        [
          [-1.8, 0.05, 0.2, 0.3, 0, 3],
          [-1, 0.42, 0.34, 0.2, 0, 3],
          [1.2, 0.55, 0.36, 0.18, 0, 3.5],
          [1.6, 0.5, 0.32, 0.2, 0, 3.5],
        ],
        { n: 16 },
      )
        .box('#7a5a3c', 0.8, 0.05, 1.7, 0, 0.5, 0.4, { id: 13, b: 0 })
        .box('#e0ddd2', 0.62, 0.5, 0.8, 0, 0.76, 0.6)
        .box('#16262c', 0.64, 0.18, 0.6, 0, 0.84, 0.55, { id: 8, b: 0 })
        .cyl('#8f96a0', 0.02, 0.03, 1.2, 0, 1.5, 0.9, { id: 17, n: 5 });
    },
  ],
  d_turr: [
    60,
    (m) => {
      m.lathe(
        '#8f949c',
        [
          [0, 0],
          [1.5, 0],
          [1.3, 0.7],
          [0.9, 0.9],
          [0, 0.9],
        ],
        0,
        0,
        0,
        { id: 10, n: 20 },
      )
        .bake('bTurB', { s: 0.7, y: 1 })
        .bake('bTurH', { s: 0.7, y: 1 });
    },
  ],
};
