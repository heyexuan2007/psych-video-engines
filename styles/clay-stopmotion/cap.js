// 字幕：一个个橡皮泥搓出来的字。先把笔画磨圆，再按高低打光，外面裹一圈深棕色的泥边
const cache = new Map(), PI = Math.PI;
const hash = (x, y, s) => { const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); };
const vn2 = (x, y, s) => { const X = Math.floor(x), Y = Math.floor(y), f = t => t * t * (3 - 2 * t), a = f(x - X), b = f(y - Y); return (hash(X, Y, s) * (1 - a) + hash(X + 1, Y, s) * a) * (1 - b) + (hash(X, Y + 1, s) * (1 - a) + hash(X + 1, Y + 1, s) * a) * b; };
const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }, cl = x => x < 0 ? 0 : x > 1 ? 1 : x, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const mk = n => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
export const FONT = z => `900 ${z}px 'Noto Sans SC Variable'`;
export function glyph(ch, color, fs, v = 0, edge = '#43201C') {
  const key = ch + color + fs + '|' + v + edge; if (cache.has(key)) return cache.get(key); const Q = fs > 130 ? 1.4 : 1.9, S = fs * Q, pad = Math.ceil(S * .24), N = Math.ceil(S * 1.12 + pad * 2), a = mk(N), b = mk(N), ga = a.getContext('2d', { willReadFrequently: true }), gb = b.getContext('2d', { willReadFrequently: true });
  ga.font = FONT(S); ga.textAlign = 'center'; ga.textBaseline = 'middle'; ga.fillStyle = '#fff'; ga.translate(N / 2, N / 2 + S * .03); ga.fillText(ch, 0, 0);
  const blur = (src, r) => { gb.save(); gb.clearRect(0, 0, N, N); gb.filter = `blur(${r}px)`; gb.drawImage(src, 0, 0); gb.restore(); const d = gb.getImageData(0, 0, N, N).data, o = new Float32Array(N * N); for (let i = 0; i < o.length; i++) o[i] = d[i * 4 + 3] / 255; return o; };
  // 笔画边缘轻轻磨圆、捏得不太齐
  const m0 = blur(a, S * .013), M = new Float32Array(N * N), img = ga.createImageData(N, N), sd = ch.charCodeAt(0) % 53 + v * 11;
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) { const w = (vn2(x / S * 9, y / S * 9, sd) - .5) * .20; M[i] = ss(.40, .56, m0[i] + w); img.data[i * 4 + 3] = M[i] * 255; img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = 255; }
  const m = mk(N); m.getContext('2d').putImageData(img, 0, 0); const h1 = blur(m, S * .012), h2 = blur(m, S * .030), o1 = blur(m, S * .040), sh = blur(m, S * .075);
  const C = rgb(color), E = rgb(edge), out = ga.createImageData(N, N), D = out.data, sx = Math.round(S * .012), sy = Math.round(S * .05), cxx = .2 + .6 * hash(sd, 1, 2), cyy = 1.5 * hash(sd, 3, 1) - .2;
  for (let y = 2; y < N - 2; y++) for (let x = 2; x < N - 2; x++) {
    const i = y * N + x, j = i * 4, om = ss(.10, .20, o1[i]), g = M[i], s0 = sh[Math.max(0, i - sy * N - sx)] * .55; if (om < .004 && s0 < .01) continue; const px = x / S, py = y / S;
    // 斜面：只在笔画边上有，中间是平的
    let gx = (h1[i + 2] - h1[i - 2]) * .5 + (h2[i + 2] - h2[i - 2]) * .8, gy = (h1[i + 2 * N] - h1[i - 2 * N]) * .5 + (h2[i + 2 * N] - h2[i - 2 * N]) * .8; const k = S * .060; let nx = -gx * k, ny = -gy * k; const l0 = Math.hypot(nx, ny); if (l0 > .9) { nx *= .9 / l0; ny *= .9 / l0; }
    const pr = Math.sin(Math.hypot(px - cxx, (py - cyy) * 1.1) * 230 + vn2(px * 4, py * 4, sd) * 6) * ss(.52, .72, vn2(px * 2.4, py * 2.4, sd + 5)) * .10, lu = vn2(px * 6, py * 6, sd) - .5; nx += pr * .7; ny += pr;
    const df = -.50 * nx - .66 * ny, up = Math.max(0, df), dn = Math.max(0, -df), lit = 1 + up * .10 - dn * .34 + lu * .05 + pr * .10, sp = Math.pow(cl(up * 1.25), 2.2) * 46, ox = o1[i + 2] - o1[i - 2], oy = o1[i + 2 * N] - o1[i - 2 * N], el = 1 - Math.max(-.35, Math.min(.5, (ox * .5 + oy) * S * -.050)) * .9;
    for (let c = 0; c < 3; c++) { const e = E[c] * el, f = Math.min(255, C[c] * lit + sp * (1 - C[c] / 400)); D[j + c] = e * (1 - g) + f * g; } const al = Math.max(om, g), A = al + s0 * (1 - al); for (let c = 0; c < 3; c++) D[j + c] = A > 0 ? (D[j + c] * al + 30 * [1.2, .7, .6][c] * s0 * (1 - al)) / A : 0; D[j + 3] = A * 255;
  }
  const r = mk(N); r.getContext('2d').putImageData(out, 0, 0); const o = { c: r, n: N / Q, q: Q }; cache.set(key, o); return o;
}
// 每个字占多宽
const mc = document.createElement('canvas').getContext('2d'), wm = new Map();
export const adv = (ch, fs) => { const k = ch + fs; if (!wm.has(k)) { mc.font = FONT(fs); let w = mc.measureText(ch).width; if ('，。、：；'.includes(ch)) w *= .62; if ('？！'.includes(ch)) w *= .72; wm.set(k, w); } return wm.get(k); };
