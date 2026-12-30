// ============================================================
// 音效：读画面登记的事件（window.EV），用程序合成粉笔、黑板、小人的声音，写成 wav。不用任何素材，也不用装 Python
// 每个字真的有几笔“笃、沙”；同一种声音每次的音高、长短都略有不同
// ============================================================
import fs from 'node:fs';
const SR = 48000, PI = Math.PI, TAU = PI * 2;
let seed = 7; const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let x = Math.imul(seed ^ seed >>> 15, 1 | seed); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
const vary = (v, k = 0.08) => v * (1 + (rnd() * 2 - 1) * k), noise = () => rnd() * 2 - 1;
const buf = d => new Float32Array(Math.max(1, Math.ceil(d * SR))), clamp01 = x => Math.max(0, Math.min(1, x));
function band(x, f, q = 1) {   // 带通，f 可以是随时间变的函数
  let l = 0, b = 0; const o = new Float32Array(x.length), fn = typeof f === 'function' ? f : () => f;
  for (let i = 0; i < x.length; i++) { const g = 2 * Math.sin(PI * Math.min(fn(i / SR), SR / 6.5) / SR); l += g * b; const h = x[i] - l - b / q; b += g * h; o[i] = b; } return o;
}
const low = (x, f) => { const a = 1 - Math.exp(-TAU * f / SR); let y = 0, z = 0; return x.map(v => { y += a * (v - y); z += a * (y - z); return z; }); };
const white = d => buf(d).map(noise);
const mix = (o, x, at = 0, g = 1) => { const i = Math.round(at * SR); for (let k = 0; k < x.length && i + k < o.length; k++) if (i + k >= 0) o[i + k] += x[k] * g; return o; };
const env = (x, fn) => { const d = x.length / SR; return x.map((v, i) => v * fn(i / SR, d)); };

