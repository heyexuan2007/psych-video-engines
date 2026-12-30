// ============================================================
// 拍立得 + 软木板 引擎：一整块软木板是“世界”，镜头在上面推拉平移；
// 拍立得（可翻面、可显影）、图钉、红毛线、红笔圈、勾选框、便签、橡皮章；字幕是贴着胶带的白纸条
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
const HAND = "'Ma Shan Zheng','Noto Sans SC Variable',serif";
const MONO = "'Mono','Noto Sans SC Variable',monospace";
const INK = '#26231f', RED = '#cf2b23', PEN = '#d0261e', BLUE = '#1f4fa8', PAPER = '#fbf8f1', CREAM = '#f6f1e6', HL = '#d0261e', GOLD = '#d9a93a';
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
  if (o.glow) { ctx.shadowColor = o.glow; ctx.shadowBlur = o.blur || 28; }
  if (o.stroke) { ctx.lineJoin = 'round'; ctx.strokeStyle = o.stroke; ctx.lineWidth = o.sw || 10; ctx.strokeText(str, x, y); }
  ctx.fillStyle = o.col || INK; ctx.fillText(str, x, y); ctx.restore();
}
/** 手写字（行楷）；p<1 时从左往右一个字一个字写出来 */
function hand(str, x, y, size, col = INK, p = 1, align = 'center') {
  const n = Math.ceil(str.length * clamp(p)); if (n <= 0) return;
  ctx.save(); ctx.font = `400 ${size}px ${HAND}`; ctx.textBaseline = 'middle';
  const w = ctx.measureText(str).width, x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  ctx.textAlign = 'left'; ctx.fillStyle = col; ctx.fillText(str.slice(0, n), x0, y); ctx.restore();
}
function tw(str, size, weight = 700, font = SANS) { ctx.save(); ctx.font = `${weight} ${size}px ${font}`; const w = ctx.measureText(str).width; ctx.restore(); return w; }

// ---------------- 软木板 ----------------
let CORK = null, GRAIN = null;
function makeCork() {
  const S = 1024; CORK = mk(S, S); const g = CORK.getContext('2d');
  g.fillStyle = '#b5844f'; g.fillRect(0, 0, S, S);
  const R = rng(17);
  // 大块的明暗斑
  for (let i = 0; i < 90; i++) {
    const x = R() * S, y = R() * S, r = 40 + R() * 120, d = R() > .5;
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      g.fillStyle = radial(x + ox, y + oy, r, [[0, d ? 'rgba(90,55,25,.16)' : 'rgba(230,180,120,.12)'], [1, 'rgba(0,0,0,0)']], g);
      g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
    }
  }
  // 颗粒：深浅不一的小碎粒
  for (let i = 0; i < 26000; i++) {
    const x = R() * S, y = R() * S, r = .6 + R() * R() * 3.2, k = R();
    g.fillStyle = k < .45 ? `rgba(70,40,18,${.25 + R() * .4})` : k < .8 ? `rgba(150,100,55,${.3 + R() * .4})` : `rgba(235,195,140,${.25 + R() * .35})`;
    g.beginPath(); g.ellipse(x, y, r, r * (.5 + R() * .6), R() * 3, 0, 7); g.fill();
  }
  // 几个旧图钉孔
  for (let i = 0; i < 40; i++) { const x = R() * S, y = R() * S; g.fillStyle = 'rgba(40,22,8,.55)'; g.beginPath(); g.arc(x, y, 1.6 + R() * 1.2, 0, 7); g.fill(); }
  GRAIN = mk(512, 512); const n = GRAIN.getContext('2d'), id = n.createImageData(512, 512), R2 = rng(9);
  for (let i = 0; i < id.data.length; i += 4) { const v = R2() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
  n.putImageData(id, 0, 0);
}
let CORKPAT = null;
/** 在世界坐标里铺满当前视野（调用时 ctx 已经是世界变换） */
function cork(view) {
  if (!CORKPAT) CORKPAT = ctx.createPattern(CORK, 'repeat');
  ctx.fillStyle = CORKPAT; ctx.fillRect(view.x0 - 10, view.y0 - 10, view.x1 - view.x0 + 20, view.y1 - view.y0 + 20);
}
/** 台灯光：左上暖光 + 右下压暗（屏幕坐标） */
function lamp(k = 1) {
  ctx.save(); ctx.globalCompositeOperation = 'soft-light';
  ctx.fillStyle = radial(W * .32, H * .18, W * .9, [[0, `rgba(255,230,180,${.55 * k})`], [.55, 'rgba(255,210,150,0)'], [1, `rgba(0,0,0,${.6 * k})`]]); ctx.fillRect(0, 0, W, H);
  ctx.restore();
}
function vignette(k) { ctx.fillStyle = radial(CX, H * .46, W * .78, [[.42, 'rgba(0,0,0,0)'], [1, `rgba(20,10,0,${k})`]]); ctx.fillRect(0, 0, W, H); }
function grain(t, a = .05) {
  ctx.save(); ctx.globalAlpha = a; ctx.globalCompositeOperation = 'overlay';
  const f = Math.floor(t * 24), ox = hash(f) * 512, oy = hash(f + 9) * 512;
  for (let x = -ox; x < W; x += 512) for (let y = -oy; y < H; y += 512) ctx.drawImage(GRAIN, x, y);
  ctx.restore();
}

