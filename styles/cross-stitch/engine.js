// ============================================================
// 十字绣 · 绣绷红线 引擎：一整块十字绣布（aida 布）是“世界”，镜头在上面推拉平移；
// 十字针（文字 / 图形都能一针一针绣出来）、回针勾边的衣服、红线、绣绷、缝衣针、织唛布标；字幕是缝了红色虚线的布标
// render(t) 是 t 的纯函数；页面约定：window.render / DUR / EV / TEXTS / READY
// 抖音安全区：x 134–1594，y 119–929；画面中心 x 864；字幕中心 (864, 880)
// ============================================================
const QS = new URLSearchParams(location.search);
const W = +(QS.get('w') || 1920), H = +(QS.get('h') || 1080);
const cv = document.getElementById('cv');
cv.width = W; cv.height = H; document.body.style.width = W + 'px'; document.body.style.height = H + 'px';
const MAIN = cv.getContext('2d');
let ctx = MAIN;

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, p) => a + (b - a) * p;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const E = {
  out: p => 1 - Math.pow(1 - clamp(p), 3),
  in: p => Math.pow(clamp(p), 3),
  io: p => { p = clamp(p); return p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; },
  sine: p => .5 - .5 * Math.cos(Math.PI * clamp(p)),
  back: (p, k = 1.7) => { p = clamp(p) - 1; return 1 + (k + 1) * p * p * p + k * p * p; },
};
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = s + 0x6D2B79F5 | 0; let x = Math.imul(s ^ s >>> 15, 1 | s); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; }
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

const SANS = "'Noto Sans SC Variable','Microsoft YaHei',sans-serif";
const MONO = "'Mono','Noto Sans SC Variable',monospace";
const INK = '#2a2320', CLOTH = '#efe8d8', LABEL = '#fbf8f0', HL = '#c8202c';
// 线的颜色：[亮面, 暗面]
const TH = {
  red: ['#d22a36', '#8a0f18'], navy: ['#2d4775', '#15264a'], grey: ['#b3ada2', '#837d73'], pink: ['#b44c69', '#6e2a3c'],
  gold: ['#e3aa3e', '#97661a'], cream: ['#fbf6ea', '#cfc6b3'], green: ['#3f7a55', '#20462f'],
};
const CX = 864, CY = 470;

function at(x, y, s, rot, fn) { ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); if (s !== 1) ctx.scale(s, s); try { fn(); } finally { ctx.restore(); } }
function alpha(a, fn) { if (a <= 0.003) return; ctx.save(); ctx.globalAlpha *= clamp(a); try { fn(); } finally { ctx.restore(); } }
function mk(w = W, h = H) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function rr(x, y, w, h, r, g = ctx) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function radial(x, y, r, stops, g = ctx) { const gr = g.createRadialGradient(x, y, 0, x, y, Math.max(1, r)); stops.forEach(s => gr.addColorStop(s[0], s[1])); return gr; }
function linear(x0, y0, x1, y1, stops, g = ctx) { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(s => gr.addColorStop(s[0], s[1])); return gr; }
function text(str, x, y, o = {}) {
  ctx.save(); ctx.font = `${o.weight || 700} ${o.size || 40}px ${o.font || SANS}`; ctx.textAlign = o.align || 'center'; ctx.textBaseline = o.base || 'middle';
  if (o.spacing) ctx.letterSpacing = o.spacing + 'px';
  if (o.stroke) { ctx.lineJoin = 'round'; ctx.strokeStyle = o.stroke; ctx.lineWidth = o.sw || 10; ctx.strokeText(str, x, y); }
  ctx.fillStyle = o.col || INK; ctx.fillText(str, x, y); ctx.restore();
}
function tw(str, size, weight = 700, font = SANS) { ctx.save(); ctx.font = `${weight} ${size}px ${font}`; const w = ctx.measureText(str).width; ctx.restore(); return w; }

