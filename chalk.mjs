// 粉笔黑板短视频：改剧本就能换主题
//   node chalk.mjs 出片 模板            出一条带音效的视频
//   node chalk.mjs 看图 模板            每个镜头出一张静态图
//   node chalk.mjs 检查 模板            只检查剧本有没有写错
// 剧本可以写名字（在 styles/chalkboard/剧本/ 里找），也可以写文件路径；加“竖屏”或“横屏”可以临时换画面
import fs from 'node:fs'; import path from 'node:path'; import { spawn, spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { parseScript, SIZES } from './styles/chalkboard/parse.js';
const ROOT = path.dirname(fileURLToPath(import.meta.url)), DEMO = path.join(ROOT, 'styles', 'chalkboard'), BOOK = path.join(DEMO, '剧本');
const die = msg => { console.error('\n' + msg + '\n'); process.exit(1); };

const args = process.argv.slice(2), safe = args.includes('--safe');
const CMDS = ['出片', '看图', '检查'], cmd = args.find(a => CMDS.includes(a)), forced = args.find(a => SIZES[a]), name = args.find(a => !CMDS.includes(a) && !SIZES[a] && !a.startsWith('--'));
if (!cmd || !name) die(`用法：node chalk.mjs ${CMDS.join('|')} <剧本名字> [竖屏|横屏]\n例子：node chalk.mjs 出片 模板`);
if (cmd === '出片' && spawnSync('ffmpeg', ['-version']).error) die('没有找到 ffmpeg，它负责把画面合成视频。装好以后关掉这个窗口重新打开再试。安装方法见 README。');

const file = [name, name + '.txt', path.join(BOOK, name), path.join(BOOK, name + '.txt')].map(p => path.resolve(p)).find(p => fs.existsSync(p) && fs.statSync(p).isFile());
if (!file) die(`找不到剧本“${name}”。现有的剧本：${fs.readdirSync(BOOK).filter(f => f.endsWith('.txt')).map(f => f.slice(0, -4)).join('、')}`);
const label = path.basename(file), buf = fs.readFileSync(file);
let text; try { text = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { text = new TextDecoder('gb18030').decode(buf); }

function report({ errors, warnings }) {
  for (const w of warnings) console.log(`提醒  第 ${w.line} 行：${w.msg}`);
  if (errors.length) die(`剧本“${label}”有 ${errors.length} 处要改：\n\n` + errors.map(e => `  第 ${e.line} 行：${e.msg}`).join('\n'));
}
const film = parseScript(text); if (film.errors.length) report(film);

// 剧本可能在仓库外面，先复制进 out/ 再让页面读
const size = forced || film.size, [w, h] = SIZES[size], stem = path.basename(file, path.extname(file)), out = path.join(DEMO, 'out', `${stem}-${size}`);
fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, 'script.txt'), text);
const { openDemo, closeServer } = await import('./render/page.mjs').catch(e => die(`工具还没装好，请先在这个文件夹里运行：npm install\n（${e.message.split('\n')[0]}）`));
const q = new URLSearchParams({ w, h, script: `/styles/chalkboard/out/${stem}-${size}/script.txt`, ...(safe ? { safe: 1 } : {}) });
const { browser, page } = await openDemo(DEMO, { w, h, q: String(q) }).catch(e => { if (/Executable doesn't exist/.test(e.message)) die('画画面用的浏览器还没下载，请先在这个文件夹里运行：npm run setup'); throw e; });
const { script, shots, dur, ev } = await page.evaluate(() => ({ ev: window.EV, script: window.SCRIPT, shots: window.SHOTS, dur: window.DUR }));
if (script.errors.length) { await browser.close(); closeServer(); report(script); }
report(script);

console.log(`\n${label}（${size}）：${shots.length} 个镜头，一共 ${dur.toFixed(1)} 秒`);
for (const [i, s] of shots.entries()) {
  s.last = i === shots.length - 1;
  console.log(`  ${i + 1}. ${s.kind}  ${s.hold} 秒${s.auto ? '（自动）' : ''}`);
  if (cmd !== '看图') continue;
  await page.evaluate(t => window.render(t), s.start + s.hold - (s.last ? 0.01 : 0.65));
  await page.screenshot({ path: path.join(out, `${i + 1}-${s.kind}.png`) });
}
await browser.close(); closeServer();
if (cmd === '看图') console.log(`\n图片在：${path.relative(process.cwd(), out)}`);
if (cmd === '检查') console.log('\n剧本没有问题');
if (cmd === '出片') {
  const { writeSound } = await import('./styles/chalkboard/sound.mjs'), pic = path.join(out, '画面.mp4'), wav = path.join(out, '音效.wav'), t0 = Date.now();
  const title = (film.title || stem).replace(/[\\/:*?"<>|]/g, ''), mp4 = path.join(out, `${title}.mp4`), total = Math.round(dur * 30);
  writeSound(ev, dur, wav);
  // 逐帧画：用现成的 render/video.mjs，把它的进度换成一行百分比
  console.log(''); let log = ''; const seen = {};
  const code = await new Promise(done => {
    const p = spawn(process.execPath, [path.join(ROOT, 'render', 'video.mjs'), DEMO, '--fps', '30', '--workers', '4', '--size', `${w}x${h}`, '--q', String(q), '--out', pic]);
    p.stdout.on('data', b => { for (const m of String(b).matchAll(/w(\d+) (\d+)\//g)) seen[m[1]] = +m[2]; process.stdout.write(`\r正在画：${Math.min(99, Math.round(Object.values(seen).reduce((a, v) => a + v, 0) / total * 100))}%  `); });
    p.stderr.on('data', b => { log += b; }); p.on('close', done);
  });
  if (code) die(`画面没有画完：\n${log.trim()}`);
  // 颜色转成标准的 BT.709，手机上看才不会偏艳
  const ff = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', pic, '-i', wav, '-map', '0:v', '-map', '1:a', '-vf', 'scale=in_range=pc:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=yuv420p',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', mp4], { encoding: 'utf8' });
  if (ff.status) die(`合成视频失败：\n${ff.stderr}`);
  fs.rmSync(pic); console.log(`\r画完了，用了 ${Math.round((Date.now() - t0) / 1000)} 秒\n\n视频在：${path.relative(process.cwd(), mp4)}`);
}
