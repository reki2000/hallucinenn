// Environments: build, switch, cull and draw

const envs = [];
let env = null;
function buildEnv(i) {
  if (i === 4 || i === 5) bakeSky('uEarth', FS_EARTH);
  if (i === 5) {
    bakeSky('uMoon', FS_MOON);
    bakeSky('uMoonDetail', FS_MOON_DETAIL);
  }
  const st = STAGES[i],
    d = { TYPE: st.type };
  const terG =
    buildEnv.tg ||
    (buildEnv.tg = (() => {
      const depth = terrainSegments * TER.step;
      const g = new THREE.PlaneGeometry(2, depth, TER.cols - 1, terrainSegments);
      g.rotateX(-PI / 2);
      g.translate(0, 0, terrainRear - depth / 2);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        p.setX(i, TER.x(p.getX(i)));
      }
      return g;
    })());
  const ter = new THREE.Mesh(
    terG,
    new THREE.ShaderMaterial({
      uniforms: U,
      defines: post.float ? { ...d, BAKED: 1 } : d,
      vertexShader: VS_TER,
      fragmentShader: FS_TER,
    }),
  );
  ter.frustumCulled = false;
  ter.renderOrder = 5;
  ter.visible = false;
  if (st.type === 4) ter.userData.off = true;
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(400, 24, 16),
    new THREE.ShaderMaterial({
      uniforms: U,
      defines: d,
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader:
        'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position=p.xyww;}',
      fragmentShader: FS_SKY,
    }),
  );
  sky.material.depthFunc = THREE.LessEqualDepth;
  sky.frustumCulled = false;
  sky.renderOrder = 10;
  sky.visible = false;
  const dm = mechMat();
  dm.defines = { ...d, GROUND: 1 };
  const hm = new THREE.ShaderMaterial({
    uniforms: { ...U, uFirst: { value: 0 } },
    defines: d,
    vertexShader: post.out.vertexShader,
    fragmentShader: FS_HMAP,
    depthTest: false,
    depthWrite: false,
  });
  const stand = new THREE.ShaderMaterial({
    uniforms: { ...U, uAt: { value: Array.from({ length: STAND.n }, () => new THREE.Vector2()) } },
    defines: { ...d, N: STAND.n },
    vertexShader: post.out.vertexShader,
    fragmentShader: FS_STAND,
    depthTest: false,
    depthWrite: false,
  });
  scene.add(ter, sky);
  return (envs[i] = { i, st, ter, sky, dm, hm, stand, chunks: new Map() });
}
// The ground mesh slides over a fixed lattice, so each of its rows is worked out once, when it comes into view, and kept
// in a texture used as a ring of rows
const HMAP = { w: TER.cols, h: terrainSegments + 1, rt: null, env: null, at: 0 };
function updHeightMap(scroll) {
  if (!post.float || env.ter.userData.off) return;
  if (!HMAP.rt) {
    HMAP.rt = new THREE.WebGLRenderTarget(HMAP.w, HMAP.h, {
      type: THREE.FloatType,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      depthBuffer: false,
    });
    U.tH.value = HMAP.rt.texture;
  }
  const mod = (a) => wrap(a, HMAP.h),
    at = -floor(scroll / TER.step);
  U.uRow.value = mod(-at);
  let a = at,
    b = at + HMAP.h;
  if (HMAP.env === env) {
    if (at <= HMAP.at) b = min(b, HMAP.at);
    else a = max(a, HMAP.at + HMAP.h);
  }
  HMAP.env = env;
  HMAP.at = at;
  renderer.autoClear = false;
  while (a < b) {
    const y = mod(a),
      n = min(b - a, HMAP.h - y);
    HMAP.rt.viewport.set(0, y, HMAP.w, n);
    env.hm.uniforms.uFirst.value = a - y;
    pass(env.hm, HMAP.rt);
    a += n;
  }
}
// Scenery stands on the ground. The vertex shader can find the height, but does so for every vertex, so each new chunk asks
// the GPU once per piece and reads the answers a few frames later. The CPU version of the formula is not exact enough.
const STAND = { n: 128, rt: null, wait: [] };
function askHeights(e, items) {
  if (!post.float || e.ter.userData.off) return;
  if (!STAND.rt)
    STAND.rt = new THREE.WebGLRenderTarget(STAND.n, 1, {
      type: THREE.FloatType,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      depthBuffer: false,
    });
  const gl = renderer.getContext(),
    at = e.stand.uniforms.uAt.value;
  renderer.autoClear = false;
  for (let i = 0; i < items.length; i += STAND.n) {
    const part = items.slice(i, i + STAND.n);
    part.forEach((o, j) => at[j].set(o.x, o.w));
    pass(e.stand, STAND.rt);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buf);
    gl.bufferData(gl.PIXEL_PACK_BUFFER, STAND.n * 16, gl.STREAM_READ);
    gl.readPixels(0, 0, STAND.n, 1, gl.RGBA, gl.FLOAT, 0);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    STAND.wait.push({ part, buf, sync: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) });
  }
}
function takeHeights() {
  const gl = renderer.getContext();
  while (STAND.wait.length) {
    const { part, buf, sync } = STAND.wait[0];
    if (gl.getSyncParameter(sync, gl.SYNC_STATUS) !== gl.SIGNALED) return;
    STAND.wait.shift();
    const a = new Float32Array(STAND.n * 4);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buf);
    gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, a);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    gl.deleteBuffer(buf);
    gl.deleteSync(sync);
    part.forEach((o, j) => {
      const h = a[j * 4];
      o.y += h;
      o.m[13] += h;
      o.off = o.g > 1.5 && (h < -16.6 || h > -1);
      // from now on it only follows the swell of the land, and the silo pits
      o.g = o.g > 1.5 ? 0.6 : 0.55;
      o.br = 0;
    });
  }
}
function setEnv(i) {
  if (env) {
    env.ter.visible = env.sky.visible = false;
  }
  env = envs[i] || buildEnv(i);
  const s = env.st;
  env.ter.visible = !env.ter.userData.off;
  env.sky.visible = true;
  for (const n in batches) if (n.startsWith('d_')) batches[n].mesh.material = env.dm;
  const c = (u, v) => U[u].value.set(...v);
  U.uSun.value.copy(s.sun);
  c('uSunC', s.sunC);
  c('uAmbT', s.aT);
  c('uAmbB', s.aB);
  c('uFog', s.fog);
  c('uGlow', s.glow);
  c('uTop', s.top);
  c('uLow', s.low);
  U.uFogD.value = s.fd;
  post.out.uniforms.expo.value = s.expo;
  post.out.uniforms.tint.value.set(...s.tint);
  U.uCity.value = s.type === 0 ? 1 : 0;
  U.uHz.value = s.haze;
  updEnvMap(env.sky);
  aimShadow();
}
// footprints of a chunk's buildings, for groundAt: centre, half sizes and height above the street
const roofsOf = (c, k) =>
  c
    .filter((o) => /^d_[tlm]\d$/.test(o.n) && models[o.n])
    .map((o) => {
      const g = models[o.n],
        q = abs(cos(o.ry)) > 0.5;
      if (!g.boundingBox) g.computeBoundingBox();
      const b = g.boundingBox.max;
      return {
        x: o.x,
        z: o.z - k * CH,
        hx: (q ? b.x * o.s[0] : b.z * o.s[2]) + 0.3,
        hz: (q ? b.z * o.s[2] : b.x * o.s[0]) + 0.3,
        top: b.y * o.s[1] * 0.96,
      };
    });
