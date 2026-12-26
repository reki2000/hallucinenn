// Generated recordings. Keep only the current long track decoded.
const AU = { ctx: null, bgm: true, sfx: true, want: null, playing: null, request: 0 };
const SIM = { on: false };
const effects = {
  // gain, minimum interval in seconds
  shot: [0.085, 0.12], laser: [0.39, 0.13], lock: [0.18, 0.085], hit: [0.14, 0.12],
  big: [0.86, 0.55], item: [0.55, 0.15], hurt: [0.65, 0.22],
  bomb: [0.88, 0.6], warn: [0.52, 0.7], charge: [0.42, 0.25], beam: [0.6, 0.32],
  ui: [0.24, 0.06], ok: [0.32, 0.09], view: [0.35, 0.4], eshot: [0.095, 0.18],
  splash: [0.54, 0.24], warp: [0.6, 0.5], rumble: [0.5, 1], fly: [0.54, 0.4],
  breach: [0.95, 1.5],
};
const samples = new Map();
const last = {};
async function recording(key, signal) {
  const res = await fetch('audio/' + key + '.mp3', { signal });
  if (!res.ok) throw Error(key + ': ' + res.status);
  return AU.ctx.decodeAudioData(await res.arrayBuffer());
}
function effectBuffer(key) {
  if (!samples.has(key)) {
    samples.set(key, recording(key).catch((error) => {
      samples.delete(key);
      console.warn(error);
    }));
  }
  return samples.get(key);
}
function initAudio() {
  if (AU.ctx) {
    if (AU.ctx.state === 'suspended') AU.ctx.resume();
    return;
  }
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return;
  const c = AU.ctx = new C({ latencyHint: 'interactive' });
  const master = AU.master = c.createDynamicsCompressor();
  master.threshold.value = -6;
  master.knee.value = 6;
  master.ratio.value = 10;
  master.attack.value = 0.003;
  master.release.value = 0.16;
  master.connect(c.destination);
  AU.musicBus = c.createGain();
  AU.musicBus.connect(master);
  c.resume();
  playSong(AU.want);
  for (const key in effects) effectBuffer(key);
}
// One-shot intro lengths in frames at the 48 kHz mastering rate.
// Stages 3, 4 and 7 have eight bars. The other stages have four.
const introFrames = {
  s0: 320000, s1: 365714, s2: 590769, s3: 677647,
  s4: 333913, s5: 590769, s6: 544865, s7: 390508,
  'emerald-bass': 410880,
};
function playSong(key) {
  AU.want = key;
  const c = AU.ctx;
  if (!c) return;
  const target = AU.bgm ? key : null;
  if (AU.playing?.key === target || (target && AU.loading === target)) return;
  const request = ++AU.request;
  AU.loading = target;
  AU.abort?.abort();
  if (AU.playing) {
    const { source, gain } = AU.playing;
    gain.gain.cancelScheduledValues(c.currentTime);
    gain.gain.linearRampToValueAtTime(0, c.currentTime + 0.22);
    source.stop(c.currentTime + 0.23);
    AU.playing = null;
  }
  if (!target) return;
  AU.abort = new AbortController();
  recording(target, AU.abort.signal).then((buffer) => {
    if (request !== AU.request) return;
    startRecording(target, buffer, 0);
  }).catch((error) => {
    if (request !== AU.request) return;
    console.warn(error);
    if (!$('music').hidden) $('now-playing').textContent = 'Load failed · select track to retry';
  }).finally(() => {
    if (request === AU.request) AU.loading = null;
  });
}
function startRecording(target, buffer, offset) {
  const c = AU.ctx;
  const source = c.createBufferSource(), gain = c.createGain();
  source.buffer = buffer;
  // Stages 1 and 7 loop on the downbeat. Other tails include one second of the loop.
  source.loopStart = (introFrames[target] || 0) / 48000 + (target === 's0' || target === 's6' ? 0 : 1);
  source.loop = true;
  gain.gain.setValueAtTime(0, c.currentTime);
  gain.gain.linearRampToValueAtTime(0.68, c.currentTime + 0.07);
  source.connect(gain).connect(AU.musicBus);
  source.start(0, offset);
  AU.playing = { key: target, source, gain, origin: c.currentTime - offset };
}

function songPosition() {
  if (!AU.playing) return 0;
  const { source, origin } = AU.playing;
  const elapsed = AU.ctx.currentTime - origin;
  const duration = source.buffer.duration;
  return elapsed < duration ? elapsed : source.loopStart + (elapsed - duration) % (duration - source.loopStart);
}

function seekSong(seconds) {
  if (!AU.playing) return;
  const { source, key, gain } = AU.playing;
  const now = AU.ctx.currentTime;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setTargetAtTime(0, now, 0.004);
  source.stop(now + 0.02);
  startRecording(key, source.buffer, clamp(seconds, 0, source.buffer.duration - 0.001));
}

async function sfx(key, volume = 1, preview = false) {
  const c = AU.ctx;
  if (!c || (!preview && !AU.sfx) || SIM.on) return;
  if (key === 'boom') return smallExplosion(c, volume);
  if (!effects[key]) return;
  const t = c.currentTime, [level, gap] = effects[key];
  if (!preview && t - (last[key] ?? -Infinity) < gap) return;
  last[key] = t;
  const buffer = await effectBuffer(key);
  if (!buffer || SIM.on || (preview ? $('music').hidden : !AU.sfx || last[key] !== t || c.currentTime - t > 0.3)) return;
  const source = c.createBufferSource(), gain = c.createGain();
  source.buffer = buffer;
  // Lock count controls pitch, never the volume of a stack of overlapping pings.
  if (key === 'lock') {
    source.playbackRate.value = 2 ** (Math.min(7, volume - 1) / 12);
    volume = 1;
  }
  gain.gain.value = level * volume;
  source.connect(gain).connect(AU.master);
  source.start();
}

// Original short explosion used for frequent small kills.
function smallExplosion(c, volume) {
  const t = c.currentTime;
  if (t - (last.boom ?? -Infinity) < 0.10) return;
  last.boom = t;
  if (!AU.noise) {
    AU.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const data = AU.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  function envelope(node, attack, peak, decay) {
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(peak * volume, t + attack);
    gain.gain.exponentialRampToValueAtTime(0.0002, t + attack + decay);
    node.connect(gain).connect(AU.master);
  }
  const osc = c.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(210, t);
  osc.frequency.exponentialRampToValueAtTime(45, t + 0.26);
  envelope(osc, 0.018, 0.24, 0.28);
  osc.start(t);
  osc.stop(t + 0.31);
  const noise = c.createBufferSource(), filter = c.createBiquadFilter();
  noise.buffer = AU.noise;
  filter.type = 'bandpass';
  filter.Q.value = 0.55;
  filter.frequency.setValueAtTime(1100, t);
  filter.frequency.exponentialRampToValueAtTime(100, t + 0.55);
  noise.connect(filter);
  envelope(filter, 0.024, 0.23, 0.55);
  noise.start(t, Math.random(), 0.6);
}
