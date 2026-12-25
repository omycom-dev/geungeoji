// 낮의 수도권을 그리는 셰이더들. 1칸 = 10m. 색 계산은 빛의 세기(선형)로 하고 마지막에 화면 색으로 바꾼다
export const X0 = -7168, Y0 = -7168, SZ = 16384;
const HEAD = `#version 300 es
precision highp float;precision highp int;precision highp sampler2DShadow;`;
const LIN = `vec3 lin(vec3 c){return pow(c,vec3(2.2));}`;
const NOISE = `float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}`;
// 해, 하늘빛, 안개, 그림자, 화면 색
// 그림자 견주기를 그림 장치가 못 하는 기기(SH1)에서는 깊이를 꺼내 직접 견준다
const LIGHT = `
#ifdef SH1
uniform highp sampler2D uSh;
float shc(vec3 q){vec2 n=vec2(textureSize(uSh,0)),u=q.xy*n-.5,f=fract(u);ivec2 i=ivec2(floor(u)),m=ivec2(n)-1,z=ivec2(0);vec4 d=vec4(texelFetch(uSh,clamp(i,z,m),0).r,texelFetch(uSh,clamp(i+ivec2(1,0),z,m),0).r,texelFetch(uSh,clamp(i+ivec2(0,1),z,m),0).r,texelFetch(uSh,clamp(i+ivec2(1,1),z,m),0).r),s=step(vec4(q.z),d);return mix(mix(s.x,s.y,f.x),mix(s.z,s.w,f.x),f.y);}
#else
uniform sampler2DShadow uSh;
float shc(vec3 q){return texture(uSh,q);}
#endif
uniform vec3 uE,uL,uSun,uAmb,uGnd,uHz,uTop,uTn;uniform vec2 uFog;uniform float uNt;uniform mat4 uSM;uniform vec2 uShK;
vec3 haze(vec3 c,vec3 p){vec3 v=p-uE;float d=length(v),x=max(0.,d-uFog.y)*uFog.x,f=1.-exp(-x*sqrt(x));float s=pow(max(dot(v/d,uL),0.),5.);return mix(c,uHz+uSun*.06*s,f*.97);}
vec3 tone(vec3 c){c=max(c*uTn.x,0.);vec3 k=.64+.36*(1.-exp(-(c-.64)/.36));c=mix(c,k,step(.64,c));c=pow(c,vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),uTn.y);float y=dot(c,vec3(.299,.587,.114));return clamp(mix(vec3(y),c,uTn.z),0.,1.);}
float shd(vec3 p,float nl){if(uShK.x<.01)return 1.;vec3 s=(uSM*vec4(p,1.)).xyz*.5+.5;vec2 e=min(s.xy,1.-s.xy);float k=smoothstep(.0,.06,min(e.x,e.y));if(k<=0.||s.z>.999)return 1.;float b=uShK.y*(1.+2.2*(1.-nl)),x=1.05/float(textureSize(uSh,0).x);
float t=shc(vec3(s.xy+x*vec2(-.95,-.35),s.z-b))+shc(vec3(s.xy+x*vec2(.35,-.95),s.z-b))+shc(vec3(s.xy+x*vec2(.95,.35),s.z-b))+shc(vec3(s.xy+x*vec2(-.35,.95),s.z-b));return mix(1.,t*.25,uShK.x*k);}
${NOISE}`;
// 땅 높이: 성긴 전체 판 위에 둘레의 자세한 판을 덮는다
const HGT = `uniform sampler2D uH0,uH1;uniform vec3 uW1;uniform float uEx;
float hgt(vec2 p){float a=textureLod(uH0,((p-vec2(${X0}.,${Y0}.))/16.+.5)/1024.,0.).r;vec2 d=abs(p-uW1.xy);float k=1.-smoothstep(uW1.z*.84,uW1.z*.96,max(d.x,d.y));if(k>0.)a=mix(a,textureLod(uH1,(p/4.+.5)/1024.,0.).r,k);return a;}`;