// ---------------- 图钉、毛线、胶带 ----------------
const PINCOL = { red: ['#ff6a5c', '#c4221a', '#7d0f0a'], blue: ['#7fb2ff', '#2b62c9', '#123a80'], yellow: ['#ffe27a', '#e0a91a', '#8a6306'], green: ['#8fe0a0', '#2f9a52', '#145c2c'], white: ['#ffffff', '#dad6cf', '#8e8a83'] };
/** 图钉（俯视）：p 是按下去的进度，按下前更大、影子更远 */
function pin(x, y, col = 'red', p = 1) {
  if (p <= 0) return;
  const c = PINCOL[col] || PINCOL.red, s = lerp(1.7, 1, E.in(p)), off = lerp(26, 5, E.in(p));
  ctx.save(); ctx.globalAlpha *= clamp(p * 3);
  ctx.fillStyle = 'rgba(30,15,5,.35)'; ctx.beginPath(); ctx.ellipse(x + off, y + off * 1.2, 15 * s, 13 * s, 0, 0, 7); ctx.fill();
  at(x, y, s, 0, () => {
    ctx.fillStyle = radial(-5, -6, 20, [[0, c[0]], [.55, c[1]], [1, c[2]]]); ctx.beginPath(); ctx.arc(0, 0, 15, 0, 7); ctx.fill();
    ctx.fillStyle = radial(-2, -3, 10, [[0, c[0]], [1, c[1]]]); ctx.beginPath(); ctx.arc(0, 0, 9, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.ellipse(-6, -7, 4.5, 3, -.6, 0, 7); ctx.fill();
  });
  ctx.restore();
}
/** 红毛线：pts 之间自然下垂，p 是拉出来的比例 */
function yarn(pts, p = 1, col = '#c8231c', sag = 40, wid = 5) {
  if (p <= 0 || pts.length < 2) return;
  const S = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], mx = (x0 + x1) / 2, my = (y0 + y1) / 2 + sag * Math.min(1, Math.hypot(x1 - x0, y1 - y0) / 500);
    for (let k = 0; k <= 24; k++) { const u = k / 24; S.push([(1 - u) * (1 - u) * x0 + 2 * u * (1 - u) * mx + u * u * x1, (1 - u) * (1 - u) * y0 + 2 * u * (1 - u) * my + u * u * y1]); }
  }
  let L = 0; const acc = [0]; for (let i = 1; i < S.length; i++) { L += Math.hypot(S[i][0] - S[i - 1][0], S[i][1] - S[i - 1][1]); acc.push(L); }
  const lim = L * clamp(p);
  const path = () => { ctx.beginPath(); ctx.moveTo(...S[0]); for (let i = 1; i < S.length; i++) { if (acc[i] > lim) { const f = (lim - acc[i - 1]) / (acc[i] - acc[i - 1]); ctx.lineTo(lerp(S[i - 1][0], S[i][0], f), lerp(S[i - 1][1], S[i][1], f)); break; } ctx.lineTo(...S[i]); } };
  ctx.save(); ctx.lineCap = ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(30,12,4,.35)'; ctx.lineWidth = wid + 1; ctx.translate(4, 7); path(); ctx.stroke(); ctx.translate(-4, -7);
  ctx.strokeStyle = col; ctx.lineWidth = wid; path(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,170,150,.45)'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 5]); path(); ctx.stroke();
  ctx.restore();
}
/** 半透明美纹纸胶带 */
function tape(x, y, w, rot, a = 1) {
  alpha(a, () => at(x, y, 1, rot, () => {
    ctx.fillStyle = 'rgba(238,226,190,.78)';
    ctx.beginPath(); ctx.moveTo(-w / 2, -16);
    for (let i = 0; i <= 6; i++) ctx.lineTo(-w / 2 + (i % 2 ? 4 : 0), -16 + i * 32 / 6);
    ctx.lineTo(w / 2, 16); for (let i = 6; i >= 0; i--) ctx.lineTo(w / 2 - (i % 2 ? 4 : 0), -16 + i * 32 / 6);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(-w / 2 + 4, -12, w - 8, 5);
  }));
}

