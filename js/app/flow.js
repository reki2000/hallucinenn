// Moving between title, stages and endings

function startOpening() {
  gm.state = 'opening';
  gm.demo = false;
  gm.si = -1;
  gm.st = 0;
  clearAll();
  show();
  document.body.dataset.s = 'cine';
  playSong(null);
  startVoice();
  prepareTitle('A.D. 2027');
  post.fade = 0;
  nextShot();
}
function nextShot() {
  gm.si++;
  gm.st = 0;
  gm.cs = {};
  FX.length = 0;
  wrecks.length = scars.length = 0;
  pits.forEach((p) => {
    p.to = p.d = 0;
    p.fol = 0;
    p.h = 0;
  });
  parts.length = 0;
  debris.length = 0;
  const E = gm.state === 'end',
    L = E ? ENDS : SHOTS;
  if (gm.si >= L.length) return E ? creditScene() : toTitle(true);
  setEnv(L[gm.si].env);
  gm.scroll = 300 + gm.si * 517 + (L[gm.si].env === 4 ? 1900 : 0);
  if (E) {
    cap(L[gm.si].c);
    speakLine('ending' + gm.si);
  }
  if (E || gm.si > 0) sfx('fly');
}
// the last picture stays up behind the score
function creditScene() {
  stopLine();
  gm.si = ENDS.length;
  cap('');
  setEnv(4);
  gm.scroll = 2500;
  gm.st = 0;
  show('end');
  $('ends').textContent = floor(gm.score).toLocaleString('en-US');
}
function clearAll() {
  stopLine();
  $('stage-name').hidden = true;
  document.body.classList.remove('stage-intro');
  $('card').className = $('warn').className = $('radio').className = '';
  radioT = briefingT = 0;
  $('briefing').textContent = $('notice').textContent = '';
  ens.length = ebs.length = pshots.length = homs.length = items.length = beams.length = parts.length = debris.length = 0;
  gm.boss = null;
  P.locks = [];
  gm.fly = gm.roll = 0;
  gm.bombT = 0;
  post.shocks.length = 0;
  view.th = 0;
  FX.length = 0;
  HO = 0;
  BT = null;
  wrecks.length = scars.length = 0;
  ALT = 0;
  gm.up = undefined;
  gm.hold = gm.ec = 0;
  pits.forEach((p) => {
    p.to = p.d = 0;
    p.fol = 0;
    p.h = 0;
  });
}
function toTitle(fl) {
  stopVoice();
  gm.guard = performance.now() + 450;
  gm.state = 'title';
  gm.demo = false;
  gm.idle = 0;
  gm.st = 0;
  gm.paused = false;
  clearAll();
  cap('');
  setEnv(2);
  gm.scroll = 2000;
  show('title');
  document.body.dataset.s = 'title';
  if (fl) flash(0.35);
  playSong('title');
  paintMenu();
}
function titleScene(t) {
  drawShip(0, 0.2 + sin(t * 0.8) * 0.25, 0, 0, 0, -1, 0, 1, 0, sin(t * 0.55) * 0.22, 1.35, 1);
  for (let i = 0; i < 4; i++) {
    const a = t * 1.3 + (i * PI) / 2;
    const x = cos(a) * 3.6,
      y = 0.2 + sin(a) * 1.6,
      z = 2 + sin(a) * 1.4;
    drawE('option', x, y, z, t * 3, t * 4, 0, 0.9);
    S1.add(SP.GLOW, x, y, z, 1.4, 1.4, 0.6, 0.15, 0.9);
  }
  trail(-3.3, 0.2, 0.4);
  trail(3.3, 0.2, 0.4);
  const a = 2.5 + sin(t * 0.13) * 0.55,
    p = view.asp < 1;
  setPose(sin(a) * (p ? 15 : 9.5), 2.3 + sin(t * 0.2), -cos(a) * (p ? 15 : 9.5), p ? 0 : 2.4, p ? -2.6 : 0.6, 0);
}

