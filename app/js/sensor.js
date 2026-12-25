// 휴대폰으로 재기: 어느 쪽을 보고 있는지, 카메라, 소리 크기. 모두 기기 안에서만 쓰고 소리는 녹음하지 않는다
const RD = Math.PI / 180, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const DECL = -8.9; // 나침반 북쪽은 수도권에서 진짜 북쪽보다 서쪽으로 8.9도쯤 돌아가 있다(WMM2025)

// ---- 자세: 화면이 보는 쪽(f), 화면 위쪽(u), 오른쪽(r)을 동·북·위 좌표로
export function pose(al, be, ga, ang = 0) {
  const a = al * RD, b = be * RD, g = ga * RD, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cg = Math.cos(g), sg = Math.sin(g);
  const X = [ca * cg - sa * sb * sg, cg * sa + ca * sb * sg, -cb * sg], Y = [-cb * sa, ca * cb, sb], Z = [ca * sg + cg * sa * sb, sa * sg - ca * cg * sb, cb * cg]; // 기기의 오른쪽, 위쪽, 화면 앞쪽
  const c = Math.cos(ang * RD), s = Math.sin(ang * RD), mix = (p, q) => X.map((x, i) => x * p + Y[i] * q); return { f: Z.map(v => -v), u: mix(s, c), r: mix(c, -s) };
}
export const headOf = p => { const v = Math.abs(p.f[2]) < .82 ? p.f : p.f[2] < 0 ? p.u : p.u.map(x => -x); return (Math.atan2(v[0], v[1]) / RD + 360) % 360; }; // 눕혀 들면 휴대폰 윗변이 보는 쪽
export function watchPose(cb) {
  let P = null, abs = false, last = 0, off = null, seen = 0; const ang = () => screen.orientation?.angle ?? window.orientation ?? 0;
  const put = (al, be, ga, real) => { if (al == null || be == null) return; seen = performance.now(); const q = pose(al, be, ga, ang()); if (!P) P = q; else { const k = Math.min(1, .05 + Math.hypot(...q.f.map((v, i) => v - P.f[i])) * 2.4); const f = unit(P.f.map((v, i) => v + (q.f[i] - v) * k)), u0 = P.u.map((v, i) => v + (q.u[i] - v) * k), r = unit(cross(f, u0)); P = { f, r, u: cross(r, f) }; } P.real = real; const now = performance.now(); if (now - last > 14) { last = now; cb(P); } };
  const h1 = e => { if (e.alpha == null) return; abs = true; put(e.alpha, e.beta, e.gamma, true); }, h2 = e => { if (abs) return; if (e.webkitCompassHeading != null) { if (off == null || Math.abs(e.beta) < 55) off = 360 - e.webkitCompassHeading - e.alpha; put(e.alpha + off, e.beta, e.gamma, e.webkitCompassAccuracy >= 0); } else if (e.absolute) put(e.alpha, e.beta, e.gamma, true); else put(e.alpha, e.beta, e.gamma, false); };
  window.addEventListener('deviceorientationabsolute', h1); window.addEventListener('deviceorientation', h2); return { stop() { window.removeEventListener('deviceorientationabsolute', h1); window.removeEventListener('deviceorientation', h2); }, alive: () => performance.now() - seen < 1500 && seen > 0 };
}
// 아이폰은 단추를 누른 순간에 허락을 받아야 한다
export const refused = e => (e?.name === 'NotAllowedError' && !window.claude?.use) || e?.message === 'denied'; // 사람이 허락하지 않은 것. 클로드 안에서 열면 허락과 관계없이 못 쓰는 화면이 많다
export async function askPose() { const D = window.DeviceOrientationEvent; if (!D?.requestPermission) return true; try { return await D.requestPermission() === 'granted'; } catch { return false; } }
// 방향(방위 az, 높이 el)이 화면 어디에 놓이나. F: 화면 가운데에서 1라디안이 몇 화소인지(원근)
export function place(P, az, el, W, H, F) { const a = az * RD, e = el * RD, c = Math.cos(e), d = [Math.sin(a) * c, Math.cos(a) * c, Math.sin(e)], z = dot(d, P.f); if (z < .06) return null; return [W / 2 + F * dot(d, P.r) / z, H / 2 - F * dot(d, P.u) / z, z]; }

// ---- 카메라
export async function openCam(v) {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('none'); const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
  v.srcObject = s; v.muted = true; v.playsInline = true; await v.play().catch(() => {}); return () => { s.getTracks().forEach(t => t.stop()); v.srcObject = null; };
}
let fv = 0; export const longFov = () => fv ||= (g => g > 40 && g < 110 ? g : 67)(window.GG?.fov?.()); // 렌즈가 긴 쪽으로 보는 각도. 앱은 휴대폰에 물어보고, 웹은 보통 값을 쓴다
export function focal(v, W, H) { const vw = v.videoWidth || 1080, vh = v.videoHeight || 1920, k = Math.max(W / vw, H / vh); return Math.max(vw, vh) * k / 2 / Math.tan(longFov() * RD / 2); }
// 화면에 보이는 만큼만 사진으로. draw 를 주면 그 위에 덧그린다
export function shot(v, W, H, draw, max = 1600) { const vw = v.videoWidth, vh = v.videoHeight, k = Math.max(W / vw, H / vh), sw = W / k, sh = H / k, m = Math.min(2.2, max / Math.max(W, H)), c = document.createElement('canvas'); c.width = Math.round(W * m); c.height = Math.round(H * m); const g = c.getContext('2d'); g.drawImage(v, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, c.width, c.height); if (draw) { g.scale(m, m); draw(g); } return c; }

