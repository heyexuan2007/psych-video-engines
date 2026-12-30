// 用“距离场”捏形状：几团东西圆滑地粘在一起，再转成网格。猫的头、身子、爪子都是这么来的
// 纯计算，没有页面依赖：node tools/bake.mjs 里提前算好，存成 mesh/*.bin
const { hypot, max, min, abs, sqrt } = Math;
export const ell = (cx, cy, cz, rx, ry, rz) => (x, y, z) => { const a = x - cx, b = y - cy, c = z - cz, k0 = hypot(a / rx, b / ry, c / rz), k1 = hypot(a / (rx * rx), b / (ry * ry), c / (rz * rz)); return k0 < 1e-5 ? -min(rx, ry, rz) : k0 * (k0 - 1) / k1; };
export const sph = (cx, cy, cz, r) => (x, y, z) => hypot(x - cx, y - cy, z - cz) - r;
// 两头粗细可以不同的圆柱；sz 把它在 z 方向压扁
export const cone = (a, b, r1, r2 = r1, sz = 1) => (x, y, z) => { const ax = a[0], ay = a[1], az = a[2] * sz, bx = b[0] - ax, by = b[1] - ay, bz = b[2] * sz - az, px = x - ax, py = y - ay, pz = z * sz - az, l2 = bx * bx + by * by + bz * bz, h = max(0, min(1, (px * bx + py * by + pz * bz) / l2)); return (hypot(px - bx * h, py - by * h, pz - bz * h) - (r1 + (r2 - r1) * h)) / (sz > 1 ? sqrt(sz) : 1); };
export const box = (cx, cy, cz, hx, hy, hz, r) => (x, y, z) => { const a = abs(x - cx) - hx + r, b = abs(y - cy) - hy + r, c = abs(z - cz) - hz + r; return hypot(max(a, 0), max(b, 0), max(c, 0)) + min(max(a, b, c), 0) - r; };
export const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * h * k / 6; };
export const smax = (a, b, k) => -smin(-a, -b, k);

// 表面网：每个跨过表面的格子放一个点，再沿梯度推到正好在表面上
export function mesh(f, lo, hi, cell) {
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / cell) + 1), [nx, ny, nz] = n, V = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) V[id(i, j, k)] = f(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
  const vid = new Int32Array(nx * ny * nz).fill(-1), P = [], N = [], I = [], e = cell * .25;
  const grad = (x, y, z) => { const g = [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)], l = hypot(...g) || 1; return [g[0] / l, g[1] / l, g[2] / l, l / (2 * e)]; };
  const C = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v = C.map(c => V[id(i + c[0], j + c[1], k + c[2])]); let s = 0; for (const q of v) s += q < 0 ? 1 : 0; if (!s || s === 8) continue;
    let x = 0, y = 0, z = 0, m = 0; for (const [a, b] of E) if ((v[a] < 0) !== (v[b] < 0)) { const t = v[a] / (v[a] - v[b]); x += C[a][0] + (C[b][0] - C[a][0]) * t; y += C[a][1] + (C[b][1] - C[a][1]) * t; z += C[a][2] + (C[b][2] - C[a][2]) * t; m++; }
    x = lo[0] + (i + x / m) * cell; y = lo[1] + (j + y / m) * cell; z = lo[2] + (k + z / m) * cell; let g;
    for (let q = 0; q < 4; q++) { g = grad(x, y, z); const d = max(-cell * .5, min(cell * .5, f(x, y, z) / max(g[3], .3))); x -= g[0] * d; y -= g[1] * d; z -= g[2] * d; }
    g = grad(x, y, z); vid[id(i, j, k)] = P.length / 3; P.push(x, y, z); N.push(g[0], g[1], g[2]);
  }
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = V[id(i, j, k)] < 0;
    for (const [d, u, w] of [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]]]) {
      if (i + d[0] >= nx || j + d[1] >= ny || k + d[2] >= nz) continue; const b = V[id(i + d[0], j + d[1], k + d[2])] < 0; if (a === b) continue; if (i - u[0] - w[0] < 0 || j - u[1] - w[1] < 0 || k - u[2] - w[2] < 0) continue;
      const q = [vid[id(i, j, k)], vid[id(i - u[0], j - u[1], k - u[2])], vid[id(i - u[0] - w[0], j - u[1] - w[1], k - u[2] - w[2])], vid[id(i - w[0], j - w[1], k - w[2])]]; if (q.some(x => x < 0)) continue;
      if (a) I.push(q[0], q[1], q[2], q[0], q[2], q[3]); else I.push(q[0], q[2], q[1], q[0], q[3], q[2]);
    }
  }
  return { P: new Float32Array(P), N: new Float32Array(N), I: new Uint32Array(I) };
}
