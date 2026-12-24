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
const midi = (n) => {
  const m = /^([a-g][#b]?)(\d)$/.exec(n);
  return NOTE[m[1]] + 12 * (+m[2] + 1);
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
// melody: note:length in 16ths, 8 bars of 16
const SONGS = {
  title: {
    bpm: 92,
    pr: 'd:m9 a#:M7 f:M9 c:M d:m9 a#:M7 g:m7 a:7',
    lead: 'brass',
    dr: 'slow',
    bs: 'long',
    mel: 'd5:6 e5:2 f5:4 a5:4 g5:6 f5:2 d5:8 c5:6 f5:2 a5:4 c6:4 g5:12 e5:4 f5:6 g5:2 a5:4 d6:4 d6:6 c6:2 bb5:4 f5:4 g5:6 a5:2 bb5:4 d6:4 c#6:8 a5:8',
  },
  s0: {
    bpm: 132,
    pr: 'a:m9 f:M7 g:M9 e:m7 a:m9 f:M7 d:m7 e:7',
    lead: 'saw',
    dr: 'funk',
    bs: 'slap',
    mel: 'a4:3 c5:3 e5:4 d5:2 c5:2 e5:2 a5:6 g5:2 e5:4 c5:4 d5:3 g5:3 b5:4 a5:2 g5:2 d5:2 e5:12 -:4 c5:3 e5:3 a5:4 g5:2 a5:2 c6:2 b5:3 a5:3 f5:4 e5:2 f5:2 a5:2 f5:3 a5:3 d6:4 c6:2 a5:2 f5:2 e5:4 g#5:4 b5:8',
  },
  s1: {
    bpm: 126,
    pr: 'd:M9 a:M b:m7 g:M7 d:M9 a:M g:M7 a:s4',
    lead: 'pulse',
    dr: 'four',
    bs: 'oct',
    mel: 'f#5:4 a5:4 d6:6 c#6:2 b5:4 a5:4 e5:8 d5:4 f#5:4 b5:6 a5:2 g5:12 f#5:2 g5:2 a5:4 f#5:2 a5:2 d6:6 e6:2 c#6:6 b5:2 a5:8 b5:4 g5:2 b5:2 d6:4 b5:4 c#6:4 e6:4 a5:8',
  },
  s2: {
    bpm: 144,
    pr: 'e:m9 c:M7 d:M b:m7 e:m9 c:M7 a:m7 b:7',
    lead: 'brass',
    dr: 'rock',
    bs: 'eight',
    mel: 'e5:2 g5:2 b5:6 a5:2 g5:4 e5:2 g5:2 c6:6 b5:2 g5:4 f#5:2 a5:2 d6:6 c6:2 a5:4 b5:12 f#5:4 g5:2 b5:2 e6:6 d6:2 b5:4 c6:4 b5:4 g5:4 e5:4 a5:2 c6:2 e6:4 d6:4 c6:4 b5:8 d#6:8',
  },
  s3: {
    bpm: 104,
    pr: 'd:m eb:M7 d:m c:m7 d:m eb:M7 g:m7 a:7',
    lead: 'flute',
    dr: 'trib',
    bs: 'long',
    mel: 'd5:6 eb5:2 d5:2 c5:2 d5:4 g5:6 f5:2 eb5:8 f5:4 a5:4 g5:2 f5:2 eb5:2 f5:2 d5:4 eb5:4 c5:8 d5:6 f5:2 a5:4 bb5:4 g5:6 bb5:2 eb6:8 d6:4 bb5:4 g5:4 a5:4 c#6:8 a5:8',
  },
  s4: {
    bpm: 138,
    pr: 'c:m9 ab:M7 bb:M9 g:m7 c:m9 ab:M7 f:m9 g:7',
    lead: 'saw',
    dr: 'rock',
    bs: 'gal',
    mel: 'c5:8 g5:8 eb5:4 f5:4 ab5:8 d5:4 f5:4 bb5:8 g5:10 f5:2 eb5:2 d5:2 eb5:4 g5:4 c6:6 d6:2 eb6:6 d6:2 c6:4 ab5:4 f5:4 ab5:4 c6:4 d6:4 b5:8 g5:8',
  },
  s5: {
    bpm: 116,
    pr: 'b:m9 g:M7 e:m9 f#:7 b:m9 g:M7 a:M9 f#:7',
    lead: 'sine',
    dr: 'break',
    bs: 'slap',
    mel: 'f#5:6 d5:2 b4:8 b4:4 d5:4 f#5:4 a5:4 g5:6 f#5:2 e5:8 f#5:8 c#5:4 f#5:4 d5:2 f#5:2 b5:8 a5:4 b5:6 a5:2 f#5:4 d5:4 e5:4 a5:4 c#6:4 b5:4 a#5:8 f#5:8',
  },
  s6: {
    bpm: 150,
    pr: 'g:m7 g:m7 eb:M7 f:M g:m7 bb:M c:m7 d:7',
    lead: 'pulse',
    dr: 'ind',
    bs: 'eight',
    mel: 'g4:2 bb4:2 d5:2 g5:4 f5:2 d5:4 c5:2 d5:2 f5:4 d5:8 eb5:2 g5:2 bb5:4 a5:4 g5:4 a5:6 f5:2 c5:8 g5:2 bb5:2 d6:6 c6:2 bb5:4 d6:4 c6:2 bb5:2 f5:8 eb5:2 g5:2 c6:4 d6:4 eb6:4 d6:8 f#5:8',
  },
  s7: {
    bpm: 140,
    pr: 'f:m9 c#:M7 eb:M c:7 f:m9 c#:M7 bb:m9 c:7',
    lead: 'choir',
    dr: 'break',
    bs: 'gal',
    mel: 'f5:4 ab5:4 c6:4 b5:4 db6:6 c6:2 ab5:8 g5:4 bb5:4 eb6:4 db6:4 c6:8 e5:8 f5:2 ab5:2 c6:2 f6:6 eb6:4 db6:4 f6:4 ab5:8 bb5:4 db6:4 f6:4 db6:4 e6:8 c6:8',
  },
  boss: {
    bpm: 160,
    pr: 'e:m7 e:m7 f:M7 f:M7 e:m7 e:m7 c:M7 b:7',
    lead: 'saw',
    dr: 'dbl',
    bs: 'gal',
    mel: 'e5:2 e5:2 g5:2 e5:2 bb5:4 a5:4 g5:2 e5:2 d5:2 e5:10 f5:2 f5:2 a5:2 f5:2 c6:4 b5:4 a5:2 f5:2 e5:2 f5:10 e5:2 g5:2 b5:4 e6:4 d6:4 b5:2 g5:2 a5:2 b5:10 c6:4 e6:4 d6:4 c6:4 b5:8 d#6:8',
  },
  end: {
    bpm: 84,
    pr: 'g:M9 d:M e:m9 c:M7 g:M9 b:m7 c:M9 d:s4',
    lead: 'flute',
    dr: 'none',
    bs: 'long',
    mel: 'd5:4 g5:4 b5:6 a5:2 a5:4 f#5:4 d5:8 e5:4 g5:4 b5:6 d6:2 c6:8 g5:8 d5:4 g5:4 b5:6 d6:2 d6:4 c#6:4 b5:8 e6:6 d6:2 c6:4 g5:4 a5:16',
  },
};
SONGS.last = { ...SONGS.boss, bpm: 172, tr: 1, lead: 'choir' };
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
const BS = {
  long: '0.......7.......',
  slap: '0..0..12.0..7.10',
  oct: '0.120.120.120.12',
  eight: '0.0.0.0.0.0.7.10',
  gal: '0.000.000.000.00',
};
const parseBass = (s) => {
  const o = [];
  for (let i = 0; i < s.length;) {
    if (s[i] === '.') {
      o.push(null);
      i++;
    } else if (s[i] === '1' && i + 1 < s.length && '02'.includes(s[i + 1])) {
      o.push(+s.slice(i, i + 2));
      i += 2;
    } else {
      o.push(+s[i]);
      i++;
    }
  }
  while (o.length < 16) o.push(null);
  return o.slice(0, 16);
};
for (const k in SONGS) {
  const s = SONGS[k];
  s.ch = s.pr.split(' ').map((x) => {
    const [a, b] = x.split(':');
    return { r: NOTE[a] + (s.tr || 0), q: CHQ[b] };
  });
  s.m = {};
  let p = 0;
  for (const t of s.mel.split(' ')) {
    const [n, l] = t.split(':');
    if (n !== '-') s.m[p] = [midi(n) + (s.tr || 0), +l];
    p += +l;
  }
  s.len = p;
  s.b = parseBass(BS[s.bs]);
  s.d = DR[s.dr];
  const R = rng(k.charCodeAt(0) * 31 + k.length + (k.charCodeAt(1) || 0) * 7);
  // solo section: motif over chord tones, answered every other bar
  s.solo = [];
  const mot = [0, 1].map(() => Array.from({ length: 16 }, (_, i) => (i % 4 === 0 || R() < 0.72 ? (R() * 6) | 0 : -1)));
  for (let b = 0; b < 8; b++) {
    const c = s.ch[b],
      mo = mot[b % 4 === 3 ? 1 : b % 2 && R() < 0.5 ? 1 : 0];
    for (let i = 0; i < 16; i++) {
      const v = mo[i];
      s.solo.push(v < 0 ? null : 72 + ((c.r + 12 - 0) % 12) - (c.r % 12 > 6 ? 12 : 0) + c.q[v % 4] + (v > 3 ? 12 : 0));
    }
  }
}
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
  const form = floor(n / 128) % 4,
    i = n % 128,
    b = floor(i / 16),
    q = i % 16,
    ch = s.ch[b],
    sw = (q % 2) * d * (s.dr === 'funk' || s.dr === 'break' ? 0.14 : 0);
  t += sw;
  const fill = b === 7 && q >= 12 && s.dr !== 'none';
  for (const r of s.d) {
    const k = r[q];
    if (k !== '.') drum(fill && k !== 'x' ? 's' : k, t);
  }
  if (i === 0 && n) drum('c', t);
  const bn = s.b[q];
  if (bn !== null) {
    const m = (ch.r % 12) + 28 + (ch.r % 12 < 4 ? 12 : 0) + bn;
    const len = s.bs === 'long' ? d * 7 : d * 1.7;
    const lp = c_lp(t, s.bs === 'long' ? 500 : 1500, len);
    const g = G(AU.m);
    env1(g, t, 0.004, 0.42, len);
    osc('sawtooth', hz(m), t, len + 0.1).connect(lp);
    osc('square', hz(m), t, len + 0.1, 4).connect(lp);
    osc('sine', hz(m), t, len + 0.1).connect(lp);
    lp.connect(g);
  }
  if (q === 0) {
    const D = d * 16;
    const lp = AU.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(600, t);
    lp.frequency.linearRampToValueAtTime(1500, t + D * 0.5);
    lp.frequency.linearRampToValueAtTime(700, t + D);
    const g = G(AU.m, AU.rv);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.055, t + 0.12);
    g.gain.setValueAtTime(0.055, t + D * 0.85);
    g.gain.linearRampToValueAtTime(0.0001, t + D + 0.15);
    ch.q.forEach((x, j) =>
      osc('sawtooth', hz(48 + (ch.r % 12) + (ch.r % 12 > 7 ? -12 : 0) + x + 12), t, D + 0.2, j % 2 ? 9 : -9).connect(lp),
    );
    lp.connect(g);
  }
  if ((s.dr === 'rock' || s.dr === 'dbl' || s.dr === 'ind') && (q === 0 || q === 6 || q === 10) && form !== 2) {
    const g = G(AU.dist);
    env1(g, t, 0.004, 0.11, d * 3.2);
    [0, 7, 12].forEach((x) => osc('sawtooth', hz(40 + ((ch.r + 8) % 12) + x), t, d * 4).connect(g));
  }
  const ar = [0, 2, 1, 3, 2, 1, 3, 2][q % 8],
    am = 60 + (ch.r % 12) + ch.q[ar] + (q > 7 ? 12 : 0);
  {
    const g = G(AU.m, AU.dl);
    env1(g, t, 0.003, form === 2 ? 0.018 : 0.035, d * 1.6);
    osc('square', hz(am), t, d * 2).connect(g);
  }
  if (form === 2) {
    const m = s.solo[i];
    if (m) LEADS[s.lead === 'choir' || s.lead === 'brass' ? 'saw' : s.lead](hz(m), t, d * 1.2, 0.055);
  } else {
    const m = s.m[i];
    if (m) {
      LEADS[s.lead](hz(m[0]), t, m[1] * d * 0.94, 0.075);
      if (form === 1 || form === 3) {
        const h = nearest(m[0] - 3, ch);
        LEADS.sine(hz(h), t, m[1] * d * 0.9, 0.022);
      }
    }
  }
}
function nearest(m, ch) {
  for (let k = 0; k < 5; k++) for (const x of ch.q) if ((((m - k - ch.r - x) % 12) + 12) % 12 === 0) return m - k;
  return m - 5;
}
function c_lp(t, f, l) {
  const lp = AU.ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.Q.value = 5;
  lp.frequency.setValueAtTime(f, t);
  lp.frequency.exponentialRampToValueAtTime(180, t + l);
  return lp;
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
  ({
    shot() {
      tone('square', 1500, 420, 0.05, 0.045);
      nz('highpass', 5000, 3000, 0.03, 0.04);
    },
    laser() {
      tone('sawtooth', 2400, 240, 0.38, 0.12);
      tone('sine', 3200, 500, 0.3, 0.1);
    },
    lock() {
      tone('square', 1300 + 400 * v, 1500 + 400 * v, 0.05, 0.07);
    },
    hit() {
      nz('bandpass', 3800, 1500, 0.04, 0.09, 2);
    },
    boom() {
      nz('lowpass', 2600, 120, 0.42, 0.55);
      tone('sine', 140, 38, 0.32, 0.45);
    },
    big() {
      nz('lowpass', 3600, 60, 1.5, 1);
      tone('sine', 110, 24, 1.2, 0.9);
      nz('bandpass', 900, 120, 0.9, 0.5);
    },
    item() {
      [0, 4, 7, 12].forEach((x, i) => setTimeout(() => AU.ctx && blip(hz(76 + x)), i * 50));
    },
    hurt() {
      tone('sawtooth', 500, 60, 0.4, 0.3);
      nz('lowpass', 2000, 150, 0.35, 0.5);
    },
    bomb() {
      nz('bandpass', 200, 5000, 0.7, 0.7);
      tone('sawtooth', 60, 900, 0.7, 0.25);
      tone('sine', 90, 28, 1.6, 0.9);
    },
    warn() {
      tone('sawtooth', 620, 440, 0.42, 0.24);
      tone('square', 310, 220, 0.42, 0.12);
    },
    charge() {
      tone('sawtooth', 90, 1100, 0.8, 0.12);
      tone('sine', 180, 2200, 0.8, 0.1);
    },
    beam() {
      tone('sawtooth', 210, 130, 1, 0.2);
      nz('bandpass', 1600, 900, 1, 0.3);
    },
    ui() {
      tone('triangle', 880, 1320, 0.07, 0.2);
    },
    ok() {
      tone('triangle', 660, 1320, 0.09, 0.22);
      tone('square', 990, 1980, 0.16, 0.06);
    },
    view() {
      nz('bandpass', 400, 2600, 0.7, 0.22, 1.5);
    },
    eshot() {
      tone('triangle', 620, 300, 0.07, 0.05);
    },
    splash() {
      nz('lowpass', 5200, 260, 1.1, 0.5, 0.6);
      nz('bandpass', 900, 300, 0.7, 0.3, 0.7);
    },
    warp() {
      tone('sine', 90, 2600, 0.35, 0.22);
      nz('bandpass', 500, 6000, 0.4, 0.3, 1.2);
      tone('sawtooth', 1800, 60, 0.5, 0.08);
    },
    rumble() {
      tone('sine', 46, 30, 1.8, 0.6);
      nz('lowpass', 240, 60, 1.8, 0.5);
    },
    fly() {
      nz('bandpass', 300, 1400, 1.2, 0.5, 0.8);
    },
  })[n]?.();
}
function blip(f) {
  const t = AU.ctx.currentTime,
    g = G(AU.s, AU.rvs);
  env1(g, t, 0.003, 0.14, 0.16);
  osc('triangle', f, t, 0.2).connect(g);
}
const SIM = { on: false };
