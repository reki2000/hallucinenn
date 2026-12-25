// ===== audio: every sound is synthesised with Web Audio =====
const AU = { ctx: null, bgm: true, sfx: true, song: null, step: 0, next: 0, want: null };
const NOTE = {
  c: 0,
  'c#': 1,
  db: 1,
  d: 2,
  'd#': 3,
  eb: 3,
  e: 4,
  f: 5,
  'f#': 6,
  gb: 6,
  g: 7,
  'g#': 8,
  ab: 8,
  a: 9,
  'a#': 10,
  bb: 10,
  b: 11,
};
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const CHQ = {
  m7: [0, 3, 7, 10],
  M7: [0, 4, 7, 11],
  m9: [0, 3, 7, 14],
  7: [0, 4, 7, 10],
  M: [0, 4, 7, 12],
  m: [0, 3, 7, 12],
  s4: [0, 5, 7, 10],
  M9: [0, 4, 7, 14],
};
// Each digit picks a chord tone, 4–7 repeat an octave up. A dash sustains, a dot rests.
// Phrases alternate, with a separate cadence in bars four and eight.
function score(bpm, lead, groove, bars, harmony, ...phrases) {
  const ch = harmony.split(' ').map((symbol) => {
    const [root, quality] = symbol.split(':');
    return { r: NOTE[root], q: CHQ[quality] };
  });
  const steps = [];
  ch.forEach(({ r, q }, bar) => {
    const width = bars[bar % bars.length];
    const line = phrases[[0, 1, 0, 2, 0, 1, 2, 3][bar]];
    const root = 60 + (r > 6 ? r - 12 : r);
    const pitch = (i) => root + q[i % 4] + 12 * floor(i / 4);
    for (let beat = 0; beat < width; beat++) {
      let length = 1;
      while (beat + length < width && line[beat + length] === '-') length++;
      steps.push({ bar, beat, width, root, pitch, length, note: /[0-7]/.test(line[beat]) ? pitch(+line[beat]) : null });
    }
  });
  return { ch, bpm, lead, groove, steps };
}

