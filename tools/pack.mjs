// Writes js/models/baked.bin; js/models/baked.js reads it. Gzip over: length of the header (uint32), header (JSON, per model:
// s scale, v vertices, i indices, g [palette, count] groups, p [linear colour, material] palette), then per model the
// planes of int16 x, y, z, of the uint16 indices and of int8 normals x, y, z. Each value is stored as the difference to the
// one before it, 16-bit ones zigzagged and split into low and high bytes: that is what makes them compress well.
import zlib from 'node:zlib';

function plane16(a, stride) {
  const n = a.length,
    out = Buffer.alloc(n * 2);
  let o = 0;
  for (let k = 0; k < stride; k++)
    for (let i = k, last = 0; i < n; i += stride) {
      const d = ((a[i] - last) << 16) >> 16,
        z = ((d << 1) ^ (d >> 15)) & 65535;
      last = a[i];
      out[o] = z & 255;
      out[n + o++] = z >> 8;
    }
  return out;
}
function plane8(a, stride) {
  const out = Buffer.alloc(a.length);
  let o = 0;
  for (let k = 0; k < stride; k++)
    for (let i = k, last = 0; i < a.length; i += stride) {
      out[o++] = a[i] - last;
      last = a[i];
    }
  return out;
}
// models: { name: { s, v, i, g, p, pos: Int16Array, idx: Uint16Array, nor: Int8Array } }
export function pack(models) {
  const head = {},
    body = [];
  for (const [n, { pos, idx, nor, ...h }] of Object.entries(models)) {
    head[n] = h;
    body.push(plane16(pos, 3), plane16(idx, 1), plane8(nor, 3));
  }
  const json = Buffer.from(JSON.stringify(head)),
    len = Buffer.alloc(4);
  len.writeUInt32LE(json.length);
  return zlib.gzipSync(Buffer.concat([len, json, ...body]), { level: 9 });
}
