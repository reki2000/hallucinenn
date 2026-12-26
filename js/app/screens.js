// Small DOM helpers and saved settings

const $ = (i) => document.getElementById(i);
const store = {
  get() {
    try {
      return JSON.parse(localStorage.getItem('halcyon.v1')) || {};
    } catch (e) {
      return {};
    }
  },
  set(o) {
    try {
      localStorage.setItem('halcyon.v1', JSON.stringify({ ...store.get(), ...o }));
    } catch (e) {}
  },
};
let toastT = 0,
  radioT = 0,
  briefingT = 0;
function toast(s) {
  $('toast').textContent = s;
  $('toast').className = 'on';
  toastT = 1.6;
}
// Keep pilot subtitles readable when a tactical alert arrives mid-sentence.
function pilotRadio(key, text, duration) {
  if (gm.demo || SIM.on) return;
  $('briefing').textContent = text;
  $('radio').className = 'on';
  briefingT = duration;
  speakLine(key);
}
function radio(s) {
  if (gm.state !== 'play') return;
  $('notice').textContent = s;
  $('radio').className = 'on';
  radioT = 3.2;
}
function cap(s) {
  const e = $('cap');
  if (e.dataset.s !== s) {
    e.dataset.s = s;
    e.textContent = s;
    e.classList.remove('on');
    void e.offsetWidth;
    if (s) e.classList.add('on');
  }
}
const show = (...ids) => ['boot', 'title', 'music', 'sel', 'pause', 'over', 'end'].forEach((i) => ($(i).hidden = !ids.includes(i)));
