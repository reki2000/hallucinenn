// Everything the pilot says during play: subtitles, and the recordings that go with them

// key: [text, seconds for the subtitle, if the text's length does not decide]. The recording of a line is audio/<key>.mp3
const LINES = {
  // the start of each stage
  radio0: ['City lights below. Follow the canal. Keep the fighting above the rooftops.', 5.6],
  radio1: ['Island chain ahead. Watch the water. That thing can strike from below.', 5.6],
  radio2: ['Over the ridge at dawn. Follow the railway through the pass.', 5.6],
  radio3: ['The temple lies in the valley. Stay clear of the falling pillars.', 5.6],
  radio4: ['Ride the tether into orbit. Break through the blockade.', 5.6],
  radio5: ['Lunar foundry. Low gravity. Mind the walkers on the surface.', 5.6],
  radio6: ['Fortress approach. Find the airlock, then follow the shaft to the core.', 5.6],
  // along the way
  orbit0: ['Climbing the tether'],
  orbit1: ['Leaving the atmosphere'],
  orbit2: ['Orbital port. Breaking off the tether'],
  moon0: ['Moon dead ahead'],
  moon1: ['Orbit reached. Going down'],
  fort0: ['Enemy stronghold on the scope'],
  fort1: ['Come left sixty degrees'],
  fort2: ['That gate is the way in'],
  fort3: ['Inside the lock. Inner doors opening'],
  fort4: ['This is their port'],
  ark0: ['The Ark. It is larger than the moon', 3.45],
  ark1: ['Its rings are turning to face us', 3.45],
  ark2: ['Go through the first ring. Hold your course', 4],
  ark3: ['We are inside the Ark', 3.45],
  cloudUp: ['Breaking through the cloud deck'],
  cloudDown: ['Descending through cloud'],
  // set pieces
  strike: ['Orbital strike on the city'],
  barrage: ['Naval barrage incoming'],
  slide1: ['Avalanche to port'],
  slide2: ['Second slide, both flanks'],
  ruins: ['The ruins are waking'],
  maingun: ['Enemy flagship firing main gun'],
  dome: ['Dome hit, decompressing'],
  bulkhead: ['Bulkheads closing, push through'],
  surge: ['Ark energy surging'],
  // a change of view
  viewV: ['Course change: overhead'],
  viewH: ['Course change: broadside'],
  viewB: ['Course change: high behind'],
  viewA: ['Course change: approach'],
  viewQ: ['Course change: glide'],
  viewC: ['Course change: pursuit'],
  // a heavy craft comes on stage
  heavy_gate: ['Heavy craft launching from a silo'],
  heavy_sweep: ['Heavy craft overtaking from astern'],
  heavy_drop: ['Heavy craft dropping from above'],
  heavy_bg: ['Heavy craft closing from the horizon'],
  heavy_tele: ['Heavy craft materialising'],
  heavy_sea: ['Heavy craft surfacing'],
  heavy_cloud: ['Heavy craft rising from the clouds'],
  heavy_warp: ['Heavy craft jumping in'],
  heavy_portal: ['Heavy craft crossing the rift'],
  // bosses
  train: ["The train! Those cars are forming ROC's wings!"],
  arkPhase: ['The Ark is shifting phase. Gravity inverted'],
  arkLast: ['Last form. Finish it, Confidence'],
  breachLine: ['Core breach. Stand clear'],
  downLine: ['It is going down'],
};
// Lines with a recording. Add the key here together with the file; until then a line is a subtitle alone.
const VOICED = new Set([
  'radio0', 'radio1', 'radio2', 'radio3', 'radio4', 'radio5', 'radio6',
  'ark0', 'ark1', 'ark2', 'ark3',
]);

// One line at a time. Remarks are dropped while another line is up, urgent ones cut in, the rest wait their turn.
const REMARK = 0,
  URGENT = 2,
  PATIENCE = 8; // seconds a line may wait before it is out of date
const narrator = { left: 0, queue: [] };
function say(key, rank = 1) {
  if (gm.state !== 'play' || gm.demo || SIM.on) return;
  if (rank === URGENT) narrator.queue.length = 0;
  else if (narrator.left > 0) {
    if (rank !== REMARK) narrator.queue.push({ key, wait: PATIENCE });
    return;
  }
  const [text, seconds = max(2.4, 1.2 + text.length * 0.055)] = LINES[key];
  $('briefing').textContent = text;
  narrator.left = seconds;
  VOICED.has(key) ? speakLine(key) : stopLine();
}
function stepNarrator(dt) {
  if (narrator.left <= 0) return;
  for (const q of narrator.queue) q.wait -= dt;
  // the subtitle stays for as long as the voice speaks
  if ((narrator.left -= dt) > 0 || AU.line) {
    narrator.left = max(narrator.left, 0.01);
    return;
  }
  narrator.left = 0;
  $('briefing').textContent = '';
  let next;
  while ((next = narrator.queue.shift()) && next.wait <= 0);
  if (next) say(next.key);
}
function hushNarrator() {
  stopLine();
  narrator.left = narrator.queue.length = 0;
  $('briefing').textContent = '';
}
// have the recordings a stage is sure to need ready
function loadLines(stage) {
  for (const key of ['radio' + stage, ...(JOURNEY[stage]?.cues || []).map((c) => c[1])]) if (VOICED.has(key)) effectBuffer(key);
}