// ---- 소리 크기. 사람 귀에 맞춘 A 가중치로 125ms마다 잰다
// 안드로이드 호환 규격은 90dB에서 16비트 값의 제곱평균이 2500이 되게 하라고 정한다. 앱은 그 값으로 바꾸고, 웹은 마이크마다 달라 어림이다
export async function openMic(cb) {
  if (window.GG?.mic) { return new Promise((ok, no) => { let on = false; window.onDb = (d, p) => { if (!on) { on = true; ok(() => { window.onDb = null; window.GG.mic(false); }); } cb(d, p); }; window.onMicNo = why => { window.onDb = null; if (on) cb(null, why); else no(new Error(why || 'denied')); }; /* 재다가 앱을 나가거나 마이크가 막히면 null 과 까닭으로 알린다 */ window.GG.mic(true); }); }
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('none'); const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }), A = new (window.AudioContext || window.webkitAudioContext)(); await A.resume?.();
  const src = A.createMediaStreamSource(s), an = A.createAnalyser(), fs = A.sampleRate; an.fftSize = Math.min(16384, 2 ** Math.round(Math.log2(fs / 8))); an.smoothingTimeConstant = 0; let node = src; for (const [b, a] of aWeight(fs)) { const f = A.createIIRFilter(b, a); node.connect(f); node = f; } node.connect(an);
  const buf = new Float32Array(an.fftSize), t = setInterval(() => { an.getFloatTimeDomainData(buf); let q = 0, pk = 0; for (const x of buf) { q += x * x; pk = Math.max(pk, Math.abs(x)); } const d = 10 * Math.log10(q / buf.length + 1e-12) + 100; cb(Math.max(15, d), 20 * Math.log10(pk + 1e-6) + 100); }, 125);
  return () => { clearInterval(t); s.getTracks().forEach(x => x.stop()); A.close(); };
}
// IEC 61672 A 가중치를 세 단의 디지털 필터로(쌍일차 변환). 1kHz에서 0dB가 되게 맞춘다
export function aWeight(fs) {
  const w = f => 2 * Math.PI * f, k = 2 * fs, bi = (B, A) => { const z = P => { const [c, b, a] = P; return [a * k * k + b * k + c, 2 * c - 2 * a * k * k, a * k * k - b * k + c]; }, n = z(B), d = z(A); return [n.map(x => x / d[0]), d.map(x => x / d[0])]; }; // [s0, s1, s2]
  const p1 = w(20.598997), p2 = w(107.65265), p3 = w(737.86223), p4 = w(12194.217), S = [bi([0, 0, 1], [p1 * p1, 2 * p1, 1]), bi([0, 0, 1], [p2 * p3, p2 + p3, 1]), bi([p4 * p4, 0, 0], [p4 * p4, 2 * p4, 1])];
  const g = gainAt(S, fs, 1000); S[0][0] = S[0][0].map(x => x / g); return S;
}
export function gainAt(S, fs, f) { let G = 1; const o = 2 * Math.PI * f / fs; for (const [b, a] of S) { const e = c => { let x = 0, y = 0; c.forEach((v, i) => { x += v * Math.cos(o * i); y -= v * Math.sin(o * i); }); return Math.hypot(x, y); }; G *= e(b) / e(a); } return G; }
// 크기들의 에너지 평균(등가소음도)
export const leq = L => L.length ? 10 * Math.log10(L.reduce((a, d) => a + 10 ** (d / 10), 0) / L.length) : 0;

// ---- 사진 보관: 앱은 앱 안 폴더, 웹은 브라우저 저장소
let dbp = null; const mem = new Map(); const db = () => dbp ||= new Promise(r => { try { const q = indexedDB.open('gg-photo', 1); q.onupgradeneeded = () => q.result.createObjectStore('p'); q.onsuccess = () => r(q.result); q.onerror = () => r(null); } catch { r(null); } });
export async function putPhoto(id, cv) { const u = cv.toDataURL('image/jpeg', .84); if (window.GG?.putPhoto) { if (!window.GG.putPhoto(id, u.slice(23))) throw new Error('save'); return; } mem.set(id, u); const d = await db(); if (d) await new Promise(r => { try { const t = d.transaction('p', 'readwrite'); t.objectStore('p').put(u, id); t.oncomplete = t.onerror = t.onabort = r; } catch { r(); } }); }
export async function photoUrl(id) { if (window.GG?.putPhoto) return `photo/${id}.jpg`; if (mem.has(id)) return mem.get(id); const d = await db(); if (!d) return ''; return new Promise(r => { try { const q = d.transaction('p').objectStore('p').get(id); q.onsuccess = () => { if (q.result) mem.set(id, q.result); r(q.result || ''); }; q.onerror = () => r(''); } catch { r(''); } }); }
export async function delPhoto(id) { if (window.GG?.delPhoto) { window.GG.delPhoto(id); return; } mem.delete(id); const d = await db(); try { d?.transaction('p', 'readwrite').objectStore('p').delete(id); } catch { /* 이미 없음 */ } }
