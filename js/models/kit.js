// ===== models: everything is built here from lofted skins, aerofoils, bevelled boxes and fittings =====
// colour alpha = material: 0-1 painted armour (value = glow), 2 windowed wall, 3 ashlar, 4 crystal, 5 conifer card, 6 leaf card,
// 7 curtain wall, 8 dark glass, 9 machinery, 10 concrete, 11 carved relief, 12 rock, 13 bark, 14 alien tissue, 15 deck plate, 16 roofing, 17 polished metal
const _BC = [];
for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) _BC.push([x, y, z]);
const MATID = { e9: 1, 0: 0 };
class Mk {
  constructor() {
    this.P = [];
    this.N = [];
    this.C = [];
    this.bk = []; // baked parts
  }
  add(g, col, id = 0, x = 0, y = 0, z = 0, o = {}) {
    g = g.index ? g.toNonIndexed() : g;
    const c = hex(col),
      r = o.r || [0, 0, 0],
      s = o.s || [1, 1, 1];
    const go = (mx) => {
      const m = new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), V3(...s));
      if (mx) m.premultiply(new THREE.Matrix4().makeScale(-1, 1, 1));
      const h = g.clone().applyMatrix4(m),
        p = h.attributes.position,
        flip = m.determinant() < 0;
      if (!o.sm) h.computeVertexNormals();
      const n = h.attributes.normal,
        k = flip && !o.sm ? -1 : 1;
      for (let i = 0; i < p.count; i += 3)
        for (const j of flip ? [0, 2, 1] : [0, 1, 2]) {
          this.P.push(p.getX(i + j), p.getY(i + j), p.getZ(i + j));
          this.N.push(n.getX(i + j) * k, n.getY(i + j) * k, n.getZ(i + j) * k);
          this.C.push(...c, id);
        }
    };
    go(false);
    if (o.mir) go(true);
    return this;
  }
  // bevelled box. o.f=[sx,sy] scales the front (-z) face, o.t=[sx,sz] the top, o.fs shifts the front face, o.b bevel size
  box(col, w, h, d, x = 0, y = 0, z = 0, o = {}) {
    const mn = min(w, h, d),
      b = o.b !== undefined ? o.b : mn < 0.14 ? 0 : min(0.14, mn * 0.16);
    const warp = (X, Y, Z) => {
      const f = Z < 0,
        t = Y > 0;
      if (f && o.f) {
        X *= o.f[0];
        Y *= o.f[1];
      }
      if (f && o.fs) {
        X += o.fs[0];
        Y += o.fs[1];
      }
      if (t && o.t) {
        X *= o.t[0];
        Z *= o.t[1];
      }
      return [X, Y, Z];
    };
    if (!b) {
      const g = new THREE.BoxGeometry(w, h, d),
        p = g.attributes.position;
      for (let i = 0; i < p.count; i++) p.setXYZ(i, ...warp(p.getX(i), p.getY(i), p.getZ(i)));
      return this.add(g, col, o.id || 0, x, y, z, o);
    }
    const H = [w / 2, h / 2, d / 2],
      raw = {},
      pos = {},
      nor = {};
    for (const c of _BC)
      for (let k = 0; k < 3; k++) {
        const v = c.map((s, i) => s * (H[i] - (i === k ? 0 : b)));
        const q = c.join() + k;
        raw[q] = v;
        pos[q] = warp(...v);
      }
    const F = [];
    for (let k = 0; k < 3; k++)
      for (const s of [-1, 1]) {
        const u = (k + 1) % 3,
          v = (k + 2) % 3,
          mk = (a, b2) => {
            const c = [0, 0, 0];
            c[k] = s;
            c[u] = a;
            c[v] = b2;
            return c.join() + k;
          };
        const f = [mk(-1, -1), mk(1, -1), mk(1, 1), mk(-1, 1)];
        F.push(f);
        const A = V3(...pos[f[0]]),
          n = V3(...pos[f[1]])
            .sub(A)
            .cross(V3(...pos[f[2]]).sub(A))
            .normalize()
            .multiplyScalar(s);
        f.forEach((q) => (nor[q] = n));
      }
    for (let k = 0; k < 3; k++) {
      const u = (k + 1) % 3,
        v = (k + 2) % 3;
      for (const a of [-1, 1])
        for (const c2 of [-1, 1]) {
          const q = (e, ax) => {
            const c = [0, 0, 0];
            c[k] = e;
            c[u] = a;
            c[v] = c2;
            return c.join() + ax;
          };
          F.push([q(-1, u), q(1, u), q(1, v), q(-1, v)]);
        }
    }
    for (const c of _BC) F.push([0, 1, 2].map((k) => c.join() + k));
    const P = [],
      N = [];
    for (const f of F) {
      const A = V3(...raw[f[0]]),
        n = V3(...raw[f[1]])
          .sub(A)
          .cross(V3(...raw[f[2]]).sub(A)),
        ce = f.reduce((a, q) => a.add(V3(...raw[q])), V3());
      const fl = n.dot(ce) < 0;
      for (let i = 1; i < f.length - 1; i++)
        for (const q of fl ? [f[0], f[i + 1], f[i]] : [f[0], f[i], f[i + 1]]) {
          P.push(...pos[q]);
          const m = nor[q];
          N.push(m.x, m.y, m.z);
        }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    return this.add(g, col, o.id || 0, x, y, z, { ...o, sm: true });
  }
  cyl(col, r1, r2, h, x = 0, y = 0, z = 0, o = {}) {
    return this.add(new THREE.CylinderGeometry(r1, r2, h, o.n || 12, 1, !!o.open), col, o.id || 0, x, y, z, {
      sm: (o.n || 12) > 8,
      ...o,
    });
  }
  tube(col, r1, r2, h, x = 0, y = 0, z = 0, o = {}) {
    return this.cyl(col, r1, r2, h, x, y, z, { ...o, r: [-PI / 2, 0, 0] });
  }
  sph(col, r, x = 0, y = 0, z = 0, o = {}) {
    return this.add(new THREE.SphereGeometry(r, o.n || 18, o.m || 12), col, o.id || 0, x, y, z, { sm: true, ...o });
  }
  dome(col, r, x = 0, y = 0, z = 0, o = {}) {
    return this.add(new THREE.SphereGeometry(r, o.n || 20, o.m || 8, 0, TAU, 0, o.a || PI / 2), col, o.id || 0, x, y, z, {
      sm: true,
      ...o,
    });
  }
  ico(col, r, x = 0, y = 0, z = 0, o = {}) {
    return this.add(new THREE.IcosahedronGeometry(r, o.d || 0), col, o.id || 0, x, y, z, o);
  }
  oct(col, r, x = 0, y = 0, z = 0, o = {}) {
    return this.add(new THREE.OctahedronGeometry(r), col, o.id || 0, x, y, z, o);
  }
  tor(col, r, w, x = 0, y = 0, z = 0, o = {}) {
    return this.add(new THREE.TorusGeometry(r, w, o.m || 10, o.n || 32, o.arc || TAU), col, o.id || 0, x, y, z, {
      sm: true,
      ...o,
    });
  }
  // surface of revolution: profile [[radius,y],...]
  lathe(col, pr, x = 0, y = 0, z = 0, o = {}) {
    return this.add(
      new THREE.LatheGeometry(
        pr.map((p) => new THREE.Vector2(p[0], p[1])),
        o.n || 16,
      ),
      col,
      o.id || 0,
      x,
      y,
      z,
      { sm: true, ...o },
    );
  }
  // smooth skin through rings of points
  skin(col, rings, o = {}) {
    const n = rings[0].length,
      P = [],
      I = [],
      cl = o.open ? 0 : 1;
    for (const r of rings) for (const p of r) P.push(...p);
    for (let i = 0; i < rings.length - 1; i++)
      for (let j = 0; j < n - 1 + cl; j++) {
        const a = i * n + j,
          b = i * n + ((j + 1) % n),
          c = a + n,
          d = b + n;
        o.flip ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setIndex(I);
    g.computeVertexNormals();
    this.add(g, col, o.id || 0, 0, 0, 0, { sm: true, mir: o.mir });
    if (o.cap) {
      for (const e of [0, 1]) {
        const r = rings[e ? rings.length - 1 : 0],
          c = r.reduce((a, p) => a.map((v, i) => v + p[i] / n), [0, 0, 0]),
          Q = [];
        for (let j = 0; j < n; j++) {
          const a = r[j],
            b = r[(j + 1) % n];
          (e ? 1 : 0) ^ (o.flip ? 1 : 0) ? Q.push(...c, ...a, ...b) : Q.push(...c, ...b, ...a);
        }
        const h = new THREE.BufferGeometry();
        h.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3));
        this.add(h, o.capc || col, o.capid ?? o.id ?? 0, 0, 0, 0, { mir: o.mir });
      }
    }
    return this;
  }
  // body lofted along z: sections [z, halfwidth, halfheight, y, x, squareness, bottom ratio]
  loft(col, se, o = {}) {
    const n = o.n || 20;
    return this.skin(
      col,
      se.map(([z, w, h, y = 0, x = 0, q = 2.4, bt = 1]) =>
        Array.from({ length: n }, (_, j) => {
          const a = (j / n) * TAU,
            c = cos(a),
            s = sin(a),
            e = 2 / q;
          const yy = sign(s) * abs(s) ** e * h;
          return [x + sign(c) * abs(c) ** e * w, y + (yy < 0 ? yy * bt : yy), z];
        }),
      ),
      { cap: true, ...o },
    );
  }
  // aerofoil surface from root to tip: stations [x,y,zLead,chord,thick]
  foil(col, st, o = {}) {
    const pr = [0, 0.04, 0.14, 0.34, 0.62, 0.86, 1],
      th = [0, 0.45, 0.85, 1, 0.72, 0.3, 0.03];
    for (const s of [1, -1])
      this.skin(
        col,
        st.map(([x, y, z, c, t]) => pr.map((p, i) => [x, y + s * th[i] * t * (s > 0 ? 0.6 : 0.4), z + p * c])),
        { open: true, flip: s < 0, mir: o.mir, id: o.id },
      );
    const e = st[st.length - 1],
      R = [];
    for (const s of [1, -1]) pr.forEach((p, i) => R.push([e[0], e[1] + s * th[i] * e[4] * (s > 0 ? 0.6 : 0.4), e[2] + p * e[3]]));
    const Q = [];
    for (let i = 0; i < pr.length - 1; i++) {
      const a = R[i],
        b = R[i + 1],
        c = R[i + pr.length],
        d = R[i + 1 + pr.length];
      Q.push(...a, ...b, ...c, ...b, ...d, ...c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3));
    this.add(g, col, o.id || 0, 0, 0, 0, { mir: o.mir });
    return this;
  }
  // canted fin: an aerofoil rolled about z
  fin(col, st, x, y, z, roll, o = {}) {
    const m = new Mk();
    m.foil(col, st, { id: o.id });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(m.P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(m.N, 3));
    return this.add(g, col, o.id || 0, x, y, z, { sm: true, r: [0, 0, roll], mir: o.mir });
  }
  plate(col, pts, th, x = 0, y = 0, z = 0, o = {}) {
    const s = new THREE.Shape();
    pts.forEach((p, i) => (i ? s.lineTo(p[0], -p[1]) : s.moveTo(p[0], -p[1])));
    const bv = o.bv ?? min(0.05, th * 0.25);
    const g = new THREE.ExtrudeGeometry(s, {
      depth: max(0.01, th - bv * 2),
      bevelEnabled: bv > 0,
      bevelThickness: bv,
      bevelSize: bv,
      bevelSegments: 1,
    });
    g.translate(0, 0, -(th - bv * 2) / 2);
    g.rotateX(-PI / 2);
    return this.add(g, col, o.id || 0, x, y, z, o);
  }
  // straight pipe between two points
  pipe(col, a, b, r, o = {}) {
    const A = V3(...a),
      B = V3(...b),
      d = B.clone().sub(A),
      L = d.length();
    const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize()));
    const c = A.add(B).multiplyScalar(0.5);
    return this.cyl(col, r, o.r2 || r, L, c.x, c.y, c.z, { n: 9, id: 17, ...o, r: [e.x, e.y, e.z] });
  }
  // engine: casing, petals and a glowing throat
  noz(r, x, y, z, o = {}) {
    const c = o.c || cGr,
      L = o.l || r * 1.5;
    this.tube(c, r * 1.02, r * 0.98, L * 0.7, x, y, z, { id: 0, mir: o.mir, n: 16 });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      this.box('#7b828c', r * 0.46, r * 0.1, L * 0.75, x + cos(a) * r * 0.92, y + sin(a) * r * 0.92, z + L * 0.6, {
        id: 17,
        b: 0,
        mir: o.mir,
        r: [0, 0, a + PI / 2],
      });
    }
    this.tor('#8f96a0', r * 0.95, r * 0.09, x, y, z + L * 0.3, { id: 17, mir: o.mir, n: 18, m: 6 })
      .tube(cDk, r * 0.8, r * 0.8, 0.05, x, y, z + L * 0.45, { id: 9, mir: o.mir })
      .tube(o.g || '#ff9a5c', r * 0.62, r * 0.45, 0.05, x, y, z + L * 0.5, { id: 1, mir: o.mir })
      .tor(o.g || '#ff9a5c', r * 0.72, r * 0.05, x, y, z + L * 0.72, { id: 0.7, mir: o.mir, n: 16, m: 5 });
    return this;
  }
  // small fittings scattered over a flat area: vents, tanks, conduits, hatches, aerials
  greeble(col, n, w, d, y, hh, seed, x = 0, z = 0, o = {}) {
    const R = rng(seed);
    for (let i = 0; i < n; i++) {
      const X = x + (R() - 0.5) * w,
        Z = z + (R() - 0.5) * d,
        k = R(),
        a = 0.28 + R() * 0.9,
        b = 0.3 + R() * 1.1,
        h = hh * (0.35 + R() * 0.8);
      if (k < 0.3)
        this.box(col, a, h, b, X, y + h * 0.2, Z, { t: [0.86, 0.9] }).box(col, a * 0.55, h * 0.5, b * 0.55, X, y + h * 0.75, Z, {
          id: 9,
        });
      else if (k < 0.44) {
        this.tube(col, h * 0.42, h * 0.42, b * 1.2, X, y + h * 0.3, Z, { n: 10 })
          .tor('#8f96a0', h * 0.43, 0.03, X, y + h * 0.3, Z - b * 0.3, { id: 17, n: 10, m: 4 })
          .tor('#8f96a0', h * 0.43, 0.03, X, y + h * 0.3, Z + b * 0.3, { id: 17, n: 10, m: 4 });
      } else if (k < 0.56)
        this.dome(col, h * 0.55, X, y, Z, { n: 10, m: 4 }).cyl('#8f96a0', h * 0.6, h * 0.62, 0.06, X, y + 0.02, Z, {
          id: 17,
          n: 10,
        });
      else if (k < 0.7) {
        this.box(cDk, a, h * 0.5, b, X, y + h * 0.12, Z, { id: 9 });
        for (let j = 0; j < 4; j++)
          this.box(col, a * 0.94, h * 0.12, b * 0.12, X, y + h * 0.42, Z + (j - 1.5) * b * 0.24, { b: 0, r: [-0.5, 0, 0] });
      } else if (k < 0.82)
        this.pipe('#6f7681', [X - a, y + h * 0.2, Z], [X + a, y + h * 0.2, Z], 0.05)
          .pipe('#6f7681', [X - a, y + h * 0.2, Z + 0.14], [X + a, y + h * 0.2, Z + 0.14], 0.035)
          .box(col, 0.16, h * 0.5, 0.34, X, y + h * 0.15, Z + 0.07);
      else if (k < 0.9)
        this.cyl('#8f96a0', 0.02, 0.035, h * 2.4, X, y + h * 1.2, Z, { id: 17, n: 5 }).box(
          col,
          0.2,
          h * 0.4,
          0.2,
          X,
          y + h * 0.1,
          Z,
        );
      else this.box(o.lit || col, a * 0.5, h * 0.3, b * 0.18, X, y + h * 0.2, Z, { id: o.lit ? 0.8 : 9, b: 0 });
    }
    return this;
  }
  card(id, c, u, v, n, sh) {
    const q = [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ].map(([a, b]) => [
      [
        c[0] + u[0] * (a - 0.5) + v[0] * (b - 0.5),
        c[1] + u[1] * (a - 0.5) + v[1] * (b - 0.5),
        c[2] + u[2] * (a - 0.5) + v[2] * (b - 0.5),
      ],
      a,
      b,
    ]);
    for (const f of [
      [0, 1, 2, 0, 2, 3],
      [0, 2, 1, 0, 3, 2],
    ])
      for (const i of f) {
        this.P.push(...q[i][0]);
        this.N.push(...n);
        this.C.push(0.02 + q[i][1] * 0.96, 0.02 + q[i][2] * 0.96, sh, id);
      }
    return this;
  }
  // a mesh modelled in sculta (tools/models)
  bake(n, o = {}) {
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
    this.bk.push([P, N, C]);
    return this;
  }
  geo() {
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
  }
}
const models = {},
  caps = {};
