// Instanced drawing: geometry welding, coarse copies, quality steps, batches

// ---------- instanced model batches ----------
// share identical vertices, so each is shaded once in the main and shadow passes
function weld(g) {
  if (g.index) return g;
  const A = ['position', 'normal', 'col'].map((k) => g.attributes[k]),
    n = A[0].count,
    U = A.map((a) => new Uint32Array(a.array.buffer, a.array.byteOffset, a.array.length)),
    S = A.map((a) => a.itemSize);
  let size = 1;
  while (size < n * 2) size *= 2;
  const tab = new Int32Array(size).fill(-1),
    ix = new Uint32Array(n),
    src = new Uint32Array(n);
  let m = 0;
  for (let i = 0; i < n; i++) {
    let h = 2166136261;
    for (let k = 0; k < 3; k++)
      for (let j = 0, o = i * S[k]; j < S[k]; j++) {
        h = Math.imul(h ^ U[k][o + j], 16777619);
        h ^= h >>> 13;
      }
    let p = h & (size - 1);
    for (; ; p = (p + 1) & (size - 1)) {
      const q = tab[p];
      if (q < 0) {
        tab[p] = m;
        src[m] = i;
        ix[i] = m++;
        break;
      }
      let same = true;
      for (let k = 0; same && k < 3; k++)
        for (let j = 0, a = i * S[k], b = src[q] * S[k]; j < S[k]; j++)
          if (U[k][a + j] !== U[k][b + j]) {
            same = false;
            break;
          }
      if (same) {
        ix[i] = q;
        break;
      }
    }
  }
  A.forEach((a, k) => {
    const s = S[k],
      o = new Float32Array(m * s);
    for (let i = 0; i < m; i++) for (let j = 0; j < s; j++) o[i * s + j] = a.array[src[i] * s + j];
    g.setAttribute(['position', 'normal', 'col'][k], new THREE.BufferAttribute(o, s));
  });
  g.setIndex(new THREE.BufferAttribute(m < 65536 ? Uint16Array.from(ix) : ix, 1));
  return g;
}
// a coarse copy for things that are small on screen: snap vertices to a grid, keeping faces that point apart separate
// size makes the grid wider for models that have too much small detail to gain from the finest one
function simplify(g, size = 1) {
  const P = g.attributes.position.array,
    N = g.attributes.normal.array,
    C = g.attributes.col.array,
    I = g.index.array,
    n = P.length / 3;
  for (let i = 0; i < n; i++) if (C[i * 4 + 3] > 4.5 && C[i * 4 + 3] < 6.5) return null;
  g.computeBoundingBox();
  const b = g.boundingBox,
    d = [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z],
    cell = size * min(max(...d) / 26, Math.cbrt(d[0] * d[1] * d[2]) / 12) || 0.1,
    map = new Map(),
    to = new Uint32Array(n),
    sum = [];
  for (let i = 0; i < n; i++) {
    const j = i * 3,
      q = i * 4,
      ax = abs(N[j]),
      ay = abs(N[j + 1]),
      az = abs(N[j + 2]),
      f = ax > ay && ax > az ? (N[j] > 0 ? 0 : 1) : ay > az ? (N[j + 1] > 0 ? 2 : 3) : N[j + 2] > 0 ? 4 : 5;
    const k = `${floor(P[j] / cell)},${floor(P[j + 1] / cell)},${floor(P[j + 2] / cell)},${f},${(C[q] * 50) | 0},${(C[q + 1] * 50) | 0},${(C[q + 2] * 50) | 0},${(C[q + 3] * 20) | 0}`;
    let m = map.get(k);
    if (m === undefined) {
      m = sum.length;
      map.set(k, m);
      sum.push([0, 0, 0, 0, 0, 0, 0, q]);
    }
    to[i] = m;
    const s = sum[m];
    for (let a = 0; a < 3; a++) {
      s[a] += P[j + a];
      s[a + 3] += N[j + a];
    }
    s[6]++;
  }
  const ix = [];
  for (let i = 0; i < I.length; i += 3) {
    const a = to[I[i]],
      b = to[I[i + 1]],
      c = to[I[i + 2]];
    if (a !== b && b !== c && a !== c) ix.push(a, b, c);
  }
  if (ix.length > I.length * 0.65) return null;
  const p = new Float32Array(sum.length * 3),
    nr = new Float32Array(sum.length * 3),
    cl = new Float32Array(sum.length * 4);
  sum.forEach((s, i) => {
    const l = hypot(s[3], s[4], s[5]) || 1;
    for (let a = 0; a < 3; a++) {
      p[i * 3 + a] = s[a] / s[6];
      nr[i * 3 + a] = s[a + 3] / l;
    }
    for (let a = 0; a < 4; a++) cl[i * 4 + a] = C[s[7] + a];
  });
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.BufferAttribute(p, 3));
  o.setAttribute('normal', new THREE.BufferAttribute(nr, 3));
  o.setAttribute('col', new THREE.BufferAttribute(cl, 4));
  o.setIndex(new THREE.BufferAttribute(sum.length < 65536 ? Uint16Array.from(ix) : Uint32Array.from(ix), 1));
  return o;
}
const batches = {},
  coarse = {}; // per model with a coarse copy: grid size, squared
