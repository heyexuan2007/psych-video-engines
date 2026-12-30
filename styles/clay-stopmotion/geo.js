// 拼模型用的小工具：各种圆角零件 + 把一批零件并成一个网格（颜色、材质、纹理坐标写进顶点）
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { K, mulberry } from './clay.js';
export { K, mulberry };
export const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255].map(v => Math.pow(v / 255, 2.2)); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// 位置、旋转（弧度，XYZ）、缩放
export const T = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), Array.isArray(s) ? V(...s) : V(s, s, s));

export class B {
  constructor() { this.parts = []; this.base = new THREE.Matrix4(); }
  // o: { c 颜色, k 种类, r 粗糙, m 金属, e 发光/透明, ax 纹理轴（'x' 'y' 'z' 指木纹走向）, x:[四个数] 或 (p)=>[四个数] 每种材质自己的参数, lw:1 花纹坐标取整件物品的坐标, uv:[u0,v0,u1,v1] }
  add(g, m = T(), o = {}) { this.parts.push([g, this.base.clone().multiply(m), o]); return this; }
  at(m, fn) { const b = this.base; this.base = b.clone().multiply(m); fn(this); this.base = b; return this; }
  build() {
    let nv = 0, ni = 0; for (const [g] of this.parts) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), C = new Float32Array(nv * 3), M = new Float32Array(nv * 4), L = new Float32Array(nv * 3), S = new Float32Array(nv * 4), I = new Uint32Array(ni); let v = 0, q = 0; const p = V(), n = V(), l = V(), sc = V(), nm = new THREE.Matrix3();
    for (const [g, m, o] of this.parts) {
      const gp = g.attributes.position, gn = g.attributes.normal, gu = g.attributes.uv, c0 = typeof o.c === 'string' ? hex(o.c) : o.c || [.8, .8, .8]; nm.getNormalMatrix(m); sc.setFromMatrixScale(m); const flip = m.determinant() < 0, ax = o.ax || 'x', uv = o.uv, ex = o.x, off = o.off || 0;
      for (let i = 0; i < gp.count; i++) {
        p.fromBufferAttribute(gp, i); l.copy(p).multiply(sc); const c = typeof c0 === 'function' ? c0(p) : c0; n.fromBufferAttribute(gn, i).applyMatrix3(nm).normalize(); const w = typeof ex === 'function' ? ex(p) : ex; p.applyMatrix4(m); if (o.lw) l.copy(p);
        const j = v + i; P.set([p.x, p.y, p.z], j * 3); N.set([n.x, n.y, n.z], j * 3); C.set(c, j * 3); L.set(ax === 'x' ? [l.x + off, l.y, l.z] : ax === 'y' ? [l.y + off, l.x, l.z] : [l.z + off, l.y, l.x], j * 3); M.set([o.k || 0, o.r ?? .6, o.m || 0, o.e || 0], j * 4); if (w) S.set(w, j * 4);
        let a = gu ? gu.getX(i) : 0, b = gu ? gu.getY(i) : 0; if (uv) { a = uv[0] + (uv[2] - uv[0]) * a; b = uv[1] + (uv[3] - uv[1]) * b; } U[j * 2] = a; U[j * 2 + 1] = b;
      }
      if (g.index) for (let i = 0; i < g.index.count; i += 3) { const a = g.index.getX(i), b = g.index.getX(i + 1), c = g.index.getX(i + 2); I[q++] = v + a; I[q++] = v + (flip ? c : b); I[q++] = v + (flip ? b : c); } else for (let i = 0; i < gp.count; i += 3) { I[q++] = v + i; I[q++] = v + i + (flip ? 2 : 1); I[q++] = v + i + (flip ? 1 : 2); }
      v += gp.count;
    }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 3)); G.setAttribute('uv', new THREE.BufferAttribute(U, 2)); G.setAttribute('aCol', new THREE.BufferAttribute(C, 3)); G.setAttribute('aMat', new THREE.BufferAttribute(M, 4)); G.setAttribute('aLoc', new THREE.BufferAttribute(L, 3)); G.setAttribute('aExt', new THREE.BufferAttribute(S, 4)); G.setIndex(new THREE.BufferAttribute(I, 1)); return G;
  }
}

