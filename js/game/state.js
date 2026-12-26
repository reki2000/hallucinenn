// State of the game, shared by everything, and the difficulty levels

const gm = {
  state: 'boot',
  phase: '',
  stage: 0,
  pt: 0,
  time: 0,
  scroll: 0,
  spd: 20,
  spdT: 20,
  score: 0,
  hi: 0,
  diff: 1,
  auto: false,
  demo: false,
  slow: 1,
  slowT: 0,
  shake: 0,
  paused: false,
  chain: 1,
  chainT: 0,
  wi: 0,
  waves: [],
  boss: null,
  cont: 0,
};
// shot speed, time between shots, hit points; seconds safe after a hit; the least the player starts a stage with
const DIFF = [
  { n: 'EASY', sp: 0.56, rt: 2, hp: 0.55, safe: 3.4, least: { pow: 3, opt: 2, bomb: 5 } },
  { n: 'NORMAL', sp: 0.78, rt: 1.4, hp: 0.8, safe: 1.9, least: { pow: 1, opt: 1, bomb: 2 } },
  { n: 'HARD', sp: 1, rt: 1, hp: 1, safe: 1.9, least: { pow: 1, opt: 1, bomb: 2 } },
];
const BOSS_PACE = 0.8; // the scroll slows down for a boss