// ---------------------------------------------------------------- 땅
export const LAND = [`${HEAD}${HGT}layout(location=0)in vec2 aG;uniform mat4 uM;uniform vec3 uC;out vec3 vP;
void main(){vec2 p=uC.xy+aG*uC.z;vP=vec3(p,hgt(p)*uEx);gl_Position=uM*vec4(vP,1.);}`,
`${HEAD}${LIGHT}${HGT}in vec3 vP;uniform sampler2D uG0,uG1,uG2,uB;uniform vec4 uF0,uF1,uF2,uRel;uniform vec3 uBg;out vec4 o;
float ed(vec2 a){vec2 e=min(a,1.-a);return smoothstep(.004,.06,min(e.x,e.y));}
void main(){vec2 p=vP.xy,b=(p-uF0.xy)*uF0.z+.5,a=(p-uF1.xy)*uF1.z+.5,m=(p-uF2.xy)*uF2.z+.5,t=(p-vec2(${X0}.,${Y0}.))/${SZ}.;
vec4 c=vec4(texture(uB,vec2(t.x,1.-t.y)).rgb,1.);{float y=dot(c.rgb,vec3(.2126,.7152,.0722));c.rgb=mix(mix(vec3(y),c.rgb,uBg.x),vec3(1.),uBg.z)*uBg.y;}vec4 c2=texture(uG2,m),c1=texture(uG1,a),c0=texture(uG0,b);c=mix(c,c2,uF2.w*ed(m));c=mix(c,c1,uF1.w*ed(a));c=mix(c,c0,uF0.w*ed(b));
{float fw=length(fwidth(p));if(fw<4.){float gk=smoothstep(.015,.10,(c.g-max(c.r,c.b))/(dot(c.rgb,vec3(.333))+.015))*c.a;if(gk>.01){vec2 l=uL.xy*.34;float a0=1.-smoothstep(1.,4.,fw),a1=1.-smoothstep(.30,1.3,fw),a2=1.-smoothstep(.08,.40,fw);float n=(vn(p*.30+l)-vn(p*.30-l))*.55*a0+(vn(p*.92+l)-vn(p*.92-l)+(vn(p*.92+7.)-.5)*.35)*.62*a1+(vn(p*2.6+l)-vn(p*2.6-l))*.42*a2;c.rgb*=1.+clamp(n,-.45,.55)*gk;}}}
{float fw=length(fwidth(p)),g1=1.-smoothstep(.03,.16,fw),g2=1.-smoothstep(.006,.035,fw);if(g1>0.)c.rgb*=1.+c.a*((vn(p*4.3)-.5)*.17*g1+(vn(p*17.)-.5)*.17*g1+(vn(p*63.)-.5)*.26*g2);}
float e=uRel.y;vec2 g=vec2(hgt(p+vec2(e,0.))-hgt(p-vec2(e,0.)),hgt(p+vec2(0.,e))-hgt(p-vec2(0.,e)))/(2.*e)*uRel.z;vec3 N=normalize(vec3(-g,1.));float nl=max(dot(N,uL),0.)/max(uL.z,.05);
vec3 col=c.rgb*mix(1.,clamp(nl,.30,1.55),uRel.x);float s=shd(vec3(p,vP.z),1.);vec3 am=uAmb/(uAmb+uSun*max(uL.z,.05));col*=mix(am*1.15,vec3(1.),s);
float w=1.-c.a;if(w>.004){vec3 V=normalize(uE-vP);vec2 q=p*uRel.w;float fq=length(fwidth(q)),k1=1.-smoothstep(.25,1.1,fq),k2=1.-smoothstep(.05,.24,fq);vec2 n=vec2(vn(q)-vn(q+vec2(.9,.2)),vn(q*1.7+9.)-vn(q*1.7+vec2(9.1,9.8)))*.075*k1+vec2(vn(q*5.)-.5,vn(q*5.+3.)-.5)*.045*k2;vec3 W=normalize(vec3(n,1.));float fr=.03+.75*pow(1.-max(dot(W,V),0.),4.);vec3 R=reflect(-V,W);vec3 sk=mix(uHz,uTop,smoothstep(.0,.55,R.z));vec3 wc=mix(c.rgb*(.92+.10*vn(q*.35)),sk*.94,clamp(fr*1.15,0.,.66));wc+=uSun*pow(max(dot(R,uL),0.),160.)*.5;wc*=mix(.80,1.,s);col=mix(col,wc,min(1.,w*1.08));}
vec2 q=abs(t-.5);col=haze(col,vP);col=mix(col,uHz,smoothstep(.484,.4995,max(q.x,q.y)));o=vec4(tone(col),1.);}`];

