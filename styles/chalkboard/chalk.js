// ============================================================
// 粉笔黑板引擎：纯 Canvas 2D，画幅由网址里的 ?w=&h= 决定（竖屏 1080×1920、横屏 1920×1080）
// 画法：粉笔先画到透明层（填充层 F、线条层 L、遮挡层 M），用颗粒图“啃”出粉笔质感，再叠到黑板上
// ============================================================
const QS = new URLSearchParams(location.search);
const W = +(QS.get('w') || 1080), H = +(QS.get('h') || 1920), PI = Math.PI, TAU = PI * 2;
const cv = document.getElementById('cv'), X = cv.getContext('2d');
function mk() { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; }
const cF = mk(), cL = mk(), cM = mk(), cA = mk(), cBG = mk();
const F = cF.getContext('2d'), L = cL.getContext('2d'), M = cM.getContext('2d'), A = cA.getContext('2d'), BG = cBG.getContext('2d');

const WH = '#f6f2e6', YE = '#ffd85c', PK = '#ff8f78', BL = '#9fd3ec', GR = '#b9e08e';
const KAI = "'LXGW WenKai','KaiTi','STKaiti','Kaiti SC',serif";   // 霞鹜文楷，SIL OFL 1.1，随 npm install 安装
const NUM = KAI;

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, p) => a + (b - a) * p;
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = s + 0x6D2B79F5 | 0; let x = Math.imul(s ^ s >>> 15, 1 | s); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; }
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
function noise(x, seed = 0) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i + seed * 57.3), hash(i + 1 + seed * 57.3), u) * 2 - 1; }
function rgba(h, a) { const n = parseInt(h.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; }

// ---------------- 变换（手动乘到点上，线条抖动保持屏幕尺度） ----------------
let T = [1, 0, 0, 1, 0, 0];
const tp = p => [T[0] * p[0] + T[2] * p[1] + T[4], T[1] * p[0] + T[3] * p[1] + T[5]];
const tsc = () => Math.hypot(T[0], T[1]);
function at(x, y, rot, s, fn, fx = 1) {
  const o = T, c = Math.cos(rot) * s, sn = Math.sin(rot) * s, m = [c * fx, sn * fx, -sn, c, x, y];
  T = [o[0] * m[0] + o[2] * m[1], o[1] * m[0] + o[3] * m[1], o[0] * m[2] + o[2] * m[3], o[1] * m[2] + o[3] * m[3], o[0] * m[4] + o[2] * m[5] + o[4], o[1] * m[4] + o[3] * m[5] + o[5]];
  try { fn(); } finally { T = o; }
}

// ---------------- 取点 ----------------
function ell(cx, cy, rx, ry, a0 = 0, a1 = TAU, n) { n = n || Math.max(10, Math.ceil(Math.abs(a1 - a0) * Math.max(rx, ry) / 10)); const o = []; for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); o.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return o; }
function qd(p0, p1, p2, n = 16) { const o = []; for (let i = 0; i <= n; i++) { const u = i / n, v = 1 - u; o.push([v * v * p0[0] + 2 * v * u * p1[0] + u * u * p2[0], v * v * p0[1] + 2 * v * u * p1[1] + u * u * p2[1]]); } return o; }
function rrect(x, y, w, h, r) { return [].concat(ell(x + w - r, y + r, r, r, -PI / 2, 0, 6), ell(x + w - r, y + h - r, r, r, 0, PI / 2, 6), ell(x + r, y + h - r, r, r, PI / 2, PI, 6), ell(x + r, y + r, r, r, PI, PI * 1.5, 6)); }
function sm(pts, closed = false, seg = 8) {   // Catmull-Rom
  const n = pts.length, o = [], g = i => closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2);
    for (let k = 0; k < seg; k++) { const u = k / seg, u2 = u * u, u3 = u2 * u; o.push([0, 1].map(d => 0.5 * (2 * p1[d] + (-p0[d] + p2[d]) * u + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * u2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * u3))); }
  }
  if (!closed) o.push(pts[n - 1]);
  return o;
}
function tube(pts, w, smooth = true) {   // 沿折线的圆头“胶囊”
  const P = smooth ? sm(pts) : pts, n = P.length, l = [], r = [];
  for (let i = 0; i < n; i++) {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d;
    l.push([P[i][0] + nx * w / 2, P[i][1] + ny * w / 2]); r.push([P[i][0] - nx * w / 2, P[i][1] - ny * w / 2]);
  }
  const e = P[n - 1], e0 = P[n - 2], ae = Math.atan2(e[1] - e0[1], e[0] - e0[0]), s = P[0], s1 = P[1], as = Math.atan2(s[1] - s1[1], s[0] - s1[0]);
  return [].concat(l, ell(e[0], e[1], w / 2, w / 2, ae + PI / 2, ae - PI / 2, 6), r.reverse(), ell(s[0], s[1], w / 2, w / 2, as + PI / 2, as - PI / 2, 6));
}

