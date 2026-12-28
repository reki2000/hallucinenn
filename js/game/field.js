// Shared state, the play field and its camera

// The game runs on a flat field with f = forward and l = lateral. The field itself rolls in 3D
// (view.th: 0 = seen from above, PI/2 = seen from the side), so vertical and horizontal scrolling are one system.
const gm = {
  state: 'boot',
  phase: '',
  stage: 0,
  t: 0,
  pt: 0,
  time: 0,
  scroll: 0,
  spd: 20,
  spdT: 20,
  score: 0,
  hi: 0,
  diff: 1,
  auto: false,
  demo: false,
  slow: 1,
  slowT: 0,
  shake: 0,
  paused: false,
  chain: 1,
  chainT: 0,
  kills: 0,
  wi: 0,
  waves: [],
  boss: null,
  cont: 0,
};
const DIFF = [
  { n: 'EASY', sp: 0.56, rt: 2, hp: 0.55 },
  { n: 'NORMAL', sp: 0.78, rt: 1.4, hp: 0.8 },
  { n: 'HARD', sp: 1, rt: 1, hp: 1 },
];
// V overhead, C pursuit, B high behind, Q centered glide, A approach (low behind, to see where we are going), H broadside
const VIEW = {
  V: { th: 0, tilt: 0.24, el: 0, k: 1 },
  C: { th: 0, tilt: 0.8, el: 0, k: 1.12 },
  B: { th: 0, tilt: 1.55, el: 0, k: 1.05 },
  Q: { th: 0, tilt: 1.12, el: 0, az: 0, k: 0.96 },
  A: { th: 0, tilt: 2.7, el: 0, k: 1.02 },
  H: { th: PI / 2, tilt: 0.2, el: 0.13, k: 1 },
};
const view = { th: 0, tilt: 0.24, el: 0, az: 0, k: 1, to: VIEW.V, from: VIEW.V, t: 1, F: 10, L: 16, D: 36, name: 'V', asp: 1 };
function setView(n, now) {
  if (view.name === n && !now) return;
  view.from = { th: view.th, tilt: view.tilt, el: view.el, az: view.az, k: view.k };
  view.to = VIEW[n];
  view.name = n;
  view.t = now ? 1 : 0;
  if (!now) sfx('view');
}
const cam = { p: V3(), t: V3(), u: V3(0, 1, 0) },
  _c = V3();
function updView(dt) {
  view.t = min(1, view.t + dt / 2.4);
  const e = view.t * view.t * (3 - 2 * view.t),
    a = view.from,
    b = view.to;
  for (const k of ['th', 'tilt', 'el', 'az', 'k']) view[k] = lerp(a[k] || 0, b[k] || 0, e);
  const s = view.asp;
  let W, H;
  if (s < 1) {
    W = 9.5;
    H = min((W / s) * 0.92, 15.5);
  } else {
    H = 10;
    W = min(H * s * 0.95, 17);
  }
  const h = sin(view.th) ** 2;
  view.F = lerp(H, W, h) * view.k;
  view.L = lerp(W, H, h);
  const st = sin(view.th),
    ct = cos(view.th);
  cam.t.set(0, 0, 0);
  const ln = SLOPE * 0.8;
  cam.u.set(0, st * cos(ln), -ct + st * sin(ln)).normalize();
  const d = _c
    .set(st + view.az * ct, ct + view.el * st, view.tilt + ct * SLOPE * 0.9)
    .normalize()
    .clone();
  // closest distance at which the whole field stays on screen
  const refAspect = 412 / 915;
  const refF = lerp(15.5, 9.5, h) * view.k;
  const refL = lerp(9.5, 15.5, h);
  const reference = fitDistance(d, refAspect, refF, refL);
  const hi = fitDistance(d, s, view.F, view.L), c = fitCam;
  hudDistanceRatio = reference / hi;
  updateHudScale();
  view.D = hi;
  c.position.copy(d).multiplyScalar(hi);
  c.lookAt(0, 0, 0);
  c.updateMatrixWorld();
  const ex = (f, l, df, dl) => {
    let s = 0;
    for (; s < 80; s += 2) {
      W3(f + df * s, l + dl * s);
      _c.set(wx, wy, wz).project(c);
      if (abs(_c.x) > 1.06 || abs(_c.y) > 1.06 || _c.z > 1) break;
    }
    return s;
  };
  view.vf = view.F + ex(view.F, 0, 1, 0);
  view.vb = view.F + ex(-view.F, 0, -1, 0);
  view.vl = view.L + max(ex(view.F, view.L, 0, 1), ex(0, view.L, 0, 1), ex(-view.F, view.L, 0, 1));
  cam.p.copy(d).multiplyScalar(hi);
}
// Pixel 7 portrait CSS viewport and the same camera angle at both aspect ratios.
let hudDistanceRatio = 1, lastHudUnit;
function updateHudScale() {
  const unit = (innerHeight / 915 * hudDistanceRatio).toFixed(3);
  if (unit === lastHudUnit) return;
  lastHudUnit = unit;
  document.documentElement.style.setProperty('--hud-unit', unit + 'px');
}
function fitDistance(d, aspect, F, L) {
  let lo = 14,
    hi = 90;
  const c = fitCam;
  c.fov = camera.fov;
  c.aspect = aspect;
  c.up.copy(cam.u);
  for (let i = 0; i < 9; i++) {
    const m = (lo + hi) / 2;
    c.position.copy(d).multiplyScalar(m);
    c.lookAt(0, 0, 0);
    c.updateMatrixWorld();
    c.updateProjectionMatrix();
    let ok = true;
    for (const p of [-1, 1])
      for (const q of [-1, 1]) {
        W3(p * F, q * L);
        _c.set(wx, wy, wz).project(c);
        if (abs(_c.x) > 0.985 || abs(_c.y) > 0.985 || _c.z > 1) {
          ok = false;
        }
      }
    ok ? (hi = m) : (lo = m);
  }
  return hi;
}
const fitCam = new THREE.PerspectiveCamera(50, 1, 1, 500);
let wx = 0,
  wy = 0,
  wz = 0;
let HO = 0;
let BT = null;
const _bv = V3();
function W3(f, l, h = 0) {
  if (BT) {
    _bv.set(l - BT.l, h, BT.f - f).applyQuaternion(BT.q);
    l = BT.l + _bv.x;
    h = _bv.y;
    f = BT.f - _bv.z;
  }
  h += HO;
  const c = cos(view.th),
    s = sin(view.th);
  wx = l * c + h * s;
  wy = -l * s + h * c;
  wz = -f;
}
const qPl = new THREE.Quaternion(),
  ZAX = V3(0, 0, 1);
// draw in the field's own frame (boss parts)
function drawP(n, f, l, h, yaw, pitch, roll, s, tint = WHITE, fl = 0) {
  W3(f, l, h);
  qPl.setFromAxisAngle(ZAX, -view.th);
  if (BT) qPl.multiply(BT.q);
  drawE(n, wx, wy, wz, pitch, yaw, roll, s, tint, fl, qPl);
}
// draw a small craft: nose along its motion, back partly towards the camera

function drawLimb(n, a, b, w, tint = WHITE, fl = 0) {
  W3(...a);
  const x = wx,
    y = wy,
    z = wz;
  W3(...b);
  const X = wx - x,
    Y = wy - y,
    Z = wz - z,
    L = hypot(X, Y, Z);
  drawDir(n, x + X / 2, y + Y / 2, z + Z / 2, X, Y, Z, 0.1, 1, 0.2, 0, 1, tint, fl, w, w, L);
}