// ---------------- 人脸（原创插画，缓存成小图） ----------------
const FACES = {};
function faceImg(key, P, S = 640) {
  if (FACES[key]) return FACES[key];
  const prev = ctx, c = mk(S, S); ctx = c.getContext('2d');
  drawFace(S, P); ctx = prev; return (FACES[key] = c);
}
function drawFace(S, P) {
  const cx = S / 2, fy = S * .45, fw = S * .158, fh = S * .212, sk = P.skin, hc = P.hair;
  ctx.fillStyle = linear(0, 0, S, S, [[0, P.bg[0]], [1, P.bg[1]]]); ctx.fillRect(0, 0, S, S);
  ctx.fillStyle = radial(S * .3, S * .25, S * .7, [[0, 'rgba(255,255,255,.35)'], [1, 'rgba(255,255,255,0)']]); ctx.fillRect(0, 0, S, S);
  const earY = fy + fh * .04, earL = cx - fw * .98, earR = cx + fw * .98;
  // 后面的头发
  ctx.fillStyle = hc[1];
  if (P.style === 'long') {
    ctx.beginPath(); ctx.moveTo(cx - fw * 1.25, fy - fh * .4);
    ctx.bezierCurveTo(cx - fw * 1.55, fy + fh * .8, cx - fw * 1.7, fy + fh * 1.6, cx - fw * 1.45, S * .86);
    ctx.lineTo(cx + fw * 1.5, S * .86); ctx.bezierCurveTo(cx + fw * 1.75, fy + fh * 1.5, cx + fw * 1.5, fy + fh * .6, cx + fw * 1.25, fy - fh * .4);
    ctx.closePath(); ctx.fill();
  } else {
    // 低发髻
    ctx.beginPath(); ctx.ellipse(cx + fw * .25, fy - fh * .78, fw * .62, fh * .42, -.3, 0, 7); ctx.fill();
  }
  // 肩膀和衣服
  ctx.fillStyle = linear(0, S * .78, 0, S, [[0, P.top[0]], [1, P.top[1]]]);
  ctx.beginPath(); ctx.moveTo(cx - S * .46, S + 10); ctx.bezierCurveTo(cx - S * .44, S * .86, cx - S * .26, S * .8, cx - fw * .55, S * .79);
  ctx.lineTo(cx + fw * .55, S * .79); ctx.bezierCurveTo(cx + S * .26, S * .8, cx + S * .44, S * .86, cx + S * .46, S + 10); ctx.closePath(); ctx.fill();
  // 脖子
  ctx.fillStyle = linear(0, fy + fh * .5, 0, S * .84, [[0, sk[2]], [1, sk[1]]]);
  ctx.beginPath(); ctx.moveTo(cx - fw * .46, fy + fh * .45); ctx.lineTo(cx - fw * .5, S * .8); ctx.quadraticCurveTo(cx, S * .87, cx + fw * .5, S * .8); ctx.lineTo(cx + fw * .46, fy + fh * .45); ctx.closePath(); ctx.fill();
  // 领口
  ctx.fillStyle = P.top[0]; ctx.beginPath(); ctx.moveTo(cx - fw * 1.1, S * .8); ctx.quadraticCurveTo(cx, S * .9, cx + fw * 1.1, S * .8); ctx.lineTo(cx + fw * 1.4, S * .84); ctx.quadraticCurveTo(cx, S * .96, cx - fw * 1.4, S * .84); ctx.closePath(); ctx.fill();
  // 耳朵
  for (const ex of [earL, earR]) {
    const d = ex < cx ? -1 : 1;
    ctx.fillStyle = sk[1]; ctx.beginPath(); ctx.ellipse(ex, earY, fw * .15, fh * .16, d * .15, 0, 7); ctx.fill();
    ctx.strokeStyle = sk[2]; ctx.lineWidth = S * .005; ctx.beginPath(); ctx.ellipse(ex + d * fw * .02, earY, fw * .07, fh * .09, d * .15, -1.2, 1.6); ctx.stroke();
  }
  // 脸
  const facePath = () => {
    ctx.beginPath(); ctx.moveTo(cx, fy - fh);
    ctx.bezierCurveTo(cx + fw * 1.06, fy - fh, cx + fw * 1.06, fy + fh * .2, cx + fw * .66, fy + fh * .7);
    ctx.quadraticCurveTo(cx + fw * .32, fy + fh * 1.02, cx, fy + fh * 1.02);
    ctx.quadraticCurveTo(cx - fw * .32, fy + fh * 1.02, cx - fw * .66, fy + fh * .7);
    ctx.bezierCurveTo(cx - fw * 1.06, fy + fh * .2, cx - fw * 1.06, fy - fh, cx, fy - fh); ctx.closePath();
  };
  facePath(); ctx.fillStyle = radial(cx - fw * .3, fy - fh * .3, fh * 1.6, [[0, sk[0]], [.7, sk[1]], [1, sk[2]]]); ctx.fill();
  ctx.save(); facePath(); ctx.clip();
  ctx.fillStyle = linear(cx - fw, 0, cx + fw, 0, [[0, 'rgba(0,0,0,0)'], [.7, 'rgba(0,0,0,0)'], [1, 'rgba(120,60,40,.18)']]); ctx.fillRect(0, 0, S, S);
  // 腮红
  for (const d of [-1, 1]) { ctx.fillStyle = radial(cx + d * fw * .56, fy + fh * .32, fw * .32, [[0, `rgba(240,120,120,${P.blush})`], [1, 'rgba(240,120,120,0)']]); ctx.fillRect(0, 0, S, S); }
  ctx.restore();
  // 眉毛
  ctx.strokeStyle = hc[1]; ctx.lineCap = 'round';
  for (const d of [-1, 1]) {
    ctx.lineWidth = S * .011; ctx.beginPath();
    ctx.moveTo(cx + d * fw * .2, fy - fh * .2 + P.browY); ctx.quadraticCurveTo(cx + d * fw * .5, fy - fh * .31 + P.browY - P.browArch, cx + d * fw * .8, fy - fh * .2 + P.browY); ctx.stroke();
  }
  // 眼睛
  for (const d of [-1, 1]) {
    const ex = cx + d * fw * .44, ey = fy + fh * .02, ew = fw * .25, eh = fh * .085 * P.eyeOpen;
    const almond = () => { ctx.beginPath(); ctx.moveTo(ex - ew, ey); ctx.quadraticCurveTo(ex, ey - eh * 1.6, ex + ew, ey - eh * .25 * d * 0); ctx.quadraticCurveTo(ex, ey + eh * 1.1, ex - ew, ey); ctx.closePath(); };
    almond(); ctx.fillStyle = '#fbf6f0'; ctx.fill();
    ctx.save(); almond(); ctx.clip();
    ctx.fillStyle = P.eye; ctx.beginPath(); ctx.arc(ex + d * ew * .05, ey - eh * .15, eh * 1.05, 0, 7); ctx.fill();
    ctx.fillStyle = '#120d0a'; ctx.beginPath(); ctx.arc(ex + d * ew * .05, ey - eh * .15, eh * .5, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(ex + d * ew * .05 - eh * .35, ey - eh * .5, eh * .25, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(80,40,20,.25)'; ctx.fillRect(ex - ew, ey - eh * 2, ew * 2, eh * .9);
    ctx.restore();
    ctx.strokeStyle = '#1c1210'; ctx.lineWidth = S * .009; ctx.beginPath(); ctx.moveTo(ex - ew * 1.05, ey + 1); ctx.quadraticCurveTo(ex, ey - eh * 1.65, ex + ew * 1.08, ey - eh * .1); ctx.stroke();
    ctx.lineWidth = S * .006; ctx.beginPath(); ctx.moveTo(ex + d * ew * 1.02, ey - eh * .2 * (d > 0 ? 1 : 1)); ctx.lineTo(ex + d * ew * 1.3, ey - eh * .75); ctx.stroke();
    if (P.smile > .5) { ctx.strokeStyle = 'rgba(120,60,40,.35)'; ctx.lineWidth = S * .004; ctx.beginPath(); ctx.moveTo(ex - ew * .7, ey + eh * 1.45); ctx.quadraticCurveTo(ex, ey + eh * 1.9, ex + ew * .7, ey + eh * 1.45); ctx.stroke(); }
  }
  // 鼻子
  ctx.strokeStyle = 'rgba(130,70,50,.55)'; ctx.lineWidth = S * .006;
  ctx.beginPath(); ctx.moveTo(cx + fw * .05, fy + fh * .12); ctx.quadraticCurveTo(cx + fw * .14, fy + fh * .32, cx + fw * .02, fy + fh * .37); ctx.stroke();
  ctx.fillStyle = 'rgba(130,70,50,.35)'; for (const d of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + d * fw * .1, fy + fh * .37, fw * .045, fh * .02, 0, 0, 7); ctx.fill(); }
  // 嘴
  const my = fy + fh * .58, mw = fw * .36 + P.smile * fw * .08, up = P.smile * fh * .09;
  ctx.fillStyle = P.lip;
  ctx.beginPath(); ctx.moveTo(cx - mw, my - up); ctx.quadraticCurveTo(cx - mw * .5, my - fh * .07, cx, my - fh * .045); ctx.quadraticCurveTo(cx + mw * .5, my - fh * .07, cx + mw, my - up);
  ctx.quadraticCurveTo(cx, my + fh * .02 + up * .4, cx - mw, my - up); ctx.fill();
  if (P.smile > .5) {
    ctx.fillStyle = '#fffaf2'; ctx.beginPath(); ctx.moveTo(cx - mw * .86, my - up * .85); ctx.quadraticCurveTo(cx, my + fh * .02 + up * .4, cx + mw * .86, my - up * .85); ctx.quadraticCurveTo(cx, my + fh * .1 + up * .8, cx - mw * .86, my - up * .85); ctx.fill();
  }
  ctx.fillStyle = P.lip; ctx.beginPath(); ctx.moveTo(cx - mw * .92, my - up * .8 + (P.smile > .5 ? fh * .02 : 0));
  ctx.quadraticCurveTo(cx, my + fh * (P.smile > .5 ? .2 : .13) + up, cx + mw * .92, my - up * .8 + (P.smile > .5 ? fh * .02 : 0));
  ctx.quadraticCurveTo(cx, my + fh * (P.smile > .5 ? .1 : .02) + up * .6, cx - mw * .92, my - up * .8 + (P.smile > .5 ? fh * .02 : 0)); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(cx + mw * .2, my + fh * .06 + up * .5, mw * .22, fh * .015, 0, 0, 7); ctx.fill();
  // 前面的头发：发际线 + 侧分
  ctx.fillStyle = linear(0, fy - fh * 1.3, 0, fy, [[0, hc[0]], [1, hc[1]]]);
  ctx.beginPath(); ctx.moveTo(cx - fw * 1.12, fy + fh * (P.style === 'long' ? .9 : -.05));
  if (P.style === 'long') ctx.bezierCurveTo(cx - fw * 1.22, fy + fh * .2, cx - fw * 1.3, fy - fh * .9, cx - fw * .4, fy - fh * 1.16);
  else ctx.bezierCurveTo(cx - fw * 1.15, fy - fh * .5, cx - fw * 1.0, fy - fh * 1.0, cx - fw * .4, fy - fh * 1.14);
  ctx.quadraticCurveTo(cx + fw * .6, fy - fh * 1.26, cx + fw * 1.1, fy - fh * .55);
  ctx.quadraticCurveTo(cx + fw * 1.22, fy - fh * .2, cx + fw * 1.1, fy - fh * .02);   // 右边别在耳后
  ctx.quadraticCurveTo(cx + fw * .98, fy - fh * .5, cx + fw * .55, fy - fh * .72);
  ctx.quadraticCurveTo(cx - fw * .05, fy - fh * .62, cx - fw * .32, fy - fh * .86);   // 侧分线
  if (P.style === 'long') { ctx.quadraticCurveTo(cx - fw * .86, fy - fh * .45, cx - fw * .9, fy + fh * .2); ctx.quadraticCurveTo(cx - fw * .95, fy + fh * .6, cx - fw * .82, fy + fh * .92); }
  else { ctx.quadraticCurveTo(cx - fw * .85, fy - fh * .55, cx - fw * .92, fy - fh * .1); }
  ctx.closePath(); ctx.fill();
  // 发丝高光
  ctx.strokeStyle = hc[2]; ctx.lineWidth = S * .005; ctx.globalAlpha = .55;
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(cx - fw * (.2 - i * .12), fy - fh * 1.08); ctx.quadraticCurveTo(cx + fw * (.3 + i * .12), fy - fh * 1.08, cx + fw * (.75 + i * .06), fy - fh * (.7 - i * .05)); ctx.stroke(); }
  ctx.globalAlpha = 1;
  // 耳环（画在头发上面，右耳一定露着）
  if (P.ear === 'hoop') for (const ex of P.style === 'long' ? [earR] : [earL, earR]) {
    ctx.strokeStyle = GOLD; ctx.lineWidth = S * .014; ctx.beginPath(); ctx.arc(ex + (ex > cx ? 4 : -4), earY + fh * .33, fw * .26, -Math.PI * .45, Math.PI * 1.45); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,240,190,.8)'; ctx.lineWidth = S * .005; ctx.beginPath(); ctx.arc(ex + (ex > cx ? 4 : -4), earY + fh * .33, fw * .26, Math.PI * .7, Math.PI * 1.1); ctx.stroke();
  }
}

