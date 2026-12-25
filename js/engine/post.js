// Post processing and moving lights

// depth-tested sprites, always-on-top sprites, ribbons

// ---------- post processing ----------
const post = { q: 1, fz: 60, fr: 80, fn: 0, shocks: [], flash: 0, flashC: [1, 1, 1], fade: 1, scale: 1, ab: 0, bars: 0 };
function initPost() {
  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const vs = 'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
  const mk = (fs, un, add) =>
    new THREE.ShaderMaterial({
      vertexShader: vs,
      fragmentShader: 'precision highp float;varying vec2 u;' + fs,
      uniforms: un,
      depthTest: false,
      depthWrite: false,
      ...(add ? { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor } : {}),
    });
  post.down = mk(
    `uniform sampler2D t;uniform vec2 px;uniform float first;void main(){vec3 c=texture2D(t,u).rgb*.5;c+=(texture2D(t,u+px).rgb+texture2D(t,u-px).rgb+texture2D(t,u+vec2(px.x,-px.y)).rgb+texture2D(t,u+vec2(-px.x,px.y)).rgb)*.125;if(first>.5){c=min(c,vec3(12.));float b=max(c.r,max(c.g,c.b));c*=smoothstep(.95,2.4,b);}gl_FragColor=vec4(c,1.);}`,
    { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } },
  );
  post.up = mk(
    `uniform sampler2D t;uniform vec2 px;uniform float k;void main(){vec3 c=texture2D(t,u).rgb*4.;c+=(texture2D(t,u+vec2(px.x,0.)).rgb+texture2D(t,u-vec2(px.x,0.)).rgb+texture2D(t,u+vec2(0.,px.y)).rgb+texture2D(t,u-vec2(0.,px.y)).rgb)*2.;c+=texture2D(t,u+px).rgb+texture2D(t,u-px).rgb+texture2D(t,u+vec2(px.x,-px.y)).rgb+texture2D(t,u+vec2(-px.x,px.y)).rgb;gl_FragColor=vec4(c/16.*k,1.);}`,
    { t: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } },
    true,
  );
  post.ao = mk(
    `uniform sampler2D t;uniform vec2 tf,px;uniform float k;float Z(vec2 p){return texture2D(t,p).a;}
   vec3 P(vec2 p){float z=Z(p);return vec3((p*2.-1.)*tf*z,z);}
   void main(){float z=Z(u);if(z>150.){gl_FragColor=vec4(1.);return;}vec3 p=P(u);vec3 a=P(u+vec2(px.x,0.))-p,a2=p-P(u-vec2(px.x,0.)),b=P(u+vec2(0.,px.y))-p,b2=p-P(u-vec2(0.,px.y));a=abs(a.z)<abs(a2.z)?a:a2;b=abs(b.z)<abs(b2.z)?b:b2;vec3 n=normalize(cross(a,b));if(n.z>0.)n=-n;
    float r=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,o=0.;for(int i=0;i<8;i++){float f=(float(i)+.5)/8.;float an=r+float(i)*2.4;float R=mix(.25,2.6,f);vec2 q=u+vec2(cos(an),sin(an))*R/(z*tf*2.);vec3 v=P(q)-p;float d=dot(v,v);o+=max(0.,dot(v,n)/sqrt(d+1e-4)-.12)*(1.-smoothstep(4.,12.,d));}
    gl_FragColor=vec4(clamp(1.-o/8.*2.1*k,0.,1.));}`,
    { t: { value: null }, tf: { value: new THREE.Vector2() }, px: { value: new THREE.Vector2() }, k: { value: 1 } },
  );
  post.dof = mk(
    `uniform sampler2D t;uniform vec2 asp;uniform vec3 foc;float C(float z){return z>400.?.1:clamp((z-foc.x)/foc.y,0.,1.)+clamp((foc.z-z)/foc.z,0.,.8);}
   void main(){vec4 c=texture2D(t,u);float k=C(c.a);vec3 s=min(c.rgb,vec3(6.));float w=1.;float r=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832;for(int i=0;i<12;i++){float f=sqrt((float(i)+.5)/12.);float a=float(i)*2.39996+r*.25;vec4 q=texture2D(t,u+vec2(cos(a),sin(a))*f*asp*max(k,.12));float g=C(q.a);g=q.a<c.a-4.?g:1.;s+=min(q.rgb,vec3(6.))*g;w+=g;}gl_FragColor=vec4(s/w,k);}`,
    { t: { value: null }, asp: { value: new THREE.Vector2() }, foc: { value: V3(50, 70, 0) } },
  );
  post.out = mk(
    `uniform sampler2D t,b,ao,df;uniform float dofk;uniform vec2 hp;uniform float asp,ab,fade,time,expo,bars;uniform vec4 fl;uniform vec3 tint;uniform vec4 sh[4];
   vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
   void main(){vec2 v=u;for(int i=0;i<4;i++){vec2 d=(v-sh[i].xy)*vec2(asp,1.);float r=length(d);float w=sh[i].z;float g=(r-w)/.05;v-=normalize(d+1e-5)/vec2(asp,1.)*exp(-g*g)*sh[i].w;}
    vec2 e=(v-.5);float q=dot(e,e);vec2 o=e*q*(.012+ab);vec3 c=vec3(texture2D(t,v-o).r,texture2D(t,v).g,texture2D(t,v+o).b);
    if(dofk>.5){vec4 D=texture2D(df,v)*.4+(texture2D(df,v+hp)+texture2D(df,v-hp)+texture2D(df,v+vec2(hp.x,-hp.y))+texture2D(df,v+vec2(-hp.x,hp.y)))*.15;float A=texture2D(ao,v).r*.28+(texture2D(ao,v+hp).r+texture2D(ao,v-hp).r+texture2D(ao,v+vec2(hp.x,-hp.y)).r+texture2D(ao,v+vec2(-hp.x,hp.y)).r)*.18;float L=max(c.r,max(c.g,c.b));c=mix(c,D.rgb,smoothstep(.02,.45,D.a));c*=mix(1.,A,1.-smoothstep(.8,1.8,L));}
    c+=texture2D(b,v).rgb*.4;c*=expo;c*=1.-q*.75;c=aces(c);c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,1.12);c*=tint;c=pow(c,vec3(.4545));
    c=mix(c,fl.rgb,fl.a);c*=fade;c*=step(bars,u.y)*step(bars,1.-u.y);c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2))+time)*43758.5)-.5)*.012;gl_FragColor=vec4(c,1.);}`,
    {
      t: { value: null },
      b: { value: null },
      ao: { value: null },
      df: { value: null },
      dofk: { value: 0 },
      hp: { value: new THREE.Vector2() },
      asp: { value: 1 },
      ab: { value: 0 },
      fade: { value: 1 },
      time: { value: 0 },
      expo: { value: 1 },
      bars: { value: 0 },
      fl: { value: new THREE.Vector4() },
      tint: { value: V3(1, 1, 1) },
      sh: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, -1, 0)) },
    },
  );
  post.mesh = new THREE.Mesh(tri, post.out);
  post.mesh.frustumCulled = false;
  post.sc = new THREE.Scene();
  post.sc.add(post.mesh);
  post.cam = new THREE.Camera();
}
function resizePost(w, h, ms) {
  [post.rt, post.aoT, post.dfT, ...(post.mips || [])].forEach((r) => r && r.dispose());
  const gl = renderer.getContext();
  const hdr = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
  const o = {
    type: hdr ? THREE.HalfFloatType : THREE.UnsignedByteType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: false,
  };
  post.hdrType = o.type;
  post.rt = new THREE.WebGLRenderTarget(w, h, { ...o, depthBuffer: true, samples: ms });
  post.mips = [];
  post.fine = !!hdr;
  post.float = !!gl.getExtension('EXT_color_buffer_float');
  const hw = max(2, w >> 1),
    hh = max(2, h >> 1);
  post.aoT = new THREE.WebGLRenderTarget(hw, hh, { depthBuffer: false });
  post.dfT = new THREE.WebGLRenderTarget(hw, hh, o);
  let a = w,
    b = h;
  for (let i = 0; i < 6; i++) {
    a = max(2, a >> 1);
    b = max(2, b >> 1);
    post.mips.push(new THREE.WebGLRenderTarget(a, b, o));
  }
}
function pass(mat, target) {
  post.mesh.material = mat;
  renderer.setRenderTarget(target);
  renderer.render(post.sc, post.cam);
}
function renderFrame() {
  renderShadow();
  renderer.autoClear = true;
  renderer.setRenderTarget(post.rt);
  camera.updateMatrixWorld();
  renderer.render(scene, camera);
  renderer.autoClear = false;
  let src = post.rt;
  const D = post.down.uniforms,
    W = post.up.uniforms;
  post.mips.forEach((m, i) => {
    D.t.value = src.texture;
    D.px.value.set(1 / src.width, 1 / src.height);
    D.first.value = i ? 0 : 1;
    pass(post.down, m);
    src = m;
  });
  for (let i = post.mips.length - 1; i > 0; i--) {
    const m = post.mips[i];
    W.t.value = m.texture;
    W.px.value.set(1 / m.width, 1 / m.height);
    W.k.value = 0.85;
    pass(post.up, post.mips[i - 1]);
  }
  const O = post.out.uniforms;
  const q = post.fine && post.q > 0;
  O.dofk.value = q ? 1 : 0;
  if (q) {
    const w = post.aoT.width,
      h = post.aoT.height,
      A = post.ao.uniforms,
      F = post.dof.uniforms,
      tf = Math.tan((camera.fov * PI) / 360);
    A.t.value = F.t.value = post.rt.texture;
    A.tf.value.set(tf * camera.aspect, tf);
    A.px.value.set(1 / w, 1 / h);
    pass(post.ao, post.aoT);
    const R = 0.0068;
    F.asp.value.set(camera.aspect < 1 ? (R / camera.aspect) * 0.8 : R / camera.aspect, camera.aspect < 1 ? R * 0.8 : R);
    F.foc.value.set(post.fz, post.fr, post.fn);
    pass(post.dof, post.dfT);
    O.ao.value = post.aoT.texture;
    O.df.value = post.dfT.texture;
    O.hp.value.set(0.9 / w, 0.9 / h);
  }
  O.t.value = post.rt.texture;
  O.b.value = post.mips[0].texture;
  O.asp.value = camera.aspect;
  O.time.value = U.uTime.value % 10;
  O.fade.value = post.fade;
  O.ab.value = post.ab;
  O.bars.value = post.bars;
  O.fl.value.set(...post.flashC, post.flash);
  for (let i = 0; i < 4; i++) {
    const s = post.shocks[i];
    s ? O.sh.value[i].set(s.x, s.y, s.r, s.a) : O.sh.value[i].set(0, 0, -9, 0);
  }
  pass(post.out, null);
}
// moving explosion lights: keep the four brightest
const lights = [];
function light(x, y, z, r, g, b, pw, life) {
  lights.push({ x, y, z, r, g, b, pw, t: 0, life });
}
function updLights(dt) {
  for (let i = lights.length - 1; i >= 0; i--) {
    const l = lights[i];
    l.t += dt;
    if (l.t >= l.life) lights.splice(i, 1);
    else l.k = l.pw * (1 - l.t / l.life) ** 2;
  }
  lights.sort((a, b) => b.k - a.k);
  for (let i = 0; i < 4; i++) {
    const l = lights[i];
    if (l) {
      U.uL.value[i].set(l.x, l.y, l.z, 60 + l.pw * 8);
      U.uLC.value[i].set(l.r * l.k, l.g * l.k, l.b * l.k);
    } else U.uLC.value[i].set(0, 0, 0);
  }
  if (lights.length > 30) lights.length = 30;
}
