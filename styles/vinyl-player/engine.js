// ============================================================
// 唱片播放器引擎：奶油纸底 + 墨线 + 珊瑚红 + 薄荷绿
// render(t) 是 t 的纯函数；页面约定：window.render / DUR / EV / TEXTS / READY
// 抖音安全区：x 134–1594，y 119–929（字幕和主体都放在里面）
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
  back: (p, k = 1.7) => { p = clamp(p) - 1; return 1 + (k + 1) * p * p * p + k * p * p; },
  bounce: p => { p = clamp(p); const n = 7.5625, d = 2.75; if (p < 1 / d) return n * p * p; if (p < 2 / d) return n * (p -= 1.5 / d) * p + .75; if (p < 2.5 / d) return n * (p -= 2.25 / d) * p + .9375; return n * (p -= 2.625 / d) * p + .984375; },
};
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = s + 0x6D2B79F5 | 0; let x = Math.imul(s ^ s >>> 15, 1 | s); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; }
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const shakeAt = (t, t0, amp = 10, k = 7) => { const d = t - t0; return d > 0 ? Math.sin(d * 55) * amp * Math.exp(-d * k) : 0; };

const C = { paper: '#f2eadb', paper2: '#e9dfcc', ink: '#1d1a17', red: '#e8553e', redL: '#f2a291', mint: '#5fae95', mintL: '#bfe0d3', soft: '#d9cdb6', grey: '#8f8574', glass: '#dfe9e6', white: '#fffaf1', blush: 'rgba(232,85,62,.32)' };
const FONT = "'Noto Sans SC Variable','Microsoft YaHei',sans-serif";
const fnt = (w, s) => `${w} ${s}px ${FONT}`;

// ---------------- 基本绘制 ----------------
function at(x, y, s, rot, fn) { ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); if (s !== 1) ctx.scale(s, s); try { fn(); } finally { ctx.restore(); } }
function alpha(a, fn) { if (a <= 0.003) return; ctx.save(); ctx.globalAlpha *= clamp(a); try { fn(); } finally { ctx.restore(); } }
/** 手抖线：用确定的种子，每帧一样 */
function ln(pts, o = {}) {
  const r = rng(o.seed ?? 3), j = o.j ?? 1.6;
  ctx.save(); ctx.beginPath();
  pts.forEach(([x, y], i) => { const a = x + (r() - .5) * j, b = y + (r() - .5) * j; i ? ctx.lineTo(a, b) : ctx.moveTo(a, b); });
  if (o.close) ctx.closePath();
  if (o.fill) { ctx.fillStyle = o.fill; ctx.fill(); }
  if (o.w !== 0) { ctx.lineWidth = o.w ?? 8; ctx.strokeStyle = o.color || C.ink; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); }
  ctx.restore();
}
function circle(x, y, r, fill, o = {}) { ctx.save(); ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (o.w !== 0) { ctx.lineWidth = o.w ?? 8; ctx.strokeStyle = o.color || C.ink; ctx.stroke(); } ctx.restore(); }
function rrect(x, y, w, h, r, fill, o = {}) { ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, r); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (o.w !== 0) { ctx.lineWidth = o.w ?? 7; ctx.strokeStyle = o.color || C.ink; ctx.stroke(); } ctx.restore(); }
function arcL(x, y, r, a0, a1, o = {}) { ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, a0, a1); ctx.lineWidth = o.w ?? 8; ctx.strokeStyle = o.color || C.ink; ctx.lineCap = 'round'; ctx.stroke(); ctx.restore(); }
function qd(p0, c, p1, n = 14) { const o = []; for (let i = 0; i <= n; i++) { const u = i / n, v = 1 - u; o.push([v * v * p0[0] + 2 * v * u * c[0] + u * u * p1[0], v * v * p0[1] + 2 * v * u * c[1] + u * u * p1[1]]); } return o; }

