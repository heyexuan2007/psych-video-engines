// ============================================================
// 钢卷尺 · 木工台 引擎：一整张浅色木工台是“世界”，镜头在上面推拉平移；
// 黄色钢卷尺（横 / 竖 / 沿折线，只画看得见的那段刻度）、卷尺盒、线稿手指、木屑迸出、橡皮章；字幕是深色圆角条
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
  expo: p => { p = clamp(p); return p >= 1 ? 1 : 1 - Math.pow(2, -10 * p); },
};
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = s + 0x6D2B79F5 | 0; let x = Math.imul(s ^ s >>> 15, 1 | s); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; }
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

const SANS = "'Noto Sans SC Variable','Microsoft YaHei',sans-serif";
const MONO = "'Mono','Noto Sans SC Variable',monospace";
const INK = '#1b1712', RED = '#d6281f', YEL = '#f6c81c', PAPER = '#fbf8f1', WOOD = '#e6cfa3';
const CX = 864, CY = 470;

function at(x, y, s, rot, fn) { ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); if (s !== 1) ctx.scale(s, s); try { fn(); } finally { ctx.restore(); } }
function alpha(a, fn) { if (a <= 0.003) return; ctx.save(); ctx.globalAlpha *= clamp(a); try { fn(); } finally { ctx.restore(); } }
function mk(w = W, h = H) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function rr(x, y, w, h, r, g = ctx) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function radial(x, y, r, stops, g = ctx) { const gr = g.createRadialGradient(x, y, 0, x, y, Math.max(1, r)); stops.forEach(s => gr.addColorStop(s[0], s[1])); return gr; }
function linear(x0, y0, x1, y1, stops, g = ctx) { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(s => gr.addColorStop(s[0], s[1])); return gr; }
function text(str, x, y, o = {}) {
  ctx.save(); if (o.alpha != null) ctx.globalAlpha *= clamp(o.alpha); ctx.font = `${o.weight || 900} ${o.size || 40}px ${o.font || SANS}`; ctx.textAlign = o.align || 'center'; ctx.textBaseline = o.base || 'middle';
  if (o.spacing) ctx.letterSpacing = o.spacing + 'px';
  if (o.shadow) { ctx.shadowColor = 'rgba(70,40,10,.35)'; ctx.shadowBlur = o.shadow; ctx.shadowOffsetY = o.shadow * .4; }
  if (o.stroke) { ctx.lineJoin = 'round'; ctx.strokeStyle = o.stroke; ctx.lineWidth = o.sw || 10; ctx.strokeText(str, x, y); }
  ctx.fillStyle = o.col || INK; ctx.fillText(str, x, y); ctx.restore();
}
function tw(str, size, weight = 900, font = SANS) { ctx.save(); ctx.font = `${weight} ${size}px ${font}`; const w = ctx.measureText(str).width; ctx.restore(); return w; }
/** 大数字 + 单位，整体居中 */
function bigNum(num, unit, x, y, size, col = INK, ucol = INK) {
  const a = tw(num, size, 700, MONO), b = tw(unit, size * .5), gap = size * .1, w = a + gap + b;
  text(num, x - w / 2, y, { size, font: MONO, weight: 700, col, align: 'left' });
  text(unit, x - w / 2 + a + gap, y + size * .14, { size: size * .5, col: ucol, align: 'left' });
}