// ================= 零件 =================
const memo = new Map(), M_ = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
export const rbox = (w, h, d, r = .04, seg = 3) => M_(`b${w},${h},${d},${r},${seg}`, () => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.01, h / 2.01, d / 2.01)));
export const sph = (r, a = 40, b = 28, ...q) => M_(`s${r},${a},${b},${q}`, () => new THREE.SphereGeometry(r, a, b, ...q));
export const tor = (R, r, a = 14, b = 48, arc = Math.PI * 2) => M_(`t${R},${r},${a},${b},${arc}`, () => new THREE.TorusGeometry(R, r, a, b, arc));
export const cap = (r, h, a = 8, b = 20) => M_(`c${r},${h},${a},${b}`, () => new THREE.CapsuleGeometry(r, h, a, b));
export const plane = (w, h, a = 1, b = 1) => M_(`p${w},${h},${a},${b}`, () => new THREE.PlaneGeometry(w, h, a, b));
export const disc = (r, n = 64) => M_(`d${r},${n}`, () => new THREE.CircleGeometry(r, n));
// 折线转成圆角轮廓：pts = [[半径, 高, 圆角], …]
function roundPoly(pts, seg = 5) {
  const o = []; pts.forEach((p, i) => { const rr = p[2] || 0, a = pts[i - 1], b = pts[i + 1]; if (!rr || !a || !b) { o.push([p[0], p[1]]); return; } const d1 = [a[0] - p[0], a[1] - p[1]], d2 = [b[0] - p[0], b[1] - p[1]], l1 = Math.hypot(...d1), l2 = Math.hypot(...d2), k = Math.min(rr, l1 * .49, l2 * .49), A = [p[0] + d1[0] / l1 * k, p[1] + d1[1] / l1 * k], C = [p[0] + d2[0] / l2 * k, p[1] + d2[1] / l2 * k]; for (let j = 0; j <= seg; j++) { const t = j / seg, u = 1 - t; o.push([u * u * A[0] + 2 * u * t * p[0] + t * t * C[0], u * u * A[1] + 2 * u * t * p[1] + t * t * C[1]]); } }); return o;
}
// 车削件。直边两端各补一个贴边的点，圆角才不会把平面的明暗带歪
export const lathe = (pts, seg = 48, cr = 5) => M_(`l${JSON.stringify(pts)},${seg},${cr}`, () => { const r = roundPoly(pts, cr), o = []; r.forEach((p, i) => { o.push(p); const n = r[i + 1]; if (!n) return; const l = Math.hypot(n[0] - p[0], n[1] - p[1]); if (l > .12) { const e = Math.min(.02, l * .1); o.push([p[0] + (n[0] - p[0]) / l * e, p[1] + (n[1] - p[1]) / l * e], [n[0] - (n[0] - p[0]) / l * e, n[1] - (n[1] - p[1]) / l * e]); } }); return new THREE.LatheGeometry(o.map(p => new THREE.Vector2(Math.max(0, p[0]), p[1])), seg); });
export const cyl = (r, h, b = .03, r2 = r, seg = 48) => lathe([[0, 0], [r, 0, b], [r2, h, b], [0, h]], seg);
export const tube = (pts, r, seg = 40, rs = 10, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p)), closed), seg, r, rs, closed);
// 粗细会变的管子：rf(u) 给半径
export function horn(pts, rf, seg = 24, rs = 10) { const g = tube(pts, 1, seg, rs), c = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), p = g.attributes.position, n = g.attributes.normal, t = V(); for (let i = 0; i <= seg; i++) { const r = rf(i / seg); c.getPointAt(i / seg, t); for (let j = 0; j <= rs; j++) { const k = i * (rs + 1) + j; p.setXYZ(k, t.x + n.getX(k) * r, t.y + n.getY(k) * r, t.z + n.getZ(k) * r); } } return g; }
export function extrude(shape, depth, bevel = .02, seg = 12) { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: seg }); return g; }
export const shape = fn => { const s = new THREE.Shape(); fn(s); return s; };
// 噪声（和着色器里的不是同一套，只用来捏形状）
const hs = (x, y, z) => { let n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - Math.floor(n); };
export function vn(x, y, z) { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), s = t => t * t * (3 - 2 * t), a = s(x - X), b = s(y - Y), c = s(z - Z), L = (p, q, k) => p + (q - p) * k; return L(L(L(hs(X, Y, Z), hs(X + 1, Y, Z), a), L(hs(X, Y + 1, Z), hs(X + 1, Y + 1, Z), a), b), L(L(hs(X, Y, Z + 1), hs(X + 1, Y, Z + 1), a), L(hs(X, Y + 1, Z + 1), hs(X + 1, Y + 1, Z + 1), a), b), c); }
export const fbm = (x, y, z, o = 4) => { let a = .5, s = 0; for (let i = 0; i < o; i++) { s += a * vn(x, y, z); x = x * 2.03 + 13.1; y = y * 2.03 + 7.7; z = z * 2.03 + 3.3; a *= .5; } return s; };
// 疙疙瘩瘩的石头 / 珊瑚团：f(p 单位向量) → 半径倍数
export function blob(f, detail = 5, sq = [1, 1, 1]) { let g = new THREE.IcosahedronGeometry(1, detail * 4); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g, 1e-5); const p = g.attributes.position, t = V(); for (let i = 0; i < p.count; i++) { t.fromBufferAttribute(p, i).normalize(); const r = f(t); p.setXYZ(i, t.x * r * sq[0], t.y * r * sq[1], t.z * r * sq[2]); } g.computeVertexNormals(); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.count * 2), 2)); return g; }
export const rock = (seed, amp = .35, det = 5, sq = [1, 1, 1], fr = 1.6) => blob(p => 1 + amp * (fbm(p.x * fr + seed, p.y * fr + seed * 1.7, p.z * fr - seed, 4) * 2 - 1), det, sq);
// 起伏的一片：f(x, z) → 高度
export function ground(w, d, nx, nz, f) { const g = new THREE.PlaneGeometry(w, d, nx, nz); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, f(p.getX(i), p.getZ(i))); g.computeVertexNormals(); return g; }
// 叶片：沿 +Y 长，往 +Z 弯
export function leaf(len, wid, bend = .5, fold = .18, nx = 6, ny = 14, tip = 1) { const g = new THREE.PlaneGeometry(1, 1, nx, ny), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = p.getY(i) + .5, w = wid * Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(v, .72) * .97 + .015)), tip), a = bend * v; p.setXYZ(i, u * w, len * (bend ? Math.sin(a) / bend : v), len * (bend ? (1 - Math.cos(a)) / bend : 0) + Math.abs(u) * 2 * fold * w); } g.computeVertexNormals(); return g; }

