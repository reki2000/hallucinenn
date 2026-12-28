// Ground and sky shaders
// Keep the front edge at -340 and append rows on the existing 1.5-unit lattice.
const terrainSegments = 327;
// The ground lattice: columns, distance between rows, front edge, and x of a column for t = -1..1 (finer in the middle).
// x and glsl are the same formula: change them together.
const TER = {
  cols: 133,
  step: 1.5,
  front: -340,
  x: (t) => -8 + t * 62 + sign(t) * max(0, abs(t) - 0.62) ** 1.6 * 560,
  glsl: '-8.+t*62.+sign(t)*pow(max(0.,abs(t)-.62),1.6)*560.',
};
const terrainRear = terrainSegments * TER.step + TER.front;

const GLSL_MOON = `// the moon as a ball, from the map below: craters stand out only where the light rakes them
vec4 moon(vec3 d,vec3 c,float rad){float ca=dot(d,c),sr=sin(rad);if(ca<0.)return vec4(0);float b2=max(0.,1.-ca*ca);if(b2>sr*sr)return vec4(0);float t=ca-sqrt(max(sr*sr-b2,0.));vec3 n=normalize(d*t-c);float cl=sqrt(max(1.-n.x*n.x,.05));vec2 uv=vec2(atan(n.y,n.z)/6.2831853+.1+uScroll*.00005,asin(clamp(n.x,-1.,1.))/3.1415927+.5);
 vec2 e=vec2(.0011,.0022);vec4 m=textureLod(uMoon,uv,0.);float hx=textureLod(uMoon,uv+vec2(e.x,0.),0.).r-m.r,hy=textureLod(uMoon,uv+vec2(0.,e.y),0.).r-m.r;float zoom=smoothstep(.48,.9,uAsc);
 if(zoom>0.){
   vec2 fine=uv*8.;vec2 h=texture2D(uMoonDetail,fine).rg;
   m.g*=1.+zoom*(h.g-.5)*.43;
   hx+=zoom*.045*(texture2D(uMoonDetail,fine+vec2(.001,0.)).r-h.r);
   hy+=zoom*.045*(texture2D(uMoonDetail,fine+vec2(0.,.002)).r-h.r);
 }
 vec3 te=normalize(cross(vec3(1,0,0),n)),tn=cross(n,te);vec3 N=normalize(n-(te*hx/cl+tn*hy)*11.);
 float l=max(dot(N,uSun),0.)*smoothstep(-.02,.10,dot(n,uSun));return vec4(m.g*vec3(.60,.59,.57)*(l*uSunC*.95+.010),1.);}
// where the moon stands during the approach: ahead, then underneath, its horizon rising to meet the real one
vec4 moonNow(vec3 d,float base){float u=uAsc;return moon(d,normalize(mix(vec3(-.02,-.52,-.86),vec3(0.,-1.,-.12),smoothstep(.35,1.,u))),mix(.10,1.36,pow(u,2.3))+.15*(1.-smoothstep(4.,70.,base))*smoothstep(.9,1.,u));}
`;
// height and slope of the ground at one point
const GLSL_HMAP = `vec4 hmap(vec2 q){return vec4(H(q),H(q-vec2(1,0))-H(q+vec2(1,0)),H(q-vec2(0,1))-H(q+vec2(0,1)),1.);}`;
// fills rows of the height map, one texel per vertex of the ground mesh; uRow is the lattice row of texel row 0
const FS_HMAP = `precision highp float;varying vec2 u;uniform float uFirst;${GLSL_COMMON}${GLSL_HEIGHT}${GLSL_HMAP}
void main(){float t=floor(gl_FragCoord.x)/${(TER.cols - 1) / 2}.-1.;gl_FragColor=hmap(vec2(${TER.glsl},${TER.front}.+${TER.step}*(floor(gl_FragCoord.y)+uFirst)));}`;
// the same for a list of points
const FS_STAND = `precision highp float;varying vec2 u;uniform vec2 uAt[N];${GLSL_COMMON}${GLSL_HEIGHT}
void main(){gl_FragColor=vec4(H(uAt[int(gl_FragCoord.x)]),0.,0.,1.);}`;
const VS_TER = `varying vec3 vW,vN;varying float vH;uniform highp sampler2D tH;uniform float uRow;${GLSL_COMMON}${GLSL_HEIGHT}${GLSL_HMAP}
void main(){vec3 p=position;p.z+=mod(uScroll,${TER.step});vec2 q=vec2(p.x,p.z-uScroll);
#ifdef BAKED
 vec4 hm=texelFetch(tH,ivec2(gl_VertexID%${TER.cols},(gl_VertexID/${TER.cols}+textureSize(tH,0).y-int(uRow))%textureSize(tH,0).y),0);
#else
 vec4 hm=hmap(q);
#endif
#if TYPE==1
 hm.x-=pit(q);hm.yz-=vec2(pit(q-vec2(1,0))-pit(q+vec2(1,0)),pit(q-vec2(0,1))-pit(q+vec2(0,1)));
#endif
 float h=hm.x;vH=h;float pf=prof(q.y);
#if TYPE==1
 float sea=${LAND}.+.25*sin(q.x*.35+uTime*1.3)+.2*sin(q.y*.5-uTime);h=max(h,sea);
#endif
 vec3 n=normalize(vec3(hm.y,2.,hm.z+prof(q.y-1.)-prof(q.y+1.)));vN=n;p.y=h+pf-uBase-uCurve*dot(p.xz,p.xz);vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
const FS_TER = `precision highp float;varying vec3 vW,vN;varying float vH;${GLSL_COMMON}${GLSL_PBR}
float line(float x,float w){float f=fwidth(x);return smoothstep(w+f,w,abs(x));}
uniform vec4 uScar[8];uniform float uBase;uniform sampler2D uMoon,uMoonDetail;
${GLSL_MOON}
float canal(float d){float c=mod(d,960.);return smoothstep(800.,808.,c)*(1.-smoothstep(952.,960.,c));}
struct Sf{vec3 c;float ao,ro,me;vec3 n;};
Sf plan(float l,vec2 q,float k){vec4 a=texture(tA,vec3(q,l)),n=texture(tN,vec3(q,l));vec2 e=n.xy*2.-1.;return Sf(a.rgb*a.rgb,a.a,n.z,n.w,vec3(e.x,0.,e.y)*k);}
// mip level for a lookup inside a branch: between the long and the short side of the pixel's footprint
float mip(vec2 a,vec2 b){return .25*log2(max(dot(a,a)*dot(b,b),1e-20))+9.;}
// Rock shows on slopes alone: elsewhere its lookups are skipped, with the derivatives (dx, dy) taken before the branch.
// one projection per axis, read only where that axis counts; the cheap version takes the strongest alone
Sf trip(float l,vec3 p,vec3 N,float k,vec3 dx,vec3 dy){vec3 b=pow(abs(N),vec3(5.));b/=b.x+b.y+b.z;float m=max(b.x,max(b.y,b.z));b=uLo>.5?step(m,b):max(b-.04,0.);b/=b.x+b.y+b.z;vec4 a=vec4(0);float ro=0.;vec3 nn=vec3(0);
 if(b.y>0.){float o=mip(dx.xz,dy.xz);a+=textureLod(tA,vec3(p.xz,l),o)*b.y;vec4 n=textureLod(tN,vec3(p.xz,l),o);ro+=n.z*b.y;n=n*2.-1.;nn+=vec3(n.x,0.,n.y)*b.y;}
 if(b.x>0.){float o=mip(dx.zy,dy.zy);a+=textureLod(tA,vec3(p.zy,l),o)*b.x;vec4 n=textureLod(tN,vec3(p.zy,l),o);ro+=n.z*b.x;n=n*2.-1.;nn+=vec3(0.,n.y,n.x)*b.x;}
 if(b.z>0.){float o=mip(dx.xy,dy.xy);a+=textureLod(tA,vec3(p.xy,l),o)*b.z;vec4 n=textureLod(tN,vec3(p.xy,l),o);ro+=n.z*b.z;n=n*2.-1.;nn+=vec3(n.x,n.y,0.)*b.z;}
 return Sf(a.rgb*a.rgb,a.a,ro,0.,nn*k);}