// ---------- stage flow ----------
function startStage(i, full = true) {
  clearAll();
  gm.state = 'play';
  gm.stage = i;
  gm.phase = 'intro';
  gm.warnFadeAt = null;
  gm.pt = 0;
  gm.vi = 0;
  gm.slow = 1;
  gm.slowT = 0;
  gm.shake = 0;
  setEnv(i);
  gm.scroll = 500;
  gm.spd = gm.spdT = STAGES[i].spd;
  setView(STAGES[i].views[0][1], true);
  updView(0);
  resetPlayer(full);
  P.inv = 4.5;
  loadWaves(i);
  gm.ei = 0;
  gm.said = {};
  gm.nextArkLine = 0;
  trip.cap = -1;
  ALT = STAGES[i].alt[0][1];
  show();
  document.body.dataset.s = gm.demo ? 'demo' : 'play';
  cap('');
  $('stg').textContent = 'STAGE ' + (i + 1);
  playSong('s' + i);
  gm.next = 0;
  if (gm.demo) return;
  prepareTitle(STAGES[i].jp);
  document.body.classList.add('stage-intro');
  post.fade = post.flash = 0;
  if (AU.ctx && !SIM.on) {
    if (i < 7) effectBuffer('radio' + i);
    else for (let n = 0; n < 4; n++) effectBuffer('ark' + n);
  }
}
// Reserve the complete title width so existing letters never move.
function prepareTitle(text) {
  const name = $('stage-name');
  name.replaceChildren(...Array.from(text, ch => {
    const letter = document.createElement('span');
    letter.textContent = ch;
    letter.style.visibility = 'hidden';
    return letter;
  }));
  name.hidden = false;
}
const titleFade = t => smooth(0.78, 2.6, t);
function typeTitle(t) {
  const name = $('stage-name'), letters = name.children;
  const first = floor(clamp((t - 2) / 0.9) * letters.length);
  const end = Math.ceil(clamp((t - 0.12) / 1.45) * letters.length);
  for (let i = 0; i < letters.length; i++)
    letters[i].style.visibility = i >= first && i < end ? 'visible' : 'hidden';
  if (t >= 2.9) name.hidden = true;
}
// Keep the opening year's timing. Hold stage names fully spelled out for three seconds.
const stageHold = 2.6;
const stageIntroDuration = 3 + stageHold;
const briefings = [
  'City lights below. Follow the canal. Keep the fighting above the rooftops.',
  'Island chain ahead. Watch the water. That thing can strike from below.',
  'Over the ridge at dawn. Follow the railway through the pass.',
  'The temple lies in the valley. Stay clear of the falling pillars.',
  'Ride the tether into orbit. Break through the blockade.',
  'Lunar foundry. Low gravity. Mind the walkers on the surface.',
  'Fortress approach. Find the airlock, then follow the shaft to the core.',
];
function stageTitle(t) {
  typeTitle(t - clamp(t - 2, 0, stageHold));
  if (t >= 2.9 + stageHold) document.body.classList.remove('stage-intro');
}
function newGame(i) {
  gm.score = 0;
  gm.chain = 1;
  gm.cont = 0;
  gm.demo = false;
  startStage(i, true);
}
function startDemo() {
  gm.demo = true;
  gm.score = 0;
  gm.chain = 1;
  const l = (gm.dl = ((gm.dl ?? -1) + 1) % 8);
  startStage([0, 3, 1, 4, 2, 7, 5, 6][l], true);
  P.pow = 4;
  P.opt = 4;
  gm.dt = 0;
  const skip = [8, 20, 18, 8, 24, 22, 20, 22][l];
  gm.phase = 'run';
  gm.pt = skip;
  while (gm.wi < gm.waves.length && gm.waves[gm.wi].t < skip) gm.wi++;
  while (gm.ei < EVENTS[gm.stage].length && EVENTS[gm.stage][gm.ei][0] < skip) gm.ei++;
  gm.vi = -1;
  const v = STAGES[gm.stage].views;
  for (let k = 0; k < v.length; k++) if (skip >= v[k][0]) gm.vi = k;
  setView(v[gm.vi][1], true);
}
function checkWarning() {
  // Fade early once the last wave is gone, or as the eight-second cutoff approaches.
  const remaining = gm.runLen + (ens.length ? 8 : 0) - gm.pt;
  const fade = 2.5, lead = 1.25;
  if (remaining <= lead && gm.warnFadeAt === null) {
    gm.warnFadeAt = gm.pt;
    playSong(null, fade);
  }
  if (remaining > 0) return;
  // If the last enemy survived past runLen, let the fade finish before the siren.
  const elapsed = gm.pt - gm.warnFadeAt;
  gm.phase = 'warn';
  gm.pt = -Math.max(1.5, fade + 0.25 - elapsed);
  gm.warningBeat = 0;
  gm.spdT = STAGES[gm.stage].spd * 1.35;
}
function startClear() {
  gm.phase = 'clear';
  gm.clearCue = false;
  if (gm.stage === 7 && AU.ctx && !SIM.on && (AU.sfx || AU.bgm))
    ENDS.forEach((_, i) => effectBuffer('ending' + i));
  gm.pt = 0;
  gm.spdT = STAGES[gm.stage].spd;
  P.inv = 99;
  const b = P.sh * 3000 + P.bomb * 2000 + max(0, 3 - gm.cont) * 5000;
  gm.score += b;
  $('cardn').textContent = 'STAGE ' + (gm.stage + 1);
  $('cardj').textContent = 'Sector clear';
  $('carde').textContent = 'Bonus ' + b.toLocaleString('en-US');
  saveHi();
}
function saveHi() {
  if (gm.demo) return;
  if (gm.score > gm.hi) {
    gm.hi = gm.score;
    store.set({ hi: gm.hi });
  }
}
function gameOver() {
  stopLine();
  $('warn').className = '';
  if (gm.demo) return toTitle();
  saveHi();
  gm.state = 'over';
  playSong(null);
  $('ovs').textContent = floor(gm.score).toLocaleString('en-US');
  show('over');
  document.body.dataset.s = 'menu';
}
function startEnd() {
  gm.state = 'end';
  clearAll();
  saveHi();
  show();
  document.body.dataset.s = 'cine';
  playSong('end');
  gm.guard = performance.now() + 900;
  gm.si = -1;
  nextShot();
}