const def = (n, cap, f) => {
  const m = new Mk();
  f(m);
  models[n] = m.geo();
  caps[n] = cap;
};
const cTeal = '#0f8698',
  cWhite = '#b9c3c9',
  cOr = '#f07a1c',
  cGr = '#59626c',
  cDk = '#1c2127',
  cRed = '#7d1f2b',
  cEn = '#565b6b',
  cEnD = '#33374a',
  cPk = '#ff3d7f',
  cGold = '#96692a',
  ORG = '#ff9a5c';
// rough closed surface with smooth normals
function blob(d, fn) {
  const g = new THREE.IcosahedronGeometry(1, d),
    p = g.attributes.position,
    n = new Float32Array(p.count * 3),
    v = V3(),
    t = V3(),
    b = V3(),
    f = (q) => q.clone().normalize().multiplyScalar(fn(q.clone().normalize()));
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    t.set(abs(v.y) > 0.9 ? 1 : 0, abs(v.y) > 0.9 ? 0 : 1, 0)
      .cross(v)
      .normalize();
    b.copy(v).cross(t);
    const A = f(v),
      B = f(v.clone().addScaledVector(t, 0.04)).sub(A),
      C = f(v.clone().addScaledVector(b, 0.04)).sub(A);
    const N = B.cross(C).normalize();
    if (N.dot(v) < 0) N.negate();
    p.setXYZ(i, A.x, A.y, A.z);
    n.set([N.x, N.y, N.z], i * 3);
  }
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  return g;
}
const bumpy = (s) => (v) =>
  1 +
  0.2 * sin(v.x * 3.1 + s) * cos(v.y * 2.7 + s * 2) +
  0.13 * sin(v.z * 5.3 + v.x * 2 + s) +
  0.06 * sin(v.y * 11 + v.z * 7 + s * 3) +
  0.04 * cos(v.x * 17 + v.y * 9) -
  0.16 * max(0, 1 - v.distanceTo(V3(0.6, 0.5, 0.62)) * 2.2) -
  0.2 * max(0, 1 - v.distanceTo(V3(-0.7, 0.2, 0.68)) * 1.9) -
  0.12 * max(0, 1 - v.distanceTo(V3(0.1, -0.9, -0.4)) * 2.4);
