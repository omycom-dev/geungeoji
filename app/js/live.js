// 앱판 전용: 알림과 위젯에 쓸 조건을 안드로이드에 넘긴다. 알림은 이 기기가 새로 받은 자료를 스스로 견줘 만들고, 조건은 기기 밖으로 나가지 않는다
import { gOf } from './data.js';
import { S, byKey, typeOf } from './store.js';
import { toast } from './ui.js';
import { watchPack } from './trip.js';
export const alarmPayload = () => ({ al: S.al, vis: watchPack(), star: S.star.map(x => ({ id: x.id, n: x.n, pr: x.pr, dt: String(x.dt || '').replace(/-/g, '') })), watch: S.watch.map(w => { const c = byKey(w.k); if (!c) return null; const t = typeOf(c, w.a); return { k: w.k, a: t.a, n: c.n, est: t.est, m3: Math.round(gOf(c).m3 * 1000) / 1000 }; }).filter(Boolean) });
window.onNoSpeech = () => toast('이 휴대폰에는 음성 인식이 없어요. 글로 적어 주세요');