// ---------------- 布 ----------------
let CLOTHPAT = null, CLOTHIMG = null, GRAIN = null;
const GRID = 16;   // aida 布一格 16 像素（世界坐标）
function makeCloth() {
  const S = 512; CLOTHIMG = mk(S, S); const g = CLOTHIMG.getContext('2d'), R = rng(3);
  g.fillStyle = CLOTH; g.fillRect(0, 0, S, S);
  // 织纹：每格四周是凸起的经纬线，中间是孔
  for (let x = 0; x < S; x += GRID) for (let y = 0; y < S; y += GRID) {
    const k = .9 + R() * .2;
    g.fillStyle = `rgba(255,252,242,${.35 * k})`; g.fillRect(x + 2, y + 2, GRID - 4, 5); g.fillRect(x + 2, y + 2, 5, GRID - 4);
    g.fillStyle = `rgba(150,128,96,${.12 * k})`; g.fillRect(x + 2, y + GRID - 6, GRID - 4, 3); g.fillRect(x + GRID - 6, y + 2, 3, GRID - 4);
    g.fillStyle = `rgba(110,92,66,${.32 + R() * .18})`; g.fillRect(x - 1.5, y - 1.5, 3.2, 3.2);
  }
  // 大块的浅色不均
  for (let i = 0; i < 40; i++) {
    const x = R() * S, y = R() * S, r = 30 + R() * 90;
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { g.fillStyle = radial(x + ox, y + oy, r, [[0, R() > .5 ? 'rgba(120,95,60,.05)' : 'rgba(255,255,250,.08)'], [1, 'rgba(0,0,0,0)']], g); g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2); }
  }
  // 几根散落的纤维
  g.lineWidth = .8;
  for (let i = 0; i < 60; i++) { const x = R() * S, y = R() * S, a = R() * 6, l = 6 + R() * 18; g.strokeStyle = `rgba(140,118,86,${.15 + R() * .15})`; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .6 + 3, y + Math.sin(a) * l * .6, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  CLOTHPAT = ctx.createPattern(CLOTHIMG, 'repeat');
  GRAIN = mk(512, 512); const n = GRAIN.getContext('2d'), id = n.createImageData(512, 512), R2 = rng(9);
  for (let i = 0; i < id.data.length; i += 4) { const v = R2() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
  n.putImageData(id, 0, 0);
}
function cloth(v) { ctx.fillStyle = CLOTHPAT; ctx.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); }
function lamp(k = 1) {
  ctx.save(); ctx.globalCompositeOperation = 'soft-light';
  ctx.fillStyle = radial(W * .3, H * .15, W * .95, [[0, `rgba(255,236,200,${.5 * k})`], [.55, 'rgba(255,220,170,0)'], [1, `rgba(0,0,0,${.45 * k})`]]); ctx.fillRect(0, 0, W, H);
  ctx.restore();
}
function vignette(k) { ctx.fillStyle = radial(CX, H * .46, W * .8, [[.45, 'rgba(0,0,0,0)'], [1, `rgba(40,22,10,${k})`]]); ctx.fillRect(0, 0, W, H); }
function grain(t, a = .05) {
  ctx.save(); ctx.globalAlpha = a; ctx.globalCompositeOperation = 'overlay';
  const f = Math.floor(t * 24), ox = hash(f) * 512, oy = hash(f + 9) * 512;
  for (let x = -ox; x < W; x += 512) for (let y = -oy; y < H; y += 512) ctx.drawImage(GRAIN, x, y);
  ctx.restore();
}

