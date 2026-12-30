// 字幕：每 0.1 秒问一次页面 TEXTS(t)，把字幕条（id 以 c 或 h 开头）收集成 .srt
// 用法：node styles/clay-stopmotion/tools/subs.mjs styles/clay-stopmotion <输出名>
import { openDemo, closeServer } from '../../../render/page.mjs';
import fs from 'node:fs'; import path from 'node:path';
const dir = process.argv[2], name = process.argv[3] || 'subs';
const { browser, page } = await openDemo(dir, { w: 1920, h: 1080, q: '' });
const spans = await page.evaluate(() => {   // 一句分几截冒出来的：先写第一截，后一截冒出来以后换成整句，时间不重叠
  const out = []; let cur = null;
  for (let t = 0; t <= window.DUR + 1e-6; t += 0.05) {
    const by = {}; for (const b of window.TEXTS(t)) { const m = /^(c\d+[a-z]?)(?:_(\d+))?$/.exec(b.id); if (m) (by[m[1]] ??= [])[+(m[2] || 0)] = b.text; }
    const id = Object.keys(by)[0], text = id ? by[id].join('') : ''; if (cur && (cur.text !== text)) { cur.b = t; out.push(cur); cur = null; } if (!cur && text) cur = { text, a: t, b: t };
  }
  if (cur) { cur.b = window.DUR; out.push(cur); } return out;
});
await browser.close(); closeServer();
spans.sort((x, y) => x.a - y.a);
for (let i = spans.length - 2; i >= 0; i--) if (spans[i + 1].text.startsWith(spans[i].text) && spans[i].b - spans[i].a < .6 && spans[i + 1].a - spans[i].b < .06) { spans[i + 1].a = spans[i].a; spans.splice(i, 1); }   // 一个字一个字蹦出来的：合成一条
const ts = s => { const ms = Math.round(s * 1000); return `${String(Math.floor(ms / 3600000)).padStart(2, '0')}:${String(Math.floor(ms / 60000) % 60).padStart(2, '0')}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`; };
fs.writeFileSync(path.join(dir, name + '.srt'), spans.map((s, i) => `${i + 1}\n${ts(s.a)} --> ${ts(s.b)}\n${s.text}\n`).join('\n'), 'utf8');
console.log(spans.length, 'cues');
