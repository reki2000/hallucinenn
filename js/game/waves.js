// Wave script and autopilot

// ---------- waves: "time kind count gap path lateral [drop]" ----------
const WAVES = [
  `1 dart 5 .22 sine -.4;3.5 dart 5 .22 sine .4 P;6 turret 3 .9 deep .3;8 delta 4 .35 swoop -.7;10.5 delta 4 .35 swoop .7;13 gun 1 0 hold 0 O;14 turret 4 .8 deep -.4;17 drone 6 .3 orbit 0;21 dart 6 .18 side -1;25 dart 7 .2 side 1 P;28 frig 2 1.6 deep .4;30 delta 5 .3 down .3;33 gun 2 .5 hold .5 S;37 dart 8 .16 sine 0;41 frig 2 1.4 deep -.5;43 drone 6 .3 orbit 0 B;48 delta 6 .25 swoop .6;51 turret 5 .6 deep .2;54 bomber 1 0 hold 0 P;58 dart 8 .15 sine -.3;61 dart 8 .15 sine .3`,
  `1 delta 5 .3 swoop -.7;3 turret 4 .8 deep .5;5 delta 5 .3 swoop .7 P;8 drone 7 .25 sine 0;11 frig 2 1.5 deep -.3;13 gun 2 .4 hold .45 O;18 serpH 1 0 serp .5;22 dart 8 .15 side 1;25 turret 5 .7 deep 0;27 dart 8 .15 side -1 S;30 mine 7 .4 drift 0;33 bomber 1 0 hold .2 P;38 serpH 1 0 serp -.6;40 frig 3 1 deep .3;44 delta 6 .24 sine .2;48 drone 8 .2 orbit 0 B;52 gun 2 .5 hold .5;56 dart 9 .14 side 1;59 dart 9 .14 side -1`,
  `1 dart 8 .15 side 1;3 dart 8 .15 side -1 P;6 gun 1 0 hold 0;8 delta 6 .25 swoop .7;11 frig 2 1.5 deep .4 O;14 delta 6 .25 sine -.2;17 bomber 1 0 hold 0;21 mine 8 .3 drift 0;25 dart 7 .16 rear .5 S;28 turret 6 .5 deep -.3;31 delta 6 .24 swoop -.6;34 gun 2 .4 hold .5 P;38 drone 8 .2 orbit 0;43 frig 3 1 deep 0 B;47 bomber 2 .8 hold .45;53 dart 10 .13 sine 0;57 delta 7 .2 side 1;60 dart 8 .14 sine .4`,
  `1 drone 7 .25 sine -.3;4 idol 2 .5 hold .5 P;8 turret 5 .7 deep .2;10 serpH 1 0 serp .5;14 idol 1 0 hold 0 O;17 delta 6 .25 swoop .7;21 crys 5 .4 sine 0;25 mine 8 .3 drift 0 S;28 idol 3 .3 hold .6;33 serpH 1 0 serp -.5;35 serpH 1 0 serp .5 P;40 frig 3 1 deep -.2;43 crys 6 .3 orbit 0;48 idol 3 .4 hold .6 B;53 drone 10 .16 sine .3;57 turret 6 .5 deep 0;60 crys 6 .3 swoop -.6`,
  `1 dart 7 .2 sine -.3;3 dart 8 .15 side -1 P;6 delta 5 .3 down .3;9 drone 7 .25 orbit 0;11 gun 2 .4 hold .5 O;15 delta 7 .2 swoop .7;19 bomber 1 0 hold -.2;24 rock 12 .25 drift 0 S;27 dart 9 .13 rear -.5;30 frig 4 .9 deep 0;33 gun 3 .3 hold .6 P;38 mine 9 .3 drift 0;41 delta 8 .2 sine 0;45 bomber 2 .8 hold .45 B;51 rock 12 .22 drift 0;54 dart 12 .11 side 1;58 crys 6 .3 orbit 0;61 frig 3 .8 deep .3`,
  `1 dart 8 .2 sine .3;3 delta 6 .25 sine -.3 P;7 dart 8 .16 swoop -.6;9 drone 9 .2 orbit 0;13 gun 2 .4 hold .5 O;17 mine 8 .3 chase 0;21 frig 3 1 deep 0;24 bomber 1 0 hold 0 S;28 dart 10 .12 swoop .7;30 dart 10 .12 swoop -.7;34 crys 6 .3 sine .2 P;38 turret 7 .45 deep 0;42 gun 3 .3 hold .6;47 delta 9 .17 side 1 B;51 mine 10 .25 chase 0;55 bomber 2 .7 hold .45;61 dart 12 .1 sine 0`,
  `1 dart 10 .12 side 1;3 dart 10 .12 side -1 P;6 mine 8 .25 drift 0;9 gun 3 .3 hold .6;14 frig 3 .9 deep .3 O;17 crys 7 .25 orbit 0;21 delta 9 .17 swoop -.7;25 turret 8 .4 deep 0 S;29 bomber 2 .6 hold .45;35 dart 12 .1 rear .4;38 mine 10 .22 chase 0 P;42 serpH 1 0 serp .5;43 serpH 1 0 serp -.5;48 gun 3 .3 hold .6 B;53 crys 9 .2 sine 0;57 delta 10 .15 side -1;61 frig 4 .7 deep 0;64 dart 14 .1 sine 0`,
  `1 jelly 8 .3 drift 0;4 crys 6 .25 swoop .6 P;8 idol 3 .3 hold .6;13 jelly 9 .25 sine 0 O;17 serpH 1 0 serp .5;18 serpH 1 0 serp -.5;23 crys 9 .2 side 1;26 frig 4 .8 deep 0 S;30 bomber 2 .6 hold .45;36 jelly 12 .2 drift 0;39 crys 8 .25 orbit 0 P;44 idol 4 .3 hold .7;49 serpH 1 0 serp 0;51 delta 10 .15 swoop -.7 B;55 bomber 2 .6 hold .5;60 jelly 12 .18 sine 0;63 crys 10 .18 sine .2`,
];
// close formations on top of the script: vee, wall (halts, then charges), cross (two files weaving through each other)
const SQUADS = [
  `7 dart 7 0 vee -.4;15.5 dart 8 .14 cross 0;20 delta 5 0 vee .4;27 dart 7 0 wall 0;35 drone 8 .14 cross 0;39 delta 7 0 vee 0;46 dart 9 0 vee -.3;50 dart 8 0 wall .1;56 delta 7 0 vee .3;60 dart 10 .12 cross 0`,
  `2 dart 5 0 vee .4;10 dart 7 0 vee -.3;16 delta 5 0 vee .3;24 dart 10 .13 cross 0;29 delta 7 0 vee 0;36 dart 7 0 wall 0;42 dart 9 0 vee .3;47 drone 10 .13 cross 0;50 dart 9 0 vee -.3;58 delta 7 0 wall 0`,
  `5 dart 7 0 vee .3;10 dart 10 .12 cross 0;15.5 delta 5 0 vee -.4;19 dart 9 0 vee .2;24 delta 7 0 vee 0;30 dart 8 0 wall 0;36 dart 10 .12 cross 0;40 delta 7 0 vee .3;45 dart 9 0 vee -.3;50 dart 11 0 vee 0;55 drone 10 .12 cross 0`,
  `3 drone 8 .13 cross 0;7 delta 5 0 vee .4;12 dart 7 0 vee -.3;19 crys 5 0 wall 0;23 delta 7 0 vee .2;30 dart 10 .12 cross 0;37 delta 7 0 vee -.3;42 dart 9 0 vee .3;46 drone 9 0 wall 0;51 delta 9 0 vee 0;55 dart 12 .11 cross 0`,
  `2 delta 5 0 vee .3;5 dart 9 0 vee -.2;13 dart 10 .12 cross 0;17 delta 7 0 vee .3;21 dart 9 0 vee -.3;29 dart 9 0 wall 0;36 delta 9 0 vee 0;43 dart 12 .11 cross 0;48 delta 7 0 vee .3;53 dart 9 0 vee -.3;57 dart 11 0 vee .1`,
  `2 dart 7 0 vee -.4;5 delta 7 0 vee .3;11 dart 9 0 vee 0;15 dart 10 .12 cross 0;19 delta 7 0 vee -.3;26 dart 9 0 vee .3;32 delta 7 0 wall 0;36 dart 12 .11 cross 0;40 dart 9 0 vee -.2;45 delta 9 0 vee .2;50 dart 9 0 wall 0;58 dart 11 0 vee 0`,
  `4.5 dart 9 0 vee .3;7.5 delta 7 0 vee -.3;12 dart 12 .11 cross 0;19 dart 11 0 vee 0;23 delta 7 0 vee .3;28 dart 9 0 vee 0;32 dart 9 0 wall 0;36.5 delta 9 0 vee -.2;40 dart 12 .11 cross 0;46 dart 11 0 vee .2;51 delta 9 0 wall 0;55 dart 11 0 vee -.2;59 dart 14 .1 cross 0;63 delta 9 0 vee 0`,
  `3 crys 5 0 vee .3;6 jelly 7 0 wall 0;11 crys 7 0 vee -.3;15 dart 12 .11 cross 0;20 crys 7 0 vee .2;24.5 delta 9 0 vee 0;28 jelly 9 0 wall 0;33 dart 12 .11 cross 0;38 crys 7 0 vee -.3;42 delta 9 0 vee .2;47 dart 11 0 vee 0;53 crys 8 0 wall 0;58 dart 14 .1 cross 0;62 delta 9 0 vee 0`,
];
function loadWaves(i) {
  gm.waves = [];
  for (const w of (WAVES[i] + ';' + SQUADS[i]).split(';')) {
    const [t, k, n, g, p, l, d] = w.trim().split(' ');
    const N = +n;
    for (let j = 0; j < N; j++) {
      let x = +l;
      if (p === 'deep') x = clamp(x + (j % 2 ? 0.45 : -0.45), -0.9, 0.9);
      if (p === 'hold') x = N === 1 ? x : ((j / (N - 1)) * 2 - 1) * x;
      if (p === 'drift') x = ((j * 0.618 + 0.13) % 1) * 1.8 - 0.9;
      if (p === 'chase') x = ((j * 0.38) % 1) * 1.6 - 0.8;
      if (p === 'down') x = (j / (N - 1) - 0.5) * 1.5;
      if (p === 'rear') x = (j % 2 ? 1 : -1) * (0.35 + 0.5 * (j / N));
      gm.waves.push({ t: +t + j * +g, k, p, i: j, n: N, l: x, d: d && j === N - 1 ? d : null });
    }
  }
  gm.waves.sort((a, b) => a.t - b.t);
  gm.wi = 0;
  gm.runLen = gm.waves[gm.waves.length - 1].t + 6.5;
}
function runWaves() {
  while (gm.wi < gm.waves.length && gm.waves[gm.wi].t <= gm.pt) {
    const w = gm.waves[gm.wi++];
    const e = spawn(w.k, w.p, w.i, w.n, w.l, { drop: w.d });
    if (w.k === 'serpH')
      for (let j = 1; j <= 5; j++) {
        const b = spawn('serpB', 'follow', j, 5, w.l, { lead: e });
        b.nolock = j % 2 === 0;
      }
  }
}

