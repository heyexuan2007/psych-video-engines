// ============================================================
// 霓虹灯管引擎：夜里湿漉漉的砖墙 + 灯管 + 地面倒影 + 细雨
// render(t) 是 t 的纯函数；页面约定：window.render / DUR / EV / TEXTS / READY
// 抖音安全区：x 134–1594，y 119–929；墙面内容放在 y 119–742，字幕在地面上（y≈872）
// 墙面坐标：镜头 cam(960, 430, 1) 时和屏幕坐标一致
// ============================================================
const QS = new URLSearchParams(location.search);
const W = +(QS.get('w') || 1920), H = +(QS.get('h') || 1080);
const cv = document.getElementById('cv');
cv.width = W; cv.height = H; document.body.style.width = W + 'px'; document.body.style.height = H + 'px';
const MAIN = cv.getContext('2d');
let ctx = MAIN;
const FLOOR = Math.round(H * 0.687);   // 1080 → 742

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, p) => a + (b - a) * p;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const E = {
  out: p => 1 - Math.pow(1 - clamp(p), 3),
  in: p => Math.pow(clamp(p), 3),
  io: p => { p = clamp(p); return p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; },
  sine: p => .5 - .5 * Math.cos(Math.PI * clamp(p)),
  back: (p, k = 1.7) => { p = clamp(p) - 1; return 1 + (k + 1) * p * p * p + k * p * p; },
  expo: p => { p = clamp(p); return p >= 1 ? 1 : 1 - Math.pow(2, -10 * p); },
};
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = s + 0x6D2B79F5 | 0; let x = Math.imul(s ^ s >>> 15, 1 | s); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; }
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

const NE = { cyan: '#38e8ff', pink: '#ff3fa4', amber: '#ffb547', red: '#ff4b3e', violet: '#a77bff', white: '#f4f0ff', green: '#5dff9e', blue: '#4f8bff' };
const SANS = "'Noto Sans SC Variable','Microsoft YaHei',sans-serif", SERIF = "'Noto Serif SC Variable','SimSun',serif";
function tint(hex, k) { const n = parseInt(hex.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255; const f = v => Math.round(v + (255 - v) * k); return `rgb(${f(r)},${f(g)},${f(b)})`; }
function rgba(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; }

// ---------------- 闪烁：按真实时间 RT 走（画面编排可以变速，灯管照常闪） ----------------
let RT = 0;
/** 平常的灯：偶尔暗一下 */
function flick(t, seed = 1, rate = .03) { const k = Math.floor(RT * 30), h = hash(k * 1.37 + seed * 91.1); return h < rate ? .35 + hash(k + seed * 3) * .3 : 1; }
/** 没合上的环：一直在抖、时不时掉一下 */
function buzz(t, seed = 1) { const k = Math.floor(RT * 30), h = hash(k * 2.11 + seed * 17.3); let v = .74 + .26 * hash(k * .71 + seed * 5.1); if (h < .1) v = .22; else if (h < .18) v = .5; return v; }
/** 通电：t0 之前全黑，之后 d 秒内噼啪几下亮稳 */
function powerOn(t, t0, seed = 1, d = .35) { if (t < t0) return 0; const u = (t - t0) / d; if (u >= 1) return 1; const k = Math.floor((t - t0) * 15); return hash(k * 3.3 + seed * 7.7) < .45 + u * .5 ? .35 + .65 * u : .04; }
/** 断电：t0 之前全亮，d 秒内噼啪几下灭掉 */
function powerOff(t, t0, seed = 1, d = .3) { if (t < t0) return 1; const u = (t - t0) / d; if (u >= 1) return 0; const k = Math.floor((t - t0) * 15); return hash(k * 5.1 + seed * 2.9) < .7 - u * .6 ? 1 - .6 * u : .05; }

// ---------------- 基本绘制 ----------------
function at(x, y, s, rot, fn) { ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); if (s !== 1) ctx.scale(s, s); try { fn(); } finally { ctx.restore(); } }
function alpha(a, fn) { if (a <= 0.003) return; ctx.save(); ctx.globalAlpha *= clamp(a); try { fn(); } finally { ctx.restore(); } }
function mk(w = W, h = H) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function withCtx(g, fn) { const p = ctx; ctx = g; try { fn(); } finally { ctx = p; } }
const sc = () => { const m = ctx.getTransform(); return Math.hypot(m.a, m.b); };