// ---------------- 粉笔 ----------------
function knock(f = 420, g = 1) {   // 粉笔头碰到黑板：一声脆的“笃”，带一点木板的共鸣
  const o = buf(0.09), n = band(white(0.09), vary(2600), 1.2);
  for (let i = 0; i < o.length; i++) { const t = i / SR; o[i] = g * (0.55 * n[i] * Math.exp(-t * 260) + 0.5 * Math.sin(TAU * f * t) * Math.exp(-t * 75) + 0.22 * Math.sin(TAU * f * 2.63 * t) * Math.exp(-t * 130)) * Math.min(1, t / 0.0006); }
  return o;
}
function scrape(d, { f = 3400, g = 1, wob = 0 } = {}) {   // 粉笔划过：沙沙声，颗粒一粒一粒地断续
  const x = white(d), rough = low(white(d), 90), a = band(x, t => f * (1 + 0.18 * Math.sin(t * 9 + f) + wob * Math.sin(TAU * t / d)), 1.6), b = band(x, f * 0.36, 1.1);
  return env(a, (t, D) => Math.min(1, t / 0.008) * Math.min(1, (D - t) / 0.02)).map((v, i) => g * (v * 0.5 + b[i] * 0.22) * (0.65 + 5 * Math.min(0.13, Math.abs(rough[i]))));
}
const S = {
  char(e) {   // 写一个字：两三笔
    const n = e.d > 0.11 ? 3 : 2, o = buf(e.d + 0.1), step = e.d / n, g = e.big ? 1.1 : 0.8;
    for (let i = 0; i < n; i++) { const at = i * step * vary(1, 0.15); mix(o, knock(vary(e.big ? 330 : 430, 0.18), 0.5 * g * vary(1, 0.3)), at); mix(o, scrape(step * vary(0.7, 0.2), { f: vary(3300, 0.25), g: 0.85 * g }), at + 0.006); }
    return o;
  },
  line: e => mix(mix(buf(e.d + 0.1), knock(360, 0.5)), scrape(e.d, { f: vary(2700), g: 1.1, wob: 0.15 })),
  ring(e) {   // 画圈：两圈，音色跟着转
    const o = buf(e.d + 0.15), x = white(e.d), a = band(x, t => 2600 + 1300 * Math.sin(TAU * 2 * t / e.d), 1.8); mix(o, knock(300, 0.6));
    return mix(o, env(a, (t, D) => 0.75 * Math.min(1, t / 0.02) * Math.min(1, (D - t) / 0.05) * (0.7 + 0.3 * Math.sin(TAU * 2 * t / D + 1))));
  },
  box(e) {   // 方框：四条边，拐角各顿一下
    const o = buf(e.d + 0.12); [0, 0.32, 0.5, 0.82].forEach((p, i, a) => { mix(o, knock(vary(380), 0.45), p * e.d); mix(o, scrape(((a[i + 1] ?? 1) - p) * e.d * 0.92, { f: [2500, 3100, 2700, 3400][i], g: 0.85 }), p * e.d + 0.008); }); return o;
  },
  loop: e => mix(mix(mix(buf(e.d + 0.2), scrape(e.d * 0.68, { f: 2900 + e.k * 160, g: 0.9, wob: 0.3 })), knock(520 + e.k * 55, 0.7), e.d * 0.72), scrape(e.d * 0.24, { f: 3600, g: 0.7 }), e.d * 0.74),
  dab: e => mix(mix(buf(0.14), knock(vary(560 + (e.k % 4) * 70, 0.05), 0.75)), scrape(0.045, { f: 3900, g: 0.6 }), 0.004),
  // ---------------- 数字跳出来：往上“嘣”，再拍在黑板上 ----------------
  jump(e) {
    const o = buf(1.1); let ph = 0;
    for (let i = 0; i < 0.26 * SR; i++) { const t = i / SR; ph += TAU * (150 + 520 * (t / 0.26) ** 1.6 + 22 * Math.sin(TAU * 27 * t)) / SR; o[i] += 0.5 * (Math.sin(ph) + 0.35 * Math.sin(2 * ph)) * Math.min(1, t / 0.01) * Math.min(1, (0.26 - t) / 0.03); }
    const hit = buf(0.7), nz = band(white(0.7), 900, 0.8); for (let i = 0; i < hit.length; i++) { const t = i / SR; hit[i] = 1.1 * Math.sin(TAU * (105 * t + 1.6 * (1 - Math.exp(-t * 40)))) * Math.exp(-t * 13) + 0.5 * Math.sin(TAU * 262 * t) * Math.exp(-t * 22) + 0.7 * nz[i] * Math.exp(-t * 45); }
    mix(o, hit, 0.25, 0.95); for (let i = 0; i < 7; i++) mix(o, knock(vary(900, 0.4), 0.16), 0.34 + i * 0.05 * vary(1, 0.5)); return o;   // 震下来的粉笔渣
  },
  // ---------------- 小人：脚步 + 一声哼 ----------------
  hop(e) {
    const o = buf(1.1); mix(o, knock(170, 0.9), 0.05); mix(o, knock(190, 0.7), 0.16);
    const say = (at, d, f0, f1, F) => { const src = buf(d); let ph = 0; for (let i = 0; i < src.length; i++) { const p = i / src.length; ph += (f0 + (f1 - f0) * p + 5 * Math.sin(TAU * 6 * i / SR)) / SR; src[i] = 2 * (ph % 1) - 1; } const v = buf(d); for (const [f, g] of F) mix(v, band(src, f, 7), 0, g); mix(o, env(v, (t, D) => Math.min(1, t / 0.025) * Math.min(1, (D - t) / 0.07)), at, 0.4); };
    if (e.mood === 'worry') { say(0.2, 0.17, 330, 300, [[620, 0.5], [1100, 0.35]]); say(0.42, 0.26, 262, 215, [[430, 0.55], [850, 0.35]]); }   // “呃——哦”
    else if (e.mood === 'happy') { say(0.18, 0.13, 330, 420, [[380, 0.5], [2100, 0.3]]); say(0.31, 0.4, 440, 560, [[820, 0.5], [1500, 0.4]]); }   // “耶——”
    else say(0.2, 0.3, 300, 470, [[760, 0.5], [1250, 0.4]]);   // “啊？”
    return o;
  },
  // ---------------- 换镜头 ----------------
  rub(e, f) {   // 板擦：毛毡来回蹭，每一趟一声
    const n = Math.max(2, e.rows), o = buf(e.d + 0.3), one = e.d * 0.94 / n;
    for (let i = 0; i < n; i++) mix(o, env(band(white(one * 1.15), vary(f * (i % 2 ? 1.25 : 1)), 0.8), (t, D) => Math.sin(PI * t / D) ** 0.7), i * one, 0.62);
    const pat = env(low(white(0.16), 500), t => Math.exp(-t * 34)); return mix(o, pat, e.d * 0.95, 1.5);
  },
  rubH: e => S.rub(e, 950), rubV: e => S.rub(e, 1350),
  boardUp(e) {   // 推拉黑板：滑轮咕噜咕噜，到头“哐”
    const o = buf(e.d + 0.6), r = low(white(e.d), 420); mix(o, env(r, (t, D) => 2.6 * Math.sin(PI * t / D) * (0.6 + 0.4 * Math.sin(TAU * 26 * t))));
    for (let i = 0; i < 9; i++) mix(o, knock(vary(240, 0.1), 0.35 * Math.sin(PI * (i + 1) / 10)), e.d * (0.08 + i * 0.1));
    return mix(mix(o, knock(150, 1.3), e.d * 0.93), knock(205, 0.8), e.d * 0.93 + 0.05);
  },
  boardLeft(e) {   // 横着推：木轨上一声长长的“吱——”，停下时闷一点
    const o = buf(e.d + 0.5), d = e.d * 0.9; let ph = 0; mix(o, env(band(white(d), t => 500 + 900 * Math.sin(PI * t / d), 1.1), (t, D) => 0.6 * Math.sin(PI * t / D)));
    for (let i = 0; i < d * SR; i++) { const p = i / (d * SR); ph += TAU * (610 + 190 * Math.sin(PI * p) + 14 * Math.sin(p * 90)) / SR; o[i] += 0.07 * Math.sin(PI * p) ** 2 * (Math.sin(ph) + 0.5 * Math.sin(3 * ph)); }
    return mix(o, knock(120, 1.4), d);
  },
  blow(e) {   // 吹一口气，粉笔灰簌簌落
    const o = buf(e.d + 0.7), d = e.d + 0.1; mix(o, env(band(white(d), t => 700 + 1500 * Math.sin(PI * clamp01(t / d)), 0.9), (t, D) => 0.85 * Math.min(1, t / 0.06) * (1 - t / D) ** 0.8));
    return mix(o, env(band(white(e.d + 0.5), 6200, 1.2), (t, D) => 0.16 * Math.sin(PI * t / D) * (rnd() < 0.3 ? 1 : 0.25)), 0.15);
  },
  // ---------------- 停留时的小动作 ----------------
  tok(e) { const o = buf(0.2), f = [523, 587, 659, 784, 880, 988][e.k % 6]; for (let i = 0; i < o.length; i++) { const t = i / SR; o[i] = (Math.sin(TAU * f * t) + 0.3 * Math.sin(TAU * f * 3.9 * t) * Math.exp(-t * 60)) * Math.exp(-t * 28) * Math.min(1, t / 0.001); } return o; },   // 小木琴，一个接一个
  step: () => mix(mix(buf(0.2), knock(vary(210, 0.06), 0.8)), knock(vary(260, 0.06), 0.4), 0.05),   // 小人蹦跶的脚步
  putdown() { const o = buf(0.6);[0, 0.09, 0.15, 0.19].forEach((t, i) => mix(o, knock(vary(720, 0.06), 0.8 * 0.6 ** i), t)); return o; },   // 粉笔放回槽里，弹两下
};
const GAIN = { char: 0.42, line: 0.5, ring: 0.6, box: 0.5, loop: 0.55, dab: 0.55, jump: 0.42, hop: 0.42, tok: 0.3, step: 0.3, rubH: 0.75, rubV: 0.7, boardUp: 0.75, boardLeft: 0.8, blow: 0.75, putdown: 0.6 };

