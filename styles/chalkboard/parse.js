// ============================================================
// 剧本解析：把填空式剧本（纯文字）变成镜头列表；写错了用中文说清楚错在第几行、怎么改
// 浏览器和 Node 共用。parseScript(文字) → { title, size, shots, errors, warnings }
// ============================================================

// 每种镜头要填哪些空。must：必填；list：用“- ”开头的条目，[最少, 最多]
export const SHOTS = {
  大标题: { fields: ['字', '小字'], must: ['字'] },
  左右对比: { fields: ['左标题', '左', '右标题', '右'], must: ['左标题', '左', '右标题', '右'] },
  数字跳出来: { fields: ['数字', '字', '小字'], must: ['数字', '字'] },
  清单: { fields: ['标题'], must: ['标题'], list: [2, 6] },
  箭头流程: { fields: ['标题'], must: [], list: [2, 5] },
  结尾一句话: { fields: ['字', '小字'], must: ['字'] },
};
const ALIAS = { 标题: '大标题', 对比: '左右对比', 数字: '数字跳出来', 流程: '箭头流程', 结尾: '结尾一句话' };
const HEAD = ['片名', '画面'];
export const SIZES = { 竖屏: [1080, 1920], 横屏: [1920, 1080] };

const HOLD_MIN = 0.5, HOLD_MAX = 30;
const names = Object.keys(SHOTS).map(n => `[${n}]`).join(' ');
export const plain = s => s.replace(/\*/g, '');

// 读完要几秒：汉字每秒 5 个，英文数字按词算；再加上写字和换镜头的时间
export function autoHold(texts) {
  const s = texts.map(plain).join(' ');
  const han = (s.match(/[\u3400-\u9fff]/g) || []).length, words = (s.match(/[A-Za-z]+|\d[\d.,]*/g) || []).length;
  return Math.max(2, Math.round((1.2 + han / 5 + words * 0.35 + Math.max(0, texts.length - 1) * 0.2) * 10) / 10);
}