// ---------------- 拍立得 ----------------
const PW0 = 340, PH0 = 410, PM = 20, PIMG = PW0 - PM * 2;
/**
 * 一张拍立得。原点在中心
 * o: { x, y, rot, s, a, face:[key,P], flip (0 正面 … 1 背面，绕竖轴翻), dev (显影 0..1), lift, label, back(w,h), pin, pinP, dim, over(fn 画在照片里) }
 */
function polaroid(o) {
  const { x, y, rot = 0, s = 1, a = 1, flip = 0, dev = 1, lift = 0 } = o;
  if (a <= .003) return;
  const ang = flip * Math.PI, sx = Math.cos(ang), showBack = sx < 0;
  alpha(a, () => at(x, y, s * (1 + lift * .06), rot, () => {
    const w = PW0, h = PH0;
    ctx.save(); ctx.shadowColor = 'rgba(30,14,4,.55)'; ctx.shadowBlur = 18 + lift * 40; ctx.shadowOffsetX = 6 + lift * 18; ctx.shadowOffsetY = 10 + lift * 30;
    ctx.save(); ctx.scale(Math.max(.02, Math.abs(sx)), 1);
    ctx.fillStyle = PAPER; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.restore(); ctx.restore();
    ctx.save(); ctx.scale(Math.max(.02, Math.abs(sx)), 1);
    if (!showBack) {
      const ix = -w / 2 + PM, iy = -h / 2 + PM;
      ctx.fillStyle = '#1d1c19'; ctx.fillRect(ix, iy, PIMG, PIMG);
      if (o.face) {
        const img = faceImg(o.face[0], o.face[1]);
        ctx.save(); ctx.beginPath(); ctx.rect(ix, iy, PIMG, PIMG); ctx.clip();
        ctx.drawImage(img, ix, iy, PIMG, PIMG);
        if (o.over) { ctx.save(); ctx.translate(ix, iy); ctx.scale(PIMG / 640, PIMG / 640); o.over(); ctx.restore(); }
        if (dev < 1) {   // 显影：先是墨绿发黑，慢慢透出来
          const d = E.sine(dev);
          ctx.globalAlpha = 1 - d; ctx.fillStyle = '#23281f'; ctx.fillRect(ix, iy, PIMG, PIMG);
          ctx.globalAlpha = Math.sin(Math.PI * d) * .35; ctx.fillStyle = '#4b6a7a'; ctx.fillRect(ix, iy, PIMG, PIMG); ctx.globalAlpha = 1;
        }
        // 相纸的光泽
        ctx.fillStyle = linear(ix, iy, ix + PIMG, iy + PIMG, [[0, 'rgba(255,255,255,.16)'], [.35, 'rgba(255,255,255,0)'], [.8, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.12)']]); ctx.fillRect(ix, iy, PIMG, PIMG);
        ctx.restore();
      }
      ctx.strokeStyle = 'rgba(0,0,0,.12)'; ctx.lineWidth = 1.5; ctx.strokeRect(ix, iy, PIMG, PIMG);
      if (o.label) hand(o.label, 0, h / 2 - 44, 40, o.labelCol || INK, o.labelP ?? 1);
    } else {
      ctx.save();
      ctx.fillStyle = '#ece8df'; ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.fillStyle = 'rgba(0,0,0,.06)'; ctx.fillRect(-w / 2 + PM, -h / 2 + PM, PIMG, PIMG);
      if (o.back) o.back(w, h);
      ctx.restore();
    }
    // 纸面的明暗（翻转时一侧变暗）
    ctx.fillStyle = `rgba(0,0,0,${(1 - Math.abs(sx)) * .35 + (o.dim || 0)})`; ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.restore();
    if (o.pin) pin(0, -h / 2 + 18, o.pin, o.pinP ?? 1);
  }));
}

// ---------------- 便签、圈、勾、章 ----------------
function sticky(x, y, w, h, rot, col, fn, a = 1, s = 1) {
  alpha(a, () => at(x, y, s, rot, () => {
    ctx.save(); ctx.shadowColor = 'rgba(30,14,4,.45)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 8; ctx.shadowOffsetX = 4;
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2); ctx.lineTo(w / 2, -h / 2); ctx.lineTo(w / 2, h / 2 - 8); ctx.quadraticCurveTo(w / 2 - 4, h / 2, w / 2 - 14, h / 2 + 2); ctx.lineTo(-w / 2, h / 2); ctx.closePath(); ctx.fill(); ctx.restore();
    ctx.fillStyle = 'rgba(0,0,0,.06)'; ctx.fillRect(-w / 2, -h / 2, w, 22);
    if (fn) fn();
  }));
}
/** 红笔圈：p 是画出的比例 */
function penCircle(x, y, rx, ry, p, rot = .05, col = PEN, lw = 6) {
  if (p <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, -.4, -.4 + p * (Math.PI * 2 + .45)); ctx.stroke(); ctx.restore();
}
/** 红笔箭头（手画的弯箭头） */
function penArrow(x0, y0, x1, y1, bend, p, col = PEN, lw = 6) {
  if (p <= 0) return;
  const mx = (x0 + x1) / 2 - (y1 - y0) * bend, my = (y0 + y1) / 2 + (x1 - x0) * bend, n = 30, k = Math.ceil(n * clamp(p));
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath();
  let px = x0, py = y0; ctx.moveTo(x0, y0);
  for (let i = 1; i <= k; i++) { const u = i / n; px = (1 - u) * (1 - u) * x0 + 2 * u * (1 - u) * mx + u * u * x1; py = (1 - u) * (1 - u) * y0 + 2 * u * (1 - u) * my + u * u * y1; ctx.lineTo(px, py); }
  ctx.stroke();
  if (p >= 1) { const a = Math.atan2(y1 - my, x1 - mx); for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - Math.cos(a + d * .5) * 26, y1 - Math.sin(a + d * .5) * 26); ctx.stroke(); } }
  ctx.restore();
}
function checkbox(x, y, p, size = 34, col = PEN) {
  ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.strokeRect(x - size / 2, y - size / 2, size, size);
  if (p <= 0) return;
  const k = size / 32, pts = [[-12, 0], [-3, 12], [22, -22]], L1 = Math.hypot(9, 12), L2 = Math.hypot(25, 34), d = p * (L1 + L2);
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  if (d <= L1) ctx.lineTo(lerp(-12, -3, d / L1), lerp(0, 12, d / L1));
  else { ctx.lineTo(-3, 12); const q = (d - L1) / L2; ctx.lineTo(lerp(-3, 22, q), lerp(12, -22, q)); }
  ctx.stroke(); ctx.restore();
}
/** 红笔打叉 */
function penCross(x, y, r, p, col = PEN, lw = 7) {
  if (p <= 0) return;
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round';
  const a = clamp(p * 2), b = clamp(p * 2 - 1);
  ctx.beginPath(); ctx.moveTo(x - r, y - r); ctx.lineTo(x - r + 2 * r * a, y - r + 2 * r * a); ctx.stroke();
  if (b > 0) { ctx.beginPath(); ctx.moveTo(x + r, y - r); ctx.lineTo(x + r - 2 * r * b, y - r + 2 * r * b); ctx.stroke(); }
  ctx.restore();
}
const STAMPS = {};
function stampImg(label, size, sub, color, spacing = .15, pad = 80) {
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
  for (let i = 0; i < pw * ph / 45; i++) { o.globalAlpha = .3 + R() * .7; o.beginPath(); o.arc((R() - .5) * oc.width, (R() - .5) * oc.height, .6 + R() * 2.4, 0, 7); o.fill(); }
  ctx = prev; return (STAMPS[key] = oc);
}
function stamp(x, y, label, rot, p, { size = 64, sub = '', color = RED, spacing = .15, pad = 80 } = {}) {
  if (p <= 0) return;
  const img = stampImg(label, size, sub, color, spacing, pad), e = E.in(p), s = lerp(1.9, 1, e);
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); ctx.globalAlpha *= .9 * clamp(p * 1.6);
  ctx.drawImage(img, -img.width / 2, -img.height / 2); ctx.restore();
}
/** 对话气泡（白纸剪出来的） */
function bubble(x, y, w, h, tailX, tailY, fn, p = 1, rot = 0) {
  if (p <= 0) return;
  alpha(clamp(p * 2), () => at(x, y, E.back(p), rot, () => {
    ctx.save(); ctx.shadowColor = 'rgba(30,14,4,.45)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 8;
    ctx.fillStyle = PAPER; rr(-w / 2, -h / 2, w, h, 26); ctx.fill();
    ctx.beginPath(); ctx.moveTo(tailX - 22, h / 2 - 4); ctx.lineTo(tailX + 22, h / 2 - 4); ctx.lineTo(tailX + tailY[0], h / 2 + tailY[1]); ctx.closePath(); ctx.fill(); ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = 3.5; rr(-w / 2, -h / 2, w, h, 26); ctx.stroke();
    ctx.fillStyle = PAPER; ctx.beginPath(); ctx.moveTo(tailX - 20, h / 2 - 6); ctx.lineTo(tailX + 20, h / 2 - 6); ctx.lineTo(tailX + tailY[0], h / 2 + tailY[1]); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(tailX - 20, h / 2); ctx.lineTo(tailX + tailY[0], h / 2 + tailY[1]); ctx.lineTo(tailX + 20, h / 2); ctx.stroke();
    if (fn) fn();
  }));
}
/** 果酱罐（线稿 + 标签色块） */
function jar(x, y, s, label, fill, rot = 0) {
  at(x, y, s, rot, () => {
    ctx.save(); ctx.shadowColor = 'rgba(30,14,4,.45)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 8;
    ctx.fillStyle = 'rgba(250,246,238,.9)'; rr(-70, -70, 140, 160, 26); ctx.fill(); ctx.restore();
    ctx.fillStyle = fill; rr(-62, -40, 124, 122, 20); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.35)'; rr(-52, -32, 18, 100, 9); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4.5; rr(-70, -70, 140, 160, 26); ctx.stroke();
    ctx.fillStyle = '#d8d2c6'; rr(-62, -96, 124, 32, 8); ctx.fill(); ctx.stroke();
    for (let i = -48; i <= 48; i += 12) { ctx.beginPath(); ctx.moveTo(i, -92); ctx.lineTo(i, -68); ctx.lineWidth = 2; ctx.stroke(); }
    ctx.fillStyle = PAPER; rr(-58, -8, 116, 56, 6); ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
    hand(label, 0, 20, 34, INK);
  });
}

