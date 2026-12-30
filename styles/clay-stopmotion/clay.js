// 橡皮泥定格渲染器：每个姿势叠 SPP 张子画面，每张换一个镜头位置（景深）、主灯角度（柔光箱软影）、天光方向（角落变暗）
// 新东西：橡皮泥材质——捏出来的起伏、指纹、蜡一样的透光（红光散得远）、每隔几个姿势换一次手印；整个角色一起挤压 / 弯腰 / 拧身
import * as THREE from 'three';

const f1 = x => Math.fround(x);
export const PHI = 0.6180339887498949;
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
export const mulberry = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function sampleSet(n) {
  const perm = seed => { const r = mulberry(seed), a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pl = perm(11), ps = perm(23), pd = perm(53), out = [], ga = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const L = pl[i], S = ps[i], D = pd[i], lr = Math.sqrt((L + .5) / n), la = L * ga, sr = Math.sqrt((S + .5) / n), sa = S * ga + 1.3, y = 1 - (D + .5) / n * .985, q = Math.sqrt(1 - y * y), a = D * ga + .7;
    out.push({ px: (halton(i + 1, 2) - .5) * 1.3, py: (halton(i + 1, 3) - .5) * 1.3, lx: lr * Math.cos(la), ly: lr * Math.sin(la), sx: sr * Math.cos(sa), sy: sr * Math.sin(sa), dome: [q * Math.cos(a), y, q * Math.sin(a)] });
  }
  return out;
}
export const col = h => typeof h === 'string' ? (n => [n >> 16, n >> 8 & 255, n & 255].map(v => Math.pow(v / 255, 2.2)))(parseInt(h.slice(1), 16)) : h;
const ck = (h, k = 1) => col(h).map(x => x * k);

export const K = { CLAY: 0, TONGUE: 1, SUGAR: 2, WOOD: 3, PAPER: 4, EYE: 5, TEX: 6, CANDY: 7, LEMON: 8, BACK: 9, GLASS: 10, PETAL: 11, EMIT: 12, SHEET: 13, COLA: 14, TABLE: 15, HEAD: 16 };

const NOISE = /* glsl */`
float h13(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float h12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=p*2.03+17.1; a*=.5; } return s; }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
// 手捏出来的起伏：大的一层 + 小的一层。uClay = 起伏量, 指纹量, 疏密, 这一版手印的编号
uniform vec4 uClay;
float lumps(vec3 p){ vec3 q=p*uClay.z; return ((vn(q*1.25+uClay.w*.37+3.)-.5)*.060+(vn(q*3.3+uClay.w*1.31+9.)-.5)*.020)/uClay.z; }
`;

const VERT = /* glsl */`
in vec3 aCol; in vec4 aMat; in vec3 aLoc; in vec4 aExt;
#ifdef USE_INSTANCING
in vec4 iSt; in vec3 iCo;
#endif
uniform vec4 uSt; uniform mat4 uRootM,uRootI; uniform vec4 uDa,uDb; uniform float uUseLoc;
out vec3 vP,vN,vC,vL,vR; out vec4 vM,vX,vS; out vec2 vUv; out float vF; flat out vec3 vR0,vR1,vR2;
${NOISE}
// 整个角色的变形（角色自己的坐标，脚底在 y=0）。uDa = 竖向, 横向, 前后, 拧 ；uDb = 左右弯, 前后弯, 身高, 肚子
vec3 D(vec3 p){ float h=p.y/uDb.z; p.x*=uDa.y*(1.+uDb.w*sin(3.14159*clamp(h,0.,1.))); p.z*=uDa.z*(1.+uDb.w*sin(3.14159*clamp(h,0.,1.))); p.y*=uDa.x;
  if(uDa.w!=0.){ float a=uDa.w*h,c=cos(a),s=sin(a); p.xz=mat2(c,s,-s,c)*p.xz; }
  float Hh=uDb.z*uDa.x; if(abs(uDb.x)>1e-3){ float R=Hh/uDb.x,a=p.y/R; p.xy=vec2(R-(R-p.x)*cos(a),(R-p.x)*sin(a)); } if(abs(uDb.y)>1e-3){ float R=Hh/uDb.y,a=p.y/R; p.zy=vec2(R-(R-p.z)*cos(a),(R-p.z)*sin(a)); } return p; }
void main(){
  vec3 p=position,n=normal; vec4 st=uSt; mat4 mm=modelMatrix; int k=int(aMat.x+.5); vC=aCol; vF=step(n.z,0.);
  #ifdef USE_INSTANCING
  st=iSt; mm=mm*instanceMatrix; if(aMat.z>.5) vC=iCo;
  #endif
  // 花瓣：绕根部一片一片打开。aExt = 方位角, 根部半径, 第几片, 弯度
  if(k==${K.PETAL}){ float op=clamp(st.x*1.7-aExt.z*.14,0.,1.); op=op*op*(3.-2.*op); p.z*=mix(.40,1.,op); float yy=clamp(p.y,0.,1.),a=mix(.66*sin(2.90*yy)-.13*yy,1.22+st.y*.25+p.y*aExt.w*.35,op),c=cos(a),s=sin(a); p.zy=vec2(p.z*c+p.y*s,p.y*c-p.z*s); n.zy=vec2(n.z*c+n.y*s,n.y*c-n.z*s); p.z+=aExt.y;
    if(op<1.){ float R=max(.13,p.z),ph=clamp(p.x/R,-2.3,2.3)*(1.-op),rr=max(.015,p.z+.17*p.x*(1.-op)); p.xz=mix(vec2(sin(ph)*rr,cos(ph)*rr),p.xz,op); c=cos(ph); s=sin(ph); n.xz=vec2(n.x*c+n.z*s,n.z*c-n.x*s); }
    c=cos(aExt.x); s=sin(aExt.x); p.zx=vec2(p.z*c-p.x*s,p.z*s+p.x*c); n.zx=vec2(n.z*c-n.x*s,n.z*s+n.x*c); p.y+=st.z; }
  mat3 m3=mat3(mm); vec3 s2=vec3(dot(m3[0],m3[0]),dot(m3[1],m3[1]),dot(m3[2],m3[2]));
  #ifdef USE_INSTANCING
  vR=p*sqrt(s2)+iSt.w*vec3(17.3,9.1,5.7); vec3 wn=normalize(m3*(n/s2)); vec4 w=mm*vec4(p,1.); w.xyz+=wn*lumps(vR)*aExt.x*step(.5,abs(float(k)-${K.PETAL}.)); vP=w.xyz; vN=wn; vR0=m3[0]/sqrt(s2.x); vR1=m3[1]/sqrt(s2.y); vR2=m3[2]/sqrt(s2.z);
  #else
  if(uUseLoc>.5){ vR=aLoc; vec4 w0=mm*vec4(p,1.); vN=normalize(m3*(n/s2)); vP=w0.xyz+vN*lumps(vR)*aExt.x; vR0=vec3(1,0,0); vR1=vec3(0,1,0); vR2=vec3(0,0,1); }
  else { mat4 lr=uRootI*mm; vec3 r=(lr*vec4(p,1.)).xyz; mat3 l3=mat3(lr); vec3 q2=vec3(dot(l3[0],l3[0]),dot(l3[1],l3[1]),dot(l3[2],l3[2])); vec3 rn=normalize(l3*(n/q2)); vR=r; r+=rn*lumps(r)*aExt.x; vec3 q=D(r),t=normalize(abs(rn.y)<.9?cross(rn,vec3(0,1,0)):cross(rn,vec3(1,0,0))),b=cross(rn,t); vec3 nn=cross(D(r+t*.01)-q,D(r+b*.01)-q); mat3 R3=mat3(uRootM); vec3 c2=vec3(dot(R3[0],R3[0]),dot(R3[1],R3[1]),dot(R3[2],R3[2])); vP=(uRootM*vec4(q,1.)).xyz; vN=normalize(R3*(nn/c2)); vR0=normalize(R3[0]); vR1=normalize(R3[1]); vR2=normalize(R3[2]); }
  vec4 w=vec4(vP,1.);
  #endif
  vM=aMat; vL=aLoc; vUv=uv; vX=aExt; vS=st;
  gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
}`;

