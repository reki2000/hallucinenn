// Generated recordings. Keep only the current long track decoded.
const AU = { ctx: null, bgm: true, sfx: true, want: null, playing: null, request: 0 };
const effects = {
  // name in music mode, gain, minimum interval in seconds
  dock: ['Magnetic coupling', 0.9, 0.25],
  down: ['Reactor failure', 1.55, 0.8],
  impact: ['Hull crash', 1.9, 1],
  shot: ['Main shot', 0.085, 0.12],
  laser: ['Homing laser', 0.39, 0.13],
  lock: ['Target lock', 0.075, 0.085],
  hit: ['Impact', 0.14, 0.12],
  eshot: ['Enemy shot', 0.095, 0.18],
  big: ['Large explosion', 0.86, 0.55],
  hurt: ['Damage', 0.65, 0.22],
  item: ['Power-up', 0.55, 0.15],
  bomb: ['Bomb', 0.88, 0.6],
  warn: ['Warning', 0.52, 0.7],
  charge: ['Charge', 0.42, 0.25],
  beam: ['Beam', 0.6, 0.32],
  view: ['Camera shift', 0.35, 0.4],
  warp: ['Warp', 0.6, 0.5],
  fly: ['Flyby', 0.54, 0.4],
  splash: ['Splash', 0.54, 0.24],
  rumble: ['Rumble', 0.5, 1],
  breach: ['Leviathan', 0.95, 1.5],
  ui: ['Menu move', 0.24, 0.06],
  ok: ['Confirm', 0.32, 0.09],
};
const samples = new Map();
const last = {};
async function recording(key, signal) {
  const res = await fetch('audio/' + key + '.mp3' + (key === 's0' ? '?v=turn1' : key === 'dock' ? '?v=hall1' : ''), { signal });
  if (!res.ok) throw Error(key + ': ' + res.status);
  return AU.ctx.decodeAudioData(await res.arrayBuffer());
}
function effectBuffer(key) {
  if (!samples.has(key)) {
    samples.set(
      key,
      (key === 'lock' ? Promise.resolve(lockTone()) : recording(key)).catch((error) => {
        samples.delete(key);
        console.warn(error);
      }),
    );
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
  const c = (AU.ctx = new C({ latencyHint: 'interactive' }));
  const master = (AU.master = c.createDynamicsCompressor());
  master.threshold.value = -6;
  master.knee.value = 6;
  master.ratio.value = 10;
  master.attack.value = 0.003;
  master.release.value = 0.16;
  master.connect(c.destination);
  AU.musicBus = c.createGain();
  AU.duck = c.createGain();
  AU.musicBus.connect(AU.duck).connect(master);
  c.resume();
  playSong(AU.want);
  for (const key in effects) effectBuffer(key);
}
// One-shot intro lengths in frames at the 48 kHz mastering rate.
// Stages 3, 4 and 7 have eight bars. The other stages have four.
const introFrames = {
  s0: 313600,
  s1: 365714,
  s2: 590769,
  s3: 677647,
  s4: 333913,
  s5: 590769,
  s6: 544865,
  s7: 390508,
  'emerald-bass': 410880,
};
function playSong(key, fade = 0.22) {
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
    gain.gain.setValueAtTime(gain.gain.value, c.currentTime);
    gain.gain.linearRampToValueAtTime(0, c.currentTime + fade);
    source.stop(c.currentTime + fade + 0.01);
    AU.playing = null;
  }
  if (!target) return;
  AU.abort = new AbortController();
  const audio = target === 'clearB' ? effectBuffer(target) : recording(target, AU.abort.signal);
  audio
    .then((buffer) => {
      if (!buffer) throw Error('Missing recording: ' + target);
      if (request !== AU.request) return;
      startRecording(target, buffer, 0);
    })
    .catch((error) => {
      if (request !== AU.request) return;
      console.warn(error);
      if (!$('music').hidden) $('now-playing').textContent = 'Load failed · select track to retry';
    })
    .finally(() => {
      if (request === AU.request) AU.loading = null;
    });
}
function startRecording(target, buffer, offset) {
  const c = AU.ctx;
  const source = c.createBufferSource(),
    gain = c.createGain();
  source.buffer = buffer;
  // Stage 1 wraps within the shared drum pickup. Stage 7 wraps on the downbeat.
  // Other tails include one second of the loop.
  source.loopStart = (introFrames[target] || 0) / 48000 + (target === 's0' || target === 's6' ? 0 : 1);
  source.loop = !target.startsWith('clear') || !$('music').hidden;
  if (target.startsWith('clear')) source.loopStart = 0;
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
  return elapsed < duration ? elapsed : source.loopStart + ((elapsed - duration) % (duration - source.loopStart));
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

// Separate cooldowns for gameplay sounds that share a sample with scenery or enemy fire.
const combatSounds = {
  playerLaser: ['Laser', 'eshot', 0.5, 180],
  bullets: ['Shots', 'shot', 1, 160],
  homing: ['Homing', 'laser', 1, 160],
  enemyHit: ['Enemy hit', 'hit', 0.6, 180],
  enemyBlast: ['Enemy explosion', 'big', 0.55, 140],
  bossLaser: ['Boss laser', 'beam', 1, 150],
};
const combatLevels = {};
function combatSfx(id, audition = false) {
  const [, key, volume, initial] = combatSounds[id];
  const level = combatLevels[id] ?? initial;
  const scale = volume * level / 100;
  if (audition) return previewCombat(key, scale);
  if (scale) return sfx(key, scale, false, id);
}

// A paused game keeps its music and narration suspended during previews.
let previewContext, previewSource;
function stopCombatPreview() {
  if (previewSource?.buffer) previewSource.stop();
  previewSource = null;
}
async function previewCombat(key, scale) {
  stopCombatPreview();
  if (!scale || !AU.ctx || !AU.sfx) return;
  const c = (previewContext ??= new (window.AudioContext || window.webkitAudioContext)());
  c.resume();
  const source = (previewSource = c.createBufferSource());
  const buffer = await effectBuffer(key);
  if (!buffer || source !== previewSource || $('display').hidden) return;
  source.buffer = buffer;
  const gain = c.createGain();
  gain.gain.value = effects[key][1] * scale * 0.32;
  source.connect(gain).connect(c.destination);
  source.start();
}

async function sfx(key, volume = 1, preview = false, channel = key) {
  const c = AU.ctx;
  if (!c || (!preview && !AU.sfx) || SIM.on) return;
  // The collision starts the clear phase before the sample promise resolves.
  const finale = key === 'down' || key === 'impact';
  const silent = () =>
    !preview &&
    ((gm.state === 'opening' && (AU.film?.clock || 0) < 3.8) ||
      (gm.state === 'play' &&
        !finale &&
        (gm.phase === 'clear' || gm.boss?.die !== undefined || (gm.phase === 'warn' && key !== 'warn'))));
  if (silent()) return;
  if (!effects[key]) return;
  const t = c.currentTime,
    [, level, gap] = effects[key];
  if (!preview && t - (last[channel] ?? -Infinity) < gap) return;
  last[channel] = t;
  const buffer = await effectBuffer(key);
  if (!buffer || SIM.on || silent() || (preview ? $('music').hidden : !AU.sfx || last[channel] !== t || c.currentTime - t > 0.3))
    return;
  const source = c.createBufferSource(),
    gain = c.createGain();
  source.buffer = buffer;
  const mix = preview ? 1 : gm.state === 'opening' || gm.state === 'end' ? 0.08 : finale ? 0.55 : 0.32;
  const docking = key === 'dock' && !preview;
  gain.gain.value = level * volume * (docking ? 0.92 : mix);
  // A group of clamps shares the first motor sweep. Keep subsequent
  // latch impacts on the same timeline, skipping the overlapping wind-ups.
  const linked = docking && t - (AU.lastMotor ?? -Infinity) < 0.8;
  if (docking) AU.lastMotor = t;
  source.connect(gain).connect(AU.master);
  if (linked) {
    const at = c.currentTime + 0.48;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(level * volume * 0.92, at + 0.045);
    source.start(at, 0.48);
  } else source.start();
}

// One pitch, shorter than the targeting interval, with a soft onset and release.
function lockTone() {
  const c = AU.ctx,
    b = c.createBuffer(1, Math.round(c.sampleRate * 0.068), c.sampleRate);
  const data = b.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    const t = i / c.sampleRate;
    data[i] = Math.sin(2 * Math.PI * 880 * t) * Math.sin((Math.PI * i) / data.length) ** 2;
  }
  return b;
}