// ---------------- 十字针 ----------------
/** 一个十字针：(x,y) 是格子左上角，c 是格子大小；s 缩放（刚扎下去时鼓一下），lift 抬起（拆线时线头翘起） */
function xs(x, y, c, col, seed, s = 1, a = 1) {
  if (a <= 0.01 || s <= 0.01) return;
  const th = TH[col] || col, j = c * .07, cx = x + c / 2, cy = y + c / 2, h = c / 2 * s;
  const r = n => (hash(seed * 13.7 + n) - .5) * 2 * j;
  ctx.save(); if (a < 1) ctx.globalAlpha *= a; ctx.lineCap = 'round';
  for (let k = 0; k < 2; k++) {
    const d = k ? -1 : 1;
    const x0 = cx - h + r(k * 4 + 1), y0 = cy - h * d + r(k * 4 + 2), x1 = cx + h + r(k * 4 + 3), y1 = cy + h * d + r(k * 4 + 4);
    ctx.strokeStyle = th[1]; ctx.lineWidth = c * .44 * s; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.strokeStyle = th[0]; ctx.lineWidth = c * .3 * s; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = c * .07 * s; ctx.beginPath(); ctx.moveTo(x0 + c * .05, y0 - c * .08); ctx.lineTo(x1 + c * .05, y1 - c * .08); ctx.stroke();
  }
  ctx.restore();
}
/** 文字 → 格子：用 px 像素高的字栅格化，每个像素一针 */
const MASKS = {};
function maskOf(str, px, font = SANS, weight = 900, thr = 110) {
  const key = [str, px, font, weight, thr].join('|'); if (MASKS[key]) return MASKS[key];
  const c = mk(4, 4), g = c.getContext('2d');
  g.font = `${weight} ${px}px ${font}`; const w = Math.ceil(g.measureText(str).width) + 2, h = Math.ceil(px * 1.25);
  c.width = w; c.height = h; g.font = `${weight} ${px}px ${font}`; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.fillText(str, 1, h / 2);
  const d = g.getImageData(0, 0, w, h).data, cells = [];
  let minx = w, maxx = 0, miny = h, maxy = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > thr) { cells.push([x, y]); minx = Math.min(minx, x); maxx = Math.max(maxx, x); miny = Math.min(miny, y); maxy = Math.max(maxy, y); }
  const m = { w: maxx - minx + 1, h: maxy - miny + 1, cells: cells.map(([x, y]) => [x - minx, y - miny]) };
  return (MASKS[key] = m);
}
/** 用字符画定义图案：'#' 是一针，其它字母按 map 换颜色 */
function maskArt(rows) {
  const cells = []; rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== ' ' && ch !== '.') cells.push([x, y, ch]); }));
  return { w: Math.max(...rows.map(r => r.length)), h: rows.length, cells };
}
function heartMask(n) {
  const cells = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = (x + .5) / n * 2.6 - 1.3, v = 1.25 - (y + .5) / n * 2.5, q = u * u + v * v - 1;
    if (q * q * q - u * u * v * v * v <= 0) cells.push([x, y]);
  }
  return { w: n, h: n, cells };
}
/** 绣出一个图案：p 是进度（0–1），order 'row' 从上往下、'rand' 随机、'col' 从左往右；最新扎下的几针会鼓一下 */
const ORDERS = {};
function orderOf(m, order, seed) {
  const key = m.cells.length + '|' + order + '|' + seed + '|' + m.w; if (ORDERS[key] && ORDERS[key].m === m) return ORDERS[key].o;
  const idx = m.cells.map((_, i) => i);
  if (order === 'rand') { const R = rng(seed); for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; } }
  else if (order === 'col') idx.sort((a, b) => m.cells[a][0] - m.cells[b][0] || m.cells[a][1] - m.cells[b][1]);
  else idx.sort((a, b) => m.cells[a][1] - m.cells[b][1] || m.cells[a][0] - m.cells[b][0]);
  ORDERS[key] = { m, o: idx }; return idx;
}
function stitch(m, cx, cy, c, col, p = 1, { order = 'row', seed = 1, colMap = null, a = 1, pop = 1 } = {}) {
  if (p <= 0 || a <= 0) return;
  const o = orderOf(m, order, seed), N = o.length, f = clamp(p) * N, x0 = cx - m.w * c / 2, y0 = cy - m.h * c / 2;
  for (let k = 0; k < N && k < Math.ceil(f); k++) {
    const [gx, gy, ch] = m.cells[o[k]], age = f - k, s = pop && age < 6 && p < 1 ? 1 + .45 * (1 - age / 6) : 1;
    xs(x0 + gx * c, y0 + gy * c, c, colMap && ch ? colMap[ch] || col : col, seed * 1000 + o[k], s * clamp(age), a);
  }
}
/** 图案每一针的世界坐标（给粒子用） */
function cellsWorld(m, cx, cy, c) { const x0 = cx - m.w * c / 2, y0 = cy - m.h * c / 2; return m.cells.map(([gx, gy]) => [x0 + gx * c + c / 2, y0 + gy * c + c / 2]); }

