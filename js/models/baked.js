// Hulls and structures modelled with sculta (tools/models), read from baked.bin. The format is described in tools/pack.mjs

const BAKED = {};
// the download starts with this script, long before boot() needs the models
const bakedReady = readBaked('js/models/baked.bin?v=1');
bakedReady.catch(() => {}); // boot() reports it
async function readBaked(url) {
  const res = await fetch(url);
  if (!res.ok) throw Error(url + ': ' + res.status);
  const u = await gunzip(new Uint8Array(await res.arrayBuffer())),
    len = new DataView(u.buffer, u.byteOffset).getUint32(0, true),
    head = JSON.parse(new TextDecoder().decode(u.subarray(4, 4 + len)));
  let at = 4 + len;
  const plane16 = (out, stride) => {
    const n = out.length;
    for (let k = 0, o = at; k < stride; k++)
      for (let i = k, v = 0; i < n; i += stride, o++) {
        const z = u[o] | (u[o + n] << 8);
        out[i] = v += (z >> 1) ^ -(z & 1);
      }
    at += n * 2;
    return out;
  };
  const plane8 = (out, stride) => {
    for (let k = 0; k < stride; k++) for (let i = k, v = 0; i < out.length; i += stride) out[i] = v += u[at++];
    return out;
  };
  for (const n in head) {
    const h = head[n];
    BAKED[n] = {
      ...h,
      pos: plane16(new Int16Array(h.v * 3), 3),
      idx: plane16(new Uint16Array(h.i), 1),
      nor: plane8(new Int8Array(h.v * 3), 3),
    };
  }
}
async function gunzip(u) {
  if (u[0] !== 0x1f || u[1] !== 0x8b) return u; // the server has unpacked it already
  if (window.DecompressionStream)
    return new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  // Safari before 16.4
  return (await import('https://cdn.jsdelivr.net/npm/fflate@0.8.2/esm/browser.js')).gunzipSync(u);
}