// ---------------- 木工台 ----------------
let WOODT = null, GRAIN = null, WOODPAT = null;
function makeWood() {
  const TW = 1600, TH = 1080; WOODT = mk(TW, TH); const g = WOODT.getContext('2d');
  g.fillStyle = WOOD; g.fillRect(0, 0, TW, TH);
  const R = rng(3);
  for (let b = 0; b < 5; b++) {
    const y0 = b * 216; g.fillStyle = `rgba(150,100,50,${.03 + R() * .06})`; g.fillRect(0, y0, TW, 216);
    g.fillStyle = 'rgba(110,70,30,.2)'; g.fillRect(0, y0, TW, 3);
    g.fillStyle = 'rgba(255,245,220,.25)'; g.fillRect(0, y0 + 3, TW, 2);
  }
  g.lineWidth = 1.6;
  for (let i = 0; i < 150; i++) {   // 木纹：x 方向周期 = 贴图宽，拼起来没有缝
    const y = R() * TH, a = .05 + R() * .12, ph = R() * 6, amp = 2 + R() * 8, k = 1 + Math.floor(R() * 4), f = 2 * Math.PI * k / TW;
    g.strokeStyle = `rgba(120,75,35,${a})`; g.beginPath();
    for (let x = 0; x <= TW; x += 16) { const yy = y + Math.sin(x * f + ph) * amp; x ? g.lineTo(x, yy) : g.moveTo(x, yy); }
    g.stroke();
  }
  for (let k = 0; k < 3; k++) {
    const cx = 200 + R() * 1200, cy = 100 + R() * 880;
    for (let r = 6; r < 60; r += 7) { g.strokeStyle = `rgba(110,65,25,${.22 - r / 320})`; g.beginPath(); g.ellipse(cx, cy, r * 2.4, r * .7, 0, 0, 7); g.stroke(); }
  }
  GRAIN = mk(512, 512); const n = GRAIN.getContext('2d'), id = n.createImageData(512, 512), R2 = rng(9);
  for (let i = 0; i < id.data.length; i += 4) { const v = R2() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
  n.putImageData(id, 0, 0);
}
function wood(view, z) {
  if (!WOODPAT) WOODPAT = ctx.createPattern(WOODT, 'repeat');
  ctx.fillStyle = WOODPAT; ctx.fillRect(view.x0, view.y0, view.x1 - view.x0, view.y1 - view.y0);
  const f = seg(z, .35, .08);   // 拉得很远时木纹会花，盖一层平均色
  if (f > 0) { ctx.fillStyle = `rgba(224,202,160,${f * .9})`; ctx.fillRect(view.x0, view.y0, view.x1 - view.x0, view.y1 - view.y0); }
}
function lamp(k = 1) {
  ctx.save(); ctx.globalCompositeOperation = 'soft-light';
  ctx.fillStyle = radial(W * .3, H * .15, W * .95, [[0, `rgba(255,240,205,${.5 * k})`], [.6, 'rgba(255,220,170,0)'], [1, `rgba(60,30,0,${.4 * k})`]]); ctx.fillRect(0, 0, W, H);
  ctx.restore();
}
function vignette(k) { ctx.fillStyle = radial(CX, H * .46, W * .8, [[.45, 'rgba(60,35,10,0)'], [1, `rgba(60,35,10,${k})`]]); ctx.fillRect(0, 0, W, H); }
function grain(t, a = .05) {
  ctx.save(); ctx.globalAlpha = a; ctx.globalCompositeOperation = 'overlay';
  const f = Math.floor(t * 24), ox = hash(f) * 512, oy = hash(f + 9) * 512;
  for (let x = -ox; x < W; x += 512) for (let y = -oy; y < H; y += 512) ctx.drawImage(GRAIN, x, y);
  ctx.restore();
}

// ---------------- 卷尺 ----------------
let VIEW = { x0: -1e9, y0: -1e9, x1: 1e9, y1: 1e9 }, ZOOM = 1;
const TAPEG = ['#d9a80c', '#fbd437', '#f6c81c', '#f0bd12', '#b98a05'];
/** 横卷尺：x0→x1，上沿 y，高 h；1 厘米 = cm 像素；只画看得见的刻度 */
function tapeH(x0, x1, y, h, cm, startCm = 0) {
  if (x1 <= x0) return;
  const a = Math.max(x0, VIEW.x0 - 50), b = Math.min(x1, VIEW.x1 + 50); if (b <= a) return;
  ctx.fillStyle = 'rgba(70,40,10,.25)'; ctx.fillRect(a + 8, y + 12, b - a, h);
  ctx.fillStyle = linear(0, y, 0, y + h, [[0, TAPEG[0]], [.08, TAPEG[1]], [.5, TAPEG[2]], [.92, TAPEG[3]], [1, TAPEG[4]]]);
  ctx.fillRect(a, y, b - a, h);
  const px = cm * ZOOM; if (px < 6) return;
  ctx.fillStyle = INK;
  const step = px >= 35 ? 1 : px > 18 ? 5 : 10;   // 每格几毫米
  const m0 = Math.ceil((a - x0) / (cm / 10) / step) * step, m1 = Math.floor((b - x0) / (cm / 10));
  const lw = Math.max(1.4, 1.4 / ZOOM);
  for (let mm = m0; mm <= m1; mm += step) {
    const x = x0 + mm * cm / 10, L = mm % 10 === 0 ? h * .42 : mm % 5 === 0 ? h * .27 : h * .16;
    ctx.fillRect(x - lw, y + 4, lw * 2, L);
    if (mm % 10 === 0 && mm > 0 && (px >= 35 || mm % 100 === 0)) {
      const n = startCm + mm / 10;
      text(String(n), x + 6, y + h * .68, { size: h * .34, font: MONO, weight: 700, col: n % 10 === 0 ? '#c8231d' : INK, align: 'left' });
    }
  }
}
/** 竖卷尺：底 yb 往上 len，宽 w，左沿 x */
function tapeV(x, yb, len, w, cm, startCm = 0) {
  if (len <= 0) return;
  ctx.save(); ctx.translate(x, yb); ctx.rotate(-Math.PI / 2);
  const saved = VIEW; VIEW = { x0: -1e9, y0: -1e9, x1: 1e9, y1: 1e9 };
  tapeH(0, len, 0, w, cm, startCm); VIEW = saved; ctx.restore();
}
/** 沿折线的卷尺，p 是拉出的比例；返回尺头位置 */
function tapePath(pts, wdt = 70, p = 1, tick = 12) {
  const segs = []; let L = 0;
  for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); segs.push(l); L += l; }
  const lim = L * clamp(p); if (lim <= 0) return pts[0];
  const cut = [pts[0]]; let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const l = segs[i - 1];
    if (acc + l >= lim) { const f = (lim - acc) / l; cut.push([lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)]); break; }
    cut.push(pts[i]); acc += l;
  }
  ctx.save(); ctx.lineJoin = 'miter'; ctx.lineCap = 'butt'; ctx.miterLimit = 3;
  const path = () => { ctx.beginPath(); cut.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); };
  ctx.translate(8, 12); path(); ctx.strokeStyle = 'rgba(70,40,10,.25)'; ctx.lineWidth = wdt; ctx.stroke(); ctx.translate(-8, -12);
  path(); ctx.strokeStyle = '#b98a05'; ctx.lineWidth = wdt; ctx.stroke();
  path(); ctx.strokeStyle = YEL; ctx.lineWidth = wdt - 8; ctx.stroke();
  ctx.strokeStyle = INK; acc = 0;
  for (let i = 1; i < cut.length; i++) {
    const [ax, ay] = cut[i - 1], [bx, by] = cut[i], l = Math.hypot(bx - ax, by - ay); if (l < .01) continue;
    const ux = (bx - ax) / l, uy = (by - ay) / l, nx = -uy, ny = ux;
    for (let d = (tick - acc % tick) % tick; d < l; d += tick) {
      const k = Math.round((acc + d) / tick), big = k % 10 === 0, ll = big ? wdt * .42 : k % 5 === 0 ? wdt * .28 : wdt * .16;
      const px = ax + ux * d - nx * (wdt / 2 - 5), py = ay + uy * d - ny * (wdt / 2 - 5);
      ctx.lineWidth = big ? 3 : 2; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + nx * ll, py + ny * ll); ctx.stroke();
    }
    acc += l;
  }
  ctx.restore();
  const e = cut[cut.length - 1], q = cut[cut.length - 2] || pts[0];
  return [e[0], e[1], Math.atan2(e[1] - q[1], e[0] - q[0])];
}
/** 尺头的金属钩 */
function tapeHook(x, y, rot, h) {
  at(x, y, 1, rot, () => {
    ctx.fillStyle = linear(0, -h / 2, 0, h / 2, [[0, '#c9ced3'], [.5, '#8e959c'], [1, '#c9ced3']]);
    ctx.fillRect(-4, -h / 2 - 6, 16, h + 12); ctx.strokeStyle = '#4b5056'; ctx.lineWidth = 2; ctx.strokeRect(-4, -h / 2 - 6, 16, h + 12);
    ctx.fillStyle = '#6b7178'; ctx.beginPath(); ctx.arc(4, 0, 4, 0, 7); ctx.fill();
  });
}
/** 卷尺盒：press 是按钮按下的程度，spin 让中间的轮子转 */
function tapeCase(cx, cy, r, press = 0, spin = 0) {
  ctx.save();
  ctx.fillStyle = 'rgba(60,30,5,.3)'; rr(cx - r + 14, cy - r + 18, r * 2, r * 2, r * .35); ctx.fill();
  ctx.fillStyle = linear(cx - r, cy - r, cx + r, cy + r, [[0, '#3b3b3d'], [1, '#161617']]); rr(cx - r, cy - r, r * 2, r * 2, r * .35); ctx.fill();
  ctx.fillStyle = YEL; rr(cx - r * .82, cy - r * .82, r * 1.64, r * 1.64, r * .28); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.08)'; rr(cx - r * .82, cy + r * .1, r * 1.64, r * .72, r * .28); ctx.fill();
  ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(cx, cy - r * .05, r * .42, 0, 7); ctx.fill();
  at(cx, cy - r * .05, 1, spin, () => {
    ctx.strokeStyle = YEL; ctx.lineWidth = r * .035; ctx.beginPath(); ctx.arc(0, 0, r * .25, 0, 7); ctx.stroke();
    for (let i = 0; i < 3; i++) { const a = i * 2.094; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * .1, Math.sin(a) * r * .1); ctx.lineTo(Math.cos(a) * r * .25, Math.sin(a) * r * .25); ctx.stroke(); }
  });
  text('cm', cx, cy + r * .58, { size: r * .2, col: INK, font: MONO, weight: 700 });
  // 顶上的锁扣按钮
  const by = cy - r - 10 + press * 12;
  ctx.fillStyle = '#d6281f'; rr(cx - r * .32, by - 14, r * .64, 30, 10); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.35)'; rr(cx - r * .26, by - 10, r * .52, 8, 4); ctx.fill();
  ctx.restore();
}
// ---------------- 线稿手指（指尖朝上，指尖在 (x,y)） ----------------
function finger(x, y, s = 1, rot = 0, a = 1) {
  alpha(a, () => at(x, y, s, rot, () => {
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.fillStyle = 'rgba(70,40,10,.18)'; ctx.beginPath(); ctx.roundRect(-40, 30, 110, 420, 55); ctx.fill();
    ctx.fillStyle = '#ffe7d1'; ctx.strokeStyle = '#2a1d14'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-55, 420); ctx.lineTo(-55, 40); ctx.arc(0, 40, 55, Math.PI, 0); ctx.lineTo(55, 420); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd3c4'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-32, 95); ctx.lineTo(-32, 35); ctx.arc(0, 35, 32, Math.PI, 0); ctx.lineTo(32, 95); ctx.quadraticCurveTo(0, 110, -32, 95); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 4;
    for (const yy of [200, 214]) { ctx.beginPath(); ctx.moveTo(-22, yy); ctx.quadraticCurveTo(0, yy + 8, 22, yy); ctx.stroke(); }
  }));
}
// ---------------- 木屑迸出 ----------------
const BURSTS = [];
const SHAV = ['#f3dfb8', '#e9c98f', '#d9ae6c', '#f6c81c', '#fff7e6'];
function burstDraw(t, b) {
  const dt = t - b.t; if (dt < 0 || dt > 2.4) return;
  const R = rng(b.seed * 977), k = 3.0, s = b.s || 1;
  for (let i = 0; i < b.n; i++) {
    const a = (b.dir != null ? b.dir + (R() - .5) * (b.spread || 1.2) : R() * Math.PI * 2), v = b.v * (.3 + R() * .8), sp = (R() - .5) * 20, life = 1.1 + R() * 1.2, kind = R();
    const col = SHAV[Math.floor(R() * SHAV.length)], sz = (6 + R() * 14) * s;
    if (dt > life) continue;
    const dist = v * (1 - Math.exp(-k * dt)) / k, x = b.x + Math.cos(a) * dist, y = b.y + Math.sin(a) * dist + 260 * s * dt * dt;
    alpha(1 - seg(dt, life * .6, life), () => at(x, y, 1, a + sp * dt, () => {
      if (kind < .45) {   // 刨花卷
        ctx.strokeStyle = col; ctx.lineWidth = sz * .35; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(0, 0, sz * .6, 0, 4.2); ctx.stroke();
        ctx.strokeStyle = 'rgba(120,75,35,.4)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, sz * .6, 0, 4.2); ctx.stroke();
      } else if (kind < .8) {   // 碎木片
        ctx.scale(1, Math.abs(Math.cos(sp * dt * .7)) * .8 + .2); ctx.fillStyle = col; ctx.fillRect(-sz / 2, -sz / 4, sz, sz / 2);
      } else { ctx.fillStyle = 'rgba(255,250,235,.85)'; ctx.beginPath(); ctx.arc(0, 0, sz * .22, 0, 7); ctx.fill(); }
    }));
  }
}
/** 冲击波圈 */
function shock(t, t0, x, y, R = 900, col = '#fffaf0', w = 26) {
  const p = seg(t, t0, t0 + .55); if (p <= 0 || p >= 1) return;
  alpha(1 - p, () => { ctx.strokeStyle = col; ctx.lineWidth = w * (1 - p) + 3; ctx.beginPath(); ctx.arc(x, y, 50 + E.out(p) * R, 0, 7); ctx.stroke(); });
}
// ---------------- 橡皮章 ----------------
const STAMPS = {};
function stampImg(label, size, sub, color, spacing = .12, pad = 70) {
  const key = [label, size, sub, color, spacing, pad].join('|'); if (STAMPS[key]) return STAMPS[key];
  const prev = ctx;
  const pw = tw(label, size, 900) + label.length * size * spacing + pad, ph = size * (sub ? 2.1 : 1.6);
  const oc = mk(Math.ceil(pw + 20), Math.ceil(ph + 20)); const o = oc.getContext('2d'); ctx = o;
  o.translate(oc.width / 2, oc.height / 2);
  o.strokeStyle = color; o.lineWidth = 6; o.beginPath(); o.roundRect(-pw / 2, -ph / 2, pw, ph, 10); o.stroke();
  o.lineWidth = 2; o.beginPath(); o.roundRect(-pw / 2 + 10, -ph / 2 + 10, pw - 20, ph - 20, 6); o.stroke();
  text(label, 0, sub ? -size * .28 : 3, { size, weight: 900, col: color, spacing: size * spacing });
  if (sub) text(sub, 0, size * .55, { size: size * .32, weight: 700, col: color, font: MONO });
  o.globalCompositeOperation = 'destination-out'; const R = rng(label.length * 31 + size);
  for (let i = 0; i < pw * ph / 50; i++) { o.globalAlpha = .3 + R() * .7; o.beginPath(); o.arc((R() - .5) * oc.width, (R() - .5) * oc.height, .6 + R() * 2.4, 0, 7); o.fill(); }
  ctx = prev; return (STAMPS[key] = oc);
}
function stamp(x, y, label, rot, p, { size = 64, sub = '', color = RED, spacing = .12, pad = 70 } = {}) {
  if (p <= 0) return;
  const img = stampImg(label, size, sub, color, spacing, pad), e = E.in(p), s = lerp(1.9, 1, e);
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); ctx.globalAlpha *= .92 * clamp(p * 1.6);
  ctx.drawImage(img, -img.width / 2, -img.height / 2); ctx.restore();
}
/** 白卡片（带一点阴影，像放在台面上） */
function card(x, y, w, h, rot, fn, a = 1, s = 1, col = PAPER) {
  if (a <= 0) return;
  alpha(clamp(a * 3), () => at(x, y, s * lerp(1.1, 1, E.out(a)), rot, () => {
    ctx.save(); ctx.shadowColor = 'rgba(70,40,10,.35)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 10; ctx.shadowOffsetX = 5;
    ctx.fillStyle = col; rr(-w / 2, -h / 2, w, h, 8); ctx.fill(); ctx.restore();
    if (fn) fn();
  }));
}