/** 灯管。path() 只负责画路径；a 是亮度（0 熄灭只剩玻璃，>1 过亮发白） */
function tube(path, col, w = 9, a = 1, o = {}) {
  const k = sc(), px = w * k;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const ga = ctx.globalAlpha;
  if (o.glass !== false) { ctx.strokeStyle = 'rgba(205,215,255,.10)'; ctx.lineWidth = w; ctx.beginPath(); path(); ctx.stroke(); ctx.globalAlpha = ga * .5; ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = w * .25; ctx.beginPath(); path(); ctx.stroke(); ctx.globalAlpha = ga; }
  if (a > .01) {
    const b = clamp(a, 0, 1), over = clamp(a - 1, 0, 1);
    ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = col; ctx.shadowColor = col;
    ctx.globalAlpha = ga * .22 * b; ctx.shadowBlur = px * 7; ctx.lineWidth = w * 3; ctx.beginPath(); path(); ctx.stroke();
    ctx.globalAlpha = ga * .55 * b; ctx.shadowBlur = px * 2.7; ctx.lineWidth = w * 1.5; ctx.beginPath(); path(); ctx.stroke();
    ctx.globalAlpha = ga * b; ctx.shadowBlur = px * .8; ctx.strokeStyle = tint(col, .72 + over * .28); ctx.lineWidth = w * (.5 + over * .3); ctx.beginPath(); path(); ctx.stroke();
  }
  ctx.restore();
}
/** 折线按长度截取前 p 的部分 */
function cut(pts, p) {
  if (p >= 1) return pts; if (p <= 0) return [pts[0]];
  let L = 0; const ls = []; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); ls.push(l); L += l; }
  let need = L * p; const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) { if (need >= ls[i - 1]) { out.push(pts[i]); need -= ls[i - 1]; } else { const u = need / ls[i - 1]; out.push([lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)]); break; } }
  return out;
}
const poly = pts => () => { ctx.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) ctx.lineTo(...pts[i]); };
/** 二次/三次贝塞尔转成点 */
function bez(p0, c1, c2, p1, n = 16) { const o = []; for (let i = 0; i <= n; i++) { const u = i / n, v = 1 - u; if (p1) o.push([v * v * v * p0[0] + 3 * v * v * u * c1[0] + 3 * v * u * u * c2[0] + u * u * u * p1[0], v * v * v * p0[1] + 3 * v * v * u * c1[1] + 3 * v * u * u * c2[1] + u * u * u * p1[1]]); else o.push([v * v * p0[0] + 2 * v * u * c1[0] + u * u * c2[0], v * v * p0[1] + 2 * v * u * c1[1] + u * u * c2[1]]); } return o; }
function arcPts(cx, cy, rx, ry, a0, a1, n = 40) { const o = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; o.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return o; }
/** 一组笔画（每笔是点列）按总长度画出前 p */
function strokes(list, col, w, a, p = 1, o = {}) {
  const lens = list.map(s => { let L = 0; for (let i = 1; i < s.length; i++) L += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]); return L; });
  const tot = lens.reduce((x, y) => x + y, 0); let need = tot * p;
  // 没画到的部分也有玻璃管（o.ghost）
  if (o.ghost) tube(() => list.forEach(s => poly(s)()), col, w, 0);
  const lit = [];
  list.forEach((s, i) => { if (need <= 0) return; const q = Math.min(1, need / lens[i]); lit.push(cut(s, q)); need -= lens[i]; });
  if (lit.length) tube(() => lit.forEach(s => { if (s.length > 1) poly(s)(); }), col, w, a, { glass: !o.ghost && o.glass !== false });
  // 正在画的笔尖：一个亮点
  if (o.tip && p > 0 && p < 1 && lit.length) { const s = lit[lit.length - 1], e = s[s.length - 1]; spark(e[0], e[1], o.tipT || 0, 5, 6, col); }
}

/** 霓虹字（空心灯管字）：中文、标签 */
function neonText(str, x, y, size, col, a = 1, o = {}) {
  const k = sc();
  ctx.save(); ctx.font = `${o.weight || 700} ${size}px ${o.font || SANS}`; ctx.textAlign = o.align || 'center'; ctx.textBaseline = o.base || 'alphabetic'; ctx.lineJoin = 'round';
  const ga = ctx.globalAlpha;
  ctx.strokeStyle = 'rgba(205,215,255,.10)'; ctx.lineWidth = size * .05; ctx.strokeText(str, x, y);
  if (a > .01) {
    ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = col; ctx.shadowColor = col;
    ctx.globalAlpha = ga * .3 * clamp(a); ctx.shadowBlur = size * .8 * k; ctx.lineWidth = size * .09; ctx.strokeText(str, x, y);
    ctx.globalAlpha = ga * .9 * clamp(a); ctx.shadowBlur = size * .25 * k; ctx.lineWidth = size * .045; ctx.strokeText(str, x, y);
    ctx.globalAlpha = ga * clamp(a); ctx.shadowBlur = size * .06 * k; ctx.strokeStyle = tint(col, .8); ctx.lineWidth = size * .018; ctx.strokeText(str, x, y);
  }
  const w = ctx.measureText(str).width;
  ctx.restore();
  if (o.id && (o.vis ?? a) > .5 && ctx.globalAlpha > .5) pushText(o.id, str, x - (o.align === 'left' ? 0 : o.align === 'right' ? w : w / 2), y - size, w, size * 1.3);
  return w;
}
/** 实心发光字（灯箱字），用在小标签上更好认 */
function boxText(str, x, y, size, col, a = 1, o = {}) {
  const k = sc();
  ctx.save(); ctx.font = `${o.weight || 800} ${size}px ${o.font || SANS}`; ctx.textAlign = o.align || 'center'; ctx.textBaseline = 'alphabetic';
  ctx.globalAlpha *= clamp(a);
  ctx.shadowColor = col; ctx.shadowBlur = size * .5 * k; ctx.fillStyle = tint(col, .55); ctx.fillText(str, x, y);
  ctx.shadowBlur = size * .12 * k; ctx.fillStyle = tint(col, .85); ctx.fillText(str, x, y);
  const w = ctx.measureText(str).width;
  ctx.restore();
  if (o.id && (o.vis ?? a) > .5 && ctx.globalAlpha > .5) pushText(o.id, str, x - (o.align === 'left' ? 0 : o.align === 'right' ? w : w / 2), y - size, w, size * 1.3);
  return w;
}

