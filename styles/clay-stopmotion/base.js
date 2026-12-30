// 时间、缓动、关键帧、镜头这些小工具
export const PI = Math.PI, RAD = PI / 180, T0 = .163, BT = .53405;
export const nOf = t => (t - T0) / BT, tOf = n => T0 + n * BT;
// 一拍分成 8 个姿势（一秒 15 个，“一拍二”）。重拍那一帧正好换到重拍的姿势
export const quant = n => Math.floor((n + .032) * 8) / 8;
export const { sin, cos, abs, min, max, pow, sqrt, hypot, floor, round, exp, atan2 } = Math;
export const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), seg = (x, a, b) => clamp((x - a) / (b - a)), smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); }, quint = x => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); }, eo = x => 1 - pow(1 - clamp(x), 3), ei = x => pow(clamp(x), 3), back = x => { x = clamp(x); return 1 + 2.4 * pow(x - 1, 3) + 1.4 * pow(x - 1, 2); }, lerp = (a, b, k) => a + (b - a) * k, mix = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k), add = (a, b) => a.map((x, i) => x + b[i]), bump = (x, a, b) => sin(PI * seg(x, a, b));
const E = { s: smooth, q: quint, o: eo, i: ei, l: x => clamp(x), b: back, h: x => x >= 1 ? 1 : 0, c: x => sqrt(1 - pow(1 - clamp(x), 2)) };
// 关键帧：tr(n, [拍, 值, 缓动], …)，值可以是数、数组，或者一组名字对应的数
const blend = (a, b, k) => typeof a === 'number' ? a + (b - a) * k : Array.isArray(a) ? a.map((x, i) => x + (b[i] - x) * k) : Object.fromEntries(Object.keys({ ...a, ...b }).map(q => [q, q in a && q in b ? blend(a[q], b[q], k) : q in b ? b[q] : a[q]]));
export const tr = (n, ...ks) => { let a = ks[0]; if (n <= a[0]) return a[1]; for (let i = 1; i < ks.length; i++) { const b = ks[i]; if (n < b[0]) return blend(a[1], b[1], E[b[2] || 's']((n - a[0]) / (b[0] - a[0]))); a = b; } return a[1]; };
export const spring = (x, f = 9, d = 7) => x <= 0 ? 0 : 1 - cos(x * f) * exp(-x * d);
export const wob = (n, f, s = 0) => sin(n * f + s) * .6 + sin(n * f * 1.73 + s * 2.1) * .4;
// 落地那一下：从 0 起压扁再弹回来，1 = 原样
export const land = (x, a = .32, f = 11, d = 5) => x < 0 ? 1 : 1 - a * cos(x * f) * exp(-x * d);
export const rnd = (i, s = 0) => { const q = sin(i * 127.1 + s * 311.7 + 4.2) * 43758.5453; return q - floor(q); };