Sf trip(float l,vec3 p,vec3 N,float k){return trip(l,p,N,k,dFdx(p),dFdy(p));}
Sf mx(Sf a,Sf b,float t){return Sf(mix(a.c,b.c,t),mix(a.ao,b.ao,t),mix(a.ro,b.ro,t),mix(a.me,b.me,t),mix(a.n,b.n,t));}
void main(){if(vW.z-uScroll>uGate)discard;
#if TYPE==7
 float win=port(vW);if(win<0.)discard;
#endif
#if TYPE==5
 // from high up the ground is painted over the globe behind it and gives way to it towards the rim of the mesh
 float solid=1.;vec4 far=vec4(0.);
 if(uOut>.001){float rim=min(min((172.-abs(vW.x+8.))/110.,(${terrainRear}-vW.z)/40.),(vW.z+336.)/190.);solid=mix(1.,smoothstep(0.,1.,rim)*uGrow,uOut);far=moonNow(normalize(vW-cameraPosition),uBase);if(solid<.004)discard;
 if(far.a<.5 && solid<fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))))discard;}
#endif
if(uPass>.5){gl_FragColor=vec4(1.);return;}
 vec2 q=vec2(vW.x,vW.z-uScroll);vec3 p=vec3(q.x,vH,q.y),px=dFdx(p),py=dFdy(p);vec3 N=normalize(vN);vec3 V=normalize(cameraPosition-vW);vec3 em=vec3(0),add=vec3(0);Sf s;