// ---------------- 一笔画的灯管数字 ----------------
const DIG = {
  '0': () => ctx.ellipse(0, 0, 46, 98, 0, 0, Math.PI * 2),
  '1': () => { ctx.moveTo(-22, -66); ctx.lineTo(8, -98); ctx.lineTo(8, 100); },
  '2': () => { ctx.moveTo(-46, -54); ctx.bezierCurveTo(-46, -112, 48, -112, 46, -48); ctx.bezierCurveTo(44, -6, -18, 36, -48, 98); ctx.lineTo(50, 98); },
  '3': () => { ctx.moveTo(-46, -78); ctx.bezierCurveTo(-24, -110, 46, -106, 44, -54); ctx.bezierCurveTo(42, -14, 12, -4, -8, -2); ctx.bezierCurveTo(22, 0, 50, 18, 48, 52); ctx.bezierCurveTo(46, 110, -26, 112, -50, 76); },
  '4': () => { ctx.moveTo(28, 98); ctx.lineTo(28, -98); ctx.lineTo(-50, 42); ctx.lineTo(54, 42); },
  '5': () => { ctx.moveTo(44, -98); ctx.lineTo(-38, -98); ctx.lineTo(-48, -8); ctx.bezierCurveTo(-10, -40, 52, -30, 50, 34); ctx.bezierCurveTo(48, 100, -20, 118, -52, 80); },
  '6': () => { ctx.moveTo(40, -94); ctx.bezierCurveTo(-8, -112, -50, -62, -50, 18); ctx.bezierCurveTo(-50, 78, -22, 100, 0, 100); ctx.bezierCurveTo(30, 100, 50, 76, 50, 42); ctx.bezierCurveTo(50, 6, 26, -14, 0, -14); ctx.bezierCurveTo(-28, -14, -48, 8, -50, 34); },
  '7': () => { ctx.moveTo(-48, -98); ctx.lineTo(50, -98); ctx.lineTo(-10, 98); },
  '8': () => { ctx.ellipse(0, -52, 40, 46, 0, 0, Math.PI * 2); ctx.moveTo(48, 46); ctx.ellipse(0, 46, 48, 52, 0, 0, Math.PI * 2); },
  '9': () => { ctx.moveTo(-40, 94); ctx.bezierCurveTo(8, 112, 50, 62, 50, -18); ctx.bezierCurveTo(50, -78, 22, -100, 0, -100); ctx.bezierCurveTo(-30, -100, -50, -76, -50, -42); ctx.bezierCurveTo(-50, -6, -26, 14, 0, 14); ctx.bezierCurveTo(28, 14, 48, -8, 50, -34); },
  '+': () => { ctx.moveTo(-40, 6); ctx.lineTo(40, 6); ctx.moveTo(0, -34); ctx.lineTo(0, 46); },
  '−': () => { ctx.moveTo(-42, 6); ctx.lineTo(42, 6); },
  '%': () => { ctx.ellipse(-34, -62, 22, 26, 0, 0, Math.PI * 2); ctx.moveTo(44, -98); ctx.lineTo(-44, 98); ctx.moveTo(56, 62); ctx.ellipse(34, 62, 22, 26, 0, 0, Math.PI * 2); },
  ':': () => { ctx.moveTo(4, -40); ctx.arc(0, -40, 4, 0, Math.PI * 2); ctx.moveTo(4, 44); ctx.arc(0, 44, 4, 0, Math.PI * 2); },
};
const ADV = { ':': 60, '+': 112, '−': 112, '%': 150 };
const advOf = ch => ADV[ch] ?? 128;
function numWidth(str, h) { return [...str].reduce((s, ch) => s + advOf(ch), 0) * h / 200 - 28 * h / 200; }
/** 灯管数字串，以 (cx, cy) 为中心；a 可以是数组（每个字符单独的亮度） */
function numTube(str, cx, cy, h, col, a = 1, o = {}) {
  const s = h / 200, chars = [...str], tw = numWidth(str, h);
  let x = cx - (o.align === 'left' ? 0 : tw / 2) - (o.align === 'left' ? 0 : 0);
  if (o.align === 'left') x = cx;
  chars.forEach((ch, i) => {
    const adv = advOf(ch) * s, ai = Array.isArray(a) ? a[i] : a, ci = Array.isArray(col) ? col[i] : col;
    const ox = x + (adv - 28 * s) / 2, oy = cy + (o.dy ? o.dy[i] || 0 : 0), rot = o.rot ? o.rot[i] || 0 : 0;
    if (DIG[ch] && !(o.hide && o.hide[i])) at(ox, oy, s, rot, () => tube(() => DIG[ch](), ci, (o.w || 12) / s, ai));
    x += adv;
  });
  if (o.id && ctx.globalAlpha > .5 && (o.vis ?? (Array.isArray(a) ? Math.max(...a) : a)) > .5) pushText(o.id, str, cx - tw / 2, cy - h / 2, tw, h);
  return tw;
}

