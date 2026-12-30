// 舌头：沿一条中线扫出来的大舌头（每个姿势重新算形状），上面贴“橡皮泥地图”
import * as THREE from 'three';
import { K, col } from './clay.js';
const PI = Math.PI, { sin, cos, abs, sqrt, min, max, pow, exp, hypot } = Math, sm = (a, b, x) => { x = max(0, min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, lerp = (a, b, k) => a + (b - a) * k;
export const WMAX = 2.12, NU = 190, NV = 72, TPINK = '#EE8E8C';
// 中线：嘴里 → 翻过下嘴唇 → 平铺在桌上。[z, y]
const PATH = [[.9, 1.00], [1.7, 1.12], [2.35, 1.12], [2.95, .88], [3.35, .56], [3.85, .37], [4.7, .33], [5.6, .31], [6.5, .30], [7.2, .28]];
function spline(P) { const c = new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(0, p[1], p[0])), false, 'centripetal'); const n = 240, pts = c.getSpacedPoints(n); return { n, pts, L: c.getLength() }; }
const BASE = spline(PATH); export const TLEN = BASE.L;
const halfW = s => { const b = lerp(1.10, WMAX, sm(.13, .58, s)) * lerp(1, .95, sm(.60, .85, s)), s0 = .66; return s < s0 ? b : b * sqrt(max(0, 1 - pow((s - s0) / (1 - s0), 2.35))); };
const thick = s => { const b = lerp(.50, .40, sm(.2, .9, s)), s0 = .84; return s < s0 ? b : b * pow(max(0, 1 - pow((s - s0) / (1 - s0), 2)), .42); };
// 每一圈落在哪儿：前面均匀，收口处越靠近舌尖越密（不然最后两圈会塌成一个黑窟窿）
const ROW = (() => { const N0 = 125, S0 = .80, e = 2.35, t0 = Math.asin(sqrt(pow((S0 - .66) / .34, e))), a = []; for (let i = 0; i <= NU; i++) { if (i <= N0) a.push(i / N0 * S0); else { const v = (i - N0) / (NU - N0), t = PI / 2 - (PI / 2 - t0) * pow(1 - v, 1.4); a.push(i === NU ? 1 : min(.9999995, .66 + .34 * pow(sin(t) ** 2, 1 / e))); } } return a; })();
export function tongue(G, parent, own = {}) {
  const n = (NU + 1) * (NV + 1), g = new THREE.BufferGeometry(), f = (k, v) => { const a = new Float32Array(n * k); for (let i = 0; i < n; i++) a.set(v, i * k); const b = new THREE.BufferAttribute(a, k); b.setUsage(THREE.DynamicDrawUsage); return b; };
  g.setAttribute('position', f(3, [0, 0, 0])); g.setAttribute('normal', f(3, [0, 1, 0])); g.setAttribute('uv', f(2, [0, 0])); g.setAttribute('aCol', f(3, [.8, .3, .3])); g.setAttribute('aMat', f(4, [K.TONGUE, .50, 0, 0])); g.setAttribute('aLoc', f(3, [0, 0, 0])); g.setAttribute('aExt', f(4, [.9, 1, 0, 0]));
  const ix = []; for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; ix.push(a, b + 1, b, a, a + 1, b + 1); } g.setIndex(ix);
  const tg = { value: new THREE.Vector4(1, 0, 0, 0) }, tg2 = { value: new THREE.Vector4(.5, .5, 0, TLEN / (2 * WMAX)) }, tg3 = { value: new THREE.Vector4(...col(own.c || TPINK), 1) }, clay = { value: new THREE.Vector4(1, 1, 1, 0) };
  const mesh = G.add(parent, g, { loc: 1, clay, tg, tg2, tg3, map: own.map || { value: null }, sss: [.13, .055, .035] });
  const P = g.attributes.position.array, N = g.attributes.normal.array, UV = g.attributes.uv.array, Lc = g.attributes.aLoc.array, X = g.attributes.aExt.array, tmp = new THREE.Vector3();
  let O = {};
  // 中线上某一点 + 局部方向。o: dy(x,s)→抬高, wag 左右甩, curl 舌尖翘, len 伸多长, wid 胖瘦, root 挪动整条
  const line = s => { const k = max(0, min(1, s)) * (O.len ?? 1) * BASE.n, i = min(BASE.n - 1, Math.floor(k)), u = k - i, a = BASE.pts[i], b = BASE.pts[i + 1]; return [0, lerp(a.y, b.y, u), lerp(a.z, b.z, u)]; };
  const spine = s => { const p = line(s), w = O.wag || 0, c = O.curl || 0; let x = w * pow(max(0, s - .3) / .7, 2) * 1.6 * sin(1 + s * 1.2), y = p[1], z = p[2]; if (c && s > .62) { const u = (s - .62) / .38; y += c * u * u * 1.5; z -= abs(c) * u * u * .45; } return [x, y, z]; };
  const point = (s, a, up) => { const p = spine(s), e = .004, q0 = spine(max(0, s - e)), q1 = spine(min(1, s + e)); let tx = q1[0] - q0[0], ty = q1[1] - q0[1], tz = q1[2] - q0[2]; const l = hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l; // 侧向 = 上 × 前
    let sx = tz, sz = -tx; const sl = hypot(sx, sz) || 1; sx /= sl; sz /= sl; const nx = ty * sz, ny = tz * sx - tx * sz, nz = -ty * sx; const hw = halfW(s) * (O.wid ?? 1), th = thick(s), c = cos(a), q = sin(a); let lx = Math.sign(c) * pow(abs(c), .72) * hw, ly = q > 0 ? pow(q, .62) * th : -pow(-q, .7) * th * .62; const r = abs(lx) / max(hw, .01);
    if (q > 0) { const top = sm(.15, .7, q); ly += top * (.055 * (1 - exp(-pow(lx / .42, 2))) - .035) * sm(.12, .25, s) * sm(.98, .84, s) - top * .10 * r * r * sm(.3, .5, s) * min(1, th / .34); if (O.dy) ly += O.dy(lx, s) * top; }
    return [p[0] + sx * lx + nx * ly, p[1] + ny * ly, p[2] + sz * lx + nz * ly, lx, ly, q]; };
  function set(o = {}) {
    O = o; let k = 0; const R = NV + 1;
    for (let i = 0; i <= NU; i++) { const s = ROW[i]; for (let j = 0; j <= NV; j++, k++) { const a = j / NV * 2 * PI - PI / 2, p = point(s, a); P[k * 3] = p[0]; P[k * 3 + 1] = p[1]; P[k * 3 + 2] = p[2]; UV[k * 2] = .5 + p[3] / (2 * WMAX); UV[k * 2 + 1] = s; Lc[k * 3] = p[3]; Lc[k * 3 + 1] = p[4] * .9; Lc[k * 3 + 2] = s * TLEN; X[k * 4 + 3] = sm(-.10, .30, p[5]); } }
    for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { const a = (max(0, i - 1) * R + j) * 3, b = (min(NU, i + 1) * R + j) * 3, c = (i * R + (j ? j - 1 : NV - 1)) * 3, d = (i * R + (j < NV ? j + 1 : 1)) * 3; const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[d] - P[c], vy = P[d + 1] - P[c + 1], vz = P[d + 2] - P[c + 2]; let nx = uz * vy - uy * vz, ny = ux * vz - uz * vx, nz = uy * vx - ux * vy; const l = hypot(nx, ny, nz); if (l < 1e-12 || i >= NU - 1) { nx = 0; ny = .10 * (l || 1); nz = .995 * (l || 1); } const q = (i * R + j) * 3; N[q] = nx / (l || 1); N[q + 1] = ny / (l || 1); N[q + 2] = nz / (l || 1); }
    for (const a of ['position', 'normal', 'uv', 'aLoc', 'aExt']) g.attributes[a].needsUpdate = true;
  }
  // 舌面上一点的位置（u = -1..1 横向，s = 0..1 纵向），给站在上面的角色用
  const at = (u, s) => { const hw = halfW(s), q = min(.999, abs(u)), c = Math.sign(u) * pow(q, 1 / .72), a = Math.acos(max(-1, min(1, c))), p = point(s, a), e = .02, p1 = point(min(.99, s + e), a), p0 = point(s - e, a), q1 = point(s, max(.05, a - .04)), q0 = point(s, min(PI - .05, a + .04)); const t = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]], b = [q1[0] - q0[0], q1[1] - q0[1], q1[2] - q0[2]]; let m = [t[1] * b[2] - t[2] * b[1], t[2] * b[0] - t[0] * b[2], t[0] * b[1] - t[1] * b[0]]; const l = hypot(...m) || 1; m = m.map(x => x / l); if (m[1] < 0) m = m.map(x => -x); return { p: p.slice(0, 3), n: m }; };
  set({}); return { mesh, set, at, tg: tg.value, tg2: tg2.value, tg3: tg3.value, clay: clay.value, halfW };
}