#if TYPE==0
 // avenues every 14 across, a cross street every 40 along; kerb, gutter, lanes, stop lines and crossings
 vec2 g=vec2(q.x/14.,q.y/40.);vec2 m=vec2(14.,40.)*(.5-abs(fract(g)-.5));m.x=14.*(.5-abs(fract(g.x)-.5));m.y=40.*abs(fract(g.y+.5)-.5);float HW=2.3;float inx=step(HW,m.y),inz=step(HW,m.x);float road=1.-inz*inx;float kb=(1.-road)*step(min(m.x,m.y),HW+.16);
 Sf as=plan(6.,q*.16,1.1);float pat=smoothstep(.52,.54,h21(floor(q*vec2(.28,.11)))*.6+fbm(q*.5)*.5);as.c*=mix(.62,.40,pat)*(.8+.45*fbm(q*.7));float tyre=smoothstep(.35,.0,abs(abs(m.x-.95)-.42))*inx;as.c*=1.-.22*tyre;float wet=smoothstep(.56,.72,fbm(q*.10+3.));as.ro=mix(as.ro,.12,wet*.7);as.n*=1.-wet*.7;as.c*=1.-wet*.35;
 Sf pv=plan(2.,q*.33,1.4);pv.c*=.50;vec2 sl=abs(fract(q*.8)-.5);float jt=smoothstep(.45,.5,max(sl.x,sl.y));pv.c*=(1.-.40*jt)*(.85+.3*h21(floor(q*.8)));s=mx(pv,as,road);s.c=mix(s.c,vec3(.30),kb);s.c*=1.-.45*smoothstep(HW-.30,HW-.05,min(m.x,99.))*smoothstep(HW+.05,HW-.02,m.x)*inx;
 float wear=.45+.55*smoothstep(.3,.6,fbm(q*2.3));float cen=line(m.x-.07,.028)*inx*step(3.9,m.y),lane=line(m.x-1.34,.035)*step(.42,fract(q.y*.21))*inx*step(3.9,m.y),cz=line(m.y,.035)*step(.42,fract(q.x*.21))*inz*step(3.9,m.x);
 float zb=step(m.x,HW-.15)*step(HW+.35,m.y)*step(m.y,HW+1.35)*step(.45,fract(q.x*1.35))+step(m.y,HW-.15)*step(HW+.35,m.x)*step(m.x,HW+1.35)*step(.45,fract(q.y*1.35));float stp=smoothstep(.10,.07,abs(m.y-HW-1.75))*step(m.x,HW-.2)*inx;
 s.c=mix(s.c,vec3(.55)*(.55+.6*s.ao),clamp(lane+cz+zb+stp,0.,1.)*road*wear);s.c=mix(s.c,vec3(.50,.33,.05),cen*wear*road);
 float cw=canal(-q.y)*smoothstep(9.1,8.9,abs(q.x));float qy=canal(-q.y)*step(abs(abs(q.x)-9.5),.55);s.c=mix(s.c,vec3(.16),qy);
 // the park: lawns, a winding path and a pond where the avenues stop
 float pk=step(1284.,-q.y)*step(-q.y,1438.)*step(-20.4,q.x)*step(q.x,34.4);if(pk>.5){Sf lw=plan(8.,q*.16,1.);lw.c*=vec3(.55,.80,.42)*(.6+.8*fbm(q*.16));float w1=abs(q.x-5.*sin(q.y*.055)-3.*sin(q.y*.13)),w2=abs(q.x-18.-6.*sin(q.y*.045+2.)),w3=abs(mod(q.y+4.*sin(q.x*.12),52.)-26.);float pa=smoothstep(1.35,1.2,min(w1,min(w2,w3)));Sf gv=plan(7.,q*.22,.7);gv.c*=vec3(.75,.68,.60);road=0.;wet=0.;s=mx(lw,gv,pa);}
 
 vec2 lp=vec2(m.x-1.75,(fract(q.y/10.+.1)-.5)*10.);float pool=exp(-dot(lp,lp)*.22);add+=s.c*vec3(1.,.62,.30)*pool*.55;
 vec3 R=reflect(-V,normalize(N+s.n*.4));add+=wet*road*vec3(1.,.55,.40)*.06*pow(1.-max(dot(N,V),0.),2.)+wet*road*textureLod(uEnv,R,1.).rgb*.10;
 if(cw>.01){vec2 r=q*vec2(.9,.6)+vec2(uTime*.2,uTime*.5);float b=ns(r)+.5*ns(r*2.7-uTime*.6),bx=ns(r+vec2(.2,0.))+.5*ns(r*2.7+vec2(.5,0.)-uTime*.6),by=ns(r+vec2(0.,.2))+.5*ns(r*2.7+vec2(0.,.5)-uTime*.6);vec3 wn=normalize(vec3((b-bx)*1.1,1.,(b-by)*1.1));s=mx(s,Sf(vec3(.004,.010,.016),1.,.06,0.,vec3(0)),cw);N=normalize(mix(N,wn,cw));float yy=q.y*.22+wn.x*.5,col=floor(yy);vec3 nc=mix(vec3(1.,.62,.3),.5+.5*cos(6.28*(h21(vec2(col,sign(q.x)))+vec3(0.,.33,.67))),step(.6,h21(vec2(col,3.))));float fy=fract(yy);float str=pow(max(0.,1.-abs(abs(q.x)-8.5)*.13),2.)*smoothstep(0.,.3,fy)*smoothstep(1.,.6,fy)*(.25+.75*smoothstep(.3,.8,ns(vec2(q.x*.55+wn.x*.8,q.y*3.2+wn.z*1.2))));em=mix(em,vec3(0),cw);add=mix(add,nc*str*.22,cw);}
#elif TYPE==1
 float w=smoothstep(-17.95,-18.15,vH);float n=fbm(q*.35);Sf sand=plan(7.,q*.13,.8);sand.c*=vec3(1.05,.86,.60);Sf gr=plan(8.,q*.14,1.3);gr.c*=.7+.9*fbm(q*.07);
 s=mx(sand,gr,smoothstep(-17.,-15.6,vH+n*1.6-.6));float sl=smoothstep(.86,.70,N.y+.10*(s.ao-.5));if(sl>0.&&w<1.){Sf rk=trip(3.,p*.075,N,1.8,px*.075,py*.075);rk.c*=1.1;s=mx(s,rk,sl);}s.c=mix(s.c,s.c*.45,smoothstep(-17.3,-18.,vH));
 float dp=clamp((${LAND}.-vH)*.16,0.,1.);if(w>.0){vec3 bed=sand.c*exp(-dp*vec3(5.,1.6,1.1));vec3 sea=mix(bed,vec3(.003,.045,.11),smoothstep(.0,.75,dp))+vec3(.0,.09,.09)*exp(-dp*4.)*uSunC*.4;
  vec2 r=q*.42+vec2(uTime*.45,uTime*.25),r2=q*1.05-vec2(uTime*.35,-uTime*.55),r3=q*2.7+vec2(-uTime*.8,uTime*.4);float e=.18;float b=ns(r)+.5*ns(r2)+.22*ns(r3);float bx=ns(r+vec2(e*.42,0.))+.5*ns(r2+vec2(e*1.05,0.))+.22*ns(r3+vec2(e*2.7,0.)),by=ns(r+vec2(0.,e*.42))+.5*ns(r2+vec2(0.,e*1.05))+.22*ns(r3+vec2(0.,e*2.7));vec3 wn=normalize(vec3((b-bx)/e*.42,1.,(b-by)/e*.42));
  float edge=1.-smoothstep(.0,.10,dp);float wv=sin(dp*70.-uTime*1.6+n*5.);float fm=smoothstep(.25,.9,wv)*edge*smoothstep(.35,.7,fbm(q*1.5+uTime*.1))+smoothstep(.72,.80,b/1.72)*.05*smoothstep(.2,.5,dp);sea=mix(sea,vec3(.85),clamp(fm,0.,1.)*.8);
  float ca=pow(1.-abs(ns(q*.9+uTime*.3)-ns(q*.9-uTime*.25+9.)),9.);sea+=vec3(.25,.5,.42)*ca*exp(-dp*7.)*.45*uSunC;s=mx(s,Sf(sea,1.,mix(.09,.6,fm),0.,vec3(0)),w);N=normalize(mix(N,wn,w));}