function distance(a, b) {   // 两个词差几个字，用来猜“你是不是想写……”
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
function guess(word, list) {
  const best = list.map(n => [distance(word, n), n]).sort((x, y) => x[0] - y[0])[0];
  return best && best[0] < Math.max(word.length, best[1].length) && best[0] <= 2 ? `你是不是想写“${best[1]}”？` : '';
}

export function parseScript(text) {
  const errors = [], warnings = [], shots = [], head = {}; let cur = null, skip = false;
  const err = (line, msg) => errors.push({ line, msg }), warn = (line, msg) => warnings.push({ line, msg });
  const stars = (line, v) => { if ((v.match(/\*/g) || []).length % 2) err(line, '星号 * 要成对写，像 *重点* 这样，两个星号中间的字会变黄。乘号请写成 ×。'); };

  text.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/).forEach((raw, i) => {
    const line = i + 1, s = raw.replace(/[\u3000\t]/g, ' ').replace(/＊/g, '*').trim();
    if (!s || s.startsWith('#')) return;

    if (/^[[【［]/.test(s)) {   // 镜头开头
      const m = /^[[【［]\s*(.*?)\s*[\]】］]$/.exec(s); skip = true;
      if (!m) { cur = null; return err(line, `镜头名字要用一对方括号包起来，并且单独占一行，像这样：[大标题]。现在写的是“${s}”。`); }
      const name = ALIAS[m[1]] || m[1];
      if (!SHOTS[name]) { cur = null; return err(line, `没有“${m[1]}”这种镜头。${guess(m[1], Object.keys(SHOTS))}能用的有：${names}`); }
      skip = false; cur = { kind: name, line, f: {}, items: [] }; shots.push(cur); return;
    }
    if (skip) return;   // 镜头名写错时，下面几行先不报错，免得一个错变成一串

    const li = /^[-－—–•·]\s*(.*)$/.exec(s);
    if (li) {
      if (!cur) return err(line, `这一条前面还没有镜头。先写一行镜头名字，比如 [清单]。`);
      if (!SHOTS[cur.kind].list) return err(line, `[${cur.kind}] 里不能用“- ”开头的条目，只有 [清单] 和 [箭头流程] 可以。`);
      if (!li[1]) return err(line, '“- ”后面还没写字。');
      stars(line, li[1]); cur.items.push({ v: li[1], line }); return;
    }

    const kv = /^([^:：]{1,8}?)\s*[:：]\s*(.*)$/.exec(s), allow = cur ? [...SHOTS[cur.kind].fields, '停'] : HEAD;
    const where = cur ? `[${cur.kind}] 里` : '第一个镜头前面';
    if (!kv || (!allow.includes(kv[1]) && kv[1].length > 5)) return err(line, `看不懂这一行：“${s.length > 20 ? s.slice(0, 20) + '…' : s}”。每行要写成“名字：内容”，${where}能写的名字有：${allow.join('、')}。一句话写在同一行就行，太长会自动换行。`);
    const [, k, v] = kv, box = cur ? cur.f : head;
    if (!allow.includes(k)) {
      const list = cur && SHOTS[cur.kind].list ? '条目用“- ”开头。' : '';
      return err(line, `${where}没有“${k}”这一项。${guess(k, allow)}能写的有：${allow.join('、')}。${list}`);
    }
    if (box[k]) return err(line, `“${k}”写了两遍，第 ${box[k].line} 行已经有了，删掉一个。`);
    if (!v) { if (k === '停') return; box[k] = { v: '', line }; return err(line, `“${k}：”后面还没写内容。${cur && !SHOTS[cur.kind].must.includes(k) ? '不需要的话把这一行删掉。' : ''}`); }

    if (k === '停') {
      const half = v.replace(/[０-９．]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xfee0)), m = /^(\d+(?:\.\d+)?)\s*(秒|s)?$/i.exec(half);
      if (!m) return err(line, `“停”后面要写秒数，像“停：3”或“停：2.5”。现在写的是“${v}”。不知道写多少就删掉这一行，会按字数自动算。`);
      if (+m[1] < HOLD_MIN || +m[1] > HOLD_MAX) return err(line, `停 ${m[1]} 秒超出范围了，要在 ${HOLD_MIN} 到 ${HOLD_MAX} 秒之间。`);
      box[k] = { v: +m[1], line }; return;
    }
    if (k === '画面' && !SIZES[v]) { box[k] = { v: '竖屏', line }; return err(line, `“画面”只能写“竖屏”或“横屏”，现在写的是“${v}”。`); }
    stars(line, v); box[k] = { v, line };
  });

  for (const s of shots) {
    const def = SHOTS[s.kind], miss = def.must.filter(k => !s.f[k]);
    if (miss.length) err(s.line, `这个 [${s.kind}] 少了：${miss.map(k => `“${k}：”`).join('、')}。`);
    if (def.list) {
      const [a, b] = def.list, n = s.items.length;
      if (n < a) err(s.line, `[${s.kind}] 至少要 ${a} 条，现在有 ${n} 条。每条单独一行，用“- ”开头。`);
      if (n > b) err(s.items[b].line, `[${s.kind}] 最多 ${b} 条，从这一行开始多了 ${n - b} 条。删掉几条，或者拆成两个镜头。`);
    }
    s.texts = [...def.fields.filter(k => s.f[k]).map(k => s.f[k].v), ...s.items.map(x => x.v)];
    const need = autoHold(s.texts), own = s.f.停;
    s.hold = own ? own.v : need; s.auto = !own;
    if (own && own.v < need * 0.7) warn(own.line, `这个镜头字比较多，只停 ${own.v} 秒可能读不完，建议 ${need} 秒左右。`);
  }
  if (!shots.length && !errors.length) err(1, `剧本里还没有镜头。至少写一个，能用的有：${names}`);
  errors.sort((x, y) => x.line - y.line);
  return { title: head.片名?.v || '', size: head.画面?.v || '竖屏', shots, errors, warnings };
}