function buildBatches() {
  const mat = mechMat();
  for (const n in models) {
    batches[n] = new Batch(models[n], n.startsWith('d_') ? caps[n] * 2 : caps[n], mat);
    if (n.startsWith('d_') && models[n].index.count > 500) {
      for (const k of [1, 1.6, 2.5]) {
        const lo = simplify(models[n], k);
        if (!lo) continue;
        batches[n + '~'] = new Batch(lo, caps[n] * 2, mat);
        coarse[n] = k * k;
        break;
      }
    }
  }
}
// ---------- quality ----------
// scale resolution, ms multisampling, sh shadow map (0 none), post ambient occlusion and depth of field, fx amount of
// vapour, lo cheap surface shading, lod how readily coarse models stand in, cost relative to the first step
const TOUCH = matchMedia('(pointer:coarse)').matches;
const quality = {
  resolution: 'native',
  lv: 0,
  fx: 1,
  lod: 1,
  t: [],
  sum: 0,
  wait: 0,
  steps: [
    { scale: 0.56, ms: TOUCH ? 0 : 2, sh: 1024, post: 1, fx: 1, lo: 0, lod: 3, cost: 1 },
    { scale: 0.52, ms: 0, sh: 1024, post: 1, fx: 0.8, lo: 0, lod: 4, cost: 0.85 },
    { scale: 0.48, ms: 0, sh: 1024, post: 0, fx: 0.65, lo: 1, lod: 5, cost: 0.66 },
    { scale: 0.44, ms: 0, sh: 512, post: 0, fx: 0.5, lo: 1, lod: 7, cost: 0.5 },
    { scale: 0.36, ms: 0, sh: 0, post: 0, fx: 0.4, lo: 1, lod: 10, cost: 0.32 },
    { scale: 0.29, ms: 0, sh: 0, post: 0, fx: 0.3, lo: 1, lod: 14, cost: 0.25 },
  ],
};
// take over the settings of a step; true if the shadow map has to be made anew
function useStep(lv) {
  const s = quality.steps[(quality.lv = lv)],
    z = shadow.size;
  quality.fx = s.fx;
  quality.lod = s.lod;
  U.uLo.value = s.lo;
  post.scale = s.scale;
  post.ms = s.ms;
  post.q = s.post;
  shadow.on = s.sh > 0;
  if (s.sh) shadow.size = s.sh;
  return shadow.size !== z;
}
function setQuality(lv) {
  if (useStep(lv)) initShadow();
  resize();
}
// step down whenever frames run long: at once to the step that should fit, judged by the median so that hitches do not count
function watchFrames(raw) {
  if (raw > 1500 || document.hidden) return;
  if (quality.wait > 0) {
    quality.wait--;
    return;
  }
  quality.t.push(raw);
  quality.sum += raw;
  if (quality.t.length < 36 && (quality.sum < 1200 || quality.t.length < 5)) return;
  const m = quality.t.sort((a, b) => a - b)[quality.t.length >> 1],
    S = quality.steps,
    lv = quality.lv;
  quality.t = [];
  quality.sum = 0;
  if (m <= 19.5 || lv >= S.length - 1) return;
  let k = lv + 1;
  while (k < S.length - 1 && S[k].cost / S[lv].cost > 17 / m) k++;
  setQuality(k);
  store.set({ lv: k });
  quality.wait = 4;
}
class Batch {
  constructor(geo, cap, mat) {
    this.cap = cap;
    this.n = 0;
    this.ns = 0; // instances up to here may throw a shadow into view
    this.sn = 0;
    const g = weld(geo);
    this.mesh = new THREE.InstancedMesh(g, mat, cap);
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.ic = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
    this.ic.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iC', this.ic);
    this.is = new THREE.InstancedBufferAttribute(new Float32Array(cap * 2), 2);
    this.is.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iS', this.is);
    this.mesh.count = 0;
    this.mesh.visible = false;
    this.a = this.mesh.instanceMatrix.array;
    scene.add(this.mesh);
  }
  flush() {
    const m = this.mesh,
      n = this.n;
    m.count = n;
    m.visible = n > 0;
    if (n) {
      const im = m.instanceMatrix;
      im.clearUpdateRanges();
      im.addUpdateRange(0, n * 16);
      im.needsUpdate = true;
      this.ic.clearUpdateRanges();
      this.ic.addUpdateRange(0, n * 4);
      this.ic.needsUpdate = true;
      this.is.clearUpdateRanges();
      this.is.addUpdateRange(0, n * 2);
      this.is.needsUpdate = true;
    }
    this.n = 0;
    this.sn = this.ns;
    this.ns = 0;
  }
  // leave out what cannot reach the shadow map while it is drawn
  cast(on) {
    const m = this.mesh;
    if (on) {
      this.all = m.count;
      m.count = this.sn;
    } else m.count = this.all;
    m.visible = m.count > 0;
  }
}
let DMG = 0,
  CAST = true;
