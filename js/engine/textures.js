// ===== textures: tiling surface maps drawn once on the GPU at start-up =====
// tA = albedo rgb + occlusion (or leaf coverage), tN = normal xy + roughness + metalness
const LAY = {
    ARMOR: 0,
    TECH: 1,
    CONC: 2,
    ROCK: 3,
    ASHLAR: 4,
    RELIEF: 5,
    ROOF: 6,
    REGO: 7,
    GRASS: 8,
    DECK: 9,
    ALIEN: 10,
    BARK: 11,
    LEAF: 12,
    PINE: 13,
    JET: 14,
  },
  NLAY = 15;
const FS_TEX = `precision highp float;varying vec2 u;uniform float L,M;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float pn(vec2 p,float w){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);vec2 a=mod(i,w),b=mod(i+1.,w);return mix(mix(h1(a),h1(vec2(b.x,a.y)),f.x),mix(h1(vec2(a.x,b.y)),h1(b),f.x),f.y);}
float pf(vec2 p,float w){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*pn(p*w+float(i)*17.,w);w*=2.;a*=.5;}return s;}
// stretched noise: different whole-number periods on each axis
float ps(vec2 p,vec2 w){vec2 q=p*w,i=floor(q),f=fract(q);f=f*f*(3.-2.*f);vec2 a=mod(i,w),b=mod(i+1.,w);return mix(mix(h1(a+9.),h1(vec2(b.x,a.y)+9.),f.x),mix(h1(vec2(a.x,b.y)+9.),h1(b+9.),f.x),f.y);}
vec3 wo(vec2 p,float w){p*=w;vec2 i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)),c=mod(i+g,w);vec2 r=g+vec2(h1(c+3.1),h1(c+8.7))-f;float d=length(r);if(d<a){b=a;a=d;id=h1(c+1.7);}else if(d<b)b=d;}return vec3(a,b-a,id);}
float kd(vec2 p,float id,int lv,float stop,out vec2 sz,out float o,out vec2 lp){vec2 a=vec2(0),b=vec2(1);for(int i=0;i<10;i++){if(i>=lv)break;float k=float(i);vec2 s=b-a;if(i>2&&h1(vec2(id,k+50.))<stop)break;float m=.3+.4*h1(vec2(id,k));float sd;if(s.x>s.y*(.75+.6*h1(vec2(id,k+9.)))){m=a.x+s.x*m;sd=step(m,p.x);if(sd>.5)a.x=m;else b.x=m;}else{m=a.y+s.y*m;sd=step(m,p.y);if(sd>.5)a.y=m;else b.y=m;}id=h1(vec2(id+sd*3.7,k+sd*11.))*97.;}
 sz=b-a;o=id;lp=(p-a)/sz;vec2 e=min(p-a,b-p);return min(e.x,e.y);}
float seg(vec2 p,vec2 a,vec2 b,out float t){vec2 d=b-a;t=clamp(dot(p-a,d)/dot(d,d),0.,1.);return length(p-a-d*t);}
vec3 c;float h,r,m,a;
void S(vec2 p){p=fract(p);c=vec3(.8);h=.5;r=.5;m=0.;a=1.;vec2 sz,lp;float id;float n=pf(p,6.);
 if(L<.5){ // painted armour: plates, louvres, hatches, fasteners, worn edges, grime
  float e=kd(p,3.,7,.22,sz,id,lp);float t=h1(vec2(id,1.)),big=step(.07,min(sz.x,sz.y));h=smoothstep(0.,.0045,e)*.55+.16*h1(vec2(id,2.));a=mix(.45,1.,smoothstep(0.,.012,e));
  c=vec3(.74+.2*(h1(vec2(id,3.))-.4));r=.36+.16*h1(vec2(id,4.));
  float in1=smoothstep(.016,.019,e);
  if(t<.15&&big>.5){float q=fract((sz.x>sz.y?p.x:p.y)*72.);float lv=smoothstep(.0,.55,q)*step(q,.8);h-=in1*(.5-.45*lv);c*=mix(1.,.35+.5*lv,in1);a*=mix(1.,.45+.55*lv,in1);m=in1*.6;}
  else if(t<.34&&big>.5){float g=smoothstep(.0035,.0,abs(e-.021));h-=g*.35;a*=1.-g*.5;vec2 k=min(lp,1.-lp)*sz;float b=length(k-vec2(.031));h+=.22*smoothstep(.0075,.005,b);m+=smoothstep(.008,.006,b);}
  else if(t<.44){float g=smoothstep(.0025,.0,abs(fract(lp.x*3.)-.5)*sz.x/3.);h-=g*.25;a*=1.-g*.4;}
  vec2 f=fract(p*52.)-.5;float rv=smoothstep(.24,.16,length(f))*step(.006,e)*step(e,.0165)*step(.45,h1(vec2(id,5.)));h+=rv*.18;c*=1.+rv*.12;
  float st=ps(p,vec2(96.,5.))*ps(p,vec2(31.,3.));float d=smoothstep(.35,.75,n)*.4+smoothstep(.35,.8,st)*.45+smoothstep(.02,.0,e)*.3;c*=mix(vec3(1.),vec3(.52,.47,.42),clamp(d,0.,1.)*.75);r+=d*.28;
  float w=smoothstep(.0052,.0022,e)*smoothstep(.54,.68,pf(p+.37,14.));float sc=smoothstep(.955,.985,ps(p+.1,vec2(7.,240.)))*step(.5,n)+smoothstep(.965,.985,ps(p+.6,vec2(200.,9.)));w=clamp(w*.8+sc*.35,0.,1.);c=mix(c,vec3(.92,.94,.98),w*.8);m=clamp(m+w,0.,1.);r=mix(r,.26,w);
 }else if(L<1.5){ // exposed machinery
  float e=kd(p,11.,9,.10,sz,id,lp);float t=h1(vec2(id,1.));h=.15+.85*h1(vec2(id,2.));float bv=smoothstep(0.,.006,e);h=mix(.0,h,bv);a=mix(.25,1.,smoothstep(0.,.016,e))*(.55+.45*h);c=vec3(.42+.42*h1(vec2(id,3.)));m=.65;r=.34+.3*h1(vec2(id,4.));
  if(t<.3){float q=sz.x<sz.y?lp.x:lp.y;h*=sqrt(max(0.,1.-pow(q*2.-1.,2.)));float lq=sz.x<sz.y?p.y:p.x;h+=.12*step(.7,fract(lq*38.));}
  else if(t<.5){float q=fract((sz.x<sz.y?p.y:p.x)*64.);h-=.3*step(.5,q)*smoothstep(.008,.01,e);a*=1.-.5*step(.5,q);}
  else if(t<.6){float dd=length((lp-.5)*sz)/min(sz.x,sz.y);h+=.3*smoothstep(.36,.3,dd)-.3*smoothstep(.24,.2,dd);}
  c*=mix(vec3(1.),vec3(.55,.42,.3),smoothstep(.45,.8,n)*.7);r+=.25*n*smoothstep(.45,.8,n);
 }else if(L<2.5){ // board-marked concrete
  float f2=pf(p+.3,24.);vec2 j=abs(fract(p*vec2(2.,4.)+.5)-.5);float jt=smoothstep(.0,.006,min(j.x*.5,j.y*.25));h=.5+.12*f2+.1*n;h*=.7+.3*jt;vec2 q=fract(p*vec2(4.,8.))-.5;float ho=smoothstep(.06,.04,length(q*vec2(.5,.25)*2.));h-=ho*.3;vec3 w=wo(p,30.);h-=smoothstep(.16,.05,w.x)*step(.7,w.z)*.25;
  float st=ps(p,vec2(60.,3.))*ps(p+.2,vec2(17.,2.));c=vec3(.60,.585,.56)*(.72+.45*n)*(.9+.2*f2);c*=1.-.45*smoothstep(.3,.7,st);c*=.6+.4*jt;a=.55+.45*jt-ho*.4;r=.82+.12*f2;
 }else if(L<3.5){ // fractured rock
  vec2 q=p+.07*vec2(pf(p,4.)-.5,pf(p+.5,4.)-.5);float R=0.,A=.55,W=4.;for(int i=0;i<5;i++){float v=1.-abs(2.*pn(q*W+float(i)*13.,W)-1.);R+=A*v*v;W*=2.;A*=.52;}vec3 w=wo(q,7.);float cr=smoothstep(.0,.05,w.y+.12*step(.45,w.z));float n2=pf(p+.7,26.);float be=.5+.5*sin(6.2832*(q.y*7.+q.x*2.));h=.75*R+.18*n2+.14*be*n;h*=.6+.4*cr;a=clamp(.25+.75*R,0.,1.)*(.6+.4*cr);c=vec3(.50,.47,.43)*(.35+.6*R+.3*n2);c=mix(c,vec3(.52,.40,.29)*(.4+.7*R),smoothstep(.45,.68,pf(p+.2,4.))*.5);c*=.85+.2*be;r=.86;
 }else if(L<4.5){ // weathered ashlar
  float R=6.;float y=p.y*R;float ro=floor(y);float k=3.+floor(h1(vec2(ro,4.))*2.);float x=p.x*k+h1(vec2(ro,7.));float co=mod(floor(x),k);vec2 f=vec2(fract(x),fract(y));vec2 d=min(f,1.-f)*vec2(1./k,1./R);float er=pf(p+.1,16.);float e=min(d.x,d.y)-.006*er-.02*smoothstep(.62,.8,er)*smoothstep(.03,.0,max(d.x,d.y));float g=smoothstep(.0015,.011,e);id=h1(vec2(ro,co)+2.);float n2=pf(p+.4,28.);vec3 w=wo(p,26.);
  h=g*(.6+.2*id)+.16*n2-.2*smoothstep(.2,.05,w.x)*step(.6,w.z);a=.32+.68*smoothstep(0.,.02,e);c=vec3(.66,.60,.50)*(.62+.35*id)*(.7+.5*n2);c=mix(vec3(.16,.14,.11),c,g);c*=1.-.5*smoothstep(.35,.7,ps(p,vec2(44.,3.))*ps(p+.3,vec2(13.,2.))+.1*n);c=mix(c,vec3(.17,.19,.10),smoothstep(.54,.7,n+.18*(1.-g))*.6);r=.88;
 }else if(L<5.5){ // carved relief panels
  vec2 g=p*4.;vec2 i=floor(g),f=fract(g)-.5;float k=h1(i+5.),k2=h1(i+9.);if(k2>.5)f=f.yx;if(k>.5)f.x=-f.x;float b=max(abs(f.x),abs(f.y));float s=0.;float an=atan(f.y,f.x);
  if(k<.2)s=step(.12,b)*step(.5,fract(b*9.));else if(k<.4)s=step(.5,fract(length(f)*7.+an/6.2832));else if(k<.6){vec2 q=vec2(abs(f.x),f.y);s=max(step(length(q-vec2(.18,.1)),.1)-step(length(q-vec2(.18,.1)),.05),step(abs(f.y+.2),.05)*step(q.x,.26));s=max(s,step(q.x,.045)*step(abs(f.y),.12));s=max(s,step(.28,f.y)*step(.5,fract(f.x*8.)));}else if(k<.8)s=step(.5,fract((abs(f.x)+f.y)*5.));else s=max(step(abs(length(f)-.27),.045),step(length(f),.11)),s=max(s,step(.32,length(f))*step(.5,fract(an*2.546)));
  float fr=smoothstep(.41,.425,b);s=mix(s,1.,fr);s*=1.-smoothstep(.465,.48,b);float n2=pf(p+.2,30.);s*=.7+.3*smoothstep(.72,.5,pf(p+.6,9.));h=s*.75+.2*n2;a=.38+.62*s;c=vec3(.64,.58,.48)*(.55+.45*s)*(.65+.55*n2);c=mix(c,vec3(.17,.19,.11),smoothstep(.55,.75,n+.12*(1.-s))*.7);r=.85;
 }else if(L<6.5){ // asphalt and roofing
  float n2=pf(p+.3,40.);vec3 w=wo(p,90.),w2=wo(p+.05*vec2(n,n2),4.);float cr=smoothstep(.0,.012,w2.y+.05*step(.55,w2.z));h=.4+.3*smoothstep(.5,.1,w.x)+.2*n2;h*=.5+.5*cr;vec2 q=abs(fract(p*2.+.2)-.5);float pa=step(max(q.x*1.4,q.y),.22)*step(.5,h1(floor(p*2.+.2)));c=vec3(.21,.215,.23)*(.65+.6*n2)*(.75+.5*n);c+=.12*step(.72,w.z)*smoothstep(.45,.1,w.x);c=mix(c,c*.62,pa);c*=.55+.45*cr;a=.7+.3*cr;r=.80-.25*smoothstep(.6,.75,n);
 }else if(L<7.5){ // regolith
  float hh=0.;float A=1.;for(int i=0;i<4;i++){float W=5.*pow(2.2,float(i));W=floor(W);vec3 w=wo(p+float(i)*.23,W);float q=w.x/(.22+.2*w.z);hh+=A*(q<1.?(q*q-1.)*.55+.2:.2*exp(-(q-1.)*4.))*step(.35,w.z);A*=.5;}float n2=pf(p+.2,48.);h=.5+.35*hh+.22*n2+.2*n;a=clamp(.75+.4*hh,0.4,1.);c=vec3(.50,.495,.48)*(.6+.35*n+.35*n2)*(.9+.25*hh);r=.94;
 }else if(L<8.5){ // turf and leaf litter
  float n2=pf(p+.3,44.),b=ps(p+.02*n,vec2(150.,40.)),b2=ps(p.yx,vec2(130.,50.));h=.3+.5*max(b,b2)*(.5+.5*n2)+.3*n;a=.4+.6*max(b,b2);c=mix(vec3(.17,.27,.07),vec3(.33,.40,.13),b*n2*1.6);c=mix(c,vec3(.30,.23,.13),smoothstep(.55,.72,n));c*=.55+.7*max(b,b2);r=.9;
 }else if(L<9.5){ // deck plate: tread, seams, gratings
  vec2 g=p*2.;vec2 i=floor(g),f=fract(g);vec2 e2=min(f,1.-f)*.5;float e=min(e2.x,e2.y);float t=h1(i+2.);h=.5*smoothstep(0.,.006,e);a=.4+.6*smoothstep(0.,.02,e);c=vec3(.52)*(.75+.4*n);m=.75;r=.42+.3*n;
  if(t<.55){vec2 q=p*44.;float s=mod(floor(q.x)+floor(q.y),2.);vec2 k=fract(q)-.5;k=s>.5?vec2(k.x+k.y,k.x-k.y):vec2(k.x-k.y,k.x+k.y);float d=length(k*vec2(.75,2.6));h+=.3*smoothstep(.5,.3,d)*step(.02,e);c*=1.+.3*smoothstep(.5,.3,d);}
  else if(t<.8){vec2 k=abs(fract(p*vec2(60.,20.))-.5);float gr=step(.3,k.x)+step(.42,k.y);gr=min(gr,1.);h=mix(h,gr*.5,step(.035,e));a*=mix(1.,.25+.75*gr,step(.035,e));c*=mix(1.,.3+.7*gr,step(.035,e));}
  else{float q=kd(f,h1(i)*50.+1.,5,.2,sz,id,lp);h*=smoothstep(0.,.012,q);a*=.5+.5*smoothstep(0.,.03,q);c*=.8+.3*h1(vec2(id,1.));}
  vec2 k=e2-vec2(.03);float bo=smoothstep(.011,.008,length(k));h+=bo*.3;float ru=smoothstep(.5,.72,n+.1*ps(p,vec2(50.,4.)));c=mix(c,vec3(.36,.20,.11),ru*.55);m*=1.-ru*.7;r+=ru*.3;
 }else if(L<10.5){ // ribbed alien tissue
  vec2 q=p+.05*vec2(sin(p.y*12.566+2.*n),sin(p.x*12.566));float b=abs(sin(q.x*31.416+2.*sin(q.y*6.2832)));float b2=abs(sin(q.y*100.53+3.*sin(q.x*12.566)));vec3 w=wo(q,16.);h=.65*pow(b,.6)+.25*b2*b+.25*smoothstep(.0,.35,w.y);a=.25+.75*pow(b,.5)*(.5+.5*smoothstep(0.,.2,w.y));c=mix(vec3(.22,.18,.30),vec3(.52,.46,.62),b*b2)*(.6+.6*n);r=.24+.25*n;m=.35;
 }else if(L<11.5){float b=ps(p+.03*vec2(n,0),vec2(26.,5.)),b2=ps(p,vec2(60.,14.));h=.7*b+.3*b2;a=.35+.65*b;c=vec3(.34,.26,.19)*(.4+.8*b)*(.7+.5*b2);r=.93;}
 else if(L<12.5){ // leaf spray with coverage
  a=0.;h=0.;c=vec3(.2,.33,.09);for(int i=0;i<170;i++){float k=float(i);float an=h1(vec2(k,1.))*6.2832,ra=sqrt(h1(vec2(k,2.)))*.42;vec2 o=vec2(.5)+vec2(cos(an),sin(an))*ra;float ro=an+(h1(vec2(k,3.))-.5)*2.;vec2 d=p-o;d=vec2(d.x*cos(ro)+d.y*sin(ro),d.y*cos(ro)-d.x*sin(ro));d/=.052+.03*h1(vec2(k,4.));float w=.46*(1.-d.x*d.x);if(abs(d.x)<1.&&abs(d.y)<w){a=1.;float v=smoothstep(.09,.0,abs(d.y))*.3+.12*step(.8,fract((d.x+abs(d.y))*5.));float q=h1(vec2(k,5.));c=mix(vec3(.13,.27,.05),vec3(.42,.52,.14),q)*(1.+v)*(.5+.6*k/170.);h=k/170.+.4*abs(d.y);}}r=.55;
 }else if(L>13.5){ // stealth-aircraft coating: flush seams, a few saw-tooth joints, faint fasteners
  vec2 s2;float i2;vec2 l2;float e=kd(p,21.,5,.25,sz,id,lp);vec2 zg=p+.011*vec2(abs(fract(p.y*22.)*2.-1.),abs(fract(p.x*22.)*2.-1.));float e2=kd(fract(zg),47.,3,0.,s2,i2,l2);float ln=smoothstep(.0028,.0010,e),l3=smoothstep(.0034,.0014,e2);vec2 f=fract(p*70.)-.5;float fs=smoothstep(.17,.09,length(f))*step(.007,e)*step(e,.021);h=.5-.35*ln-.22*l3-.10*fs;a=1.-.30*ln-.14*l3;c=vec3(.80+.045*(h1(vec2(id,3.))-.5)+.035*(h1(vec2(i2,5.))-.5));c*=1.-.34*ln+.10*l3-.09*fs;c*=.96+.08*n;c*=1.-.10*smoothstep(.45,.85,ps(p,vec2(40.,3.))*ps(p+.2,vec2(14.,2.))*1.6);r=.40+.07*n+.06*h1(vec2(id,9.));
 }else{ // conifer bough
  a=0.;h=0.;c=vec3(.09,.19,.08);float t;float d=seg(p,vec2(.5,.0),vec2(.5,.95),t);if(d<.012){a=1.;c=vec3(.27,.19,.12);h=1.;}for(int i=0;i<30;i++){float k=float(i);float s=mod(k,2.)*2.-1.;float y=.02+k/30.*.86;float ln=(.40*(1.-y*.85))*(.8+.35*h1(vec2(k,1.)));vec2 A=vec2(.5,y),B=A+vec2(s*ln,ln*.55+.02);d=seg(p,A,B,t);float al=t*ln;float nd=abs(sin(al*260.+k))*.85+.15;float w=.034*(1.-t*.6);if(d<w*nd){a=1.;float q=h1(vec2(floor(al*83.),k));c=mix(vec3(.05,.13,.07),vec3(.20,.33,.14),q*.7+.3*t)*(.7+.5*(1.-d/w));h=.5+.4*(1.-d/w);}}r=.7;
 }
}
void main(){S(u);if(M<.5){gl_FragColor=vec4(sqrt(clamp(c,0.,1.)),clamp(a,0.,1.));return;}float H0=h,R=r,E=m;float e=1./512.;S(u+vec2(e,0));float hx=h;S(u+vec2(0,e));float hy=h;vec2 n=vec2(H0-hx,H0-hy)*(L>13.5?1.1:L>11.5?.6:3.4);n/=sqrt(1.+dot(n,n));gl_FragColor=vec4(n*.5+.5,clamp(R,.04,1.),clamp(E,0.,1.));}`;
const TX = {};
async function buildTextures(prog) {
  const Z = 512,
    rt = new THREE.WebGLRenderTarget(Z, Z, { depthBuffer: false }),
    un = { L: { value: 0 }, M: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    uniforms: un,
    vertexShader: 'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: FS_TEX,
    depthTest: false,
    depthWrite: false,
  });
  const d = [new Uint8Array(Z * Z * 4 * NLAY), new Uint8Array(Z * Z * 4 * NLAY)],
    b = new Uint8Array(Z * Z * 4);
  for (let l = 0; l < NLAY; l++) {
    for (let k = 0; k < 2; k++) {
      un.L.value = l;
      un.M.value = k;
      pass(mat, rt);
      renderer.readRenderTargetPixels(rt, 0, 0, Z, Z, b);
      if (k === 0 && (l === LAY.LEAF || l === LAY.PINE)) bleed(b, Z);
      d[k].set(b, l * Z * Z * 4);
    }
    prog(l / NLAY);
    await new Promise((r) => setTimeout(r, 0));
  }
  const mk = (a) => {
    const t = new THREE.DataArrayTexture(a, Z, Z, NLAY);
    t.format = THREE.RGBAFormat;
    t.type = THREE.UnsignedByteType;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = min(TOUCH ? 2 : 4, renderer.capabilities.getMaxAnisotropy());
    t.needsUpdate = true;
    return t;
  };
  U.tA.value = mk(d[0]);
  U.tN.value = mk(d[1]);
  rt.dispose();
  mat.dispose();
}
// give uncovered texels the average leaf colour so that mip levels keep their green
function bleed(b, Z) {
  let r = 0,
    g = 0,
    l = 0,
    n = 0;
  for (let i = 0; i < b.length; i += 4)
    if (b[i + 3] > 128) {
      r += b[i];
      g += b[i + 1];
      l += b[i + 2];
      n++;
    }
  r /= n;
  g /= n;
  l /= n;
  for (let i = 0; i < b.length; i += 4)
    if (b[i + 3] <= 128) {
      b[i] = r;
      b[i + 1] = g;
      b[i + 2] = l;
    }
}
// ---------- sky reflections ----------
function initEnvMap() {
  TX.cube = new THREE.WebGLCubeRenderTarget(128, {
    type: post.hdrType,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
  });
  TX.cam = new THREE.CubeCamera(1, 500, TX.cube);
  TX.sc = new THREE.Scene();
}
function updEnvMap(sky) {
  U.uEnv.value = TX.none;
  const vis = sky.visible;
  sky.visible = true;
  const p = sky.parent;
  TX.sc.add(sky);
  TX.cam.update(renderer, TX.sc);
  p.add(sky);
  sky.visible = vis;
  U.uEnv.value = TX.cube.texture;
}
// ---------- sun shadows ----------
const shadow = { size: 2048, on: true, cam: new THREE.OrthographicCamera(-72, 72, 72, -72, 1, 280) };
function initShadow() {
  if (shadow.rt) {
    shadow.rt.depthTexture.dispose();
    shadow.rt.dispose();
  }
  const Z = shadow.size,
    dt = new THREE.DepthTexture(Z, Z, THREE.UnsignedIntType);
  dt.minFilter = dt.magFilter = THREE.NearestFilter;
  shadow.rt = new THREE.WebGLRenderTarget(Z, Z, {
    depthTexture: dt,
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
  });
}
const _sb = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
// point the shadow camera along the sun of the current stage
function aimShadow() {
  const c = shadow.cam,
    s = U.uSun.value;
  const fx = -22,
    fy = -6,
    fz = -38;
  c.position.set(fx + s.x * 130, fy + s.y * 130, fz + s.z * 130);
  c.up.set(0, abs(s.y) > 0.9 ? 0 : 1, abs(s.y) > 0.9 ? 1 : 0);
  c.lookAt(fx, fy, fz);
  c.updateMatrixWorld();
  c.updateProjectionMatrix();
  U.uShM.value.copy(_sb).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
}
// can something of radius r throw a shadow into the shadow map?
function casts(x, y, z, r) {
  const e = shadow.cam.matrixWorldInverse.elements;
  return (
    shadow.on && abs(e[0] * x + e[4] * y + e[8] * z + e[12]) < 72 + r && abs(e[1] * x + e[5] * y + e[9] * z + e[13]) < 72 + r
  );
}
function renderShadow() {
  U.uShOn.value = shadow.on ? 1 : 0;
  if (!shadow.on) return;
  const hide = [env.sky, S1.mesh, S2.mesh, RB.mesh, RW.mesh],
    v = hide.map((m) => m.visible);
  hide.forEach((m) => (m.visible = false));
  for (const n in batches) batches[n].cast(true);
  U.uSh.value = TX.flat;
  U.uPass.value = 1;
  renderer.autoClear = true;
  renderer.setRenderTarget(shadow.rt);
  renderer.render(scene, shadow.cam);
  for (const n in batches) batches[n].cast(false);
  U.uPass.value = 0;
  U.uSh.value = shadow.rt.depthTexture;
  hide.forEach((m, i) => (m.visible = v[i]));
}
