// ============================================================
// 动画：每个零件什么时候开始画、画多久（schedule），镜头之间怎么换（SWAPS），对应什么音效
// ============================================================
const SWAP = 0.6;   // 换镜头用的秒数，算在上一个镜头的“停”里面

// ---------------- 零件的先后和快慢 ----------------
const together = q => /^(corner|rays|ground)/.test(q.id);   // 这些和前一个零件同时画
function natural(q) {   // 不赶时间的话画多久
  if (q.id === 'number') return 0.42;
  if (q.kind === 'text') return clamp(q.cuts.length * 0.085, 0.28, 1.5);
  if (q.id === 'human') return 0.4;
  if (/^(ring|左框|右框)/.test(q.id)) return 0.5;
  if (/^box/.test(q.id)) return 0.32;
  if (/^(arrow|n\d)/.test(q.id)) return 0.24;
  return 0.3;
}
// 给每个零件填上 a（开始）和 d（时长）。整个镜头最多用 58% 的时间来写，剩下的时间留给人读
function schedule(shot, first, last) {
  const order = shot.items.slice(), pick = id => order.findIndex(q => q.id === id);
  const move = (id, to) => { const i = pick(id); if (i >= 0) order.splice(to, 0, order.splice(i, 1)[0]); };
  if (shot.kind === '数字跳出来') move('number', 0), move('ring', 1), move('rays', 2);
  if (shot.kind === '结尾一句话') { move('text', 0); }
  let t = 0.05, a = t;
  for (const q of order) { q.d = natural(q); if (together(q) && q !== order[0]) q.a = a; else { q.a = a = t; } t = Math.max(t, q.a + q.d + 0.04); }
  const room = (shot.hold - (last ? 0 : SWAP)) * 0.62, k = Math.min(1, room / t);
  for (const q of order) { q.a *= k; q.d *= k; }
  if (first) {   // 整条片子的第一帧不能是空黑板：标题已经写了一半，小人已经站好
    const head = order[0], cut = head.a + head.d * 0.5;
    for (const q of order) { if (q === head || /^(human|ground)$/.test(q.id)) continue; q.a -= cut; }
    head.a -= cut; for (const q of order) if (/^(human|ground)$/.test(q.id)) { q.a = -1; q.d = 0.4; }
  }
}
function drawItem(q, lt) {   // 返回正在写的粉笔头位置
  const p = clamp((lt - q.a) / q.d), rest = Math.max(0, lt - q.a - q.d); if (p <= 0) return null;
  if (q.id === 'number') {   // 数字：从小弹大，落下时歪一下
    const [x0, y0, x1, y1] = q.box, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, s = Math.max(0.05, back(p)) * (1 + 0.035 * nudge(rest, 2));
    at(cx, cy, -0.12 * (1 - p), s, () => at(-cx, -cy, 0, 1, () => q.draw(1, rest))); return null;
  }
  const tip = q.draw(p, rest); return p < 1 && tip ? tip : null;
}

// ---------------- 换镜头：五种轮流用 ----------------
const cT = mk(), TT = cT.getContext('2d');
const smooth = p => { p = clamp(p); return p * p * (3 - 2 * p); };
const inOut = p => { p = clamp(p); return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; };
function zigzag(vertical) {   // 板擦走的路线，擦得到所有画过的地方
  const x0 = 60, x1 = W - 60, y0 = TALL ? 260 : 150, y1 = TALL ? 1440 : 930, long = vertical ? x1 - x0 : y1 - y0, n = Math.ceil(long / 330) + 1, pts = [];
  for (let i = 0; i < n; i++) { const u = lerp(vertical ? x0 : y0, vertical ? x1 : y1, i / (n - 1)), ends = vertical ? [y0, y1] : [x0, x1]; if (i % 2) ends.reverse(); for (const e of ends) pts.push(vertical ? [u, e] : [e, u]); }
  return pts;
}
function wipe(p, vertical) {
  const pts = zigzag(vertical), q = part(pts, clamp(p / 0.94)), e = q[q.length - 1];
  A.save(); A.globalCompositeOperation = 'destination-out'; A.filter = 'blur(10px)'; A.lineWidth = 400; A.lineCap = 'round'; A.lineJoin = 'round'; if (q.length > 1) { trace(A, q); A.stroke(); } A.restore();
  G(() => at(e[0], e[1], vertical ? 0.06 : PI / 2 + 0.06, 2.2, () => eraser(0, 8)), 1 - seg01(p, 0.9));
}
const SMEAR = 0.05;   // 擦完留下的白雾，下一个镜头里慢慢淡掉
function smear(a) { if (TALL) haze(60, 240, W - 120, 1250, a); else haze(80, 90, W - 160, 880, a); }
function push(p, dx, dy) {   // 整块黑板推走，后面是一块干净的
  const u = inOut(p), ox = Math.round(dx * W * u), oy = Math.round(dy * H * u);
  TT.drawImage(cv, 0, 0); X.drawImage(cBG, ox - dx * W, oy - dy * H); X.drawImage(cT, ox, oy);
}
const SWAPS = [
  { name: '横着擦', sfx: 'rubH', chalk: p => { wipe(p, false); smear(SMEAR * p); }, after: SMEAR },
  { name: '黑板往上推', sfx: 'boardUp', board: p => push(p, 0, -1) },
  { name: '吹散', sfx: 'blow', chalk: p => {
    const u = smooth(p); TT.clearRect(0, 0, W, H); TT.drawImage(cA, 0, 0); A.clearRect(0, 0, W, H);
    const n = 24, bh = H / n;   // 一条一条被吹走，每条快慢不同
    for (let i = 0; i < n; i++) { const k = clamp(u * 1.5 - hash(i * 3.7) * 0.5); A.save(); A.globalAlpha = 1 - k; A.filter = `blur(${(k * 14).toFixed(1)}px)`; A.drawImage(cT, 0, i * bh, W, bh, k * k * W * 0.35, i * bh - k * 30, W, bh); A.restore(); }
    const r = rng(77); A.save(); A.fillStyle = WH;
    for (let i = 0; i < 700; i++) { const x = SAFE.x0 + r() * SW, y = SAFE.y0 + r() * (SAFE.y1 - SAFE.y0), v = 0.4 + r(), s = 1 + r() * 3.5; A.globalAlpha = 0.75 * Math.sin(PI * clamp(u * 1.02)) * r(); A.beginPath(); A.arc(x + u * v * W * 0.5, y - u * v * 120 + 20 * Math.sin(u * 5 + i), s, 0, TAU); A.fill(); }
    A.restore();
  } },
  { name: '竖着擦', sfx: 'rubV', chalk: p => { wipe(p, true); smear(SMEAR * p); }, after: SMEAR },
  { name: '黑板往左推', sfx: 'boardLeft', board: p => push(p, -1, 0) },
];