// ---------------------------------------------------------------- 건물 벽: 한 면이 한 조각
const CX = `uniform sampler2D uCx;vec4 cxc(float a){int c=int(a+.5);return c>0?texelFetch(uCx,ivec2((c-1)%128,(c-1)/128),0):vec4(0.);}`;
const V_WALL = `${HEAD}${CX}layout(location=0)in vec4 aE;layout(location=1)in vec2 aZ;layout(location=2)in vec4 aT;layout(location=3)in vec2 aC;uniform mat4 uM;uniform vec2 uO;uniform float uEx,uGrow,uOnly;
out vec3 vP;out vec2 vU;flat out vec3 vN;flat out vec4 vT;flat out vec4 vD;flat out vec4 vK;
void main(){float s=float(gl_VertexID&1),t=float(gl_VertexID>>1);vec2 a=uO+aE.xy*.01,b=uO+aE.zw*.01,d=b-a;float L=max(length(d),1e-4);vN=vec3(d.y,-d.x,0.)/L;float h=aZ.y*.01*uGrow,z=t>.5?h:(aT.x>7.5&&aT.x<8.5?aC.y*.01*uGrow:-.45);vP=vec3(mix(a,b,s),aZ.x*.01*uEx+z);vU=vec2(s*L*10.,z*10.);vT=aT;vD=vec4(L*10.,h*10.,mod(aC.y,16384.),step(16384.,aC.y));vK=cxc(aC.x);gl_Position=uM*vec4(vP,1.);if(uOnly>.5&&vK.a<.95)gl_Position=vec4(2.,2.,2.,1.);}`;
export const WALL = [V_WALL, `${HEAD}${LIGHT}${LIN}in vec3 vP;in vec2 vU;flat in vec3 vN;flat in vec4 vT;flat in vec4 vD;flat in vec4 vK;uniform sampler2D uNum;uniform vec4 uFl;out vec4 o;
float pu(float x,float a,float b,float w){return smoothstep(a-w,a+w,x)-smoothstep(b-w,b+w,x);}
vec3 pick(float r,vec3 a,vec3 b,vec3 c,vec3 d,vec3 e){return r<.26?a:r<.50?b:r<.72?c:r<.88?d:e;}
void main(){vec3 N=normalize(vN),V=normalize(uE-vP);float ty=vT.x,sd=vT.z/255.,L=vD.x,H=vD.y;vec2 u=vU;float px=max(fwidth(u.x),fwidth(u.y))+1e-4;float top=H-(H>9.?1.1:.3),fn=max(vT.y,1.),fh=top/fn,f=u.y/fh,fi=floor(f),fy=fract(f);
float kd=1.-smoothstep(.5,1.7,px),so=dot(N.xy,vec2(.18,-.98)),gl=0.,r1=fract(sd*7.31),r2=fract(sd*13.7),r3=fract(sd*29.3),cell=.5;vec3 w,g=lin(vec3(.36,.45,.52)),em=vec3(0.);
if(ty<.5){ // 아파트. 앞(남쪽)은 발코니 띠, 뒤는 작은 창, 옆은 색띠와 동 번호
 float ag=vT.w;w=ag<.5?mix(lin(vec3(.925,.900,.840)),lin(vec3(.880,.885,.870)),step(.5,r1)):ag<1.5?mix(lin(vec3(.940,.930,.905)),lin(vec3(.905,.885,.845)),step(.55,r1)):mix(lin(vec3(.950,.950,.940)),lin(vec3(.875,.880,.885)),step(.6,r1));
 vec3 ac=pick(r2,lin(vec3(.42,.49,.58)),lin(vec3(.66,.55,.45)),lin(vec3(.45,.47,.49)),lin(vec3(.70,.64,.55)),lin(vec3(.40,.53,.50)));
 if(L>15.){float n=max(2.,floor(L/3.7+.5)),bw=L/n,bx=u.x/bw,bi=floor(bx),fx=fract(bx),wy=px/fh,wx=px/bw,fr=smoothstep(-.05,.15,so),cr=step(.5,fract((bi+2.)*.25)*4.-2.5);
  float wf=pu(fx,.05,.95,wx)*pu(fy,.24,.86,wy),wb=pu(fx,mix(.24,.34,cr),mix(.76,.66,cr),wx)*pu(fy,mix(.34,.42,cr),mix(.80,.72,cr),wy);float wn=mix(mix(.20,wb,kd),mix(.50,wf,kd),fr);
  cell=h1(vec2(bi+sd*97.,fi));vec3 gg=g*(.62+.70*cell);gg=mix(gg,lin(vec3(.83,.82,.78)),step(.78,cell)*.6);gg=mix(g*1.12,gg,kd);w*=1.-.16*kd*fr*pu(fy,.86,1.02,wy)+.05*kd*fr*pu(fy,.0,.10,wy);if(ag>1.5)w=mix(w,ac*1.25,cr*(1.-fr*.45)*.75);else w=mix(w,ac*1.25,cr*.35*(1.-fr));float kn=1.-smoothstep(.025,.10,px);if(kn>.01){float x0=mix(mix(.24,.34,cr),.05,step(.5,fr)),x1=1.-x0,y0=mix(mix(.34,.42,cr),.24,step(.5,fr)),y1=mix(mix(.80,.72,cr),.86,step(.5,fr));vec2 q=vec2((fx-x0)/(x1-x0),(fy-y0)/(y1-y0));float ww=(x1-x0)*bw,wh=(y1-y0)*fh;float bd=min(min(q.x,1.-q.x)*ww,min(q.y,1.-q.y)*wh);float fm=(1.-smoothstep(.055,.055+px,abs(bd-.03)))*step(0.,bd);float ml=1.-smoothstep(.03,.03+px,abs(q.x-.5)*ww);if(fr>.5)ml=max(ml,1.-smoothstep(.03,.03+px,abs(abs(q.x-.5)-.25)*ww));float cu=step(.55,cell)*smoothstep(.0,.02,q.y)*step(abs(q.x-mix(.16,.84,step(.8,cell))),.16);gg=mix(gg,lin(vec3(.86,.84,.79)),cu*.55*kn);gg*=1.-.35*kn*smoothstep(.75,1.,q.y);float rl=fr*(1.-smoothstep(.02,.02+px,abs(q.y-.40)*wh))+fr*.35*step(q.y,.40);gg=mix(gg,lin(vec3(.72,.76,.79)),clamp(rl,0.,1.)*.55*kn);gg=mix(gg,lin(vec3(.90,.90,.89)),max(fm,ml)*kn);w*=1.-.14*kn*(1.-smoothstep(.0,.05,fy))-.05*kn*vn(u*vec2(1.6,.5)+sd*40.);if(fr<.5&&cell>.80){vec2 a=vec2((fx-.80)*bw,(fy-.16)*fh);float ac=step(abs(a.x),.42)*step(abs(a.y),.33);w=mix(w,lin(vec3(.86,.86,.85))*(.8+.2*step(length(a),.24)),ac*kn);}}
  w=mix(w,gg,wn);gl=wn*(1.-kn*.2);}
 else{float x=u.x/L,dg=vD.z>=1000.?4.:vD.z>=100.?3.:vD.z>=10.?2.:1.,ch=clamp(L*.24,1.8,3.4),wd=ch*.62*dg,nb=vD.w*step(.5,vD.z)*step(14.,H);vec2 q=vec2(u.x-(L-wd)*.5,u.y-(top-ch*1.75));float st=pu(x,.36,.64,px/L*.8)*(1.-nb*step(-ch*.35,q.y)*step(q.y,ch*1.35));w=mix(w,ac*1.15,st*(ag<.5?.40:.70)*step(6.,H)*smoothstep(3.2,5.6,L));float wn=pu(x,.08,.20,px/L)*pu(fy,.36,.78,px/fh)*step(9.,L);wn=mix(.03,wn,kd)*.85;w=mix(w,g,wn);gl=wn;cell=h1(vec2(sd*50.,fi));
  if(nb>.5){if(q.x>0.&&q.x<wd&&q.y>0.&&q.y<ch){float ix=floor(q.x/(ch*.62)),dv=pow(10.,dg-1.-ix),dd=mod(floor(vD.z/dv+.001),10.);vec2 uv=vec2((dd+fract(q.x/(ch*.62)))/10.,1.-q.y/ch);float m=texture(uNum,uv).r;w=mix(w,lin(vec3(.20,.25,.34)),smoothstep(.35,.65,m)*.92);}}}
 float bs=1.-smoothstep(3.0-px,3.2+px,u.y);w=mix(w,lin(vec3(.56,.53,.50))*(.85+.3*r3),bs*(H>12.?.85:0.));w*=1.-.06*smoothstep(top-px,top+px,u.y);}
else if(ty>1.5&&ty<2.5||ty>6.5&&ty<8.5){ // 상가, 사무실
 float cw=max(step(.42,r1)*step(22.,H),step(110.,H));if(cw>.5){vec3 t=mix(lin(vec3(.42,.53,.61)),lin(vec3(.37,.49,.51)),r2);float m=pu(fract(u.x/1.6),.07,1.02,px/1.6)*pu(fy,.10,1.02,px/fh);cell=h1(vec2(floor(u.x/1.6)+sd*31.,fi));w=mix(t*.62,mix(t,t*(.76+.48*cell),kd),mix(.86,m,kd));gl=mix(.8,m,kd);}
 else{w=pick(r2,lin(vec3(.83,.80,.74)),lin(vec3(.75,.74,.72)),lin(vec3(.88,.87,.85)),lin(vec3(.70,.62,.55)),lin(vec3(.62,.62,.63)));float bw=L/max(1.,floor(L/3.1+.5));float wn=pu(fract(u.x/bw),.13,.87,px/bw)*pu(fy,.30,.80,px/fh);wn=mix(.36,wn,kd);cell=mix(.5,h1(vec2(floor(u.x/bw)+sd*31.,fi)),kd);w=mix(w,g*(.75+.6*cell),wn);gl=wn;if(u.y<4.&&H>8.){float s=pu(fract(u.x/5.),.05,.95,px/5.)*step(.4,u.y)*step(u.y,3.1),z=h1(vec2(floor(u.x/5.),sd*50.));w=mix(w,mix(g*.8,pick(z,lin(vec3(.80,.52,.40)),lin(vec3(.42,.56,.66)),lin(vec3(.90,.88,.84)),lin(vec3(.52,.62,.50)),lin(vec3(.85,.74,.45))),step(.55,z)*step(2.4,u.y)),s*.75*kd);}}}
else if(ty>2.5&&ty<3.5){w=r1<.5?lin(vec3(.82,.84,.85)):r1<.8?lin(vec3(.70,.76,.81)):lin(vec3(.78,.76,.71));w*=1.-.10*kd*step(.5,fract(u.x/1.2));gl=pu(u.y/H,.72,.84,px/H)*step(6.,H)*.6;w=mix(w,g,gl);}
else if(ty>3.5&&ty<4.5){w=mix(lin(vec3(.88,.84,.76)),lin(vec3(.80,.68,.60)),step(.62,r1));float bw=L/max(1.,floor(L/3.+.5));float wn=mix(.38,pu(fract(u.x/bw),.08,.92,px/bw)*pu(fy,.32,.84,px/fh),kd);cell=h1(vec2(floor(u.x/bw)+sd*9.,fi));w=mix(w,g*1.1,wn);gl=wn;}
else if(ty>8.5){w=lin(vec3(.80,.80,.78));}
else{ // 주택, 빌라: 벽돌과 돌, 타일
 w=ty>5.5?pick(r1,lin(vec3(.84,.81,.75)),lin(vec3(.76,.75,.73)),lin(vec3(.69,.54,.46)),lin(vec3(.90,.89,.86)),lin(vec3(.62,.58,.54))):pick(r1,lin(vec3(.68,.51,.43)),lin(vec3(.83,.79,.72)),lin(vec3(.75,.62,.53)),lin(vec3(.78,.77,.75)),lin(vec3(.90,.89,.86)));w*=.92+.16*r3;
 float bw=L/max(1.,floor(L/3.4+.5));float wn=mix(.20,pu(fract(u.x/bw),.25,.75,px/bw)*pu(fy,.34,.78,px/fh),kd);cell=h1(vec2(floor(u.x/bw)+sd*17.,fi));w=mix(w,g*(.7+.5*cell),wn);gl=wn;}
float ka=vK.a>.95?.12:vK.a;if(ka>0.)w=mix(w,vK.rgb*(.50+.75*dot(w,vec3(.33))/.62),ka*(gl>.5?.62:1.));
float nl=max(dot(N,uL),0.),s=nl>0.?shd(vP+N*.06,nl):0.;float ao=mix(.58,1.,smoothstep(-1.,min(H*.55,20.),u.y));vec3 am=mix(uGnd,uAmb,.68)*ao;w*=.90;vec3 c=w*(uSun*nl*s*1.05+am)*mix(.80,1.,smoothstep(0.,4.5,u.y));
float fr=pow(1.-abs(dot(N,V)),3.);vec3 R=reflect(-V,N);vec3 sk=mix(uHz*.95,uTop,smoothstep(.0,.6,R.z));c=mix(c,sk*.92,gl*(.13+.55*fr)*(ty>1.5&&ty<2.5?1.35:.85));c+=uSun*gl*pow(max(dot(R,uL),0.),60.)*.30*s;
if(vK.a>.95&&uFl.w>0.&&(uFl.z<.5||abs(vD.z-uFl.z)<.5)){float b=smoothstep(uFl.x-px,uFl.x+px,u.y)*(1.-smoothstep(uFl.y-px,uFl.y+px,u.y));c=mix(c,vec3(1.35,.42,.07)*(.85+.35*gl),b*uFl.w);}
if(uNt>.01){float on=mix(.30,step(ty<.5?.52:.66,fract(cell*7.7+sd)),kd);vec3 lp=mix(vec3(1.,.66,.33),vec3(.92,.90,.80),step(.6,fract(cell*3.1)));c+=lp*gl*on*uNt*(ty>2.5&&ty<3.5?.2:.62);}
o=vec4(tone(haze(c,vP)),1.);}`];
// 옥상
const V_ROOF = `${HEAD}${CX}layout(location=0)in vec2 aP;layout(location=1)in vec2 aZ;layout(location=2)in vec4 aT;layout(location=3)in vec4 aR;layout(location=4)in float aC;uniform mat4 uM;uniform vec2 uO;uniform float uEx,uGrow,uOnly;out vec3 vP;flat out vec4 vT;out vec3 vR;flat out vec4 vK;
void main(){vP=vec3(uO+aP*.01,aZ.x*.01*uEx+aZ.y*.01*uGrow);vT=aT;vR=aR.rgb;vK=cxc(aC);gl_Position=uM*vec4(vP,1.);if(uOnly>.5&&vK.a<.95)gl_Position=vec4(2.,2.,2.,1.);}`;
const TOP = `vec3 top(float ty,float sd,vec3 vR){float r=fract(sd*17.3);vec3 s2=lin(vR)*1.1;if(ty<.5)return mix(r<.46?lin(vec3(.66,.67,.67)):r<.64?lin(vec3(.57,.63,.58)):lin(vec3(.71,.70,.67)),s2,.34);if(ty>8.5)return lin(vec3(.76,.76,.74));if(ty>1.5&&ty<4.5||ty>7.5)return mix(lin(vec3(.74,.74,.73)),s2,.70);return mix(r<.20?lin(vec3(.51,.60,.53)):r<.56?lin(vec3(.68,.68,.67)):r<.80?lin(vec3(.60,.60,.60)):r<.90?lin(vec3(.58,.50,.45)):lin(vec3(.59,.63,.67)),s2,.36);}`;
export const ROOF = [V_ROOF, `${HEAD}${LIGHT}${LIN}${TOP}in vec3 vP;flat in vec4 vT;in vec3 vR;flat in vec4 vK;out vec4 o;
void main(){vec3 c=top(vT.x,vT.z/255.,vR);float n=vn(vP.xy*6.)*.12+vn(vP.xy*23.)*.08;c*=.90+n;if(vK.a>0.)c=mix(c,vK.rgb*1.05,vK.a>.95?.40:min(.80,vK.a*1.4));float s=shd(vP+vec3(0.,0.,.05),1.);c*=uSun*uL.z*s+uAmb*.95;o=vec4(tone(haze(c,vP)),1.);}`];
const F_NONE = `${HEAD}out vec4 o;void main(){o=vec4(1.);}`;
export const GHOST = [V_WALL, `${HEAD}uniform vec4 uRC;out vec4 o;void main(){o=uRC;}`], GHOSTR = [V_ROOF, GHOST[1]];
export const SWALL = [V_WALL, F_NONE], SROOF = [V_ROOF, F_NONE];

