// Jointed craft: moving parts, attitude, contact shadow

// Each stage introduces a new hull or a new pairing of heavy and escort craft.
const jellyPoints = new Float32Array(18);
function drawJelly(x, y, z, rx, ry, rz, scale, tint = WHITE, flash = 0) {
  drawE('jelly', x, y, z, rx, ry, rz, scale, tint, flash);
  const body = saveM();
  for (let leg = 0; leg < 10; leg++) {
    const angle = leg * TAU / 10;
    const phase = gm.time * 5 + leg * 0.85 + x * 0.16;
    for (let j = 0; j < 6; j++) {
      const t = j / 5;
      const bend = angle + t * (0.4 + sin(phase - t * 3) * 0.7);
      const radius = 0.75 + t * (0.19 + 0.29 * sin(phase - t * 4));
      const p = at(body, cos(bend) * radius, -0.05 - t * (1.5 + leg % 3 * 0.48), sin(bend) * radius);
      jellyPoints[j * 3] = p.x;
      jellyPoints[j * 3 + 1] = p.y;
      jellyPoints[j * 3 + 2] = p.z;
    }
    RW.add(jellyPoints, 6, 0.095 * (typeof scale === 'number' ? scale : scale[0]), 0.63, 0.28, 1.05, 0.9, 4);
  }
}
const capitalTypes = [
  [null, null], [0, 0], [1, 1], [2, 2], [3, 3], [0, 3], [1, 0], [3, 2],
];
function capitalHull(bomber) {
  const n = capitalTypes[gm.stage]?.[bomber ? 0 : 1];
  return n == null ? (bomber ? 'bomB' : 'frig') : 'capital' + n;
}
// ---- joints: hang a child model on the matrix pushed last ----
const _pmx = new THREE.Matrix4(),
  _cmx = new THREE.Matrix4(),
  _v = V3();
const saveM = () => Float32Array.from(LM);
function attach(M, n, x, y, z, rx = 0, ry = 0, rz = 0, s = 1, tint = WHITE, fl = 0, sy = 1) {
  _eu.set(rx, ry, rz, 'YXZ');
  _q.setFromEuler(_eu);
  _p.set(x, y, z);
  _s.set(s, s * sy, s);
  _cmx.compose(_p, _q, _s);
  _pmx.fromArray(M).multiply(_cmx);
  pushRaw(n, _pmx.elements, tint[0], tint[1], tint[2], fl);
}
const at = (M, x, y, z) =>
  _v.set(M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14]);
