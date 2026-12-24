// 노을 진 수도권. 외부 지도 없이 행정동 경계, 실거래, 지하철 노선으로 그린다(WebGL2)
import earcut from './earcut.js';
const HEAD = `#version 300 es
precision highp float;`;
const FOG = `uniform vec3 uE,uFogC,uSunC,uAmb,uL;uniform float uFog,uGloss;
vec3 haze(vec3 c,vec3 p){float d=distance(uE,p)*uFog;return mix(c,uFogC,1.-exp(-d*d));}`;
const VS = `${HEAD}layout(location=0)in vec2 aP;layout(location=1)in vec4 aN;layout(location=2)in float aI;
uniform mat4 uM;uniform sampler2D uA,uB;uniform float uT,uH,uSel,uFlat;out vec3 vC,vN,vP;out float vZ,vU;flat out vec3 vId;out float vTop;
void main(){vU=0.;int i=int(aI+.5);ivec2 q=ivec2(i%64,i/64);vec4 d=mix(texelFetch(uA,q,0),texelFetch(uB,q,0),uT);float hh=max(d.a*uH*uFlat,2.);float z=aN.z>0.?hh:0.;
vTop=aN.w;vZ=aN.z;vN=aN.w>.5?vec3(0.,0.,1.):vec3(aN.xy,0.);vec3 c=d.rgb;if(abs(aI-uSel)<.5)c=mix(c,vec3(1.,.93,.82),.6);vC=c;vId=vec3(mod(float(i),256.),floor(float(i)/256.),1.)/255.;vP=vec3(aP,z);gl_Position=uM*vec4(vP,1.);}`;
const FS = `${HEAD}${FOG}in vec3 vC,vN,vP;in float vZ,vU;flat in vec3 vId;in float vTop;uniform float uPick,uWin;float h1(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5);}out vec4 o;
void main(){if(uPick>.5){o=vec4(vId,1.);return;}vec3 N=normalize(vN),V=normalize(uE-vP);float df=max(dot(N,uL),0.);vec3 c=vC*(uAmb+uSunC*df);
if(vTop<.5){c*=mix(.24,1.,pow(vZ,1.35));c+=vC*smoothstep(.88,1.,vZ)*.34*uGloss;if(uWin>.01&&vId.b>.0065){vec2 g=vec2(vU*4.,vZ*26.),f=fract(g),b=step(vec2(.22,.30),f)*step(f,vec2(.78,.72));float r=h1(vec3(floor(g),vId.r*255.+vId.g*7.));c*=1.-.35*uWin*b.x*b.y;c+=mix(vec3(1.,.62,.28),vec3(1.,.86,.62),r*r)*b.x*b.y*step(.42,r)*uWin*(.35+.65*r);}}
else{vec3 H=normalize(uL+V);c+=uSunC*(pow(max(dot(N,H),0.),26.)*.30+pow(1.-max(dot(N,V),0.),3.)*.10)*uGloss;}
o=vec4(haze(c,vP),1.);}`;
const VT = `${HEAD}layout(location=0)in vec3 aV;layout(location=1)in vec3 aN;layout(location=2)in vec4 aO;
uniform mat4 uM;uniform sampler2D uA,uB,uDA,uDB;uniform float uT,uH,uK,uSel,uS,uFlat,uHD;out vec3 vC,vN,vP;out float vZ,vU;flat out vec3 vId;out float vTop;
void main(){vU=(abs(aN.x)>.5?aV.y:aV.x)+.5;int i=gl_InstanceID;ivec2 q=ivec2(i%128,i/128);vec4 d=mix(texelFetch(uA,q,0),texelFetch(uB,q,0),uT);int k=int(aO.w+.5);ivec2 e=ivec2(k%64,k/64);float base=max(mix(texelFetch(uDA,e,0),texelFetch(uDB,e,0),uT).a*uHD*uFlat,2.);
float on=step(.0001,d.a)*uK;float s=aO.z*uS*on;vec3 p=vec3(aO.xy+aV.xy*s,base+aV.z*(d.a*uH+1.5)*on);vec3 c=d.rgb;if(abs(float(i)-uSel)<.5)c=mix(c,vec3(1.9,1.34,.80),.9);
vC=c;vN=aN;vP=p;vZ=aV.z;vTop=aN.z;vId=vec3(mod(float(i),256.),floor(float(i)/256.),2.)/255.;gl_Position=on<.01?vec4(2.,2.,2.,1.):uM*vec4(p,1.);}`;
// 하늘: 해 질 녘 빛과 별
const VQ = `${HEAD}out vec2 vN;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);vN=p;gl_Position=vec4(p,.99999,1.);}`;
const FQ = `${HEAD}in vec2 vN;uniform vec3 uR,uU,uZ,uTop,uMid,uHor,uFogC,uL,uSunC;uniform vec2 uF;uniform float uOx,uOy,uStar,uTime;out vec4 o;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5);}
void main(){vec3 d=normalize(uR*(vN.x-uOx)*uF.x+uU*(vN.y-uOy)*uF.y-uZ);float e=d.z;vec3 c=mix(uHor,uMid,smoothstep(0.,.17,e));c=mix(c,uTop,smoothstep(.12,.52,e));c=mix(uFogC,c,smoothstep(-.05,.012,e));
vec3 s=normalize(vec3(uL.xy,.05));float g=max(dot(d,s),0.);c+=uSunC*(pow(g,7.)*.20+pow(g,90.)*.45)*smoothstep(-.02,.05,e);
if(uStar>.01&&e>.05){vec2 q=vec2(atan(d.y,d.x)*90.,e*150.);vec2 f=floor(q);float r=h(f);vec2 w=fract(q)-.5-(vec2(h(f+3.),h(f+7.))-.5)*.6;c+=vec3(1.,.93,.86)*step(.93,r)*exp(-dot(w,w)*70.)*uStar*(.55+.45*sin(uTime*(1.+r*2.)+r*60.))*smoothstep(.05,.3,e);}
o=vec4(c+(h(gl_FragCoord.xy)-.5)/200.,1.);}`;
// 단지의 불빛: 점 하나가 단지 하나
const VL = `${HEAD}layout(location=2)in vec4 aO;uniform mat4 uM;uniform sampler2D uDA,uDB,uA,uB;uniform float uT,uHD,uFlat,uPS,uTime,uH,uK;uniform vec3 uE;uniform float uFog;out vec3 vC;out float vA;
void main(){int i=gl_InstanceID+gl_VertexID;float r=fract(sin(float(i)*12.9898)*43758.5);int k=int(aO.w+.5);ivec2 e=ivec2(k%64,k/64);float z=max(mix(texelFetch(uDA,e,0),texelFetch(uDB,e,0),uT).a*uHD*uFlat,2.);ivec2 q=ivec2(i%128,i/128);float a=mix(texelFetch(uA,q,0),texelFetch(uB,q,0),uT).a;
vec3 p=vec3(aO.xy,z+3.+(a*uH+1.5)*uK);gl_Position=uM*vec4(p,1.);float d=distance(uE,p)*uFog;gl_PointSize=clamp(uPS*(.5+aO.z*.11)/gl_Position.w,1.5,30.);vA=step(.0001,a)*exp(-d*d)*(.35+aO.z*.055)*(.72+.28*sin(uTime*(.5+r*1.7)+r*50.));vC=mix(vec3(1.,.70,.36),r>.72?vec3(1.,.92,.80):vec3(1.,.50,.26),fract(r*7.));}`;
const FL = `${HEAD}in vec3 vC;in float vA;uniform float uLit;out vec4 o;void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.)discard;o=vec4(vC*(exp(-r*3.2)*.55+exp(-r*22.)*.9)*vA*uLit,1.);}`;
// 지하철: 빛이 노선을 따라 달린다
const VR = `${HEAD}layout(location=0)in vec2 aQ;layout(location=1)in vec4 aS;layout(location=2)in vec4 aD;layout(location=3)in vec3 aC;uniform mat4 uM;uniform sampler2D uDA,uDB;uniform float uT,uHD,uFlat,uW;uniform vec2 uV;out float vV,vU;out vec3 vC;flat out vec2 vL;
float hz(float k){int i=int(k+.5);ivec2 e=ivec2(i%64,i/64);return max(mix(texelFetch(uDA,e,0),texelFetch(uDB,e,0),uT).a*uHD*uFlat,2.)+6.;}
void main(){vec4 a=uM*vec4(aS.xy,hz(aD.x),1.),b=uM*vec4(aS.zw,hz(aD.y),1.);if(a.w<1.||b.w<1.){gl_Position=vec4(2.,2.,2.,1.);return;}vec2 n=(b.xy/b.w-a.xy/a.w)*uV;n=normalize(vec2(-n.y,n.x)+1e-6);vec4 p=mix(a,b,aQ.x);p.xy+=n*aQ.y*uW/uV*p.w*2.;vV=aQ.y;vU=aQ.x*aD.z;vL=vec2(aD.z,aD.w);vC=aC;gl_Position=p;}`;
const FR = `${HEAD}in float vV,vU;in vec3 vC;flat in vec2 vL;uniform float uTime,uRail;out vec4 o;void main(){float g=exp(-vV*vV*5.)*.34+exp(-vV*vV*70.)*.62;float t=fract((vU+vL.y*331.)/520.-uTime*.13*(vL.y>.5?1.:-1.));float tr=pow(vL.y>.5?1.-t:t,26.)*exp(-vV*vV*11.);o=vec4((vC*g+mix(vC,vec3(1.),.75)*tr*1.9)*uRail,1.);}`;
// 지금 나온 급매 자리에서 하늘로 솟는 빛기둥
const VB = `${HEAD}layout(location=0)in vec2 aQ;layout(location=1)in vec4 aB;layout(location=2)in vec2 aE;uniform mat4 uM;uniform sampler2D uDA,uDB;uniform float uT,uHD,uFlat,uW,uLen,uTime,uSelB,uFog;uniform vec2 uV;uniform vec3 uE;out vec2 vQ;out float vA;out vec3 vC;
void main(){int k=int(aB.w+.5);ivec2 e=ivec2(k%64,k/64);float b=max(mix(texelFetch(uDA,e,0),texelFetch(uDB,e,0),uT).a*uHD*uFlat,2.);float sel=abs(float(gl_InstanceID)-uSelB)<.5?1.:0.;float len=uLen*(.42+.58*aE.x)*(1.+sel*.30);vec3 P=vec3(aB.xy,b+aQ.y*len);vec4 p=uM*vec4(P,1.);p.x+=aQ.x*uW*(1.+sel*2.2)/uV.x*p.w*2.;vQ=aQ;float d=distance(uE,P)*uFog;vA=(.66+.34*sin(uTime*1.5+aB.z*6.283))*(.5+.5*aE.x)*exp(-d*d*.8)*(1.+sel*1.4);vC=mix(vec3(1.,.50,.24),vec3(1.,.80,.44),aE.x);gl_Position=p;}`;
const FB = `${HEAD}in vec2 vQ;in float vA;in vec3 vC;uniform float uBeam;out vec4 o;void main(){float x=vQ.x*vQ.x,y=1.-vQ.y;o=vec4((vC*exp(-x*5.)*.46*(1.-x)+vec3(1.,.93,.82)*exp(-x*70.)*.85)*y*y*vA*uBeam,1.);}`;
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
// 하루의 빛. top·mid·hor 하늘, fog 먼 곳, sun 햇빛, amb 그늘, lit 창문 불빛
export const SKY = {
  dawn: { top: hx('#2B2050'), mid: hx('#8A4C78'), hor: hx('#FFB38A'), fog: hx('#A8627A'), sun: [1.05, .70, .52], amb: [.44, .34, .46], l: [.62, .55, .42], lit: .55, star: .35 },
  day: { top: hx('#17407C'), mid: hx('#3F7AB4'), hor: hx('#F0AE86'), fog: hx('#8F7C9C'), sun: [1.0, .82, .62], amb: [.44, .40, .50], l: [-.55, .42, .62], lit: .22, star: 0 },
  dusk: { top: hx('#1C1038'), mid: hx('#7A2A58'), hor: hx('#FF8650'), fog: hx('#8C3650'), sun: [1.15, .62, .40], amb: [.42, .27, .40], l: [-.72, .42, .36], lit: .75, star: .4 },
  night: { top: hx('#0A0718'), mid: hx('#2B1440'), hor: hx('#7B2F55'), fog: hx('#33183F'), sun: [.62, .40, .52], amb: [.36, .25, .42], l: [-.55, .35, .60], lit: 1.15, star: 1 },
};
export const skyNow = (h = new Date().getHours() + new Date().getMinutes() / 60) => h < 5 || h >= 19.6 ? 'night' : h < 8 ? 'dawn' : h < 16 ? 'day' : 'dusk';
const LC = { '1호선': '#2F7FE0', '2호선': '#19C767', '3호선': '#FF8A2B', '4호선': '#22B8F0', '5호선': '#B07CD0', '6호선': '#D98A3C', '7호선': '#A8B52A', '8호선': '#FF3D8B', '9호선': '#D9C98F', 'GTX-A': '#C084C8', '신분당선': '#FF3B5C', '수인분당선': '#FFC23A', '경의중앙선': '#7FE0B8', '공항철도': '#2BA8F0', '경춘선': '#24C99A', '경강선': '#4F86FF', '서해선': '#A5D63A', '우이신설선': '#C6E038', '신림선': '#8AA9F0', '의정부경전철': '#FFB52E', '에버라인': '#7CCB52', '김포골드라인': '#D0A02A', '인천1호선': '#8FB8E8', '인천2호선': '#FFA24E' };