// 提前捏好的网格（猫的头、身子）
export async function baked(name) { const b = await (await fetch(new URL(`mesh/${name}.bin`, import.meta.url))).arrayBuffer(), [nv, ni] = new Uint32Array(b, 0, 2), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b, 8, nv * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(b, 8 + nv * 12, nv * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(nv * 2), 2)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(b, 8 + nv * 24, ni), 1)); return g; }
// 球面上切一块：眼皮用。t0..t1 是从 +y 极点量起的角度，p0..p1 是绕 y 转的角度（0 = 正前方 +z）
export function cap2(r, t0, t1, p0, p1, nt = 24, np = 48, th = .02) { const pos = [], nor = [], uv = [], idx = []; const put = (R, s) => { for (let i = 0; i <= nt; i++) for (let j = 0; j <= np; j++) { const a = t0 + (t1 - t0) * i / nt, b = p0 + (p1 - p0) * j / np, n = [Math.sin(a) * Math.sin(b), Math.cos(a), Math.sin(a) * Math.cos(b)]; pos.push(n[0] * R, n[1] * R, n[2] * R); nor.push(n[0] * s, n[1] * s, n[2] * s); uv.push(j / np, i / nt); } }; put(r, 1); put(r - th, -1); const w = np + 1, q = (a, b, c, d) => idx.push(a, b, c, a, c, d); const base = w * (nt + 1); for (let i = 0; i < nt; i++) for (let j = 0; j < np; j++) { const a = i * w + j; q(a, a + w, a + w + 1, a + 1); q(base + a, base + a + 1, base + a + w + 1, base + a + w); } const e0 = pos.length / 3; for (let j = 0; j <= np; j++) for (let k = 0; k <= 6; k++) { const a = nt * w + j, f = k / 6 * Math.PI, A = t1, b = p0 + (p1 - p0) * j / np, n = [Math.sin(A) * Math.sin(b), Math.cos(A), Math.sin(A) * Math.cos(b)], tn = [Math.cos(A) * Math.sin(b), -Math.sin(A), Math.cos(A) * Math.cos(b)], c = Math.cos(f), s = Math.sin(f), m = r - th / 2; const d = n.map((x, i) => x * c + tn[i] * s); pos.push(n[0] * m + d[0] * th / 2, n[1] * m + d[1] * th / 2, n[2] * m + d[2] * th / 2); nor.push(...d); uv.push(j / np, 1); } for (let j = 0; j < np; j++) for (let k = 0; k < 6; k++) { const a = e0 + j * 7 + k; q(a, a + 1, a + 8, a + 7); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g; }
