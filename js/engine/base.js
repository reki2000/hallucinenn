// ===== core: math, shaders, instanced batches, sprites, ribbons, post effects =====
const { sin, cos, PI, abs, min, max, floor, sqrt, atan2, exp, pow, hypot, sign } = Math,
  TAU = PI * 2;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x),
  lerp = (a, b, t) => a + (b - a) * t,
  ease = (x) => x * x * (3 - 2 * x),
  smooth = (a, b, x) => ease(clamp((x - a) / (b - a))),
  // x brought into 0..L, negative x as well
  wrap = (x, L) => ((x % L) + L) % L;
const damp = (a, b, k, dt) => lerp(a, b, 1 - exp(-k * dt));
const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const pick = (a) => a[(Math.random() * a.length) | 0];
function rng(s) {
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const hex = (h) => {
  const c = new THREE.Color(h);
  return [c.r, c.g, c.b];
};

// on: only the simulation runs, nothing is drawn or played (tools/test)
const SIM = { on: false };

const canvas = document.getElementById('gl');
let renderer = null;
try {
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    powerPreference: 'high-performance',
    stencil: false,
    depth: false,
  });
} catch (e) {}
const scene = new THREE.Scene(),
  camera = new THREE.PerspectiveCamera(50, 1, 1, 700);
scene.matrixWorldAutoUpdate = false;