export const BLIND = { on: false };
export class Relief {
  constructor(cv, geo, D, C, rail) {
    this.cv = cv; const gl = this.gl = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('webgl');
    this.D = D; this.C = C; this.nD = D.length; this.cam = { x: 300, y: -250, d: 9200, yaw: -.32, pitch: .86, z: 1, ox: 0, oy: 0 }; this.t = 1; this.sel = -1; this.selC = -1; this.dirty = true; this.cb = {}; this.env = { ...SKY[skyNow()], rail: 0, beam: 0 }; this.nB = 0; this.selB = -1; this.time = 0; this.live = false; this.drift = 0;
    const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p, u }; };
    this.P = prog(VS, FS); this.Q = prog(VT, FS); this.K = prog(VQ, FQ); this.L = prog(VL, FL); this.R = prog(VR, FR); this.B0 = prog(VB, FB); this.vq = gl.createVertexArray(); this.build(geo); this.towers(); this.rails(rail); this.tex();
    this.resize(); this.bind(); this.ro = new ResizeObserver(() => { this.resize(); }); this.ro.observe(cv);
    this.loop = now => { if (this.dead) return; this.raf = requestAnimationFrame(this.loop); this.pace(now); this.step(now); this.tick = (this.tick || 0) + 1; this.drew = !this.wait && (this.dirty || this.live && !this.still && this.tick % (this.every || 2) === 0) && this.w > 0; if (this.drew) { this.dirty = false; this.draw(); this.cb.frame?.(); if (!this.shown) { this.shown = 1; this.first(); } } };
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; this.stop(); this.cb.lost?.(); });
  }
  build(geo) {
    const V = [], I = []; let n = 0; const push = (x, y, nx, ny, z, top, id) => { V.push(x, y, nx, ny, z, top, id); return n++; }; this.none = this.nD;
    for (const [id0, polys] of geo.p) {
      const id = id0 < 0 ? this.none : id0;
      for (const rings of polys) {
        const flat = [], holes = []; for (const r of rings) { if (flat.length) holes.push(flat.length / 2); for (const v of r) flat.push(v); }
        const b = n; for (let i = 0; i < flat.length; i += 2) push(flat[i], flat[i + 1], 0, 0, 1, 1, id); for (const k of earcut(flat, holes)) I.push(b + k);
        for (const r of rings) { const m = r.length / 2; let ar = 0; for (let i = 0; i < m; i++) { const j = (i + 1) % m; ar += r[i * 2] * r[j * 2 + 1] - r[j * 2] * r[i * 2 + 1]; } const sg = ar > 0 ? 1 : -1; for (let i = 0; i < m; i++) { const j = (i + 1) % m, x0 = r[i * 2], y0 = r[i * 2 + 1], x1 = r[j * 2], y1 = r[j * 2 + 1], L = Math.hypot(x1 - x0, y1 - y0) || 1, nx = (y1 - y0) / L * sg, ny = -(x1 - x0) / L * sg; const a = push(x0, y0, nx, ny, 0, 0, id), c = push(x1, y1, nx, ny, 0, 0, id), d = push(x1, y1, nx, ny, 1, 0, id), e = push(x0, y0, nx, ny, 1, 0, id); I.push(a, c, d, a, d, e); } }
      }
    }
    const gl = this.gl; this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao); const f = new Float32Array(V); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, f, gl.STATIC_DRAW);
    [[0, 2, 0], [1, 4, 8], [2, 1, 24]].forEach(([l, s, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, 28, o); });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(I), gl.STATIC_DRAW); this.nI = I.length; gl.bindVertexArray(null);
  }
  towers() {
    const gl = this.gl, q = [], face = (n, a, b, c, d) => { for (const p of [a, b, c, a, c, d]) q.push(...p, ...n); }, h = .5;
    face([0, 0, 1], [-h, -h, 1], [h, -h, 1], [h, h, 1], [-h, h, 1]); face([1, 0, 0], [h, -h, 0], [h, h, 0], [h, h, 1], [h, -h, 1]); face([-1, 0, 0], [-h, h, 0], [-h, -h, 0], [-h, -h, 1], [-h, h, 1]); face([0, 1, 0], [h, h, 0], [-h, h, 0], [-h, h, 1], [h, h, 1]); face([0, -1, 0], [-h, -h, 0], [h, -h, 0], [h, -h, 1], [-h, -h, 1]);
    const O = new Float32Array(this.C.length * 4), cnt = {}; this.pos = new Float32Array(this.C.length * 2);
    this.C.forEach((c, i) => { let x = c.x, y = c.y; if (c.geo !== 1) { const k = cnt[c.d] = (cnt[c.d] || 0) + 1, r = 9 * Math.sqrt(k), a = k * 2.39996; x += Math.cos(a) * r; y += Math.sin(a) * r; } this.pos[i * 2] = x; this.pos[i * 2 + 1] = y; O.set([x, y, 4.5 + Math.min(11, Math.sqrt(c.hh || 60) * .27), c.d], i * 4); });
    this.vt = gl.createVertexArray(); gl.bindVertexArray(this.vt); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(q), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    const ob = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ob); gl.bufferData(gl.ARRAY_BUFFER, O, gl.STATIC_DRAW); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(2, 1);
    this.vl = gl.createVertexArray(); gl.bindVertexArray(this.vl); gl.bindBuffer(gl.ARRAY_BUFFER, ob); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
  }
  rails(rail) {
    if (!rail) return; const gl = this.gl, near = s => { let b = 0, m = 1e18; for (const d of this.D) { const e = (d.x - s.x) ** 2 + (d.y - s.y) ** 2; if (e < m) { m = e; b = d.i; } } return b; }, dn = rail.st.map(near), F = []; let k = 0;
    for (const [a, b, l] of rail.e) { const A = rail.st[a], B = rail.st[b], L = Math.hypot(A.x - B.x, A.y - B.y); if (L > 1500) continue; F.push(A.x, A.y, B.x, B.y, dn[a], dn[b], L, (k++ * .618) % 1, ...hx(LC[rail.ln[l]] || '#FFC68A')); } this.nR = F.length / 11;
    this.vr = gl.createVertexArray(); gl.bindVertexArray(this.vr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, -1, 1, -1, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(F), gl.STATIC_DRAW); [[1, 4, 0], [2, 4, 16], [3, 3, 32]].forEach(([l, s, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, 44, o); gl.vertexAttribDivisor(l, 1); }); gl.bindVertexArray(null);
  }
  // L: [x, y, 동 번호, 세기 0~1]
  beams(L) {
    const gl = this.gl, F = new Float32Array(L.length * 6); L.forEach((b, i) => F.set([b[0], b[1], (i * .618) % 1, b[2] < 0 ? this.none : b[2], b[3], 0], i * 6)); this.nB = L.length; this.selB = -1; if (!this.vb) { this.vb = gl.createVertexArray(); this.bb = gl.createBuffer(); gl.bindVertexArray(this.vb); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, 0, 1, 0, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, this.bb); [[1, 4, 0], [2, 2, 16]].forEach(([l, s, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, 24, o); gl.vertexAttribDivisor(l, 1); }); gl.bindVertexArray(null); }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bb); gl.bufferData(gl.ARRAY_BUFFER, F, gl.DYNAMIC_DRAW); this.dirty = true;
  }
  tex() {
    const gl = this.gl, mk = (w, h) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); return t; };
    this.hD = Math.ceil((this.nD + 1) / 64); this.hC = Math.ceil(this.C.length / 128); this.dt = [mk(64, this.hD), mk(64, this.hD)]; this.ct = [mk(128, this.hC), mk(128, this.hC)]; this.curD = new Float32Array(64 * this.hD * 4); this.curC = new Float32Array(128 * this.hC * 4);
    for (let i = 0; i <= this.nD; i++) this.curD.set([.20, .10, .22, .004], i * 4);
    for (const t of this.dt) this.up(t, 64, this.hD, this.curD); for (const t of this.ct) this.up(t, 128, this.hC, this.curC);
  }
  up(t, w, h, a) { const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, t); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RGBA, gl.FLOAT, a); }
  // dong/단지별 [r,g,b,높이0~1]
  set(fD, fC, ms = 900) {
    if (this.still && ms) ms = 1;
    const e = this.ease(this.t), mix = (a, b) => { for (let i = 0; i < a.length; i++) a[i] += (b[i] - a[i]) * e; };
    if (this.nxD) { mix(this.curD, this.nxD); mix(this.curC, this.nxC); } else { this.nxD = this.curD.slice(); this.nxC = this.curC.slice(); }
    for (let i = 0; i < this.nD; i++) this.nxD.set(fD(i), i * 4); if (fC) for (let i = 0; i < this.C.length; i++) this.nxC.set(fC(i), i * 4);
    this.up(this.dt[0], 64, this.hD, this.curD); this.up(this.dt[1], 64, this.hD, this.nxD); this.up(this.ct[0], 128, this.hC, this.curC); this.up(this.ct[1], 128, this.hC, this.nxC); this.t = ms ? 0 : 1; this.ms = ms; this.lin = ms < 300; this.dirty = true;
  }
  pace(now) { // 버벅이면 그림을 성기게 그려 움직임을 지키고, 그래도 느리면 바뀔 때만 그린다. 여유가 생기면 되돌린다
    const g = now - (this.pv || now), q = this.ql || 1, set = v => { this.ql = v; this.an = -30; this.ag = 0; this.sl = 0; this.w = 0; this.resize(); }; this.pv = now; if (g <= 0) return;
    if (g > 170 && this.drew) { if ((this.sl = (this.sl || 0) + 1) > 4) { this.sl = 0; if (q > .5) set(.5); else if (!this.still) { this.still = true; this.dirty = true; this.cb.still?.(); } } } else if (g < 90) this.sl = 0;
    if (g > 400) { this.an = -30; this.ag = 0; return; } if ((this.an = (this.an ?? -60) + 1) < 0) return; this.ag = this.ag ? this.ag * .94 + g * .06 : g;
    if (this.an > 45 && this.ag > 35 && q > .5) set(Math.max(.5, q * .78)); else if (this.an > 400 && this.ag < 19 && q < 1 && (this.rz || 0) < 3) { this.rz = (this.rz || 0) + 1; set(Math.min(1, q / .78)); }
  }
  ease(t) { return this.lin ? t : 1 - (1 - t) ** 3; }
  sky(e, ms = 900) { if (this.still) ms = 1; this.sk = { a: { ...this.env }, b: { ...this.env, ...e }, k: 0, ms }; }
  step(now) {
    const dt = Math.min(220, now - (this.last || now)); this.last = now; this.time += dt / 1000;
    if (this.t < 1) { this.t = Math.min(1, this.t + dt / (this.ms || 1)); this.dirty = true; }
    if (this.sk) { const s = this.sk; s.k = Math.min(1, s.k + dt / s.ms); for (const q in s.b) this.env[q] = Array.isArray(s.b[q]) ? s.b[q].map((v, i) => (s.a[q]?.[i] ?? v) + (v - (s.a[q]?.[i] ?? v)) * s.k) : (s.a[q] ?? s.b[q]) + (s.b[q] - (s.a[q] ?? s.b[q])) * s.k; if (s.k >= 1) this.sk = null; this.dirty = true; }
    if (this.fly) { const f = this.fly; f.k = Math.min(1, f.k + dt / f.ms); const e = f.k < .5 ? 4 * f.k ** 3 : 1 - (2 - 2 * f.k) ** 3 / 2; for (const q in f.b) this.cam[q] = q === 'd' ? Math.exp(Math.log(f.a.d) + (Math.log(f.b.d) - Math.log(f.a.d)) * e) * (1 + (f.arc || 0) * Math.sin(Math.PI * e)) : f.a[q] + (f.b[q] - f.a[q]) * e; if (f.k >= 1) { this.fly = null; f.end?.(); this.cb.idle?.(); } this.dirty = true; }
    else if (this.still) { this.sway = null; this.drift = 0; } else if (this.drift) { this.cam.yaw += this.drift * dt; this.dirty = true; } else if (this.sway) { this.swt = (this.swt || 0) + dt / 1000; this.cam.yaw = this.sway[0] + Math.sin(this.swt * .16) * this.sway[1]; this.dirty = true; }
    if (this.vel) { this.cam.x += this.vel[0] * dt; this.cam.y += this.vel[1] * dt; const d = Math.exp(-dt / 160); this.vel[0] *= d; this.vel[1] *= d; if (Math.hypot(...this.vel) < this.cam.d * 2e-6) { this.vel = null; this.cb.idle?.(); } this.dirty = true; }
  }
  to(b, ms = 900, o = {}) { if (this.still) ms = 1; this.vel = null; this.sway = null; this.drift = 0; this.fly = { a: { ...this.cam }, b, k: 0, ms, ...o }; }
  start() { if (!this.raf && !this.dead && !this.lost) { this.last = 0; this.pv = 0; this.dirty = true; this.raf = requestAnimationFrame(this.loop); } }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  first() { const gl = this.gl, s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), on = () => { this.wait = 0; if (this.black()) { BLIND.on = true; this.cb.blind?.(); return; } this.dirty = true; requestAnimationFrame(() => this.cv.classList.add('on')); }; gl.flush(); if (!s) { on(); return; } this.wait = 1; const w = () => { if (this.dead || this.lost) return; if (gl.clientWaitSync(s, 0, 0) === gl.TIMEOUT_EXPIRED) { setTimeout(w, 50); return; } gl.deleteSync(s); on(); }; w(); } // 첫 장이 정말 그려진 뒤에 도시를 보인다. 그동안은 더 그리라고 시키지 않는다
  // 3D 를 켤 수는 있는데 온통 검게만 나오는 기기가 있다. 다섯 곳을 읽어 모두 검으면 그림 없이 쓴다
  black() { const gl = this.gl, c = this.cv, b = new Uint8Array(4); this.draw(); let k = 0; for (const [x, y] of [[.5, .5], [.5, .92], [.15, .3], [.85, .3], [.5, .08]]) { gl.readPixels(c.width * x | 0, c.height * y | 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); k += b[0] + b[1] + b[2]; } return !k && !gl.isContextLost(); }
  resize() { const r = Math.min(2, devicePixelRatio || 1) * (this.ql || 1), w = this.cv.clientWidth, h = this.cv.clientHeight; if (!w || w === this.w && h === this.h) { this.dirty = true; return; } this.w = w; this.h = h; this.cv.width = w * r; this.cv.height = h * r; this.dirty = true; }
  mat() {
    const c = this.cam, T = this.tn = Math.tan(.36), f = 1 / T, a = this.w / this.h, N = c.d * .05, F = c.d * 7, P = new Float32Array([f / a, 0, 0, 0, 0, f, 0, 0, -c.ox, -c.oy, (F + N) / (N - F), -1, 0, 0, 2 * F * N / (N - F), 0]);
    const cp = Math.cos(c.pitch), sp = Math.sin(c.pitch), cy = Math.cos(c.yaw), sy = Math.sin(c.yaw); // 화면 오른쪽 r, 위 u, 앞 z
    const r = [cy, sy, 0], z = [sy * sp, -cy * sp, cp], u = [z[1] * r[2] - z[2] * r[1], z[2] * r[0] - z[0] * r[2], z[0] * r[1] - z[1] * r[0]], e = [c.x + z[0] * c.d, c.y + z[1] * c.d, z[2] * c.d], dt = v => -(v[0] * e[0] + v[1] * e[1] + v[2] * e[2]); this.B = { r, u, z, e, T };
    return this.M = mul(P, new Float32Array([r[0], u[0], z[0], 0, r[1], u[1], z[1], 0, r[2], u[2], z[2], 0, dt(r), dt(u), dt(z), 1]));
  }
  scales() { const d = this.cam.d, k = Math.max(0, Math.min(1, (3300 - d) / 1300)) * (this.noTow ? 0 : 1), z = this.cam.z; return { k, flat: 1 - k * .93, H: Math.min(1500, Math.max(120, d * .17)) * z, hc: Math.min(420, Math.max(40, d * .16)) * z, s: Math.max(.8, Math.min(2.2, d / 900)) }; }
  heightAt(i) { const s = this.scales(), e = this.ease(this.t), a = this.curD[i * 4 + 3], b = this.nxD ? this.nxD[i * 4 + 3] : a; return Math.max((a + (b - a) * e) * s.H * s.flat, 2); }
  cHeight(i) { const s = this.scales(), e = this.ease(this.t), a = this.curC[i * 4 + 3], b = this.nxC ? this.nxC[i * 4 + 3] : a, h = a + (b - a) * e; return this.heightAt(this.C[i].d) + (h * s.hc + 3) * s.k; }
  project(x, y, z = 0) { const m = this.M, w = m[3] * x + m[7] * y + m[11] * z + m[15]; if (w <= 0) return null; return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w * .5 * this.w + this.w / 2, this.h / 2 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * .5 * this.h]; }
  unproject(px, py) { const c = this.cam, t = Math.tan(.36), nx = (px / this.w * 2 - 1 - c.ox) * t * this.w / this.h, ny = (1 - py / this.h * 2 - c.oy) * t, cp = Math.cos(c.pitch), sp = Math.sin(c.pitch), cy = Math.cos(c.yaw), sy = Math.sin(c.yaw), r = [cy, sy, 0], z = [sy * sp, -cy * sp, cp], u = [z[1] * r[2] - z[2] * r[1], z[2] * r[0] - z[0] * r[2], z[0] * r[1] - z[1] * r[0]], d = [0, 1, 2].map(i => r[i] * nx + u[i] * ny - z[i]), e = [c.x + z[0] * c.d, c.y + z[1] * c.d, z[2] * c.d]; if (d[2] >= -.02) return null; const k = -e[2] / d[2]; return [e[0] + d[0] * k, e[1] + d[1] * k]; }
  draw(pick) {
    const gl = this.gl, s = this.scales(), T = this.ease(this.t), E = this.env; this.mat(); const B = this.B; if (!pick) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.cv.width, this.cv.height); gl.clearColor(...E.fog, 1); }
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true); const L = Math.hypot(...E.l), sun = E.l.map(v => v / L), fog = .23 / this.cam.d;
    const tx = (u, t, i) => { if (u == null) return; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u, i); }, lit = p => { gl.uniform3fv(p.u.uE, B.e); gl.uniform3fv(p.u.uFogC, E.fog); gl.uniform3fv(p.u.uSunC, E.sun); gl.uniform3fv(p.u.uAmb, E.amb); gl.uniform3fv(p.u.uL, sun); gl.uniform1f(p.u.uFog, fog); gl.uniform1f(p.u.uGloss, this.cam.z > .3 ? 1 : .25); gl.uniform1f(p.u.uWin, 0); };
    let p;
    if (!pick) { p = this.K; gl.useProgram(p.p); gl.bindVertexArray(this.vq); gl.depthMask(false); gl.uniform3fv(p.u.uR, B.r); gl.uniform3fv(p.u.uU, B.u); gl.uniform3fv(p.u.uZ, B.z); gl.uniform2f(p.u.uF, B.T * this.w / this.h, B.T); gl.uniform1f(p.u.uOy, this.cam.oy); gl.uniform1f(p.u.uOx, this.cam.ox); gl.uniform3fv(p.u.uTop, E.top); gl.uniform3fv(p.u.uMid, E.mid); gl.uniform3fv(p.u.uHor, E.hor); gl.uniform3fv(p.u.uFogC, E.fog); gl.uniform3fv(p.u.uL, sun); gl.uniform3fv(p.u.uSunC, E.sun); gl.uniform1f(p.u.uStar, E.star); gl.uniform1f(p.u.uTime, this.time); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true); }
    p = this.P; gl.useProgram(p.p); gl.uniformMatrix4fv(p.u.uM, false, this.M); lit(p); tx(p.u.uA, this.dt[0], 0); tx(p.u.uB, this.dt[1], 1); gl.uniform1f(p.u.uT, T); gl.uniform1f(p.u.uH, s.H); gl.uniform1f(p.u.uFlat, s.flat); gl.uniform1f(p.u.uSel, pick ? -9 : this.sel); gl.uniform1f(p.u.uPick, pick ? 1 : 0); gl.bindVertexArray(this.vao); gl.drawElements(gl.TRIANGLES, this.nI, gl.UNSIGNED_INT, 0);
    if (s.k > .01) { p = this.Q; gl.useProgram(p.p); gl.uniformMatrix4fv(p.u.uM, false, this.M); lit(p); gl.uniform1f(p.u.uWin, Math.max(0, Math.min(1, (1500 - this.cam.d) / 700)) * E.lit * (this.cam.z > .3 ? .75 : 0)); tx(p.u.uA, this.ct[0], 0); tx(p.u.uB, this.ct[1], 1); tx(p.u.uDA, this.dt[0], 2); tx(p.u.uDB, this.dt[1], 3); gl.uniform1f(p.u.uT, T); gl.uniform1f(p.u.uH, s.hc); gl.uniform1f(p.u.uHD, s.H); gl.uniform1f(p.u.uFlat, s.flat); gl.uniform1f(p.u.uK, s.k); gl.uniform1f(p.u.uS, s.s); gl.uniform1f(p.u.uSel, pick ? -9 : this.selC); gl.uniform1f(p.u.uPick, pick ? 1 : 0); gl.bindVertexArray(this.vt); gl.drawArraysInstanced(gl.TRIANGLES, 0, 30, this.C.length); }
    if (pick) return; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); const px = this.cv.width / this.w;
    if (E.lit > .02) { p = this.L; gl.useProgram(p.p); gl.uniformMatrix4fv(p.u.uM, false, this.M); tx(p.u.uDA, this.dt[0], 0); tx(p.u.uDB, this.dt[1], 1); tx(p.u.uA, this.ct[0], 2); tx(p.u.uB, this.ct[1], 3); gl.uniform1f(p.u.uT, T); gl.uniform1f(p.u.uHD, s.H); gl.uniform1f(p.u.uFlat, s.flat); gl.uniform1f(p.u.uH, s.hc); gl.uniform1f(p.u.uK, s.k); gl.uniform1f(p.u.uPS, this.cam.d * 3.6 * px); gl.uniform1f(p.u.uTime, this.time); gl.uniform3fv(p.u.uE, B.e); gl.uniform1f(p.u.uFog, fog); gl.uniform1f(p.u.uLit, E.lit * (1 - s.k * .55) * (this.cam.z > .3 ? 1 : .35)); gl.bindVertexArray(this.vl); gl.drawArrays(gl.POINTS, 0, this.C.length); }
    if (E.beam > .02 && this.nB) { p = this.B0; gl.useProgram(p.p); gl.uniformMatrix4fv(p.u.uM, false, this.M); tx(p.u.uDA, this.dt[0], 0); tx(p.u.uDB, this.dt[1], 1); gl.uniform1f(p.u.uT, T); gl.uniform1f(p.u.uHD, s.H); gl.uniform1f(p.u.uFlat, s.flat); gl.uniform1f(p.u.uW, 5.2 * px); gl.uniform2f(p.u.uV, this.cv.width, this.cv.height); gl.uniform1f(p.u.uLen, this.cam.d * .24 * Math.max(.15, this.cam.z)); gl.uniform1f(p.u.uTime, this.time); gl.uniform1f(p.u.uSelB, this.selB); gl.uniform3fv(p.u.uE, B.e); gl.uniform1f(p.u.uFog, fog); gl.uniform1f(p.u.uBeam, E.beam); gl.bindVertexArray(this.vb); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.nB); }
    if (E.rail > .02 && this.nR) { gl.disable(gl.DEPTH_TEST); p = this.R; gl.useProgram(p.p); gl.uniformMatrix4fv(p.u.uM, false, this.M); tx(p.u.uDA, this.dt[0], 0); tx(p.u.uDB, this.dt[1], 1); gl.uniform1f(p.u.uT, T); gl.uniform1f(p.u.uHD, s.H); gl.uniform1f(p.u.uFlat, s.flat); gl.uniform1f(p.u.uW, 5.5 * px); gl.uniform2f(p.u.uV, this.cv.width, this.cv.height); gl.uniform1f(p.u.uTime, this.time); gl.uniform1f(p.u.uRail, E.rail); gl.bindVertexArray(this.vr); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.nR); }
    gl.disable(gl.BLEND); gl.depthMask(true);
  }
  pick(px, py) {
    const gl = this.gl, w = Math.ceil(this.w / 2), h = Math.ceil(this.h / 2); if (!this.fb || this.fw !== w || this.fh !== h) { this.fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, r); const z = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, z); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z); this.fw = w; this.fh = h; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 1); this.draw(true); const R = 7, b = new Uint8Array(R * R * 4); gl.readPixels(Math.max(0, Math.round(px / 2) - 3), Math.max(0, Math.round((this.h - py) / 2) - 3), R, R, gl.RGBA, gl.UNSIGNED_BYTE, b); gl.bindFramebuffer(gl.FRAMEBUFFER, null); this.dirty = true;
    const at = k => ({ t: b[k + 2], i: b[k] + b[k + 1] * 256 }); const mid = at((3 * R + 3) * 4); if (mid.t === 2) return mid; for (let k = 0; k < b.length; k += 4) if (b[k + 2] === 2) return at(k); return mid.t === 1 && mid.i < this.nD ? mid : null;
  }
  bind() {
    const el = this.cv, ps = new Map(); let st = null, moved = 0, t0 = 0, lastTap = 0; const c = this.cam; const zoomAt = (px, py, k) => { const a = this.unproject(px, py); c.d = Math.max(260, Math.min(15000, c.d * k)); this.mat(); const b = this.unproject(px, py); if (a && b) { c.x += a[0] - b[0]; c.y += a[1] - b[1]; } this.lim(); this.dirty = true; };
    const xy = e => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    el.addEventListener('pointerdown', e => { if (this.mute) return; el.setPointerCapture(e.pointerId); ps.set(e.pointerId, xy(e)); this.vel = null; this.fly = null; this.drift = 0; this.sway = null; if (ps.size === 1) { moved = 0; t0 = e.timeStamp; } st = null; });
    el.addEventListener('pointermove', e => {
      if (!ps.has(e.pointerId)) return; const a = ps.get(e.pointerId), p = xy(e);
      if (ps.size === 1) { moved += Math.hypot(p[0] - a[0], p[1] - a[1]); if (e.buttons === 2 || e.shiftKey) { c.yaw += (p[0] - a[0]) * .006; c.pitch = Math.max(0, Math.min(1.2, c.pitch - (p[1] - a[1]) * .005)); } else { const w0 = this.unproject(...a), w1 = this.unproject(...p); if (w0 && w1) { const dx = w0[0] - w1[0], dy = w0[1] - w1[1]; c.x += dx; c.y += dy; const dt = Math.max(8, e.timeStamp - (this.lt || e.timeStamp - 16)); this.vv = [dx / dt, dy / dt]; this.lt = e.timeStamp; } } this.lim(); this.dirty = true; ps.set(e.pointerId, p); }
      else if (ps.size === 2) { ps.set(e.pointerId, p); const [q, r] = [...ps.values()], d = Math.hypot(q[0] - r[0], q[1] - r[1]), g = Math.atan2(r[1] - q[1], r[0] - q[0]), m = [(q[0] + r[0]) / 2, (q[1] + r[1]) / 2]; if (st) { zoomAt(m[0], m[1], st.d / d); let dg = g - st.g; if (dg > 3) dg -= 6.283; if (dg < -3) dg += 6.283; c.yaw += dg; const vy = m[1] - st.m[1]; if (Math.abs(st.d - d) < 3 && Math.abs(dg) < .02) c.pitch = Math.max(0, Math.min(1.2, c.pitch - vy * .006)); else { const w0 = this.unproject(...st.m), w1 = this.unproject(...m); if (w0 && w1) { c.x += w0[0] - w1[0]; c.y += w0[1] - w1[1]; } } moved += 20; this.dirty = true; } st = { d, g, m }; }
    });
    const end = e => { if (!ps.has(e.pointerId)) return; const p = ps.get(e.pointerId); ps.delete(e.pointerId); st = null; if (ps.size) return; if (moved < 9 && e.type === 'pointerup' && e.timeStamp - t0 < 500) { if (e.timeStamp - lastTap < 280) { const w = this.unproject(...p); if (w) this.to({ x: w[0], y: w[1], d: Math.max(260, c.d * .45) }, 420); lastTap = 0; } else { lastTap = e.timeStamp; const hit = this.pick(...p); this.cb.pick?.(hit); } } else if (this.vv && e.timeStamp - this.lt < 60) { this.vel = this.vv; } else this.cb.idle?.(); this.vv = null; this.lt = 0; };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('wheel', e => { if (this.mute) return; e.preventDefault(); this.vel = null; const p = xy(e); zoomAt(p[0], p[1], Math.exp(e.deltaY * .0012)); clearTimeout(this.wt); this.wt = setTimeout(() => this.cb.idle?.(), 160); }, { passive: false });
  }
  lim() { const c = this.cam; c.x = Math.max(-6500, Math.min(7000, c.x)); c.y = Math.max(-6500, Math.min(6500, c.y)); }
  destroy() { this.dead = true; this.stop(); this.ro.disconnect(); }
}
// 색 단계: 밤의 자두색 → 장미 → 노을 → 금빛 (밝기가 한 방향으로만 커진다)
const RAMP = ['#3A1B40', '#6A2452', '#A83255', '#E8563F', '#FF9A48', '#FFE2A6'].map(hx);
export const ramp = t => { t = Math.max(0, Math.min(1, t)) * (RAMP.length - 1); const i = Math.min(RAMP.length - 2, Math.floor(t)), f = t - i; return RAMP[i].map((a, k) => a + (RAMP[i + 1][k] - a) * f); };
const mix3 = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
export const diverge = (v, m) => { const k = Math.min(1, Math.abs(v) / m), mid = [.44, .36, .46]; return mix3(mid, v > 0 ? [1, .36, .42] : [.30, .62, 1], k); };
export const rgb = c => `rgb(${c.map(x => Math.round(x * 255)).join(',')})`;