// ---------------- 小火花 ----------------
function spark(x, y, t, seed, n = 8, col = NE.amber, R = 40) {
  const k = Math.floor(RT * 18);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const h1 = hash(k * 13.1 + i * 7.7 + seed), h2 = hash(k * 3.7 + i * 1.9 + seed * 2), h3 = hash(k * 9.3 + i * 5.3 + seed * 3);
    if (h3 < .35) continue;
    const a = h1 * Math.PI * 2, r0 = 4 + h2 * 8, r1 = r0 + 8 + h2 * R, fall = h2 * 10;
    ctx.strokeStyle = h3 > .8 ? '#fff' : tint(col, .5); ctx.globalAlpha = .5 + h3 * .5; ctx.lineWidth = 2 + h3 * 1.5;
    ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); ctx.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1 + fall); ctx.stroke();
  }
  ctx.globalAlpha = 1; const g = ctx.createRadialGradient(x, y, 0, x, y, 26); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.3, rgba(col, .5)); g.addColorStop(1, rgba(col, 0));
  ctx.fillStyle = g; ctx.fillRect(x - 26, y - 26, 52, 52);
  ctx.restore();
}
/** 墙上的光晕 */
function glow(x, y, r, col, a) {
  if (a <= .005) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, .55)); g.addColorStop(.45, rgba(col, .16)); g.addColorStop(1, rgba(col, 0));
  ctx.globalAlpha *= clamp(a); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
}
/** 固定灯管的金属卡子 */
function clip(x, y, rot = 0) { at(x, y, 1, rot, () => { ctx.fillStyle = '#2b2730'; ctx.fillRect(-7, -4, 14, 8); ctx.fillStyle = '#4a4552'; ctx.fillRect(-7, -4, 14, 2); }); }

// ---------------- 环：没合上的 / 合上的 ----------------
/** 圆环：从正上方顺时针亮 frac 那么多；剩下是没通电的玻璃。o.tip 在缺口那头冒火花 */
function ring(cx, cy, R, frac, col, a = 1, o = {}) {
  const a0 = -Math.PI / 2 + (o.start || 0), w = o.w || 11;
  tube(() => ctx.arc(cx, cy, R, a0, a0 + Math.PI * 2), col, w, 0);   // 整圈玻璃
  if (frac > .002) tube(() => ctx.arc(cx, cy, R, a0, a0 + Math.PI * 2 * clamp(frac)), col, w, a, { glass: false });
  if (o.tip && frac < .998 && frac > .01 && a > .1) { const e = a0 + Math.PI * 2 * frac; spark(cx + Math.cos(e) * R, cy + Math.sin(e) * R, o.t || 0, o.seed || 3, 7, col, R * .18 + 12); }
  if (o.clips !== false) [.15, .5, .85].forEach(u => { const e = a0 + Math.PI * 2 * u; clip(cx + Math.cos(e) * R, cy + Math.sin(e) * R, e); });
}

