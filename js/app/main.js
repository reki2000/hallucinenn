// Frame loop and boot

// ---------- frame ----------
function simFrame(dt) {
  // one fixed step of the current state
  gm.time += dt;
  if (gm.hold > 0) gm.hold -= dt;
  gm.spd = damp(gm.spd, gm.hold > 0 ? 0 : gm.spdT, gm.hold > 0 ? 2.6 : 1.2, dt);
  if (gm.state === 'play') {
    // Travel the same distance before control returns, including at the Ark gates.
    const pace = gm.phase === 'intro' ? 3 / stageIntroDuration : gm.phase === 'boss' ? BOSS_PACE : 1;
    gm.scroll += gm.spd * pace * dt;
    // altitude and view decide where things are and what can be hit, so they belong to the step
    updRelief(dt);
    updView(dt);
    stepJourney();
    stepPlay(dt);
    if (gm.state !== 'play') return;
    if (gm.phase === 'intro') {
      stageTitle(gm.pt);
      gm.roll = (1 - smooth(0.3, 2.2, gm.pt)) * TAU;
      if (gm.pt > stageIntroDuration) {
        if (!earlyBriefing(gm.stage) && LINES['radio' + gm.stage]) say('radio' + gm.stage);
        sfx('fly', 0.4);
        gm.phase = 'run';
        gm.pt = 0;
        gm.roll = 0;
        P.inv = 1.5;
        P.f = clamp(P.f, -view.F + 1, 0);
      }
    }
    if (gm.phase === 'clear') {
      if (!gm.clearCue && gm.pt >= 1.05) {
        gm.clearCue = true;
        playSong('clearB');
      }
      $('card').classList.toggle('on', gm.pt >= 1.05 && gm.pt < 4.9);
      gm.fly = gm.pt > 2.4 ? (gm.pt - 2.4) ** 2 * 16 : 0;
      gm.roll = smooth(1.6, 3, gm.pt) * TAU;
      if (gm.pt > 6.1) {
        gm.fly = gm.roll = 0;
        if (gm.demo) return toTitle();
        if (gm.stage >= LAST) startEnd();
        else startStage(gm.stage + 1, false);
        P.pow = min(MAX.pow, P.pow + 1);
      }
    }
    if (gm.demo) {
      gm.dt += dt;
      if (gm.dt > 38) toTitle();
    }
  }
}
function camPlay(dt) {
  camera.fov = 50;
  updView(gm.state === 'play' ? 0 : dt);
  U.uFogS.value = view.D + 6;
  let k = 0;
  const pt = gm.pt;
  if (gm.phase === 'intro') k = 1 - smooth(1.3, stageIntroDuration, pt);
  else if (gm.phase === 'clear') k = smooth(0.6, 2, pt);
  const B = gm.boss;
  if (B && B.t < B.E && B.die === undefined) {
    const N = B.N.cam,
      u = B.t / B.E,
      q = ease(clamp(u * 1.05)),
      K = smooth(0, 0.8, B.t) * (1 - smooth(B.E - 1.4, B.E - 0.05, B.t)),
      a = lerp(N[0], N[1], q),
      e = lerp(N[2], N[3], q),
      D = lerp(N[4], N[5], q) * (view.asp < 1 ? 1.3 : 0.9);
    W3(
      B.S.long ? view.F * 0.3 : B.f * (B.N.own ? 0.3 : 1),
      B.N.own ? 0 : B.S.long ? 0 : clamp(B.l, -view.L * 0.6, view.L * 0.6),
      B.oh * 0.55,
    );
    // Follow the cars off the rails before panning up to ROC.
    if (gm.stage === 2) {
      const rail = 1 - smooth(1.15, 3.8, B.t);
      wx = lerp(wx, RAILX, rail);
      wy = lerp(wy, railHeight(-5) + 9, rail);
      wz = lerp(wz, -5, rail);
    }
    const y = max(wy, GY + 4);
    setPose(wx + sin(a) * cos(e) * D, max(GY + 3.5, y + sin(e) * D), wz + cos(a) * cos(e) * D, wx, y + (B.N.own ? -3 : 0), wz);
    cam.p.lerp(pose.p, K);
    cam.t.lerp(pose.t, K);
    cam.u.lerp(pose.u, K).normalize();
    gm.bk = K;
  } else gm.bk = 0;
  if (k > 0) {
    W3(P.f, P.l);
    const s = gm.phase === 'clear' ? -1 : 1;
    setPose(
      wx + s * sin(view.th) * lerp(5.5, 2.5, 1 - k) * (view.asp < 1 ? 0.45 : 1),
      wy + 1.7,
      wz + (gm.phase === 'clear' ? 8.5 : lerp(3.5, 9.5, smooth(0, 1.8, pt))),
      wx,
      wy + 0.4,
      wz - 7,
    );
    cam.p.lerp(pose.p, k);
    cam.t.lerp(pose.t, k);
    cam.u.lerp(pose.u, k).normalize();
  } else if (!gm.bk) {
    // slight sway with the player
    const st = sin(view.th),
      ct = cos(view.th);
    cam.p.x += P.l * 0.12 * ct * st;
    cam.p.y -= P.l * 0.1 * st;
  }
  apply(cam);
}
function apply(c) {
  camera.position.copy(c.p);
  camera.up.copy(c.u);
  camera.lookAt(c.t);
  if (gm.state === 'play' && abs(gm.tilt || 0) > 0.002) camera.rotateZ(-gm.tilt * sin(view.th));
  if (gm.shake > 0.01) {
    const a = gm.shake * 0.45,
      t = gm.time * 38;
    camera.position.x += sin(t * 1.1) * a;
    camera.position.y += sin(t * 1.37 + 2) * a;
    camera.position.z += sin(t * 0.93 + 4) * a;
    camera.rotation.z += sin(t * 0.8) * a * 0.02 * (gm.state === 'play' ? sin(view.th) : 1);
  }
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}
function draw(dt) {
  // draw the current state; dt advances purely visual effects
  frameDt = dt;
  U.uTime.value = gm.time % 600;
  U.uFogS.value = 22;
  gm.shake = damp(gm.shake, 0, 4.5, dt);
  post.flash = damp(post.flash, 0, 5, dt);
  let bars = 0;
  if (gm.state !== 'play') {
    updRelief(dt);
    stepJourney();
  }
  drawJourney(dt);
  if (gm.state === 'play' || gm.state === 'over') {
    camPlay(dt);
    drawPlayer();
    drawEntities(dt);
    if (gm.phase === 'intro' || gm.phase === 'clear' || gm.bk > 0.2) bars = 0.091;
    post.fz = view.D + 10;
    post.fr = 125;
    post.fn = view.D * 0.5;
  } else if (gm.state === 'opening' || (gm.state === 'end' && gm.si < ENDS.length)) {
    const L = gm.state === 'end' ? ENDS : SHOTS;
    const opening = gm.state === 'opening';
    let elapsed = opening ? openingTime(dt) : gm.st + dt;
    if (opening) for (let i = 0; i < gm.si; i++) elapsed -= L[i].d;
    while (elapsed >= L[gm.si].d) {
      elapsed -= L[gm.si].d;
      nextShot();
      if (gm.state === 'title' || !L[gm.si]) return draw(0);
    }
    gm.st = elapsed;
    const S = L[gm.si],
      q = clamp(gm.st / S.d);
    gm.scroll += S.spd * dt;
    S.f(gm.st, q, dt);
    if (S.shake) gm.shake = max(gm.shake, S.shake);
    camera.fov = view.asp < 1 ? 72 : 50;
    apply(pose);
    bars = view.asp < 1 ? 0.16 : 0.12;
    post.fade = min(1, opening && !gm.si ? titleFade(AU.film.titleTime || 0) : gm.st * 3, (S.d - gm.st) * 4);
  } else if (gm.state === 'end') {
    gm.st += dt;
    const t = gm.st;
    gm.scroll += 10 * dt;
    drawShip(1, sin(t * 0.7) * 0.3, 0, 0, 0, -1, 0, 1, 0, sin(t * 0.4) * 0.2, 1.2, 0.8);
    for (const s of [-1, 1]) {
      drawDir('wing', s * 6, 1, 5, 0, 0, -1, 0, 1, 0, sin(t * 0.4 + s) * 0.15, 1);
      S1.add(SP.GLOW, s * 6, 1, 6.6, 0.7, 0.3, 1.2, 1.5);
    }
    camera.fov = view.asp < 1 ? 70 : 50;
    setPose(7, 2.5, 11, -4, -1, -6);
    apply(pose);
  } else {
    gm.st += dt;
    gm.scroll += 26 * dt;
    titleScene(gm.st);
    camera.fov = view.asp < 1 ? 56 : 46;
    apply(pose);
  }
  if (gm.state !== 'play' && gm.state !== 'over') {
    post.fz = gm.state === 'title' ? 24 : 34;
    post.fr = gm.state === 'title' ? 70 : 120;
    post.fn = 2.5;
  }
  if (gm.state === 'play' && gm.phase === 'intro') post.fade = titleFade(gm.pt);
  else if (gm.state === 'play' && gm.phase === 'clear') post.fade = 1 - smooth(5.1, 6.1, gm.pt);
  else if (gm.state !== 'opening') post.fade = min(1, post.fade + dt * 2.5);
  updPits(dt);
  runFx(dt);
  runWrecks(dt);
  post.bars = damp(post.bars, bars, 6, dt);
  if (post.bars < 0.002) post.bars = 0;
  if (gm.state === 'play' || gm.state === 'over') {
    W3(P.f, P.l);
    _c.set(wx, wy, wz).applyMatrix4(camera.matrixWorldInverse);
    U.uCut.value = -_c.z * 0.66;
  } else U.uCut.value = 0;
  drawWorld(gm.scroll, gm.time);
  drawFx(dt);
  updLights(dt);
  for (let i = post.shocks.length - 1; i >= 0; i--) {
    const s = post.shocks[i];
    s.t += dt;
    s.r = s.t * 1.25;
    s.a = s.a0 * (1 - s.t / 0.75);
    if (s.t > 0.75) post.shocks.splice(i, 1);
  }
  post.ab = -0.006 + gm.shake * 0.03;
  for (const n in batches) batches[n].flush();
  S1.flush();
  S2.flush();
  RB.flush();
  RW.flush();
  renderFrame();
}
let lastT = 0,
  acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (gm.manual) return;
  // on fast displays draw every second or third refresh: 60 to 80 frames a second are enough
  if (now - lastT < 9.5) return;
  let dt = min(0.05, (now - lastT) / 1000);
  const raw = now - lastT;
  lastT = now;
  if (!(dt > 0)) return;
  gm.dtr = dt;
  pad();
  if (gm.state === 'boot') return;
  if (gm.slowT > 0) {
    gm.slowT -= dt;
    if (gm.slowT <= 0) gm.slow = 1;
  }
  let g = gm.paused ? 0 : dt * (gm.state === 'play' ? gm.slow : 1);
  if (!gm.paused) {
    acc = min(acc + g, 0.05);
    while (acc >= 1 / 60) {
      simFrame(1 / 60);
      acc -= 1 / 60;
    }
  }
  if (gm.state === 'title' && !$('title').hidden) {
    gm.idle += dt;
    if (gm.idle > 13) {
      gm.idle = 0;
      startDemo();
    }
  }
  draw(g);
  hud();
  if (gm.ready) watchFrames(raw);
}
function resize() {
  const w = innerWidth,
    h = innerHeight,
    d = devicePixelRatio || 1,
    r = quality.resolution === 'auto'
      ? max(min(d, TOUCH ? 1.6 : 1.75) * post.scale, quality.lv ? 0 : min(d, 0.75))
      : d * (quality.resolution === 'native' ? 1 : Number(quality.resolution) / 100);
  const gl = renderer.getContext();
  const limit = min(renderer.capabilities.maxTextureSize, gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
  // Shader warmup does not need a full-size render target.
  const warmingUp = gm.state === 'boot';
  const scale = min(r, (warmingUp ? min(limit, 960) : limit) / max(w, h));
  const rw = max(2, floor(w * scale)), rh = max(2, floor(h * scale));
  // Avoid the extra multisampled buffers at resolutions above 1440p.
  // Below this, shading a pixel twice costs less than handling the scenery's vertices twice.
  post.predepth = rw * rh > 1.8e6;
  const samples = warmingUp || rw * rh > 2560 * 1440 ? 0 : post.ms;
  renderer.setPixelRatio(1);
  renderer.setSize(rw, rh, false);
  camera.aspect = w / h;
  view.asp = w / h;
  camera.updateProjectionMatrix();
  if (post.rt?.width !== rw || post.rt?.height !== rh || post.rt?.samples !== samples) resizePost(rw, rh, samples);
  updateHudScale();
}
async function boot() {
  if (!renderer || !renderer.capabilities.isWebGL2) {
    $('bootm').textContent = 'This device does not support WebGL2, which the game needs';
    return;
  }
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const s = store.get();
  quality.resolution = ['native', '75', '50', 'auto'].includes(s.resolution) ? s.resolution : 'native';
  gm.hi = s.hi || 0;
  gm.diff = s.diff ?? 1;
  AU.bgm = s.bgm ?? true;
  AU.sfx = s.sfx ?? true;
  // start one step above where this device ended up last time
  useStep(clamp((s.lv || 0) - 1, 0, quality.steps.length - 1));
  const bar = (v) => ($('bootb').style.width = v + '%'),
    yieldF = () => new Promise((r) => setTimeout(r, 16));
  initUI();
  await yieldF();
  initPost();
  resize();
  TX.none = new THREE.CubeTexture(
    Array.from({ length: 6 }, () => {
      const c = document.createElement('canvas');
      c.width = c.height = 1;
      return c;
    }),
  );
  TX.none.needsUpdate = true;
  TX.flat = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  TX.flat.needsUpdate = true;
  U.uSh.value = TX.flat;
  U.uEnv.value = TX.none;
  initEnvMap();
  initShadow();
  await buildTextures((v) => bar(4 + v * 26));
  try {
    await bakedReady;
  } catch (e) {
    console.warn(e);
    $('bootm').textContent = 'Could not load the models. Reload the page to try again';
    return;
  }
  buildModels();
  bar(38);
  await yieldF();
  buildBatches();
  S1 = new Sprites(4400, true);
  S2 = new Sprites(1100, false);
  RB = new Ribbons(6000);
  RW = new Ribbons(15000, true);
  const warm = async (i) => {
    const e = envs[i] || buildEnv(i),
      sc = new THREE.Scene();
    sc.add(
      new THREE.Mesh(e.ter.geometry, e.ter.material),
      new THREE.Mesh(e.sky.geometry, e.sky.material),
      ...[e.dm, ...e.dm.shade, ...e.dm.depth].map((m) => new THREE.InstancedMesh(models.d_rock, m, 1)),
      new THREE.Mesh(post.mesh.geometry, e.hm),
      new THREE.Mesh(post.mesh.geometry, e.stand),
    );
    renderer.setRenderTarget(post.rt);
    const p = renderer.compileAsync ? renderer.compileAsync(sc, camera) : renderer.compile(sc, camera);
    renderer.setRenderTarget(null);
    await Promise.race([p, new Promise((r) => setTimeout(r, 4000))]);
  };
  bar(45);
  await yieldF();
  await warm(2);
  bar(60);
  for (const [k, i] of [4, 7, 6, 0, 1, 3, 5].entries()) {
    await warm(i);
    bar(65 + k * 5);
  }
  gm.ready = true;
  bar(100);
  $('boot').classList.add('ready');
  $('bootm').textContent = 'Tap to start';
  requestAnimationFrame((t) => {
    lastT = t;
    requestAnimationFrame(frame);
  });
}
boot().catch((error) => {
  console.error(error);
  $('bootm').textContent = 'Could not start the game. Reload the page to try again';
});