// ---------------------------------------------------------------- 나무
const V_TREE = `${HEAD}${HGT}layout(location=0)in vec4 aP;uniform mat4 uM;uniform vec2 uO;uniform vec3 uR,uU,uNr;uniform float uS;out vec2 vQ;out vec3 vP;flat out float vS;
void main(){vec2 q=vec2(float(gl_VertexID&1)*2.-1.,float(gl_VertexID>>1)*2.-1.);vec2 g=uO+aP.xy*.01;float r=aP.z*.01*uS;if(uNr.z>0.)r*=smoothstep(uNr.z*.6,uNr.z,distance(uNr.xy,g));float z=hgt(g)*uEx+r*1.05;vP=vec3(g,z)+uR*q.x*r+uU*q.y*r*1.12;vQ=q;vS=aP.w;gl_Position=uM*vec4(vP,1.);}`;
export const TREE = [V_TREE, `${HEAD}${LIGHT}in vec2 vQ;in vec3 vP;flat in float vS;uniform vec3 uR,uU,uZ;out vec4 o;
void main(){float a=atan(vQ.y,vQ.x),r=length(vQ),fw=length(fwidth(vQ)),fa=1.-smoothstep(.06,.17,fw),fi=1.-smoothstep(.014,.06,fw),fz=1.-smoothstep(.004,.018,fw),k=.86+.09*sin(a*5.+vS)+.05*sin(a*9.+vS*2.),f2=.5,f3=.5,f4=.5;vec2 q=vQ*vec2(1.,1.2)+vS;
if(fa>0.)k+=fa*(vn(q*6.)-.5)*.20;if(fi>0.){f2=vn(q*17.);f3=vn(q*44.);k+=fi*((f2-.5)*.20+(f3-.5)*.14);}if(fz>0.){f4=vn(q*112.);k+=fz*(f4-.5)*.09;}if(r>k)discard;float z=sqrt(max(0.,1.-r*r/(k*k)));vec3 N=normalize(uR*vQ.x+uU*vQ.y+uZ*z);float h=fract(vS*.137),l=vn(vQ*3.2+vS)*.6+vn(vQ*7.+vS)*.45;
if(fa>0.){vec2 b=(vec2(vn(q*9.),vn(q*9.+31.))-.5)*1.5*fa;if(fi>0.)b+=(vec2(vn(q*27.),vn(q*27.+31.))-.5)*1.7*fi;N=normalize(N+uR*b.x+uU*b.y);l=mix(l,l*.55+f2*.42+f3*.36,fi)+fz*(f4-.5)*.55;}vec3 c=mix(vec3(.052,.086,.041),vec3(.115,.139,.061),h)*(.66+l);float nl=max(dot(N,uL)*.78+.22,0.),s=shd(vP+uZ*.1,1.);c*=uSun*nl*mix(.30,1.,s)*1.7+uAmb*(.50+.50*N.z)*1.1;o=vec4(tone(haze(c,vP)),1.);}`];
export const STREE = [V_TREE, `${HEAD}in vec2 vQ;in vec3 vP;flat in float vS;out vec4 o;void main(){if(dot(vQ,vQ)>.74)discard;o=vec4(1.);}`];

