// Heads-up display

// ---------- HUD ----------
const hc = {};
const put1 = (id, v) => {
  if (hc[id] !== v) {
    hc[id] = v;
    $(id).textContent = v;
  }
};
function hud() {
  put1('sc', floor(gm.score).toString().padStart(8, '0'));
  put1(
    'hi',
    'HI ' +
      max(gm.hi, gm.demo ? 0 : floor(gm.score))
        .toString()
        .padStart(8, '0'),
  );
  put1('ch', gm.chain > 1 ? 'x' + gm.chain : '');
  if (hc.sh !== P.sh) {
    hc.sh = P.sh;
    $('sh').innerHTML = [0, 1, 2, 3, 4].map((i) => `<i class="${i < P.sh ? 'on' : ''}"></i>`).join('');
    $('sh').className = P.sh < 2 ? 'low' : '';
  }
  put1('pw', 'PWR ' + P.pow);
  put1('op', 'OP ' + P.opt);
  put1('bm', 'BOMB ' + P.bomb);
  put1('b2', 'BOMB ' + P.bomb);
  put1('b3', P.wp ? 'LASER' : 'SHOT');
  put1('b4', FORMS[P.form]);
  put1('b1', P.locks.length ? 'LOCK ' + P.locks.length : 'LOCK');
  const lk = P.locks.length > 0;
  if (hc.lk !== lk) {
    hc.lk = lk;
    $('b1').classList.toggle('hot', lk);
  }
  const b = gm.boss,
    on = !!(b && b.t > b.E - 0.6 && gm.state === 'play');
  if (hc.bs !== on) {
    hc.bs = on;
    $('boss').hidden = !on;
    if (on) $('bossn').textContent = b.name;
  }
  if (on) {
    const w = (b.hpk * 100).toFixed(1) + '%';
    if (hc.bw !== w) {
      hc.bw = w;
      $('bossb').style.width = w;
    }
  }
  if (toastT > 0 && (toastT -= gm.dtr) <= 0) $('toast').className = '';
  if (!gm.paused && (radioT > 0 || briefingT > 0)) {
    if (radioT > 0 && (radioT -= gm.dtr) <= 0) $('notice').textContent = '';
    if (briefingT > 0 && (briefingT -= gm.dtr) <= 0) {
      if (AU.line) briefingT = 0.1;
      else $('briefing').textContent = '';
    }
    if (radioT <= 0 && briefingT <= 0) $('radio').className = '';
  }
}