// ================= 地图：颜色 + 高低 =================
export const ZC = { 甜: '#F2406E', 咸: '#4FB3E8', 酸: '#FFC81E', 苦: '#4E9E4C', 鲜: '#9A6BD8' };
export function mapTex(o = {}) {
  const S = 1536, mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c; }, A = mk(), B = mk(), a = A.getContext('2d'), b = B.getContext('2d', { willReadFrequently: true }), wob = (x, y, f = 1) => (sin(x * .013 * f + y * .009 * f) + sin(y * .021 * f - x * .006 * f + 2) * .7 + sin(x * .037 * f + 1.3) * .35) * 9;
  a.fillStyle = o.bg || TPINK; a.fillRect(0, 0, S, S); b.fillStyle = 'rgb(128,128,128)'; b.fillRect(0, 0, S, S);
  const X = x => (x / (2 * WMAX) + .5) * S, Y = s => s * S;
  // 一块地盘：多边形走一圈，边上带一点手切的歪扭；外缘伸到舌头外面，自然被舌头边裁掉
  const zone = (pts, c, gap = 15) => { for (const [g, col_, h] of [[b, 'rgb(60,60,60)', gap], [b, 'rgb(150,150,150)', 0], [a, c, 2]]) { g.beginPath(); const n = pts.length; for (let i = 0; i <= n; i++) { const p = pts[i % n], q = pts[(i + 1) % n], r = pts[(i + n - 1) % n]; const M = (u, v) => [(X(u[0]) + X(v[0])) / 2 + wob(X(u[0]), Y(v[1])), (Y(u[1]) + Y(v[1])) / 2 + wob(Y(u[1]) + 300, X(v[0]))]; if (!i) g.moveTo(...M(r, p)); g.quadraticCurveTo(X(p[0]) + wob(Y(p[1]), X(p[0])), Y(p[1]) + wob(X(p[0]), Y(p[1])), ...M(p, q)); } g.closePath(); g.fillStyle = col_; g.fill(); if (h) { g.strokeStyle = col_; g.lineWidth = h * 2; g.stroke(); } } };
  const W = 2.9, AS = 2 * WMAX / TLEN, Z = o.zones || [
    ['苦', [[-W, .235], [0, .225], [W, .235], [W, .425], [1.2, .44], [0, .455], [-1.2, .44], [-W, .425]]],
    ['酸', [[-W, .455], [-1.6, .46], [-.80, .485], [-.66, .55], [-.80, .625], [-1.6, .645], [-W, .645]]], ['酸', [[W, .455], [1.6, .46], [.80, .485], [.66, .55], [.80, .625], [1.6, .645], [W, .645]]],
    ['咸', [[-W, .670], [-1.6, .670], [-.80, .665], [-.68, .715], [-.80, .775], [-1.5, .82], [-W, .84]]], ['咸', [[W, .670], [1.6, .670], [.80, .665], [.68, .715], [.80, .775], [1.5, .82], [W, .84]]],
    ['甜', [[-W, .885], [-1.25, .862], [-.6, .81], [0, .795], [.6, .81], [1.25, .862], [W, .885], [W, 1.1], [-W, 1.1]]]];
  for (const [n, p] of Z) zone(p, ZC[n]);
  const T = o.text || [['苦', 0, .345, 250], ['酸', -1.42, .552, 235], ['酸', 1.42, .552, 235], ['咸', -1.38, .745, 235], ['咸', 1.38, .745, 235], ['甜', 0, .895, 262]];
  for (const [c, x, s, z] of T) for (const [g, f, w] of [[b, 'rgb(225,225,225)', 6], [a, '#FFF6E6', 3]]) { g.save(); g.translate(X(x), Y(s)); g.scale(1, AS * 1.22); g.font = `900 ${z}px 'Noto Sans SC Variable'`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.fillStyle = g.strokeStyle = f; g.lineWidth = w; g.strokeText(c, 0, z * .04); g.fillText(c, 0, z * .04); g.restore(); }
  // 把高低图磨圆一点
  const B2 = mk(), c2 = B2.getContext('2d', { willReadFrequently: true }); c2.filter = 'blur(5px)'; c2.drawImage(B, 0, 0); const ca = a.getImageData(0, 0, S, S).data, cb = c2.getImageData(0, 0, S, S).data, D = new Uint8Array(S * S * 4); for (let i = 0; i < S * S; i++) { D[i * 4] = ca[i * 4]; D[i * 4 + 1] = ca[i * 4 + 1]; D[i * 4 + 2] = ca[i * 4 + 2]; D[i * 4 + 3] = max(40, cb[i * 4]); }
  const t = new THREE.DataTexture(D, S, S); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true; return t;
}