const LM = new Float32Array(16);
function pushRaw(name, e, r, g, b, a, sd = 0.37) {
  const B = batches[name];
  LM.set(e);
  if (!B || B.n >= B.cap) return -1;
  const o = B.n * 16;
  B.a.set(e, o);
  const c = B.ic.array,
    k = B.n * 4;
  c[k] = r;
  c[k + 1] = g;
  c[k + 2] = b;
  c[k + 3] = a;
  B.is.array[B.n * 2] = sd;
  B.is.array[B.n * 2 + 1] = DMG;
  if (CAST) B.ns = B.n + 1;
  return B.n++;
}
const _e = new Float32Array(16),
  WHITE = [1, 1, 1];
// place a model with its nose (-z) along dir and its back along up
function drawDir(name, px, py, pz, dx, dy, dz, ux, uy, uz, roll, s, tint = WHITE, fl = 0, sx = 1, sy = 1, sz = 1) {
  let l = hypot(dx, dy, dz) || 1;
  const zx = -dx / l,
    zy = -dy / l,
    zz = -dz / l;
  let xx = uy * zz - uz * zy,
    xy = uz * zx - ux * zz,
    xz = ux * zy - uy * zx;
  l = hypot(xx, xy, xz);
  if (l < 1e-4) {
    xx = 1;
    xy = 0;
    xz = 0;
    l = 1;
  }
  xx /= l;
  xy /= l;
  xz /= l;
  let yx = zy * xz - zz * xy,
    yy = zz * xx - zx * xz,
    yz = zx * xy - zy * xx;
  if (roll) {
    const c = cos(roll),
      n = sin(roll),
      ax = xx * c + yx * n,
      ay = xy * c + yy * n,
      az = xz * c + yz * n;
    yx = yx * c - xx * n;
    yy = yy * c - xy * n;
    yz = yz * c - xz * n;
    xx = ax;
    xy = ay;
    xz = az;
  }
  const a = s * sx,
    b = s * sy,
    c = s * sz;
  _e[0] = xx * a;
  _e[1] = xy * a;
  _e[2] = xz * a;
  _e[3] = 0;
  _e[4] = yx * b;
  _e[5] = yy * b;
  _e[6] = yz * b;
  _e[7] = 0;
  _e[8] = zx * c;
  _e[9] = zy * c;
  _e[10] = zz * c;
  _e[11] = 0;
  _e[12] = px;
  _e[13] = py;
  _e[14] = pz;
  _e[15] = 1;
  pushRaw(name, _e, tint[0], tint[1], tint[2], fl);
}
const _m = new THREE.Matrix4(),
  _q = new THREE.Quaternion(),
  _eu = new THREE.Euler(),
  _p = V3(),
  _s = V3();
function drawE(name, x, y, z, rx, ry, rz, s, tint = WHITE, fl = 0, pre) {
  _eu.set(rx, ry, rz, 'YXZ');
  _q.setFromEuler(_eu);
  if (pre) _q.premultiply(pre);
  _p.set(x, y, z);
  typeof s === 'number' ? _s.set(s, s, s) : _s.set(...s);
  _m.compose(_p, _q, _s);
  pushRaw(name, _m.elements, tint[0], tint[1], tint[2], fl);
}