function room(d) {   // 教室环境底：很轻的空气声，隔一会儿窗外有鸟叫
  const o = band(white(d), 1100, 0.6).map((v, i) => v * 0.055 * (1 + 0.35 * Math.sin(i / SR * 0.9))), birds = buf(d); let t = 1.3;
  while (t < d - 1) { const f = vary(3700, 0.12), n = 2 + Math.floor(rnd() * 3); for (let k = 0; k < n; k++) { const c = buf(0.09); let ph = 0; for (let i = 0; i < c.length; i++) { const p = i / c.length; ph += TAU * f * (1 + 0.16 * Math.sin(PI * p) + 0.05 * k) / SR; c[i] = Math.sin(ph) * Math.sin(PI * p) ** 2; } mix(birds, c, t + k * 0.13, 0.075); } t += 2.2 + rnd() * 2; }
  return mix(o, birds);
}

export function writeSound(ev, dur, file) {
  seed = 7; const N = Math.ceil(dur * SR), L = new Float32Array(N), R = new Float32Array(N), send = new Float32Array(N);
  const put = (x, t, g, pan = 0) => { const a = (pan + 1) * PI / 4; mix(L, x, t, g * Math.cos(a) * 1.414); mix(R, x, t, g * Math.sin(a) * 1.414); mix(send, x, t, g); };
  for (const e of ev) { if (!S[e.s]) throw new Error(`没有“${e.s}”这种音效`); put(S[e.s](e), e.t, GAIN[e.s], e.pan || 0); }
  put(room(dur), 0, 1);
  // 小教室的混响：几条互质的延迟线
  for (const [ch, ds] of [[L, [1687, 2251, 2903, 3511]], [R, [1801, 2389, 3067, 3701]]]) for (const n of ds) { const line = new Float32Array(n); let k = 0, lp = 0; for (let i = 0; i < N; i++) { const y = line[k]; lp += 0.35 * (y - lp); line[k] = send[i] + lp * 0.62; ch[i] += y * 0.045; k = (k + 1) % n; } }
  // 响度：先按整体能量推到差不多一样响，再用软限幅兜住尖峰
  let sum = 0, cnt = 0; for (let i = 0; i < N; i += 1) { const v = (L[i] ** 2 + R[i] ** 2) / 2; if (v > 1e-5) { sum += v; cnt++; } }
  const g = 0.092 / Math.sqrt(sum / Math.max(1, cnt)), lim = v => { const x = v * g, a = Math.abs(x); return a < 0.4 ? x : Math.sign(x) * (0.4 + 0.35 * Math.tanh((a - 0.4) / 0.35)); };
  const out = Buffer.alloc(44 + N * 4); out.write('RIFF', 0); out.writeUInt32LE(36 + N * 4, 4); out.write('WAVEfmt ', 8); out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(2, 22); out.writeUInt32LE(SR, 24); out.writeUInt32LE(SR * 4, 28); out.writeUInt16LE(4, 32); out.writeUInt16LE(16, 34); out.write('data', 36); out.writeUInt32LE(N * 4, 40);
  for (let i = 0; i < N; i++) { const f = Math.min(1, i / 400, (N - i) / (SR * 0.25)); out.writeInt16LE(Math.round(lim(L[i]) * f * 32767), 44 + i * 4); out.writeInt16LE(Math.round(lim(R[i]) * f * 32767), 46 + i * 4); }
  fs.writeFileSync(file, out);
}
