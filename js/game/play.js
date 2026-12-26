// One step of play

// ---------- simulation step ----------
function stepPlay(dt) {
  const F = view.F,
    L = view.L;
  gm.pt += dt;
  gm.chainT -= dt;
  if (gm.chainT < 0 && gm.chain > 1) {
    gm.chain--;
    gm.chainT = 0.5;
  }
  const ph = gm.phase,
    ctrl = ph !== 'intro' && ph !== 'clear';
  updPlayer(dt, ctrl);
  if (P.dead) {
    P.dead += dt;
    if (P.dead > 1.6) return gameOver();
  }
  if (ph === 'run') {
    runWaves();
    runEvents(dt);
    const v = STAGES[gm.stage].views;
    for (let i = v.length - 1; i >= 0; i--)
      if (v[i][2] !== undefined ? gm.scroll >= v[i][2] : gm.pt >= v[i][0]) {
        if (gm.vi !== i) {
          gm.vi = i;
          setView(v[i][1]);
          if (i) radio(VMSG[v[i][1]]);
        }
        break;
      }
    if ((gm.pt > gm.runLen && ens.length === 0) || gm.pt > gm.runLen + 8) startWarn();
  } else if (ph === 'warn') {
    if (gm.warningBeat < 4 && gm.pt >= gm.warningBeat * 0.8) {
      if (!gm.warningBeat) {
        $('warnb').textContent = STAGES[gm.stage].boss;
        $('warn').className = 'on';
      }
      sfx('warn');
      gm.warningBeat++;
    }
    if (gm.pt > 3.3) $('warn').className = '';
    if (gm.pt > 3.4) startBoss();
  }
  if (gm.boss) stepBoss(gm.boss, dt);
  for (let i = ens.length - 1; i >= 0; i--) {
    const e = ens[i];
    if (!e.boss && !e.dead) updEnemy(e, dt);
    else if (e.boss) {
      e.fl = max(0, e.fl - dt * 7);
      e.lk = max(0, (e.lk || 0) - dt);
    }
    if (e.dead) {
      ens.splice(i, 1);
      continue;
    }
    if (!e.deep && !P.dead && abs(e.h) < 1.4 && !e.en && hypot(e.f - P.f, e.l - P.l) < e.r * 0.75 + 0.3) hitPlayer();
  }
  for (let i = pshots.length - 1; i >= 0; i--) {
    const s = pshots[i];
    s.f += s.vf * dt;
    s.l += s.vl * dt;
    let hit = s.f > view.vf + 36 || abs(s.l) > view.vl + 2;
    if (!hit && s.f <= view.vf + 2)
      for (const e of ens)
        if (!e.dead && !e.deep && abs(e.h) < 3.5 && abs(e.f - s.f) < e.r + 0.5 && hypot(e.f - s.f, e.l - s.l) < e.r + 0.3) {
          hurt(e, s.d);
          spark(s.f, s.l);
          hit = true;
          break;
        }
    if (hit) pshots.splice(i, 1);
  }
  for (let i = homs.length - 1; i >= 0; i--) {
    const h = homs[i];
    h.t += dt;
    if ((h.e && !h.e.dead) || !h.lx) {
      W3(h.e.f, h.e.l, h.e.h);
      h.ex = wx;
      h.ey = wy;
      h.ez = wz;
      h.lx = 1;
    }
    if (!h.done && h.t >= h.T) {
      h.done = 1;
      const e = h.e;
      if (!e.dead) {
        gm.chain = min(16, gm.chain + 1);
        hurt(e, 8 + P.pow);
        W3(e.f, e.l, e.h);
        pt(SP.FLARE, wx, wy, wz, 0, 0, 0, 1.6, 2, 0.4, 1.6, 1.8, 1, 0.2, 0);
        light(wx, wy, wz, 0.3, 1.1, 1.3, 4, 0.2);
      }
    }
    if (h.t > h.T + 0.3) homs.splice(i, 1);
  }
  let struck = false;
  for (let i = ebs.length - 1; i >= 0; i--) {
    const b = ebs[i];
    b.t += dt;
    b.f += b.vf * dt;
    b.l += b.vl * dt;
    if (b.h) ((b.h = damp(b.h, 0, 5.5, dt)), abs(b.h) < 0.05 && (b.h = 0));
    if (b.f < -view.vb - 2 || b.f > view.vf + 2 || abs(b.l) > view.vl + 2 || b.t > 16) {
      ebs.splice(i, 1);
      continue;
    }
    if (abs(b.h) < 0.7 && !P.dead && hypot(b.f - P.f, b.l - P.l) < b.r + 0.12 && P.inv <= 0) {
      ebs.splice(i, 1);
      struck = true;
    }
  }
  if (struck) hitPlayer();
  for (let i = beams.length - 1; i >= 0; i--) {
    const b = beams[i];
    b.t += dt;
    if (b.src.dead || b.t > b.warn + b.dur) {
      beams.splice(i, 1);
      continue;
    }
    if (b.t > b.warn * 0.6) b.a += b.spin * dt;
    if (!b.on && b.t > b.warn) {
      b.on = 1;
      sfx('beam');
      shakeIt(0.3);
    }
    if (b.on && b.t < b.warn + b.dur - 0.15) {
      const df = P.f - (b.src.f + b.df),
        dl = P.l - (b.src.l + b.dl);
      if (-df * cos(b.a) + dl * sin(b.a) > 0 && abs(df * sin(b.a) + dl * cos(b.a)) < b.w * 0.7 + 0.2) hitPlayer();
    }
  }
  for (let i = items.length - 1; i >= 0; i--) {
    const t = items[i];
    t.a += dt;
    t.vf = damp(t.vf, -3.4, 1.5, dt);
    t.f += t.vf * dt;
    t.l += t.vl * dt;
    if (abs(t.l) > L - 1) {
      t.vl = -sign(t.l) * abs(t.vl);
      t.l = clamp(t.l, -L + 1, L - 1);
    }
    const d = hypot(t.f - P.f, t.l - P.l);
    if (d < 4.5) {
      t.f = damp(t.f, P.f, 6, dt);
      t.l = damp(t.l, P.l, 6, dt);
    }
    if (d < 1.3 && !P.dead) {
      take(t.k);
      items.splice(i, 1);
    } else if (t.f < -view.vb - 2) items.splice(i, 1);
  }
  if (gm.bombT > 0) {
    gm.bombT -= dt;
    const r = (1.7 - gm.bombT) * 24;
    for (let i = ebs.length - 1; i >= 0; i--)
      if (hypot(ebs[i].f - P.f, ebs[i].l - P.l) < r) {
        W3(ebs[i].f, ebs[i].l);
        pt(SP.FLARE, wx, wy, wz, 0, 0, 3, 0.6, -0.3, 0.5, 1.5, 1.4, 1, 0.4, 0);
        ebs.splice(i, 1);
      }
    for (const e of ens) if (!e.dead && hypot(e.f - P.f, e.l - P.l) < r) hurt(e, (e.boss ? 50 : 70) * dt, true);
    beams.length = 0;
  }
}
const VMSG = {
  V: 'Course change: overhead',
  H: 'Course change: broadside',
  B: 'Course change: high behind',
  A: 'Course change: approach',
  Q: 'Course change: glide',
  C: 'Course change: pursuit',
};
