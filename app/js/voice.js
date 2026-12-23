// 소리 내어 읽기. 앱은 안드로이드 목소리, 웹은 브라우저 목소리를 쓰고, 목소리가 없으면 글자만 넘긴다
let tk = 0, tm = 0; const syn = () => window.speechSynthesis;
const ko = () => syn()?.getVoices?.().filter(v => /^ko/i.test(v.lang)).sort((a, b) => /google|natural|yuna|neural/i.test(b.name) - /google|natural|yuna|neural/i.test(a.name))[0];
export const talking = () => tk > 0 && !!talking.on;
export function stop() { tk++; talking.on = false; clearTimeout(tm); try { syn()?.cancel(); } catch { /* 목소리가 없는 기기 */ } window.GG?.hush?.(); }
export function read(lines, onLine, onEnd) {
  stop(); const me = ++tk; talking.on = true; let i = -1; syn()?.getVoices?.();
  const next = () => { if (me !== tk) return; clearTimeout(tm); if (++i >= lines.length) { talking.on = false; onEnd?.(); return; } const t = lines[i]; onLine?.(t, i); const wait = 1400 + t.length * 135;
    if (window.GG?.speak && window.GG.speak(t, String(me * 100 + i))) { window.onSpoken = id => { if (id === String(me * 100 + i)) next(); }; tm = setTimeout(next, wait * 2.2); return; }
    const v = ko(); if (!v) { tm = setTimeout(next, wait); return; } const u = new SpeechSynthesisUtterance(t); u.voice = v; u.lang = v.lang; u.rate = 1.06; u.onend = next; u.onerror = () => { if (me === tk) tm = setTimeout(next, wait); }; syn().speak(u); tm = setTimeout(next, wait * 2.4); };
  setTimeout(next, 60);
}