// ---------------- 音效事件：画面里动一下，就登记一个 ----------------
function events(shots) {
  const ev = [], pan = q => +(((q.box[0] + q.box[2]) / 2 / W - 0.5) * 0.9).toFixed(2), len = q => Math.max(q.box[2] - q.box[0], q.box[3] - q.box[1]);
  const add = (t, s, o = {}) => { if (t >= 0) ev.push({ t: +t.toFixed(3), s, ...o }); };
  shots.forEach((s, n) => {
    for (const q of s.items) {
      const t = s.start + q.a, d = +q.d.toFixed(3), o = { d, pan: pan(q) };
      if (q.id === 'number') add(t, 'jump', o);
      else if (q.kind === 'text') { const gap = q.d / q.cuts.length; q.cuts.forEach((c, i) => add(t + c * q.d, 'char', { d: +Math.max(0.05, gap).toFixed(3), pan: o.pan, big: q.box[3] - q.box[1] > 200 ? 1 : 0, k: i })); }
      else if (q.id === 'human') add(Math.max(t, n ? 0 : 0.02), 'hop', { ...o, mood: q.mood });
      else if (q.id === 'rays') for (let i = 0; i < 6; i++) add(t + q.d * i / 6, 'dab', { pan: (i % 2 ? 1 : -1) * 0.4, k: i });
      else if (/^corner/.test(q.id)) add(t + 0.03 * +q.id.slice(6), 'dab', { pan: o.pan, k: +q.id.slice(6) });
      else if (q.id === 'ring') add(t, 'ring', o);
      else if (/框$|^box/.test(q.id)) add(t, 'box', o);
      else if (/^n\d/.test(q.id)) add(t, 'loop', { ...o, k: +q.id.slice(1) });
      else if (/^arrow/.test(q.id)) { add(t, 'line', { ...o, len: 120 }); add(t + q.d, 'dab', { pan: o.pan, k: 2 }); add(t + q.d + 0.07, 'dab', { pan: o.pan, k: 3 }); }
      else if (q.id !== 'ground') add(t, 'line', { ...o, len: Math.round(len(q)) });
    }
    // 停留时的小动作也有声音，时间和 nudge()、小人蹦跶的节奏一致
    const end = s.start + s.hold - (s.swap ? SWAP : 0.8);
    for (const q of s.items) {
      const t = s.start + q.a + q.d, m = /^(?:n|arrow)(\d)/.exec(q.id) || (q.id === '左框' && [0, 0]) || (q.id === '右框' && [0, 3]);
      if (m) for (let u = t + 0.6 + m[1] * 0.16; u < end - 0.2; u += 2.4) add(u, 'tok', { pan: pan(q), k: +m[1] });
      if (q.mood === 'happy') for (let u = t + PI / 4.2; u < end; u += PI / 4.2) add(u, 'step', { pan: pan(q) });
    }
    if (s.swap) add(s.start + s.hold - SWAP, s.swap.sfx, { d: SWAP, rows: s.swap.after ? zigzag(s.swap.sfx === 'rubV').length / 2 : 0 });
  });
  const z = shots[shots.length - 1]; if (z) add(Math.max(z.start + z.hold - 0.75, z.start + Math.max(...z.items.map(q => q.a + q.d)) + 0.1), 'putdown');
  return ev.sort((a, b) => a.t - b.t);
}