const SONGS = {
  title: score(88, 'choir', 'slow', [16], 'd:m9 bb:M7 g:m9 a:s4 d:m9 f:M7 eb:M9 a:7',
    '0---2-3-----....', '..4---2---1-----', '3-----2-1---0---', '2-------........'),
  s0: score(126, 'keys', 'funk', [16], 'f#:m9 b:7 e:M9 c#:m7 a:M7 g#:m7 c#:s4 c#:7',
    '..12-3--.2-1.4--', '3--2.1--..012-1-', '.4-5--32.1--2---', '3--2-1--0-----..'),
  s1: score(108, 'flute', 'break', [16], 'g:M9 a:7 f#:m7 b:m9 e:m9 a:s4 d:M9 d:7',
    '2----.13--2---..', '1--2--4---3-2---', '..3-2-1---0-1---', '2-------1---....'),
  s2: score(156, 'guitar', 'rock', [16, 12], 'e:m f:M7 e:m9 b:7 c:M7 a:m9 f:M7 b:7',
    '0-01242-5---3210', '4--3210-2---', '1-24-5210---', '210-2-1-----'),
  s3: score(102, 'choir', 'trib', [12], 'c:m9 db:M7 c:m7 bb:s4 ab:M9 f:m9 db:M7 g:7',
    '0--.2--.3---', '...1--2-----', '4---2--1--..', '0--------...'),
  s4: score(138, 'guitar', 'funk', [16], 'a:m9 b:m7 c:M9 d:7 e:m9 f#:m7 g:M9 e:7',
    '.0-1-2--.3-4----', '2-34--5---4-2---', '1234-5--6---5---', '4-----321-2-----'),
  s5: score(78, 'keys', 'none', [16], 'b:m9 g:M9 e:m9 f#:s4 b:m7 a:M9 g:M7 f#:7',
    '4-----......2-..', '....3-------....', '1---....2---3---', '0-------........'),
  s6: score(148, 'pulse', 'ind', [14], 'c#:m d:M c#:m g:7 a:M7 d:M f#:m g#:7',
    '0-0.2-0.1-42..', '2--10.210.4---', '4-32.10.210-..', '0.012-4-2-----'),
  s7: score(118, 'choir', 'rock', [16, 14], 'd:m9 eb:M7 g:m9 a:7 bb:M9 f:M7 eb:M7 a:s4',
    '0---2-3-----....', '5---4-2---1---', '3-2-1-0---2---', '4-------3210--'),
  boss: score(164, 'guitar', 'dbl', [16], 'f#:m g:M7 d:M7 c#:7 f#:m a:M g:M c#:7',
    '0.02-1.02-4--210', '2-4-5-421---2-1-', '5-4210245--4-2--', '1245210-2-------'),
  last: score(170, 'guitar', 'dbl', [14, 14, 16, 16], 'd:m eb:M7 d:m9 a:7 bb:M7 g:m9 eb:M7 a:7',
    '0--2-3--4210..', '5-4210245-42--', '4-54210-1245-6--', '54210-2-0-------'),
  end: score(94, 'flute', 'slow', [16], 'd:M9 g:M7 f#:m7 b:m9 e:m9 a:7 g:M9 d:M9',
    '0---2-3---2-1---', '2-----4---3-----', '1---2---4---2---', '0---------------'),
};
const DR = {
  slow: ['x.......x.......', '........s.......', 'h...h...h...h...'],
  funk: ['x..x..x...x..x..', '....s..g.g..s..g', 'hhohhhohhhohhhoh'],
  four: ['x...x...x...x...', '....s.......s...', 'h.o.h.o.h.o.h.oh'],
  rock: ['x.....x.x.x.....', '....s.......s..g', 'h.h.h.h.h.h.h.o.'],
  trib: ['x..x..x...x..x..', 't..t.t..t..t.t.t', 'h..h..h..h..h.h.'],
  break: ['x.x.......xx....', '....s..g.g..s...', 'h.hhh.h.hhh.h.ho'],
  ind: ['x..xx.x.x..xx.x.', '....s.......s.s.', 'hhhhhhhhhhhhhhhh'],
  dbl: ['x.xxx.xxx.xxx.xx', '....s.......s..s', 'h.h.h.h.h.h.h.o.'],
  none: ['................', '................', 'h.......h.......'],
};
function initAudio() {
  if (AU.ctx) {
    AU.ctx.resume();
    return;
  }
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return;
  try {
    const c = (AU.ctx = new C({ latencyHint: 'interactive' }));
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 5;
    comp.attack.value = 0.004;
    comp.release.value = 0.16;
    const out = c.createGain();
    out.gain.value = 0.85;
    comp.connect(out).connect(c.destination);
    AU.m = c.createGain();
    AU.m.gain.value = 0.42;
    AU.m.connect(comp);
    AU.duck = AU.m;
    AU.s = c.createGain();
    AU.s.gain.value = 1;
    AU.s.connect(comp);
    const L = (c.sampleRate * 2.2) | 0,
      ir = c.createBuffer(2, L, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / L) ** 3.2;
    }
    const rv = c.createConvolver();
    rv.buffer = ir;
    const rg = c.createGain();
    rg.gain.value = 0.34;
    rv.connect(rg).connect(AU.m);
    AU.rv = rv;
    const rs = c.createGain();
    rs.gain.value = 0.25;
    rv.connect(rs);
    AU.rvs = c.createGain();
    AU.rvs.gain.value = 0.5;
    AU.rvs.connect(rv);
    const dl = c.createDelay(1);
    dl.delayTime.value = 0.34;
    const fb = c.createGain();
    fb.gain.value = 0.38;
    const dg = c.createGain();
    dg.gain.value = 0.4;
    dl.connect(fb).connect(dl);
    dl.connect(dg).connect(AU.m);
    AU.dl = dl;
    const nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate),
      nd = nb.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    AU.nb = nb;
    const sh = c.createWaveShaper(),
      cv = new Float32Array(257);
    for (let i = 0; i < 257; i++) {
      const x = i / 128 - 1;
      cv[i] = Math.tanh(x * 2.4);
    }
    sh.curve = cv;
    const sg = c.createGain();
    sg.gain.value = 0.55;
    sh.connect(sg).connect(AU.m);
    AU.dist = sh;
    c.resume();
    setInterval(seq, 40);
    if (AU.want) playSong(AU.want);
  } catch (e) {
    AU.ctx = null;
  }
}
function playSong(n) {
  AU.want = n;
  if (!AU.ctx) return;
  if (AU.name === n && AU.song) return;
  AU.name = n;
  AU.song = n ? SONGS[n] : null;
  AU.step = 0;
  AU.next = AU.ctx.currentTime + 0.12;
  if (AU.song) AU.dl.delayTime.value = min(0.9, (60 / AU.song.bpm) * 0.75);
}
function env1(g, t, a, p, d, s = 0, r = 0) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(p, t + a);
  g.gain.exponentialRampToValueAtTime(max(0.0002, s || 0.0002), t + a + d);
  if (s) {
    g.gain.setValueAtTime(s, t + a + d);
    g.gain.linearRampToValueAtTime(0.0001, t + a + d + r);
  }
}
function osc(type, f, t, dur, det = 0) {
  const o = AU.ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.detune.value = det;
  o.start(t);
  o.stop(t + dur);
  return o;
}
function noise(t, dur, type, f, q = 1) {
  const n = AU.ctx.createBufferSource();
  n.buffer = AU.nb;
  n.loop = true;
  n.start(t, Math.random());
  n.stop(t + dur);
  const b = AU.ctx.createBiquadFilter();
  b.type = type;
  b.frequency.setValueAtTime(f, t);
  b.Q.value = q;
  n.connect(b);
  return b;
}
const G = (...to) => {
  const g = AU.ctx.createGain();
  g.gain.value = 0;
  to.forEach((x) => x && g.connect(x));
  return g;
};
const LEADS = {
  keys: (f, t, d, v) => {
    const g = G(AU.m, AU.rv);
    env1(g, t, 0.004, v * 1.6, d + 0.25);
    osc('sine', f, t, d + 0.3).connect(g);
    const tine = G(g);
    env1(tine, t, 0.002, 0.6, 0.14);
    osc('sine', f * 3.01, t, 0.16).connect(tine);
  },
  guitar: (f, t, d, v) => {
    const g = G(AU.dist, AU.dl);
    env1(g, t, 0.004, v, 0.06, v * 0.65, d);
    const string = vib(osc('sawtooth', f, t, d + 0.1), t, d);
    string.frequency.setValueAtTime(f * (d > 0.28 ? 0.89 : 0.98), t);
    string.frequency.exponentialRampToValueAtTime(f, t + Math.min(0.085, d / 3));
    string.connect(g);
    osc('triangle', f, t, d + 0.1, 5).connect(g);
  },
  saw: (f, t, d, v) => {
    const lp = AU.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 2;
    lp.frequency.setValueAtTime(900, t);
    lp.frequency.linearRampToValueAtTime(4200, t + 0.05);
    lp.frequency.linearRampToValueAtTime(2200, t + d);
    const g = G(AU.m, AU.rv, AU.dl);
    env1(g, t, 0.012, v, 0.12, v * 0.7, 0.12);
    g.gain.cancelScheduledValues(t + 0.14);
    hold(g, t, d, v * 0.7);
    [-7, 7].forEach((x) => vib(osc('sawtooth', f, t, d + 0.2, x), t, d).connect(lp));
    lp.connect(g);
  },
  pulse: (f, t, d, v) => {
    const g = G(AU.m, AU.rv, AU.dl);
    env1(g, t, 0.006, v, 0.1, v * 0.6, 0.1);
    hold(g, t, d, v * 0.6);
    vib(osc('square', f, t, d + 0.2, -4), t, d).connect(g);
    vib(osc('triangle', f * 2, t, d + 0.2, 5), t, d).connect(g);
  },
  brass: (f, t, d, v) => {
    const lp = AU.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(500, t);
    lp.frequency.linearRampToValueAtTime(3400, t + 0.09);
    lp.frequency.linearRampToValueAtTime(1700, t + d);
    const g = G(AU.m, AU.rv, AU.dl);
    env1(g, t, 0.04, v, 0.1, v * 0.8, 0.1);
    hold(g, t, d, v * 0.8);
    [-9, 0, 9].forEach((x) => osc('sawtooth', f, t, d + 0.2, x).connect(lp));
    osc('sawtooth', f / 2, t, d + 0.2, 3).connect(lp);
    lp.connect(g);
  },
  flute: (f, t, d, v) => {
    const g = G(AU.m, AU.rv, AU.dl);
    env1(g, t, 0.06, v * 1.7, 0.1, v * 1.4, 0.1);
    hold(g, t, d, v * 1.4);
    vib(osc('triangle', f, t, d + 0.2), t, d).connect(g);
    vib(osc('sine', f * 2, t, d + 0.2, 3), t, d).connect(g);
    const n = noise(t, d + 0.1, 'bandpass', f * 2, 6),
      ng = G(g);
    env1(ng, t, 0.03, 0.35, d, 0.05, 0.1);
    n.connect(ng);
  },
  sine: (f, t, d, v) => {
    const g = G(AU.m, AU.rv, AU.dl);
    env1(g, t, 0.01, v * 1.9, 0.2, v * 1.1, 0.1);
    hold(g, t, d, v * 1.1);
    vib(osc('triangle', f, t, d + 0.2, -3), t, d).connect(g);
    const m = osc('sine', f * 2, t, d + 0.2),
      mg = G();
    env1(mg, t, 0.004, f * 1.2, 0.4);
    const c = osc('sine', f, t, d + 0.2, 4);
    m.connect(mg).connect(c.frequency);
    c.connect(g);
  },
  choir: (f, t, d, v) => {
    const g = G(AU.m, AU.rv, AU.rv, AU.dl);
    env1(g, t, 0.05, v * 1.5, 0.1, v * 1.2, 0.15);
    hold(g, t, d, v * 1.2);
    const b1 = AU.ctx.createBiquadFilter(),
      b2 = AU.ctx.createBiquadFilter();
    b1.type = b2.type = 'bandpass';
    b1.frequency.value = 900;
    b2.frequency.value = 2500;
    b1.Q.value = 1.4;
    b2.Q.value = 2.5;
    [-12, -3, 5, 13].forEach((x) => {
      const o = vib(osc('sawtooth', f, t, d + 0.2, x), t, d);
      o.connect(b1);
      o.connect(b2);
    });
    b1.connect(g);
    b2.connect(g);
  },
};
function hold(g, t, d, v) {
  g.gain.cancelScheduledValues(t + 0.16);
  g.gain.setValueAtTime(v, max(t + 0.16, t + d * 0.85));
  g.gain.linearRampToValueAtTime(0.0001, max(t + 0.2, t + d) + 0.08);
}
function vib(o, t, d) {
  if (d > 0.28) {
    o.detune.setValueAtTime(o.detune.value, t);
    const b = o.detune.value;
    for (let x = 0.22, i = 0; x < d; x += 0.085, i++) o.detune.linearRampToValueAtTime(b + (i % 2 ? -16 : 16), t + x);
  }
  return o;
}
function drum(k, t) {
  const c = AU.ctx;
  if (k === 'x') {
    const o = osc('sine', 150, t, 0.3),
      g = G(AU.m);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.11);
    env1(g, t, 0.002, 0.95, 0.26);
    o.connect(g);
    const n = noise(t, 0.03, 'highpass', 2500),
      h = G(AU.m);
    env1(h, t, 0.001, 0.2, 0.02);
    n.connect(h);
  } else if (k === 's' || k === 'g') {
    const v = k === 's' ? 0.55 : 0.14;
    const n = noise(t, 0.25, 'bandpass', 2100, 0.6),
      g = G(AU.m, k === 's' ? AU.rv : null);
    env1(g, t, 0.001, v, k === 's' ? 0.19 : 0.07);
    n.connect(g);
    const o = osc('triangle', 210, t, 0.12),
      h = G(AU.m);
    o.frequency.exponentialRampToValueAtTime(130, t + 0.08);
    env1(h, t, 0.001, v * 0.8, 0.1);
    o.connect(h);
  } else if (k === 'h' || k === 'o') {
    const n = noise(t, 0.3, 'highpass', 8200),
      g = G(AU.m);
    env1(g, t, 0.001, k === 'o' ? 0.16 : 0.1 + Math.random() * 0.03, k === 'o' ? 0.17 : 0.035);
    n.connect(g);
  } else if (k === 't') {
    const o = osc('sine', pick([130, 165, 196]), t, 0.3),
      g = G(AU.m, AU.rv);
    o.frequency.exponentialRampToValueAtTime(75, t + 0.2);
    env1(g, t, 0.002, 0.4, 0.24);
    o.connect(g);
  } else if (k === 'c') {
    const n = noise(t, 1.4, 'highpass', 4500),
      g = G(AU.m, AU.rv);
    env1(g, t, 0.001, 0.3, 1.2);
    n.connect(g);
  }
}
function seq() {
  const s = AU.song,
    c = AU.ctx;
  if (!s || !c || c.state !== 'running') return;
  if (AU.next < c.currentTime - 0.3) AU.next = c.currentTime + 0.05;
  const d16 = 60 / s.bpm / 4;
  while (AU.next < c.currentTime + 0.2) {
    if (AU.bgm) stepSong(s, AU.step, AU.next, d16);
    AU.next += d16;
    AU.step++;
  }
}
function stepSong(s, n, t, d) {
  const form = floor(n / s.steps.length) % 4;
  const { bar, beat: q, width, root, pitch, length, note } = s.steps[n % s.steps.length];
  const fusion = ['funk', 'break'].includes(s.groove);
  const metal = ['rock', 'dbl', 'ind'].includes(s.groove);
  const quiet = s.groove === 'none';
  if (fusion && q % 2) t += d * 0.12;
  if (!quiet) {
    for (const row of DR[s.groove]) {
      if (row[q] !== '.') drum(row[q], t);
    }
    if (bar === 7 && q >= width - 3) drum(q % 2 ? 't' : 's', t);
    if (bar === 0 && q === 0 && n) drum('c', t);
  }
  const riff = width === 14 ? [0, 3, 6, 8, 10, 12] : [0, 2, 3, 6, 8, 10, 11, 14];
  const accent = metal ? riff.includes(q) : fusion ? [0, 3, 6, 9, 12, 15].includes(q) : q % 8 === 0;
  if (accent) {
    const len = d * (metal ? 1.35 : fusion ? 2.3 : 7);
    const offset = fusion && q === 6 ? 12 : q >= width - 2 ? 7 : 0;
    const f = hz(root - 24 + offset);
    const g = G(AU.m);
    env1(g, t, 0.003, 0.48, len);
    osc('triangle', f, t, len + 0.02).connect(g);
    if (fusion) {
      const pop = G(g);
      env1(pop, t, 0.002, 0.55, 0.08);
      osc('sawtooth', f * 2, t, 0.1).connect(pop);
    }
    if (metal && form !== 2) {
      const palm = G(AU.dist);
      env1(palm, t, 0.002, 0.14, len * (q % 3 ? 0.75 : 1.8));
      for (const ratio of [2, 3, 4]) osc('sawtooth', f * ratio, t, len * 2).connect(palm);
    }
  }
  if (fusion && [2, 7, 11].includes(q)) {
    for (const i of [1, 2, 3]) LEADS.keys(hz(pitch(i)), t, d * 2, 0.035);
  } else if (!fusion && q === 0) {
    const g = G(AU.m, AU.rv);
    env1(g, t, d * 2, metal ? 0.035 : 0.065, width * d);
    for (const i of [0, 1, 2, 3]) osc('triangle', hz(pitch(i)), t, width * d + 0.5, i * 4 - 6).connect(g);
  }
  if (form === 2 && (metal || fusion)) {
    const run = [0, 1, 2, 4, 5, 4, 2, 1, 3, 2, 1, 0, 1, 2, 4, 5];
    if (q < width - 1 && (metal || q % 3)) {
      const voice = bar % 2 ? s.lead : 'guitar';
      LEADS[voice](hz(pitch(run[bar % 2 ? width - q - 1 : q])), t, d, 0.065);
    }
  } else if (note) {
    LEADS[s.lead](hz(note), t, length * d * 0.94, 0.09);
    if (form % 2) LEADS.sine(hz(nearest(note - 3, s.ch[bar])), t, length * d, 0.032);
  }
}
function nearest(m, ch) {
  for (let k = 0; k < 5; k++) for (const x of ch.q) if ((((m - k - ch.r - x) % 12) + 12) % 12 === 0) return m - k;
  return m - 5;
}
const last = {};
function sfx(n, v = 1) {
  const c = AU.ctx;
  if (!c || !AU.sfx || c.state !== 'running' || SIM.on) return;
  const t = c.currentTime,
    gap = { shot: 0.07, hit: 0.05, boom: 0.05, lock: 0.04, laser: 0.05, big: 0.2, eshot: 0.08 }[n] || 0.03;
  if (t - (last[n] || 0) < gap) return;
  last[n] = t;
  const O = AU.s;
  const tone = (ty, f0, f1, d, vol, o = O) => {
    const x = osc(ty, f0, t, d + 0.05),
      g = G(o);
    x.frequency.exponentialRampToValueAtTime(max(20, f1), t + d);
    env1(g, t, 0.003, vol * v, d);
    x.connect(g);
  };
  const nz = (ty, f0, f1, d, vol, q = 1, o = O) => {
    const x = noise(t, d + 0.05, ty, f0, q),
      g = G(o, d > 0.5 ? AU.rvs : null);
    x.frequency.exponentialRampToValueAtTime(max(30, f1), t + d);
    env1(g, t, 0.002, vol * v, d);
    x.connect(g);
  };
  const chime = (notes, spacing) => notes.forEach((m, i) => {
    const at = t + i * spacing;
    const g = G(O, AU.rvs);
    env1(g, at, 0.003, 0.105 * v, 0.23);
    osc('sine', hz(m), at, 0.25).connect(g);
    osc('triangle', hz(m) * 2.01, at, 0.13).connect(g);
  });
  ({
    shot() {
      tone('triangle', 1040, 170, 0.085, 0.075);
      tone('sine', 2080, 700, 0.036, 0.035);
    },
    laser() {
      tone('triangle', 1850, 105, 0.46, 0.18);
      nz('bandpass', 4300, 510, 0.32, 0.17, 5);
    },
    lock() {
      tone('sine', 880 + 180 * v, 1760 + 360 * v, 0.09, 0.12);
    },
    hit() {
      tone('triangle', 740, 85, 0.055, 0.09);
      nz('highpass', 6200, 1700, 0.067, 0.065);
    },
    boom() {
      tone('triangle', 210, 45, 0.26, 0.36);
      nz('bandpass', 1900, 100, 0.55, 0.48, 0.55);
    },
    big() {
      nz('highpass', 850, 4200, 0.19, 0.36);
      nz('lowpass', 1900, 85, 1.86, 0.82);
      tone('triangle', 170, 32, 1.4, 0.69);
    },
    item() { chime([71, 78, 81, 85, 90], 0.045); },
    hurt() {
      tone('square', 270, 48, 0.27, 0.14);
      tone('triangle', 382, 68, 0.33, 0.23);
      nz('bandpass', 4400, 220, 0.46, 0.4);
    },
    bomb() {
      nz('lowpass', 7600, 80, 1.85, 0.8);
      tone('sine', 195, 26, 1.35, 0.72);
      tone('triangle', 120, 2100, 0.52, 0.22);
    },
    warn() {
      tone('square', 392, 392, 0.32, 0.1);
      tone('triangle', 554, 784, 0.48, 0.23);
    },
    charge() {
      tone('triangle', 155, 1660, 0.92, 0.19);
      tone('sine', 3320, 1660, 0.92, 0.09);
      nz('bandpass', 420, 3400, 0.84, 0.18, 4);
    },
    beam() {
      tone('square', 114, 72, 1.3, 0.1);
      tone('triangle', 230, 144, 1.3, 0.2);
      nz('highpass', 900, 4200, 0.92, 0.17);
    },
    ui() { chime([79], 0); },
    ok() { chime([74, 81], 0.06); },
    view() {
      nz('bandpass', 2800, 240, 0.56, 0.19, 2);
      tone('sine', 240, 720, 0.3, 0.06);
    },
    eshot() { tone('sawtooth', 280, 760, 0.12, 0.035); },
    splash() {
      nz('highpass', 1200, 6400, 0.82, 0.25);
      nz('lowpass', 920, 180, 1.42, 0.44);
    },
    warp() {
      for (const f of [98, 147, 196]) tone('triangle', f, f * 14, 0.62, 0.1);
      nz('bandpass', 6200, 180, 0.78, 0.32);
    },
    rumble() {
      tone('triangle', 72, 36, 1.95, 0.42);
      tone('sine', 76, 39, 1.95, 0.36);
      nz('lowpass', 460, 90, 1.64, 0.48);
    },
    fly() {
      nz('bandpass', 2100, 180, 1.04, 0.42, 1.4);
      tone('triangle', 430, 84, 0.86, 0.135);
    },
  })[n]?.();
}
const SIM = { on: false };
