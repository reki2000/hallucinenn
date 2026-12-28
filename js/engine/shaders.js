// Shared uniforms and the material shader used by every model

// shared uniforms
const U = {
  uTime: { value: 0 },
  uScroll: { value: 0 },
  uSun: { value: V3(0, 1, 0) },
  uSunC: { value: V3(1, 1, 1) },
  uAmbT: { value: V3() },
  uAmbB: { value: V3() },
  uFog: { value: V3() },
  uGlow: { value: V3() },
  uFogD: { value: 0.01 },
  uFogS: { value: 26 },
  uPass: { value: 0 },
  uLo: { value: 0 },
  tH: { value: null },
  uRow: { value: 0 },
  uShOn: { value: 0 },
  uShM: { value: new THREE.Matrix4() },
  uSh: { value: null },
  uEnv: { value: null },
  tA: { value: null },
  tN: { value: null },
  uCity: { value: 0 },
  uHz: { value: 0 },
  uBase: { value: 0 },
  uAmp: { value: 0 },
  uCut: { value: 0 },
  uEarth: { value: null },
  uMoon: { value: null },
  uMoonDetail: { value: null },
  uAsc: { value: 1 },
  uOut: { value: 0 },
  uYaw: { value: 0 },
  uGate: { value: 1e6 },
  uGrow: { value: 1 },
  uPort: { value: new THREE.Vector4(0, 0, 0, 0) },
  uCurve: { value: 0 },
  uScar: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0.001, 0)) },
  uPit: { value: [new THREE.Vector4(0, 0, 1, 0), new THREE.Vector4(0, 0, 1, 0)] },
  uTop: { value: V3() },
  uLow: { value: V3() },
  uL: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 1)) },
  uLC: { value: [0, 1, 2, 3].map(() => V3()) },
};
// noise per pixel without visible pattern (interleaved gradient noise)
const dither = (p = 'gl_FragCoord.xy') => `fract(52.9829189*fract(dot(${p},vec2(.06711056,.00583715))))`;
const GLSL_COMMON = `
uniform float uPass,uLo;
uniform float uAsc,uOut,uYaw,uGate,uGrow,uCurve;uniform float uTime,uScroll,uFogD,uFogS,uHz;uniform vec3 uSun,uSunC,uAmbT,uAmbB,uFog,uGlow,uTop,uLow;uniform vec4 uL[4];uniform vec3 uLC[4];
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm4(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
float fbm(vec2 p){return uLo>.5?.67*ns(p)+.2675*ns(mat2(1.6,1.2,-1.2,1.6)*p):fbm4(p);}
vec3 fogc(vec3 rd){float g=pow(max(dot(rd,uSun),0.),6.);return uFog+uGlow*g*.8;}
vec3 fogit(vec3 c,vec3 w){vec3 d=w-cameraPosition;float l=length(d);float f=1.-exp(-pow(max(l-uFogS,0.)*uFogD,1.35));float hz=uHz*(1.-exp(-max(l-uFogS*.72,0.)*.022))*smoothstep(8.,-20.,w.y);f=1.-(1.-f)*(1.-hz);return mix(c,fogc(d/l),f);}
// a round window in space (centre, radius): what lies beyond is only there for a line of sight that passes through it.
// >0 inside, in units of the radius; 1 when there is no window
uniform vec4 uPort;
float port(vec3 w){if(uPort.w<=0.)return 1.;vec3 n=vec3(sin(uYaw),0.,cos(uYaw)),d=w-cameraPosition;float t=dot(uPort.xyz-cameraPosition,n)/dot(d,n);if(t<0.||t>1.)return -1.;return 1.-length(cameraPosition+d*t-uPort.xyz)/uPort.w;}
float vz(vec3 w){return -(viewMatrix*vec4(w,1.)).z;}
vec3 dyn(vec3 w,vec3 n){vec3 s=vec3(0);for(int i=0;i<4;i++){vec3 d=uL[i].xyz-w;float r=dot(d,d);s+=uLC[i]*(.35+.65*max(dot(n,normalize(d)),0.))*uL[i].w/(uL[i].w+r);}return s;}
`;
// ground height, shared by the terrain mesh and by everything that stands on it
const LAND = -18; // level ground and the sea, before swell and altitude
const RAILX = -31; // the railway of stage 3
const GLSL_HEIGHT = `
uniform vec4 uPit[2];uniform float uBase,uAmp;
// silo pits open and close, so they stay out of the height map
float pit(vec2 p){float s=0.;for(int i=0;i<2;i++)s+=uPit[i].w*(1.-smoothstep(.45,1.,length(p-uPit[i].xy)/uPit[i].z));return s;}
float prof(float z){return uAmp*(sin(z*.0185+1.)+.6*sin(z*.0091+2.3));}
float canal(float d){float c=mod(d,960.);return smoothstep(800.,808.,c)*(1.-smoothstep(952.,960.,c));}
float ridge(vec2 p){float a=.55,s=0.;for(int i=0;i<4;i++){float n=1.-abs(2.*ns(p)-1.);s+=a*n*n;p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.45;}return s;}
float crater(vec2 p,float s,float k){p/=s;vec2 i=floor(p),f=fract(p);float h=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y));vec2 id=i+g;float r=.18+.3*h21(id+7.7);vec2 c=g+.25+.5*vec2(h21(id),h21(id+3.3));float d=length(f-c)/r;if(d<1.6)h+=r*s*k*(d<1.?(d*d-1.)*.5+.16:.16*exp(-(d-1.)*5.));}return h;}
float hump(float d,float a,float b){return smoothstep(a-30.,a+20.,d)*(1.-smoothstep(b-20.,b+30.,d));}
float walls(float x,float d){float s=max(-x+6.*sin(d*.0093+.6),x-34.+6.*sin(d*.0117+2.));
#if TYPE==2
 s+=20.*hump(d,720.,940.)-24.*hump(d,960.,1180.);
#elif TYPE==3
 s+=13.*smoothstep(1440.,1520.,d);
#elif TYPE==5
 s+=34.*smoothstep(1760.,1880.,d);
#endif
 return s;}
float land(float d){return -8.*hump(d,680.,900.)+6.*hump(d,930.,1130.)-8.*hump(d,1160.,1380.)-15.*smoothstep(1640.,1720.,d);}
float H(vec2 p){float sx=walls(p.x,-p.y);
#if TYPE==0
 return ${LAND}.-canal(-p.y)*smoothstep(9.6,8.6,abs(p.x))*1.4;
#elif TYPE==1
 float n=fbm4(p*.021+3.);float h=-21.+(n-.37)*46.+land(-p.y);h+=smoothstep(26.,90.,sx)*26.*fbm4(p*.04);h-=smoothstep(4.,40.,p.x)*5.;h=min(h,mix(-9.,30.,smoothstep(24.,60.,sx)));h-=13.*(1.-smoothstep(7.,13.,abs(p.x)))+13.*(1.-smoothstep(6.,13.,abs(p.x+27.+5.*sin(p.y*.011))));return h;
#elif TYPE==2
 float r=ridge(p*.018);float l=smoothstep(12.,75.,sx);float h=-29.+r*mix(20.,66.,l)-smoothstep(0.,30.,p.x)*(1.-smoothstep(34.,60.,p.x))*5.;return min(h,-14.5+80.*smoothstep(3.5,26.,abs(p.x-(${RAILX}.))));
#elif TYPE==3
 float w=smoothstep(30.,62.,sx);float d=fbm4(p*.05)*2.5;float st=floor(ridge(p*.02+9.)*7.)/7.;return ${LAND - 0.6}+d*(1.-smoothstep(16.,9.,abs(p.x)))+w*st*42.;
#elif TYPE==5
 return -19.+(crater(p,46.,.55)+crater(p+17.,17.,.5)+fbm4(p*.08)*1.6)*smoothstep(3.5,15.,abs(p.x+9.))+smoothstep(50.,120.,sx)*34.*ridge(p*.014);
#elif TYPE==6
 float t=smoothstep(8.,11.,abs(p.x));return -27.+t*(8.+floor(h21(floor(p/8.))*4.)*1.1)+smoothstep(38.,42.,-p.x)*10.;
#elif TYPE==7
 float r=ridge(p*.022+4.);float q=floor(r*9.)/9.;return -25.+mix(r,q,.75)*mix(13.,46.,smoothstep(16.,80.,sx));
#else
 return -400.;
#endif
}`;
// shared physically based lighting, used by every solid surface
const GLSL_PBR = `
precision highp sampler2DArray;precision highp samplerCube;precision highp sampler2D;
uniform sampler2DArray tA,tN;uniform samplerCube uEnv;uniform sampler2D uSh;uniform mat4 uShM;uniform float uShOn,uCity;
float shadowAt(vec3 w,vec3 n){if(uShOn<.5)return .8;vec3 s=(uShM*vec4(w+n*.22,1.)).xyz;vec2 e=min(s.xy,1.-s.xy);float ed=min(e.x,e.y);if(ed<0.||s.z>1.)return 1.;float r=${dither()}*6.2832;float o=0.;float z=s.z-.0011;
 if(uLo>.5){for(int i=0;i<2;i++){float a=r+float(i)*3.1416;o+=step(z,texture(uSh,s.xy+vec2(cos(a),sin(a))*.0008).r);}return mix(1.,o*.5,smoothstep(0.,.05,ed));}
 for(int i=0;i<4;i++){float a=r+float(i)*2.4;float d=sqrt((float(i)+.5)/4.)*.00115;o+=step(z,texture(uSh,s.xy+vec2(cos(a),sin(a))*d).r);}return mix(1.,o/4.,smoothstep(0.,.05,ed));}
vec3 lit(vec3 w,vec3 N,vec3 V,vec3 c,float rough,float metal,float ao){
 vec3 nx=dFdx(N),ny=dFdy(N);rough=sqrt(min(1.,rough*rough+min(.32,.55*(dot(nx,nx)+dot(ny,ny)))));float nv=max(dot(N,V),.02),nl=max(dot(N,uSun),0.);vec3 h=normalize(uSun+V);float nh=max(dot(N,h),0.),vh=max(dot(V,h),0.);
 float a=max(rough*rough,.012),a2=a*a;float d=nh*nh*(a2-1.)+1.;float D=a2/(d*d);float k=(rough+1.)*(rough+1.)*.125;float G=.25/((nl*(1.-k)+k)*(nv*(1.-k)+k));
 vec3 F0=mix(vec3(.04),c,metal);vec3 F=F0+(1.-F0)*pow(1.-vh,5.);float sh=nl>0.?shadowAt(w,N):0.;
 vec3 dif=c*(1.-metal);vec3 o=(dif*1.12+min(F*D*G*.33,vec3(9.)))*uSunC*nl*sh*1.25;
 vec3 amb=mix(uAmbB,uAmbT,N.y*.5+.5)*.75+textureLod(uEnv,N,5.5).rgb*.32;o+=dif*amb*ao;
 vec3 R=reflect(-V,N);vec3 Fe=F0+(max(vec3(1.-rough),F0)-F0)*pow(1.-nv,5.);vec3 en=min(textureLod(uEnv,R,rough*6.5).rgb,vec3(6.));float so=clamp(ao*1.3-.2+rough*.1,0.,1.);o+=en*Fe*so*mix(1.,.72+.28*sh,.6);
 vec3 dl=dyn(w,N);o+=(dif*.9+F0*.35)*dl;return o;}
`;
// scenery is left out, partly or in full, far ahead, beyond the round window and right in front of the camera
const GLSL_CLIP = `{float z=1./gl_FragCoord.w;if(-vW.z>283.&&${dither('floor(gl_FragCoord.xy)')}>smoothstep(325.,283.,-vW.z))discard;if(uPort.w>0.&&port(vW)<0.)discard;if(z<uCut&&${dither('floor(gl_FragCoord.xy)')}>smoothstep(uCut*.8,uCut,z)*.98)discard;}`;
const FS_MECH = `precision highp float;
varying vec3 vW,vN,vLoc,vON,vTx,vTy,vTz;varying vec4 vC,vT;varying float vSeed,vDm;
${GLSL_COMMON}${GLSL_PBR}
vec3 c;float ro,me,ao;vec2 nr;
void tex(float l,vec2 uv){vec4 a=texture(tA,vec3(uv,l)),n=texture(tN,vec3(uv,l));c=a.rgb*a.rgb;ao=a.a;nr=n.xy*2.-1.;ro=n.z;me=n.w;}
// ray-cast a furnished room behind each pane; q = window cell, rd = view ray in wall space
vec3 room(vec2 q,vec2 id,vec3 rd,float s,out float on){float r=h21(id+s*57.),r2=h21(id*1.7+s*23.),r3=h21(id.yx+s*11.);float fl=h21(vec2(id.y,s*31.));on=step(mix(.62,.3,step(.8,fl)),r);
 vec3 p=vec3(q*2.-1.,1.),iv=1./rd;vec3 k=abs(iv)-p*iv;float dp=1.;vec3 sz=vec3(1.,1.,1.);float t=min(min(k.x,k.y),k.z);vec3 h=p+rd*t;vec3 wall=mix(vec3(.62,.58,.52),vec3(.45,.52,.6),step(.6,r2));vec3 col;
 if(t==k.y)col=h.y>0.?vec3(.75)+vec3(3.)*step(abs(h.x),.55)*step(abs(fract(h.z*1.5)-.5),.2):vec3(.22,.17,.13)*(1.-.5*step(length(h.xz-vec2(.2,-.2)),.55));
 else if(t==k.z){col=wall*(.75+.25*h.y);float f=step(abs(h.x-(r3-.5)),.42)*step(h.y,.0+.5*r2)*step(-1.,h.y);col=mix(col,vec3(.12,.09,.07)+.25*step(.6,h21(floor(h.xy*vec2(9.,6.))+id)),f);float pi=step(abs(h.x+.55),.2)*step(abs(h.y-.35),.22);col=mix(col,vec3(.5*r,.3,.6*r3),pi);}
 else{col=wall*(.55+.25*h.y);col*=1.-.4*step(h.y,-.1)*step(abs(h.z),.5);}
 col*=.45+.55*smoothstep(-1.,1.,h.z)*.6+.4*smoothstep(-1.,1.,h.y);
 vec3 lc=mix(vec3(1.,.70,.38),vec3(.75,.9,1.),step(.62,fl));lc=mix(lc,vec3(.3,.55,1.),step(.965,r3));col*=lc;
 float bl=step(q.y,1.-r2*r2*.95);float sl=.55+.45*step(.4,fract(q.y*16.));col=mix(lc*.5*sl,col,bl);return col*(.35+1.2*r3*r3);}
void facade(float curtain,vec2 uv,vec3 N,vec3 V,out vec3 em,out vec3 Ng){
 float sd=vSeed;vec2 cs=curtain>.5?vec2(.84,.86):vec2(.72+.3*h21(vec2(sd,2.)),.88);vec2 g=uv/cs;vec2 id=floor(g),f=fract(g);vec2 fw=fwidth(g)+1e-4;float far=clamp(max(fw.x,fw.y)*1.7-.35,0.,1.);
 vec2 lo=curtain>.5?vec2(.035,.17):vec2(.17,.24),hi=curtain>.5?vec2(.965,.985):vec2(.83,.86);if(curtain<.5&&h21(vec2(sd,8.))>.5){lo.x=.04;hi.x=.96;}
 vec2 w1=smoothstep(lo-fw,lo+fw,f)*(1.-smoothstep(hi-fw,hi+fw,f));float win=w1.x*w1.y;
 // mullions split wide panes
 float mu=smoothstep(.018+fw.x,.018-fw.x*.2,abs(f.x-.5))*(1.-far);if(curtain<.5)win*=1.-mu;
 vec3 up=vec3(0,1,0),tg=normalize(cross(up,N));vec3 rd=vec3(-dot(V,tg),-dot(V,up),-max(dot(V,N),.08));vec2 q=clamp((f-lo)/(hi-lo),0.,1.);float on=0.;vec3 rm=vec3(0);if(uLo>.5)on=step(mix(.62,.3,step(.8,h21(vec2(id.y,sd*31.)))),h21(id+floor(sd*400.)+sd*57.));else if(far<1.)rm=room(q,id+floor(sd*400.),normalize(rd*vec3(1.,1.,.8)),sd,on);
 vec3 avg=mix(vec3(1.,.70,.38),vec3(.7,.85,1.),step(.62,h21(vec2(id.y,sd*31.))))*.30;rm=mix(rm,avg,max(far,uLo));on=mix(on,.42,far);
 tex(2.,uv*.16+sd*7.);vec3 wall=c*vT.rgb*vC.rgb*1.6;if(curtain>.5){wall=vC.rgb*vT.rgb*.35;ro=.38;me=.8;}
 // recess: the reveal shades the pane from above and at the side
 float rv=smoothstep(.0,.16,1.-q.y)*smoothstep(0.,.09,q.x);float sill=smoothstep(lo.y,lo.y-.03,f.y)*smoothstep(lo.y-.10,lo.y-.06,f.y)*step(lo.x-.03,f.x)*step(f.x,hi.x+.03)*(1.-far);if(curtain<.5){wall*=1.+sill*.6;nr.y+=sill*.5;wall*=1.-.30*smoothstep(lo.y-.06,lo.y-.5,f.y)*0.-.25*ps2(vec2(uv.x*3.,sd));}
 vec2 wv=(vec2(h21(id+3.),h21(id+7.))-.5)*.05+.012*vec2(sin(uv.y*3.+id.x),cos(uv.x*2.5+id.y));Ng=normalize(N+tg*wv.x+up*wv.y);
 c=mix(wall,vec3(.012,.016,.02),win);ro=mix(ro,.07,win);me*=1.-win;ao=mix(ao,mix(.45,1.,rv),win);nr*=1.-win;em=rm*win*mix(.035,1.1,on)*(curtain>.5?.8:1.)*mix(rv*.5+.5,1.,far);
 Ng=normalize(mix(N,Ng,win));
 // shop fronts at street level
 if(vLoc.y<1.7&&vLoc.y>.05){float b=floor(uv.x/2.3);vec3 sc=mix(vec3(1.,.86,.66),.5+.5*cos(6.28*(h21(vec2(b,sd))+vec3(0.,.33,.67))),.35+.4*step(.8,h21(vec2(b,sd+9.))));float sh2=step(.08,fract(uv.x/2.3))*step(vLoc.y,1.15);float sg=step(1.22,vLoc.y)*step(vLoc.y,1.6)*step(.1,fract(uv.x/2.3));c*=.4;float gd=step(.35,vLoc.y)*step(.1,fract(uv.x*1.1));em=mix(vec3(1.,.74,.45),vec3(.75,.88,1.),step(.6,h21(vec2(b,sd+2.))))*sh2*gd*(.10+.5*h21(floor(uv*vec2(4.,6.))+b)*step(vLoc.y,.95)+.25*step(.95,vLoc.y))+sc*sg*.42*(.45+.55*step(.35,h21(floor(vec2(uv.x*5.,vLoc.y*9.)))));}
}
uniform float uCut;
void main(){
#ifdef GROUND
${GLSL_CLIP}
#endif

 float id=vC.a;
 if(id>4.5&&id<6.5){float cv=texture(tA,vec3(vC.rg,id<5.5?13.:12.)).a;if(cv<.36)discard;}
 vec3 N0=normalize(vN),V=normalize(cameraPosition-vW),N=N0;vec3 a=abs(vON);float ay=step(a.x,a.y)*step(a.z,a.y),ax=(1.-ay)*step(a.z,a.x);
 vec2 uv=ay>.5?vLoc.xz:(ax>.5?vLoc.zy:vLoc.xy);vec3 T=normalize(ay>.5?vTx:(ax>.5?vTz:vTx)),B=normalize(ay>.5?vTz:vTy);
 vec3 em=vec3(0),Ng;vec3 tint=vC.rgb*vT.rgb;float nk=1.;nr=vec2(0);ro=.5;me=0.;ao=1.;
 if(id<1.5){tex(0.,uv*.36+vSeed*3.);float mt=me;vec3 pc=c*1.12;c=mix(tint*pc,pc*.75,mt);float mac=texture(tA,vec3(uv*.045+vSeed,2.)).g;c*=.7+.55*mac;ro=clamp(ro+.05,.2,1.);nk=.9;em=tint*id*4.2*(.85+.15*sin(uTime*7.+vSeed*40.));}
 else if(id<2.5){if(a.y>.6){tex(6.,uv*.2);c*=.8;}else facade(0.,uv,N0,V,em,N);}
 else if(id<3.5){tex(4.,uv*.19+vSeed*5.);c*=tint*1.5;nk=1.5;}
 else if(id<4.5){tex(10.,uv*.22+vSeed);float f=pow(1.-max(dot(N,V),0.),2.);float g=fbm(uv*.6+vSeed*5.+uTime*.05);float ve=smoothstep(.05,.0,abs(g-.45));em=tint*(f*.9+ve*1.7*(.7+.3*sin(uTime*2.+vLoc.y)));c=mix(c,tint,.5)*.5;ro=.12;me=.2;}
 else if(id<6.5){tex(id<5.5?13.:12.,vC.rg);c*=vT.rgb*(.45+.95*vC.b);ao=.35+.65*vC.b;nk=.5;T=normalize(cross(vec3(0,1,0),N0)+.001);B=cross(N0,T);float bk=max(dot(-N0,uSun),0.);em=c*uSunC*bk*.35*shadowAt(vW,N0)+c*uSunC*.18*pow(max(dot(-V,uSun),0.),3.);ro=.62;}
 else if(id<7.5){if(a.y>.6){tex(6.,uv*.2);c*=.75;}else facade(1.,uv,N0,V,em,N);}
 else if(id<8.5){c=tint*.10;ro=.05;me=0.;}
 else if(id<9.5){tex(1.,uv*.34+vSeed*3.);c*=tint*1.8;nk=1.5;float li=step(.988,h21(floor(uv*3.1)+vSeed))*clamp(1.5-fwidth(uv.x*3.1)*2.5,0.,1.);em=vec3(1.,.62,.28)*li*step(length(fract(uv*3.1)-.5),.16)*4.;}
 else if(id<10.5){tex(2.,uv*.17+vSeed*5.);c*=tint*1.5;}
 else if(id<11.5){tex(5.,uv*.115);c*=tint*1.5;nk=1.9;float gl=smoothstep(.62,.3,ao)*step(.86,h21(floor(uv*.46)));em=vec3(.05,.9,.75)*gl*(.5+.4*sin(uTime*1.3+vLoc.y));}
 else if(id<12.5){vec3 b=pow(a,vec3(4.));b/=b.x+b.y+b.z;vec3 q=vLoc*.21+vSeed*3.;vec4 A=texture(tA,vec3(q.zy,3.))*b.x+texture(tA,vec3(q.xz,3.))*b.y+texture(tA,vec3(q.xy,3.))*b.z,M=texture(tN,vec3(q.zy,3.))*b.x+texture(tN,vec3(q.xz,3.))*b.y+texture(tN,vec3(q.xy,3.))*b.z;c=A.rgb*A.rgb*tint*2.;ao=A.a;nr=M.xy*2.-1.;ro=M.z;nk=1.7;}
 else if(id<13.5){tex(11.,vec2(atan(vON.x,vON.z)*.32,vLoc.y*.3));c*=tint*1.8;nk=1.3;}
 else if(id<14.5){tex(10.,uv*.16+vSeed);c*=tint*2.;nk=1.8;em=vec3(.06,.8,.6)*smoothstep(.35,.2,ao)*.35;}
 else if(id<15.5){tex(9.,uv*.22);c*=tint*1.7;nk=1.2;}
 else if(id<16.5){tex(6.,uv*.2);c*=tint*1.6;}
 else if(id>17.5){vec2 q=ay>.5?vec2(abs(vLoc.x),vLoc.z):vec2(abs(uv.x)+3.7,uv.y);tex(14.,q*.36);float cm=smoothstep(.47,.53,fbm(vec2(abs(vLoc.x)*1.15,vLoc.z*.85)+11.));c*=tint*1.3*mix(1.,.66,cm);me=.30;nk=.45;}
 else{tex(0.,uv*.3+vSeed);c=tint*(.6+.5*c);me=1.;ro=.16+ro*.35;nk=.7;}
 if(vDm>1.5){float pr=vDm-2.;vec3 vx=vLoc*3.2;vec3 cl=floor(vx+.001);float hs=h21(cl.xy*1.7+cl.z*7.3);vec3 fr=abs(fract(vx)-.5);float ln=smoothstep(.40,.48,max(fr.x*step(.3,abs(vTy.y)+.5),max(fr.y,fr.z)));float on=pr*1.25-hs;if(on<0.&&ln*step(hs,pr*2.2+.25)<.5)discard;float ed=smoothstep(.22,.0,abs(on));em*=step(0.,on);c*=step(0.,on);em+=vec3(.15,1.1,1.35)*(ed*1.3+ln*(1.-pr)*.9)*step(0.,1.-pr);}
 if(vDm>.02&&vDm<1.5){float q=fbm(uv*.8+vSeed*7.)*.75+.3*fbm(uv*3.3+5.);float th=mix(.18,.78,vDm);float b=1.-smoothstep(th-.07,th,q);float rim=smoothstep(.045,.0,abs(q-th+.02));c=mix(c,vec3(.014,.012,.012),b*.95);ro=mix(ro,.95,b);me*=1.-b;ao*=1.-b*.35;em*=1.-b*.85;em+=vec3(3.2,.75,.12)*rim*(.45+.55*sin(uTime*8.+q*50.+vSeed*20.))*vDm;}
 N=normalize(N+(T*nr.x+B*nr.y)*nk);
#ifdef GROUND
 ao*=mix(.45,1.,smoothstep(-.2,2.6,vLoc.y));
#endif
 vec3 o=lit(vW,N,V,c,ro,me,ao)+em;
 if(uCity>.5)o+=c*mix(vec3(1.,.52,.2),vec3(1.,.25,.6),h21(floor(vW.xz*.05)))*exp(-max(vLoc.y,0.)*.26)*.38*ao;
 o=fogit(o,vW)+em*.2;
#ifndef GROUND
 o+=vec3(.42,.62,.85)*pow(1.-abs(dot(N,normalize(cameraPosition-vW))),3.)*.55*(.4+.6*max(N.y,0.));
#endif
 o+=vec3(1.5,1.,.75)*vT.a*(.07+.8*pow(1.-abs(dot(N,normalize(cameraPosition-vW))),2.));gl_FragColor=vec4(o,vz(vW));
}`.replace('void facade(', 'float ps2(vec2 p){return texture(tA,vec3(p*.21,2.)).r;}\nvoid facade(');
const VS_MECH = `
attribute vec4 col;attribute vec4 iC;attribute vec2 iS;
#ifndef SHADOW
varying vec3 vW,vN,vLoc,vON,vTx,vTy,vTz;varying vec4 vC,vT;varying float vSeed,vDm;
#elif defined(CUTOUT)
varying vec4 vC;
#endif
#ifdef DEPTH
varying vec3 vW;
#endif
${GLSL_COMMON}
#ifdef GROUND
${GLSL_HEIGHT}
#endif
void main(){
 mat4 m=instanceMatrix;vec3 s=vec3(length(m[0].xyz),length(m[1].xyz),length(m[2].xyz));
 vec3 p=position,o=m[3].xyz,loc=p*s;
#ifndef SHADOW
 vLoc=loc;vON=normal;vT=iC;vTx=m[0].xyz/s.x;vTy=m[1].xyz/s.y;vTz=m[2].xyz/s.z;vSeed=iS.x;vDm=iS.y;
#ifdef GROUND
 vT.a=0.;
#endif
#endif
#if !defined(SHADOW)||defined(CUTOUT)
 vC=col;
#endif
#ifdef GROUND
 if(iC.a>.7){float h=H(vec2(o.x,o.z-uScroll));
#if TYPE==1
  h-=pit(vec2(o.x,o.z-uScroll));
#endif
  m[3].y+=h;if(iC.a>1.5&&(h<-16.6||h>-1.))p*=0.;}
#if TYPE==1
 // height already in the matrix (see askHeights)
 else if(iC.a>.52){float d=pit(vec2(o.x,o.z-uScroll));m[3].y-=d;if(iC.a>.58&&d>.5)p*=0.;}
#endif
#endif
 vec4 w=m*vec4(p,1.);
#ifdef GROUND
 if(iC.a>.1)w.y+=prof(w.z-uScroll)-uBase;
 w.y-=uCurve*dot(w.xz,w.xz);
#endif
 if(col.a>4.5&&col.a<6.5)w.xz+=vec2(sin(uTime*1.6+o.z*.3+o.x+loc.x),cos(uTime*1.9+o.x+loc.z))*.03*max(loc.y,0.);
#ifndef SHADOW
 vW=w.xyz;vN=normalize(mat3(m)*(normal/(s*s)));
#endif
#ifdef DEPTH
 vW=w.xyz;
#endif
 gl_Position=projectionMatrix*viewMatrix*w;
}`;
// into the shadow map: depth alone. Only models with leaves have to look at a texture
const FS_SHADE = `precision highp float;precision highp sampler2DArray;
#ifdef CUTOUT
uniform sampler2DArray tA;varying vec4 vC;
#endif
#ifdef DEPTH
varying vec3 vW;
${GLSL_COMMON}
uniform float uCut;
#endif
void main(){
#ifdef DEPTH
${GLSL_CLIP}
#endif
#ifdef CUTOUT
 if(vC.a>4.5&&vC.a<6.5&&texture(tA,vec3(vC.rg,vC.a<5.5?13.:12.)).a<.36)discard;
#endif
 gl_FragColor=vec4(1.);}`;
const isLeaf = (id) => id > 4.5 && id < 6.5;
// the material of all models; shade holds its shadow versions, without and with leaves, and for scenery depth holds the
// versions that lay down depth before the scene is shaded
function mechMat(defines = {}) {
  const make = (fragmentShader, d, o) =>
    new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS_MECH, fragmentShader, defines: { ...defines, ...d }, ...o });
  const mat = make(FS_MECH);
  mat.shade = [{ SHADOW: 1 }, { SHADOW: 1, CUTOUT: 1 }].map((d) => make(FS_SHADE, d, { colorWrite: false }));
  // a hair further away than the surface itself, so that rounding never hides it from the shaded pass
  if (defines.GROUND)
    mat.depth = mat.shade.map((m) =>
      make(FS_SHADE, { ...m.defines, DEPTH: 1 }, { colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }),
    );
  return mat;
}