// ---------------- 文字 ----------------
const FRAME_TEXTS = [];
function text(str, x, y, o = {}) {
  const size = o.size || 40;
  ctx.save();
  ctx.font = fnt(o.weight || 800, size); ctx.textAlign = o.align || 'center'; ctx.textBaseline = o.base || 'alphabetic';
  if (o.stroke) { ctx.lineJoin = 'round'; ctx.lineWidth = o.stroke; ctx.strokeStyle = o.strokeCol || C.paper; ctx.strokeText(str, x, y); }
  ctx.fillStyle = o.color || C.ink; ctx.fillText(str, x, y);
  const w = ctx.measureText(str).width;
  ctx.restore();
  if (o.id && ctx.globalAlpha > 0.5) { const x0 = o.align === 'left' ? x : o.align === 'right' ? x - w : x - w / 2; FRAME_TEXTS.push({ id: o.id, text: str, x0, y0: y - size, x1: x0 + w, y1: y + size * .3 }); }
  return w;
}
/** 大数字计数器：× + 数字 + 单位；roll 0..1 时旧数字往上滚走、新数字从下面上来 */
function counter(x, y, n, o = {}) {
  const size = o.size || 230, col = o.color || C.red;
  ctx.save();
  ctx.font = fnt(900, size * .38); ctx.fillStyle = col; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  ctx.fillText('×', x, y - size * .07);
  const nx = x + size * .3;
  ctx.font = fnt(900, size);
  const cur = String(n), prev = String(o.prev ?? n), roll = o.roll ?? 1;
  const w = Math.max(ctx.measureText(cur).width, ctx.measureText(prev).width);
  ctx.beginPath(); ctx.rect(nx - 10, y - size * .86, w + 30, size * 1.02); ctx.clip();
  if (roll < 1) { const k = E.out(roll); ctx.fillText(prev, nx, y - k * size * .9); ctx.fillText(cur, nx, y + (1 - k) * size * .9); }
  else ctx.fillText(cur, nx, y);
  ctx.restore();
  if (o.unit) text(o.unit, nx + w + 14, y - 8, { size: size * .3, align: 'left', weight: 800 });
  return nx + w;
}
/** 好感条 */
function favorBar(x, y, w, v, o = {}) {
  const h = o.h || 46, col = o.color || C.red;
  ctx.save(); ctx.font = fnt(900, 50); ctx.fillStyle = col; ctx.textBaseline = 'middle'; ctx.fillText('♥', x, y + h / 2 + 2); ctx.restore();
  text(o.label || '好感', x + 62, y + h / 2 + 13, { size: 34, align: 'left' });
  const bx = x + 156, bw = w - 156;
  rrect(bx, y, bw, h, h / 2, C.white, { w: 0 });
  ctx.save(); ctx.beginPath(); ctx.roundRect(bx, y, bw, h, h / 2); ctx.clip();
  ctx.fillStyle = col; ctx.fillRect(bx, y, bw * clamp(v), h);
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 10;
  for (let k = -40; k < bw * clamp(v) + 40; k += 34) { ctx.beginPath(); ctx.moveTo(bx + k, y + h + 10); ctx.lineTo(bx + k + 40, y - 10); ctx.stroke(); }
  ctx.restore();
  rrect(bx, y, bw, h, h / 2, null, { w: 6 });
}
/** 左上角小标签（安全区里） */
function tag(str, a = 1, col = C.ink) {
  alpha(a, () => {
    ctx.font = fnt(800, 30); const w = ctx.measureText(str).width + 48;
    rrect(150, 132, w, 56, 28, col, { w: 0 });
    text(str, 150 + w / 2, 171, { size: 30, color: C.paper });
  });
}