// 虚拟影棚：高光里看到的柔光箱
const ENV = /* glsl */`
uniform vec3 uEC,uEM,uEF,uEW,uEB,uKeyD;
float bar(float x,float a,float b,float s){ return smoothstep(a-s,a+s,x)*smoothstep(b+s,b-s,x); }
vec3 envA(vec3 d,float r){ float s=.03+r*.9; vec3 c=mix(uEM,uEC,smoothstep(.1-s,.8+s,d.y)); c=mix(uEF,c,smoothstep(-.25-s,.08+s,d.y));
  { vec3 n=uKeyD,x=normalize(cross(vec3(0,1,0),n)),y=cross(n,x); float k=dot(d,n); if(k>.05){ vec2 q=vec2(dot(d,x),dot(d,y))/k; c+=uEW*bar(q.x,-.36,.36,s)*bar(q.y,-.36,.36,s)/(1.+5.*r*r); } }
  { const vec3 n=vec3(.826,.386,.411),x=vec3(.4454,0.,-.8953); vec3 y=cross(n,x); float k=dot(d,n); if(k>.05){ vec2 q=vec2(dot(d,x),dot(d,y))/k; c+=uEB*bar(q.x,-.16,.16,s)*bar(q.y,-.6,.6,s)/(1.+4.*r*r); } }
  return c; }`;