#elif TYPE==2
 float n=fbm(q*.22);Sf rk=trip(3.,p*.055,N,2.2),r2=trip(3.,p*.19,N,1.2);rk.c=rk.c*r2.c*vec3(3.5,3.,3.1);rk.ao*=r2.ao;rk.n+=r2.n*.7;float st=sin(vH*1.7+n*7.)*.5+.5;rk.c*=.7+.5*st;Sf gr=plan(8.,q*.14,1.2);gr.c*=vec3(.7,.75,.6);
 Sf sn=plan(7.,q*.05,.55);sn.c=vec3(.60,.64,.72)*(.86+.2*fbm(q*1.1));sn.ao=mix(1.,sn.ao,.3);sn.ro=.5;s=mx(gr,rk,smoothstep(-24.,-18.,vH+n*4.));float sw=smoothstep(.60,.74,N.y+n*.2-.08+.12*(rk.ao-.6))*smoothstep(-23.5,-14.,vH+n*7.);s=mx(s,sn,sw);
#elif TYPE==3
 float path=smoothstep(12.3,12.,abs(q.x));Sf st=plan(4.,q*vec2(.15,.15),1.7);st.c*=.66;Sf rl=plan(5.,q*.10,2.2);rl.c*=.66;float bd=smoothstep(8.3,8.2,abs(abs(q.x)-0.))*smoothstep(4.9,5.,abs(q.x));st=mx(st,rl,bd);Sf so=plan(8.,q*.13,1.3);so.c*=vec3(.62,.60,.55);Sf du=plan(7.,q*.12,.7);du.c*=vec3(1.15,.88,.56);so=mx(so,du,smoothstep(.42,.62,fbm(q*.09)));s=mx(so,st,path*(1.-.75*smoothstep(.55,.66,fbm(q*.23+4.))));float sl=smoothstep(.86,.62,N.y);if(sl>0.){Sf rk=trip(3.,p*.06,N,2.,px*.06,py*.06);rk.c*=vec3(1.25,1.02,.75);rk.c*=.75+.4*sin(vH*1.9+fbm(q*.2)*4.);s=mx(s,rk,sl);}
 float ch=smoothstep(.45,.3,abs(abs(q.x)-10.2));s.c*=1.-.7*ch;float wv=fbm(vec2(q.x*2.,q.y*.5-uTime*1.2));em+=vec3(.05,.85,.72)*ch*(.35+1.1*wv);float gl=smoothstep(.55,.25,rl.ao)*bd*step(.8,h21(floor(q*.4)));em+=vec3(.05,.9,.75)*gl*(.5+.5*sin(uTime*1.5+q.y*.2));add+=s.c*vec3(.08,.9,.75)*exp(-abs(abs(q.x)-10.2)*1.1)*.55;
#elif TYPE==5
 Sf a1=plan(7.,q*.045,1.8),a2=plan(7.,q*.19+.3,1.3);s=a1;s.c=a1.c*a2.c*1.35*(.8+.5*fbm(q*.07));s.ao=a1.ao*a2.ao;s.n=a1.n+a2.n*.8;float sl=smoothstep(.80,.62,N.y);if(sl>0.){Sf rk=trip(3.,p*.08,N,2.,px*.08,py*.08);rk.c*=.8;s=mx(s,rk,sl);}
 float xx=q.x+9.;float r=smoothstep(3.15,3.,abs(xx));Sf dk=plan(9.,vec2(xx,q.y)*.16,1.2);dk.c*=.75;dk.me*=.4;s=mx(s,dk,r*.94);s.c=mix(s.c,vec3(.75,.45,.08),line(abs(xx)-2.7,.07)*.8);float tk=smoothstep(.16,.10,abs(abs(q.x-6.-3.*sin(q.y*.031))-.6));s.c*=1.-.35*tk;s.n.z+=tk*.35*sin(q.y*9.);em+=vec3(1.,.55,.2)*smoothstep(.16,.05,length(vec2(abs(xx)-3.05,(fract(q.y*.2)-.5)*5.)))*4.;add+=s.c*vec3(1.,.6,.3)*exp(-dot(vec2(abs(xx)-3.05,(fract(q.y*.2)-.5)*5.),vec2(abs(xx)-3.05,(fract(q.y*.2)-.5)*5.))*.8)*1.4;