// ---------------- 火柴人 ----------------
/** 脸：mood = flat / happy / hum / smile / awkward / angry / yawn / grin；mole = -1/1 痣在哪边；tuft 头顶那撮毛 -1/1 */
function face(r, o = {}) {
  const m = o.mood || 'flat', w = r * .1;
  if (o.tuft) ln(qd([o.tuft * r * .1, -r * .98], [o.tuft * r * .45, -r * 1.45], [o.tuft * r * .62, -r * 1.2]), { w: w * .9, seed: 9 });
  const ey = -r * .08, ex = r * .36;
  if (m === 'happy' || m === 'hum' || m === 'grin') { arcL(-ex, ey + r * .06, r * .18, Math.PI * 1.1, Math.PI * 1.9, { w: w * .8 }); arcL(ex, ey + r * .06, r * .18, Math.PI * 1.1, Math.PI * 1.9, { w: w * .8 }); }
  else if (m === 'yawn' || m === 'sleepy') { ln([[-ex - r * .17, ey], [-ex + r * .17, ey]], { w: w * .8 }); ln([[ex - r * .17, ey], [ex + r * .17, ey]], { w: w * .8 }); }
  else if (m === 'angry') {
    circle(-ex, ey + r * .05, r * .08, C.ink, { w: 0 }); circle(ex, ey + r * .05, r * .08, C.ink, { w: 0 });
    ln([[-ex - r * .2, ey - r * .3], [-ex + r * .14, ey - r * .14]], { w: w * .8 }); ln([[ex + r * .2, ey - r * .3], [ex - r * .14, ey - r * .14]], { w: w * .8 });
  } else if (m === 'awkward') {
    circle(-ex, ey, r * .08, C.ink, { w: 0 }); circle(ex, ey, r * .08, C.ink, { w: 0 });
    ln([[-ex - r * .18, ey - r * .26], [-ex + r * .16, ey - r * .3]], { w: w * .7 }); ln(qd([ex - r * .18, ey - r * .34], [ex, ey - r * .5], [ex + r * .2, ey - r * .32]), { w: w * .7 });
  } else { circle(-ex, ey, r * .085, C.ink, { w: 0 }); circle(ex, ey, r * .085, C.ink, { w: 0 }); }
  const my = r * .4;
  if (m === 'flat') ln([[-r * .2, my], [r * .2, my]], { w: w * .8 });
  else if (m === 'hum') { ctx.save(); ctx.beginPath(); ctx.ellipse(0, my, r * .17, r * .14, 0, 0, Math.PI * 2); ctx.fillStyle = C.ink; ctx.fill(); ctx.restore(); }
  else if (m === 'happy' || m === 'smile') ln(qd([-r * .3, my - r * .06], [0, my + r * .3], [r * .3, my - r * .06]), { w: w * .8 });
  else if (m === 'grin') { ln(qd([-r * .32, my - r * .08], [0, my + r * .36], [r * .32, my - r * .08]), { w: w * .8, close: true, fill: C.ink }); }
  else if (m === 'awkward') ln([[-r * .3, my], [-r * .15, my - r * .08], [0, my + r * .04], [r * .15, my - r * .08], [r * .3, my + r * .02]], { w: w * .75 });
  else if (m === 'angry') ln(qd([-r * .26, my + r * .1], [0, my - r * .16], [r * .26, my + r * .1]), { w: w * .8 });
  else if (m === 'yawn') { ctx.save(); ctx.beginPath(); ctx.ellipse(0, my + r * .02, r * .17 * (o.open ?? 1) + 1, r * .26 * (o.open ?? 1) + 1, 0, 0, Math.PI * 2); ctx.fillStyle = C.ink; ctx.fill(); ctx.restore(); }
  else if (m === 'sleepy') ln(qd([-r * .14, my], [0, my + r * .08], [r * .14, my]), { w: w * .7 });
  if (o.blush) { ctx.save(); ctx.globalAlpha *= o.blush; ctx.fillStyle = C.blush; ctx.beginPath(); ctx.arc(-r * .6, r * .2, r * .16, 0, 7); ctx.arc(r * .6, r * .2, r * .16, 0, 7); ctx.fill(); ctx.restore(); }
  if (o.mole) circle(o.mole * r * .48, r * .3, r * .055, C.ink, { w: 0 });
}
/** 火柴人；(x,y) 是头的中心，s 缩放。pose: stand / dance / ears / walk / run；phones: 0 戴着，>0 往上摘 */
function stick(x, y, s, o = {}) {
  at(x, y, s, 0, () => {
    const R = 66, lw = o.lw || 9, ph = o.phase || 0, pose = o.pose || 'stand';
    const nk = [0, R], hip = [0, R + 175];
    let arms, legs;
    if (pose === 'dance') { const b = Math.sin(ph) * 14; arms = [[[2, 120], [-70, 190 + b], [-44, 118 + b]], [[2, 120], [80, 160 - b], [118, 100 - b]]]; legs = [[[4, 250], [-50, 360]], [[4, 250], [56, 330], [96, 342]]]; }
    else if (pose === 'ears') { arms = [[[2, 115], [-90, 70], [-62, -6]], [[2, 115], [90, 70], [62, -6]]]; legs = [[[4, 250], [-40, 362]], [[4, 250], [42, 362]]]; }
    else if (pose === 'walk' || pose === 'run') {
      const k = pose === 'run' ? 1.4 : .8, sw = Math.sin(ph) * 46 * k, sw2 = Math.cos(ph) * 20 * k;
      arms = [[[2, 120], [-sw * .7, 200], [-sw, 230 - Math.abs(sw2)]], [[2, 120], [sw * .7, 200], [sw, 230 - Math.abs(sw2)]]];
      legs = [[[4, 250], [sw * .6, 305], [sw, 360 - Math.max(0, sw2)]], [[4, 250], [-sw * .6, 305], [-sw, 360 - Math.max(0, -sw2)]]];
    } else if (pose === 'wave') { arms = [[[2, 120], [-60, 200], [-70, 255]], [[2, 120], [86, 70], [110 + Math.sin(ph) * 16, -10]]]; legs = [[[4, 250], [-42, 362]], [[4, 250], [44, 362]]]; }
    else { arms = [[[2, 120], [-56, 200], [-66, 258]], [[2, 120], [58, 200], [68, 258]]]; legs = [[[4, 250], [-42, 362]], [[4, 250], [44, 362]]]; }
    ln([nk, hip], { w: lw, seed: 3 });
    arms.forEach((a, i) => ln(a, { w: lw, seed: 4 + i })); legs.forEach((a, i) => ln(a, { w: lw, seed: 6 + i }));
    at(0, 0, 1, o.nod || 0, () => {
      circle(0, 0, R, C.paper, { w: lw });
      face(R, o);
      const lift = o.phones;
      if (lift !== undefined && lift !== null) at(0, -lift * 120, 1, -lift * .25, () => alpha(1 - seg(lift, .8, 1.2), () => {
        arcL(0, -6, 84, Math.PI * 1.08, Math.PI * 1.92, { w: 10 });
        [-1, 1].forEach(sd => rrect(sd * 84 - 18, -30, 36, 62, 14, C.mint, { w: 8 }));
      }));
    });
  });
}
function notes(x, y, t, a = 1, n = 4) {
  const cols = [C.ink, C.red, C.mint, C.ink, C.red];
  for (let i = 0; i < n; i++) {
    const u = (t * .55 + i / n) % 1, xx = x + i * 30 + Math.sin(u * 6 + i) * 22 + u * 50, yy = y - u * 260;
    alpha(a * Math.sin(u * Math.PI), () => at(xx, yy, 1, Math.sin(t * 3 + i) * .25, () => { ctx.font = fnt(900, 44 + (i % 3) * 10); ctx.fillStyle = cols[i]; ctx.textAlign = 'center'; ctx.fillText(i % 2 ? '♫' : '♪', 0, 0); }));
  }
}