const FRAG = /* glsl */`
in vec3 vP,vN,vC,vL,vR; in vec4 vM,vX,vS; in vec2 vUv; in float vF; flat in vec3 vR0,vR1,vR2;
uniform vec3 uCam,uSunD,uDomD,uSunC,uDomT,uDomH,uAmbU,uAmbD,uBnc; uniform mat4 uSunM,uDomM; uniform highp sampler2DShadow uSunT,uDomTx;
uniform float uT,uPhi,uSeed,uFade,uBase; uniform vec2 uPh2; uniform sampler2D uAtlas,uMap; uniform vec4 uPL[8]; uniform vec3 uPC[8]; uniform vec3 uGlow,uSss; uniform vec4 uTg,uTg2,uTg3; uniform vec4 uSheet;
out vec4 o;
float cavS(vec3 p){ vec3 q=p-vec3(0.,1.62,2.35),r=vec3(1.38,1.02,1.7); float k0=length(q/r),k1=length(q/(r*r)),a=k0*(k0-1.)/k1,b=p.y-(1.72+.16*p.x*p.x),k=.18,h=max(k-abs(a-b),0.)/k; return max(a,b)+h*h*h*k/6.; }
${NOISE}${ENV}
float shadow(highp sampler2DShadow t,mat4 m,vec3 p,float bias){ vec4 q=m*vec4(p,1.); vec3 c=q.xyz/q.w*.5+.5; if(any(lessThan(c,vec3(0)))||any(greaterThan(c,vec3(1)))) return 1.; return texture(t,vec3(c.xy,c.z-bias)); }
vec3 ebrdf(vec3 F0,float r,float nv){ const vec4 c0=vec4(-1.,-.0275,-.572,.022),c1=vec4(1.,.0425,1.04,-.04); vec4 q=r*c0+c1; float a=min(q.x*q.x,exp2(-9.28*nv))*q.x+q.y; vec2 ab=vec2(-1.04,1.04)*a+q.zw; return F0*ab.x+ab.y; }
float gPx;
// 指纹：一小块一小块的同心细纹，有的地方有、有的地方没有
float prints(vec3 p){ float s=0.; for(int i=0;i<2;i++){ float f=i==0?1.02:1.55; vec3 q=p*f+float(i)*vec3(3.7,1.9,5.3)+uClay.w*vec3(1.37,2.11,.73),c=floor(q),u=q-c-.5; float h=h13(c+.5); if(h<.34) continue; vec3 e=vec3(h13(c+11.),h13(c+23.),h13(c+37.))-.5,ax=normalize(e.zxy+1e-3); float m=smoothstep(.48,.24,length(u-ax*dot(u,ax)*.35)+.16*(vn(q*3.1+c)-.5)),fw=gPx*27.;
  if(h>.56){ vec3 d=u-normalize(e+1e-3)*(.30+.55*h13(c+51.)); d-=ax*dot(d,ax)*.45; float w=(length(d)+.16*vn(q*1.7+c)+.02*vn(q*9.))/f*27.; float r=sin(w*6.2832); s+=m*(r*.75+.25*r*r*r)*smoothstep(.62,.22,fw)*(.55+.45*vn(q*5.+3.)); }
  else { vec3 t=normalize(cross(ax,e+vec3(.31,.17,.05))); vec3 w=vec3(dot(u,ax)*2.2,dot(u,t)*21.,dot(u,cross(ax,t))*21.)+c*7.; s+=m*(vn(w)-.5)*2.6*smoothstep(.09,.03,gPx); } } return s; }
float clayH(vec3 p){ float h=lumps(p)*.75; vec3 q=p*uClay.z; if(uClay.y>0.){ h+=prints(q)*.00135*uClay.y/uClay.z; vec3 g=q*2.6+uClay.w*.9,c=floor(g),u=g-c-.5; float k=h13(c+3.3); if(k>.60){ vec3 e=(vec3(h13(c+5.),h13(c+6.),h13(c+7.))-.5)*.5; float d=length((u-e)*vec3(1.,1.+k,1.)); h-=smoothstep(.32,.05,d)*.013*uClay.y*(k-.5)*2./uClay.z; } h+=(vn(q*5.7+uClay.w*1.7)-.5)*.0075*uClay.y/uClay.z; } h+=vn(q*34.)*.0011*smoothstep(.05,.015,gPx)/uClay.z; return h; }
vec3 toW(vec3 g){ return vR0*g.x+vR1*g.y+vR2*g.z; }
vec3 bumpN(vec3 N,vec3 g){ vec3 G=toW(g); return normalize(N-(G-N*dot(G,N))); }
vec3 gradC(vec3 p){ float e=max(.0045,gPx*.6),h=clayH(p); return vec3(clayH(p+vec3(e,0,0))-h,clayH(p+vec3(0,e,0))-h,clayH(p+vec3(0,0,e))-h)/e; }
vec3 g3(vec3 p,float f,float a){ float e=max(.004,gPx*.6),h=vn(p*f); return vec3(vn((p+vec3(e,0,0))*f)-h,vn((p+vec3(0,e,0))*f)-h,vn((p+vec3(0,0,e))*f)-h)/e*a; }
// 橡皮泥地图：一张画好的图（颜色 + 高低），再加“炸开的粉色”和“揉花”
vec2 swirl(vec2 u,float k){ for(int i=0;i<3;i++){ float f=float(i); vec2 c=vec2(.5+.22*sin(f*2.4+1.),.30+.22*f); vec2 d=(u-c)*vec2(1.,1.7); float r=length(d),a=k*(5.2-f*.8)*exp(-r*r*7.)*(i==1?-1.:1.),cs=cos(a),sn=sin(a); u=c+mat2(cs,sn,-sn,cs)*d/vec2(1.,1.7); u+=k*.07*vec2(sin(u.y*13.+f*3.+k*2.),cos(u.x*11.+f*2.)); } return u; }
void main(){
  int k=int(vM.x+.5); float ro=vM.y,em=vM.w; vec3 al=vC,N=normalize(vN),V=normalize(uCam-vP); bool back=!gl_FrontFacing; if(back) N=-N; vec3 Ng=N; gPx=length(fwidth(vR))*.5;
  float r1=ign(gl_FragCoord.xy),r2=ign(gl_FragCoord.yx+41.7),thr=fract(r1+uPhi+uSeed); if(uFade<1.&&thr>uFade) discard;
  vec3 emi=vec3(0),F0=vec3(.04); float sss=1.,spec=1.,coat=0.;
  if(k==${K.CLAY}||k==${K.HEAD}||k==${K.TEX}||k==${K.CANDY}||k==${K.LEMON}||k==${K.PETAL}||k==${K.TONGUE}||k==${K.SHEET}){
    vec3 g=gradC(vR)*vX.y;
    if(k==${K.TEX}){ vec4 t=texture(uAtlas,vUv); vec3 tc=pow(t.rgb/max(t.a,.004),vec3(2.2)); if(vX.z>0.){ float e=.0012; al=mix(al,tc,t.a); } else { if(t.a<.5) discard; al=tc; } }
    else if(k==${K.HEAD}){ float m=smoothstep(.052,.030,cavS(vL)); al=mix(al,vec3(.19,.010,.016)*(1.-.6*smoothstep(0.,-.8,cavS(vL))),m); }
    else if(k==${K.CANDY}){ vec3 q=vL; float a=atan(q.x,q.y),r=length(q.xy); float w=sin(a*5.+r*vX.z+vX.w); float m=smoothstep(-.12,.12,w); al=mix(al,vec3(.96,.90,.86),m); g+=vec3(0); }
    else if(k==${K.LEMON}){ vec3 q=vL*15.,c=floor(q),u=q-c-.5; g+=g3(vL,17.,.020); al*=.95+.10*vn(vL*5.); }
    else if(k==${K.PETAL}){ if(vM.z>.1&&vM.z<.5&&vS.x>.02){ vec4 t=texture(uAtlas,vUv); if(dot(vC,vec3(1.))>0.) al=mix(al,pow(t.rgb/max(t.a,.004),vec3(2.2)),t.a*step(0.,-vX.y+1.)*vF); } }
    else if(k==${K.TONGUE}||k==${K.SHEET}){ vec2 u=vUv; float topm=vX.w; vec3 base=uTg3.rgb; if(k==${K.SHEET}) topm=1.;
      if(topm>.001&&uTg.x>0.){ vec2 s=uTg.y>0.?swirl(u,uTg.y):u; float e=.0016; vec4 t=texture(uMap,s); vec3 tc=pow(t.rgb,vec3(2.2)); float h=t.a,hx=texture(uMap,s+vec2(e,0.)).a,hy=texture(uMap,s+vec2(0.,e)).a; float m=topm*uTg.x*smoothstep(.02,.10,t.a);
        // 从落点往外开的粉色
        if(uTg2.z>0.){ vec2 d=(u-uTg2.xy)*vec2(1.,uTg2.w); float r=length(d)+(vn(vec3(u*9.,uClay.w))-.5)*.16+(vn(vec3(u*26.,3.))-.5)*.04; float b=smoothstep(.006,-.006,r-uTg2.z); tc=mix(tc,vec3(.86,.10,.22),b*.94); float ed=exp(-pow((r-uTg2.z+.016)/.014,2.)); tc=mix(tc,vec3(1.,.60,.64),ed*.45); tc*=1.-.35*exp(-pow((r-uTg2.z-.012)/.012,2.)); }
        tc=mix(tc,base,uTg.z); al=mix(base,tc,m); g+=vec3(-(hx-h)/e,0.,(hy-h)/e)*.020*m*(1.-uTg.z)*step(uTg.y,.5); }
      else al=base; al*=.97+.06*vn(vR*2.3); if(topm>.0&&k==${K.TONGUE}){ float pa=vn(vR*vec3(13.,13.,13.)); g+=g3(vR,12.,.010)*topm; al*=1.-.10*topm*smoothstep(.10,.0,abs(u.x-.5))*smoothstep(.02,.2,u.y)*smoothstep(1.,.75,u.y); } }
    float nz=vn(vR*1.7+uClay.w*.2); al*=.955+.09*nz; { vec3 q=vR*11.+uClay.w,c=floor(q),u=q-c-.5; float h=h13(c+.7); if(h>.965) al=mix(al,al*(h>.985?1.35:.62),smoothstep(.26,.12,length(u-(vec3(h13(c+1.),h13(c+2.),h13(c+3.))-.5)*.4))*.55); }
    N=bumpN(N,g); spec=.85; }
  else if(k==${K.SUGAR}){ vec3 g=g3(vR,26.,.020)+g3(vR,60.,.008); N=bumpN(N,g); vec3 q=vR*30.,c=floor(q); vec3 rn=vec3(h13(c),h13(c+7.),h13(c+13.))-.5; vec3 H=normalize(uKeyD+V); float gl=pow(max(dot(normalize(N+rn*1.5),H),0.),90.)*step(.55,h13(c+3.)); emi+=uSunC*gl*.32; al*=.95+.10*vn(vR*9.); ro=.35; sss=2.2; spec=.6; }
  else if(k==${K.WOOD}){ vec3 q=vL*vec3(.55,6.,6.)*max(vX.z,.2); float gg=fbm(q+2.*vn(vL*.8)),l=sin((vL.y*9.+vL.z*7.+gg*6.)*2.2)*.5+.5; al*=mix(.74,1.16,gg)*mix(.88,1.05,l); N=bumpN(N,g3(vL,18.,.006)); sss=.3; coat=vX.w; }
  else if(k==${K.TABLE}){ vec2 u=vP.xz; float gg=fbm(vec3(u.x*.35,u.y*5.,3.)+1.5*vn(vec3(u*.35,1.))); float pl=floor(u.y/3.4+.37); al*=mix(.84,1.10,gg)*(.95+.08*h12(vec2(pl,3.))); float e=abs(fract(u.y/3.4+.37)-.5)*3.4; al*=1.-.45*smoothstep(1.685,1.697,e); N=normalize(N+vec3(0.,0.,0.)); sss=0.; coat=.5; }
  else if(k==${K.PAPER}){ vec3 g=g3(vR,48.,.0022)+g3(vR,7.,.0035); N=bumpN(N,g*vX.y); al*=.97+.05*vn(vR*vec3(90.,90.,90.)); if(vX.z>0.){ vec4 t=texture(uAtlas,vUv); al=mix(al,pow(t.rgb/max(t.a,.004),vec3(2.2)),t.a); } sss=.4; spec=.35; }
  else if(k==${K.EYE}){ ro=.07; sss=.3; spec=1.6; coat=1.; }
  else if(k==${K.BACK}){ if(vX.z>0.){ float zz=vP.y>.01?-8.-vP.y:vP.z; float an=atan(vP.x-vX.x,zz-vX.y),ww=sin(an*vX.z)*length(vec2(vP.x-vX.x,zz-vX.y)); al*=1.-vX.w*smoothstep(-.09,.09,ww)*smoothstep(1.5,5.,length(vec2(vP.x-vX.x,zz-vX.y))); } float w=vn(vP*.12); al*=.97+.06*w; sss=0.; spec=.25; N=bumpN(N,g3(vP,30.,.0012)); }
  else if(k==${K.GLASS}){ float nv=abs(dot(N,V)); float a=em+(1.-em)*pow(1.-nv,3.); vec3 R=reflect(-V,N),e=envA(R,.03); float l=max(e.r,max(e.g,e.b)); a=clamp(a+l*.02,0.,.92); if(a<thr) discard; o=vec4(min(e*.7+al*.35*(uAmbU*3.+uDomT*.5),vec3(4.)),1.); return; }
  else if(k==${K.COLA}){ ro=.08; spec=1.4; coat=1.; sss=1.; }
  else if(k==${K.EMIT}){ emi+=al*em; al*=.4; }
  al*=uBase; if(k!=${K.EMIT}) emi+=al*em; emi+=uGlow*al;
  float nv=max(dot(N,V),1e-3); vec3 df=al*.3183,Lo=emi; vec3 sr=uSss*sss; vec3 T=normalize(abs(Ng.y)<.9?cross(Ng,vec3(0,1,0)):cross(Ng,vec3(1,0,0))),Bt=cross(Ng,T);
  float ra=fract(r2+uPh2.x),rb=fract(r1+uPh2.y)*6.2832,rr=min(-log(1.-ra*.97),2.6); vec3 off=(T*cos(rb)+Bt*sin(rb))*rr; vec3 wr=vec3(.34,.20,.15)*min(sss,1.3),nm=vec3(.55,.35,.22)*min(sss,1.);
  // 主灯（柔光箱）
  if(uSunC.r+uSunC.g+uSunC.b>0.){ vec3 nl=mix(vec3(dot(N,uSunD)),vec3(dot(Ng,uSunD)),nm); vec3 d=max((nl+wr)/((1.+wr)*(1.+wr)),0.); if(d.r>0.){ vec3 po=vP+Ng*.030+uSunD*.012; vec3 v=sss>0.?vec3(shadow(uSunT,uSunM,po+off*sr.r,.0005),shadow(uSunT,uSunM,po+off*sr.g,.0005),shadow(uSunT,uSunM,po+off*sr.b,.0005)):vec3(shadow(uSunT,uSunM,po,.0005)); Lo+=uSunC*v*d*df; float n1=max(dot(N,uSunD),0.); if(n1>0.){ vec3 H=normalize(uSunD+V); float nh=max(dot(N,H),0.),a=max(ro*ro,.006),a2=a*a,dd=nh*nh*(a2-1.)+1.,Ds=a2/(3.14159*dd*dd),kk=(ro+1.)*(ro+1.)/8.,G=1./(4.*(nv*(1.-kk)+kk)*(n1*(1.-kk)+kk)); vec3 F=F0+(1.-F0)*pow(1.-max(dot(H,V),0.),5.); Lo+=uSunC*v.g*n1*min(Ds*G,10.)*F*spec; } } }
  // 天光：每张子画面一个方向，叠够就是一整片柔光，角落自然暗下去
  { vec3 nl=mix(vec3(dot(N,uDomD)),vec3(dot(Ng,uDomD)),nm); vec3 d=max((nl+wr*.8)/((1.+wr*.8)*(1.+wr*.8)),0.); if(d.r>0.){ vec3 po=vP+Ng*.034+uDomD*.014; vec3 v=sss>0.?vec3(shadow(uDomTx,uDomM,po+off*sr.r,.0009),shadow(uDomTx,uDomM,po+off*sr.g,.0009),shadow(uDomTx,uDomM,po+off*sr.b,.0009)):vec3(shadow(uDomTx,uDomM,po,.0009)); Lo+=mix(uDomH,uDomT,smoothstep(0.,.75,uDomD.y))*v*d*df*6.2832; } }
  Lo+=al*mix(uAmbD,uAmbU,N.y*.5+.5);
  for(int i=0;i<8;i++){ if(uPL[i].w<=0.) continue; vec3 d=uPL[i].xyz-vP; float q=dot(d,d),l=sqrt(q); d/=l; float w=smoothstep(uPL[i].w,0.,l); if(w<=0.) continue; float nl=max(dot(N,d),0.); vec3 H=normalize(d+V); float sp=pow(max(dot(N,H),0.),mix(220.,12.,ro))*mix(2.2,.15,ro); Lo+=uPC[i]*w/(q+.12)*(df*(nl*.85+.15)+F0*sp*nl*.6); }
  { vec3 R=reflect(-V,N); vec3 e=envA(R,ro); float oc=clamp(.50+.50*N.y+.30*smoothstep(0.,1.2,vP.y),.2,1.); Lo+=e*ebrdf(F0,ro,nv)*oc*mix(.55,1.,coat)*spec; }
  o=vec4(min(Lo,vec3(12.)),1.);
}`;
const FRAG_D = /* glsl */`
in vec3 vP,vL; in vec4 vM,vX; in vec2 vUv; uniform float uPhi,uSeed,uFade; uniform sampler2D uAtlas; out vec4 o; ${NOISE}
void main(){ int k=int(vM.x+.5); if(k==${K.GLASS}) discard; float thr=fract(ign(gl_FragCoord.xy)+uPhi+uSeed); if(uFade<1.&&thr>uFade) discard; if(k==${K.TEX}&&vX.z<=0.&&texture(uAtlas,vUv).a<.5) discard; o=vec4(1); }`;