#elif TYPE==6
 float tr=smoothstep(9.,8.,abs(q.x));Sf dk=plan(9.,q*.115,1.7),te=trip(1.,p*.10,N,2.);dk.c*=.50;te.c*=.36;s=mx(te,dk,max(tr,step(.45,h21(floor(q/8.)))*smoothstep(.8,.95,N.y)));float hz=smoothstep(.55,.45,abs(abs(q.x)-7.7));s.c=mix(s.c,mix(vec3(.65,.38,.03),vec3(.02),step(.5,fract((q.x+q.y)*.55)))*(.4+.7*s.ao),hz*.85);
 float l1=smoothstep(.13,.05,abs(abs(q.x)-6.4));em+=vec3(3.,.75,.18)*l1*tr*step(.12,fract(q.y*.25));float gv=smoothstep(.5,.35,abs(q.x))*step(.5,fract(q.y*.12-uTime*1.5));em+=vec3(2.2,.6,.14)*gv*.7*step(.5,fract(q.y*1.6));add+=s.c*vec3(1.,.36,.1)*exp(-abs(abs(q.x)-6.4)*.75)*1.7;
 vec2 cl=floor(q/8.);float pl=step(.72,h21(cl+4.))*step(9.,abs(q.x));vec2 cf=abs(fract(q/8.)-.5);em+=vec3(.25,.75,1.)*pl*smoothstep(.03,.01,abs(max(cf.x,cf.y)-.3))*1.6;
#elif TYPE==7
 Sf t1=trip(10.,p*.055,N,2.2),t2=trip(10.,p.yzx*.17,N.yzx,1.);s=t1;s.c=t1.c*(.2+t2.c*.95);s.ao=t1.ao*(.5+.5*t2.ao);s.ro=.22+.35*t2.ro;s.me=.3;float n=fbm(q*.10+uTime*.01);float v=smoothstep(.022,.0,abs(n-.46));vec3 g=mix(vec3(.06,1.,.7),vec3(.85,.12,1.),smoothstep(-22.,-9.,vH));em+=g*v*.7*(1.+.6*sin(uTime*1.7+q.y*.12));add+=s.c*g*smoothstep(.10,.0,abs(n-.46))*1.5;em+=g*smoothstep(.32,.18,t1.ao)*.16;
#else
 s=Sf(vec3(.3),1.,.8,0.,vec3(0));
#endif
 {float land=1.;
#if TYPE==1
 land=step(${LAND}.,vH);
#endif
 for(int i=0;i<8;i++){float r=uScar[i].z;vec2 v=q-uScar[i].xy;float d=length(v)/r;if(d<1.6){float n=fbm(q*1.1+uScar[i].x);float a=atan(v.y,v.x);float k=(1.-smoothstep(.35,1.25,d+(n-.45)*.9+.12*sin(a*9.+n*8.)))*land;s.c=mix(s.c,vec3(.012,.011,.010),k*.93);s.ro=mix(s.ro,.96,k);s.n*=1.-k*.4;float cr=smoothstep(.30,.50,d+(n-.5)*.3)*(1.-smoothstep(.5,.75,d));add+=s.c*cr*.8;float em1=smoothstep(.05,.0,abs(fbm(q*2.3+uTime*.05)-.45))*k+k*(1.-smoothstep(.0,.4,d))*.5;em+=vec3(3.4,.75,.10)*em1*uScar[i].w*uScar[i].w;}}}
 N=normalize(N+s.n);float cav=.72+.28*smoothstep(-1.,1.,N.y);
 vec3 o=lit(vW,N,V,s.c,s.ro,s.me,s.ao*cav)+add+em;vec3 res=fogit(o,vW)+em*.12;
#if TYPE==5
 if(far.a>.5)res=mix(far.rgb,res,solid);
#endif
#if TYPE==7
 if(uPort.w>0.)res+=vec3(.15,1.3,1.)*smoothstep(.07,0.,win);
#endif
 gl_FragColor=vec4(res,vz(vW));}`;
// Earth, drawn once on the GPU as an equirectangular map: land height, cloud cover, city lights, dryness
// smooth noise in space and its sum over octaves, for skies painted once
const noise3 = (
  fade,
  octaves,
  gain,
) => `float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=${fade};return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float f3(vec3 p){float a=.5,s=0.;for(int i=0;i<${octaves};i++){s+=a*n3(p);p=p.yzx*2.03+vec3(1.7,9.2,3.1);a*=${gain};}return s;}`;
const FS_EARTH = `
float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
${noise3('f*f*f*(f*(f*6.-15.)+10.)', 8, '.52')}
void main(){float lo=u.x*6.2831853,la=(u.y-.5)*3.1415927;vec3 p=vec3(cos(la)*cos(lo),sin(la),cos(la)*sin(lo));
 vec3 wp=vec3(f3(p*2.1+3.),f3(p*2.1+11.),f3(p*2.1+23.))-.5;float land=f3(p*1.55+wp*1.1+7.)+.10*f3(p*9.)-.05;
 vec3 sw=vec3(f3(p*3.+40.),f3(p*3.+51.),f3(p*3.+63.))-.5;vec3 q=p*vec3(2.6,4.6,2.6)+sw*2.6;float cl=f3(q+80.);float band=.5+.5*cos(la*6.);cl=smoothstep(.50,.80,cl+.10*band-.03+.10*(f3(p*22.)-.5));
 float pop=f3(p*7.+30.);float city=pow(max(0.,f3(p*60.+5.)*1.35-.35),3.)*smoothstep(.56,.74,pop)*smoothstep(.505,.53,land)*(1.-smoothstep(.62,.8,land))*3.;
 gl_FragColor=vec4(clamp((land-.5)*2.5+.5,0.,1.),cl,clamp(city,0.,1.),f3(p*3.3+90.));}`;
const FS_MOON = `
float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
${noise3('f*f*(3.-2.*f)', 6, '.5')}
vec2 cr(vec3 p){vec3 i=floor(p),f=p-i;vec2 o=vec2(0);for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 g=vec3(float(x),float(y),float(z)),id=i+g;vec3 c=g+.2+.6*vec3(h3(id),h3(id+7.1),h3(id+3.7));float r=.14+.36*pow(h3(id+11.3),2.);float d=length(f-c)/r;if(d<2.4){o.x+=r*(d<1.?(d*d-1.)*.9+.28:.28*exp(-(d-1.)*3.6));o.y+=step(.86,h3(id+5.))*exp(-d*1.4);}}return o;}
void main(){float lo=u.x*6.2831853,la=(u.y-.5)*3.1415927;vec3 p=vec3(cos(la)*cos(lo),sin(la),cos(la)*sin(lo));vec2 a=cr(p*2.3+4.),b=cr(p*5.7+9.),c=cr(p*13.+2.),d=cr(p*29.),e=cr(p*63.+5.);float mare=smoothstep(.46,.58,f3(p*1.35+vec3(5.)));float rough=1.-.75*mare;
 float h=.5+.50*a.x+(.34*b.x+.20*c.x)*rough+.12*d.x+.06*e.x+.05*(f3(p*9.)-.5)*rough;float al=mix(.95,.42,mare)*(.72+.55*f3(p*6.+2.))+.30*(b.y+c.y)*rough;gl_FragColor=vec4(clamp(h,0.,1.),clamp(al,0.,1.),0.,1.);}`;
// Tile a second crater field over the closing hemisphere.
const FS_MOON_DETAIL =
  FS_MOON.slice(0, FS_MOON.indexOf('void main()')) +
  `