// ---------------- 霓虹火柴人 ----------------
/** (x,y) 是头的中心；s 缩放；pose: stand / walk / reach / lie / point；o.eyes: open/closed */
function figure(x, y, s, col, a = 1, o = {}) {
  const pose = o.pose || 'stand', ph = o.phase || 0;
  let arms, legs, sp = [[0, 34], [0, 142]];
  const sh = [0, 62], hip = [0, 142];
  if (pose === 'walk') {
    const sw = Math.sin(ph) * 30, lift = Math.max(0, Math.cos(ph)) * 10, lift2 = Math.max(0, -Math.cos(ph)) * 10;
    arms = [[sh, [-sw * .6, 110], [-sw, 150]], [sh, [sw * .6, 110], [sw, 150]]];
    legs = [[hip, [sw * .7, 190 - lift], [sw * 1.1, 236 - lift]], [hip, [-sw * .7, 190 - lift2], [-sw * 1.1, 236 - lift2]]];
  } else if (pose === 'reach') {
    const r = o.reach || [120, -10];   // 伸出去那只手的位置（相对头）
    arms = [[sh, [lerp(0, r[0], .5) + 4, lerp(62, r[1], .5) + 8], r], [sh, [-26, 112], [-16, 156]]];
    legs = [[hip, [18, 190], [30, 236]], [hip, [-14, 190], [-26, 236]]];
  } else if (pose === 'point') {
    arms = [[sh, [40, 70], [o.reach ? o.reach[0] : 90, o.reach ? o.reach[1] : 40]], [sh, [-26, 112], [-16, 156]]];
    legs = [[hip, [14, 190], [22, 236]], [hip, [-14, 190], [-22, 236]]];
  } else {
    arms = [[sh, [-22, 112], [-26, 158]], [sh, [22, 112], [26, 158]]];
    legs = [[hip, [-14, 190], [-24, 236]], [hip, [14, 190], [24, 236]]];
  }
  at(x, y, s, o.rot || 0, () => {
    const w = (o.w || 7) / Math.max(s, .01);
    tube(() => { ctx.moveTo(30, 0); ctx.arc(0, 0, 30, 0, Math.PI * 2); }, col, w, a);
    tube(() => { poly(sp)(); arms.forEach(p => poly(p)()); legs.forEach(p => poly(p)()); }, col, w, a);
    if (o.eyes) {
      const ew = w * .7;
      if (o.eyes === 'closed') tube(() => { ctx.moveTo(-14, 2); ctx.quadraticCurveTo(-8, 8, -2, 2); ctx.moveTo(4, 2); ctx.quadraticCurveTo(10, 8, 16, 2); }, col, ew, a * .9);
      else tube(() => { ctx.moveTo(-9, -1); ctx.arc(-9, -1, 1, 0, 7); ctx.moveTo(11, -1); ctx.arc(11, -1, 1, 0, 7); }, col, ew * 1.4, a);
    }
  });
}
/** 伸出来点按的手（观众的手），指尖在 (x,y) */
function hand(x, y, s, col, a = 1) {
  at(x, y, s, -0.5, () => {
    const w = 8 / s;
    tube(() => {
      ctx.moveTo(0, 0); ctx.lineTo(-10, 0); ctx.quadraticCurveTo(-18, 0, -18, 12); ctx.lineTo(-18, 90);      // 食指左沿
      ctx.moveTo(0, 0); ctx.quadraticCurveTo(10, 0, 10, 12); ctx.lineTo(10, 70);                                  // 食指右沿
      ctx.quadraticCurveTo(28, 56, 40, 74); ctx.quadraticCurveTo(58, 66, 66, 86); ctx.quadraticCurveTo(84, 82, 88, 104); // 弯着的三根指头
      ctx.lineTo(86, 150); ctx.quadraticCurveTo(80, 196, 40, 210); ctx.lineTo(-6, 210); ctx.quadraticCurveTo(-36, 180, -42, 130); ctx.lineTo(-18, 96); // 手掌和拇指
      ctx.moveTo(-6, 210); ctx.lineTo(-6, 300); ctx.moveTo(40, 210); ctx.lineTo(40, 300);                       // 手腕
    }, col, w, a);
  });
}

// ---------------- 小图标（100×100 的框里，中心在原点）：每个是一组笔画 ----------------
const ICON = {
  box: [[[-34, -12], [16, -12], [16, 38], [-34, 38], [-34, -12]], [[-34, -12], [-14, -32], [36, -32], [16, -12]], [[36, -32], [36, 18], [16, 38]]],
  dog: [
    arcPts(-6, 4, 29, 13, Math.PI * .1, Math.PI * 2.1, 30),                                   // 身子
    arcPts(31, -15, 12, 12, Math.PI * .65, Math.PI * 2.65, 18),                                // 头
    [[41, -11], [51, -9], [50, -3], [40, -4]],                                                 // 鼻子
    [[24, -24], [19, -38], [31, -27]],                                                         // 耳朵
    [[-24, 15], [-26, 38]], [[-13, 16], [-12, 38]], [[4, 16], [3, 38]], [[15, 15], [17, 38]], // 四条腿
    bez([-34, -2], [-48, -6], [-48, -26], null, 10),                                           // 尾巴（最后一笔）
  ],
  puzzle: [[[-34, -34], [-10, -34], ...arcPts(0, -38, 10, 10, Math.PI, Math.PI * 2, 10).slice(1), [10, -34], [34, -34], [34, -10], ...arcPts(38, 0, 10, 10, -Math.PI / 2, Math.PI / 2, 10).slice(1), [34, 10], [34, 34], [-34, 34], [-34, -34]]],
  math: 'MATH',
  beads: [bez([-42, -20], [0, 30], [42, -20], null, 14), ...[-30, -15, 0, 15, 30].map(x => arcPts(x, -20 + 0.0119 * (900 - x * x) * 1.3, 8, 8, 0, Math.PI * 2, 12))],
  star: [[[0, -40], [11, -12], [40, -12], [17, 6], [26, 36], [0, 18], [-26, 36], [-17, 6], [-40, -12], [-11, -12], [0, -40]]],
  house: [[[-32, -4], [0, -36], [32, -4]], [[-26, -10], [-26, 34], [26, 34], [26, -10]], [[-8, 34], [-8, 12], [8, 12], [8, 34]]],
  flower: [arcPts(0, -6, 9, 9, 0, Math.PI * 2, 14), ...[0, 1, 2, 3, 4].map(i => { const a = -Math.PI / 2 + i * Math.PI * 2 / 5; return arcPts(Math.cos(a) * 22, -6 + Math.sin(a) * 22, 11, 11, a + Math.PI * .7, a + Math.PI * 2.3, 14); }), [[0, 3], [0, 40]], [[0, 26], [14, 16]]],
};
/** 画图标；p 是画到多少（0..1） */
function icon(name, x, y, s, col, a = 1, p = 1, o = {}) {
  at(x, y, s, 0, () => {
    const w = (o.w || 6) / s;
    if (ICON[name] === 'MATH') {   // 7+8：用灯管数字
      const n = Math.ceil(p * 3), str = '7+8'.slice(0, n);
      numTube('7+8', 0, 0, 60, col, [0, 1, 2].map(i => i < n ? a : 0), { w: w * .9 });
      return;
    }
    strokes(ICON[name], col, w, a, p, { ghost: o.ghost, tip: o.tip, tipT: o.t });
  });
}

