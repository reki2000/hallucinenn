// Menus, touch, keyboard and gamepad

// ---------- menus & input ----------
const wake = () => initAudio();
function paintMenu() {
  $('m-diff').textContent = 'Difficulty: ' + DIFF[gm.diff].n;
  $('m-snd').textContent = 'Music ' + (AU.bgm ? 'on' : 'off') + ', effects ' + (AU.sfx ? 'on' : 'off');
  $('thi').textContent = 'High score ' + gm.hi.toLocaleString('en-US');
  $('p-snd').textContent = $('m-snd').textContent;
  $('p-auto').textContent = 'Autopilot: ' + (gm.auto ? 'on' : 'off');
}
function cycleSnd() {
  const n = ((AU.bgm ? 2 : 0) + (AU.sfx ? 1 : 0) + 3) % 4;
  AU.bgm = !!(n & 2);
  AU.sfx = !!(n & 1);
  if (!AU.bgm && !AU.sfx) stopLine();
  playSong(AU.want);
  store.set({ bgm: AU.bgm, sfx: AU.sfx });
  paintMenu();
}
function pause(v) {
  if (gm.state !== 'play' || gm.demo) return;
  gm.paused = v;
  show(...(v ? ['pause'] : []));
  paintMenu();
  if (AU.ctx) v ? AU.ctx.suspend() : AU.ctx.resume();
  document.body.dataset.s = v ? 'menu' : 'play';
  if (v) $('p-res').focus({ preventScroll: true });
}
const tracks = [
  ['title', 'Opening'],
  ...STAGES.map((stage, i) => ['s' + i, stage.jp]),
  ['boss', 'Boss battle'],
  ['last', 'Singularity'],
  ['end', 'Ending'],
  ['emerald-flute', 'Emerald Drift · Flute'],
  ['emerald-bass', 'Emerald Drift · Bass'],
  ['clear', 'Clear A · Original'],
  ['clearB', 'Clear B · Skylight'],
  ['clearC', 'Clear C · Overdrive'],
];
let savedBgm, musicTimer;
function setMusicMute(muted) {
  const button = $('music-mute');
  button.setAttribute('aria-pressed', muted);
  button.textContent = muted ? 'Unmute BGM' : 'Mute BGM';
  if (AU.musicBus) AU.musicBus.gain.setTargetAtTime(muted ? 0 : 1, AU.ctx.currentTime, 0.008);
}
function updatePosition() {
  const bar = $('music-position');
  const duration = AU.playing?.source.buffer.duration || 0;
  const format = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  bar.disabled = !duration;
  bar.max = duration || 1;
  if (!bar.matches(':active')) bar.value = songPosition();
  $('music-time').textContent = format(+bar.value);
  $('music-length').textContent = format(duration);
  bar.setAttribute('aria-valuetext', format(+bar.value) + ' of ' + format(duration));
}
function listen(key, name) {
  playSong(key);
  updatePosition();
  $('now-playing').textContent = name;
  for (const button of $('tracks').children) button.setAttribute('aria-pressed', button.dataset.song === key);
}
let displayReturn = 'title';
function openDisplay(from) {
  displayReturn = from;
  $('display-status').textContent = '';
  show('display');
  $('resolution').focus();
}
const ACT = {
  'm-display': () => openDisplay('title'),
  'p-display': () => openDisplay('pause'),
  'display-back': () => {
    gm.idle = 0;
    stopCombatPreview();
    show(displayReturn);
    $(displayReturn === 'pause' ? 'p-display' : 'm-display').focus();
  },
  fullscreen: async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
      $('display-status').textContent = '';
    } catch {
      $('display-status').textContent = 'Fullscreen is unavailable in this browser.';
    }
  },
  'm-music': () => {
    savedBgm = AU.bgm;
    AU.bgm = true;
    show('music');
    listen(...tracks[0]);
    musicTimer = setInterval(updatePosition, 100);
    $('tracks').firstElementChild.focus();
  },
  'music-back': () => {
    clearInterval(musicTimer);
    setMusicMute(false);
    AU.bgm = savedBgm;
    gm.idle = 0;
    playSong('title');
    show('title');
    $('m-music').focus();
  },
  'm-go': () => {
    gm.auto = false;
    newGame(0);
  },
  'm-sel': () => {
    show('sel');
    gm.idle = 0;
  },
  'm-auto': () => {
    gm.auto = true;
    newGame(0);
  },
  'm-op': () => startOpening(),
  'm-diff': () => {
    gm.diff = (gm.diff + 1) % DIFF.length;
    store.set({ diff: gm.diff });
    paintMenu();
  },
  'm-snd': cycleSnd,
  's-back': () => show('title'),
  'p-res': () => pause(false),
  'p-auto': () => {
    gm.auto = !gm.auto;
    paintMenu();
  },
  'p-snd': cycleSnd,
  'p-quit': () => {
    if (AU.ctx) AU.ctx.resume();
    gm.paused = false;
    gm.auto = false;
    saveHi();
    toTitle();
  },
  'o-con': () => {
    gm.score = 0;
    gm.cont++;
    startStage(gm.stage, false);
  },
  'o-quit': () => toTitle(),
  'e-back': () => toTitle(),
  bp: () => pause(true),
  b2: () => useBomb(),
  b3: () => {
    P.wp ^= 1;
    sfx('ui');
  },
  b4: () => {
    P.form = (P.form + 1) % 3;
    sfx('ui');
    toast('OPTIONS: ' + FORMS[P.form]);
  },
};
// a click counts only if the press began on the same button, so a tap that skips a film never lands on a menu
let downOn = null;
addEventListener(
  'pointerdown',
  (e) => {
    downOn = e.target.closest ? e.target.closest('button') : null;
  },
  true,
);
function initCombatMix() {
  const saved = store.get().combatLevels;
  for (const [id, [name, , , initial]] of Object.entries(combatSounds)) {
    const label = document.createElement('label');
    const slider = document.createElement('input');
    const value = document.createElement('output');
    slider.type = 'range';
    slider.id = 'volume-' + id;
    slider.max = 250;
    slider.step = 10;
    slider.value = Number.isFinite(saved?.[id]) ? saved[id] : initial;
    value.htmlFor.add(slider.id);
    const update = () => {
      combatLevels[id] = slider.valueAsNumber;
      value.value = slider.value + '%';
    };
    update();
    slider.oninput = update;
    slider.onchange = () => {
      store.set({ combatLevels });
      combatSfx(id, true);
    };
    label.append(name, slider, value);
    $('combat-mix').append(label);
  }
}
function initUI() {
  initCombatMix();
  const resolution = $('resolution');
  resolution.value = quality.resolution;
  resolution.onchange = () => {
    quality.resolution = resolution.value;
    store.set({ resolution: quality.resolution });
    resize();
  };
  document.addEventListener('fullscreenchange', () => {
    $('fullscreen').textContent = document.fullscreenElement ? 'Exit fullscreen' : 'Enter fullscreen';
    resize();
  });
  const bar = $('music-position');
  bar.oninput = () => {
    seekSong(+bar.value);
    updatePosition();
  };
  const select = $('effect-select');
  for (const [key, [name]] of Object.entries(effects)) select.add(new Option(name, key));
  $('effect-play').onclick = () => {
    wake();
    sfx(select.value, 1, true);
  };
  $('music-mute').onclick = () => setMusicMute($('music-mute').getAttribute('aria-pressed') !== 'true');
  tracks.forEach(([key, name], i) => {
    const button = document.createElement('button');
    button.dataset.song = key;
    button.textContent = String(i + 1).padStart(2, '0') + '  ' + name;
    button.onclick = (event) => {
      if (event.detail && downOn !== button) return;
      wake();
      listen(key, name);
    };
    $('tracks').append(button);
  });
  $('sgrid').innerHTML = STAGES.map(
    (s, i) => `<button id="st${i}" data-i="${i}"><b>${i + 1}</b><span>${s.jp}<small>${s.en}</small></span></button>`,
  ).join('');
  $('sgrid').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b && (!e.detail || downOn === b)) {
      wake();
      sfx('ok');
      gm.auto = false;
      newGame(+b.dataset.i);
    }
  });
  for (const k in ACT) {
    const e = $(k);
    if (k[0] === 'b')
      e.addEventListener('pointerdown', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        wake();
        if (!gm.demo) ACT[k]();
      });
    else
      e.addEventListener('click', (ev) => {
        ev.stopPropagation();
        if (ev.detail && downOn !== e) return;
        if (!gm.paused) {
          wake();
          sfx('ok');
        }
        ACT[k]();
      });
  }
  const L = $('b1'),
    lk = (v) => (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      input.lock = v;
    };
  L.addEventListener('pointerdown', lk(true));
  for (const n of ['pointerup', 'pointercancel', 'pointerleave']) L.addEventListener(n, lk(false));
  let pid = null,
    px = 0,
    py = 0;
  const surf = $('surf');
  surf.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') document.body.classList.add('touch');
    gm.idle = 0;
    if (advance()) return;
    if (gm.state === 'play') {
      if (pid === null) {
        pid = e.pointerId;
        px = e.clientX;
        py = e.clientY;
        try {
          surf.setPointerCapture(pid);
        } catch (_) {}
      } else input.lock = true;
    }
  });
  surf.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pid) return;
    if (e.pointerType === 'mouse' && !e.buttons) return;
    input.dx += e.clientX - px;
    input.dy += e.clientY - py;
    px = e.clientX;
    py = e.clientY;
  });
  const up = (e) => {
    if (e.pointerId === pid) pid = null;
    else input.lock = false;
  };
  surf.addEventListener('pointerup', up);
  surf.addEventListener('pointercancel', up);
  $('boot').addEventListener('click', () => {
    if (gm.ready) begin();
  });
  const keys = {};
  const K = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd' };
  const mv = () => {
    input.x = (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
    input.y = (keys.u ? 1 : 0) - (keys.d ? 1 : 0);
  };
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    gm.idle = 0;
    const c = e.code;
    if (!$('display').hidden) {
      if (c === 'Escape' && !document.fullscreenElement) ACT['display-back']();
      return;
    }
    if (e.target.matches?.('#music input, #music select') && c !== 'Escape') return;
    const onB = document.activeElement && document.activeElement.tagName === 'BUTTON' && !document.activeElement.closest('#pad');
    if (gm.state === 'boot') {
      if (gm.ready && (c === 'Enter' || c === 'Space')) {
        e.preventDefault();
        begin();
      }
      return;
    }
    if (!e.repeat && (gm.state === 'opening' || gm.demo || (gm.state === 'end' && gm.si < ENDS.length))) {
      e.preventDefault();
      advance();
      return;
    }
    if (gm.state !== 'play' || gm.paused) {
      if (c === 'Escape' || c === 'KeyP') {
        if (gm.paused) pause(false);
        else if (!$('music').hidden) ACT['music-back']();
        else if (!$('sel').hidden) show('title');
      }
      if (K[c]) {
        e.preventDefault();
        const vis = [...document.querySelectorAll('.menu:not([hidden]) button')];
        const i = vis.indexOf(document.activeElement);
        const grid = !$('sel').hidden ? $('sgrid') : !$('music').hidden ? $('tracks') : null;
        const st = grid && 'ud'.includes(K[c]) ? getComputedStyle(grid).gridTemplateColumns.split(' ').length : 1;
        const n = 'rd'.includes(K[c]) ? i + st : i - st;
        vis[(n + vis.length) % vis.length]?.focus();
        sfx('ui');
      } else if ((c === 'Enter' || c === 'Space') && !onB) {
        const b = document.querySelector('.menu:not([hidden]) button');
        if (b) {
          e.preventDefault();
          b.click();
        }
      }
      return;
    }
    if (K[c]) {
      keys[K[c]] = 1;
      mv();
      e.preventDefault();
    } else if (c === 'Space' || c === 'KeyZ' || c === 'KeyJ') {
      input.lock = true;
      e.preventDefault();
    } else if (!e.repeat) {
      if (c === 'KeyX' || c === 'KeyK') ACT.b3();
      if (c === 'KeyC' || c === 'KeyL') ACT.b4();
      if (c === 'KeyV' || c === 'KeyB') useBomb();
      if (c === 'Escape' || c === 'KeyP') pause(true);
    }
  });
  addEventListener('keyup', (e) => {
    const c = e.code;
    if (K[c]) {
      keys[K[c]] = 0;
      mv();
    }
    if (c === 'Space' || c === 'KeyZ' || c === 'KeyJ') input.lock = false;
  });
  addEventListener('blur', () => {
    for (const k in keys) keys[k] = 0;
    mv();
    input.lock = false;
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (gm.state === 'play' && !gm.demo) pause(true);
      else AU.ctx && AU.ctx.suspend();
    } else if (!gm.paused && AU.ctx) AU.ctx.resume();
  });
  addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('resize', resize);
}
// a tap skips the opening or leaves the demo
function advance() {
  if (gm.state === 'end' && gm.si < ENDS.length) {
    if (performance.now() > gm.guard) {
      wake();
      nextShot();
    }
    return true;
  }
  if (gm.state === 'opening') {
    wake();
    toTitle(true);
    return true;
  }
  if (gm.state === 'play' && gm.demo) {
    wake();
    toTitle();
    return true;
  }
  return false;
}
function begin() {
  wake();
  startOpening();
  resize();
}
let gpP = {};
function pad() {
  const g = navigator.getGamepads && [...navigator.getGamepads()].find(Boolean);
  if (!g) return;
  const b = (i) => g.buttons[i] && g.buttons[i].pressed,
    dz = (v) => (abs(v) > 0.2 ? v : 0);
  const x = dz(g.axes[0] || 0) + (b(15) ? 1 : 0) - (b(14) ? 1 : 0),
    y = -dz(g.axes[1] || 0) + (b(12) ? 1 : 0) - (b(13) ? 1 : 0);
  if (x || y || gpP.m) {
    input.x = x;
    input.y = y;
    gpP.m = !!(x || y);
  }
  if (b(0) !== gpP.a) {
    input.lock = !!b(0);
    gpP.a = b(0);
  }
  const once = (i, f) => {
    if (b(i) && !gpP[i]) f();
    gpP[i] = b(i);
  };
  if (gm.state === 'play' && !gm.paused) {
    once(2, ACT.b3);
    once(3, ACT.b4);
    once(1, useBomb);
  }
  if (!$('music').hidden) {
    const buttons = [...$('tracks').children];
    const move = (step) => buttons[(buttons.indexOf(document.activeElement) + step + buttons.length) % buttons.length].focus();
    once(12, () => move(-1));
    once(13, () => move(1));
    once(0, () => document.activeElement.closest('#music button')?.click());
    once(1, ACT['music-back']);
    once(9, ACT['music-back']);
    return;
  }
  once(9, () => (gm.state === 'play' ? pause(!gm.paused) : gm.state === 'title' ? ACT['m-go']() : advance()));
}
