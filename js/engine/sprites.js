// Sprites and ribbons

// ---------- billboards ----------
const SP = { GLOW: 0, ORB: 1, RING: 2, STREAK: 3, PUFF: 4, LOCK: 5, FLARE: 6, SHIELD: 7, NEEDLE: 8, ITEM: 9 };
class Sprites {
  constructor(cap, depth) {
    this.cap = cap;
    this.n = 0;
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.buf = new THREE.InstancedInterleavedBuffer(new Float32Array(cap * 16), 16, 1);
    this.buf.setUsage(THREE.DynamicDrawUsage);
    this.a = this.buf.array;
    ['a0', 'a1', 'a2', 'a3'].forEach((n, i) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(this.buf, 4, i * 4)));
    this.g = g;
    const m = new THREE.ShaderMaterial({
      uniforms: U,
      transparent: true,
      depthWrite: false,
      depthTest: depth,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.ZeroFactor,
      blendDstAlpha: THREE.OneFactor,
      blendEquation: THREE.AddEquation,
      vertexShader: `attribute vec4 a0,a1,a2,a3;varying vec2 q;varying vec4 c;varying vec2 k;uniform float uTime;
     void main(){q=position.xy;c=a2;k=vec2(a1.w,a3.y);vec4 v=viewMatrix*vec4(a0.xyz,1.);vec2 p=position.xy;
      float ax=dot(a1.xyz,a1.xyz);if(ax>1e-6){vec3 d=(viewMatrix*vec4(a1.xyz,0.)).xyz;float L=length(d.xy);vec2 u=L>1e-4?d.xy/L:vec2(0,1);v.xyz+=d*p.y;v.xy+=vec2(-u.y,u.x)*p.x*a0.w+u*p.y*a0.w;}
      else{float s=sin(a3.x),o=cos(a3.x);p=vec2(p.x*o-p.y*s,p.x*s+p.y*o);v.xy+=p*a0.w;}
      gl_Position=projectionMatrix*v;}`,
      fragmentShader: `precision highp float;varying vec2 q;varying vec4 c;varying vec2 k;${GLSL_COMMON}
     void main(){float r=length(q),t=k.x;vec3 o=vec3(0);float a=0.;
      if(t<.5){float g=max(0.,1.-r);g*=g;o=c.rgb*g*c.a;}
      else if(t<1.5){float e=smoothstep(1.,.86,r);float core=smoothstep(.52,.3,r);float rim=smoothstep(.45,.68,r)*e;o=mix(c.rgb*.28,c.rgb*1.9,rim)*e+vec3(1.7,1.6,1.6)*core;a=e;}
      else if(t<2.5){float w=k.y;float g=smoothstep(w,0.,abs(r-(1.-w)));o=c.rgb*g*g*c.a;}
      else if(t<3.5){float g=max(0.,1.-abs(q.x));float h=1.-q.y*q.y;g*=g;o=(c.rgb*g+vec3(1.)*pow(g,6.))*h*c.a;}
      else if(t<4.5){float n=fbm(q*1.7+k.y*31.);float g=smoothstep(1.,.15,r+(n-.45)*.95);if(g<=0.)discard;float lt=1.;if(c.a>=0.)lt=.55+.75*clamp(q.y*.45+.35+(fbm(q*3.4+k.y*31.+vec2(.0,.12))-fbm(q*3.4+k.y*31.))*5.,0.,1.);o=c.rgb*g*(.45+1.1*n)*abs(c.a)*lt;a=c.a<0.?g*.25*abs(c.a):g*c.a;}
      else if(t<5.5){vec2 b=abs(q);float m=max(b.x,b.y);float g=step(m,.98)*step(.84,m)*step(.45,min(b.x,b.y));g+=step(abs(b.x+b.y-.42),.05);o=c.rgb*g*c.a*1.6;}
      else if(t<6.5){float g=max(0.,1.-r);float s=max(0.,1.-abs(q.x)*14.)*max(0.,1.-abs(q.y))+max(0.,1.-abs(q.y)*14.)*max(0.,1.-abs(q.x));o=c.rgb*(g*g*g*1.5+s*s)*c.a;}
      else if(t<7.5){float e=smoothstep(1.,.95,r);float f=pow(r,3.);vec2 h=q*5.;h.x+=.5*mod(floor(h.y),2.);vec2 z=abs(fract(h)-.5);float x=smoothstep(.36,.5,max(z.x,z.y));o=c.rgb*e*(f*1.2+x*.5*f)*c.a;}
      else if(t<8.5){float g=smoothstep(1.,.7,abs(q.x)+pow(abs(q.y),6.));float co=smoothstep(.42,.1,abs(q.x))*smoothstep(.8,.4,abs(q.y));o=c.rgb*1.7*g*(1.-co)+vec3(1.35,1.3,1.2)*co;a=g;}
      else{vec2 b=abs(q);float d=b.x+b.y;float e=step(d,1.)*smoothstep(.72,.95,d);o=c.rgb*(e*2.+max(0.,1.-r)*.6);a=step(d,1.)*.55;}
      if(max(o.r,max(o.g,o.b))+a<.003)discard;gl_FragColor=vec4(o,a);}`,
    });
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = depth ? 20 : 30;
    scene.add(this.mesh);
  }
  add(t, x, y, z, s, r, g, b, a = 1, rot = 0, par = 0.2, ax = 0, ay = 0, az = 0) {
    if (this.n >= this.cap) return;
    const A = this.a,
      o = this.n++ * 16;
    A[o] = x;
    A[o + 1] = y;
    A[o + 2] = z;
    A[o + 3] = s;
    A[o + 4] = ax;
    A[o + 5] = ay;
    A[o + 6] = az;
    A[o + 7] = t;
    A[o + 8] = r;
    A[o + 9] = g;
    A[o + 10] = b;
    A[o + 11] = a;
    A[o + 12] = rot;
    A[o + 13] = par;
  }
  flush() {
    this.g.instanceCount = this.n;
    this.mesh.visible = this.n > 0;
    if (this.n) {
      this.buf.clearUpdateRanges();
      this.buf.addUpdateRange(0, this.n * 16);
      this.buf.needsUpdate = true;
    }
    this.n = 0;
  }
}
// ---------- camera-facing ribbons for lasers and trails ----------
class Ribbons {
  constructor(cap, depth = false) {
    this.cap = cap;
    this.nv = 0;
    this.ni = 0;
    const g = (this.g = new THREE.BufferGeometry());
    this.p = new THREE.BufferAttribute(new Float32Array(cap * 3), 3);
    this.c = new THREE.BufferAttribute(new Float32Array(cap * 4), 4);
    this.uv = new THREE.BufferAttribute(new Float32Array(cap * 3), 3);
    this.ix = new THREE.BufferAttribute(new Uint16Array(cap * 3), 1);
    [this.p, this.c, this.uv, this.ix].forEach((b) => b.setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('position', this.p);
    g.setAttribute('c4', this.c);
    g.setAttribute('st', this.uv);
    g.setIndex(this.ix);
    this.mesh = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: U,
        transparent: true,
        depthWrite: false,
        depthTest: depth,
        side: THREE.DoubleSide,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneFactor,
        blendSrcAlpha: THREE.ZeroFactor,
        blendDstAlpha: THREE.OneFactor,
        blendEquation: THREE.AddEquation,
        vertexShader: `attribute vec4 c4;attribute vec3 st;varying vec4 c;varying vec3 q;void main(){c=c4;q=st;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
        fragmentShader: `precision highp float;varying vec4 c;varying vec3 q;uniform float uTime;void main(){float s=length(q.xz);float g=max(0.,1.-s);float w=.88+.12*sin(q.y*2.2-uTime*46.);vec3 o=c.rgb*g*g*1.5*w+(c.rgb*.45+.55)*smoothstep(.36,.08,s)*c.a;gl_FragColor=vec4(o*c.a,0.);}`,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = depth ? 19 : 25;
    scene.add(this.mesh);
  }
  // pts: flat xyz list; widths and alpha are functions of 0..1, or lists with one value per point
  // caps: 1 rounds off the glow beyond the first point, 2 beyond the last; without them it ends in a straight edge
  add(pts, n, w, r, g, b, a = 1, taper = 1, caps = 0) {
    const m = n + (caps & 1) + (caps >> 1);
    if (this.nv + m * 2 > this.cap || n < 2) return;
    const P = this.p.array,
      C = this.c.array,
      S = this.uv.array,
      I = this.ix.array,
      cp = camera.position;
    let L = 0;
    const v0 = this.nv;
    for (let e = 0; e < m; e++) {
      const at = e - (caps & 1),
        i = clamp(at, 0, n - 1),
        out = at - i; // -1 and 1: the tip of a cap
      const j = i * 3,
        k = min(i, n - 2) * 3;
      let dx = pts[k + 3] - pts[k],
        dy = pts[k + 4] - pts[k + 1],
        dz = pts[k + 5] - pts[k + 2];
      const f = i / (n - 1),
        wd = (typeof w === 'number' ? w : w[i]) * (taper === 1 ? 1 : taper === 2 ? f : taper === 3 ? sin(f * PI) ** 0.5 : 1 - f),
        ext = out ? (out * wd) / (hypot(dx, dy, dz) || 1) : 0;
      const x = pts[j] + dx * ext,
        y = pts[j + 1] + dy * ext,
        z = pts[j + 2] + dz * ext,
        vx = x - cp.x,
        vy = y - cp.y,
        vz = z - cp.z;
      let sx = dy * vz - dz * vy,
        sy = dz * vx - dx * vz,
        sz = dx * vy - dy * vx;
      const l = hypot(sx, sy, sz) || 1;
      const ww = wd / l;
      sx *= ww;
      sy *= ww;
      sz *= ww;
      const a0 = typeof a === 'number' ? a : a[i],
        al = taper === 2 ? a0 * f : taper === 4 ? a0 * (1 - f) : a0;
      if (i && !out) L += hypot(x - pts[j - 3], y - pts[j - 2], z - pts[j - 1]);
      for (let s = -1; s < 2; s += 2) {
        const o = this.nv * 3,
          q = this.nv * 4,
          u = this.nv * 3;
        P[o] = x + sx * s;
        P[o + 1] = y + sy * s;
        P[o + 2] = z + sz * s;
        C[q] = r;
        C[q + 1] = g;
        C[q + 2] = b;
        C[q + 3] = al;
        S[u] = s;
        S[u + 1] = L;
        S[u + 2] = abs(out);
        this.nv++;
      }
      if (e < m - 1) {
        const o = v0 + e * 2;
        I[this.ni++] = o;
        I[this.ni++] = o + 1;
        I[this.ni++] = o + 2;
        I[this.ni++] = o + 1;
        I[this.ni++] = o + 3;
        I[this.ni++] = o + 2;
      }
    }
  }
  line(x, y, z, X, Y, Z, w, r, g, b, a = 1) {
    _l[0] = x;
    _l[1] = y;
    _l[2] = z;
    _l[3] = X;
    _l[4] = Y;
    _l[5] = Z;
    this.add(_l, 2, w, r, g, b, a);
  }
  flush() {
    this.g.setDrawRange(0, this.ni);
    this.mesh.visible = this.ni > 0;
    if (this.ni)
      [
        [this.p, this.nv * 3],
        [this.c, this.nv * 4],
        [this.uv, this.nv * 3],
        [this.ix, this.ni],
      ].forEach(([b, n]) => {
        b.clearUpdateRanges();
        b.addUpdateRange(0, n);
        b.needsUpdate = true;
      });
    this.nv = this.ni = 0;
  }
}
const _l = new Float32Array(6);
let S1, S2, RB, RW;