// ---------------- 回针绣（勾边） ----------------
function pathLen(pts) { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; }
function backstitch(pts, col, w = 5, segL = 16, p = 1) {
  if (p <= 0) return;
  const th = TH[col] || [col, col], L = pathLen(pts), lim = L * clamp(p);
  ctx.save(); ctx.lineCap = 'round';
  let acc = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], l = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(l / segL));
    for (let k = 0; k < n; k++) {
      const a = k / n, b = (k + .84) / n; if (acc + l * a > lim) { ctx.restore(); return; }
      const bb = Math.min(b, (lim - acc) / l);
      for (const [lw, cc] of [[w * 1.35, th[1]], [w, th[0]]]) {
        ctx.strokeStyle = cc; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x0 + (x1 - x0) * a, y0 + (y1 - y0) * a); ctx.lineTo(x0 + (x1 - x0) * bb, y0 + (y1 - y0) * bb); ctx.stroke();
      }
    }
    acc += l;
  }
  ctx.restore();
}
const GARMENT = {
  shirt: [[-60, -70], [-20, -80], [0, -62], [20, -80], [60, -70], [95, -30], [70, -10], [55, -30], [55, 80], [-55, 80], [-55, -30], [-70, -10], [-95, -30], [-60, -70]],
  coat: [[-50, -85], [0, -60], [50, -85], [90, -50], [100, 40], [75, 45], [65, -10], [62, 95], [-62, 95], [-65, -10], [-75, 45], [-100, 40], [-90, -50], [-50, -85]],
  jacket: [[-55, -75], [-15, -80], [0, -60], [15, -80], [55, -75], [100, 60], [72, 66], [55, 0], [55, 70], [-55, 70], [-55, 0], [-72, 66], [-100, 60], [-55, -75]],
  shoe: [[-90, 20], [-85, -30], [-50, -35], [-10, -10], [50, 0], [90, 15], [95, 40], [-90, 40], [-90, 20]],
};
function garment(kind, cx, cy, col, sc = 1, p = 1) {
  if (p <= 0) return;
  backstitch(GARMENT[kind].map(([x, y]) => [cx + x * sc, cy + y * sc]), col, 5.5 * sc, 16 * sc, p);
  if (p < 1) return;
  if (kind === 'jacket') for (const dx of [-1, 1]) backstitch([[cx + dx * 48 * sc, cy - 62 * sc], [cx + dx * 90 * sc, cy + 52 * sc]], 'cream', 3.5 * sc, 10 * sc);
  if (kind === 'shirt') for (let k = 0; k < 4; k++) { ctx.fillStyle = (TH[col] || [col])[1]; ctx.beginPath(); ctx.arc(cx, cy - 40 * sc + k * 30 * sc, 5 * sc, 0, 7); ctx.fill(); }
  if (kind === 'coat') for (let k = 0; k < 3; k++) for (const dx of [-14, 14]) { ctx.fillStyle = (TH[col] || [col])[1]; ctx.beginPath(); ctx.arc(cx + dx * sc, cy - 20 * sc + k * 32 * sc, 5 * sc, 0, 7); ctx.fill(); }
  if (kind === 'shoe') backstitch([[cx - 88 * sc, cy + 24 * sc], [cx + 92 * sc, cy + 24 * sc]], col, 3.5 * sc, 9 * sc);
}