const FSQ = /* glsl */`out vec2 uv0; void main(){ uv0=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
const FRAG_ACC = /* glsl */`
in vec2 uv0; uniform sampler2D tC; uniform highp sampler2D tZ; uniform mat4 uInv; uniform vec3 uCam,uBgT,uBgB; uniform float uW; uniform vec2 uHaze; out vec4 o;
void main(){ vec3 c=texture(tC,uv0).rgb; float z=texture(tZ,uv0).r; bool bg=z>=.999999; vec4 h=uInv*vec4(uv0*2.-1.,min(z,.99999)*2.-1.,1.); vec3 d=h.xyz/h.w-uCam; float L=length(d); d/=L; vec3 b=mix(uBgB,uBgT,smoothstep(-.15,.45,d.y)); if(bg) c=b; else c=mix(c,b,smoothstep(uHaze.x,uHaze.y,L)); if(!(dot(c,vec3(1.))<1e4)) c=vec3(0); o=vec4(max(c,0.)*uW,uW); }`;
const FRAG_CP = /* glsl */`in vec2 uv0; uniform sampler2D tA; out vec4 o; void main(){ o=vec4(texture(tA,uv0).rgb,1.); }`;
const FRAG_BR = /* glsl */`in vec2 uv0; uniform sampler2D tA; uniform vec2 px; uniform float th; out vec4 o; void main(){ vec3 s=vec3(0); for(int y=-1;y<=2;y++) for(int x=-1;x<=2;x++){ vec3 c=texture(tA,uv0+(vec2(x,y)-.5)*px).rgb; if(th>0.){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(th*.7,th*1.8,l); } s+=c; } o=vec4(s/16.,1.); }`;
const FRAG_UP = /* glsl */`in vec2 uv0; uniform sampler2D tA,tB; uniform vec2 px; uniform float k; out vec4 o; void main(){ vec3 s=vec3(0); float w=0.; for(int y=-2;y<=2;y++) for(int x=-2;x<=2;x++){ float g=exp(-float(x*x+y*y)/3.2); s+=g*texture(tB,uv0+vec2(x,y)*px).rgb; w+=g; } o=vec4(texture(tA,uv0).rgb+k*s/w,1.); }`;
const FRAG_OUT = /* glsl */`
in vec2 uv0; uniform sampler2D tA,tB; uniform float uExp,uBl,uVig,uSat,uCon,uFl,uCA,uAsp; uniform vec3 uTint,uFlC; uniform vec4 uRip; out vec4 o;
vec3 neu(vec3 c){ const float s=.76,d=.15; float x=min(c.r,min(c.g,c.b)); float f=x<.08?x-6.25*x*x:.04; c-=f; float p=max(c.r,max(c.g,c.b)); if(p<s) return c; float e=1.-s,n=1.-e*e/(p+e-s); c*=n/p; float g=1.-1./(d*(p-n)+1.); return mix(c,vec3(n),g); }
void main(){ vec2 u=uv0,q=(u-.5)*vec2(uAsp,1.); if(uRip.w!=0.){ vec2 c=(u-uRip.xy)*vec2(uAsp,1.); float r=length(c),w=exp(-pow((r-uRip.z)/.07,2.)); u-=normalize(c+1e-5)/vec2(uAsp,1.)*w*uRip.w*.045; }
  vec2 ca=(u-.5)*uCA; vec3 c=vec3(texture(tA,u+ca).r,texture(tA,u).g,texture(tA,u-ca).b)+uBl*texture(tB,u).rgb; c*=uExp*uTint; c=neu(max(c,0.)); c=pow(c,vec3(1./2.2)); c=mix(c,c*c*(3.-2.*c),uCon); float l=dot(c,vec3(.299,.587,.114)); c=mix(vec3(l),c,uSat); c*=1.-uVig*smoothstep(.35,1.15,length(q)); c=mix(c,uFlC,uFl); o=vec4(c,1.); }`;

// ================= 一套灯 =================
export function light(o) { return { sunD: o.sunD, sunA: o.sunA ?? .14, sun: ck(o.sun, o.sunK), sky: ck(o.sky, o.skyK), hor: ck(o.hor, o.horK), ambU: ck(o.ambU, o.ambUK), ambD: ck(o.ambD, o.ambDK), eC: ck(o.eC, o.eCK), eM: ck(o.eM, o.eMK), eF: ck(o.eF, o.eFK), eW: ck(o.eW, o.eWK), eB: ck(o.eB, o.eBK), bgT: ck(o.bgT, o.bgK ?? 1), bgB: ck(o.bgB, o.bgK ?? 1), look: [o.exp ?? 1, o.bloom ?? .08, o.th ?? 1.2, o.vig ?? .18, o.sat ?? 1.06, o.con ?? .12], tint: o.tint ?? [1, 1, 1], pts: o.pts || [] }; }
export const mixL = (a, b, k) => { if (k <= 0) return a; if (k >= 1) return b; const o = {}; for (const q in a) o[q] = q === 'pts' ? [...a.pts.map(p => ({ ...p, k: p.k * (1 - k) })), ...b.pts.map(p => ({ ...p, k: p.k * k }))] : Array.isArray(a[q]) ? a[q].map((x, i) => x + (b[q][i] - x) * k) : a[q] + (b[q] - a[q]) * k; return o; };

export function makeGfx(canvas, W, H) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance', alpha: false });
  R.setPixelRatio(1); R.setSize(W, H, false); R.autoClear = false; R.outputColorSpace = THREE.LinearSRGBColorSpace; R.info.autoReset = false;
  const gl = R.getContext(); gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_float_blend'); gl.getExtension('OES_texture_float_linear');
  const mkSh = n => { const rt = new THREE.WebGLRenderTarget(n, n, { magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter }); const d = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.magFilter = d.minFilter = THREE.LinearFilter; rt.depthTexture = d; return rt; };
  const shS = mkSh(3072), shD = mkSh(2048); for (const r of [shS, shD]) { R.setRenderTarget(r); R.clear(); }
  const sub = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter }); sub.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType); sub.depthTexture.magFilter = sub.depthTexture.minFilter = THREE.NearestFilter;
  const acc = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, depthBuffer: false }), hdr = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, depthBuffer: false });
  const BL = [2, 4, 8, 16, 32].map(q => new THREE.WebGLRenderTarget(Math.ceil(W / q), Math.ceil(H / q), { type: THREE.HalfFloatType, depthBuffer: false })), BU = BL.map(b => b.clone());
  const V3 = (...a) => new THREE.Vector3(...a), V4 = (...a) => a.length ? new THREE.Vector4(...a) : new THREE.Vector4(0, 0, 0, 0), M4 = () => new THREE.Matrix4(), u = v => ({ value: v }), v3n = n => Array.from({ length: n }, () => V3()), v4n = n => Array.from({ length: n }, () => V4());
  const U = { uT: u(0), uCam: u(V3()), uSunD: u(V3()), uKeyD: u(V3()), uDomD: u(V3()), uSunM: u(M4()), uDomM: u(M4()), uSunT: u(shS.depthTexture), uDomTx: u(shD.depthTexture), uPhi: u(0), uPh2: u(new THREE.Vector2()), uSunC: u(V3()), uDomT: u(V3()), uDomH: u(V3()), uAmbU: u(V3()), uAmbD: u(V3()), uEC: u(V3()), uEM: u(V3()), uEF: u(V3()), uEW: u(V3()), uEB: u(V3()), uPL: u(v4n(8)), uPC: u(v3n(8)), uAtlas: u(null), uBnc: u(V3()) };
  const scene = new THREE.Scene(); scene.matrixWorldAutoUpdate = false; const groups = {}, group = n => groups[n] ??= (() => { const g = new THREE.Group(); g.visible = false; scene.add(g); return g; })();
  // 一个角色 = 一个 rig：整身一起变形、一起换手印
  const rigs = [];
  function rig(parent, o = {}) { const root = new THREE.Group(); root.rotation.order = 'YXZ'; (typeof parent === 'string' ? group(parent) : parent).add(root); const r = { root, da: u(V4(1, 1, 1, 0)), db: u(V4(0, 0, o.h ?? 1, 0)), clay: u(V4(o.lump ?? 1, o.print ?? 1, o.freq ?? 1, o.seed ?? 0)), M: u(M4()), I: u(M4()), seed: o.seed ?? 0 }; r.boil = n => { r.clay.value.w = r.seed + n; }; r.shape = (sy = 1, bx = 0, bz = 0, tw = 0, belly = 0, sx) => { const s = sx ?? 1 / Math.sqrt(Math.max(.05, sy)); r.da.value.set(sy, s, s, tw); r.db.value.set(bx, bz, r.db.value.z, belly); }; rigs.push(r); return r; }
  const still = { M: u(M4()), I: u(M4()), da: u(V4(1, 1, 1, 0)), db: u(V4(0, 0, 1, 0)) };
  function mats(own = {}) {
    const g = own.rig || still, un = { ...U, uSeed: u(own.seed ?? 0), uGlow: u(V3()), uFade: u(1), uBase: u(1), uSt: own.st || u(V4()), uRootM: g.M, uRootI: g.I, uDa: g.da, uDb: g.db, uClay: own.clay || g.clay || u(V4(1, 1, 1, own.cs ?? 0)), uUseLoc: u(own.loc ? 1 : 0), uSss: u(V3(...(own.sss || [.075, .034, .022]))), uMap: own.map || u(null), uTg: own.tg || u(V4(1, 0, 0, 0)), uTg2: own.tg2 || u(V4()), uTg3: own.tg3 || u(V4(.8, .3, .3, 1)), uSheet: own.sheet || u(V4()) };
    const mk = (fs, o) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: fs, uniforms: un, side: THREE.DoubleSide, ...o });
    return { m: mk(FRAG), d: mk(FRAG_D, { colorWrite: false }), un };
  }
  const meshes = [];
  function add(parent, geo, own = {}) {
    const q = own.mat || mats(own), mesh = own.count ? new THREE.InstancedMesh(geo, q.m, own.count) : new THREE.Mesh(geo, q.m); mesh.frustumCulled = false; mesh.userData.q = q; mesh.un = q.un; mesh.shadow = own.shadow !== false; mesh.on = true;
    if (own.count) { mesh.iSt = new THREE.InstancedBufferAttribute(new Float32Array(own.count * 4), 4); mesh.iCo = new THREE.InstancedBufferAttribute(new Float32Array(own.count * 3), 3); for (const a of [mesh.iSt, mesh.iCo, mesh.instanceMatrix]) a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('iSt', mesh.iSt); geo.setAttribute('iCo', mesh.iCo); }
    const p = typeof parent === 'string' ? group(parent) : parent.root ? parent.root : parent; p.add(mesh); meshes.push(mesh); return mesh;
  }
  // ---- 全屏小工序 ----
  const fsS = new THREE.Scene(), fsC = new THREE.Camera(), fsM = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))); fsM.frustumCulled = false; fsS.add(fsM);
  const pass = (frag, un, opt = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: FSQ, fragmentShader: frag, uniforms: un, depthTest: false, depthWrite: false, ...opt }), run = (m, rt) => { fsM.material = m; R.setRenderTarget(rt); R.render(fsS, fsC); };
  const pAcc = pass(FRAG_ACC, { uCam: U.uCam, tC: u(sub.texture), tZ: u(sub.depthTexture), uInv: u(M4()), uBgT: u(V3()), uBgB: u(V3()), uHaze: u(new THREE.Vector2(1e4, 2e4)), uW: u(1) }, { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
  const pCp = pass(FRAG_CP, { tA: u(acc.texture) }), pBr = pass(FRAG_BR, { tA: u(null), px: u(new THREE.Vector2()), th: u(0) }), pUp = pass(FRAG_UP, { tA: u(null), tB: u(null), px: u(new THREE.Vector2()), k: u(1) });
  const pOut = pass(FRAG_OUT, { tA: u(hdr.texture), tB: u(BU[0].texture), uExp: u(1), uBl: u(.1), uVig: u(.2), uSat: u(1.05), uCon: u(.15), uFl: u(0), uFlC: u(V3()), uCA: u(0), uAsp: u(W / H), uTint: u(V3()), uRip: u(V4()) });

  const lc = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 90), cam = new THREE.PerspectiveCamera(40, W / H, .1, 600), SET = {}; cam.matrixAutoUpdate = false; cam.matrixWorldAutoUpdate = false;
  function lightCam(dir, C, rad, far = 35) { lc.left = -rad; lc.right = rad; lc.top = rad; lc.bottom = -rad; lc.near = .5; lc.far = far * 2; lc.position.set(C[0] + dir.x * far, C[1] + dir.y * far, C[2] + dir.z * far); lc.up.set(Math.abs(dir.y) > .95 ? 1 : 0, Math.abs(dir.y) > .95 ? 0 : 1, 0); lc.lookAt(C[0], C[1], C[2]); lc.updateMatrixWorld(); lc.updateProjectionMatrix(); lc.matrixWorldInverse.copy(lc.matrixWorld).invert(); return M4().multiplyMatrices(lc.projectionMatrix, lc.matrixWorldInverse); }
  const norm = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); };
  const basis = (p, t, roll = 0) => { const f = norm([t[0] - p[0], t[1] - p[1], t[2] - p[2]]); let r = norm([-f[2], 0, f[0]]); if (Math.hypot(f[0], f[2]) < 1e-4) r = [1, 0, 0]; const up = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]]; if (!roll) return { f, r, u: up }; const c = Math.cos(roll), s = Math.sin(roll); return { f, r: r.map((x, i) => x * c + up[i] * s), u: up.map((x, i) => x * c - r[i] * s) }; };
  const set3 = (U_, v) => U_.value.set(v[0], v[1], v[2]);
  function setLight(L) { set3(U.uSunC, L.sun); set3(U.uDomT, L.sky); set3(U.uDomH, L.hor); set3(U.uAmbU, L.ambU); set3(U.uAmbD, L.ambD); set3(U.uEC, L.eC); set3(U.uEM, L.eM); set3(U.uEF, L.eF); set3(U.uEW, L.eW); set3(U.uEB, L.eB); const P = pAcc.uniforms; set3(P.uBgT, L.bgT); set3(P.uBgB, L.bgB); }
  // 一个姿势。s = { show:[组], L, cam:{pos,tgt,fov,ap,focus,roll,shx,shy}, pts, center, rad, far, haze, look }
  function frame(s, spp) {
    const ss = SET[spp] ??= sampleSet(spp), L = s.L, C = s.center || [0, 1.5, 0], rad = s.rad || 8, far = s.far || 35, sd = norm(L.sunD), b1 = basis([0, 0, 0], sd), P = pAcc.uniforms; for (const g in groups) groups[g].visible = s.show.includes(g);
    scene.updateMatrixWorld(true); for (const r of rigs) { r.M.value.copy(r.root.matrixWorld); r.I.value.copy(r.M.value).invert(); }
    const all = []; const walk = o => { if (o.visible === false && !o.isMesh) return; if (o.isMesh) { if (o.on && (!o.isInstancedMesh || o.count > 0)) all.push(o); else o.visible = false; } for (const c of o.children) walk(c); }; walk(scene);
    setLight(L); set3(U.uKeyD, sd); P.uHaze.value.set(...(s.haze || [1e4, 2e4])); P.uW.value = 1 / spp; R.setRenderTarget(acc); R.setClearColor(0, 0); R.clear();
    const pts = [...L.pts, ...(s.pts || [])]; for (let i = 0; i < 8; i++) { const p = pts[i]; if (p && p.k > 0) { U.uPL.value[i].set(p.p[0], p.p[1], p.p[2], p.r); const c = col(p.c); U.uPC.value[i].set(c[0] * p.k, c[1] * p.k, c[2] * p.k); } else U.uPL.value[i].set(0, 0, 0, 0); }
    const depthOn = () => { for (const m of all) { m.visible = m.shadow; m.material = m.userData.q.d; } }, colorOn = () => { for (const m of all) { m.visible = true; m.material = m.userData.q.m; } };
    const c = s.cam, sa = L.sunA, bs = basis(c.pos, c.tgt, c.roll || 0), ap = c.ap ?? 0, fo = c.focus ?? Math.hypot(...c.pos.map((x, j) => x - c.tgt[j])), n = c.near ?? .06, fr = c.far ?? 400, hh = Math.tan(c.fov * Math.PI / 360), hw = hh * W / H, shx = (c.shx || 0) * hw, shy = (c.shy || 0) * hh;
    for (let i = 0; i < spp; i++) {
      const q = ss[i]; U.uPhi.value = f1((i * PHI) % 1); U.uPh2.value.set(f1((i * .7548776662) % 1), f1((i * .5698402909) % 1)); const sdir = norm(sd.map((x, j) => x + b1.r[j] * q.sx * sa + b1.u[j] * q.sy * sa)); set3(U.uSunD, sdir); set3(U.uDomD, q.dome);
      depthOn(); U.uSunM.value.copy(lightCam(U.uSunD.value, C, rad, far)); R.setRenderTarget(shS); R.clear(); R.render(scene, lc); U.uDomM.value.copy(lightCam(U.uDomD.value, C, rad, far)); R.setRenderTarget(shD); R.clear(); R.render(scene, lc); colorOn();
      const ox = q.lx * ap, oy = q.ly * ap, eye = c.pos.map((x, j) => x + bs.r[j] * ox + bs.u[j] * oy), jx = q.px * 2 / W * hw, jy = q.py * 2 / H * hh;
      cam.projectionMatrix.makePerspective((-hw - ox / fo + jx + shx) * n, (hw - ox / fo + jx + shx) * n, (hh - oy / fo + jy + shy) * n, (-hh - oy / fo + jy + shy) * n, n, fr); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.matrixWorld.set(bs.r[0], bs.u[0], -bs.f[0], eye[0], bs.r[1], bs.u[1], -bs.f[1], eye[1], bs.r[2], bs.u[2], -bs.f[2], eye[2], 0, 0, 0, 1); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
      R.setRenderTarget(sub); R.clear(); set3(U.uCam, eye); R.render(scene, cam); P.uInv.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); run(pAcc, acc);
    }
    for (const m of meshes) m.visible = true;
    const k = s.look || {}, lk = L.look, ex = (k.exp ?? 1) * lk[0]; run(pCp, hdr); let src = hdr.texture, w = W, h = H; BL.forEach((b, i) => { pBr.uniforms.tA.value = src; pBr.uniforms.px.value.set(1 / w, 1 / h); pBr.uniforms.th.value = i ? 0 : (k.th ?? lk[2]) / ex; run(pBr, b); src = b.texture; w = b.width; h = b.height; });
    let up = BL[4].texture; for (let i = 3; i >= 0; i--) { pUp.uniforms.tA.value = BL[i].texture; pUp.uniforms.tB.value = up; pUp.uniforms.px.value.set(1 / BL[i + 1].width, 1 / BL[i + 1].height); pUp.uniforms.k.value = .85; run(pUp, BU[i]); up = BU[i].texture; }
    const O = pOut.uniforms; O.uExp.value = ex; O.uBl.value = k.bloom ?? lk[1]; O.uVig.value = k.vig ?? lk[3]; O.uSat.value = k.sat ?? lk[4]; O.uCon.value = k.con ?? lk[5]; O.uCA.value = k.ca ?? 0; O.uFl.value = k.flash ?? 0; O.uFlC.value.set(...(k.flashC || [1, 1, 1])); O.uTint.value.set(...L.tint); O.uRip.value.set(...(k.rip || [0, 0, 0, 0])); run(pOut, null);
  }
  function project(p, c) { const b = basis(c.pos, c.tgt, c.roll || 0), d = p.map((x, i) => x - c.pos[i]), z = d[0] * b.f[0] + d[1] * b.f[1] + d[2] * b.f[2], hh = Math.tan(c.fov * Math.PI / 360), x = (d[0] * b.r[0] + d[1] * b.r[1] + d[2] * b.r[2]) / z / hh / (W / H) - (c.shx || 0), y = (d[0] * b.u[0] + d[1] * b.u[1] + d[2] * b.u[2]) / z / hh - (c.shy || 0); return [W / 2 * (1 + x), H / 2 * (1 - y), z]; }
  return { THREE, R, U, scene, group, groups, rig, add, mats, frame, project, col, basis, norm };
}
