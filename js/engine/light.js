// Light: sky reflections, sun shadows, moving lights

// ---------- sky reflections ----------
function initEnvMap() {
  TX.cube = new THREE.WebGLCubeRenderTarget(128, {
    type: post.hdrType,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
  });
  TX.cam = new THREE.CubeCamera(1, 500, TX.cube);
  TX.sc = new THREE.Scene();
}
function updEnvMap(sky) {
  U.uEnv.value = TX.none;
  const vis = sky.visible;
  sky.visible = true;
  const p = sky.parent;
  TX.sc.add(sky);
  TX.cam.update(renderer, TX.sc);
  p.add(sky);
  sky.visible = vis;
  U.uEnv.value = TX.cube.texture;
}
// ---------- sun shadows ----------
const shadow = { size: 2048, on: true, cam: new THREE.OrthographicCamera(-72, 72, 72, -72, 1, 280) };
function initShadow() {
  if (shadow.rt) {
    shadow.rt.depthTexture.dispose();
    shadow.rt.dispose();
  }
  const Z = shadow.size,
    dt = new THREE.DepthTexture(Z, Z, THREE.UnsignedIntType);
  dt.minFilter = dt.magFilter = THREE.NearestFilter;
  shadow.rt = new THREE.WebGLRenderTarget(Z, Z, {
    depthTexture: dt,
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
  });
}
const _sb = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
// point the shadow camera along the sun of the current stage
function aimShadow() {
  const c = shadow.cam,
    s = U.uSun.value;
  const fx = -22,
    fy = -6,
    fz = -38;
  c.position.set(fx + s.x * 130, fy + s.y * 130, fz + s.z * 130);
  c.up.set(0, abs(s.y) > 0.9 ? 0 : 1, abs(s.y) > 0.9 ? 1 : 0);
  c.lookAt(fx, fy, fz);
  c.updateMatrixWorld();
  c.updateProjectionMatrix();
  U.uShM.value.copy(_sb).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
}
// can something of radius r throw a shadow into the shadow map?
function casts(x, y, z, r) {
  const e = shadow.cam.matrixWorldInverse.elements;
  return (
    shadow.on && abs(e[0] * x + e[4] * y + e[8] * z + e[12]) < 72 + r && abs(e[1] * x + e[5] * y + e[9] * z + e[13]) < 72 + r
  );
}
function renderShadow() {
  U.uShOn.value = shadow.on ? 1 : 0;
  if (!shadow.on) return;
  const hide = [env.sky, S1.mesh, S2.mesh, RB.mesh, RW.mesh],
    v = hide.map((m) => m.visible);
  hide.forEach((m) => (m.visible = false));
  for (const n in batches) batches[n].cast(true);
  U.uSh.value = TX.flat;
  U.uPass.value = 1;
  renderer.autoClear = true;
  renderer.setRenderTarget(shadow.rt);
  renderer.render(scene, shadow.cam);
  for (const n in batches) batches[n].cast(false);
  U.uPass.value = 0;
  U.uSh.value = shadow.rt.depthTexture;
  hide.forEach((m, i) => (m.visible = v[i]));
}
// moving explosion lights: keep the four brightest
const lights = [];
function light(x, y, z, r, g, b, pw, life) {
  lights.push({ x, y, z, r, g, b, pw, t: 0, life });
}
function updLights(dt) {
  for (let i = lights.length - 1; i >= 0; i--) {
    const l = lights[i];
    l.t += dt;
    if (l.t >= l.life) lights.splice(i, 1);
    else l.k = l.pw * (1 - l.t / l.life) ** 2;
  }
  lights.sort((a, b) => b.k - a.k);
  for (let i = 0; i < 4; i++) {
    const l = lights[i];
    if (l) {
      U.uL.value[i].set(l.x, l.y, l.z, 60 + l.pw * 8);
      U.uLC.value[i].set(l.r * l.k, l.g * l.k, l.b * l.k);
    } else U.uLC.value[i].set(0, 0, 0);
  }
  if (lights.length > 30) lights.length = 30;
}