// ---------------------------------------------------------------- 하늘
export const SKYP = [`${HEAD}out vec2 vN;void main(){vN=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(vN,.99999,1.);}`,
`${HEAD}${LIGHT}in vec2 vN;uniform vec3 uR,uU,uZ,uMid;uniform vec4 uF;uniform float uCl;out vec4 o;
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec2(7.1,3.7);a*=.5;}return s;}
void main(){vec3 d=normalize(uR*(vN.x-uF.z)*uF.x+uU*(vN.y-uF.w)*uF.y-uZ);float e=d.z;vec3 c=mix(uHz,uMid,smoothstep(0.,.15,e));c=mix(c,uTop,smoothstep(.09,.60,e));float g=max(dot(d,uL),0.);c+=uSun*(pow(g,9.)*.06+pow(g,380.)*1.2);
if(uCl>.01&&e>.012){vec2 q=d.xy/(e+.085)*1.15;float n=fb(q*1.3+3.),m=smoothstep(.50,.78,n);float t=fb(q*1.3+3.+uL.xy*.18);vec3 k=mix(vec3(.74,.79,.86),vec3(1.04,1.03,1.02),clamp(.55+(n-t)*3.2,0.,1.))*(1.-uNt*.86);c=mix(c,k,m*uCl*smoothstep(.012,.10,e)*.92);}
if(uNt>.3&&e>.05){vec2 q=d.xy/(e+.4)*90.;float z=h1(floor(q));c+=vec3(.9,.95,1.)*step(.994,z)*(1.-smoothstep(.0,.32,length(fract(q)-.5)))*uNt*.6*smoothstep(.05,.4,e);}
o=vec4(tone(c)+(h1(gl_FragCoord.xy)-.5)/255.,1.);}`];

