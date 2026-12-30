// ============================================================
// 把剧本变成画面：读剧本 → 排版 → 按时间画
// 页面约定（和 render/ 里的工具一致）：window.render(t) / DUR / TEXTS(t) / EV / READY
// 换主题只改剧本，不用动这个文件
// ============================================================
import { parseScript } from './parse.js';

const file = QS.get('script') || '/styles/chalkboard/剧本/模板.txt';
const bytes = await (await fetch(encodeURI(file))).arrayBuffer();
let text; try { text = new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { text = new TextDecoder('gb18030').decode(bytes); }   // 旧版记事本存的是 GBK
const film = parseScript(text);

let t0 = 0; const shots = [];
if (!film.errors.length) {
  // 排版要量字宽，所以先等字体到齐
  const all = [...new Set(film.shots.flatMap(s => s.texts).join('') + '0123456789!?')].join('');
  await document.fonts.load(`500 60px 'LXGW WenKai'`, all); await document.fonts.ready;
  if (!document.fonts.check(`500 60px 'LXGW WenKai'`, '粉笔')) console.error('粉笔字体没有加载到，请先在仓库文件夹里运行一次 npm install');
  for (const s of film.shots) { shots.push({ ...s, start: t0, items: LAYOUTS[s.kind](s) }); t0 += s.hold; }
  shots.forEach((s, i) => { schedule(s, i === 0, i === shots.length - 1); s.swap = i < shots.length - 1 ? SWAPS[i % SWAPS.length] : null; });
}
window.SCRIPT = { errors: [...film.errors, ...LAYOUT_ERRORS].sort((a, b) => a.line - b.line), warnings: film.warnings, title: film.title, size: film.size };
window.SHOTS = shots.map(s => ({ kind: s.kind, line: s.line, start: s.start, hold: s.hold, auto: s.auto, items: s.items.map(({ id, kind, text, box }) => ({ id, kind, text, box })) }));
window.DUR = t0 || 1; window.EV = events(shots);

const shotAt = t => shots.findLast(s => t >= s.start) || shots[0];
window.render = t => {
  SEED = 1; T = [1, 0, 0, 1, 0, 0]; A.clearRect(0, 0, W, H); HAZE.length = 0; TT.clearRect(0, 0, W, H);
  const s = shotAt(t); if (!s) return compose();
  const lt = t - s.start, p = s.swap ? clamp((lt - (s.hold - SWAP)) / SWAP) : 0, prev = shots[shots.indexOf(s) - 1]; let tip = null;
  for (const kind of ['mark', 'text']) G(() => s.items.forEach((q, i) => { if (q.kind === kind) { sd(1000 + i * 37); tip = drawItem(q, lt) || tip; } }));
  if (tip) G(() => { sd(5000); chalkTip(tip[0] + 6, tip[1] + 6); });
  if (prev?.swap.after && lt < 1) smear(prev.swap.after * (1 - lt));
  if (p > 0) s.swap.chalk?.(p);
  compose(); motes(t);
  if (p > 0) s.swap.board?.(p);
  if (QS.get('safe')) guides();
};
// 正在屏幕上、可以读的字（开始写算出现，开始换镜头算消失）
window.TEXTS = t => { const s = shotAt(t), lt = t - s?.start; return !s || (s.swap && lt > s.hold - SWAP) ? [] : s.items.filter(q => q.kind === 'text' && lt >= q.a).map(q => ({ id: s.line + q.id, text: q.text, x0: q.box[0], y0: q.box[1], x1: q.box[2], y1: q.box[3] })); };

function motes(t) {   // 光里慢慢飘的粉笔灰，停留时画面也不会死
  X.save(); X.fillStyle = WH;
  for (let i = 0; i < 34; i++) { const v = 12 + 22 * hash(i * 5.1), x = 40 + ((hash(i * 1.7) * W + t * v) % (W - 80)), y = 40 + ((hash(i * 2.9) * H + t * v * 0.5 + 18 * Math.sin(t * 0.9 + i)) % (H - 80) + H - 80) % (H - 80), e = Math.min(1, (x - 40) / 60, (W - 40 - x) / 60, (y - 40) / 60, (H - 40 - y) / 60); X.globalAlpha = Math.max(0, e) * (0.16 + 0.2 * hash(i * 8.3)) * (0.7 + 0.3 * Math.sin(t * 1.7 + i * 2)); X.beginPath(); X.arc(x, y, 1.2 + 2 * hash(i * 4.4), 0, TAU); X.fill(); }
  X.restore();
}
function guides() {   // ?safe=1：把抖音会挡住的地方标出来，检查排版用
  X.save(); X.fillStyle = 'rgba(255,60,60,0.28)';
  if (TALL) { X.fillRect(0, 0, W, 235); X.fillRect(0, 1480, W, H - 1480); X.fillRect(900, 850, W - 900, 630); } else X.fillRect(1600, 345, W - 1600, H - 345);
  X.restore();
}

makeGrain(); makeBoard([['?', W * 0.82, H * 0.12, 90, 0.1, 0.035], ['1 2 3 4', W * 0.3, H * 0.9, 60, -0.05, 0.03]]); woodBorder();
window.render(0);
window.READY = true;