void main(){
 vec2 a=u*6.2831853;
 vec3 p=vec3((2.+cos(a.y))*cos(a.x),(2.+cos(a.y))*sin(a.x),sin(a.y));
 vec2 c=cr(p*7.)+.38*cr(p*19.);
 gl_FragColor=vec4(.5+c.x,f3(p*13.)+.4*c.y,0.,1.);
}`;
// render a sky map once and keep it
function bakeSky(name, fs) {
  if (U[name].value) return;
  const t = new THREE.WebGLRenderTarget(2048, 1024, {
    depthBuffer: false,
    wrapS: THREE.RepeatWrapping,
    wrapT: name === 'uMoonDetail' ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    type: name === 'uMoon' ? THREE.HalfFloatType : THREE.UnsignedByteType,
  });
  const m = new THREE.ShaderMaterial({
    vertexShader: post.out.vertexShader,
    fragmentShader: 'precision highp float;varying vec2 u;' + fs,
    depthTest: false,
    depthWrite: false,
  });
  pass(m, t);
  renderer.setRenderTarget(null);
  m.dispose();
  U[name].value = t.texture;
}
const FS_SKY = `precision highp float;varying vec3 vD;${GLSL_COMMON}
uniform sampler2D uEarth,uMoon,uMoonDetail;uniform float uBase;
float pin(vec3 d,float s,float k){vec3 a=abs(d);vec2 u=a.x>a.y&&a.x>a.z?d.yz/a.x:(a.y>a.z?d.xz/a.y:d.xy/a.z);u*=s;vec2 i=floor(u),f=fract(u)-.5;float r=h21(i+s);vec2 o=vec2(h21(i+1.3),h21(i+4.1))-.5;float g=length(f-o*.7);return step(k,r)*smoothstep(.055,.0,g)*pow((r-k)/(1.-k),2.);}
vec3 space(vec3 d,float dust){float a=dot(d,normalize(vec3(.35,.5,.79)));float b=exp(-a*a*9.);float n=dust>0.?fbm(d.xy*2.2+d.z*1.7+3.):0.;vec3 c=vec3(.0010,.0013,.0026)+vec3(.010,.011,.018)*b*smoothstep(.3,.75,n)*dust;c*=1.-.8*smoothstep(.5,.7,fbm(d.zy*3.1-d.x*2.+8.))*b;return c+vec3(.8,.88,1.)*(pin(d,26.,.90)*.9+pin(d.yzx,48.,.93)*.35);}
// ground colour, cloud and its shadow, ocean glint, city lights past the terminator, and the air in front of it all
vec4 globe(vec3 d,vec3 c,float rad,float spin){float ca=dot(d,c),sr=sin(rad);if(ca<0.)return vec4(0);float b2=max(0.,1.-ca*ca),r=sqrt(b2)/sr;vec3 lim=normalize(d-c*ca+1e-5);float ls=dot(lim,uSun);
 if(r>1.){float h=(r-1.)*sr;float lit=smoothstep(-.35,.5,ls);vec3 a=mix(vec3(1.,.38,.12),vec3(.20,.48,1.),smoothstep(-.1,.45,ls));return vec4(a*lit*(exp(-h*95.)*1.1+exp(-h*17.)*.20+exp(-h*4.5)*.035),0.);}
 float t=ca-sqrt(max(sr*sr-b2,0.));vec3 n=normalize(d*t-c);vec3 m=vec3(n.x*.92+n.y*.39,n.y*.92-n.x*.39,n.z);float lo=atan(m.z,m.x)/6.2831853+spin,la=asin(clamp(m.y,-1.,1.))/3.1415927+.5;vec2 uv=vec2(lo,la);
 vec4 e=textureLod(uEarth,uv,0.);float nl=dot(n,uSun),day=smoothstep(-.10,.42,nl),nv=max(dot(n,-d),0.);
 float cloud=textureLod(uEarth,uv+vec2(uTime*.00022,0.),0.).g;float sh=textureLod(uEarth,uv+vec2(uTime*.00022+.0035,.0022),0.).g;
 float land=smoothstep(.50,.53,e.r);float relief=(e.r-textureLod(uEarth,uv+vec2(.0014,.0010),0.).r)*9.;
 vec3 g=mix(vec3(.022,.040,.014),vec3(.17,.115,.055),smoothstep(.42,.62,e.a));g=mix(g,vec3(.10,.085,.07),smoothstep(.66,.9,e.r));g*=1.+clamp(relief,-.5,.8)*land;
 vec3 sea=mix(vec3(.004,.013,.036),vec3(.008,.05,.075),smoothstep(.40,.51,e.r));vec3 s=mix(sea,g,land);s=mix(s,vec3(.6,.64,.68),smoothstep(.80,.90,abs(m.y)+.06*e.a));
 s*=1.-.55*sh*(1.-cloud);vec3 o=s*day*2.0;vec3 hv=normalize(uSun-d);float nh=max(dot(n,hv),0.);o+=vec3(1.,.86,.66)*(1.-land)*(1.-cloud*.9)*(pow(nh,260.)*1.3+pow(nh,40.)*.24+pow(nh,9.)*.035)*day;
 vec3 ct=mix(vec3(1.,.42,.20),vec3(.86,.89,.94),smoothstep(.02,.38,nl));o=mix(o,ct*day*.80*(.75+.35*cloud),smoothstep(.04,.9,cloud)*.93);
 o+=vec3(1.,.58,.22)*e.b*smoothstep(.06,-.14,nl)*(1.-cloud*.85)*.55;
 vec3 air=mix(vec3(.85,.28,.09),vec3(.13,.33,.85),smoothstep(-.02,.36,nl))*smoothstep(-.20,.35,nl);float f=pow(1.-nv,2.6);o=mix(o,air*.95,clamp(.07+f*.92,0.,1.)*smoothstep(-.25,.2,nl+.1));return vec4(o,1.);}