// ---------- autopilot ----------
const DIRS = [[0, 0]];
for (let i = 0; i < 12; i++) for (const k of [1, 0.45]) DIRS.push([cos((i / 12) * TAU) * k, sin((i / 12) * TAU) * k]);
let aiV = [0, 0];
function aiMove(dt) {
  const F = view.F,
    L = view.L,
    sp = 15;
  let tl = 0,
    tf = -F * 0.55,
    best = 1e9;
  for (const e of ens) {
    if (e.dead || e.deep || e.inv || e.f < P.f + 2) continue;
    const s = abs(e.l - P.l) + (e.boss ? 0 : 4) + (e.f - P.f) * 0.1;
    if (s < best) {
      best = s;
      tl = e.l;
    }
  }
  for (const it of items) {
    const d = hypot(it.f - P.f, it.l - P.l);
    if (d < 13 && it.f < F * 0.7) {
      tl = it.l;
      tf = it.f;
      break;
    }
  }
  const near = ebs.filter((b) => abs(b.f - P.f) < 9 && abs(b.l - P.l) < 9);
  let bc = 1e9,
    bd = DIRS[0];
  for (const d of DIRS) {
    let c = 0;
    for (const t of [0.07, 0.16, 0.28, 0.42, 0.6]) {
      const f = clamp(P.f + d[0] * sp * t, -F + 1, F - 2),
        l = clamp(P.l + d[1] * sp * t, -L + 0.8, L - 0.8);
      for (const b of near) {
        const q = hypot(b.f + b.vf * t - f, b.l + b.vl * t - l);
        if (q < 2.2) c += (q < 0.75 ? 60 : 9 * (2.2 - q) ** 2) / (1 + t * 1.6);
      }
      for (const e of ens)
        if (!e.deep && !e.dead) {
          const q = hypot(e.f + e.vf * t - f, e.l + e.vl * t - l) - e.r;
          if (q < 2) c += q < 0.6 ? 50 : 7 * (2 - q);
        }
      for (const b of beams) {
        const a = b.a + b.spin * t,
          df = f - (b.src.f + b.df),
          dl = l - (b.src.l + b.dl);
        const al = -df * cos(a) + dl * sin(a),
          pr = abs(df * sin(a) + dl * cos(a));
        if (al > 0 && pr < b.w + 1.3) c += 40 * (b.w + 1.5 - pr);
      }
    }
    const f = P.f + d[0] * sp * 0.4,
      l = P.l + d[1] * sp * 0.4;
    c += abs(l - tl) * 0.55 + abs(f - tf) * 0.6 + (abs(l) > L * 0.86 ? 2 : 0) + (d[0] === aiV[0] && d[1] === aiV[1] ? -0.5 : 0);
    if (c < bc) {
      bc = c;
      bd = d;
    }
  }
  aiV = bd;
  if (bc > 95 && P.inv <= 0 && P.bomb > 0 && rnd() < dt * 2) useBomb();
  if (rnd() < dt * 0.07) P.wp ^= 1;
  if (rnd() < dt * 0.09) P.form = (P.form + 1) % 3;
  return [bd[0] * sp, bd[1] * sp];
}