// ---------------- 字幕：白纸条 + 两头胶带 ----------------
const CAPX = 864, CAPY = 880;
const CAPS = [], FRAME_TEXTS = [];
function pushText(id, str, x0, y0, w, h) { FRAME_TEXTS.push({ id, text: str, x0, y0, x1: x0 + w, y1: y0 + h }); }
function cap(id, str, a, b, hl) { CAPS.push({ id, str, a, b, hl }); }
function drawCaps(t) {
  for (const c of CAPS) {
    if (t < c.a || t > c.b + .12) continue;
    const al = Math.min(seg(t, c.a, c.a + .12), 1 - seg(t, c.b, c.b + .12));
    let size = 46; while (tw(c.str, size, 700) > 1320) size -= 2;
    ctx.save(); ctx.globalAlpha = al; ctx.font = `700 ${size}px ${SANS}`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    const w = ctx.measureText(c.str).width, pw = w + 90, ph = size * 1.9, rise = (1 - E.out(seg(t, c.a, c.a + .25))) * 8, y = CAPY + rise;
    const R = rng(c.id.length * 7 + c.str.length);
    ctx.save(); ctx.shadowColor = 'rgba(20,10,0,.45)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 6;
    ctx.fillStyle = 'rgba(251,248,241,.97)';
    ctx.beginPath(); ctx.moveTo(CAPX - pw / 2, y - ph / 2);
    for (let x = CAPX - pw / 2; x <= CAPX + pw / 2; x += 18) ctx.lineTo(x, y - ph / 2 + (R() - .5) * 2.5);
    ctx.lineTo(CAPX + pw / 2, y + ph / 2);
    for (let x = CAPX + pw / 2; x >= CAPX - pw / 2; x -= 18) ctx.lineTo(x, y + ph / 2 + (R() - .5) * 2.5);
    ctx.closePath(); ctx.fill(); ctx.restore();
    tape(CAPX - pw / 2 + 6, y - ph / 2 + 6, 86, -.5); tape(CAPX + pw / 2 - 6, y - ph / 2 + 6, 86, .5);
    const i = c.hl ? c.str.indexOf(c.hl) : -1;
    const parts = i >= 0 ? [c.str.slice(0, i), c.hl, c.str.slice(i + c.hl.length)] : [c.str, '', ''];
    let px = CAPX - w / 2;
    ctx.globalAlpha = al;
    parts.forEach((s, k) => { if (!s) return; ctx.fillStyle = k === 1 ? HL : INK; ctx.fillText(s, px, y + 3); px += ctx.measureText(s).width; });
    ctx.restore();
    if (al > .5) pushText(c.id, c.str, CAPX - w / 2, y - size * .65, w, size * 1.3);
  }
}