const NOMIR = new Set(['wallp', 'rib', 'pipe', 'turb2', 'station', 'ebs']);
function chunk(e, k) {
  let c = e.chunks.get(k);
  if (c) return c;
  c = [];
  const R = rng(k * 7919 + e.i * 104729 + 11);
  decorGen[e.i](R, k, (n, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, t = WHITE, g = 0.5, spin = 0, an = null) => {
    if (!batches['d_' + n]) return;
    _eu.set(rx, ry, rz, 'XYZ');
    _q.setFromEuler(_eu);
    _p.set(x, y, z);
    _s.set(sx, sy, sz);
    _m.compose(_p, _q, _s);
    g = g || 0.5;
    const it = {
      n: 'd_' + n,
      m: new Float32Array(_m.elements),
      z,
      t,
      g,
      spin,
      an,
      x,
      y,
      rx,
      ry,
      rz,
      s: [sx, sy, sz],
      o: R() * 6,
      sd: R(),
    };
    c.push(it);
    if (x < -44 && !an && !NOMIR.has(n))
      c.push({
        ...it,
        m: (() => {
          _eu.set(rx, -ry + PI, rz);
          _q.setFromEuler(_eu);
          _p.set(34 - x, y, z);
          _m.compose(_p, _q, _s);
          return new Float32Array(_m.elements);
        })(),
        x: 34 - x,
        ry: -ry + PI,
      });
  });
  if (e.i === 0) c.roofs = roofsOf(c, k);
  const still = c.filter((o) => o.g > 0.7 && !o.an);
  still.forEach((o) => (o.w = o.z - k * CH));
  askHeights(e, still);
  e.chunks.set(k, c);
  if (e.chunks.size > 32) e.chunks.delete(e.chunks.keys().next().value);
  return c;
}
// moving scenery: rz/ry turn, sw swings, mz drives along the lane, mx crosses it, bob floats, br breathes, up pumps
const _qa = new THREE.Quaternion();
function animItem(o, z, t, n) {
  const a = o.an;
  let x = o.x,
    y = o.y,
    rx = o.rx,
    ry = o.ry,
    rz = o.rz,
    k = 1;
  if (a.fall) {
    if (z < a.at - 8) o.ft = undefined;
    else if (z > a.at && o.ft === undefined && gm.state === 'play') {
      o.ft = t;
      sfx('rumble');
    }
    if (o.ft !== undefined) {
      const u = max(0, t - o.ft),
        g = min(1.5, 0.05 * u + 0.55 * u * u);
      _qa.setFromAxisAngle(ZAX, a.fall * g);
      _eu.set(0, ry, 0, 'XYZ');
      _q.setFromEuler(_eu).premultiply(_qa);
      _p.set(x, y + sin(g) * 1.1, z);
      _s.set(...o.s);
      _m.compose(_p, _q, _s);
      pushRaw(n, _m.elements, ...o.t, o.g, o.sd);
      if (g >= 1.5 && o.hit !== o.ft) {
        o.hit = o.ft;
        shakeIt(0.35);
        sfx('rumble', 0.3);
        const yy = y + prof(z - gm.scroll) - BASE;
        for (let i = 0; i < 4; i++) {
          dust(x - a.fall * (2 + i * 2.8) * o.s[1], yy + 0.4, z, 1.3, DC.ruin, 5);
          rubble(x - a.fall * (2 + i * 2.8) * o.s[1], yy + 1, z, 0.7, 3);
        }
      } else if (g < 1.5 && often(0.5))
        pt(
          SP.PUFF,
          x + rnd(-1, 1),
          y + prof(z - gm.scroll) - BASE + rnd(2),
          z + rnd(-1, 1),
          rnd(-2, 2),
          rnd(1, 3),
          SCR(),
          0.9,
          1.6,
          ...DC.ruin,
          0.4,
          0.9,
        );
      return;
    }
  }
  if (a.rz) rz += t * a.rz;
  if (a.ry) ry += t * a.ry;
  if (a.sw) ry += a.sw * sin(t * (a.w || 0.4) + o.o);
  if (a.mz) {
    let q = (o.z + t * a.mz) % CH;
    if (q > 0) q -= CH;
    z += q - o.z;
  }
  // keep to the haul road on the moon
  if (a.road) {
    const q = (z - gm.scroll) * 0.02;
    x = -9 - 4 * sin(q) + a.road;
    ry += atan2(-0.08 * cos(q), 1);
  }
  if (a.mx) x += ((t * a.mx + o.o * 20) % (a.len || 80)) - (a.len || 80) / 2;
  if (a.bob) {
    y += a.bob * sin(t * 1.2 + o.o);
    rx += 0.07 * sin(t * 1.1 + o.o);
    rz += 0.09 * sin(t * 0.9 + o.o * 2);
  }
  if (a.br) k = 1 + a.br * sin(t * 1.5 + o.o);
  if (a.up) y += a.up * (0.5 + 0.5 * sin(t * (a.w || 1.3) + o.o)) ** 3;
  _eu.set(rx, ry, rz, a.ord || 'XYZ');
  _q.setFromEuler(_eu);
  _p.set(x, y, z);
  _s.set(o.s[0] * k, o.s[1] * (a.br ? 2 - k : 1), o.s[2] * k);
  _m.compose(_p, _q, _s);
  _eu.order = 'XYZ';
  pushRaw(n, _m.elements, ...o.t, o.g, o.sd);
  if (a.fall) return;
  if (a.f) a.f(x, y + (env.st.amp ? prof(z - gm.scroll) : 0) - BASE, z, t, o);
}
const _fr = new THREE.Frustum(),
  _pm = new THREE.Matrix4();