// ---------------- 字幕：深色圆角条，重点词标黄 ----------------
const CAPX = 864, CAPY = 880;
const CAPS = [], FRAME_TEXTS = [];
function pushText(id, str, x0, y0, w, h) { FRAME_TEXTS.push({ id, text: str, x0, y0, x1: x0 + w, y1: y0 + h }); }
function cap(id, str, a, b, hl) { CAPS.push({ id, str, a, b, hl }); }
function drawCaps(t) {
  for (const c of CAPS) {
    if (t < c.a || t > c.b + .12) continue;
    const al = Math.min(seg(t, c.a, c.a + .1), 1 - seg(t, c.b, c.b + .12));
    let size = 48; while (tw(c.str, size, 800) > 1340) size -= 2;
    ctx.save(); ctx.globalAlpha = al; ctx.font = `800 ${size}px ${SANS}`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    const w = ctx.measureText(c.str).width, pw = w + 76, ph = size * 1.8, rise = (1 - E.out(seg(t, c.a, c.a + .25))) * 10, y = CAPY + rise;
    ctx.save(); ctx.shadowColor = 'rgba(40,20,0,.35)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 6;
    ctx.fillStyle = 'rgba(27,23,18,.9)'; rr(CAPX - pw / 2, y - ph / 2, pw, ph, 12); ctx.fill(); ctx.restore();
    ctx.fillStyle = YEL; rr(CAPX - pw / 2, y - ph / 2, 10, ph, [12, 0, 0, 12]); ctx.fill();
    const i = c.hl ? c.str.indexOf(c.hl) : -1;
    const parts = i >= 0 ? [c.str.slice(0, i), c.hl, c.str.slice(i + c.hl.length)] : [c.str, '', ''];
    let px = CAPX - w / 2 + 4;
    parts.forEach((s, k) => { if (!s) return; ctx.fillStyle = k === 1 ? YEL : '#fff'; ctx.fillText(s, px, y + 2); px += ctx.measureText(s).width; });
    ctx.restore();
    if (al > .5) pushText(c.id, c.str, CAPX - w / 2, y - size * .65, w, size * 1.3);
  }
}