// ---------------- 字幕（安全区内，底部居中） ----------------
const CAPX = 864, CAPY = 872;
const CAPS = [];
/** 字幕：str 可含 \n 两行；hl 是要画红下划线的词 */
function cap(id, str, a, b, hl) { CAPS.push({ id, str, a, b, hl }); }
function drawCaps(t) {
  for (const c of CAPS) {
    if (t < c.a || t > c.b + .12) continue;
    const al = Math.min(seg(t, c.a, c.a + .15), 1 - seg(t, c.b, c.b + .12));
    const lines = c.str.split('\n'), size = lines.length > 1 ? 56 : 62, lh = size * 1.28;
    ctx.save(); ctx.globalAlpha = al;
    const rise = (1 - E.out(seg(t, c.a, c.a + .25))) * 14;
    lines.forEach((s, i) => {
      const y = CAPY - (lines.length - 1 - i) * lh + rise;
      const w = text(s, CAPX, y, { size, weight: 900, stroke: 16 });
      if (c.hl && s.includes(c.hl)) {
        ctx.font = fnt(900, size);
        const x0 = CAPX - w / 2 + ctx.measureText(s.slice(0, s.indexOf(c.hl))).width, k = ctx.measureText(c.hl).width;
        const p = E.out(seg(t, c.a + .25, c.a + .6));
        ctx.fillStyle = C.red; ctx.fillRect(x0, y + 14, k * p, 8);
      }
    });
    ctx.restore();
    if (al > .5) {
      ctx.font = fnt(900, size); const ws = lines.map(s => ctx.measureText(s).width), mw = Math.max(...ws);
      FRAME_TEXTS.push({ id: c.id, text: lines.join(''), x0: CAPX - mw / 2, y0: CAPY - (lines.length - 1) * lh - size, x1: CAPX + mw / 2, y1: CAPY + size * .3 });
    }
  }
}