const flame = (M, x, y, z, s, c = [1.5, 0.6, 0.2]) => {
  const p = at(M, x, y, z);
  S1.add(SP.GLOW, p.x, p.y, p.z, s * (0.9 + 0.15 * sin(gm.time * 60 + x * 9)), ...c, 0.95);
};
// Follow the last segment's tangent, keeping the fork broadside to the viewer.
function drawLevTail(M, t, scale, flash = 0, eye = camera.position) {
  const x = M[12], y = M[13], z = M[14];
  drawDir('levFluke', x, y, z, -M[8], -M[9], -M[10],
    eye ? eye.x - x : sin(view.th), eye ? eye.y - y : cos(view.th), eye ? eye.z - z : 0,
    0.23 * sin(t * 4), 1.65 * scale, WHITE, flash);
  flame(M, 0, 0, 1.9, 0.65 * scale, [0.1, 1.2, 2]);
}
const burn = (p, k, dt) => {
  if (rnd() < dt * 22) {
    pt(
      SP.PUFF,
      p.x + rnd(-0.3, 0.3) * k,
      p.y,
      p.z,
      rnd(-1, 1),
      rnd(1, 3),
      SCR() * 0.45,
      k * 0.45,
      k * 0.9,
      1.5,
      0.55,
      0.15,
      -1,
      rnd(0.25, 0.5),
    );
    pt(SP.PUFF, p.x, p.y, p.z, rnd(-1, 1), rnd(2, 4), SCR() * 0.55, k * 0.5, k * 1.5, 0.07, 0.065, 0.07, 0.5, rnd(0.7, 1.3));
  }
};
const DMGK = (e) => (e.mhp ? clamp(1 - e.hp / e.mhp) * 0.85 : 0);
// mirrored left and right limbs
function defLR(n, cap, f) {
  const r = new Mk();
  f(r);
  const g = r.geo();
  models[n + 'R'] = g;
  caps[n + 'R'] = cap;
  const h = g.clone(),
    p = h.attributes.position,
    m = h.attributes.normal,
    c = h.attributes.col;
  const P = new Float32Array(p.array.length),
    N = new Float32Array(P.length),
    C = new Float32Array(c.array.length);
  for (let i = 0; i < p.count; i += 3)
    [0, 2, 1].forEach((j, k) => {
      const a = i + j,
        b = i + k;
      P.set([-p.getX(a), p.getY(a), p.getZ(a)], b * 3);
      N.set([-m.getX(a), m.getY(a), m.getZ(a)], b * 3);
      C.set([c.getX(a), c.getY(a), c.getZ(a), c.getW(a)], b * 4);
    });
  h.setAttribute('position', new THREE.BufferAttribute(P, 3));
  h.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  h.setAttribute('col', new THREE.BufferAttribute(C, 4));
  models[n + 'L'] = h;
  caps[n + 'L'] = cap;
}
function buildJoints() {
  def('gunB', 14, (m) => {
    m.bake('gunB').greeble(cEnD, 22, 1.2, 1.7, 0.52, 0.22, 11, 0, 1.1, { lit: cPk });
    for (const s of [-1, 1]) m.pipe('#7b828c', [s * 0.95, 0.3, -0.6], [s * 1.1, 0.34, 1.1], 0.05);
    eyeOn(m, 0, 0.06, -2.04, 0.16);
  });
  def('gunN', 30, (m) => m.bake('gunN').noz(0.31, 0, 0, 1.62, { l: 0.5 }));
  def('gunG', 30, (m) => m.bake('gunG'));
  def('bomB', 8, (m) => {
    m.bake('bomB')
      .fin(
        cEnD,
        [
          [0, 0, 0, 1.7, 0.18],
          [1.3, 0, 0.9, 0.9, 0.08],
        ],
        0.7,
        0.6,
        1.8,
        1.15,
        { mir: true },
      )
      .fin(
        cRed,
        [
          [1.05, 0, 0.72, 1.05, 0.11],
          [1.32, 0, 0.92, 0.88, 0.085],
        ],
        0.7,
        0.6,
        1.8,
        1.15,
        { mir: true },
      )
      .greeble(cEnD, 40, 1.7, 2.4, 0.86, 0.28, 5, 0, 1.6, { lit: cPk })
      .greeble(cEnD, 30, 1.4, 2, 0.24, 0.24, 8, 4.4, 1.6)
      .greeble(cEnD, 30, 1.4, 2, 0.24, 0.24, 9, -4.4, 1.6);
    eyeOn(m, 0, 0.02, -4.3, 0.24);
  });
  def('bomN', 40, (m) => m.bake('bomN').noz(0.42, 0, 0, 1.78, { l: 0.65 }));
  def('bomD', 20, (m) =>
    m
      .box(cEn, 0.62, 0.06, 2.5, 0.31, 0, 0, { b: 0.02 })
      .box(cEnD, 0.5, 0.05, 0.12, 0.31, 0.05, -0.8, { b: 0 })
      .box(cEnD, 0.5, 0.05, 0.12, 0.31, 0.05, 0, { b: 0 })
      .box(cEnD, 0.5, 0.05, 0.12, 0.31, 0.05, 0.8, { b: 0 }),
  );
  def('bomb', 60, (m) =>
    m
      .loft(
        cRed,
        [
          [-0.5, 0.03, 0.03],
          [-0.3, 0.14, 0.14],
          [0.3, 0.14, 0.14],
          [0.5, 0.06, 0.06],
        ],
        { n: 12 },
      )
      .fin(
        cEnD,
        [
          [0, 0, 0, 0.24, 0.03],
          [0.2, 0, 0.1, 0.14, 0.02],
        ],
        0.08,
        0,
        0.28,
        0,
        { mir: true },
      ),
  );
  def('bTurB', 60, (m) => m.bake('bTurB'));
  def('bTurH', 90, (m) => {
    m.bake('bTurH').greeble(cEnD, 10, 1, 0.8, 0.95, 0.16, 4, 0, 0.6);
    eyeOn(m, 0, 0.62, -1.04, 0.14);
  });
  def('radar', 30, (m) => {
    m.cyl('#8f96a0', 0.05, 0.07, 0.5, 0, 0.2, 0, { id: 17, n: 8 })
      .lathe(
        '#c9ced4',
        [
          [0, -0.05],
          [0.5, 0.06],
          [0.72, 0.26],
          [0.7, 0.28],
          [0.48, 0.1],
          [0, 0.0],
        ],
        0,
        0.55,
        0,
        { n: 18, r: [-1.2, 0, 0], s: [1.5, 1, 1] },
      )
      .pipe('#8f96a0', [0, 0.5, 0], [0, 0.62, -0.5], 0.025);
  });
  def('boatG', 14, (m) => {
    m.bake('boatG').greeble(cEnD, 12, 2, 2, 1.62, 0.24, 5, 0, -0.8, { lit: '#ffcf8a' });
    m.noz(0.3, 0.8, 0.35, 4.7, { mir: true, l: 0.4 });
  });
  defLR('dartW', 70, (m) =>
    m
      .foil(cRed, [
        [0, 0, -0.55, 1.15, 0.1],
        [0.6, -0.05, 0, 0.75, 0.06],
        [1.25, -0.12, 0.55, 0.42, 0.03],
      ])
      .box(cEnD, 0.05, 0.05, 0.5, 1.25, -0.12, 0.78, { b: 0 }),
  );
  def('dart', 70, (m) => {
    m.loft(
      cEn,
      [
        [-1.45, 0.02, 0.02],
        [-1, 0.12, 0.1],
        [-0.3, 0.24, 0.2, 0.03],
        [0.5, 0.27, 0.19, 0.03],
        [0.95, 0.17, 0.13, 0.02],
      ],
      { n: 16 },
    )
      .loft(
        cEnD,
        [
          [-0.7, 0.06, 0.04, 0.17],
          [0, 0.13, 0.09, 0.2],
          [0.8, 0.06, 0.05, 0.14],
        ],
        { n: 12 },
      )
      .fin(
        cEnD,
        [
          [0, 0, 0, 0.6, 0.06],
          [0.5, 0, 0.35, 0.3, 0.03],
        ],
        0.14,
        0.12,
        0.4,
        0.95,
        { mir: true },
      )
      .noz(0.13, 0.0, 0.02, 0.98, { l: 0.28 })
      .box(cPk, 0.05, 0.03, 0.5, 0.13, 0.17, -0.55, { mir: true, id: 0.8, b: 0 })
      .lathe(
        cEnD,
        [
          [0.1, -0.05],
          [0.17, -0.05],
          [0.17, 0.05],
          [0.1, 0.05],
        ],
        0.24,
        0.02,
        0.12,
        { mir: true, n: 12 },
      );
    eyeOn(m, 0, 0.05, -1.02, 0.075);
  });
  defLR('flap', 90, (m) =>
    m.foil(cRed, [
      [0, 0, 0, 0.42, 0.05],
      [0.75, 0, 0.12, 0.26, 0.03],
    ]),
  );
  defLR('sfin', 160, (m) =>
    m
      .foil(cEnD, [
        [0, 0, -0.1, 0.75, 0.09],
        [0.7, 0, 0.45, 0.4, 0.05],
        [1.15, 0, 0.95, 0.18, 0.02],
      ])
      .pipe(cGold, [0, 0.02, 0], [1, 0.02, 0.6], 0.035, { r2: 0.01 }),
  );
  // the walking troops: a body, and limbs that hang from it
  def('mechB', 60, (m) => {
    m.bake('mechB');
    eyeOn(m, 0, 0.86, -0.36, 0.07);
  });
  def('mechH', 60, (m) => m.bake('mechH'));
  def('mechS', 120, (m) => m.bake('mechS'));
  for (const n of ['mechA', 'mechF', 'mechT']) defLR(n, 60, (m) => m.bake(n));
  def('drone', 60, (m) => {
    m.sph(cRed, 0.42, 0, 0, 0, { s: [1, 0.8, 1] })
      .tor('#8f96a0', 0.43, 0.04, 0, 0.02, 0, { id: 17, r: [PI / 2, 0, 0] })
      .cyl(cEnD, 0.22, 0.3, 0.14, 0, 0.32, 0, { id: 9 })
      .sph(cPk, 0.13, 0, 0.38, 0, { id: 1, n: 10 });
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU;
      m.box(cEnD, 0.4, 0.09, 0.12, cos(a) * 0.56, 0, sin(a) * 0.56, { r: [0, -a, 0] });
    }
  });
  def('droneR', 60, (m) => {
    m.lathe(
      cEn,
      [
        [0.66, -0.12],
        [0.86, -0.2],
        [1.02, -0.08],
        [1.02, 0.08],
        [0.86, 0.2],
        [0.66, 0.12],
        [0.66, -0.12],
      ],
      0,
      0,
      0,
      { n: 32 },
    );
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      m.box(i % 2 ? cPk : cEnD, 0.12, 0.06, 0.24, cos(a) * 0.92, 0.2, sin(a) * 0.92, {
        r: [0, -a, 0],
        id: i % 2 ? 0.7 : 9,
        b: 0,
      }).box(cRed, 0.2, 0.26, 0.34, cos(a) * 1.05, 0, sin(a) * 1.05, { r: [0, -a, 0] });
    }
  });
  def('idolJ', 18, (m) => {
    m.box('#9c9480', 1.05, 0.4, 0.5, 0, 0, -0.1, { id: 3, b: 0.08 });
    for (let i = 0; i < 4; i++) m.box('#d6cdb4', 0.16, 0.14, 0.1, -0.33 + i * 0.22, 0.24, -0.28, { id: 3, b: 0 });
  });
  defLR('idolA', 18, (m) =>
    m
      .box('#9c9480', 0.42, 1.2, 0.7, 0.2, -0.2, 0, { id: 11, b: 0.06 })
      .box('#9c9480', 0.5, 0.5, 0.8, 0.2, -1.05, -0.1, { id: 3, b: 0.1 })
      .box(cGold, 0.46, 0.12, 0.74, 0.2, -0.7, 0, { id: 17 })
      .sph('#37ffe0', 0.09, 0.2, -0.1, -0.37, { id: 1, n: 8 }),
  );
  def('b2S', 2, (m) => {
    m.bake('b2S')
      .sph('#ffcf5c', 0.38, 1.36, 0.72, -1.55, { mir: true, id: 1 })
      .fin(
        cEnD,
        [
          [0, 0, 0, 1.6, 0.22],
          [1.6, 0, 1.4, 0.5, 0.05],
        ],
        1.5,
        -0.4,
        0.2,
        -0.5,
        { mir: true },
      );
    for (let i = 0; i < 5; i++)
      m.pipe('#7b828c', [1.7 - i * 0.12, 0.35 - i * 0.13, 0.6], [1.35 - i * 0.1, 0.45 - i * 0.13, 2.7], 0.06, { mir: true });
  });
  def('b2J', 2, (m) => m.bake('b2J'));
  defLR('b2F', 30, (m) =>
    m
      .foil(cTeal, [
        [0, 0, -0.4, 2.4, 0.32],
        [1.8, 0, 1.1, 1.5, 0.16],
        [3.4, 0, 2.6, 0.7, 0.05],
      ])
      .pipe('#7b828c', [0, 0.06, 0.2], [3.2, 0.03, 2.8], 0.08, { r2: 0.03 }),
  );
  def('b6A', 4, (m) => {
    m.loft(
      cRed,
      [
        [-0.8, 0.7, 0.45],
        [0.3, 1.05, 0.7],
        [1.5, 0.95, 0.65],
        [2, 0.5, 0.35],
      ],
      { n: 20 },
    )
      .tor('#8f96a0', 0.75, 0.1, 0, 0, 1.7, { id: 17, n: 20 })
      .sph('#9fe8ff', 0.36, 0, 0.1, -0.95, { id: 1 })
      .lathe(
        '#8f96a0',
        [
          [0.36, 0],
          [0.52, -0.05],
          [0.52, 0.15],
          [0.38, 0.2],
        ],
        0,
        0.1,
        -0.85,
        { id: 17, r: [-PI / 2, 0, 0] },
      )
      .greeble(cEnD, 12, 1.2, 1.4, 0.62, 0.2, 62, 0, 0.7);
  });
  defLR('b6P', 4, (m) => {
    m.loft(
      cWhite,
      [
        [-3.3, 0.08, 0.12, 0, -0.25],
        [-2.2, 0.3, 0.3, 0, 0.25],
        [-1, 0.42, 0.42, 0, 0.32],
        [0, 0.4, 0.42, 0, 0],
      ],
      { n: 16 },
    ).cyl('#8f96a0', 0.3, 0.3, 1, 0, 0, 0, { id: 17, n: 16 });
    for (let i = 0; i < 5; i++)
      m.cyl('#cfc9b8', 0, 0.1, 0.3, -0.12 + i * 0.02, 0, -2.7 + i * 0.42, { id: 17, n: 6, r: [0, 0, PI / 2] });
  });
  ['b3A', 'b3M', 'b3T'].forEach((n, i) =>
    defLR('b3w' + i, 2, (m) => {
      m.bake(n);
      if (i < 2) m.greeble(cEnD, 12, 2.4, 0.9, 0.32, 0.18, 33 + i, 0, -0.6, { lit: '#ff8a3d' });
    }),
  );
  def('b4T', 2, (m) => m.bake('b4T'));
  def('b4L', 4, (m) =>
    m
      .box('#a59c86', 2.3, 2.2, 1, 0, 0, 0, { id: 11, b: 0.08 })
      .box(cGold, 2.6, 2.5, 0.12, 0, 0, -0.34, { id: 17 })
      .box(cGold, 2.6, 2.5, 0.08, 0, 0, 0.3, { id: 17 }),
  );
  def('b4D', 2, (m) => {
    const c = '#a59c86';
    m.lathe(
      c,
      [
        [0, -0.5],
        [7.6, -0.5],
        [8, -0.2],
        [8, 0.3],
        [7.4, 0.5],
        [7, 0.2],
        [5.6, 0.2],
        [5.2, 0.55],
        [4.6, 0.55],
        [4.3, 0.2],
        [2.4, 0.2],
        [2.1, 0.6],
        [0, 0.6],
      ],
      0,
      0,
      0,
      { id: 3, n: 56, r: [-PI / 2, 0, 0] },
    );
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * TAU;
      m.box(i % 2 ? c : cGold, 0.9, i % 2 ? 1.4 : 2.2, 0.5, cos(a) * (i % 2 ? 8.4 : 8.8), sin(a) * (i % 2 ? 8.4 : 8.8), 0, {
        r: [0, 0, a - PI / 2],
        id: i % 2 ? 11 : 17,
        t: [0.35, 1],
      }).box(c, 1.1, 0.8, 0.4, cos(a) * 6.3, sin(a) * 6.3, -0.4, { r: [0, 0, a - PI / 2], id: 11 });
    }
    m.tor(cGold, 4.9, 0.14, 0, 0, -0.55, { id: 17, n: 48 }).tor('#37ffe0', 3.3, 0.07, 0, 0, -0.28, { id: 0.9, n: 48 });
  });
  def('b4J', 2, (m) => {
    m.box('#a59c86', 3, 0.8, 1.1, 0, 0, 0, { id: 3, b: 0.14 }).box('#a59c86', 2.2, 0.5, 0.7, 0, -0.5, -0.1, { id: 3, b: 0.12 });
    for (let i = 0; i < 5; i++) m.box('#d6cdb4', 0.34, 0.42, 0.24, -0.92 + i * 0.46, 0.5, -0.35, { id: 3 });
  });
  def('chunk', 60, (m) => {
    m.plate(
      cEn,
      [
        [-1.4, -1],
        [0.6, -1.5],
        [1.5, -0.2],
        [0.9, 1.3],
        [-0.8, 1.1],
        [-1.6, 0.2],
      ],
      0.24,
    ).box(cEnD, 1.6, 0.3, 1.1, 0, -0.24, 0, { id: 9 });
    for (let i = 0; i < 4; i++)
      m.pipe('#7b828c', [-1 + i * 0.6, -0.3, -0.8], [-1.1 + i * 0.7, -0.5 - (i % 2) * 0.4, 1 + (i % 3) * 0.3], 0.06);
  });
  // moving scenery parts
  def('d_blade', 14, (m) => {
    for (let i = 0; i < 3; i++) {
      const g = new Mk();
      g.foil('#d5dadd', [
        [0.15, 0, -0.3, 0.5, 0.16],
        [1.6, 0, -0.42, 0.62, 0.1],
        [4.8, 0, -0.12, 0.18, 0.03],
      ]);
      const h = new THREE.BufferGeometry();
      h.setAttribute('position', new THREE.Float32BufferAttribute(g.P, 3));
      h.setAttribute('normal', new THREE.Float32BufferAttribute(g.N, 3));
      h.rotateX(PI / 2 - 0.25);
      m.add(h, '#d5dadd', 0, 0, 0, 0, { sm: true, r: [0, 0, (i / 3) * TAU] });
    }
    m.dome('#d5dadd', 0.34, 0, 0, 0, { r: [-PI / 2, 0, 0], n: 16 }).box(cOr, 0.02, 0.02, 0.02, 0, 0, 0, { b: 0 });
  });
  def('d_tpole', 14, (m) =>
    m
      .lathe(
        '#d5dadd',
        [
          [0.34, 0],
          [0.16, 9],
        ],
        0,
        0,
        0,
        { id: 0, n: 16 },
      )
      .loft(
        '#d5dadd',
        [
          [-0.5, 0.2, 0.2, 9.1],
          [0, 0.26, 0.26, 9.1],
          [1.1, 0.16, 0.18, 9.1],
        ],
        { n: 14 },
      )
      .box('#ff4a5c', 0.08, 0.08, 0.08, 0, 9.42, 0.7, { id: 1, b: 0 }),
  );
  def('d_fan', 12, (m) => {
    for (let i = 0; i < 9; i++)
      m.box('#9aa2ae', 0.9, 4.1, 0.12, cos((i / 9) * TAU + PI / 2) * 2.7, sin((i / 9) * TAU + PI / 2) * 2.7, 0, {
        id: 17,
        b: 0,
        r: [0, 0.5, (i / 9) * TAU],
      });
    m.cyl(cRed, 1, 1.1, 0.9, 0, 0, 0, { r: [PI / 2, 0, 0], n: 24 });
  });
  def('d_heli', 14, (m) => {
    m.loft(
      '#5a636c',
      [
        [-1.4, 0.12, 0.12, 0],
        [-0.9, 0.42, 0.42, 0],
        [0.3, 0.45, 0.46, 0.05],
        [1, 0.18, 0.2, 0.15],
        [3, 0.05, 0.06, 0.3],
      ],
      { n: 16 },
    )
      .loft(
        '#16262c',
        [
          [-1.42, 0.1, 0.1, 0.05],
          [-1, 0.36, 0.3, 0.12],
          [-0.4, 0.4, 0.3, 0.18],
        ],
        { id: 8, n: 14 },
      )
      .fin(
        '#5a636c',
        [
          [0, 0, 0, 0.5, 0.05],
          [0.6, 0, 0.2, 0.3, 0.03],
        ],
        0,
        0.3,
        2.6,
        PI / 2,
      )
      .box('#ff3b3b', 0.07, 0.07, 0.07, 0, -0.45, 0, { id: 1, b: 0 });
    for (const s of [-1, 1])
      m.pipe('#8f96a0', [s * 0.35, -0.7, -0.9], [s * 0.35, -0.7, 0.8], 0.04).pipe(
        '#8f96a0',
        [s * 0.35, -0.7, 0],
        [s * 0.2, -0.3, 0],
        0.03,
      );
  });
  def('d_rot', 20, (m) => {
    for (let i = 0; i < 4; i++)
      m.box('#2c3036', 2.6, 0.03, 0.16, cos((i * PI) / 2) * 1.35, 0, sin((i * PI) / 2) * 1.35, {
        r: [0, (-i * PI) / 2, 0],
        b: 0,
      });
    m.cyl('#8f96a0', 0.09, 0.09, 0.3, 0, -0.1, 0, { id: 17, n: 8 });
  });
  def('fort', 2, (m) => m.bake('fort'));
  for (const n of ['gatebr', 'twin', 'ferrisW', 'ferrisS', 'stadium']) def('d_' + n, 4, (m) => m.bake(n));
}