// Only the current scene owns the narration and the music ducking envelope.
function stopLine() {
  const line = AU.line;
  AU.line = null;
  line?.source?.stop();
  if (AU.duck) AU.duck.gain.setTargetAtTime(1, AU.ctx.currentTime, 0.22);
}
async function speakLine(key) {
  stopLine();
  const c = AU.ctx;
  if (!c || SIM.on || gm.demo || !(AU.sfx || AU.bgm)) return;
  const line = (AU.line = {});
  const buffer = await effectBuffer(key);
  if (AU.line !== line) return;
  if (!buffer) return stopLine();
  const source = (line.source = c.createBufferSource());
  source.buffer = buffer;
  source.connect(AU.master);
  source.onended = () => {
    if (AU.line === line) {
      AU.line = null;
      AU.duck.gain.setTargetAtTime(1, c.currentTime, 0.32);
    }
  };
  AU.duck.gain.setTargetAtTime(0.32, c.currentTime, 0.045);
  source.start();
}

function startVoice() {
  const c = AU.ctx;
  const run = (AU.film = { clock: 0, pending: !!c && (AU.sfx || AU.bgm) });
  if (!run.pending) return;
  effectBuffer('prologue').then((buffer) => {
    if (AU.film !== run || !run.pending) return;
    run.pending = false;
    if (!buffer) return;
    const voice = (run.voice = c.createBufferSource());
    voice.buffer = buffer;
    voice.connect(AU.master);
    run.start = c.currentTime;
    voice.start();
  });
}
function stopVoice() {
  AU.film?.voice?.stop();
  AU.film = null;
  if (AU.musicBus) AU.musicBus.gain.setTargetAtTime(1, AU.ctx.currentTime, 0.12);
}