// ---------------- 砖墙 ----------------
let BRICK = null;
function makeBricks() {
  const bw = 132, bh = 50, cols = 8, rows = 10;
  const c = mk(bw * cols, bh * rows), g = c.getContext('2d'), r = rng(7);
  g.fillStyle = '#0a080d'; g.fillRect(0, 0, c.width, c.height);
  for (let row = 0; row < rows; row++) {
    const off = row % 2 ? bw / 2 : 0;
    for (let i = -1; i <= cols; i++) {
      const x = i * bw - off, y = row * bh, v = 17 + r() * 12;
      g.fillStyle = `rgb(${v + 8},${v - 2},${v + 3})`; g.fillRect(x + 3, y + 3, bw - 6, bh - 6);
      g.fillStyle = 'rgba(255,255,255,.035)'; g.fillRect(x + 3, y + 3, bw - 6, 2);
      for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,240,255'},${.03 + r() * .04})`; g.fillRect(x + 3 + r() * (bw - 20), y + 3 + r() * (bh - 14), 6 + r() * 26, 3 + r() * 8); }
    }
  }
  BRICK = c;
}
/** 在当前镜头下铺满砖墙 */
function wall(dim = 1) {
  ctx.save();
  const pat = ctx.createPattern(BRICK, 'repeat');
  ctx.fillStyle = pat; ctx.fillRect(-8000, -4000, 18000, 9000);
  if (dim < 1) { ctx.fillStyle = `rgba(0,0,0,${1 - dim})`; ctx.fillRect(-8000, -4000, 18000, 9000); }
  ctx.restore();
}
/** 镜头：墙面坐标 (x,y) 放到屏幕 (960,430)，放大 s */
function cam(x, y, s, rot = 0) { ctx.translate(W / 2, FLOOR * .58); if (rot) ctx.rotate(rot); ctx.scale(s * W / 1920, s * W / 1920); ctx.translate(-x, -y); }

// ---------------- 字幕（地面上，安全区内） ----------------
const CAPX = 864 * W / 1920, CAPY = 872 * H / 1080;
const CAPS = [];
const FRAME_TEXTS = [];
function pushText(id, text, x0, y0, w, h) {
  // 换算成屏幕坐标（镜头、缩放都算进去）
  const m = ctx.getTransform(), a = m.transformPoint({ x: x0, y: y0 }), b = m.transformPoint({ x: x0 + w, y: y0 + h });
  FRAME_TEXTS.push({ id, text, x0: Math.min(a.x, b.x), y0: Math.min(a.y, b.y), x1: Math.max(a.x, b.x), y1: Math.max(a.y, b.y) });
}
/** 字幕：hl 是要在下面亮一条粉色灯管的词 */
function cap(id, str, a, b, hl, col = NE.pink) { CAPS.push({ id, str, a, b, hl, col }); }
function drawCaps(t) {
  for (const c of CAPS) {
    if (t < c.a || t > c.b + .12) continue;
    const al = Math.min(seg(t, c.a, c.a + .15), 1 - seg(t, c.b, c.b + .12));
    const size = 60, rise = (1 - E.out(seg(t, c.a, c.a + .25))) * 12;
    ctx.save(); ctx.globalAlpha = al;
    ctx.font = `900 ${size}px ${SANS}`; ctx.textAlign = 'center';
    const y = CAPY + rise, w = ctx.measureText(c.str).width;
    ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(4,3,8,.94)'; ctx.lineWidth = 15; ctx.strokeText(c.str, CAPX, y);
    ctx.shadowColor = 'rgba(255,255,255,.55)'; ctx.shadowBlur = 12; ctx.fillStyle = '#fff'; ctx.fillText(c.str, CAPX, y); ctx.shadowBlur = 0;
    if (c.hl && c.str.includes(c.hl)) {
      const x0 = CAPX - w / 2 + ctx.measureText(c.str.slice(0, c.str.indexOf(c.hl))).width, k = ctx.measureText(c.hl).width;
      const p = E.out(seg(t, c.a + .2, c.a + .55));
      tube(() => { ctx.moveTo(x0 + 4, y + 22); ctx.lineTo(x0 + 4 + (k - 8) * p, y + 22); }, c.col, 6, p > 0 ? flick(t, 77) : 0, { glass: false });
    }
    ctx.restore();
    if (al > .5) pushText(c.id, c.str, CAPX - w / 2, y - size, w, size * 1.3);
  }
}