// ---------------- 纸底 ----------------
let PAPER = null;
function makePaper() {
  PAPER = document.createElement('canvas'); PAPER.width = W; PAPER.height = H;
  const g = PAPER.getContext('2d'), r = rng(11);
  g.fillStyle = C.paper; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 16000 * W * H / (1920 * 1080); i++) { g.fillStyle = r() < .5 ? 'rgba(80,60,30,.05)' : 'rgba(255,255,255,.14)'; g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2); }
  const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .45, W / 2, H / 2, Math.hypot(W, H) * .62);
  v.addColorStop(0, 'rgba(90,60,20,0)'); v.addColorStop(1, 'rgba(90,60,20,.12)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
}
function paper() { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(PAPER, 0, 0); ctx.restore(); }

// ---------------- 事件、场景、转场 ----------------
const EV = []; window.EV = EV;
function ev(t, s, o = {}) { EV.push({ t: +t.toFixed(3), s, ...o }); }
const SCENES = [];   // {t0, t1, draw(t)}
const TRANS = [];    // {t0, t1, a: draw, b: draw, kind}
function mk() { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; }
const BUF = [mk(), mk()];
function drawTo(c, fn, t) { const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, W, H); const prev = ctx; ctx = g; ctx.save(); fn(t); ctx.restore(); ctx = prev; return c; }
function render(t) {
  FRAME_TEXTS.length = 0; ctx = MAIN;
  MAIN.setTransform(1, 0, 0, 1, 0, 0); MAIN.globalAlpha = 1; MAIN.globalCompositeOperation = 'source-over';
  const tr = TRANS.find(x => t >= x.t0 && t < x.t1);
  if (tr) {
    const p = seg(t, tr.t0, tr.t1);
    // 转场时两幕的文字不进阅读检查（只算字幕）
    const A = drawTo(BUF[0], tr.a, t), B = drawTo(BUF[1], tr.b, t); FRAME_TEXTS.length = 0;
    tr.kind(p, A, B, t);
  } else {
    const s = SCENES.find(x => t >= x.t0 && t < x.t1) || SCENES[SCENES.length - 1];
    MAIN.save(); s.draw(t); MAIN.restore();
  }
  ctx = MAIN; MAIN.setTransform(1, 0, 0, 1, 0, 0); MAIN.globalAlpha = 1;
  if (window.FLASH) window.FLASH(t);
  drawCaps(t);
}
const TR = {
  pushUp(p, A, B) { const e = E.io(p); MAIN.drawImage(A, 0, -H * e); MAIN.drawImage(B, 0, H * (1 - e)); },
  pushL(p, A, B) { const e = E.io(p); MAIN.drawImage(A, -W * e, 0); MAIN.drawImage(B, W * (1 - e), 0); },
  dropIn(p, A, B) { MAIN.drawImage(A, 0, shakeAt(p * .6, 0, 14, 9)); const e = E.bounce(seg(p, .15, 1)); MAIN.save(); MAIN.shadowColor = 'rgba(0,0,0,.25)'; MAIN.shadowBlur = 40; MAIN.drawImage(B, 0, -H * (1 - e)); MAIN.restore(); },
  disc(p, A, B, x = 470, y = 440) {
    MAIN.drawImage(A, 0, 0);
    const r = E.in(p) * Math.hypot(W, H);
    MAIN.save(); MAIN.beginPath(); MAIN.arc(x, y, r, 0, 7); MAIN.clip(); MAIN.drawImage(B, 0, 0); MAIN.restore();
    MAIN.save(); MAIN.beginPath(); MAIN.arc(x, y, r, 0, 7); MAIN.lineWidth = 10; MAIN.strokeStyle = C.ink; MAIN.stroke(); MAIN.restore();
  },
};
window.render = render;
window.TEXTS = t => { render(t); return FRAME_TEXTS.slice(); };

async function boot() {
  for (const f of ['900 60px "Noto Sans SC Variable"', '800 60px "Noto Sans SC Variable"']) { try { await document.fonts.load(f, '这首歌第一遍你觉得一般×0123456789好感♥♪♫'); } catch (e) {} }
  await document.fonts.ready;
  makePaper();
  EV.sort((a, b) => a.t - b.t);
  render(parseFloat(QS.get('t') || '0'));
  window.READY = true;
}
