// Quality steps: chosen by how long frames take

// scale resolution, ms multisampling, sh shadow map (0 none), post ambient occlusion and depth of field, fx amount of
// vapour, lo cheap surface shading, lod how readily coarse models stand in, cost relative to the first step
const TOUCH = matchMedia('(pointer:coarse)').matches;
const quality = {
  resolution: 'native',
  lv: 0,
  fx: 1,
  lod: 1,
  t: [],
  sum: 0,
  wait: 0,
  steps: [
    { scale: 0.56, ms: TOUCH ? 0 : 2, sh: 1024, post: 1, fx: 1, lo: 0, lod: 3, cost: 1 },
    { scale: 0.52, ms: 0, sh: 1024, post: 1, fx: 0.8, lo: 0, lod: 4, cost: 0.85 },
    { scale: 0.48, ms: 0, sh: 1024, post: 0, fx: 0.65, lo: 1, lod: 5, cost: 0.66 },
    { scale: 0.44, ms: 0, sh: 512, post: 0, fx: 0.5, lo: 1, lod: 7, cost: 0.5 },
    { scale: 0.36, ms: 0, sh: 0, post: 0, fx: 0.4, lo: 1, lod: 10, cost: 0.32 },
    { scale: 0.29, ms: 0, sh: 0, post: 0, fx: 0.3, lo: 1, lod: 14, cost: 0.25 },
  ],
};
// take over the settings of a step; true if the shadow map has to be made anew
function useStep(lv) {
  const s = quality.steps[(quality.lv = lv)],
    z = shadow.size;
  quality.fx = s.fx;
  quality.lod = s.lod;
  U.uLo.value = s.lo;
  post.scale = s.scale;
  post.ms = s.ms;
  post.q = s.post;
  shadow.on = s.sh > 0;
  if (s.sh) shadow.size = s.sh;
  return shadow.size !== z;
}
function setQuality(lv) {
  if (useStep(lv)) initShadow();
  resize();
}
// step down whenever frames run long: at once to the step that should fit, judged by the median so that hitches do not count
function watchFrames(raw) {
  if (raw > 1500 || document.hidden) return;
  if (quality.wait > 0) {
    quality.wait--;
    return;
  }
  quality.t.push(raw);
  quality.sum += raw;
  if (quality.t.length < 36 && (quality.sum < 1200 || quality.t.length < 5)) return;
  const m = quality.t.sort((a, b) => a - b)[quality.t.length >> 1],
    S = quality.steps,
    lv = quality.lv;
  quality.t = [];
  quality.sum = 0;
  if (m <= 19.5 || lv >= S.length - 1) return;
  let k = lv + 1;
  // The costs include the lower resolution, which only the adaptive setting takes. Otherwise go one step at a time.
  if (quality.resolution === 'auto') while (k < S.length - 1 && S[k].cost / S[lv].cost > 17 / m) k++;
  setQuality(k);
  store.set({ lv: k });
  quality.wait = 4;
}