// ---------------- 地面：倒影 + 水洼 + 雨 ----------------
function rain(t, a = 1) {
  if (a <= 0) return;
  ctx.save(); ctx.lineCap = 'round';
  for (let i = 0; i < 150; i++) {
    const near = hash(i * 5.9) < .3;                       // 近处的大雨点：更粗、更快、更亮
    const sp = (near ? 2000 : 1350) + hash(i * 3.1) * 500, len = near ? 70 + hash(i) * 45 : 34 + hash(i) * 28;
    const x0 = hash(i * 7.3) * (W + 300), y = ((hash(i * 1.7) * (FLOOR + 200) + t * sp) % (FLOOR + 200)) - 100;
    const x = (x0 - (y + 100) * .12) % (W + 300);
    const g = ctx.createLinearGradient(x, y, x - len * .12, y + len);
    g.addColorStop(0, 'rgba(225,232,255,0)'); g.addColorStop(1, near ? 'rgba(235,240,255,.75)' : 'rgba(215,225,255,.5)');
    ctx.strokeStyle = g; ctx.globalAlpha = a * (near ? .85 : .6); ctx.lineWidth = near ? 3.4 : 2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - len * .12, y + len); ctx.stroke();
  }
  ctx.restore();
}
let SCN = null, REF = null;
function floor(t, fa = 1) {
  if (fa <= 0.003) return;
  const fh = H - FLOOR;
  ctx.save(); ctx.globalAlpha = fa;
  const g = ctx.createLinearGradient(0, FLOOR, 0, H); g.addColorStop(0, '#0e0c12'); g.addColorStop(1, '#040306');
  ctx.fillStyle = g; ctx.fillRect(0, FLOOR, W, fh);
  // 倒影：墙脚那一截上下翻过来，糊一点
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = fa * .5; ctx.filter = 'blur(5px)';
  ctx.translate(0, FLOOR * 2); ctx.scale(1, -1);
  ctx.drawImage(SCN, 0, FLOOR - fh, W, fh, 0, FLOOR - fh, W, fh);
  ctx.restore();
  // 越往下越黑
  const g2 = ctx.createLinearGradient(0, FLOOR, 0, H); g2.addColorStop(0, 'rgba(6,5,9,.15)'); g2.addColorStop(1, 'rgba(6,5,9,.92)');
  ctx.fillStyle = g2; ctx.fillRect(0, FLOOR, W, fh);
  ctx.fillStyle = 'rgba(255,255,255,.05)'; ctx.fillRect(0, FLOOR, W, 2);
  // 水洼里的横向纹 + 雨点溅起的圈
  const r = rng(21);
  for (let i = 0; i < 60; i++) { const y = FLOOR + 6 + r() * (fh - 10); ctx.fillStyle = `rgba(0,0,0,${.2 + r() * .3})`; ctx.fillRect(r() * W, y, 80 + r() * 260, 2); }
  ctx.strokeStyle = 'rgba(210,220,255,.34)'; ctx.lineWidth = 1.8;
  for (let i = 0; i < 26; i++) {
    const per = .9 + hash(i * 4.4) * .8, ph = ((t + hash(i * 2.2) * per) % per) / per, k = Math.floor((t + hash(i * 2.2) * per) / per);
    const x = hash(i * 9.1 + k * 3.3) * W, y = FLOOR + 30 + hash(i * 5.7 + k * 1.1) * (fh - 60), rr = 4 + ph * 34;
    ctx.globalAlpha = fa * (1 - ph) * .9; ctx.beginPath(); ctx.ellipse(x, y, rr, rr * .22, 0, 0, Math.PI * 2); ctx.stroke();
    if (ph < .16) {   // 刚落下那一下：溅起几滴
      const u = ph / .16; ctx.globalAlpha = fa * (1 - u) * .8; ctx.lineWidth = 2;
      for (let j = -2; j <= 2; j++) { ctx.beginPath(); ctx.moveTo(x + j * 4, y - 2); ctx.lineTo(x + j * (6 + u * 10), y - 6 - u * 16 + Math.abs(j) * 3); ctx.stroke(); }
      ctx.lineWidth = 1.8;
    }
  }
  ctx.restore();
}