// ---- how each craft is posed and what moves on it ----
function aimLocal(e) {
  const a = atan2(P.l - e.l, max(0.5, e.f - P.f));
  const v = clamp(a, -1.25, 1.25);
  e.am = damp(e.am ?? 0, v * cos(view.th), 5, 1 / 60);
  e.ap = damp(e.ap ?? 0, -v * sin(view.th), 5, 1 / 60);
  return e.am;
}
const lost = (e, b) => (e.br || 0) & b;
const CRAFT = {
  dart(e, s, T, fl) {
    const roll =
      clamp(e.vl * 0.1, -1.2, 1.2) +
      (e.path === 'swoop' || e.path === 'side'
        ? TAU * smooth(1, 1.7, e.a + e.seed * 0.6)
        : e.path === 'sine'
          ? 0.5 * sin(e.a * 3)
          : 0);
    const sw = clamp((abs(e.vf) + abs(e.vl) - 7) * 0.09, 0, 0.75);
    poseF('dart', e, roll, s, T, fl);
    const M = saveM();
    attach(M, 'dartWR', 0.2, 0, 0.12, 0, -sw, 0.12 * sin(e.a * 7), 1, T, fl);
    attach(M, 'dartWL', -0.2, 0, 0.12, 0, sw, -0.12 * sin(e.a * 7), 1, T, fl);
    flame(M, 0, 0.02, 1.5, 0.62);
  },
  delta(e, s, T, fl) {
    const roll = clamp(e.vl * 0.11, -1.3, 1.3) + (e.path === 'swoop' ? TAU * smooth(1.2, 2, e.a) : 0.35 * sin(e.a * 2.2 + e.i));
    poseF('delta', e, roll, s, T, fl);
    const M = saveM(),
      q = 0.6 * sin(e.a * 4) + clamp(e.vl * 0.06, -0.5, 0.5);
    attach(M, 'flapR', 0.7, 0.02, 0.98, q, 0, 0, 1, T, fl);
    attach(M, 'flapL', -0.7, 0.02, 0.98, -q, 0, 0, 1, T, fl);
    attach(M, 'flapR', 0.3, 0.06, -0.95, -q * 0.6, 0.2, 0.1, 0.6, T, fl);
    attach(M, 'flapL', -0.3, 0.06, -0.95, q * 0.6, -0.2, -0.1, 0.6, T, fl);
    for (const x of [-0.42, 0.42]) flame(M, x, 0.04, 1.4, 0.55);
  },
  drone(e, s, T, fl) {
    W3(e.f, e.l, e.h);
    drawE(
      'drone',
      wx,
      wy,
      wz,
      view.th * 0.6 + 0.55 * sin(e.a * 1.7 + e.seed * 6),
      -e.a * 2.2,
      0.55 * cos(e.a * 1.3 + e.seed * 4),
      s,
      T,
      fl,
    );
    const M = saveM();
    attach(M, 'droneR', 0, 0.12 * sin(e.a * 5), 0, 0.25 * sin(e.a * 3), e.a * 6.5, 0, 1, T, fl);
  },
  gun(e, s, T, fl) {
    const en = e.en ? 1 - clamp((e.en.t - e.en.w) / e.en.T) : 0,
      y = clamp((P.l - e.l) * 0.05, -0.55, 0.55) + 0.45 * sin(e.a * 0.8 + e.i * 2);
    poseF('gunB', e, clamp(e.vl * 0.13, -0.8, 0.8) + 0.28 * sin(e.a * 1.5 + e.i), s, T, fl, [
      -1,
      y,
      0.28 * sin(e.a * 1.1) + en * 0.5,
    ]);
    const M = saveM(),
      a = aimLocal(e) - y * 0.8,
      tl = -1.25 * en - 0.35 * sin(e.a * 1.3);
    for (const [x, b, g] of [
      [1.5, 1, 4],
      [-1.5, 2, 8],
    ]) {
      if (!lost(e, b)) {
        attach(M, 'gunN', x, 0.12, 0.1, tl, 0, 0, 1, T, fl);
        flame(LM, 0, 0, 2.2, 1.1);
      }
      if (!lost(e, g))
        attach(M, 'gunG', x * 1.47, -0.12, -0.45 + (e.bn > 0 ? 0.18 * sin(gm.time * 70) : 0), e.ap, a, 0, 1, T, fl);
    }
    e.M = M;
  },
  bomber(e, s, T, fl) {
    const en = e.en ? 1 - clamp((e.en.t - e.en.w) / e.en.T) : 0,
      y = clamp((P.l - e.l) * 0.03, -0.3, 0.3) + 0.3 * sin(e.a * 0.55);
    poseF(capitalHull(true), e, clamp(e.vl * 0.1, -0.5, 0.5) + 0.32 * sin(e.a * 0.8), s, T, fl, [-1, y, 0.2 * sin(e.a * 0.7) + en * 0.4]);
    const M = saveM(),
      a = aimLocal(e) - y;
    [
      [3.3, 1],
      [-3.3, 2],
      [2, 4],
      [-2, 8],
    ].forEach(([x, b], i) => {
      if (!lost(e, b)) {
        attach(M, 'bomN', x, 0.16, 0.7, -1.2 * en - 0.22 * sin(e.a * 1.2 + i), 0, 0, 1, T, fl);
        flame(LM, 0, 0, 2.6, 1.5);
      }
    });
    if (!lost(e, 16)) attach(M, 'bTurH', 0, 1.5, 0.2, e.ap, a, 0, 0.62, T, fl);
    attach(M, 'bTurH', 0, -0.95, -1.9, PI, -a, 0, 0.45, T, fl);
    const op = 0.15 + 1.35 * smooth(0.7, 0.2, e.ft || 1);
    attach(M, 'bomD', -0.66, -0.92, 0.3, 0, 0, -op, 1, T, fl);
    attach(M, 'bomD', 0.66, -0.92, 0.3, 0, PI, op, 1, T, fl);
    attach(M, 'radar', 0, 1.55, 1.7, 0, e.a * 3, 0, 0.8, T, fl);
    e.M = M;
  },
  frig(e, s, T, fl) {
    const y = 0.35 * sin(e.a * 0.7 + e.seed * 6);
    poseF(capitalHull(false), e, 0.22 * sin(e.a * 0.9 + e.seed * 5) + y * 0.5, s, T, fl, [-1, y, 0.12 * sin(e.a)], 0.15);
    const M = saveM(),
      a = aimLocal(e) - y;
    attach(M, 'bTurH', 0, 0.72, -3.2, 0, lost(e, 1) ? 0.9 : a, 0, 0.4, T, fl);
    if (!lost(e, 2)) attach(M, 'bTurH', 0, 0.76, -1.7, 0, a, 0, 0.44, T, fl);
    attach(M, 'radar', 0, 2.5, 1.75, 0, e.a * 2.6, 0, 1, T, fl);
    for (const x of [-0.5, 0.5]) flame(M, x, -0.1, 5.2, 1.3);
    e.M = M;
  },
  turret(e, s, T, fl) {
    W3(e.f, e.l, e.h);
    const x = wx,
      y = wy,
      z = wz;
    let M;
    if (env.i === 1) {
      drawE('boatG', x, y - 0.15, z, 0.05 * sin(e.a * 2.1), PI + 0.12 * sin(e.a * 0.6), 0.09 * sin(e.a * 1.6), 1, T, fl);
      for (const q of [-1, 1]) {
        RW.line(x + q * 1.3, y + 0.25, z + 3.5, x + q * 4.6, y + 0.2, z - 15, 0.5, 0.75, 0.88, 0.95, 0.17);
        RW.line(x + q * 0.6, y + 0.22, z - 4, x + q * 1.5, y + 0.2, z - 19, 0.9, 0.7, 0.85, 0.92, 0.13);
      }
      for (let i = 0; i < 4; i++)
        S1.add(
          SP.PUFF,
          x + sin(e.a * 9 + i * 2) * 0.7,
          y + 0.4,
          z - 5.5 - i * 2.6,
          1.3 + i * 0.45,
          0.8,
          0.9,
          0.95,
          0.42 - i * 0.08,
          i + e.a,
          i * 0.23,
        );
      M = saveM();
      attach(M, 'bTurB', 0, 1.7, -1.6, 0, 0, 0, 0.72, T, fl);
      attach(M, 'radar', 0, 3.4, 3.1, 0, e.a * 3, 0, 0.8, T, fl);
    } else {
      drawE('bTurB', x, y + 0.25, z, 0, PI, 0, 1.35, T, fl);
      M = saveM();
    }
    const a = aimLocal(e);
    env.i === 1
      ? attach(M, 'bTurH', 0, 1.8, -1.6 + 0.25 * (e.rc || 0), -0.12 + e.ap, a, 0, 0.72, T, fl)
      : attach(M, 'bTurH', 0, 0.0, 0.3 * (e.rc || 0), -0.15 + e.ap, a, 0, 1, T, fl);
  },
  serpH(e, s, T, fl) {
    trooper(e, s * 1.25, T === WHITE ? [1.5, 0.95, 0.8] : T, fl, 0);
  },
  serpB(e, s, T, fl) {
    trooper(e, s, T, fl, e.i);
  },
  idol(e, s, T, fl) {
    W3(e.f, e.l, e.h);
    drawE(
      'idol',
      wx,
      wy,
      wz,
      -0.8 * cos(view.th) ** 2 + 0.35 * sin(e.a * 1.2),
      PI + 0.6 * sin(e.a * 0.9) + 0.5 * sin(view.th),
      0.4 * sin(e.a * 1.5),
      s,
      T,
      fl,
    );
    const M = saveM(),
      j = 0.12 + 0.22 * max(0, sin(e.a * 3));
    attach(M, 'idolJ', 0, -1.02 - j, -0.5, 0, 0, 0, 1, T, fl);
    if (!lost(e, 1)) attach(M, 'idolAR', 1.15 + 0.15 * sin(e.a * 2), 0.2, -0.2, -0.9 + 0.9 * sin(e.a * 2.2), 0, 0.3, 1, T, fl);
    if (!lost(e, 2)) attach(M, 'idolAL', -1.15 - 0.15 * sin(e.a * 2), 0.2, -0.2, -0.9 - 0.9 * sin(e.a * 2.2), 0, -0.3, 1, T, fl);
    e.M = M;
  },
  jelly(e, s, T, fl) {
    const q = sin(e.a * 3.4 + e.seed * 6);
    W3(e.f, e.l, e.h);
    const c = cos(view.th),
      k = sin(view.th);
    drawJelly(
      wx,
      wy,
      wz,
      -0.9 * c + 0.4 * sin(e.a * 1.1),
      e.a * 0.5,
      0.5 * sin(e.a * 0.9 + e.seed * 3),
      [s * (1 + 0.16 * q), s * (1 - 0.2 * q), s * (1 + 0.16 * q)],
      T,
      fl,
    );
  },
};
// the belly always faces the ground: seen from the side a craft shows its flank, seen from above its back
// a flying humanoid: prone when seen from above, upright from the side; legs trail, rifles track the player
function trooper(e, s, T, fl, n) {
  const q = sin(view.th),
    b = sin(e.a * 2.3 - n * 0.7),
    push = clamp(-e.vf * 0.05, -0.4, 0.5),
    a = aimLocal(e);
  W3(e.f, e.l, e.h);
  drawE(
    'mechB',
    wx,
    wy - 0.5 * s,
    wz,
    lerp(0.95, 0.3, q) + push * 0.4 + 0.08 * b,
    PI + a * 0.35,
    clamp(e.vl * 0.06, -0.7, 0.7) * (1 - q * 0.6) + 0.1 * b,
    s,
    T,
    fl,
  );
  const M = saveM();
  attach(M, 'mechH', 0, 1.24, -0.04, -lerp(0.55, 0.15, q) + e.ap * 0.4, a * 0.5, 0, 1, T, fl);
  for (const k of [-1, 1]) {
    const S = k > 0 ? 'R' : 'L',
      lift = 0.35 + 0.12 * sin(e.a * 1.7 + k + n) + e.ap * 0.5;
    if (!lost(e, k > 0 ? 1 : 2)) {
      attach(M, 'mechA' + S, k * 0.6, 0.98, 0, lift, a * 0.3, k * 0.22, 1, T, fl);
      attach(saveM(), 'mechF' + S, k * 0.12, -0.6, 0, 0.95 - lift * 0.3, a * 0.4, 0, 1, T, fl);
      if (e.rc > 0.5) flame(LM, 0, -0.67, -1.6, 0.8, [1.6, 0.9, 0.4]);
    }
    const swing = -0.35 - push + 0.22 * sin(e.a * 2.1 + k * 1.3 + n);
    attach(M, 'mechT' + S, k * 0.2, -0.08, 0, swing + (k > 0 ? 0.35 : 0), 0, k * 0.1, 1, T, fl);
    attach(saveM(), 'mechS', k * 0.04, -0.72, 0, -0.55 - 0.25 * sin(e.a * 2.1 + k * 1.3 + n + 0.8), 0, 0, 1, T, fl);
    flame(LM, 0, -0.95, 0.3, 0.5);
    flame(M, k * 0.27, 0.2, 0.72, 0.95 + 0.3 * push);
  }
  e.M = M;
}
function poseF(n, e, roll, s, T, fl, d) {
  if (e.en && e.en.dir) d = e.en.dir;
  const c = cos(view.th),
    q = sin(view.th),
    vl = d ? d[1] : e.vl,
    vh = d ? d[2] : (e.vh || 0) * 0.8;
  let vf = d ? d[0] : e.vf - 0.01;
  const lim = abs(vl) * 1.1 * q;
  if (abs(vf) < lim) vf = vf > 0 ? lim : -lim;
  W3(e.f, e.l, e.h);
  drawDir(
    n,
    wx,
    wy,
    wz,
    vl * c + vh * q,
    -vl * q + vh * c,
    -vf,
    0,
    1,
    0,
    roll * (0.4 + 0.6 * c) + ((e.en && e.en.roll) || 0),
    s,
    T,
    fl,
    1,
    1,
    e.str || 1,
  );
}
// soft contact shadow so that height above the ground can be read
function cshadow(f, l, h, r) {
  if (view.th > 0.7 || env.i === 4 || view.tilt > 1.2) return;
  W3(f, l, h);
  const g = groundAt(wx, wz);
  const d = wy - g;
  if (d > 0.8 && d < 30)
    S1.add(SP.PUFF, wx + d * 0.12, g + 0.35, wz + d * 0.06, r * (1.05 + d * 0.02), 0, 0.005, 0.02, 0.55 * (1 - d / 34), 0, 0.31);
}
function drawCraft(e) {
  const s = e.s * (e.scl || 1),
    T = e.deep && !e.gnd ? DEEP : WHITE;
  DMG = e.en && e.en.tele !== undefined ? 2 + e.en.tele : DMGK(e);
  CRAFT[e.k](e, s, T, e.fl);
  DMG = 0;
  if (e.en && (e.en.inside || e.en.tele !== undefined)) return;
  if (!e.gnd && !e.boss) cshadow(e.f, e.l, e.h, e.r);
}