// ---------------- 粉笔笔触 ----------------
let SEED = 1;
function resample(P, step) { const o = [P[0]]; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / step)); for (let k = 1; k <= n; k++) o.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]); } return o; }
function trace(ctx, P) { ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) ctx.lineTo(P[i][0], P[i][1]); }
function stroke(pts, o = {}) {
  const ctx = o.ctx || L, seed = o.seed ?? (SEED += 1.37), w = (o.w ?? 5) * tsc(), amp = o.amp ?? 1.5, a = o.a ?? 0.95;
  const P = resample(pts.map(tp), 8);
  const J = P.map((p, i) => [p[0] + noise(i / 5 + seed * 7.1, seed) * amp, p[1] + noise(i / 5 + seed * 3.3, seed + 9) * amp]);
  const J2 = J.map((p, i) => [p[0] + noise(i / 3 + seed, seed + 4) * w * 0.4, p[1] + noise(i / 3 + seed, seed + 6) * w * 0.4]);
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = o.c || WH; if (o.dash) ctx.setLineDash(o.dash);
  ctx.globalAlpha = a; ctx.lineWidth = w; trace(ctx, J); ctx.stroke();
  ctx.globalAlpha = a * 0.4; ctx.lineWidth = w * 0.6; trace(ctx, J2); ctx.stroke();
  ctx.restore();
}
function shape(pts, o = {}) {
  const P = pts.map(tp);
  if (o.erase !== false) {
    for (const c of [F, L]) { c.save(); c.globalCompositeOperation = 'destination-out'; trace(c, P); c.closePath(); c.fill(); c.restore(); }
    M.fillStyle = '#fff'; trace(M, P); M.closePath(); M.fill();
  }
  if (o.fill) {
    F.save(); trace(F, P); F.closePath();
    const fa = o.fa ?? 0.22;
    if (o.vol) { const [lx, ly] = tp([o.vol[0], o.vol[1]]), r = o.vol[2] * tsc(), g = F.createRadialGradient(lx, ly, 0, lx, ly, r); g.addColorStop(0, rgba(o.fill, Math.min(1, fa * 2.3))); g.addColorStop(0.55, rgba(o.fill, fa)); g.addColorStop(1, rgba(o.fill, fa * 0.35)); F.fillStyle = g; }
    else if (o.grad) F.fillStyle = o.grad(F);
    else F.fillStyle = rgba(o.fill, fa);
    F.fill(); F.restore();
  }
  if (o.w !== 0) stroke(pts.concat([pts[0]]), o);
}
function hole(pts) { const P = pts.map(tp); for (const c of [F, L]) { c.save(); c.globalCompositeOperation = 'destination-out'; trace(c, P); c.closePath(); c.fill(); c.restore(); } }
function dot(x, y, r, c = WH, a = 1) { const [px, py] = tp([x, y]); L.save(); L.globalAlpha = a; L.fillStyle = c; L.beginPath(); L.arc(px, py, r * tsc(), 0, TAU); L.fill(); L.restore(); }
function hatch(pts, ang, gap, o = {}) {   // 在多边形里排线（画在填充层）
  const P = pts.map(tp); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of P) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2, dx = Math.cos(ang), dy = Math.sin(ang), keep = T;
  F.save(); trace(F, P); F.closePath(); F.clip(); T = [1, 0, 0, 1, 0, 0];
  for (let d = -R; d <= R; d += gap * tsc.call(null) || gap) { const ox = cx - dy * d, oy = cy + dx * d; stroke([[ox - dx * R, oy - dy * R], [ox + dx * R, oy + dy * R]], Object.assign({ ctx: F, w: 4, a: 0.5 }, o)); }
  T = keep; F.restore();
}
function txt(s, x, y, size, o = {}) {
  const [px, py] = tp([x, y]), sc = tsc(), c = o.c || WH, a = o.a ?? 0.97, ctx = o.ctx || L;
  ctx.save(); ctx.translate(px, py); ctx.rotate((o.rot || 0) + Math.atan2(T[1], T[0]));
  ctx.font = `${o.wt || 500} ${size * sc}px ${o.font || KAI}`; ctx.textAlign = o.align || 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = ctx.strokeStyle = c; ctx.lineJoin = 'round'; ctx.lineWidth = size * sc * (o.sw ?? 0.035);
  ctx.globalAlpha = a; ctx.strokeText(s, 0, 0); ctx.fillText(s, 0, 0);
  ctx.globalAlpha = a * 0.35; ctx.fillText(s, 1.6, 1.2);
  ctx.restore();
}
function tw(s, size, font = KAI) { L.save(); L.font = `500 ${size}px ${font}`; const w = L.measureText(s).width; L.restore(); return w; }
function arrow(pts, o = {}) {   // 末端带箭头
  stroke(pts, o); const n = pts.length, e = pts[n - 1], b = pts[Math.max(0, n - 4)], a = Math.atan2(e[1] - b[1], e[0] - b[0]), h = o.head || 22;
  stroke([[e[0] - Math.cos(a - 0.5) * h, e[1] - Math.sin(a - 0.5) * h], e, [e[0] - Math.cos(a + 0.5) * h, e[1] - Math.sin(a + 0.5) * h]], Object.assign({}, o, { dash: null }));
}
// ---------------- 颗粒 ----------------
let GRAIN_L, GRAIN_F;
function makeGrain() {
  GRAIN_L = mk(); let g = GRAIN_L.getContext('2d'), r = rng(11);
  for (let i = 0; i < 240000; i++) { g.fillStyle = `rgba(0,0,0,${0.3 + r() * 0.7})`; const s = 1 + r() * 1.5; g.fillRect(r() * W, r() * H, s, s); }
  g.lineCap = 'round';
  for (let i = 0; i < 14000; i++) { const x = r() * W, y = r() * H, a = -0.5 + r() * 0.3, l = 5 + r() * 16; g.strokeStyle = `rgba(0,0,0,${0.25 + r() * 0.5})`; g.lineWidth = 0.8 + r() * 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  GRAIN_F = mk(); g = GRAIN_F.getContext('2d'); r = rng(23);
  for (let i = 0; i < 330000; i++) { g.fillStyle = `rgba(0,0,0,${0.25 + r() * 0.75})`; const s = 1 + r() * 1.9; g.fillRect(r() * W, r() * H, s, s); }
  g.lineCap = 'round';
  for (let i = 0; i < 22000; i++) { const x = r() * W, y = r() * H, a = -0.72 + r() * 0.25, l = 14 + r() * 46; g.strokeStyle = `rgba(0,0,0,${0.2 + r() * 0.5})`; g.lineWidth = 0.8 + r() * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
}
// ---------------- 黑板 ----------------
function makeBoard(ghosts) {
  const g = BG, r = rng(5);
  const gr = g.createRadialGradient(W * 0.48, H * 0.42, 100, W * 0.5, H * 0.5, Math.hypot(W, H) * 0.57);
  gr.addColorStop(0, '#2d5246'); gr.addColorStop(0.6, '#234238'); gr.addColorStop(1, '#152a23');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // 黑板擦抹过的雾痕
  g.save(); g.filter = 'blur(16px)'; g.lineCap = 'round';
  for (let i = 0; i < 70; i++) {
    const x = r() * W, y = r() * H, l = 200 + r() * 520, a = -0.25 + r() * 0.5 + (r() < 0.2 ? 1.2 : 0), bend = (r() - 0.5) * 120;
    g.strokeStyle = `rgba(235,240,230,${0.012 + r() * 0.03})`; g.lineWidth = 50 + r() * 110;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l / 2 - Math.sin(a) * bend, y + Math.sin(a) * l / 2 + Math.cos(a) * bend, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  g.restore();
  // 没擦干净的旧字
  g.save(); g.filter = 'blur(2.5px)';
  for (const [s, x, y, size, rot, a, font] of ghosts) { g.save(); g.translate(x, y); g.rotate(rot); g.font = `bold ${size}px ${font || NUM}`; g.fillStyle = `rgba(240,240,230,${a})`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, 0); g.restore(); }
  g.restore();
  // 抹痕里的细擦丝
  g.lineCap = 'round';
  for (let i = 0; i < 1500; i++) { const x = r() * W, y = r() * H, a = -0.2 + r() * 0.4, l = 30 + r() * 150; g.strokeStyle = `rgba(240,245,235,${0.01 + r() * 0.03})`; g.lineWidth = 0.8 + r() * 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  for (let i = 0; i < 42000; i++) { const d = r() < 0.35; g.fillStyle = d ? `rgba(0,0,0,${0.04 + r() * 0.1})` : `rgba(240,245,235,${0.02 + r() * 0.07})`; const s = 1 + r() * 1.6; g.fillRect(r() * W, r() * H, s, s); }
  const v = g.createRadialGradient(W / 2, H / 2, Math.hypot(W, H) * 0.236, W / 2, H / 2, Math.hypot(W, H) * 0.535); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.38)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
}
function woodBorder() {
  const gx = BG, r = rng(91), B = 22;
  for (const [x, y, w, h, hz] of [[0, 0, W, B, 1], [0, H - B, W, B, 1], [0, 0, B, H, 0], [W - B, 0, B, H, 0]]) {
    const gd = hz ? gx.createLinearGradient(0, y, 0, y + h) : gx.createLinearGradient(x, 0, x + w, 0); gd.addColorStop(0, '#a87644'); gd.addColorStop(1, '#7d532b'); gx.fillStyle = gd; gx.fillRect(x, y, w, h);
    gx.save(); gx.beginPath(); gx.rect(x, y, w, h); gx.clip();
    for (let i = 0; i < (hz ? w : h) / 8; i++) { gx.strokeStyle = `rgba(60,34,14,${0.08 + r() * 0.16})`; gx.lineWidth = 0.8 + r() * 1.4; gx.beginPath(); const xx = x + r() * w, yy = y + r() * h, l = 80 + r() * 300; gx.moveTo(xx, yy); gx.lineTo(xx + (hz ? l : 0), yy + (hz ? 0 : l)); gx.stroke(); }
    gx.restore();
  }
  let s = gx.createLinearGradient(0, B, 0, B + 26); s.addColorStop(0, 'rgba(0,0,0,0.45)'); s.addColorStop(1, 'rgba(0,0,0,0)'); gx.fillStyle = s; gx.fillRect(B, B, W - 2 * B, 26);
  s = gx.createLinearGradient(B, 0, B + 22, 0); s.addColorStop(0, 'rgba(0,0,0,0.4)'); s.addColorStop(1, 'rgba(0,0,0,0)'); gx.fillStyle = s; gx.fillRect(B, B, 22, H - 2 * B);
}

// ---------------- 一组粉笔 / 按进度画 ----------------
function sd(k) { SEED = k; }
// 组内后画的会挡住先画的；整组会挡住之前的组
function G(fn, alpha = 1) {   // 一组粉笔；alpha 整组透明度
  if (alpha <= 0.004) return;
  for (const c of [F, L, M]) c.clearRect(0, 0, W, H);
  fn();
  F.save(); F.globalCompositeOperation = 'destination-out'; F.drawImage(GRAIN_F, 0, 0); F.restore();
  L.save(); L.globalCompositeOperation = 'destination-out'; L.drawImage(GRAIN_L, 0, 0); L.restore();
  A.save(); A.globalCompositeOperation = 'destination-out'; A.drawImage(cM, 0, 0); A.restore();
  A.save(); A.globalAlpha = alpha; A.drawImage(cF, 0, 0); A.drawImage(cL, 0, 0); A.restore();
}
function part(pts, p) {
  if (p >= 1) return pts; const ls = []; let tot = 0;
  for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); ls.push(l); tot += l; }
  let d = tot * p; const o = [pts[0]];
  for (let i = 1; i < pts.length; i++) { if (d >= ls[i - 1]) { o.push(pts[i]); d -= ls[i - 1]; } else { const u = d / ls[i - 1]; o.push([lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)]); break; } }
  return o;
}
function SP(pts, p, o) {   // 画到 p 为止，返回笔尖位置
  if (p <= 0) return null; const q = part(pts, p); if (q.length < 2) return q[0];
  const l = Math.hypot(q[q.length - 1][0] - q[0][0], q[q.length - 1][1] - q[0][1]); if (q.length === 2 && l < 2) return q[1];
  stroke(q, o); return q[q.length - 1];
}
function txtP(s, x, y, size, o = {}, p = 1) {   // 从左往右写出来
  if (p <= 0) return null; const w = tw(s, size, o.font || KAI); if (p >= 1) { txt(s, x, y, size, o); return null; }
  const [px, py] = tp([x, y]), sc = tsc(), ctx = L, x0 = (o.align === 'left' ? px : px - w * sc / 2);
  ctx.save(); ctx.beginPath(); ctx.rect(x0 - 10, py - size * sc, (w * sc + 20) * p, size * sc * 2); ctx.clip(); txt(s, x, y, size, o); ctx.restore();
  return [(o.align === 'left' ? x : x - w / 2) + w * p, y];
}
function chalkTip(x, y) { at(x, y, 0.6, 1, () => shape(rrect(-8, -44, 16, 44, 4), { fill: WH, fa: 1, w: 3 })); }
function eraser(x, y, rot = 0) { at(x, y, rot, 1, () => { shape(rrect(-78, -6, 156, 26, 5), { fill: WH, fa: 0.55, w: 3 }); shape(rrect(-78, -40, 156, 36, 8), { fill: YE, fa: 0.7, c: YE, w: 4 }); stroke([[-64, -30], [64, -30]], { c: WH, w: 3, a: 0.5 }); }); }
function tag(x, y, w, h, s, size, c, font) { stroke(rrect(x, y, w, h, 20).concat([[x + w - 20, y]]), { c, w: 6 }); txt(s, x + w / 2, y + h / 2 + 2, size, { c, font }); }
function dashRect(x, y, w, h, p, o) { const pts = [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]]; SP(pts, p, o); }
const HAZE = [];
function haze(x, y, w, h, a) { if (a > 0.003) HAZE.push([x, y, w, h, a]); }

// ---------------- 合成 ----------------
function compose() {
  X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.filter = 'none';
  X.drawImage(cBG, 0, 0);
  if (HAZE.length) { X.save(); X.filter = 'blur(22px)'; for (const [x, y, w, h, a] of HAZE) { X.fillStyle = `rgba(235,240,230,${a})`; X.fillRect(x, y, w, h); } X.restore(); }
  X.save(); X.filter = 'blur(9px)'; X.globalAlpha = 0.33; X.drawImage(cA, 0, 0); X.restore();
  X.save(); X.filter = 'blur(2px)'; X.globalAlpha = 0.3; X.drawImage(cA, 0, 0); X.restore();
  X.drawImage(cA, 0, 0);
}