${GLSL_MOON}float stars(vec3 d,float s){vec3 a=abs(d);vec2 u=a.x>a.y&&a.x>a.z?d.yz/a.x:(a.y>a.z?d.xz/a.y:d.xy/a.z);u*=s;vec2 i=floor(u);vec2 f=fract(u)-.5;float r=h21(i+s);vec2 o=vec2(h21(i+1.3),h21(i+4.1))-.5;float g=length(f-o*.7);return step(.86,r)*smoothstep(.09,.0,g)*(r-.8)*9.;}
vec4 planet(vec3 d,vec3 c,float rad,int kind){float ca=dot(d,c);float sr=sin(rad);float b2=1.-ca*ca;if(ca<0.)return vec4(0);float r=sqrt(b2)/sr;vec3 at=(kind==0?vec3(.25,.55,1.):vec3(.5,.35,1.));float halo=exp(-(r-1.)*9.)*step(1.,r);if(r>1.)return vec4(at*halo*.8,halo*.25);
 float t=ca-sqrt(max(sr*sr-b2,0.));vec3 n=normalize(d*t-c)*1.;float l=max(dot(n,uSun),0.);vec2 uv=vec2(atan(n.z,n.x)*1.7+uTime*.004,n.y*2.6);vec3 col;
 if(kind==0){float la=fbm(uv*2.3+4.);float cl=smoothstep(.48,.75,fbm(uv*vec2(3.,5.)+vec2(uTime*.01,9.)));col=mix(vec3(.01,.06,.17),mix(vec3(.05,.13,.04),vec3(.3,.23,.12),fbm(uv*6.)),smoothstep(.5,.54,la));col=mix(col,vec3(.8),cl);vec3 ci=vec3(1.,.6,.2)*step(.75,ns(uv*60.))*smoothstep(.5,.56,la)*smoothstep(.12,.0,l);col=col*(l*1.5+.012)+ci*.5;}
 else if(kind==1){col=vec3(.5,.5,.52)*(.5+.7*fbm(uv*4.))*(l*1.3+.02);}
 else{col=mix(vec3(.25,.1,.4),vec3(.1,.5,.5),.5+.5*sin(n.y*16.+fbm(uv*3.)*4.))*(l*1.4+.05);}
 col+=at*pow(r,5.)*(l*.9+.03);return vec4(col,1.);}