function drawWorld(scroll, time) {
  U.uBase.value = BASE;
  _fr.setFromProjectionMatrix(_pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  U.uScroll.value = scroll;
  updHeightMap(scroll);
  takeHeights();
  const k0 = floor((scroll - terrainRear) / CH),
    k1 = floor((scroll + 325) / CH);
  for (let k = k0; k <= k1; k++) {
    const base = scroll - k * CH;
    for (const o of chunk(env, k)) {
      // Keep the alpine flyby clear without modifying the shared stage scenery.
      if (gm.state === 'opening' && env.i === 2 && o.n === 'd_guard') continue;
      const z = o.z + base;
      if (z > terrainRear || z < -330 || z - scroll > U.uGate.value || (U.uGrow.value < 1 && 0.5 + o.o / 12 > U.uGrow.value))
        continue;
      if (!o.br) {
        const g = models[o.n];
        if (!g.boundingSphere) g.computeBoundingSphere();
        const b = g.boundingSphere;
        o.br = (b.radius + b.center.length() * (o.s[1] > o.s[0] * 3 ? 0.2 : 0)) * max(...o.s) + (o.g >= 1 ? 9 : 0) + 9;
        o.cy = o.y + b.center.y * o.s[1] - (o.g >= 1 ? 12 : 0);
      }
      if (o.off) continue;
      const cy = o.cy + (env.st.amp ? prof(z - scroll) : 0) - BASE;
      let vis = true;
      for (const p of _fr.planes)
        if (p.normal.x * o.x + p.normal.y * cy + p.normal.z * z + p.constant < -o.br) {
          vis = false;
          break;
        }
      if (!vis) continue;
      const cx = o.x - camera.position.x,
        cv = cy - camera.position.y,
        cz = z - camera.position.z,
        n = coarse[o.n] && (o.br - 9) ** 2 * coarse[o.n] < 0.0144 * quality.lod * (cx * cx + cv * cv + cz * cz) ? o.n + '~' : o.n;
      // too small to see out there
      if (z < -110 && (o.br - 9) ** 2 < 0.000016 * (cx * cx + cv * cv + cz * cz) + (z < -210 ? 1.2 * (1 - quality.fx) : 0))
        continue;
      CAST = casts(o.x, cy, z, o.br);
      if (o.an) {
        animItem(o, z, time, n);
        continue;
      }
      if (o.spin) {
        _eu.set(o.rx + time * o.spin, o.ry + time * o.spin * 0.7, o.rz);
        _q.setFromEuler(_eu);
        _p.set(o.x, o.y + sin(time * 0.7 + o.o) * 0.8, z);
        _s.set(...o.s);
        _m.compose(_p, _q, _s);
        pushRaw(n, _m.elements, o.t[0], o.t[1], o.t[2], o.g, o.sd);
      } else {
        o.m[14] = z;
        pushRaw(n, o.m, o.t[0], o.t[1], o.t[2], o.g, o.sd);
      }
    }
  }
  CAST = true;
  runTrain(time);
  if (gm.state !== 'play' || trip.out < 0.5) ambience(scroll, time);
  clouds(scroll, time);
}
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
