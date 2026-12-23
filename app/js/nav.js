// 화면 이동. 실제 구현은 app.js가 채운다(서로 물려 부르는 것을 막기 위해 분리)
export const nav = { tab() {}, push() {}, back() {}, refresh() {} };
export const acts = {}; // data-act 이름 → 함수(dataset, 요소, 이벤트)
export const on = o => Object.assign(acts, o);