// ---------------- 事件、场景、转场 ----------------
const EV = []; window.EV = EV;
function ev(t, s, o = {}) { EV.push({ t: +t.toFixed(3), s, ...o }); }
const SCENES = [];   // {t0, t1, draw(t)}
const TRANS = [];    // {t0, t1, a, b, kind(p, A, B, t)}
const BUF = [null, null];
function drawTo(c, fn, t) { const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none'; g.clearRect(0, 0, W, H); const prev = ctx; ctx = g; ctx.save(); fn(t); ctx.restore(); ctx = prev; return c; }
window.FLOORA = () => 1;      // 地面可见度（钻进缺口时淡掉）
window.RAINA = () => 1;
window.OVER = null;           // 地面之后、字幕之前的叠加层（掉在地上的碎玻璃、关注牌）
function render(t) {
  FRAME_TEXTS.length = 0; RT = t;
  const ft = window.WARP ? window.WARP(t) : t;
  // 1) 墙面画进 SCN
  const tr = TRANS.find(x => ft >= x.t0 && ft < x.t1);
  const g = SCN.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none';
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  ctx = g;
  if (tr) {
    const p = seg(ft, tr.t0, tr.t1);
    const A = drawTo(BUF[0], tr.a, ft), B = drawTo(BUF[1], tr.b, ft); FRAME_TEXTS.length = 0;
    ctx = g; ctx.save(); tr.kind(p, A, B, ft); ctx.restore();
  } else {
    const s = SCENES.find(x => ft >= x.t0 && ft < x.t1) || SCENES[SCENES.length - 1];
    ctx.save(); s.draw(ft); ctx.restore();
  }
  ctx = g; rain(t, window.RAINA(ft));
  // 2) 合成到屏幕：墙 + 地面 + 叠加 + 字幕
  ctx = MAIN; MAIN.setTransform(1, 0, 0, 1, 0, 0); MAIN.globalAlpha = 1; MAIN.globalCompositeOperation = 'source-over'; MAIN.filter = 'none';
  MAIN.drawImage(SCN, 0, 0);
  // 顶上压暗一点，像夜空压下来
  const vg = MAIN.createLinearGradient(0, 0, 0, FLOOR); vg.addColorStop(0, 'rgba(0,0,0,.45)'); vg.addColorStop(.3, 'rgba(0,0,0,0)'); MAIN.fillStyle = vg; MAIN.fillRect(0, 0, W, FLOOR);
  floor(t, window.FLOORA(ft));
  if (window.OVER) { MAIN.save(); window.OVER(ft); MAIN.restore(); }
  const vig = MAIN.createRadialGradient(W / 2, H * .45, H * .45, W / 2, H * .45, W * .72); vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(0,0,0,.5)'); MAIN.fillStyle = vig; MAIN.fillRect(0, 0, W, H);
  drawCaps(t);
}
const TR = {
  /** 黑场：A 断电、短暂全黑、B 自己通电（B 场景里用 powerOn 做） */
  cut(p, A, B) { ctx.drawImage(p < .5 ? A : B, 0, 0); },
  fade(p, A, B) { ctx.drawImage(A, 0, 0); ctx.globalAlpha = E.sine(p); ctx.drawImage(B, 0, 0); ctx.globalAlpha = 1; },
  /** 甩镜头：横向带动态模糊 */
  whip(p, A, B, dir = 1) {
    const e = E.io(p), off = e * W * dir, n = 7, blur = Math.sin(Math.PI * p) * 160;
    for (let i = 0; i < n; i++) {
      const d = (i / (n - 1) - .5) * blur;
      ctx.globalAlpha = 1 / n * 1.6; ctx.globalCompositeOperation = i ? 'lighter' : 'source-over';
      ctx.drawImage(A, -off + d, 0); ctx.drawImage(B, W * dir - off + d, 0);
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  },
  /** 三面翻广告牌：竖条一条条翻过去 */
  slats(p, A, B) {
    const n = 12, sw = W / n;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < n; i++) {
      const q = clamp(p * 1.55 - i * .045), th = E.io(q) * Math.PI, c = Math.cos(th), img = th < Math.PI / 2 ? A : B, k = Math.abs(c);
      const cx = i * sw + sw / 2;
      ctx.save(); ctx.translate(cx, 0); ctx.scale(Math.max(k, .02), 1);
      ctx.drawImage(img, i * sw, 0, sw, H, -sw / 2, 0, sw, H);
      ctx.fillStyle = `rgba(0,0,0,${(1 - k) * .75})`; ctx.fillRect(-sw / 2, 0, sw, H);
      ctx.restore();
      ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(i * sw - 1, 0, 2, H);
    }
  },
};
window.render = render;
window.TEXTS = t => { render(t); return FRAME_TEXTS.slice(); };

async function boot() {
  for (const f of [`900 60px ${SANS}`, `700 60px ${SANS}`, `800 60px ${SANS}`, `700 60px ${SERIF}`, `900 60px ${SERIF}`]) { try { await document.fonts.load(f, '这集停在最要命的一秒你的手已经点了下一集不是剧多好看是它没演完年每人发二十个小任务一半做到最投入时被喊停事后回忆没做完的多记住九成后人反复重做记得更牢站不住站得住的是就想回去做完红点下集预告都靠它睡前脑子停不下来也是它把明天的事写下来平均早分钟睡着更精彩蔡格尼克心理学家人里汇总研究关注我第集回消息交报告0123456789'); } catch (e) {} }
  await document.fonts.ready;
  makeBricks(); SCN = mk(); BUF[0] = mk(); BUF[1] = mk();
  EV.sort((a, b) => a.t - b.t);
  render(parseFloat(QS.get('t') || '0'));
  window.READY = true;
}