// ---------------- 镜头 ----------------
const EV = []; window.EV = EV;
function ev(t, s, o = {}) { EV.push({ t: +t.toFixed(3), s, ...o }); }
/** 镜头关键帧 [t, x, y, zoom, rot]，两帧之间 io 缓动（第 6 项可写缓动名） */
const CAMK = [];
function camAt(t) {
  if (t <= CAMK[0][0]) return CAMK[0];
  for (let i = 1; i < CAMK.length; i++) if (t < CAMK[i][0]) {
    const a = CAMK[i - 1], b = CAMK[i], p = (E[b[5] || 'io'])(seg(t, a[0], b[0]));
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
  ctx.fillStyle = WOOD; ctx.fillRect(0, 0, W, H);
  const [, x, y, z, r] = (window.CAMF && window.CAMF(t)) || camAt(t), [sx, sy] = window.SHAKE(t);
  ZOOM = z;
  ctx.save(); ctx.translate(CX + sx, CY + sy); ctx.rotate(r || 0); ctx.scale(z, z); ctx.translate(-x, -y);
  const ext = Math.hypot(W, H) / z;
  VIEW = { x0: x - ext, y0: y - ext, x1: x + ext, y1: y + ext };
  wood(VIEW, z);
  WORLD(t, { x, y, z });
  ctx.restore();
  VIEW = { x0: -1e9, y0: -1e9, x1: 1e9, y1: 1e9 }; ZOOM = 1;
  if (window.SCREEN) { ctx.save(); window.SCREEN(t); ctx.restore(); }
  lamp(1); vignette(.32); grain(t, .06);
  if (window.OVER) { ctx.save(); window.OVER(t); ctx.restore(); }
  drawCaps(t);
}
window.render = render;
window.TEXTS = t => { render(t); return FRAME_TEXTS.slice(); };

async function boot() {
  const chars = CAPS.map(c => c.str).join('') + (window.EXTRA_CHARS || '') + '0123456789%+·?？';
  for (const f of [`900 60px ${SANS}`, `800 60px ${SANS}`, `700 60px ${SANS}`, `700 60px Mono`]) { try { await document.fonts.load(f, chars); } catch (e) {} }
  await document.fonts.ready;
  makeWood();
  if (window.PREP) window.PREP();
  EV.sort((a, b) => a.t - b.t);
  render(parseFloat(QS.get('t') || '0'));
  window.READY = true;
}