function buildModels() {
  // --- the player craft
  def('ship', 6, HULLS.ship);
  def('option', 10, (m) => {
    m.sph('#ffb45e', 0.2, 0, 0, 0, { id: 1 })
      .lathe(
        cTeal,
        [
          [0.3, -0.1],
          [0.4, -0.12],
          [0.44, 0],
          [0.4, 0.12],
          [0.3, 0.1],
        ],
        0,
        0,
        0,
        { n: 20 },
      )
      .tor('#c9ced4', 0.36, 0.03, 0, 0, 0, { id: 17, n: 20 });
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2;
      m.box(cWhite, 0.16, 0.12, 0.3, cos(a) * 0.44, 0, sin(a) * 0.44, { r: [0, -a, 0], f: [0.6, 0.6] }).box(
        cOr,
        0.05,
        0.14,
        0.1,
        cos(a) * 0.5,
        0,
        sin(a) * 0.5,
        { r: [0, -a, 0], b: 0 },
      );
    }
    m.cyl('#c9ced4', 0.05, 0.05, 0.62, 0, 0, 0, { id: 17 });
  });
  def('wing', 10, HULLS.wing);
  // --- small enemies: grey-violet hulls, red markings, single eye
  const eye = (m, x, y, z, r, o = {}) =>
    m
      .sph(cPk, r, x, y, z, { id: 0.9, n: 12, m: 8, ...o })
      .tor('#7b828c', r * 1.25, r * 0.22, x, y, z, { id: 17, n: 16, m: 6, ...o });

  def('delta', 40, (m) => {
    m.foil(
      cEn,
      [
        [0, 0.02, -1.65, 2.7, 0.62],
        [0.45, 0.02, -1.05, 2.05, 0.44],
        [1.2, 0, 0.0, 1.05, 0.16],
        [2, -0.04, 0.75, 0.42, 0.05],
      ],
      { mir: true },
    )
      .foil(
        cRed,
        [
          [1.3, 0, 0.12, 0.93, 0.17],
          [1.62, -0.02, 0.4, 0.72, 0.12],
        ],
        { mir: true },
      )
      .loft(
        cEnD,
        [
          [-1, 0.1, 0.06, 0.28],
          [-0.2, 0.3, 0.2, 0.32],
          [0.9, 0.22, 0.12, 0.22],
        ],
        { n: 12 },
      )
      .loft(
        '#1a1f2c',
        [
          [-0.95, 0.05, 0.03, 0.35],
          [-0.6, 0.12, 0.09, 0.42],
          [-0.15, 0.08, 0.06, 0.48],
        ],
        { id: 8, n: 10 },
      )
      .noz(0.17, 0.42, 0.04, 0.98, { mir: true, l: 0.32 })
      .box(cPk, 0.8, 0.03, 0.05, 0.95, 0.17, -0.05, { mir: true, r: [0, -0.72, 0], id: 0.8, b: 0 })
      .greeble(cEnD, 8, 1.2, 1, 0.2, 0.16, 3, 0, 0.5)
      .tube(cGr, 0.04, 0.05, 1, 0.62, -0.1, -1, { mir: true, id: 17 });
  });

  def('mine', 30, (m) => {
    m.sph(cEnD, 0.62)
      .lathe(
        cEn,
        [
          [0.6, -0.12],
          [0.74, -0.06],
          [0.74, 0.06],
          [0.6, 0.12],
        ],
        0,
        0,
        0,
        { n: 20 },
      )
      .tor(cPk, 0.68, 0.03, 0, 0, 0, { id: 0.9 });
    for (const d of [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 1, 0],
      [0, -1, 0],
      [0, 0, 1],
      [0, 0, -1],
      [0.58, 0.58, 0.58],
      [-0.58, 0.58, 0.58],
      [0.58, -0.58, 0.58],
      [0.58, 0.58, -0.58],
      [-0.58, -0.58, 0.58],
      [-0.58, 0.58, -0.58],
      [0.58, -0.58, -0.58],
      [-0.58, -0.58, -0.58],
    ])
      m.pipe(
        '#8f96a0',
        d.map((v) => v * 0.55),
        d.map((v) => v * 1.02),
        0.09,
        { r2: 0.05 },
      ).sph(cRed, 0.09, d[0] * 1.02, d[1] * 1.02, d[2] * 1.02, { n: 8, m: 6 });
  });
  def('idol', 16, (m) => {
    const c = '#9c9480';
    m.box(c, 1.9, 2.5, 1.3, 0, 0, 0, { id: 11, t: [0.85, 0.8] })
      .loft(
        c,
        [
          [-0.95, 0.13, 0.42, -0.05],
          [-0.6, 0.2, 0.5, -0.05],
        ],
        { id: 3, n: 10 },
      )
      .box(c, 1.7, 0.28, 0.34, 0, 0.58, -0.66, { id: 3 })
      .box(c, 0.62, 0.34, 0.24, 0.44, 0.27, -0.62, { mir: true, id: 3 })
      .sph('#37ffe0', 0.15, 0.44, 0.27, -0.74, { mir: true, id: 1, n: 12 })
      .box(c, 1, 0.34, 0.26, 0, -0.72, -0.66, { id: 3 })
      .box('#37ffe0', 0.75, 0.08, 0.05, 0, -0.72, -0.8, { id: 0.7, b: 0 })
      .box(cGold, 2.15, 0.26, 1.6, 0, 1.25, 0, { id: 17 })
      .box(c, 1.6, 0.5, 1.2, 0, 1.6, 0, { id: 11, t: [0.7, 0.7] })
      .box(cGold, 0.5, 0.5, 0.2, 0, 1.55, -0.62, { id: 17 })
      .box(c, 0.36, 1.4, 0.75, 1.1, -0.05, -0.1, { mir: true, id: 11 })
      .tor(cGold, 0.22, 0.06, 1.32, -0.4, -0.1, { mir: true, id: 17, n: 14, r: [0, PI / 2, 0] });
  });
  def('jelly', 30, (m) => {
    m.lathe(
      '#b04dff',
      [
        [0, 0.2],
        [0.55, 0.12],
        [0.8, -0.08],
        [0.92, -0.16],
        [1, -0.05],
        [0.93, 0.25],
        [0.7, 0.62],
        [0.35, 0.86],
        [0.01, 0.92],
      ],
      0,
      0,
      0,
      { id: 4, n: 22 },
    ).sph('#ff9bf0', 0.3, 0, 0.35, 0, { id: 0.9 });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU,
        l = 1.4 + (i % 3) * 0.6;
      m.pipe('#6a35c8', [cos(a) * 0.75, -0.05, sin(a) * 0.75], [cos(a + 0.4) * 0.55, -l, sin(a + 0.4) * 0.55], 0.05, {
        id: 4,
        r2: 0.015,
      });
    }
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU;
      m.pipe('#c78bff', [cos(a) * 0.2, 0.1, sin(a) * 0.2], [cos(a + 0.7) * 0.3, -1.7, sin(a + 0.7) * 0.3], 0.1, {
        id: 14,
        r2: 0.03,
      });
    }
  });
  def('crys', 30, (m) => {
    m.oct('#4affd0', 0.9, 0, 0, 0, { id: 4, s: [0.6, 0.6, 1.7] });
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2 + PI / 4;
      m.oct('#4affd0', 0.42, cos(a) * 0.55, sin(a) * 0.55, 0.35, { id: 4, s: [0.5, 0.5, 1.7] });
    }
    m.oct('#ff4dd0', 0.32, 0, 0, 0, { id: 1 }).lathe(
      '#39405c',
      [
        [0.98, -0.08],
        [1.16, -0.05],
        [1.16, 0.05],
        [0.98, 0.08],
        [0.98, -0.08],
      ],
      0,
      0,
      0,
      { id: 14, n: 6, r: [PI / 2, 0, 0] },
    );
  });
  def('rock', 50, (m) => m.add(blob(6, bumpy(1)), '#8f857c', 12, 0, 0, 0, { sm: true }));

  def('frig', 14, HULLS.frig);
  // Shared spine carries the existing turrets, engines and damage anchors.
  for (const [i, light] of ['#53fff4', '#ff962b', '#fee078', '#ed63ff'].entries()) {
    def('capital' + i, 16, (m) => {
      m.box(cEnD, 1.9, 1.38, 9.6, 0, 0, -0.1, { b: 0.4 })
        .box(cEn, 1.36, 1.9, 2.6, 0, 1.14, 1.6, { b: 0.28 })
        .box(light, 1.39, 0.17, 2.1, 0, 1.63, 1.5, { id: 1 })
        .noz(0.4, 0.5, -0.1, 4.4, { mir: true, l: 0.65 });
      const pair = { mir: true, b: 0.24 },
        glow = { mir: true, id: 1 };
      if (i === 0) {
        // Catamaran
        m.box(cTeal, 5.9, 0.7, 3.2, 0, 0, 0, { b: 0.2 })
          .box(cWhite, 1.25, 1.65, 10.3, 2.55, 0.15, -0.7, pair)
          .box(light, 0.16, 0.3, 8.7, 3.16, 0.1, -0.8, glow);
      } else if (i === 1) {
        // Armoured railgun
        m.box(cEn, 6.3, 1.65, 4.4, 0, 0, 1, { b: 0.48 })
          .box(cOr, 1.1, 1.1, 7.4, 1.7, 0.3, -2.1, pair)
          .pipe(light, [1.7, 0.88, -5.7], [1.7, 0.88, 1], 0.11, glow);
        for (let j = -1; j <= 2; j++) m.box(cDk, 1, 2.1, 0.72, 2.8, 0, j, pair);
      } else if (i === 2) {
        // Solar wings
        m.fin(
          cOr,
          [
            [0, 0, 0, 8, 0.55],
            [2, 0, -1, 6, 0.4],
            [5, 0.55, 2, 1.6, 0.12],
          ],
          0,
          0,
          0,
          0,
          pair,
        )
          .pipe(light, [0, 0.4, -4], [5, 0.7, 1.3], 0.13, glow)
          .dome(light, 0.86, 0, 1, -0.6, { id: 1 });
      } else {
        // Orbital ring
        m.tor(cEn, 3.6, 0.65, 0, 0, 0, { n: 40 })
          .tor(light, 3.65, 0.13, 0, 0.63, 0, { n: 40, id: 1 })
          .box(cDk, 7.6, 0.6, 1, 0, 0, 0)
          .box(cEn, 1.25, 1.4, 4.4, 3.4, 0, 0, pair);
      }
    });
  }
  def('shard', 160, (m) =>
    m
      .plate(
        cEn,
        [
          [-0.4, -0.3],
          [0.1, -0.5],
          [0.45, 0.1],
          [0.1, 0.45],
          [-0.3, 0.3],
        ],
        0.1,
      )
      .box(cEnD, 0.3, 0.2, 0.34, 0.05, 0.08, 0, { id: 9 }),
  );
  def('limb', 60, (m) => {
    m.cyl(cEnD, 0.34, 0.42, 1, 0, 0, 0, { r: [-PI / 2, 0, 0], n: 12 })
      .box(cEn, 0.95, 0.95, 0.34, 0, 0, 0.3)
      .box(cEn, 0.85, 0.85, 0.26, 0, 0, -0.33)
      .box(cRed, 1, 0.42, 0.5, 0, 0.28, 0)
      .tube('#8f96a0', 0.09, 0.09, 0.9, 0.44, -0.25, 0, { id: 17, mir: true })
      .box(cPk, 0.2, 0.05, 0.3, 0, 0.5, 0, { id: 0.7, b: 0 });
  });
  def('tent', 90, (m) => {
    m.cyl('#7a62c8', 0.36, 0.46, 1, 0, 0, 0, { id: 14, r: [-PI / 2, 0, 0], n: 12 })
      .tor('#4a3a86', 0.48, 0.1, 0, 0, 0.3, { id: 14, n: 14, m: 6 })
      .cyl('#9a86e0', 0, 0.12, 0.4, 0, 0.55, 0.2, { id: 14, n: 6, r: [0.5, 0, 0] });
  });
  // --- boss pieces
  def('bCore', 8, (m) => {
    m.sph('#ff4a6a', 0.92, 0, 0, 0, { id: 1, n: 28, m: 18 })
      .tor('#8f96a0', 1.02, 0.09, 0, 0.12, 0, { id: 17, r: [PI / 2, 0, 0], n: 36 })
      .lathe(
        cEn,
        [
          [1.05, -0.5],
          [1.5, -0.45],
          [1.72, -0.1],
          [1.66, 0.2],
          [1.35, 0.34],
          [1.08, 0.22],
          [1.05, -0.5],
        ],
        0,
        0,
        0,
        { n: 32 },
      );
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      m.box(i % 3 ? cEnD : cRed, 0.42, 0.36, 0.36, cos(a) * 1.5, 0.22, sin(a) * 1.5, { r: [0, -a, 0], id: i % 3 ? 9 : 0 });
    }
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2 + PI / 4;
      m.box(cEn, 0.75, 0.42, 0.62, cos(a) * 1.85, 0, sin(a) * 1.85, { r: [0, -a, 0] }).box(
        cPk,
        0.4,
        0.05,
        0.1,
        cos(a) * 1.85,
        0.24,
        sin(a) * 1.85,
        { r: [0, -a, 0], id: 0.8, b: 0 },
      );
    }
  });
  def('b1', 2, HULLS.b1);
  def('rotor', 4, (m) => {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      m.box('#8f96a0', 1.75, 0.05, 0.34, 0.98 * cos(a), 0, 0.98 * sin(a), { id: 17, b: 0, r: [0.3, -a, 0] });
    }
    m.dome(cRed, 0.32, 0, 0, 0, { n: 14 }).cyl(cEnD, 0.3, 0.3, 0.16, 0, -0.06, 0);
  });
  // Two serpents can breach together in the archipelago.
  def('b2B', 32, HULLS.b2B);
  def('levFluke', 2, (m) => {
    m.cyl(cEnD, 0.46, 0.23, 2.5, 0, 0, 0.86, { r: [PI / 2, 0, 0] })
      .pipe('#77ffff', [0, 0.35, 0], [0, 0.22, 2.25], 0.11, { id: 1 })
      .fin(
        cTeal,
        [
          [0, 0, 0, 1.8, 0.24],
          [1.1, 0, 0.32, 1.2, 0.15],
          [2.5, 0.15, 1.95, 0.2, 0.04],
        ],
        0,
        0,
        0.85,
        0.1,
        { mir: true },
      )
      .pipe('#67faff', [0.2, 0.2, 0.4], [2.45, 0.2, 2.78], 0.06, { mir: true, id: 1 })
      .tor('#6fffff', 0.54, 0.09, 0, 0, 1, { id: 1, r: [PI / 2, 0, 0] });
  });
  // The same eight shells run on rails and fold over ROC's wing and engine mounts.
  for (const cab of [false, true])
    def(cab ? 'rocCab' : 'rocCar', cab ? 2 : 6, (m) => {
      m.box(cWhite, 2.2, 2.15, 9.7, 0, 0, 0, { b: 0.33 })
        .box(cEnD, 1.75, 0.55, 10.6, 0, -1.1, 0, { b: 0.12 })
        .box(cOr, 2.26, 0.24, 9.25, 0, -0.28, 0)
        .box(cDk, 1.6, 0.24, 6, 0, 1.08, 0)
        .box('#ff8530', 0.13, 0.08, 5.6, 0.56, 1.22, 0, { mir: true, id: 1 });
      for (let j = -3; j <= 3; j++) m.box('#ffe7ac', 0.09, 0.51, 0.94, 1.1, 0.35, j * 1.25, { mir: true, id: 0.85 });
      for (const z of [-3.5, 3.5]) m.cyl(cDk, 0.44, 0.44, 1.94, 0, -1.16, z, { r: [0, 0, PI / 2], n: 12 });
      if (cab)
        m.box(cDk, 1.92, 0.78, 1, 0, 0.36, -4.72, { b: 0.16 }).box('#bdf8ff', 0.5, 0.24, 0.4, 0.7, -0.26, -4.85, {
          mir: true,
          id: 1,
        });
    });
  def('b3B', 2, HULLS.b3B);

  def('b4F', 2, (m) => {
    // AHAU
    const c = '#a59c86',
      d = '#8f866f';
    m.box(c, 5.6, 7.2, 3.6, 0, 0, 0, { id: 11, t: [0.86, 0.8], b: 0.25 })
      .loft(
        c,
        [
          [-2.9, 0.42, 1.05, -0.15, 0, 3],
          [-2.2, 0.55, 1.35, 0, 0, 3],
          [-1.4, 0.7, 1.5, 0.1, 0, 3],
        ],
        { id: 3, n: 16 },
      )
      .sph(d, 0.34, 0.45, -0.95, -2.45, { mir: true, id: 3 })
      .box(c, 2.1, 0.75, 0.9, 1.35, 1.72, -1.75, { mir: true, id: 3, r: [0, 0, -0.12] })
      .box(d, 1.9, 1, 0.5, 1.35, 0.85, -1.6, { mir: true, id: 3 })
      .sph('#37ffe0', 0.42, 1.35, 0.85, -1.85, { mir: true, id: 1 })
      .tor(cGold, 0.56, 0.1, 1.35, 0.85, -1.92, { mir: true, id: 17, n: 22 });
    m.box(c, 3.1, 0.42, 0.7, 0, -1.75, -1.9, { id: 3 })
      .box(c, 2.9, 0.42, 0.7, 0, -2.65, -1.85, { id: 3 })
      .box('#37ffe0', 2.4, 0.4, 0.2, 0, -2.2, -1.75, { id: 0.5, b: 0 });
    for (let i = 0; i < 5; i++) m.box('#d6cdb4', 0.34, 0.5, 0.24, -0.92 + i * 0.46, -2.15, -1.95, { id: 3 });
    m.box(c, 1.4, 1, 0.5, 1.6, -0.6, -1.75, { mir: true, id: 3, t: [0.7, 1] });
    m.box(cGold, 6.2, 0.7, 4.2, 0, 3.75, 0, { id: 17, b: 0.1 }).box(c, 5.6, 1.2, 3.7, 0, 4.65, 0, { id: 11, b: 0.15 });
    for (let i = 0; i < 7; i++) {
      const x = (i - 3) * 0.82;
      m.plate(
        i % 2 ? cGold : '#2b7f77',
        [
          [-0.32, 0],
          [0.32, 0],
          [0.36, 1.8],
          [0, 2.5 - abs(i - 3) * 0.2],
          [-0.36, 1.8],
        ],
        0.2,
        x,
        5.2,
        -0.8,
        { r: [-PI / 2, 0, 0], id: i % 2 ? 17 : 0 },
      ).sph('#37ffe0', 0.12, x, 6.9 - abs(i - 3) * 0.1, -0.92, { id: 0.9, n: 8, m: 6 });
    }
    m.oct('#ff5ab0', 0.55, 0, 4.1, -2.15, { id: 1 }).tor(cGold, 0.75, 0.12, 0, 4.1, -2.05, { id: 17 });
    m.box(c, 1, 4.6, 1.9, 3.2, -0.4, 0, { mir: true, id: 11 })
      .lathe(
        cGold,
        [
          [0.5, -0.16],
          [0.85, -0.2],
          [0.95, 0],
          [0.85, 0.2],
          [0.5, 0.16],
        ],
        3.55,
        -1.7,
        -0.9,
        { mir: true, id: 17, r: [PI / 2, 0, 0] },
      )
      .lathe(
        '#2b7f77',
        [
          [0, -0.12],
          [0.4, -0.12],
          [0.4, 0.12],
          [0, 0.12],
        ],
        3.55,
        -1.7,
        -0.9,
        { mir: true, r: [PI / 2, 0, 0] },
      );
  });
  def('b4S', 20, (m) => {
    const c = '#9c9480';
    m.box(c, 2.2, 1.5, 1.4, 0, 0, 0, { id: 11, b: 0.12 })
      .box(cGold, 2.32, 0.16, 1.52, 0, 0.72, 0, { id: 17 })
      .box(cGold, 2.32, 0.16, 1.52, 0, -0.72, 0, { id: 17 })
      .box(c, 1.4, 0.24, 1, 0, 0.88, 0, { id: 3 })
      .box(cGold, 1.1, 0.7, 0.1, 0, 0, -0.72, { id: 17 })
      .box('#37ffe0', 0.86, 0.46, 0.1, 0, 0, -0.76, { id: 0.9, b: 0 });
  });
  def('b4H', 4, (m) => {
    const c = '#a59c86';
    m.box(c, 2.5, 1, 2.2, 0, 0, 0.6, { id: 11, b: 0.2 });
    for (let i = 0; i < 4; i++) {
      const x = -0.95 + i * 0.63,
        l = 1 - abs(i - 1.5) * 0.14;
      m.box(c, 0.54, 0.66, 0.95 * l, x, 0.04, -0.9, { id: 3, b: 0.12 })
        .box(c, 0.48, 0.58, 0.8 * l, x, -0.03, -1.75 * l, { id: 3, b: 0.12 })
        .box(cGold, 0.58, 0.12, 0.2, x, 0.3, -1.35 * l, { id: 17 });
    }
    m.box(c, 0.6, 0.62, 1.5, 1.55, 0, -0.1, { id: 3, r: [0, -0.5, 0], b: 0.14 })
      .lathe(
        cGold,
        [
          [1, -0.3],
          [1.3, -0.34],
          [1.4, 0],
          [1.3, 0.34],
          [1, 0.3],
        ],
        0,
        0,
        1.85,
        { id: 17, r: [PI / 2, 0, 0] },
      )
      .cyl('#37ffe0', 0.42, 0.42, 1.12, 0, 0, 0.6, { id: 1 })
      .tor(cGold, 0.56, 0.1, 0, 0.52, 0.6, { id: 17, r: [PI / 2, 0, 0] });
  });
  def('b5', 2, HULLS.b5);
  def('b6', 2, HULLS.b6);
  def('b7', 2, HULLS.b7);
  def('b7S', 14, (m) => {
    m.skin(
      cEn,
      [-0.7, -0.6, 0.6, 0.7].map((y, k) =>
        Array.from({ length: 9 }, (_, j) => {
          const t = (j / 8 - 0.5) * 0.62,
            r = k === 0 || k === 3 ? 4.45 : 4.65;
          return [sin(t) * r, y, -cos(t) * r + 4.55];
        }),
      ),
      { open: true, flip: true },
    )
      .skin(
        cEn,
        [-0.7, 0.7].map((y) =>
          Array.from({ length: 9 }, (_, j) => {
            const t = (j / 8 - 0.5) * 0.62;
            return [sin(t) * 4.1, y, -cos(t) * 4.1 + 4.55];
          }),
        ),
        { open: true },
      )
      .box(cEn, 2.5, 0.12, 0.5, 0, 0.7, 0.2)
      .box(cEn, 2.5, 0.12, 0.5, 0, -0.7, 0.2)
      .box('#7fd4ff', 2, 0.12, 0.05, 0, 0.3, -0.13, { id: 0.9, b: 0 })
      .box('#7fd4ff', 2, 0.12, 0.05, 0, -0.3, -0.13, { id: 0.9, b: 0 })
      .box(cRed, 0.42, 1.5, 0.7, 1.2, 0, 0.12, { mir: true })
      .box(cEnD, 1, 0.5, 0.2, 0, 0, -0.12, { id: 9 });
  });
  def('b8', 2, (m) => {
    // SINGULARITY
    m.add(
      blob(8, (v) => 2.5 + 0.18 * sin(v.x * 9) * sin(v.y * 9) * sin(v.z * 9)),
      '#5a529c',
      14,
      0,
      0,
      0,
      { sm: true },
    )
      .tor('#4affd0', 3.5, 0.09, 0, 0, 0, { r: [PI / 2, 0, 0], id: 0.8, n: 60 })
      .lathe(
        '#39407c',
        [
          [3.1, -0.3],
          [3.6, -0.45],
          [3.85, 0],
          [3.6, 0.4],
          [3.1, 0.3],
        ],
        0,
        0,
        0,
        { id: 14, n: 48 },
      )
      .sph('#ff3da0', 0.95, 0, 1.75, -1.2, { id: 1 })
      .lathe(
        '#6b62b8',
        [
          [0.95, 0],
          [1.3, -0.15],
          [1.5, 0.15],
          [1.15, 0.4],
          [0.98, 0.25],
        ],
        0,
        1.6,
        -1.1,
        { id: 14, n: 28, r: [-0.6, 0, 0] },
      );
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU;
      m.pipe(
        '#6b62b8',
        [cos(a) * 2.2, 0.6, sin(a) * 2.2],
        [cos(a + 0.15) * 4.6, 1.4 + (i % 2) * 0.6, sin(a + 0.15) * 4.6],
        0.22,
        { id: 14, r2: 0.03 },
      );
    }
  });
  // the great ring of the Ark, radius 1: twenty-four plates with light between them, horns outside, teeth inside
  def('ringG', 5, (m) => {
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU,
        C = cos(a),
        S = sin(a),
        r = [0, 0, a + PI / 2],
        q = i % 3 === 0;
      m.box('#4a5190', 0.235, q ? 0.13 : 0.1, q ? 0.17 : 0.12, C, S, 0, { id: 14, r, b: 0.018 })
        .box('#5a62a0', 0.16, 0.03, 0.2, C * 1.05, S * 1.05, 0, { id: 14, r, b: 0.006 })
        .box('#3a4058', 0.12, 0.05, 0.07, C * 0.945, S * 0.945, 0, { id: 8, r, b: 0.008 });
      for (const z of [-1, 1])
        m.box('#4affd0', 0.13, 0.012, 0.008, C, S, z * (q ? 0.087 : 0.062), { id: 0.9, r, b: 0 }).box(
          '#4affd0',
          0.05,
          0.05,
          0.006,
          C,
          S,
          z * (q ? 0.088 : 0.063),
          {
            id: 0.8,
            r,
            b: 0,
          },
        );
      if (q) m.cyl('#7a72c8', 0, 0.035, 0.24, C * 1.17, S * 1.17, 0, { id: 14, r: [0, 0, a - PI / 2], n: 10 });
      if (i % 2) m.cyl('#7a72c8', 0, 0.014, 0.07, C * 0.9, S * 0.9, 0, { id: 14, r: [0, 0, a + PI / 2], n: 7 });
    }
    m.tor('#4affd0', 0.985, 0.012, 0, 0, 0, { id: 0.9, n: 96 })
      .tor('#5a62a0', 1.02, 0.03, 0, 0, 0.05, { id: 14, n: 96 })
      .tor('#5a62a0', 1.02, 0.03, 0, 0, -0.05, { id: 14, n: 96 });
  });
  // the enemy station behind its gate: four slabs round the lock, tanks, spines and a drive block at the far end
  def('fortB', 2, (m) => {
    const c = '#6d6f76',
      d = '#4a4c54',
      R = rng(31);
    m.box(c, 150, 44, 300, -10, 54, -170, { b: 3 })
      .box(c, 170, 40, 300, -10, -46, -170, { b: 3 })
      .box(c, 40, 60, 300, -62, 3, -170, { b: 2 })
      .box(c, 40, 60, 300, 42, 3, -170, { b: 2 });
    m.box(d, 60, 40, 260, -10, 92, -190, { b: 4 }).box(d, 90, 30, 240, -10, -78, -190, { b: 4 });
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++)
        m.cyl('#8a8d94', 13, 13, 56, -10 + s * 100, 12, -70 - i * 64, { id: 10, n: 26, r: [PI / 2, 0, 0] })
          .cyl(d, 4, 4, 34, -10 + s * 80, 12, -70 - i * 64, { n: 12, r: [0, 0, PI / 2] })
          .box('#ff8a3c', 1, 1, 30, -10 + s * 113.4, 12, -70 - i * 64, { id: 0.8, b: 0 });
      m.box(c, 130, 5, 46, -10 + s * 150, -6, -250, { b: 1 }).box('#ff5a2c', 118, 0.8, 1, -10 + s * 150, -6, -226.6, {
        id: 0.9,
        b: 0,
      });
    }
    for (let i = 0; i < 8; i++)
      m.box(d, 156, 5, 5, -10, 74 + (i % 2) * 3, -45 - i * 34, { b: 0 })
        .box(d, 5, 126, 5, -86, 6, -45 - i * 34, { b: 0 })
        .box(d, 5, 126, 5, 66, 6, -45 - i * 34, { b: 0 });
    for (let i = 0; i < 70; i++) {
      const s = R() < 0.5 ? -1 : 1;
      m.box(i % 3 ? c : d, 4 + R() * 12, 2 + R() * 8, 5 + R() * 18, -10 + (R() - 0.5) * 130, s > 0 ? 77 : -67, -40 - R() * 260, {
        b: 0,
      });
    }
    for (let i = 0; i < 90; i++)
      m.box('#ffc27a', 1.6, 0.8, 0.5, -10 + (R() - 0.5) * 140, R() < 0.5 ? 36 + R() * 38 : -64 + R() * 34, -19.6, {
        id: 0.8,
        b: 0,
      });
    for (const x of [-34, 14])
      m.cyl('#8f96a0', 0.6, 1.6, 60, x, 138, -160, { id: 17, n: 8 }).box('#ff4a5c', 2, 2, 2, x, 168, -160, { id: 1, b: 0 });
  });
  // one bay of the lock behind the gate: deck, walls and roof of an opening 56 by 50, running light along the deck
  def('lockR', 14, (m) => {
    const c = '#767a84',
      d = '#4c5058';
    m.box(c, 62, 3, 11, -10, -21.5, 0, { b: 0 })
      .box(c, 62, 3, 11, -10, 29.5, 0, { b: 0 })
      .box(c, 3, 50, 11, -39.5, 3, 0, { b: 0 })
      .box(c, 3, 50, 11, 19.5, 3, 0, { b: 0 });
    m.box(d, 56, 1.8, 2.2, -10, 27.2, 3, { b: 0.2 })
      .box(d, 1.8, 50, 2.2, -37.2, 3, 3, { b: 0.2 })
      .box(d, 1.8, 50, 2.2, 17.2, 3, 3, { b: 0.2 });
    for (const x of [-36.1, 16.1])
      m.box('#ff8a3c', 0.3, 34, 0.5, x, 4, 3, { id: 0.9, b: 0 })
        .box('#9aa0a8', 0.6, 0.6, 11, x, -8, 0, { id: 17, b: 0 })
        .box('#9aa0a8', 0.6, 0.6, 11, x, -11, 0, { id: 17, b: 0 });
    m.box('#ffd7a0', 30, 0.3, 0.7, -10, 26.2, 3, { id: 0.8, b: 0 });
    for (const x of [-18.5, -1.5]) m.box('#ffb45a', 0.4, 0.12, 6, x, -19.9, 0, { id: 0.9, b: 0 });
    m.box(d, 15, 0.3, 10.4, -10, -19.95, 0, { id: 9, b: 0 });
    for (const x of [-30, 10])
      m.box(d, 6, 2.4, 6, x, -18.9, -1, { b: 0.2 }).box('#caa23a', 7, 0.2, 0.5, x, -19.9, 4.4, { id: 0, b: 0 });
  });
  // half of the inner door, seen from the lock; the edge that meets the other half is at x = -14
  def('lockD', 4, (m) => {
    const c = '#83868e';
    m.box(c, 28, 52, 3, 0, 0, -1.5, { b: 0.3 })
      .box('#5a5e66', 24, 14, 1, 0, 15, 0.4, { b: 0.3 })
      .box('#5a5e66', 24, 14, 1, 0, -2, 0.4, { b: 0.3 })
      .box('#5a5e66', 24, 11, 1, 0, -17, 0.4, { b: 0.3 });
    for (let i = 0; i < 13; i++)
      m.box(i % 2 ? '#1b1b1e' : '#d9a01e', 1.6, 4, 0.4, -12.9, -24 + i * 4, 0.3, { id: 0, b: 0 }).box(
        i % 2 ? '#1b1b1e' : '#d9a01e',
        1.6,
        4,
        0.4,
        -12.9,
        -24 + i * 4,
        -3.2,
        { id: 0, b: 0 },
      );
    for (const y of [23, 7, -9.6]) m.box('#ff7a2c', 20, 0.5, 0.4, 1, y, 0.6, { id: 0.9, b: 0 });
    for (const y of [-14, 0, 14]) m.cyl('#a2a7b0', 1.6, 1.6, 10, 8, y, 1.4, { id: 17, n: 16, r: [0, 0, PI / 2] });
  });
  def('b8R', 6, (m) => {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      m.box('#4a5190', 2.1, 0.6, 0.8, cos(a) * 5, 0, sin(a) * 5, { id: 14, r: [0, -a + PI / 2, 0], b: 0.18 })
        .box('#4affd0', 1.2, 0.08, 0.12, cos(a) * 5, 0.33, sin(a) * 5, { id: 0.9, r: [0, -a + PI / 2, 0], b: 0 })
        .cyl('#7a72c8', 0, 0.18, 0.9, cos(a) * 5.7, 0, sin(a) * 5.7, { id: 14, r: [0, -a, -PI / 2], n: 8 });
    }
    m.tor('#4affd0', 5, 0.06, 0, 0, 0, { r: [PI / 2, 0, 0], id: 0.9, n: 60 });
  });
  def('b8O', 14, (m) => {
    m.oct('#4affd0', 1.2, 0, 0, 0, { id: 4, s: [0.7, 1.35, 0.7] })
      .oct('#ffffff', 0.42, 0, 0, 0, { id: 1 })
      .lathe(
        '#4a5190',
        [
          [0.95, -0.1],
          [1.2, -0.08],
          [1.2, 0.08],
          [0.95, 0.1],
          [0.95, -0.1],
        ],
        0,
        0,
        0,
        { id: 14, n: 24 },
      );
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2;
      m.cyl('#7a72c8', 0, 0.13, 0.6, cos(a) * 1.4, 0, sin(a) * 1.4, { id: 14, r: [0, -a, -PI / 2], n: 7 });
    }
  });
  buildScenery();
}
