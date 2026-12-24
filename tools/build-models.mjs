// Turns the sculta sources in tools/models into js/models/baked.js.
//   cd tools && npm install && npm run models            every model
//   npm run models -- ship ally                          evaluate only these, then bake all
// Per model the output holds: s scale, v vertices, i indices, g [palette, count] groups,
// p [linear colour, material] palette, d base64 (int16 positions, uint16 indices, int8 normals).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(here, '../js/models/baked.js');
const GLB = path.join(here, 'build');
const names = fs.readdirSync(path.join(here, 'models')).filter((f) => f.endsWith('.sculta')).map((f) => f.slice(0, -7));
const only = process.argv.slice(2);
fs.mkdirSync(GLB, { recursive: true });
const prelude = fs.readFileSync(path.join(here, 'prelude.sculta'), 'utf8');
for (const n of names) {
  const glb = path.join(GLB, `${n}.glb`);
  if (fs.existsSync(glb) && !only.includes(n) && only.length) continue;
  const src = path.join(os.tmpdir(), `${n}.sculta`);
  fs.writeFileSync(src, prelude + fs.readFileSync(path.join(here, 'models', `${n}.sculta`), 'utf8'));
  execFileSync(path.join(here, 'node_modules/.bin/sculta'), ['eval', '--strict', '--scene', '--out', glb, src], { stdio: ['ignore', 'ignore', 'inherit'] });
}

const out={};let tot=0;
for(const n of names){const b=fs.readFileSync(`${GLB}/${n}.glb`),jl=b.readUInt32LE(12),j=JSON.parse(b.slice(20,20+jl)),bin=b.slice(20+jl+8);
 const pal=[],P=[],N=[],I=[],G=[];
 const rd=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],o=(v.byteOffset||0)+(a.byteOffset||0),c={SCALAR:1,VEC3:3,VEC4:4}[a.type],k=a.count*c;const r=[];for(let q=0;q<k;q++)r.push(a.componentType===5126?bin.readFloatLE(o+q*4):a.componentType===5123?bin.readUInt16LE(o+q*2):bin.readUInt32LE(o+q*4));return r};
 const mul=(A,B)=>{const R=Array(16).fill(0);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)R[c*4+r]+=A[k*4+r]*B[c*4+k];return R};
 const loc=nd=>{if(nd.matrix)return nd.matrix;const[x,y,z,w]=nd.rotation||[0,0,0,1],[a,b2,c]=nd.scale||[1,1,1],t=nd.translation||[0,0,0];return[(1-2*(y*y+z*z))*a,2*(x*y+z*w)*a,2*(x*z-y*w)*a,0,2*(x*y-z*w)*b2,(1-2*(x*x+z*z))*b2,2*(y*z+x*w)*b2,0,2*(x*z+y*w)*c,2*(y*z-x*w)*c,(1-2*(x*x+y*y))*c,0,...t,1]};
 const walk=(ni,M)=>{const nd=j.nodes[ni],m=mul(M,loc(nd));const det=m[0]*(m[5]*m[10]-m[9]*m[6])-m[4]*(m[1]*m[10]-m[9]*m[2])+m[8]*(m[1]*m[6]-m[5]*m[2]);
  const C=[m[5]*m[10]-m[6]*m[9],m[6]*m[8]-m[4]*m[10],m[4]*m[9]-m[5]*m[8],m[2]*m[9]-m[1]*m[10],m[0]*m[10]-m[2]*m[8],m[1]*m[8]-m[0]*m[9],m[1]*m[6]-m[2]*m[5],m[2]*m[4]-m[0]*m[6],m[0]*m[5]-m[1]*m[4]].map(v=>v*Math.sign(det));
  if(nd.mesh!==undefined)for(const p of j.meshes[nd.mesh].primitives){const mt=j.materials[p.material],id=mt.name.split('_').pop(),col=mt.pbrMetallicRoughness.baseColorFactor.slice(0,3).map(v=>+v.toFixed(4));const pk=JSON.stringify([col,id]);let pi=pal.indexOf(pk);if(pi<0)pi=pal.push(pk)-1;
   const a=rd(p.attributes.POSITION),q=rd(p.attributes.NORMAL),ix=rd(p.indices),base=P.length/3;for(let i=0;i<a.length;i+=3){const[x,y,z]=[a[i],a[i+1],a[i+2]],[u,v,w]=[q[i],q[i+1],q[i+2]];const X=m[0]*x+m[4]*y+m[8]*z+m[12],Y=m[1]*x+m[5]*y+m[9]*z+m[13],Z=m[2]*x+m[6]*y+m[10]*z+m[14];let A=C[0]*u+C[3]*v+C[6]*w,B=C[1]*u+C[4]*v+C[7]*w,D=C[2]*u+C[5]*v+C[8]*w;const l=Math.hypot(A,B,D)||1;P.push(X,-Z,Y);N.push(A/l,-D/l,B/l)}
   G.push([pi,ix.length]);for(let i=0;i<ix.length;i+=3)det<0?I.push(ix[i]+base,ix[i+2]+base,ix[i+1]+base):I.push(ix[i]+base,ix[i+1]+base,ix[i+2]+base)}(nd.children||[]).forEach(c=>walk(c,m))};
 j.scenes[0].nodes.forEach(r=>walk(r,[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]));
 const mx=P.reduce((a,v)=>Math.max(a,Math.abs(v)),0),nv=P.length/3,wide=nv>65535;if(wide)throw n+' too big';
 const buf=Buffer.alloc(nv*6+nv*3+(nv&1)+I.length*2);let o=0;for(const v of P){buf.writeInt16LE(Math.round(v/mx*32767),o);o+=2}for(const i of I){buf.writeUInt16LE(i,o);o+=2}for(const v of N){buf.writeInt8(Math.round(v*127),o);o++}
 out[n]={s:mx,v:nv,i:I.length,g:G,p:pal.map(x=>JSON.parse(x)),d:buf.toString('base64')};tot+=I.length/3;console.log(n,nv,I.length/3)}
fs.writeFileSync(OUT,'// Hulls and structures modelled with sculta (github.com/wrong-nebula/sculta): boolean-cut bays, bevels and lofts,\n// exported as quantised meshes. Per model: s scale, v vertices, i indices, g [palette, count], p [linear colour, material], d base64 (int16 xyz, uint16 index, int8 normal)\nconst BAKED='+JSON.stringify(out).replace(/"d":/g,'\n"d":')+';\n');console.log(names.length, 'models,', tot, 'triangles');