void main(){vec3 d=normalize(vD);float y=d.y;vec3 c=mix(uFog,uTop,pow(clamp(y*1.25,0.,1.),.6));c=mix(c,uLow,smoothstep(0.,-.5,y));float sd=max(dot(d,uSun),0.);
#if TYPE==0
 c+=uGlow*exp(-abs(y)*5.)*.7;c+=uSunC*(pow(sd,700.)*4.+pow(sd,9.)*.30);c+=vec3(.8,.9,1.)*stars(d,38.)*smoothstep(.45,.9,y)*.5;float n=fbm(d.xz/(abs(y)+.12)*1.3+uTime*.02);c=mix(c,mix(vec3(.95,.45,.26),vec3(.20,.17,.27),smoothstep(.04,.45,y)),smoothstep(.45,.8,n)*smoothstep(.0,.14,y)*.75);
#elif TYPE==1
 c+=uSunC*(pow(sd,900.)*8.+pow(sd,16.)*.22);float n=fbm(d.xz/(abs(y)+.1)*.9+uTime*.012);float n2=fbm(d.xz/(abs(y)+.1)*.9+uTime*.012+uSun.xz*.12);float cl=smoothstep(.45,.75,n)*smoothstep(.0,.15,y);c=mix(c,mix(vec3(1.),vec3(.55,.65,.8),clamp((n2-n)*4.+.45,0.,1.)),cl);
#elif TYPE==2
 c+=uSunC*(pow(sd,500.)*6.+pow(sd,10.)*.4);float n=fbm(vec2(d.x/(abs(y)+.14)*.5,d.z/(abs(y)+.14)*1.8)+uTime*.01);c=mix(c,mix(vec3(1.3,.55,.28),vec3(.4,.2,.35),smoothstep(.1,.5,y)),smoothstep(.42,.8,n)*.75*smoothstep(.0,.12,y));
#elif TYPE==3
 c+=uSunC*(pow(sd,700.)*5.+pow(sd,7.)*.35);vec4 p=planet(d,normalize(vec3(-.9,.42,-.35)),.30,2);c=mix(c,c+p.rgb*.55,min(1.,p.a));vec3 ax=normalize(vec3(.35,.85,.3));vec3 pc=normalize(vec3(-.9,.42,-.35));float t=dot(pc,ax)/dot(d,ax);if(t>0.){float r=length(d*t-pc);float rg=smoothstep(.40,.43,r)*smoothstep(.70,.6,r)*(.5+.5*sin(r*150.));c+=vec3(1.,.8,.5)*rg*.35*step(-.05,y);}
#elif TYPE==4
 // the climb: 'up' starts along the tether and ends over the shoulder, the disc below shrinks and the air thins
 float A=uAsc;vec3 upv=normalize(mix(vec3(.66,.60,.62),vec3(-.08,.32,-1.),uYaw));float rad=mix(.66,mix(1.46,.86,smoothstep(0.,1.,A)),uYaw);float e=acos(clamp(dot(d,-upv),-1.,1.))-rad;
 c=space(d,1.)*smoothstep(.1,.7,A);c+=uSunC*(pow(sd,2600.)*22.+pow(sd,220.)*.35+pow(sd,24.)*.035);vec4 p=globe(d,-upv,rad,uScroll*.000035);
 float thin=1.-smoothstep(0.,.92,A);float dens=exp(-max(e,0.)*mix(1.1,16.,pow(A,.8)));vec3 air=mix(vec3(.035,.13,.42),vec3(.50,.68,.86),dens*dens)*(.35+.65*dens);
 p.rgb=mix(p.rgb,vec3(.46,.60,.76),p.a*thin*.80);c=c*(1.-p.a)+p.rgb;c=mix(c,air+uSunC*pow(sd,60.)*.4,(1.-p.a)*clamp(thin*mix(1.,dens*1.4,smoothstep(.0,.6,A)),0.,1.));
#elif TYPE==5
 c=space(d,0.);c+=uSunC*(pow(sd,2600.)*22.+pow(sd,90.)*.18);vec4 p=globe(d,normalize(vec3(-.88,.27,-.42)),.17,.31+uTime*.0004);c=mix(c,vec3(0),p.a)+p.rgb;
 if(uOut>.001){vec4 mo=moonNow(d,uBase);c=mix(c,mo.rgb,mo.a*uOut);}
#elif TYPE==6
 c=uFog*.55+vec3(2.6,.8,.2)*smoothstep(.05,.0,abs(fract(atan(d.y,d.x)*1.9)-.5)-.02)*step(.0,sin(d.z*26.))*.55+vec3(.35,.8,1.5)*smoothstep(.97,.99,sin(d.z*11.+3.))*step(.2,d.y)*.7;
 if(uOut>.001){float cy=cos(uYaw),sy=sin(uYaw);vec3 q=vec3(d.x*cy-d.z*sy,d.y,d.x*sy+d.z*cy);vec3 o=space(q,1.);o+=vec3(1.7,1.3,1.)*(pow(max(dot(q,normalize(vec3(-.5,.35,-.8))),0.),1800.)*18.+pow(max(dot(q,normalize(vec3(-.5,.35,-.8))),0.),40.)*.05);float nb=fbm(q.xy*3.+q.z*2.);o+=vec3(.16,.035,.02)*smoothstep(.45,.9,nb)*smoothstep(.5,-.2,abs(q.y-.1));c=mix(c,o,uOut);}
#elif TYPE==7
 {float cy=cos(uYaw),sy=sin(uYaw);d=vec3(d.x*cy-d.z*sy,d.y,d.x*sy+d.z*cy);}
 float n=fbm(d.xy*2.4+d.z*2.+uTime*.01),m=fbm(d.zy*2.7-d.x+4.);c+=mix(vec3(.0,.35,.25),vec3(.4,.03,.45),m)*smoothstep(.35,.85,n)*1.1;c+=vec3(.8,1.,.95)*stars(d,34.)*smoothstep(-.1,.3,y);vec3 bh=normalize(vec3(-.85,.36,-.45));float a=acos(clamp(dot(d,bh),-1.,1.));float an=atan(d.y-bh.y,d.z-bh.z);c*=smoothstep(.12,.17,a);c+=vec3(1.,.55,.95)*exp(-abs(a-.17)*48.)*2.4+mix(vec3(.2,1.,.8),vec3(1.,.3,.8),.5+.5*sin(an*2.+uTime*.3))*exp(-abs(a-.26)*13.)*(.45+.35*sin(an*3.+a*40.-uTime*1.2));
 // outside the ring there is only space; inside it, the sky of the Ark
 if(uOut>.001){float w=port(cameraPosition+normalize(vD)*2000.);if(uPort.w>0.&&w>0.){vec2 g=d.xz/max(.04,-d.y);float r=fbm(g*3.);c=mix(c,vec3(.030,.016,.055)*(.5+r)+vec3(.05,.9,.7)*smoothstep(.03,0.,abs(r-.47))*.35,smoothstep(.0,-.05,d.y));}float o=uOut*(1.-smoothstep(-.004,.004,w));c=mix(c,c*.20+space(d,1.)*1.5,o);if(uPort.w>0.)c+=vec3(.15,1.3,1.)*(smoothstep(.07,0.,w)*step(0.,w)+.35*smoothstep(-.10,0.,w)*step(w,0.));}
#endif
 gl_FragColor=vec4(c,500.);}`;