// ---------------- 镜头 ----------------
const EV = []; window.EV = EV;
function ev(t, s, o = {}) { EV.push({ t: +t.toFixed(3), s, ...o }); }
/** 镜头关键帧 [t, x, y, zoom, rot]，两帧之间 io 缓动；hold 段直接写两帧相同 */
const CAMK = [];
function camAt(t) {
  if (t <= CAMK[0][0]) return CAMK[0];
  for (let i = 1; i < CAMK.length; i++) if (t < CAMK[i][0]) {
    const a = CAMK[i - 1], b = CAMK[i], p = E.io(seg(t, a[0], b[0]));
    // 缩放按对数插值，推拉更自然
    return [t, lerp(a[1], b[1], p), lerp(a[2], b[2], p), Math.exp(lerp(Math.log(a[3]), Math.log(b[3]), p)), lerp(a[4] || 0, b[4] || 0, p)];
  }
  return CAMK[CAMK.length - 1];
}
window.SHAKE = () => [0, 0];
window.OVER = null;
let WORLD = () => {};
function render(t) {
  if (window.WARP) t = window.WARP(t);
  FRAME_TEXTS.length = 0;
  ctx = MAIN; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none';
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  const [, x, y, z, r] = camAt(t), [sx, sy] = window.SHAKE(t);
  ctx.save(); ctx.translate(CX + sx, CY + sy); ctx.rotate(r || 0); ctx.scale(z, z); ctx.translate(-x, -y);
  const ext = Math.hypot(W, H) / z;
  cork({ x0: x - ext, y0: y - ext, x1: x + ext, y1: y + ext });
  WORLD(t, { x, y, z });
  ctx.restore();
  lamp(1); vignette(.5); grain(t, .07);
  if (window.OVER) { ctx.save(); window.OVER(t); ctx.restore(); }
  drawCaps(t);
}
window.render = render;
window.TEXTS = t => { render(t); return FRAME_TEXTS.slice(); };

async function boot() {
  const chars = CAPS.map(c => c.str).join('') + (window.EXTRA_CHARS || '') + '0123456789%+·?？';
  for (const f of [`900 60px ${SANS}`, `700 60px ${SANS}`, `400 60px ${SANS}`, `700 60px Mono`, `400 60px 'Ma Shan Zheng'`]) { try { await document.fonts.load(f, chars); } catch (e) {} }
  await document.fonts.ready;
  makeCork();
  if (window.PREP) window.PREP();
  EV.sort((a, b) => a.t - b.t);
  render(parseFloat(QS.get('t') || '0'));
  window.READY = true;
}
