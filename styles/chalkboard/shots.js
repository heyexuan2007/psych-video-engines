// ============================================================
// 6 种通用镜头。每种镜头是一个函数：读剧本里填的字，排好版，返回一串“零件”
// 零件 = { id, text, box, group, draw(p, rest) }：p 从 0 到 1 是画到哪了，rest 是画完之后过了几秒（用来做停留时的小动作）
// draw 返回粉笔头现在的位置。先后顺序和快慢在 anim.js 里排
// 安全区（抖音）：竖屏上 235、下 1480 以外不放字，右边 900 以外留给点赞评论；横屏在抖音里会缩到屏幕中间，右侧按钮盖住 x > 1600
// ============================================================
const TALL = H > W;
const SAFE = TALL ? { x0: 80, x1: 900, y0: 245, y1: 1470 } : { x0: 320, x1: 1600, y0: 90, y1: 960 };
const CX = (SAFE.x0 + SAFE.x1) / 2, SW = SAFE.x1 - SAFE.x0;
const LAYOUT_ERRORS = [];   // 字缩到最小还放不下：{ line, msg }

// ---------------- 文字：*重点* 变黄、按词换行、自动缩小 ----------------
const SEGMENTER = new Intl.Segmenter('zh', { granularity: 'word' });
const STICK_NEXT = /^[这那哪一不没很太最更再别又都才就]$/, STICK_PREV = /^[的了吗呢吧着过地得们]$/;   // 这些单字不单独留在行尾 / 行首
const NO_HEAD = /^[，。！？、；：,.!?;:）)】」』”’…%％℃°]/, NO_TAIL = /[（(【「『“‘]$/;
function rich(s, base) {   // “平时*重点*平时” → 词的列表 [{ t, c }]
  const out = [];
  s.split('*').forEach((part, i) => {
    if (i % 2 && [...part].length <= 6) out.push({ t: part, c: YE });   // 短的重点词不拆成两行
    else for (const g of SEGMENTER.segment(part)) out.push({ t: g.segment, c: i % 2 ? YE : base });
  });
  const glued = [];   // 标点不能放在行首：粘到前一个词上
  for (const w of out) { const last = glued[glued.length - 1]; if (last && (NO_HEAD.test(w.t) || NO_TAIL.test(last.t) || STICK_PREV.test(w.t) || STICK_NEXT.test(last.t))) { last.parts.push(w); last.t += w.t; } else glued.push({ t: w.t, parts: [w] }); }
  return glued;
}
function wrap(words, size, width) {   // 行数最少，同样行数里挑最匀称、尽量在标点后换行的；放不下返回 null
  const w = words.map(x => tw(x.t, size)), blank = words.map(x => !x.t.trim()), n = words.length, best = Array(n + 1).fill(null); best[0] = { lines: 0, cost: 0 };
  for (let j = 1; j <= n; j++) {
    let sum = 0;
    for (let i = j - 1; i >= 0; i--) {
      sum += w[i]; const used = sum - (blank[j - 1] ? w[j - 1] : 0); if (used > width) break;
      if (!best[i] || (i > 0 && blank[i])) continue;
      const cost = best[i].cost + ((width - used) / size) ** 2 - (/[，。！？、；：,!?;:]$/.test(words[j - 1].t) ? 8 : 0), lines = best[i].lines + 1;
      if (!best[j] || lines < best[j].lines || (lines === best[j].lines && cost < best[j].cost)) best[j] = { lines, cost, from: i };
    }
  }
  if (!best[n]) return null;
  const rows = []; for (let j = n; j > 0; j = best[j].from) rows.unshift(words.slice(best[j].from, j));
  return rows.map(r => { if (!r[r.length - 1].t.trim()) r = r.slice(0, -1); const parts = r.flatMap(x => x.parts); return { parts, w: parts.reduce((a, p) => a + tw(p.t, size), 0) }; });
}
const clean = rows => rows.length === 1 || rows.slice(0, -1).every(r => /[，。！？、；：,!?;:]$/.test(r.parts[r.parts.length - 1].t));
// 从最大字号往下试，直到放得进 w×h；最小字号还放不下就记一条中文错误
function fit(field, w, h, max, min, o = {}) {
  const lh = o.lh || 1.28; let words = rich(field.v, o.c || WH);
  for (let size = max; size >= min; size -= 2) {
    let rows = wrap(words, size, w);
    if (rows && rows.length * size * lh <= h && rows.length <= (o.lines || 99)) {
      if (!o.keep && !clean(rows)) for (let z = size - 2; z >= Math.max(min, size * 0.78); z -= 2) { const r = wrap(words, z, w); if (r && r.length <= rows.length && clean(r)) { rows = r; size = z; break; } }   // 缩小一点就能正好断在标点后，就缩小
      return { rows, size, lh, h: rows.length * size * lh, w: Math.max(...rows.map(r => r.w)) };
    }
  }
  words = words.flatMap(x => x.parts.flatMap(p => [...p.t].map(ch => ({ t: ch, parts: [{ t: ch, c: p.c }] }))));   // 有特别长的词：允许拆开
  for (let size = max; size >= min; size -= 2) { const rows = wrap(words, size, w); if (rows && rows.length * size * lh <= h && rows.length <= (o.lines || 99)) return { rows, size, lh, h: rows.length * size * lh, w: Math.max(...rows.map(r => r.w)) }; }
  const n = [...field.v.replace(/\*/g, '')].length, room = Math.floor(w / min) * Math.min(o.lines || 99, Math.floor(h / (min * lh)));
  LAYOUT_ERRORS.push({ line: field.line, msg: `这句有 ${n} 个字，缩到最小也放不下。${TALL ? '竖屏' : '横屏'}的这个位置最多大约 ${room} 个字，删短一点，或者拆成两个镜头。` });
  const rows = wrap(words, min, w); return { rows, size: min, lh, h: rows.length * min * lh, w };
}
// 一段文字零件。cx 居中 / x 左对齐，cy 是整段的竖直中心
function textItem(id, field, f, { cx, x, cy, group = 0, sw }) {
  const top = cy - f.h / 2, x0 = x ?? cx - f.w / 2, total = f.rows.reduce((a, r) => a + r.w, 0);
  const cuts = []; let run = 0; for (const r of f.rows) for (const q of r.parts) for (const ch of q.t) { if (ch.trim()) cuts.push(run / total); run += tw(ch, f.size); }   // 每个字从哪里开始写，音效用
  return {
    id, kind: 'text', group, cuts, text: field.v.replace(/\*/g, ''), len: total, box: [x0, top, x0 + f.w, top + f.h],
    draw(p) {
      let left = total * p, tip = null;
      f.rows.forEach((r, i) => {
        if (left <= 0) return; let px = x ?? cx - r.w / 2 + (/[，。、；：]$/.test(r.parts[r.parts.length - 1].t) ? f.size * 0.25 : 0); const y = top + (i + 0.5) * f.size * f.lh;
        for (const q of r.parts) { const w = tw(q.t, f.size); if (left > 0) { txtP(q.t, px, y, f.size, { c: q.c, align: 'left', sw: sw ?? 0.04 }, Math.min(1, left / w)); tip = [px + Math.min(left, w), y + f.size * 0.3 * Math.sin(left / f.size * 9)]; } left -= w; px += w; }
      });
      return tip;
    },
  };
}
const mark = (id, box, group, draw) => ({ id, kind: 'mark', group, box, draw });
const fadeIn = rest => clamp(rest / 0.35);
const back = p => { p = clamp(p); return 1 + 2.7 * Math.pow(p - 1, 3) + 1.7 * Math.pow(p - 1, 2); };   // 弹一下
const nudge = (rest, i, every = 2.4) => { const u = (rest - 0.5 - i * 0.16) % every; return rest > 0.5 + i * 0.16 && u < 0.4 ? Math.sin(u / 0.4 * PI) : 0; };   // 停留时一个接一个轻轻动一下
const wave = (x0, x1, y, k = 5) => { const n = Math.max(4, Math.round((x1 - x0) / 60)); return sm(Array.from({ length: n + 1 }, (_, i) => [lerp(x0, x1, i / n), y + (i % 2 ? k : -k)])); };
const under = (x0, x1, y) => sm([[x0, y + 4], [(x0 + x1) / 2, y - 6], [x1, y + 2]]);
const person = (x, y, s, mood) => Object.assign(mark('human', [x - 180 * s, y - 470 * s, x + 200 * s, y], 0, (p, rest = 0) => {
  if (p <= 0) return; const k = Math.min(1, rest * 2);
  at(x, y, 0, s * lerp(0.3, 1, back(p)), () => human(mood, { tilt: -0.05 + 0.045 * k * Math.sin(rest * 2.4), bob: (mood === 'happy' ? -14 * Math.abs(Math.sin(rest * 4.2)) : -5 * Math.sin(rest * 3)) * k, blink: rest > 1 && rest % 2.7 < 0.13 }));
}), { mood });
function ground(x0, x1, y) { return mark('ground', [x0, y - 4, x1, y + 4], 0, p => SP([[x0, y], [(x0 + x1) / 2, y - 3], [x1, y + 1]], p, { w: 6, a: 0.75 })); }

// ---------------- 小标题（清单、流程共用） ----------------
function heading(field, items) {
  const f = fit(field, SW, TALL ? 230 : 150, TALL ? 104 : 96, 56, { lines: 2 }), top = SAFE.y0;
  items.push(textItem('title', field, f, { cx: CX, cy: top + f.h / 2, group: 0 }));
  const y = top + f.h + 14;
  items.push(mark('title-line', [CX - f.w / 2, y - 8, CX + f.w / 2, y + 8], 0, p => SP(under(CX - f.w / 2, CX + f.w / 2, y), p, { c: PK, w: 8 })));
  return y + 24;
}

const LAYOUTS = {
  大标题(s) {
    const { 字, 小字 } = s.f, items = [], mood = /[?？]/.test(字.v) ? 'worry' : 'aha';
    if (TALL) {
      const f = fit(字, SW, 520, 190, 84), cy = SAFE.y0 + 40 + f.h / 2, sub = 小字 && fit(小字, SW, 170, 76, 46, { c: WH, lines: 2 });
      items.push(textItem('title', 字, f, { cx: CX, cy, sw: 0.05 }));
      const y = SAFE.y0 + 40 + f.h + 26; items.push(mark('line', [CX - f.w / 2, y - 10, CX + f.w / 2, y + 10], 0, p => SP(wave(CX - f.w / 2, CX + f.w / 2, y), p, { c: PK, w: 9 })));
      let end = y + 20; if (sub) { items.push(textItem('sub', 小字, sub, { cx: CX, cy: y + 44 + sub.h / 2, group: 1 })); end = y + 44 + sub.h; }
      const sc = clamp((SAFE.y1 - end - 40) / 470, 0.8, 1.3), gy = Math.min(SAFE.y1 - 8, end + 90 + 470 * sc);
      items.push(ground(CX - 250, CX + 250, gy), person(CX, gy, sc, mood));
    } else {
      const w = 860, cx = SAFE.x0 + w / 2, f = fit(字, w, 520, 190, 88), sub = 小字 && fit(小字, w, 160, 74, 46, { lines: 2 }), all = f.h + 40 + (sub ? 44 + sub.h : 0), top = H / 2 - all / 2;
      items.push(textItem('title', 字, f, { cx, cy: top + f.h / 2, sw: 0.05 }));
      const y = top + f.h + 22; items.push(mark('line', [cx - f.w / 2, y - 10, cx + f.w / 2, y + 10], 0, p => SP(wave(cx - f.w / 2, cx + f.w / 2, y), p, { c: PK, w: 9 })));
      if (sub) items.push(textItem('sub', 小字, sub, { cx, cy: y + 44 + sub.h / 2, group: 1 }));
      items.push(ground(1185, 1585, 850), person(1385, 850, 1.05, mood));
    }
    return items;
  },

  左右对比(s) {
    const items = [], gap = TALL ? 40 : 120, cw = (SW - gap) / 2; let y0 = TALL ? 330 : 130, y1 = TALL ? 1330 : 930; const hh = TALL ? 150 : 140;
    const pad = TALL ? 26 : 50, body = ['左', '右'].map(k => fit(s.f[k], cw - pad * 2, y1 - y0 - hh - 90, TALL ? 100 : 104, 46)), size = Math.min(...body.map(b => b.size));
    const need = clamp(Math.max(...['左', '右'].map(k => fit(s.f[k], cw - pad * 2, y1 - y0 - hh - 90, size, 46).h)) + hh + (TALL ? 240 : 200), TALL ? 640 : 560, y1 - y0), mid = (y0 + y1) / 2 - (TALL ? 30 : 0); y0 = mid - need / 2; y1 = mid + need / 2;   // 框跟着字的多少伸缩
    const head = ['左标题', '右标题'].map(k => fit(s.f[k], cw - 40, hh - 26, 84, 42, { lines: 2 })), hs = Math.min(...head.map(b => b.size));
    ['左', '右'].forEach((k, i) => {
      const x = SAFE.x0 + i * (cw + gap), cx = x + cw / 2, c = i ? YE : BL;
      items.push(mark(k + '框', [x, y0, x + cw, y1], i, (p, rest = 9) => { sd(400 + i * 40); const r = rrect(x, y0, cw, y1 - y0, 34); if (p >= 1) shape(r, { fill: c, fa: 0.07 * fadeIn(rest), w: 0 }); const tip = SP(r.concat([r[0]]), p, { c, w: 7 + 4 * nudge(rest, i * 3) }); SP([[x + 24, y0 + hh], [cx, y0 + hh - 4], [x + cw - 24, y0 + hh]], seg01(p, 0.6), { c, w: 5, dash: [20, 14] }); return tip; }));
      items.push(textItem(k + '标题', s.f[k + '标题'], fit(s.f[k + '标题'], cw - 40, hh - 26, hs, 42, { c, lines: 2 }), { cx, cy: y0 + hh / 2 + 4, group: i }));
      items.push(textItem(k, s.f[k], fit(s.f[k], cw - pad * 2, y1 - y0 - hh - 90, size, 46, { keep: true }), { cx, cy: (y0 + hh + y1) / 2, group: i }));
    });
    return items;
  },

  数字跳出来(s) {
    const items = [], { 数字, 字, 小字 } = s.f, cy = TALL ? 590 : 350, bw = TALL ? 700 : 940;
    const n = fit(数字, bw, TALL ? 330 : 300, TALL ? 300 : 290, 110, { c: YE, lines: 1, lh: 1.1 }), rx = Math.min(SW / 2 - 14, n.w / 2 + 90), ry = Math.max(TALL ? 190 : 165, n.h / 2 + 30);
    items.push(mark('rays', [CX - SW / 2, cy - ry - 90, CX + SW / 2, cy + ry + 90], 0, (p, rest = 0) => { sd(500); for (let i = 0; i < 18; i++) { const a = (i + 0.5) / 18 * TAU, c = Math.cos(a), q = Math.sin(a); if (Math.abs(c) > 0.93 && rx > SW / 2 - 70) continue; const l = 44 - 16 * Math.min(1, rest) * (0.5 + 0.5 * Math.sin(rest * 7 + i * PI)); SP([[CX + c * (rx + 26), cy + q * (ry + 26)], [CX + c * (rx + 26 + l), cy + q * (ry + 26 + l)]], p, { c: PK, w: 7 }); } }));
    items.push(mark('ring', [CX - rx, cy - ry, CX + rx, cy + ry], 0, p => { sd(520); const tip = SP(ell(CX, cy, rx, ry, -2.2, -2.2 + TAU * 1.06), p, { w: 8 }); SP(ell(CX + 5, cy + 3, rx - 13, ry - 12, -1.9, -1.9 + TAU * 0.9), p, { w: 4, a: 0.55 }); return tip; }));
    items.push(textItem('number', 数字, n, { cx: CX, cy: cy + 6, sw: 0.05 }));
    const top = cy + ry + (TALL ? 130 : 90), sub = 小字 && fit(小字, SW, 110, 52, 40, { lines: 2 }), f = fit(字, SW, (TALL ? 1400 : 940) - top - (sub ? sub.h + 40 : 0), TALL ? 110 : 96, 52);
    items.push(textItem('text', 字, f, { cx: CX, cy: top + f.h / 2, group: 1 }));
    if (sub) items.push(textItem('sub', 小字, sub, { cx: CX, cy: top + f.h + 36 + sub.h / 2, group: 2 }));
    return items;
  },

  清单(s) {
    const items = [], y0 = heading(s.f.标题, items) + (TALL ? 30 : 6), y1 = SAFE.y1 - (TALL ? 60 : 0), n = s.items.length, R = TALL ? 46 : 40, tx = SAFE.x0 + R * 2 + 44, tw_ = SAFE.x1 - tx;
    const rowMax = TALL ? 250 : 210, row = Math.min(rowMax, (y1 - y0) / n), size = Math.min(...s.items.map(q => fit(q, tw_, row - 26, TALL ? 88 : 80, 42, { lh: 1.18 }).size)), off = y0 + (y1 - y0 - row * n) * 0.4;
    s.items.forEach((q, i) => {
      const cy = off + row * (i + 0.5), c = [YE, PK, BL, GR][i % 4], cx = SAFE.x0 + R + 6, f = fit(q, tw_, row - 26, size, 42, { lh: 1.18, keep: true });
      items.push(mark('n' + i, [cx - R, cy - R, cx + R, cy + R], i + 1, (p, rest = 0) => { let tip; at(cx, cy, 0, 1 + 0.12 * nudge(rest, i), () => { sd(600 + i * 20); tip = SP(ell(0, 0, R, R, -1.8, -1.8 + TAU * 1.05), Math.min(1, p / 0.7), { c, w: 7 }); txtP(String(i + 1), 0, 2, R * 1.25, { c }, seg01(p, 0.7)); }); return p < 0.7 && tip ? [cx + tip[0], cy + tip[1]] : [cx, cy]; }));
      items.push(textItem('item' + i, q, f, { x: tx, cy, group: i + 1 }));
    });
    return items;
  },

  箭头流程(s) {
    const items = [], y0 = s.f.标题 ? heading(s.f.标题, items) + (TALL ? 20 : 30) : SAFE.y0 + (TALL ? 60 : 40), y1 = SAFE.y1 - (TALL ? 40 : 10), n = s.items.length, gap = TALL ? 96 : 92;
    const bw = TALL ? 700 : (SW + 120 - gap * (n - 1)) / n, bh = TALL ? Math.min(210, (y1 - y0 - gap * (n - 1)) / n) : Math.min(400, y1 - y0 - 80), LX = SAFE.x0 - 120;   // 横屏流程左边多用一点，右边仍避开按钮
    const size = Math.min(...s.items.map(q => fit(q, bw - 56, bh - 36, TALL ? 86 : 84, 40, { lh: 1.2, keep: !TALL }).size)), x0 = TALL ? CX - bw / 2 : LX, off = TALL ? y0 + (y1 - y0 - bh * n - gap * (n - 1)) / 2 : y0 + (y1 - y0 - bh) / 2;
    s.items.forEach((q, i) => {
      const last = i === n - 1, c = last ? YE : WH, x = TALL ? x0 : x0 + i * (bw + gap), y = TALL ? off + i * (bh + gap) : off, cx = x + bw / 2, cy = y + bh / 2;
      if (i) { const a = TALL ? [cx, y - gap + 14] : [x - gap + 14, cy], b = TALL ? [cx, y - 16] : [x - 16, cy], m = TALL ? [cx + 8, y - gap / 2] : [x - gap / 2, cy - 8]; items.push(mark('arrow' + i, [Math.min(a[0], b[0]) - 24, Math.min(a[1], b[1]) - 24, Math.max(a[0], b[0]) + 24, Math.max(a[1], b[1]) + 24], i + 1, (p, rest = 9) => { sd(700 + i * 20); const d = 8 * nudge(rest, i), mv = q => TALL ? [q[0], q[1] + d] : [q[0] + d, q[1]], pts = sm([a, m, b].map(mv)); if (p >= 1) arrow(pts, { c: PK, w: 9, head: 32 * clamp(rest / 0.12 + 0.05) }); else return SP(pts, p, { c: PK, w: 9 }); })); }
      items.push(mark('box' + i, [x, y, x + bw, y + bh], i + 1, (p, rest = 9) => { sd(710 + i * 20); const r = rrect(x, y, bw, bh, 28); if (p >= 1 && last) shape(r, { fill: YE, fa: 0.12 * fadeIn(rest), w: 0 }); return SP(r.concat([r[0]]), p, { c, w: 7 }); }));
      items.push(textItem('item' + i, q, fit(q, bw - 56, bh - 36, size, 40, { lh: 1.2, c, keep: true }), { cx, cy: cy + 2, group: i + 1 }));
    });
    return items;
  },

  结尾一句话(s) {
    const { 字, 小字 } = s.f, items = [], bw = SW - 100, sub = 小字 && fit(小字, bw, 130, 66, 42, { lines: 2 }), f = fit(字, bw, TALL ? 470 : 330, TALL ? 140 : 130, 60, { lh: 1.34 });
    const top = TALL ? 330 : 140, h = f.h + (sub ? sub.h + 50 : 0), y0 = top - 40, y1 = top + h + 50, k = 70;
    for (const [i, x, y, dx, dy] of [[0, SAFE.x0, y0, 1, 1], [1, SAFE.x1, y0, -1, 1], [2, SAFE.x1, y1, -1, -1], [3, SAFE.x0, y1, 1, -1]]) items.push(mark('corner' + i, [Math.min(x, x + dx * k), Math.min(y, y + dy * k), Math.max(x, x + dx * k), Math.max(y, y + dy * k)], 0, (p, rest = 0) => { sd(800 + i * 9); const g = 9 * nudge(rest, 0); SP([[x + dx * (k + g) - dx * g * 2, y - dy * g], [x - dx * g, y - dy * g], [x - dx * g, y + dy * k - dy * g]], p, { c: PK, w: 9 }); }));
    items.push(textItem('text', 字, f, { cx: CX, cy: top + f.h / 2, sw: 0.05 }));
    if (sub) items.push(textItem('sub', 小字, sub, { cx: CX, cy: top + f.h + 50 + sub.h / 2, group: 1 }));
    const limit = SAFE.y1 - (TALL ? 8 : 0), sc = clamp((limit - y1 - 50) / 470, 0.5, 1.2), gy = Math.min(limit, y1 + 70 + 470 * sc);
    items.push(ground(CX - 240 * sc, CX + 240 * sc, gy), person(CX, gy, sc, 'happy'));
    return items;
  },
};
function seg01(p, a) { return clamp((p - a) / (1 - a)); }