// ---------------- 线、绣绷、针 ----------------
/** 一根红线：pts 之间自然下垂，p 是拉出来的比例；tension 越大越直 */
function thread(pts, p = 1, col = 'red', sag = 40, wid = 5, wob = 0) {
  if (p <= 0 || pts.length < 2) return;
  const th = TH[col] || [col, col], S = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], mx = (x0 + x1) / 2 + wob * .3, my = (y0 + y1) / 2 + sag * Math.min(1, Math.hypot(x1 - x0, y1 - y0) / 500) + wob;
    for (let k = 0; k <= 24; k++) { const u = k / 24; S.push([(1 - u) * (1 - u) * x0 + 2 * u * (1 - u) * mx + u * u * x1, (1 - u) * (1 - u) * y0 + 2 * u * (1 - u) * my + u * u * y1]); }
  }
  let L = 0; const acc = [0]; for (let i = 1; i < S.length; i++) { L += Math.hypot(S[i][0] - S[i - 1][0], S[i][1] - S[i - 1][1]); acc.push(L); }
  const lim = L * clamp(p);
  const path = () => { ctx.beginPath(); ctx.moveTo(...S[0]); for (let i = 1; i < S.length; i++) { if (acc[i] > lim) { const f = (lim - acc[i - 1]) / (acc[i] - acc[i - 1]); ctx.lineTo(lerp(S[i - 1][0], S[i][0], f), lerp(S[i - 1][1], S[i][1], f)); break; } ctx.lineTo(...S[i]); } };
  ctx.save(); ctx.lineCap = ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(60,30,10,.22)'; ctx.lineWidth = wid + 1; ctx.translate(3, 6); path(); ctx.stroke(); ctx.translate(-3, -6);
  ctx.strokeStyle = th[1]; ctx.lineWidth = wid + 1.5; path(); ctx.stroke();
  ctx.strokeStyle = th[0]; ctx.lineWidth = wid; path(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,210,210,.45)'; ctx.lineWidth = Math.max(1, wid * .28); ctx.setLineDash([wid * .9, wid * 1.3]); path(); ctx.stroke();
  ctx.restore();
  const k = Math.min(S.length - 1, acc.findIndex(v => v >= lim)); return S[k < 0 ? S.length - 1 : k];
}
function hoop(cx, cy, r, a = 1) {
  alpha(a, () => {
    ctx.save();
    ctx.shadowColor = 'rgba(60,30,10,.4)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 12;
    ctx.lineWidth = 46; ctx.strokeStyle = '#c99a5e'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 46; ctx.strokeStyle = linear(cx - r, cy - r, cx + r, cy + r, [[0, 'rgba(255,240,210,.5)'], [1, 'rgba(90,50,20,.4)']]); ctx.stroke();
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(80,45,15,.5)';
    ctx.beginPath(); ctx.arc(cx, cy, r - 23, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, r + 23, 0, Math.PI * 2); ctx.stroke();
    // 木纹
    ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(120,70,30,.25)';
    for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.arc(cx, cy, r - 15 + k * 6, k * .9, k * .9 + 2.2); ctx.stroke(); }
    // 顶上的螺丝扣
    ctx.translate(cx, cy - r - 26); ctx.fillStyle = linear(-22, 0, 22, 0, [[0, '#9a948a'], [.5, '#e2ddd3'], [1, '#8a847a']]); rr(-24, -18, 48, 34, 5); ctx.fill();
    ctx.fillStyle = '#8c867c'; ctx.beginPath(); ctx.arc(0, -26, 15, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#c9c3b8'; ctx.beginPath(); ctx.arc(-4, -30, 6, 0, 7); ctx.fill();
    ctx.restore();
  });
}
/** 缝衣针：针尖在 (x,y)，ang 是针身方向 */
function needle(x, y, ang, s = 1) {
  at(x, y, s, ang, () => {
    ctx.save(); ctx.shadowColor = 'rgba(40,20,5,.35)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 10;
    ctx.fillStyle = linear(0, -5, 0, 5, [[0, '#f4f4f2'], [.45, '#a9aeb3'], [1, '#61666b']]);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(28, -4.5); ctx.lineTo(150, -4.5); ctx.arc(150, 0, 4.5, -Math.PI / 2, Math.PI / 2); ctx.lineTo(28, 4.5); ctx.closePath(); ctx.fill(); ctx.restore();
    ctx.fillStyle = CLOTH; rr(128, -1.6, 18, 3.2, 1.6); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(30, -2.5); ctx.lineTo(125, -2.5); ctx.stroke();
  });
}

