// 要用“距离场”捏的形状：大脑袋（张嘴 / 闭嘴）、头发、小手
import { ell, sph, cone, box, smin, smax } from './sdf.js';
const { hypot, sin, cos, max, min, PI } = Math;
const skull = ell(0, 2.62, 0, 2.52, 2.30, 2.22), jaw = ell(0, 1.42, .30, 2.78, 1.46, 2.18), cv0 = ell(0, 1.62, 2.35, 1.38, 1.02, 1.7), cav = (x, y, z) => smax(cv0(x, y, z), y - (1.72 + .16 * x * x), .18); // 嘴洞：上沿平、嘴角往上翘
export const inMouth = (x, y, z) => cav(x, y, z);
function head0(x, y, z) {
  const a = Math.abs(x); let d = smin(skull(x, y, z), jaw(x, y, z), 1.25);
  d = smin(d, ell(2.74, 2.18, -.25, .46, .62, .34)(a, y, z), .28); d = smax(d, -ell(2.98, 2.18, .10, .24, .38, .24)(a, y, z), .16);
  d = smax(d, -ell(.88, 2.92, 2.36, .70, .66, .34)(a, y, z), .30); // 眼窝
  return d;
}
const flat = (d, y) => smax(d, -y, .35);
const headO = (x, y, z) => { const c = cav(x, y, z); return flat(smax(head0(x, y, z) - (z > 0 ? .055 * Math.exp(-(c - .05) * (c - .05) / .030) : 0), -c, .13), y); };
const headC = (x, y, z) => flat(head0(x, y, z), y);
// 头发：从头顶往四周垂的一绺一绺
const SK = (th, ph, k) => [sin(ph) * sin(th) * 2.60 * k, 2.60 + cos(th) * 2.42 * k, cos(ph) * sin(th) * 2.34 * k];
function locks() {
  const L = []; const add = (ph, t1, r1, r2, sw = 0, lift = 1.0) => { const p = []; for (let i = 0; i <= 4; i++) { const u = i / 4; p.push(SK(.08 + (t1 - .08) * u, ph + sw * u * u, 1.01 + (lift - 1) * u * u)); } for (let i = 0; i < 4; i++) { const a = i / 4, b = (i + 1) / 4, rr = u => r1 * (1 - u) + r2 * u + .10 * sin(PI * u); L.push([p[i], p[i + 1], rr(a), rr(b), L.length >> 2]); } };
  // 前面的刘海
  add(-.62, .98, .42, .17, -.22, 1.05); add(-.20, .90, .44, .18, -.14, 1.07); add(.18, .95, .44, .16, .16, 1.06); add(.58, 1.00, .42, .17, .22, 1.05); add(.98, 1.18, .44, .20, .15, 1.04); add(-1.02, 1.18, .44, .20, -.15, 1.04);
  // 两鬓和后脑勺
  add(1.42, 1.42, .46, .26, .06, 1.02); add(-1.46, 1.42, .46, .26, -.06, 1.02); for (let i = 0; i < 7; i++) add(1.9 + i * .414, 1.72, .50, .34, 0, 1.0);
  return L;
}
const LK = locks(), LC = LK.map(([a, b, r1, r2]) => cone(a, b, r1, r2));
const hair = (x, y, z) => { let d = 9; for (let i = 0; i < LC.length; i += 4) { let q = LC[i](x, y, z); for (let j = 1; j < 4; j++) q = smin(q, LC[i + j](x, y, z), .10); d = smin(d, q, .055); } return smax(d, -(y - 1.6), .2); };
// 连指小手：手心朝 -y，指尖朝 +z
const hand = (x, y, z) => { let d = ell(0, .20, .05, .40, .19, .40)(x, y, z); for (const [u, l] of [[-.27, .56], [-.09, .66], [.10, .66], [.28, .55]]) d = smin(d, cone([u * .9, .20, .28], [u * 1.12, .16, l], .125, .105)(x, y, z), .05); d = smin(d, cone([-.30, .20, -.02], [-.56, .16, .20], .12, .10)(x, y, z), .08); d = smin(d, cone([0, .24, -.25], [0, .30, -.75], .22, .20)(x, y, z), .16); return d; };
// 脸上某个 (x, y) 处的皮肤有多靠前
export const skinZ = (x, y) => { let a = 0, b = 3; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (head0(x, y, m) < 0) a = m; else b = m; } return a; };
export const PARTS = {
  headO: [headO, [-3.6, -.25, -2.8], [3.6, 5.3, 2.9], .05],
  headC: [headC, [-3.6, -.25, -2.8], [3.6, 5.3, 2.9], .075],
  hair: [hair, [-3.4, 1.3, -3.1], [3.4, 6.0, 3.1], .055],
  hand: [hand, [-.9, -.1, -1.1], [.6, .6, .95], .026],
};
