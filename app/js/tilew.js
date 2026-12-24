// 뒷일꾼: 지도 조각을 화면과 따로 풀어서 손가락 움직임이 끊기지 않게 한다
import { inflate, tile, buffers, keep } from './tile.js';
let H = new Map(), I = [];
onmessage = async e => {
  const m = e.data; if (m.init) { H = new Map(m.H); I = m.I; return; } if (m.drop) { for (const k of m.drop) keep.delete(k); return; }
  try { m.buf = await inflate(m.buf); const o = tile(m, h => H.get(h) ?? -1, c => I[c] || [0, 0]); postMessage(o, buffers(o)); } catch (x) { postMessage({ id: m.id, err: String(x) }); }
};