// ---------------- 织唛布标 ----------------
/** 布标：缎面底 + 织纹 + 字；p 是“啪”地落下的进度（从大到小） */
function tag(x, y, label, { size = 40, rot = 0, bg = LABEL, col = INK, p = 1, a = 1, sub = '', subCol = null, border = HL, w = null } = {}) {
  if (p <= 0 || a <= 0) return;
  const tw0 = tw(label, size, 900), bw = w || tw0 + size * 1.4, bh = size * (sub ? 2.35 : 1.7), e = E.in(p), s = lerp(1.7, 1, e);
  alpha(a * clamp(p * 2.5), () => at(x, y, s, rot, () => {
    ctx.save(); ctx.shadowColor = 'rgba(60,30,10,.4)'; ctx.shadowBlur = 10 + (1 - e) * 30; ctx.shadowOffsetY = 4 + (1 - e) * 22;
    ctx.fillStyle = bg; ctx.fillRect(-bw / 2, -bh / 2, bw, bh); ctx.restore();
    // 两头折进去的边
    ctx.fillStyle = 'rgba(0,0,0,.08)'; ctx.fillRect(-bw / 2, -bh / 2, 10, bh); ctx.fillRect(bw / 2 - 10, -bh / 2, 10, bh);
    // 织纹横线
    ctx.strokeStyle = 'rgba(0,0,0,.05)'; ctx.lineWidth = 1; for (let yy = -bh / 2 + 3; yy < bh / 2; yy += 3) { ctx.beginPath(); ctx.moveTo(-bw / 2, yy); ctx.lineTo(bw / 2, yy); ctx.stroke(); }
    ctx.fillStyle = linear(0, -bh / 2, 0, bh / 2, [[0, 'rgba(255,255,255,.22)'], [.4, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,.08)']]); ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
    if (border) { ctx.strokeStyle = border; ctx.lineWidth = 2.5; ctx.setLineDash([9, 6]); ctx.strokeRect(-bw / 2 + 16, -bh / 2 + 7, bw - 32, bh - 14); ctx.setLineDash([]); }
    text(label, 0, sub ? -size * .32 : 2, { size, weight: 900, col });
    if (sub) text(sub, 0, size * .62, { size: size * .5, weight: 700, col: subCol || col });
  }));
}

// ---------------- 粒子：崩飞的线头和十字针 ----------------
/** b: { t, pts:[[x,y],...] 或 x,y,n, v, col, seed, life } */
function sparks(t, b) {
  const dt = t - b.t; if (dt < 0 || dt > (b.life || 1.8) + .6) return;
  const R = rng(b.seed * 977), k = 3.0, pts = b.pts || Array.from({ length: b.n }, () => [b.x, b.y]);
  for (let i = 0; i < pts.length; i++) {
    const [px, py] = pts[i], a0 = b.pts ? Math.atan2(py - b.cy, px - b.cx) + (R() - .5) * .9 : R() * Math.PI * 2;
    const v = (b.v || 1400) * (.35 + R() * .75), life = (b.life || 1.4) * (.6 + R() * .6), sp = (R() - .5) * 16, kind = R(), c = (b.c || 16) * (.7 + R() * .5);
    if (dt > life) continue;
    const dist = v * (1 - Math.exp(-k * dt)) / k, x = px + Math.cos(a0) * dist, y = py + Math.sin(a0) * dist + 260 * dt * dt;
    const col = b.cols ? b.cols[Math.floor(R() * b.cols.length)] : (b.col || 'red');
    alpha(1 - seg(dt, life * .55, life), () => {
      if (kind < .72) at(x, y, 1, sp * dt, () => xs(-c / 2, -c / 2, c, col, i + b.seed * 50));
      else at(x, y, 1, a0 + sp * dt * .5, () => {   // 一小段弯弯的线头
        const th = TH[col] || [col, col]; ctx.lineCap = 'round'; ctx.strokeStyle = th[0]; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(-c, 0); ctx.quadraticCurveTo(0, Math.sin(dt * 14 + i) * c * .8, c, 0); ctx.stroke();
      });
    });
  }
}
function ring(t, t0, x, y, r0 = 60, r1 = 900, d = .55, col = '#fffaf0', lw = 26) {
  const p = seg(t, t0, t0 + d); if (p <= 0 || p >= 1) return;
  alpha(1 - p, () => { ctx.strokeStyle = col; ctx.lineWidth = lw * (1 - p) + 3; ctx.beginPath(); ctx.arc(x, y, r0 + E.out(p) * (r1 - r0), 0, 7); ctx.stroke(); });
}

// ---------------- 字幕：布标 + 红色虚线缝边 ----------------
const CAPX = 864, CAPY = 880;
const CAPS = [], FRAME_TEXTS = [];
function pushText(id, str, x0, y0, w, h) { FRAME_TEXTS.push({ id, text: str, x0, y0, x1: x0 + w, y1: y0 + h }); }
function cap(id, str, a, b, hl) { CAPS.push({ id, str, a, b, hl }); }
function drawCaps(t) {
  for (const c of CAPS) {
    if (t < c.a || t > c.b + .12) continue;
    const al = Math.min(seg(t, c.a, c.a + .12), 1 - seg(t, c.b, c.b + .12));
    let size = 46; while (tw(c.str, size, 800) > 1320) size -= 2;
    ctx.save(); ctx.globalAlpha = al; ctx.font = `800 ${size}px ${SANS}`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    const w = ctx.measureText(c.str).width, pw = w + 110, ph = size * 2.15, rise = (1 - E.out(seg(t, c.a, c.a + .25))) * 8, y = CAPY + rise;
    ctx.save(); ctx.shadowColor = 'rgba(50,25,8,.38)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 6;
    ctx.fillStyle = 'rgba(251,248,240,.97)'; ctx.fillRect(CAPX - pw / 2, y - ph / 2, pw, ph); ctx.restore();
    ctx.fillStyle = 'rgba(0,0,0,.06)'; ctx.fillRect(CAPX - pw / 2, y - ph / 2, 9, ph); ctx.fillRect(CAPX + pw / 2 - 9, y - ph / 2, 9, ph);
    // 红色虚线缝边
    ctx.strokeStyle = HL; ctx.lineWidth = 3; ctx.setLineDash([12, 8]);
    ctx.strokeRect(CAPX - pw / 2 + 12, y - ph / 2 + 12, pw - 24, ph - 24);
    ctx.setLineDash([]);
    const i = c.hl ? c.str.indexOf(c.hl) : -1;
    const parts = i >= 0 ? [c.str.slice(0, i), c.hl, c.str.slice(i + c.hl.length)] : [c.str, '', ''];
    let px = CAPX - w / 2;
    parts.forEach((s, k) => { if (!s) return; ctx.fillStyle = k === 1 ? HL : INK; ctx.fillText(s, px, y + 3); px += ctx.measureText(s).width; });
    ctx.restore();
    if (al > .5) pushText(c.id, c.str, CAPX - w / 2, y - size * .65, w, size * 1.3);
  }
}

// ---------------- 镜头 ----------------
const EV = []; window.EV = EV;
function ev(t, s, o = {}) { EV.push({ t: +t.toFixed(3), s, ...o }); }
/** 镜头关键帧 [t, x, y, zoom, rot]，两帧之间 io 缓动 */
const CAMK = [];
function camAt(t) {
  if (t <= CAMK[0][0]) return CAMK[0];
  for (let i = 1; i < CAMK.length; i++) if (t < CAMK[i][0]) {
    const a = CAMK[i - 1], b = CAMK[i], p = E.io(seg(t, a[0], b[0]));
    return [t, lerp(a[1], b[1], p), lerp(a[2], b[2], p), Math.exp(lerp(Math.log(a[3]), Math.log(b[3]), p)), lerp(a[4] || 0, b[4] || 0, p)];
  }
  return CAMK[CAMK.length - 1];
}
window.SHAKE = () => [0, 0];
window.OVER = null;
let WORLD = () => {};
function render(t) {
  FRAME_TEXTS.length = 0;
  ctx = MAIN; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none';
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  const [, x, y, z, r] = camAt(t), [sx, sy] = window.SHAKE(t);
  ctx.save(); ctx.translate(CX + sx, CY + sy); ctx.rotate(r || 0); ctx.scale(z, z); ctx.translate(-x, -y);
  const ext = Math.hypot(W, H) / z;
  cloth({ x0: x - ext, y0: y - ext, x1: x + ext, y1: y + ext });
  WORLD(t, { x, y, z });
  ctx.restore();
  lamp(1); vignette(.42); grain(t, .06);
  if (window.OVER) { ctx.save(); window.OVER(t); ctx.restore(); }
  drawCaps(t);
}
window.render = render;
window.TEXTS = t => { render(t); return FRAME_TEXTS.slice(); };

async function boot() {
  const chars = CAPS.map(c => c.str).join('') + (window.EXTRA_CHARS || '') + '0123456789%+·?？';
  for (const f of [`900 60px ${SANS}`, `800 60px ${SANS}`, `700 60px ${SANS}`, `700 60px Mono`]) { try { await document.fonts.load(f, chars); } catch (e) {} }
  await document.fonts.ready;
  makeCloth();
  if (window.PREP) window.PREP();
  EV.sort((a, b) => a.t - b.t);
  render(parseFloat(QS.get('t') || '0'));
  window.READY = true;
}