// ---------------------------------------------------------------- 땅 그림(위에서 내려다본 바탕): 사진, 풀밭, 값 색, 물, 길
const ORTHO = `uniform vec3 uV;vec4 pos(vec2 p){return vec4((p-uV.xy)*uV.z,0.,1.);}`;
// 가까이서는 10m 사진의 흐릿함 대신, 사진에서 읽은 '풀인지 포장인지'로 결을 다시 만든다
const MAT = `vec3 mat(vec3 c,vec2 p){float y=dot(c,vec3(.2126,.7152,.0722)),n=vn(p*1.25)*.55+vn(p*3.9)*.30+vn(p*11.)*.15,g=(c.g-max(c.r,c.b*.97)*.955)/(y+.02),k=smoothstep(-.02,.10,g+(n-.5)*.20);vec3 gr=mix(vec3(.105,.150,.055),vec3(.225,.265,.120),n)*(.72+y*1.5),pv=mix(vec3(.330,.325,.310),vec3(.455,.450,.430),n)*(.62+y*1.15);float so=smoothstep(.10,.24,(c.r-c.b)/(y+.02))*(1.-k);pv=mix(pv,vec3(.42,.345,.255)*(.6+y*1.3),so*.6);return mix(mix(pv,gr,k),c*1.05,.28);}`;
export const SAT = [`${HEAD}${ORTHO}uniform vec4 uQ;out vec2 vT;out vec2 vP;void main(){vec2 q=vec2(float(gl_VertexID&1),float(gl_VertexID>>1));vT=vec2(q.x,1.-q.y);vP=uQ.xy+q*uQ.zw;gl_Position=pos(vP);}`,
`${HEAD}${NOISE}${MAT}in vec2 vT;in vec2 vP;uniform sampler2D uS;uniform vec4 uGr;out vec4 o;void main(){vec3 c=texture(uS,vT).rgb;if(uGr.w>.01)c=mix(c,mat(c,vP),uGr.w);float y=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(y),c,uGr.x);c=mix(c,vec3(1.),uGr.z)*uGr.y;o=vec4(c,1.);}`];
export const POLY = [`${HEAD}${ORTHO}layout(location=0)in vec2 aP;layout(location=1)in float aT;uniform vec2 uO;out vec2 vP;flat out float vT;void main(){vec2 p=uO+aP*.01;vP=p;vT=aT;gl_Position=pos(p);}`,
`${HEAD}${NOISE}${LIN}${MAT}in vec2 vP;flat in float vT;uniform sampler2D uS;uniform vec3 uSq;uniform vec4 uGr;uniform float uAl,uPass;out vec4 o;
void main(){float rp=fract(vT),t=floor(vT);if(uPass>.5){if(t>1.5)discard;o=vec4(lin(vec3(.345,.480,.495)),uAl);return;}if(t<1.5)discard;vec3 c;float a=uAl,n=vn(vP*2.2)*.6+vn(vP*9.)*.4;
if(t<2.5){c=mix(lin(vec3(.47,.56,.36)),lin(vec3(.60,.65,.44)),n);}else if(t<3.5){c=mix(lin(vec3(.25,.36,.21)),lin(vec3(.38,.47,.28)),n);}else if(t<4.5){c=rp<.42?mix(lin(vec3(.42,.56,.38)),lin(vec3(.50,.62,.42)),step(.5,fract(vP.x*.22+vP.y*.05))):rp<.62?lin(vec3(.78,.70,.58))*(.94+.1*n):rp<.82?lin(vec3(.47,.60,.56)):lin(vec3(.45,.57,.66));}else if(t<5.5)c=mix(lin(vec3(.50,.63,.35)),lin(vec3(.58,.68,.42)),n);
else if(t<6.5)c=mix(lin(vec3(.82,.75,.63)),lin(vec3(.76,.71,.62)),n);else if(t<8.5){vec2 q=(vP-uSq.xy)*uSq.z;vec3 s=texture(uS,vec2(q.x,1.-q.y)).rgb;c=mat(s,vP);if(t<7.5){float y=dot(c,vec3(.33));c=mix(c,c*1.18+.02,.7);}else{c=mix(c,lin(vec3(.72,.72,.71))*(.92+.16*n),.45);a*=.75;}}else if(t<9.5){c=mix(lin(vec3(.735,.675,.590)),lin(vec3(.665,.610,.525)),n);a*=.72;}else if(t<10.5)c=lin(vec3(.78,.68,.54));else if(t<11.5)c=lin(vec3(.70,.42,.34));else if(t<12.5){c=mix(lin(vec3(.52,.60,.40)),lin(vec3(.62,.64,.50)),n);a*=.7;}else c=lin(vec3(.86,.80,.68));
float y=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(y),c,uGr.x);c=mix(c,vec3(1.),uGr.z)*uGr.y;o=vec4(c,a);}`];
export const SEG = [`${HEAD}${ORTHO}layout(location=0)in vec4 aS;layout(location=1)in vec2 aK;uniform vec2 uO;uniform vec4 uW;out vec3 vQ;flat out vec4 vK;out vec2 vP;
void main(){vec2 a=uO+aS.xy*.01,b=uO+aS.zw*.01,d=b-a;float L=length(d);d=L>1e-5?d/L:vec2(1.,0.);vec2 n=vec2(-d.y,d.x);float c=mod(aK.x,128.),br=step(128.,aK.x);float hw=max(aK.y*.005*uW.x+uW.y,uW.z*.5),r=hw+uW.z*1.2;float s=float(gl_VertexID&1)*2.-1.,t=float(gl_VertexID>>1);vec2 p=mix(a-d*r,b+d*r,t)+n*s*r;vQ=vec3(s*r,mix(-r,L+r,t),L);vK=vec4(c,hw,br,min(1.,(aK.y*.01*uW.x+uW.y*2.)/uW.z));vP=p;gl_Position=pos(p);}`,
`${HEAD}${NOISE}${LIN}in vec3 vQ;flat in vec4 vK;in vec2 vP;uniform vec4 uW,uRC;uniform float uKind,uNt;out vec4 o;
void main(){float y=vQ.y-clamp(vQ.y,0.,vQ.z),d=length(vec2(vQ.x,y)),px=uW.z,k=vK.x;if(uKind>2.5){float q=clamp(1.-d/vK.y,0.,1.);o=vec4(uRC.rgb,q*q*uRC.a);return;} // 건물 밑동 그늘
float a=1.-smoothstep(vK.y-px*.6,vK.y+px*.6,d);a*=vK.w;if(a<.003)discard;
if(uKind>1.5){o=vec4(uRC.rgb,a*uRC.a);return;} // 한 가지 색 선
if(uKind>.5){if(k>7.5)discard;vec3 c=lin(vec3(.83,.82,.79));if(vK.z>.5)c=lin(vec3(.76,.77,.78));o=vec4(c,a*uRC.a);return;} // 길 가장자리, 보도
vec3 c;if(k>8.5){c=lin(vec3(.52,.48,.45));}else if(k>7.5){c=lin(vec3(.80,.76,.68));a*=.85;}else{c=k<3.5?lin(vec3(.515,.525,.545)):k<5.5?lin(vec3(.555,.562,.575)):lin(vec3(.635,.635,.630));c*=.95+.10*vn(vP*5.);
 if(k<5.5){float lw=1.-smoothstep(.0,px*.9+.012,abs(abs(vQ.x)-vK.y+.05)-.012);c=mix(c,vec3(.75),lw*.6*smoothstep(.12,.03,px));float ln=.33,x=abs(fract(vQ.x/ln)-.5)*ln,ds=step(.5,fract(vQ.y/1.1));c=mix(c,vec3(.82),(1.-smoothstep(.010,.010+px*.8,abs(x-ln*.5)))*ds*.6*smoothstep(.09,.02,px)*step(.5,vK.y));float cy=1.-smoothstep(.012,.012+px*.8,abs(vQ.x));c=mix(c,lin(vec3(.90,.72,.25)),cy*.75*smoothstep(.12,.03,px)*step(.38,vK.y));}
 if(uNt>.01&&k<6.5){float l=exp(-d*d/(vK.y*vK.y)*1.2);c+=vec3(1.,.62,.28)*l*uNt*(k<5.5?3.2:1.5);}}
o=vec4(c,a*uRC.a);}`];
export const PRINT = [`${HEAD}${ORTHO}${CX}layout(location=0)in vec2 aP;layout(location=2)in vec4 aT;layout(location=3)in vec4 aR;layout(location=4)in float aC;uniform vec2 uO;flat out vec4 vT;out vec3 vR;flat out vec4 vK;void main(){vT=aT;vR=aR.rgb;vK=cxc(aC);gl_Position=pos(uO+aP*.01);}`,
`${HEAD}${LIN}${TOP}flat in vec4 vT;in vec3 vR;flat in vec4 vK;uniform vec4 uGr;uniform float uAl;out vec4 o;void main(){vec3 c=top(vT.x,vT.z/255.,vR)*.86;if(vK.a>0.)c=mix(c,vK.rgb,min(vK.a,1.)*.92);o=vec4(c*uGr.y*.85,uAl);}`];
export const DONG = [`${HEAD}${ORTHO}layout(location=0)in vec2 aP;layout(location=1)in float aI;uniform sampler2D uD0,uD1;uniform float uT;flat out vec4 vC;void main(){int i=int(aI+.5);ivec2 q=ivec2(i%64,i/64);vC=mix(texelFetch(uD0,q,0),texelFetch(uD1,q,0),uT);gl_Position=pos(aP);}`,
`${HEAD}${LIN}flat in vec4 vC;uniform float uAl;out vec4 o;void main(){if(vC.a<.003)discard;o=vec4(lin(vC.rgb),vC.a*uAl);}`];

// ---------------------------------------------------------------- 위치점: 경매 마름모, 무순위 네모, 담은 매물 동그라미
export const PIN = [`${HEAD}layout(location=0)in vec4 aP;layout(location=1)in vec2 aK;uniform mat4 uM;uniform float uPx,uEx,uSelB;out vec2 vK;void main(){gl_Position=uM*vec4(aP.xy,aP.z*uEx+aP.w,1.);gl_Position.z-=.0006*gl_Position.w;float s=abs(float(gl_VertexID)-uSelB)<.5?1.:0.;vK=aK;gl_PointSize=uPx*(aK.y+s*7.);}`,
`${HEAD}in vec2 vK;out vec4 o;void main(){vec2 p=gl_PointCoord*2.-1.;float k=vK.x,d=k<.5?(abs(p.x)+abs(p.y))/1.16:k<1.5?max(abs(p.x),abs(p.y))*1.14:length(p);float w=fwidth(d);float a=1.-smoothstep(.80-w,.80+w,d),sh=(1.-smoothstep(.66,1.,d))*.30;vec3 c=k<.5?vec3(.902,.267,.094):k<1.5?vec3(.420,.247,.651):vec3(.043,.522,.494);c=mix(c,vec3(1.),smoothstep(.56-w,.56+w,d));if(a+sh<.01)discard;o=vec4(mix(vec3(.05,.08,.14),c,a),max(a,sh));}`];
