// 《你学过的舌头地图，是错的》全片：时间都按拍走，第 n 拍 = 0.163 + n × 0.53405 秒；一拍 8 个姿势
import * as THREE from 'three';
import { makeGfx, light, mixL, mulberry, col } from './clay.js';
import { PI, RAD, T0, BT, nOf, tOf, quant, sin, cos, abs, min, max, pow, sqrt, hypot, floor, round, exp, atan2, clamp, seg, smooth, quint, eo, ei, back, lerp, mix, add, bump, tr, spring, wob, land, rnd } from './base.js';
import { atlas, AT } from './atlas.js';
import { B, T, K, sph, rbox, plane, lathe, horn, tube, cyl, hex, tor, vn } from './geo.js';
import { kid } from './kid.js';
import { tongue, mapTex, TLEN, WMAX, TPINK } from './tongue.js';
import * as FK from './folks.js';
import * as ST from './sets.js';
import { glyph, adv, FONT } from './cap.js';

const Q = new URLSearchParams(location.search), COVER = Q.get('cover'), CHECK = Q.get('check'), W = +(Q.get('w') || 1920), H = +(Q.get('h') || 1080), SPP = +(Q.get('spp') || 80);
// 各场从第几拍开始
export const S = { A: -.4, B: 12, C: 20.2, D: 24.5, E: 49.2, F: 59.4, G: 69, H: 77.5, Z: 88.695 }; window.DUR = tOf(S.Z); window.EV = [];
const cv = document.getElementById('gl'), ui = document.getElementById('ui'); cv.width = ui.width = W; cv.height = ui.height = H; const g = ui.getContext('2d');

// ================= 字幕 =================
const CR = '#FFF6E4', PK = '#FF5C86', YE = '#FFCB2E', GR = '#7ED36B', BL = '#6CC8FF', VI = '#C9A4F5', OR = '#FF9A4D';
// [名字, 收起拍, [开始拍, [[字, 颜色], …]], …]
const LINES = [
  ['c1', 4.5, [-9, [['你学过的舌头地图，'], ['是错的。', PK]]]],
  ['c2', 8.75, [4.6, [['两边管酸？'], ['放粒糖试试。', PK]]]],
  ['c3', 11.7, [8.85, [['甜的！', '#FFF1DC']]]],
  ['c4', 15.15, [12.2, [['有', CR], ['味蕾', YE], ['的地方，']]]],
  ['c5', 20.0, [15.25, [['酸', YE]]], [15.5, [['甜', PK]]], [15.75, [['苦', GR]]], [16, [['咸', BL]]], [16.25, [['鲜', VI]]], [16.6, [['，都尝得出。']]]],
  ['c6', 24.35, [20.4, [['那这张图，是哪来的？']]]],
  ['c7', 30.35, [24.7, [['1901 年，', YE], ['有人沿着舌头一点点量：']]]],
  ['c8', 35.65, [30.5, [['100 克水，舌尖要 '], ['0.35 克', PK], ['糖，']]]],
  ['c9', 40.95, [35.8, [['舌根要 '], ['1.16 克', PK], ['，才尝得出甜。']]]],
  ['c10', 45.7, [41.1, [['100 克可乐里，有 '], ['10 克', PK], ['糖，']]]],
  ['c11', 49.0, [45.85, [['哪儿都是甜的。']]]],
  ['c12', 53.95, [49.4, [['可他画的曲线，'], ['没标数字', YE], ['：']]]],
  ['c13', 59.2, [54.1, [['差一点点，看着像'], ['有', PK], ['和'], ['没有', BL], ['。']]]],
  ['c14', 63.95, [59.5, [['后来的人照着画成'], ['地盘', YE], ['，']]]],
  ['c15', 68.8, [64.1, [['课本抄课本，抄了几十年。']]]],
  ['c16', 72.8, [69.1, [['学生一试，对不上，']]]],
  ['c17', 77.3, [72.9, [['还说：'], ['肯定是我做错了。', BL]]]],
  ['c18', 80.2, [77.6, [['你没做错，']]]],
  ['c19', 84.0, [80.3, [['你的舌头也没错，']]]],
  ['c20', 99, [84.1, [['是图错了。', PK]]]],
];
await document.fonts.load("900 100px 'Noto Sans SC Variable'", LINES.flatMap(l => l.slice(2).flatMap(p => p[1].map(x => x[0]))).join('') + '甜酸苦咸鲜科学舌头的地图第课我试出来两边克有没尖根边关注糖盐醋奎宁可乐＋？！'); await document.fonts.load("900 100px 'Noto Serif SC Variable'", '科学1901'); await document.fonts.ready;
let TX = []; const box = (id, text, x, y, w, h) => TX.push({ id, text, x0: x, y0: y, x1: x + w, y1: y + h });
const FS0 = 86, CX = 864, CY = 876, SZ = { c3: 138, c20: 120 }, EDGE = { c3: '#8E1436', c20: '#8E1436' };
function caption(n) {
  for (const [id, off, ...ps] of LINES) {
    if (n < ps[0][0] || n > off + .3) continue; const FS = SZ[id] || FS0, tot = ps.reduce((w, p) => w + p[1].reduce((a, [s]) => a + [...s].reduce((q, ch) => q + adv(ch, FS), 0), 0), 0), k = min(1, 1400 / tot); let x = CX - tot * k / 2, i = 0;
    ps.forEach(([on, parts], pi) => { const x0 = x; let full = ''; for (const [s, c] of parts) for (const ch of s) { const w = adv(ch, FS) * k; full += ch; if (ch !== ' ') { const a = on + (pi ? 0 : i) * .032, q = floor((n - a) * 10 + .5) / 10; if (q > 0) { const p = min(1, q / .42), out = seg(n, off + i * .006, off + .16 + i * .006), sc = (p < 1 ? 1 + .42 * sin(p * PI) * (1 - p) - .55 * pow(1 - p, 3) : 1) * (1 - out), dy = -46 * pow(1 - p, 2) + 26 * out, v = floor(n * 1.6 + i * .37) % 3, gl = glyph(ch, c || CR, FS, v, EDGE[id]), r = (rnd(i, 3) - .5) * .05 + (rnd(i + v * 31, 7) - .5) * .022; if (sc > .02 && !CHECK) { const px = '，。、'.includes(ch) ? w * .22 : '？！：'.includes(ch) ? w * .06 : 0; g.save(); g.translate(x + w / 2 + px, CY + dy + (rnd(i, 9) - .5) * 5); g.rotate(r); const z = gl.n * k * sc; g.drawImage(gl.c, -z / 2, -z / 2, z, z); g.restore(); } } } x += w; i++; } if (n >= on && n <= off) box(id + (pi ? '_' + pi : ''), full, x0, CY - FS * .55, x - x0, FS * 1.1); });
  }
}
function draw(n) { TX = []; g.clearRect(0, 0, W, H); g.save(); g.scale(W / 1920, H / 1080); caption(n); overlay(n); g.restore(); }
const flagsOn = [ // 画面里带字的小旗：[名字, 字, 起, 止, 框]
  ['f035', '0.35 克', 32.3, 41.7, 190, 410, 254, 100], ['f116', '1.16 克', 39.3, 41.7, 850, 344, 264, 100], ['f10', '10 克', 45.05, 48, 990, 410, 354, 140], ['ax', '舌根舌边舌尖舌边舌根', 51.9, 59.2, 450, 774, 846, 50],
  ['you', '有', 57.3, 59.3, 954, 184, 120, 96], ['no1', '没有', 57.4, 59.3, 486, 544, 130, 80], ['no2', '没有', 57.4, 59.3, 1130, 544, 126, 80], ['note', '我试出来：两边甜！', 70.5, 74, 1270, 540, 320, 240], ['follow', '＋关注', 86.35, 88.7, 1160, 120, 310, 126]];
function overlay(n) { for (const [id, s, a, b, x, y, w, h] of flagsOn) if (n >= a && n <= b) box(id, s, x, y, w, h); }
window.TEXTS = t => { draw(nOf(t)); return TX; };

// ================= 场地和演员 =================
let G, KD, KD2, TG, TG2, C5, PF, SC = {};
const DAY = light({ sunD: [-.55, .78, .52], sunA: .17, sun: '#FFE9CC', sunK: 3.5, sky: '#EAF3FF', skyK: .82, hor: '#FFE9D6', horK: .50, ambU: '#FFF4E8', ambUK: .10, ambD: '#FFD9B8', ambDK: .16, eC: '#FFF8F0', eCK: .50, eM: '#CFE6E2', eMK: .35, eF: '#C9A98C', eFK: .25, eW: '#FFF8EE', eWK: 5.5, eB: '#DDEBFF', eBK: 1.2, bgT: '#5CC4B4', bgB: '#5CC4B4', exp: 1.0, bloom: .06, th: 1.3, vig: .16, sat: 1.12, con: .14 });
const MIC = light({ sunD: [-.50, .70, .62], sunA: .20, sun: '#FFE6D2', sunK: 3.3, sky: '#FFE9EE', skyK: .80, hor: '#FFC9C4', horK: .62, ambU: '#FFE4E4', ambUK: .12, ambD: '#FF9FA0', ambDK: .20, eC: '#FFF2F2', eCK: .55, eM: '#FFD0CC', eMK: .45, eF: '#D97F80', eFK: .3, eW: '#FFF8EE', eWK: 5.5, eB: '#FFE4F0', eBK: 1.2, bgT: '#FFB9B0', bgB: '#FFCFC2', exp: 1.02, bloom: .10, th: 1.15, vig: .16, sat: 1.10, con: .12 });
const LAB = light({ sunD: [-.62, .66, .55], sunA: .15, sun: '#FFD9A0', sunK: 3.6, sky: '#FFE9C8', skyK: .66, hor: '#E8B27C', horK: .52, ambU: '#FFE2B8', ambUK: .07, ambD: '#C98A50', ambDK: .12, eC: '#FFE9C8', eCK: .40, eM: '#C9A878', eMK: .30, eF: '#6B4426', eFK: .22, eW: '#FFE9C0', eWK: 5.0, eB: '#FFD9A0', eBK: 1.2, bgT: '#55654A', bgB: '#55654A', exp: 1.20, bloom: .10, th: 1.2, vig: .18, sat: 1.10, con: .14 });
const BKL = light({ sunD: [-.55, .80, .45], sunA: .17, sun: '#FFE9D2', sunK: 3.4, sky: '#FFF2EE', skyK: .80, hor: '#FFD9CC', horK: .50, ambU: '#FFF0E8', ambUK: .10, ambD: '#FFC2A8', ambDK: .16, eC: '#FFF8F0', eCK: .50, eM: '#F2D2C6', eMK: .35, eF: '#C9987C', eFK: .25, eW: '#FFF8EE', eWK: 5.5, eB: '#FFE8E0', eBK: 1.2, bgT: '#E79A86', bgB: '#E79A86', exp: 1.0, bloom: .06, th: 1.3, vig: .16, sat: 1.12, con: .14 });
const SAD = light({ sunD: [.50, .72, .50], sunA: .14, sun: '#DCD8F2', sunK: 2.15, sky: '#A9B6EA', skyK: .48, hor: '#A79CCB', horK: .34, ambU: '#C6C6EE', ambUK: .08, ambD: '#A898C8', ambDK: .10, eC: '#C4CCF0', eCK: .32, eM: '#9FA8CC', eMK: .24, eF: '#665F88', eFK: .18, eW: '#E4E6FF', eWK: 3.4, eB: '#C4C8F0', eBK: .9, bgT: '#4F8F98', bgB: '#4F8F98', exp: 1.0, bloom: .06, th: 1.3, vig: .34, sat: 1.12, con: .16 });

async function build() {
  G = makeGfx(cv, W, H); window.G = G; G.U.uAtlas.value = atlas(); const map = mapTex(), WH5 = ['#FFFFFF', '#FFFFFF', '#FFFFFF', '#FFFFFF', '#FFFFFF'], small = { one: 1, w: .46, nu: 6, nv: 8 }, dot = () => { const b = new B(); b.add(sph(.17, 16, 12), T(0, .40, 0, 0, 0, 0, [1, .7, 1]), { c: '#FFD84A', k: K.CLAY, r: .5, x: [0, .4, 0, 0] }); return b.build(); };
  SC.stage = ST.stage(G); KD = await kid(G, 'stage'); TG = tongue(G, 'stage', { map: { value: map } });
  C5 = { 甜: FK.candy(G, 'cast'), 酸: FK.lemon(G, 'cast'), 咸: FK.salt(G, 'cast'), 苦: FK.melon(G, 'cast'), 鲜: FK.umami(G, 'cast') }; C5.鲜.bagLabel(AT.xian); PF = FK.prof1901(G, 'cast');
  SC.sugar = ST.cube(G, 'stage', 1.2); SC.chop = ST.sticks(G, 'cast'); SC.bits = ST.bits(G, 'cast', 160);
  SC.flw = ST.many(G, 'stage', ST.flowerGeo(WH5, '#FFFFFF', small), 150, { sss: [.06, .03, .025] }); SC.flk = ST.many(G, 'stage', dot(), 150);
  { const g = new THREE.Group(); G.group('stage').add(g); G.add(g, ST.flowerGeo(ST.TASTE5.map(n => FK.C[n]), '#FF97A2', { w: .49, nu: 18, nv: 28, tw: .24 }), { st: { value: new THREE.Vector4(0, 0, .34, 0) }, sss: [.10, .05, .03] }); G.add(g, ST.calyxGeo()); SC.bud = g; }
  SC.mic = ST.micro(G); SC.wipe = ST.sheet(G, 'cast', AT.pageL, AT.pageR, 4, 3, { nx: 34, ny: 14 });
  SC.bookC = ST.openBook(G, 'stage', { flips: [['old0', 'pageL'], ['old1', 'oldL0'], ['old2', 'oldL1'], ['old3', 'oldL2']] }); SC.bookG = ST.openBook(G, 'stage');
  SC.note = ST.card(G, 'stage', AT.note, 3.1, 3.45, { t: .18, c: '#7FBFD0' }); SC.x1 = FK.strand(G, 'cast', '#E8232F', .17, { cap: 1, x: [.5, 1, 0, 0], sss: [.06, .02, .02] }, 38); SC.x2 = FK.strand(G, 'cast', '#E8232F', .17, { cap: 1, x: [.5, 1, 0, 0], sss: [.06, .02, .02] }, 38);
  SC.rip = ST.sheet(G, 'cast', AT.pageR, AT.blankP, 2.95, 3.89, { nx: 40, ny: 50 }); SC.follow = ST.flag(G, 'stage', AT.follow, 1.9, .77, { H: 1.55 });
  // 1901 年的实验室：被测的人也趴着，不过留着小胡子
  SC.lamp = ST.lab(G).lamp; KD2 = await kid(G, 'lab', { hair: '#8C5E3C', skin: '#F2BF98' }); TG2 = tongue(G, 'lab', { map: { value: map } }); { const b = new B(); for (const s of [1, -1]) b.add(horn([[0, 2.00, 2.46], [s * .34, 1.93, 2.42], [s * .72, 2.00, 2.24], [s * .98, 2.24, 2.02], [s * .90, 2.36, 2.02]], u => .135 * pow(1 - u, .6) + .035, 30, 14), T(), { c: '#8C5E3C', k: K.CLAY, r: .5, x: [.4, 1, 0, 0] }); G.add(KD2.root, b.build(), { rig: KD2.rig, sss: [.03, .015, .01] }); }
  SC.lump = ST.lumpsOf(G, 'lab', 64); SC.pin = ST.pins(G, 'lab', 20); SC.fl2 = ST.many(G, 'lab', ST.flowerGeo(WH5, '#FFFFFF', small), 100, { sss: [.06, .03, .025] }); SC.fk2 = ST.many(G, 'lab', dot(), 100); SC.cup = ST.cup(G, 'lab');
  SC.f035 = ST.flag(G, 'lab', AT.g035, 1.55, .62, { H: .95 }); SC.f116 = ST.flag(G, 'lab', AT.g116, 1.55, .62, { H: .32 }); SC.f10 = ST.flag(G, 'lab', AT.g10, 1.55, .62, { H: .80 });
  SC.board = ST.board(G); SC.ax = ['gen', 'bian', 'jian', 'bian', 'gen'].map(n => ST.card(G, 'board', AT[n], 1.22, .68, { t: .09 })); SC.qm = [0, 1, 2].map(() => ST.cut(G, 'board', AT.q, 1.9, 1.9)); SC.fyou = ST.flag(G, 'board', AT.you, 1.05, .86, { H: .9 }); SC.fno1 = ST.flag(G, 'board', AT.mei, 1.42, .85, { H: .62 }); SC.fno2 = ST.flag(G, 'board', AT.mei, 1.42, .85, { H: .62 });
  SC.lib = ST.library(G, 6); SC.zone = {}; for (const n of ['甜', '咸', '酸', '苦']) SC.zone[n] = ST.slab(G, 'books', AT['z' + n], 1.879, 2.632); SC.yr = ['y1950', 'y1970', 'y1990', 'y2010'].map(n => ST.flag(G, 'books', AT[n], 1.5, .71, { H: 1.1 }));
  heap();
}

// ---- 站在舌头上 ----
const onT = (me, u, s, q = {}) => { const a = TG.at(u, s); me.show(true); me.pose({ ...q, x: a.p[0] + (q.dx || 0), y: a.p[1] - .03 + (q.y || 0), z: a.p[2] + (q.dz || 0), s: q.s ?? .86 }); return a.p; };
const allOff = () => { // 每个姿势开头先把大家都请下台，谁要上场自己再上
  for (const k in C5) C5[k].show(false); PF.show(false); SC.chop.on(false); for (const m of [SC.bits, SC.flw, SC.flk]) m.start().end(); TG.mesh.on = SC.x1.on = SC.x2.on = SC.rip.on = SC.wipe.on = false;
  SC.sugar.visible = SC.bookC.g.visible = SC.bookG.g.visible = SC.note.visible = SC.follow.visible = SC.bud.visible = false; SC.stage.cr.visible = true;
};
// 跟着拍子上下颠
const beat = (q, a = .10, ph = 0) => { const x = abs(sin(PI * (q + ph))); return { y: a * x, sy: 1 - .09 * pow(1 - x, 3) + .03 * x }; };
const camT = (q, ...ks) => ({ shx: .1, ...tr(q, ...ks) });
const dive = (A, Z, k) => { if (k <= 0) return { ...A }; if (k >= 1) return { ...Z }; const vA = A.pos.map((x, i) => x - A.tgt[i]), vZ = Z.pos.map((x, i) => x - Z.tgt[i]), dA = hypot(...vA), dZ = hypot(...vZ), d = pow(dA, 1 - k) * pow(dZ, k), w = (d - dA) / (dZ - dA), tgt = mix(A.tgt, Z.tgt, w), v = mix(vA.map(x => x / dA), vZ.map(x => x / dZ), w), l = hypot(...v); return { ...A, shy: lerp(A.shy || 0, Z.shy || 0, smooth(k)), pos: tgt.map((x, i) => x + v[i] / l * d), tgt, fov: lerp(A.fov, Z.fov, k), ap: A.ap * pow(Z.ap / A.ap, k), focus: pow(A.focus, 1 - k) * pow(Z.focus, k) }; };
// 泥点：从一个点炸开，落到地上就停住
function burst(q, n0, p0, N, o = {}) { const t = (q - n0) * BT; if (t <= 0) return; for (let i = 0; i < N; i++) { const a = rnd(i, 1) * 2 * PI, e = lerp(.35, 1.25, rnd(i, 2)), v = lerp(o.v0 ?? 4, o.v1 ?? 9, rnd(i, 3)), vx = sin(a) * cos(e) * v, vz = cos(a) * cos(e) * v, vy = sin(e) * v, fy = o.floor ?? .05, g_ = 22; let y = p0[1] + vy * t - .5 * g_ * t * t, tt = t; if (y < fy) { tt = (vy + sqrt(max(0, vy * vy + 2 * g_ * (p0[1] - fy)))) / g_; y = fy; } const s = lerp(.5, 1.5, rnd(i, 4)) * (o.s ?? 1) * min(1, t * 14) * (o.fade ? 1 - smooth(seg(q, n0 + o.fade, n0 + o.fade + .8)) : 1); if (s > .02) SC.bits.put([p0[0] + vx * tt, y, p0[2] + vz * tt], [i + tt * 6 * rnd(i, 5), i * 2 + tt * 7 * rnd(i, 6), 0], s, o.c[i % o.c.length], [0, 0, 0, i % 23]); } }

// ================= 第一场：往“管酸”的地方放粒糖 =================
const HIT = 8, IP = [-.66, .552]; // 砸下去的位置（舌面坐标）
const FP = (() => { const R = mulberry(17), p = [[.02, .70, .34, 1]]; for (let k = 0; k < 6000 && p.length < 128; k++) { const u = R() * 1.8 - .9, s = .27 + R() * .70, r = .20 + R() * .17, x = u * WMAX, z = s * TLEN; if (p.every(q => hypot(q[0] * WMAX - x, q[1] * TLEN - z) > (q[2] + r) * .78) && hypot(x - IP[0] * WMAX, z - IP[1] * TLEN) > .62) p.push([u, s, r]); } return p; })(), FC = ['#FF6F94', '#FFA9BC', '#FFE3E4', '#F2406E', '#FF8C6E'].map(hex);
const wave = q => (x, s) => { const t = q - HIT; if (t < 0 || t > 4) return 0; const r = hypot(x - IP[0] * WMAX, (s - IP[1]) * TLEN), w = 4.6 * t; return -.34 * exp(-r * r / .5) * exp(-t * 1.6) + .46 * exp(-pow((r - w) / .62, 2)) * exp(-t * .75) * smooth(t / .25) - .16 * exp(-pow((r - w + 1.0) / .7, 2)) * exp(-t * .9); };
function sceneA(q) {
  const t = q - HIT, after = t >= 0, stare = seg(q, 2.35, 2.6) * (1 - seg(q, 4.3, 4.8)), shy = after ? exp(-t * 2.6) * .16 : 0, sk = floor(q * 8);
  TG.mesh.on = true; TG.tg.set(1, 0, 0, 0); TG.tg3.set(...col(TPINK), 1); TG.clay.w = 0; TG.tg2.set(.5 + IP[0] * WMAX / (2 * WMAX), IP[1], after ? tr(t, [0, .10], [.25, .34, 'o'], [1.9, 1.15, 's']) : 0, TLEN / (2 * WMAX));
  TG.set({ dy: wave(q), wag: .05 * sin(q * PI / 2) * (after ? 0 : 1), curl: after ? 0 : .10 * max(0, sin(q * PI)) * (1 - stare) });
  // 小孩
  const ex = after ? smooth(t / .5) : 0, look = tr(q, [-1, [-4, -17]], [.6, [7, -18]], [1.6, [-7, -17]], [2.35, [0, -16]], [2.6, [0, 14], 'o'], [4.4, [0, 12]], [5.0, [-22, 16], 'o'], [6.2, [-17, -2]], [7.5, [-15, -14]], [7.72, [-14, -2], 'o'], [8, [-15, -20], 'i'], [9, [0, 6]]);
  KD.pose({ pit: -20 + 1.0 * sin(q * PI) * (after ? .4 : 1) - 5 * ex + shy * 20 * sin(q * 26), yaw: tr(q, [4.4, 0], [5.4, -5], [7.8, -4], [8.6, 0]), look, lid: tr(q, [2.3, .16], [2.6, 0, 'o'], [4.2, 0], [5, .05], [7.4, .18], [7.75, .62, 's'], [8, .75], [8.125, -.12, 'o'], [8.9, -.06], [9, .1]), low: tr(q, [7.2, 0], [7.8, 1], [8, .9], [8.2, 0, 'o']), brow: tr(q, [2.3, .1], [2.6, 1.3, 'b'], [4.3, 1], [5, .5], [7.5, .2], [8, -.2], [8.25, 1.7, 'b'], [10, 1.3]), bt: tr(q, [4.4, 0], [5.4, 14], [7.8, 22], [8.2, -6, 'o'], [9, 8]), pup: after ? 1 + .22 * ex : 1 - .12 * stare, happy: q >= 9.125 ? 1 : 0, cow: after ? 18 * sin(t * 13) * exp(-t * 1.5) : 5 * sin(q * PI), cows: after ? 1 + .55 * exp(-t * 1.1) : 1, sy: after ? land(t, .10, 12, 4) : 1 + .008 * sin(q * 2 * PI) }); KD.rig.boil(floor(q * 2) % 3 * .31);
  // 糖和筷子
  const tip = TG.at(IP[0], IP[1]).p, hov = [tip[0] + .05, 2.55, tip[2] + .1], cp = tr(q, [4.6, [-7.5, 9.2, 7.2]], [6.1, hov, 'o'], [7.1, add(hov, [0, -.12, 0])], [7.6, add(hov, [0, .55, 0]), 's'], [7.74, add(hov, [0, .58, 0])], [8, [tip[0], tip[1] + .46, tip[2]], 'i']), rot = after ? [6 * exp(-t) * sin(t * 9), 14, 5] : [4 * sin(q * 2.6), 12 + 3 * sin(q * 1.9), 4 * sin(q * 2.1 + 1)];
  SC.sugar.visible = true; SC.sugar.pose(...(after ? [tip[0], tip[1] + lerp(.46, .26, smooth(t / 3)), tip[2]] : cp), ...rot, q < 4.6 ? 0 : lerp(1, .74, smooth((t - .3) / 3))); const rel = smooth(seg(q, 7.6, 7.78)), cps = after || q > 7.74 ? add(hov, [-.2 - 5 * ei(seg(q, 7.8, 9)), .6 + 6 * ei(seg(q, 7.8, 9)), 1.2 * ei(seg(q, 7.8, 9))]) : cp; SC.chop.on(q >= 4.6 && q < 9); SC.chop.pose([cps[0] - .05, cps[1] + .05, cps[2]], [-.62, .80, .42], lerp(1.22, 1.75, rel), lerp(1.3, 2.4, rel), [.7, 0, .7]);
  // 四个守卫
  const cheer = (a, d = .9) => bump(q, a, a + d), fly = (me, u0, s0, u1, s1, dur, h, spin, z) => { const k = clamp(t / dur), p0 = TG.at(u0, s0).p, p1 = TG.at(u1, s1).p; me.show(true); me.pose({ x: lerp(p0[0], p1[0], k), y: lerp(p0[1], p1[1], k) + 4 * h * k * (1 - k), z: lerp(p0[2], p1[2], k), rz: spin * k, s: .86, ry: z || 0, eye: k < .5 ? 'wide' : 'squint', mouth: 'cry', sy: k < .12 ? 1.25 : 1.06, la: [.52, 1.15 + .15 * sin(q * 25), .1], ra: [-.52, 1.15 - .15 * sin(q * 25), .1], lf: [.28, .02 + .12 * sin(q * 22), .1], rf: [-.28, .02 - .12 * sin(q * 22), .1] }); };
  const guard = (me, u, s, i, o = {}) => { const b = beat(q, .10, i * .0), c = cheer(i * .62 - .35), st = stare > .5, sugarUp = smooth(seg(q, 5.0, 5.6)), T_ = o.T, landed = after && t >= T_; if (after && !landed) return fly(me, u, s, o.u, o.s, T_, o.h, o.sp);
    if (landed) { const l = t - T_, j = beat(q, .16 * smooth(l), o.ph || 0); return onT(me, o.u, o.s, { ry: o.ry || 0, sy: land(l, .34) * j.sy, y: j.y, eye: l < .45 ? 'squint' : o.e2 || 'arc', mouth: l < .45 ? 'wave' : 'open', la: l > .5 ? [.50, 1.02 + .14 * sin(q * PI * 2 + i), .12] : null, ra: l > .5 ? [-.50, 1.02 + .14 * sin(q * PI * 2 + i + 1), .12] : null }); }
    onT(me, u, s, { ry: (o.r0 || 0) * (1 - stare) + lerp(0, o.rs ?? 0, sugarUp), y: (b.y + .42 * c) * (1 - stare) * (1 - .6 * sugarUp), sy: st ? 1 + .10 * exp(-(q - 2.4) * 2.5) : b.sy, eye: st ? 'wide' : sugarUp > .5 ? (o.es || 'wide') : 'dot', mouth: st ? 'o' : sugarUp > .5 ? (o.ms || 'o') : c > .05 ? 'open' : o.m || 'smile', brow: st ? 'worry' : sugarUp > .5 ? o.bs : null, la: c > .05 ? [.46, .95 + .35 * c, .15] : sugarUp > .5 ? o.ls : null, ra: c > .05 && i % 2 ? [-.46, .95 + .35 * c, .15] : sugarUp > .5 ? o.rr : null, bz: sugarUp * (o.lean || 0), bx: sugarUp * (o.lx || 0) }); };
  guard(C5.甜, .70, .905, 0, { u: .66, s: .80, T: 1.5, h: 1.6, sp: -360, rs: -38, es: 'arc', ms: 'open', r0: -8, lean: -.14, ls: [.42, 1.0, .2], rr: [-.42, 1.0, .2] }); guard(C5.咸, .40, .700, 1, { u: .42, s: .70, T: 1.75, h: 2.2, sp: 360, rs: -50, r0: -6, ph: .5, lean: -.10 });
  guard(C5.苦, .62, .33, 3, { u: .30, s: .455, T: 1.25, h: 1.5, sp: 360, rs: -60, r0: -10, m: 'flat', e2: 'arc', lean: -.10 }); const pan = smooth(seg(q, 6.4, 7.6)); guard(C5.酸, -.36, .575, 2, { u: -.08, s: .60, T: 2.1, h: 3.5, sp: -720, r0: 8, rs: -34, es: pan > .75 ? 'squint' : 'wide', ms: pan > .75 ? 'cry' : 'o', bs: 'worry', lean: -.30 - .12 * pan, lx: .10 * pan, ls: [.30, 1.22, .30], rr: [-.34, 1.22, .30], e2: 'star', ph: .25 });
  // 一路开花
  SC.flw.start(); SC.flk.start(); if (after) FP.forEach(([u, s, r, bud], i) => { const a = TG.at(u, s), d = hypot((u - IP[0]) * WMAX, (s - IP[1]) * TLEN), td = .22 + d / 4.4, k = t - td; if (k <= 0 || bud) return; const o = clamp(k / .55), z = r * 1.06 * back(min(1, k / .45)) * (1 + .05 * sin(q * PI * 2 + i)), up = [a.n[2] * .8, i * 2.4, -a.n[0] * .8]; SC.flw.put(a.p, up, z, FC[i % 5], [o, sin(i * 3.1), .12, i % 31]); SC.flk.put(a.p, up, z * (o > .3 ? 1 : 0)); }); SC.flw.end(); SC.flk.end();
  burst(q, HIT, [tip[0], tip[1] + .2, tip[2]], 90, { c: ['#FFC81E', '#FF6F94', '#FFFFFF', '#FFC81E', '#F2406E'], v0: 4, v1: 10.5, s: 1.25, floor: .06, fade: 2.2 });
  // 镜头
  const sh = [shy * sin(sk * 2.3) * 1.5, shy * cos(sk * 3.1) * 1.5, 0], A0 = { pos: [0, 12.05, 18.75], tgt: [0, 2.21, 5.70], fov: 33, ap: .10, focus: 17.0 }, A1 = { pos: [-3.25, 9.57, 16.98], tgt: [-.47, 2.10, 5.83], fov: 33, ap: .09, focus: 15.2 }, A2 = { pos: [-.38, 9.14, 17.57], tgt: [.03, 2.19, 6.02], fov: 34, ap: .08, focus: 15.2 }, fp = TG.at(.02, .70).p, BS = .42 * (after ? back(seg(t, .9, 1.4)) : 0), A3 = { pos: add(fp, REL.pos.map(x => x * .42)), tgt: add(fp, REL.tgt.map(x => x * .42)), fov: 30, ap: .035, focus: 1.8 }; SC.bud.visible = BS > .01; SC.bud.position.set(...fp); SC.bud.scale.setScalar(max(.01, BS));
  const cam = camT(q, [-.4, A0], [4.4, { ...A0, pos: [0, 11.85, 18.49] }], [6.6, A1, 'q'], [8.6, A1], [10.0, A2, 's']); if (q > 10.6) Object.assign(cam, dive({ ...A2 }, A3, pow(seg(q, 10.6, 12), 1.25))); cam.pos = add(cam.pos, sh); cam.tgt = add(cam.tgt, sh);
  return { show: ['stage', 'cast'], L: DAY, cam, center: [0, 2, 3], rad: 9.5, look: { flash: t >= 0 && t < .25 ? (t < .12 ? .62 : .22) : 0, flashC: [1, .97, .93], rip: after && t < 1 ? [(G.project(tip, cam)[0]) / W, 1 - G.project(tip, cam)[1] / H, t * .9, .9 * exp(-t * 3)] : null } };
}

// ================= 第二场：每一朵都是五种颜色 =================
const REL = { pos: [0, 1.55, 4.2], tgt: [0, .52, 0] }; // 扎进花苞时，镜头和花苞的相对位置（两场一样，接得上）
const OP = [15.25, 15.5, 15.75, 16.0, 16.25];
function sceneB(q) {
  const M = SC.mic, hop = (a, d = .5) => bump(q, a, a + d), knock = [13.5, 13.875, 14.25], kn = knock.reduce((s, a) => s + (q >= a ? exp(-(q - a) * 7) * cos((q - a) * 26) : 0), 0), puff = smooth(seg(q, 14.6, 15.2)) * (1 - seg(q, 15.2, 15.5));
  M.hero.pose(OP.map(a => clamp((q - a) / .42)), { lift: tr(q, [15.2, 0], [15.6, .50, 'o'], [16.7, 1.50, 's']) + .10 * abs(sin(q * PI)) * seg(q, 17, 17.4), tilt: tr(q, [15.2, 0], [16.75, 64, 's']), ry: kn * 8, rz: 4 * sin(q * PI) * seg(q, 17, 17.6), s: lerp(1.2, 1.38, smooth(seg(q, 15.2, 16.7))) * (1 + .05 * bump(q, 16.3, 16.9)), sy: 1 + .02 * sin(q * PI) - .14 * puff + .10 * kn + .14 * hop(15.2, .7) });
  const WV = 16.875; M.set((i, d) => clamp((q - WV - d / 10.5 - .12 * rnd(i, 8)) / .55), 1 * sin(q * PI));
  // 糖和柠檬来敲门
  const up = q > 15.3, bt = beat(q, up ? .22 : .06), sx = 2.55; C5.甜.show(true);
  C5.甜.pose({ x: lerp(-1.72, -2.75, smooth(seg(q, 15.2, 16))), y: M.H(-sx, .5) + bt.y + .5 * hop(15.2, .7), z: .55, ry: 52 - 34 * smooth(seg(q, 15.6, 16.3)), s: .95, eye: up ? 'arc' : 'dot', mouth: up ? 'open' : 'smile', sy: bt.sy, la: up ? [.48, 1.1 + .1 * sin(q * 12), .15] : null, ra: up ? [-.48, 1.1 - .1 * sin(q * 12), .15] : null });
  const fk = smooth(seg(q, 13.2, 13.45)) * (1 - smooth(seg(q, 14.5, 14.8))), hit = knock.some(a => q >= a && q < a + .125), sb = smooth(seg(q, 15.25, 15.75)); C5.酸.show(true);
  C5.酸.pose({ x: lerp(tr(q, [12, 5.6], [13.1, 1.18, 'o']), 2.95, sb), y: M.H(2.2, .6) + abs(sin(q * PI * 2)) * .12 * (1 - seg(q, 12.9, 13.1)) + .75 * hop(15.25, .65) + beat(q, .22).y * seg(q, 16, 16.4), z: .75, ry: lerp(-72, -30, sb), s: .95, eye: q < 15.25 ? 'dot' : q < 16 ? 'wide' : 'star', mouth: q < 15.25 ? 'flat' : q < 16 ? 'o' : 'open', ra: fk ? [-.22, .95, hit ? .68 : .40] : sb ? [-.5, 1.12, .1] : null, la: sb ? [.5, 1.12, .1] : null, rz: -14 * bump(q, 15.25, 16) });
  // 其余三个从远处的花上蹦出来
  [['苦', 17.375, 0, [-4.6, -2.8]], ['咸', 17.75, .5, [4.5, -3.0]], ['鲜', 18.125, .25, [.9, -5.6]]].forEach(([n, a, ph, P]) => {
    const me = C5[n], k = seg(q, a, a + .7), y = M.H(...P); me.show(k > 0); if (k <= 0) return;
    me.pose({ x: P[0], y: y + .62 + 1.6 * bump(q, a, a + .8) + beat(q, .30, ph).y * seg(q, a + .8, a + 1.1), z: P[1], ry: -P[0] * 4, s: 1.35 * back(k), eye: 'arc', mouth: 'open', sy: beat(q, .1, ph).sy, la: [.5, 1.1 + .12 * sin(q * 12 + ph * 9), .12], ra: n === '鲜' ? undefined : [-.5, 1.1 - .12 * sin(q * 12 + ph * 9), .12] });
  });
  const C0 = { pos: REL.pos.map(x => x * 1.2), tgt: REL.tgt.map(x => x * 1.2), fov: 30, ap: .10, focus: 5.1 }, C1 = { pos: [0, 2.75, 7.3], tgt: [0, .92, -.1], fov: 31, ap: .12, focus: 7.1 }, C2 = { pos: [0, 5.45, 9.05], tgt: [0, 1.38, .70], fov: 31, ap: .11, focus: 9.2 };
  const cam = camT(q, [12, C0], [13.2, C1, 'o'], [15.0, { ...C1, pos: [0, 2.70, 6.9] }, 'l'], [16.6, C2, 'q'], [17.2, C2], [19.4, { pos: [.3, 7.6, 14.8], tgt: [.1, .50, -3.4], fov: 37, ap: .17, focus: 15.0 }, 's'], [20.3, { pos: [.3, 7.9, 15.4], tgt: [.1, .50, -3.6], fov: 37, ap: .17, focus: 15.4 }, 'l']);
  if (wipe(q, cam)) cam.ap = .01; return { show: ['micro', 'cast'], L: mixL(MIC, DAY, seg(q, 19.5, 20.125)), cam, center: [0, 1, -3], rad: 15, far: 40, haze: [24, 52] };
}
// 翻书转场：一张大书页滑进来盖满画面，再翻过去
function wipe(q, cam) {
  const a = 19.625, b = 20.25; if (q < a || q >= 20.875) return false; const m = SC.wipe; m.on = true;
  const B_ = G.basis(cam.pos, cam.tgt), d = 2.4, hh = Math.tan(cam.fov * PI / 360) * d, hw = hh * 1920 / 1080, cx = (cam.shx || 0) * hw, PW = hw * 2.5, PH = hh * 2.6, i = round((q - a) * 8);
  const P = (x, y, z) => cam.pos.map((o, k) => o + B_.f[k] * (d - z) + B_.r[k] * (x + cx) + B_.u[k] * y);
  if (q < b) { const off = [2.15, 1.45, .80, .28, 0][i] * hw; m.set((u, v) => P(-hw * 1.2 + off + u * PW, (v - .5) * PH, off / hw * .20 * pow(1 - u, 3))); }
  else { const th = [14, 42, 78, 118, 160][i - 5] * RAD, n = 34, X = [0], Z = [0]; for (let k = 0; k < n; k++) { const u = (k + .5) / n, an = max(0, th - .75 * sin(th) * u); X.push(X[k] + cos(an) * PW / n); Z.push(Z[k] + sin(an) * PW / n); } m.set((u, v) => { const k = round(u * n); return P(-hw * 1.2 + X[k], (v - .5) * PH, min(Z[k], d * .94)); }); }
  return true;
}

// ================= 第三场：往回翻课本，翻到 1901 =================
const norm3 = a => { const l = hypot(...a) || 1; return a.map(x => x / l); }, sub = (a, b) => a.map((x, i) => x - b[i]), mul = (a, k) => a.map(x => x * k);
const FLP = [[21.0, .5], [21.625, .5], [22.125, .5], [22.625, .5]], BK = { x: 0, y: 1.62, z: 5.15, rx: 44, s: 1.14 };
function sceneC(q) {
  const bk = SC.bookC; bk.pose(BK.x, BK.y, BK.z, BK.rx, 0, 0, BK.s, 5); let st = 0, en = 0;
  FLP.forEach(([a, d], i) => { const k = (q - a) / d; if (k >= 0) st++; if (k >= 1) en++; if (k >= 0 && k < 1) bk.flip(i, lerp(176, 4, smooth(k)), 1.1 * sin(PI * k)); else bk.flip(i, null); });
  bk.page(-1, ['pageL', 'oldL0', 'oldL1', 'oldL2', 'oldL3'][st]); bk.page(1, ['pageR', 'old0', 'old1', 'old2', 'old3'][en]);
  const last = FLP[3][0] + FLP[3][1], t = q - last, fx = FLP.reduce((s, [a, d]) => s + bump(q, a, a + d), 0), lx = FLP.reduce((s, [a, d]) => q >= a && q < a + d ? lerp(-13, 13, (q - a) / d) : s, q < 21 ? 12 : 11), sneeze = t >= 0 && t < .375;
  KD.pose({ x: 0, y: .25, z: -.2, pit: -7, yaw: lx * .25, mouth: 'o', look: [lx, t > .5 ? -20 : -23], lid: sneeze ? .95 : .10, low: sneeze ? .8 : .15, brow: sneeze ? -.4 : .5 + .5 * fx, bt: 10, pup: 1 - .06 * fx, cowx: -22 * fx, cow: 6 * sin(q * 9) * fx, sy: 1 + .012 * sin(q * 2 * PI) - (sneeze ? .03 : 0) }); KD.rig.boil(floor(q * 2) % 3 * .31);
  // 鱼羊在图上找自己
  const u = C5.鲜, look = q < 21, w = fx; u.show(true);
  u.pose({ x: 4.55, y: .05 + .10 * abs(sin(q * PI * 2)) * (look ? 1 : 0) + .22 * w, z: 5.9, ry: look ? -62 : t > .2 ? -8 : -50, s: 1.22, eye: look ? 'dot' : t > .2 ? 'line' : 'wide', mouth: look ? 'flat' : t > .2 ? 'sad' : 'o', brow: 'worry', la: t > .2 ? [.60, .98, .18] : null, ra: look ? [-.42, 1.18, .42] : t > .2 ? [-.62, .98, .18] : undefined, bz: -.22 * w, sy: 1 - .05 * (t > .2 ? 1 : 0) });
  if (t >= 0) burst(q, last, bk.at([1.5, .5, .2]), 46, { c: ['#D9BA80', '#E6CD98', '#CDB487'], v0: 2, v1: 6, s: .9, floor: .05, fade: .5 });
  // 镜头：推进 1901 那一页上画的舌头
  const pc = bk.at([1.5, .37, .89]), pn = norm3(sub(bk.at([1.5, 1.37, .89]), pc)), pu = norm3(sub(bk.at([1.5, .37, -.11]), pc)), D1 = 4.45, end = { shx: .1, pos: add(pc, add(mul(pn, D1 * .992), mul(pu, -D1 * .12))), tgt: pc, fov: 30, ap: .03, focus: D1 };
  SC.stage.cr.visible = false; const c0 = { shx: .1, shy: -.30, pos: [0, 9.6, 17.6], tgt: [0, 2.52, 3.3], fov: 30, ap: .10, focus: 14.4 }, c1 = { ...c0, pos: [0, 9.2, 16.6], tgt: [0, 2.50, 3.4], focus: 13.4 }, cam = q < 23.25 ? camT(q, [20.2, c0], [23.25, c1, 'l']) : dive(c1, end, smooth(seg(q, 23.25, 24.375))); if (wipe(q, cam)) cam.ap = .01;
  return { show: ['stage', 'cast'], L: DAY, cam, center: [0, 2, 3.4], rad: 9.5 };
}

// ================= 第四场：1901 年的实验室 =================
// 沿着舌头边走一圈：w 0..1 从右边舌根，绕过舌尖，到左边舌根
const edge = w => { if (w < .4) return [.82, lerp(.30, .80, w / .4)]; if (w > .6) return [-.82, lerp(.80, .30, (w - .6) / .4)]; const a = (w - .4) / .2 * PI; return [.82 * cos(a), .80 + .135 * sin(a)]; };
const NP = 15, PT = k => 25.0 + k * .375, TIP = [0, .925], ROOT = [-.10, .355], PCOL = ['#E8334F', '#FFC81E', '#4FB3E8', '#4E9E4C'], LU = .60;
// 最后那一堆糖：一层一层码成一座小山（10 克 ÷ 0.35 克 ≈ 29 块），先把每一块落在哪儿算好
const HEAP = [], HT = 44, HZ = 4.35; // 糖堆砸实的那一拍；山的中心
function heap() {
  const R = mulberry(31), top = (x, z) => abs(x) > 2.0 ? 0 : TG2.at(x / WMAX, .60 + (z - 4.60) / 6.5).p[1], put = (x, z, lay, t, ti) => HEAP.push({ p: [x, top(x, z) + LU * (.47 + .95 * lay), z], r: [(R() - .5) * ti, R() * 3.1, (R() - .5) * ti], t, k: R() });
  const ring = (n, r, ph, lay, t0, t1) => { for (let i = 0; i < n; i++) { const a = ph + i / n * 2 * PI + (R() - .5) * .12, rr = r * (1 + (R() - .5) * .10); put(sin(a) * rr * 1.04, HZ + cos(a) * rr * 1.08, lay, lerp(t0, t1, (i + .5 * R()) / n), lay ? .34 : .14); } };
  ring(1, 0, 0, 0, 42.95, 42.96); ring(6, .68, .2, 0, 43.0, 43.25); ring(7, 1.34, .55, 0, 43.2, 43.55); put(-2.75, 5.35, 0, 43.5, .1); put(2.72, 3.85, 0, 43.62, .1); // 两块滚到了桌上
  ring(3, .40, .5, 1, 43.5, 43.62); ring(6, 1.02, 0, 1, 43.55, 43.8); ring(3, .40, 1.5, 2, 43.75, 43.88); put(.04, HZ, 3, HT, .2); HEAP[HEAP.length - 1].top = 1;
}
function labKid(q, o = {}) {
  KD2.pose({ pit: -20 + (o.pit || 0), yaw: o.yaw || 0, look: o.look || [0, -18], lid: o.lid ?? .12, low: o.low || 0, brow: o.brow || 0, bt: o.bt || 0, pup: o.pup ?? 1, happy: o.happy ? 1 : 0, sy: o.sy ?? 1 + .008 * sin(q * 2 * PI), cow: o.cow ?? 5 * sin(q * PI), cows: o.cows ?? 1 }); KD2.rig.boil(floor(q * 2) % 3 * .31);
}
// 尝到甜的地方，冒一朵小粉花
function popF(list, q) {
  SC.fl2.start(); SC.fk2.start(); list.forEach(([u, s, r, t0], i) => { const k = (q - t0) / .55; if (k <= 0) return; const a = TG2.at(u, s), z = r * back(min(1, k / .8)), rot = [a.n[2] * .8, i * 2.4, -a.n[0] * .8], o = clamp(k); SC.fl2.put(a.p, rot, z, FC[i % 5], [o, sin(i * 3.1), .12, i % 31]); SC.fk2.put(a.p, rot, z * (o > .3 ? 1 : 0)); }); SC.fl2.end(); SC.fk2.end();
}
const SWEET = (() => { const R = mulberry(23), p = []; for (let k = 0; k < 4000 && p.length < 74; k++) { const u = R() * 1.8 - .9, s = .25 + R() * .72, r = .24 + R() * .16; if (p.every(q => hypot((q[0] - u) * WMAX, (q[1] - s) * TLEN) > (q[2] + r) * .8)) p.push([u, s, r, 44.25 + 1.5 * hypot(u * WMAX, (s - .6) * TLEN) / 3 + .2 * R()]); } return p; })();
// 插旗子：从上面掉下来，插住以后晃几下
const plant = (f, q, t0, p, ry, s, off = 999, h = 2.2) => { const k = seg(q, t0, t0 + .30), z = q >= off ? 1 - seg(q, off, off + .25) : 1; f.pose(p[0], p[1] + h * pow(1 - k, 2), p[2], ry, k > 0 ? s * z : 0, 10 * sin((q - t0) * 11) * exp(-(q - t0) * 3.2)); };
function sceneD(q) {
  TG2.mesh.on = true; TG2.tg.set(0, 0, 0, 0); const lumps = SC.lump; lumps.start(); SC.pin.start(); let cam; const pts = [{ p: SC.lamp, k: 5.5 * (1 + .05 * sin(q * 5)), c: '#FFB45A', r: 14 }];
  const ht = q - HT, imp = ht >= 0 ? exp(-ht * 2.6) : 0;
  TG2.set({ dy: ht >= 0 ? (x, s) => -.22 * exp(-(x * x + pow((s - .6) * TLEN, 2)) / 2.6) * smooth(ht / .2) + .30 * exp(-ht * 1.6) * sin(ht * 9 - hypot(x, (s - .6) * TLEN) * 1.6) * smooth(ht / .2) : null, wag: .04 * sin(q * PI / 2) });
  const V1 = { pos: [12.58, 6.5, 12.84], tgt: [1.89, 1.49, 4.18], fov: 26, ap: .10, focus: 15.6 }, VL = { pos: [-5.0, 10.0, 17.4], tgt: [-.25, 1.55, 4.9], fov: 31, ap: .11, focus: 15.2 };
  // 大头针：刷一下，插一根
  for (let k = 0; k < NP; k++) { const t = q - PT(k) - .18; if (t < 0) break; const [u, s] = edge((k + .5) / NP), a = TG2.at(u, s), z = min(1, .5 + t * 4) * (t < .13 ? 1.25 : 1), out = [a.n[2] * .55 + .10, 0, -a.n[0] * .55 - u * .22]; SC.pin.put([a.p[0], a.p[1] - .10 + .7 * pow(1 - clamp(t / .13), 2), a.p[2]], out, 1.08 * z, PCOL[k % 4], [0, 0, 0, k]); }
  if (q < 30.5) {
    const w = clamp((q - 24.75) / (PT(NP - 1) + .3 - 24.75)), i = clamp(floor((q - 25.0) / .375), 0, NP - 1), f = (q - PT(i)) / .375, [u, s] = edge(w), [u1, s1] = edge(min(1, w + .02)), p = TG2.at(u * .80, s * .985).p, p1 = TG2.at(u1 * .80, s1 * .985).p, dab = f >= 0 && f < .5 ? 1 : 0, walk = q * PI * 5.33, ang = atan2(p1[0] - p[0], p1[2] - p[2]) / RAD; PF.show(true);
    const face = ang * .55, od = norm3([u * WMAX, 0, (s - .6) * TLEN * .6]), ry = face * RAD, side = od[0] * cos(ry) - od[2] * sin(ry), fwd = od[0] * sin(ry) + od[2] * cos(ry);
    PF.pose({ x: p[0], y: p[1] - .03 + .07 * abs(sin(walk)), z: p[2], ry: face, s: 1.12, eye: 'dot', mouth: dab ? 'o' : 'smile', rz: 3 * sin(walk), ra: [clamp(side * .75, -.8, .55), dab ? .72 : 1.02, .34 + max(0, fwd) * .42], la: [.46, .95, .30], bru: [dab ? -8 : -34, 0, 24], lf: [.17, .10 * max(0, sin(walk)), .10 * cos(walk)], rf: [-.17, .10 * max(0, -sin(walk)), -.10 * cos(walk)], bx: .10 });
    labKid(q, { look: [clamp(p[0] * 7, -20, 20), -12 - p[2] * 1.5], brow: .4 + .3 * sin(q * 2), bt: 10, lid: .08, yaw: p[0] * 1.2 });
    const c0 = { pos: [0, 17.6, 8.4], tgt: [0, .3, 4.72], fov: 30, ap: .05, focus: 17.4 }; cam = camT(q, [24.5, c0], [24.9, c0], [26.6, { pos: [5.2, 10.6, 17.2], tgt: [.25, 1.55, 4.9], fov: 31, ap: .11, focus: 15.4 }, 's'], [30.25, VL, 's'], [31.0, V1, 's']); popF([], q); SC.cup.visible = false;
  } else {
    const Cc = q >= 41, tp = TG2.at(...TIP).p, rp = TG2.at(...ROOT).p;
    // 舌尖一块就够；舌根要三块多
    const put = (t0, p, ry, sc = 1) => { const k = (q - t0) / .30; if (k < 0) return; const sy = k >= 1 ? land(q - t0 - .30, .16, 12, 6) : 1.08; lumps.put(k < 1 ? [p[0], p[1] + 5 * (1 - k * k), p[2]] : p, [0, ry, 0], [LU * sc, LU * sc * sy, LU * sc], null, [0, 0, 0, t0 % 7]); };
    if (q < 43) { put(31.2, [tp[0], tp[1] + LU * .46, tp[2] - .1], .35); put(36.2, [rp[0] - .34, rp[1] + LU * .47, rp[2] + .05], .2); put(36.95, [rp[0] + .34, rp[1] + LU * .47, rp[2] - .02], -.25); put(37.7, [rp[0] + .02, rp[1] + LU * 1.46, rp[2] + .02], .6); put(38.45, [rp[0] + .04, rp[1] + LU * 2.12, rp[2] + .02], .1, .62); }
    const ok1 = q >= 31.95 && q < 35.4, ok2 = q >= 39.2 && q < 41.2, tri = [36.5, 37.25, 38.0].some(a => q >= a && q < a + .6), t1 = ok1 ? 31.95 : 39.2;
    labKid(q, Cc ? (ht >= 0 ? { happy: ht > .125, pit: -6 * smooth(ht / .4) + imp * 5 * sin(q * 30), brow: 1.7, look: [0, -10], lid: -.1, pup: 1.15, cow: 18 * sin(ht * 13) * exp(-ht * 1.3), cows: 1 + .5 * exp(-ht), sy: land(ht, .09, 12, 4) } : { look: tr(q, [41, [-12, -12]], [41.8, [-26, -4], 'o'], [42.4, [-26, -2]], [43.1, [-20, 14], 's'], [44, [0, -18]]), lid: -.05, brow: 1.1, bt: 14, pup: .88 })
      : ok1 || ok2 ? { happy: 1, brow: 1.3, pit: -3 * sin(PI * seg(q, t1, t1 + .65)), cow: 14 * sin(q * 9) * exp(-(q - t1) * 1.5) } : q < 31.95 ? { look: [4, -22], lid: .1, brow: .5 } : { look: [2, -30], lid: tri ? .42 : .15, brow: tri ? -.15 : .6, bt: tri ? -6 : 12, low: .3 });
    const fr = TG2.at(.80, .275).p; plant(SC.f035, q, 32.0, [tp[0] - .78, tp[1] - .12, tp[2] - .22], 46, 1.12, 41.7); plant(SC.f116, q, 39.0, [fr[0] + .16, fr[1] - .10, fr[2] - .20], 48, 1.12, 41.7);
    // 先生：在中间指来指去，最后被糖埋住，再从旁边钻出来
    const mp = TG2.at(.06, .655).p, bur = smooth(seg(q, 43.0, 43.8)), popH = back(seg(q, 44.9, 45.4)), up = q >= 44.5; PF.show(true);
    if (!Cc) { const b = beat(q, .05), hp = smooth(seg(q, 30.4, 31.0)), E1 = edge(1), m0 = mix(TG2.at(E1[0] * .80, E1[1] * .985).p, mp, hp), pt = smooth(seg(q, 30.9, 31.3)) * (1 - smooth(seg(q, 35.3, 35.6))), pr = smooth(seg(q, 35.8, 36.2)); PF.pose({ x: m0[0], y: m0[1] - .03 + b.y * hp + .55 * sin(PI * hp), z: m0[2], ry: lerp(lerp(60 * hp, 16, pt), 84, pr), s: 1.12, eye: ok1 || ok2 ? 'arc' : tri ? 'line' : 'dot', mouth: ok1 || ok2 ? 'open' : tri ? 'flat' : 'smile', sy: b.sy, ra: pt ? [-.62, 1.10, .50] : [-.46, .95, .30], la: pr ? [.66, 1.46 + .05 * sin(q * 6), .42] : [.46, .92, .28], bru: pt ? [-62, -30, 10] : [-30, 0, 22] }); }
    else { const sc = q < 43 ? smooth(seg(q, 41.4, 41.8)) : 1, m2 = TG2.at(-.66, .735).p, o = up ? m2 : mp, wv = 6 * sin(q * 5); PF.pose({ x: o[0], y: up ? o[1] + .12 - 2.6 * (1 - popH) : o[1] - .03 - 1.5 * bur, z: o[2], ry: up ? 10 : lerp(40, -20, smooth(seg(q, 41, 41.5))), s: 1.12, eye: up ? (popH > .5 ? 'shut' : 'squint') : 'wide', mouth: up ? 'wave' : sc > .5 ? 'o' : 'smile', brow: 'worry', la: [.50, up ? 1.25 : 1.0 + .5 * sc, .20], ra: [-.50, up ? 1.95 : 1.0 + .6 * sc, .18], bru: [up ? 178 : -30, 0, up ? -8 + wv : 22], sy: up ? land(q - 45.2, .12) : 1, rz: up ? popH * wv * .8 : 0 }); }
    // 一杯可乐倒下来
    const cu = SC.cup; cu.visible = Cc && q < 45.3; if (Cc) {
      const k = tr(q, [41.0, 0], [41.7, 1, 'b']), li = smooth(seg(q, 42.2, 43.0)), ti = tr(q, [42.2, 0], [43.0, 78, 's'], [43.9, 106, 's'], [44.2, 108], [45.1, 60, 's']), aw = ei(seg(q, 44.3, 45.2)); cu.position.set(lerp(-13, -4.75, k) - 8 * aw, lerp(.95, 4.45, li) + .10 * sin(q * 5) + 3 * aw, 4.6); cu.rotation.set(0, 14 * RAD, -ti * RAD + .05 * sin(q * 31) * bump(q, 42.6, 44.4)); cu.scale.setScalar(1.12); cu.updateMatrixWorld(true);
      const mouth = new THREE.Vector3(0, 2.9, 0).applyMatrix4(cu.matrixWorld), hp = ht >= 0 ? .16 * exp(-ht * 3.2) * abs(sin(ht * 10)) : 0;
      for (const h of HEAP) { const D_ = h.top ? .9 : .62, k2 = (q - h.t + D_) / D_; if (k2 <= 0) continue; const v = clamp(k2), st = h.top ? [-.6, 9.5, HZ] : [mouth.x - .1 + (h.k - .5) * .7, mouth.y + (h.k * 3 % 1 - .5) * .9, mouth.z + (h.k * 7 % 1 - .5) * 1.1], p = k2 >= 1 ? [h.p[0], h.p[1] + hp * (h.p[1] > 1.2 ? 1.4 : .8), h.p[2]] : [lerp(st[0], h.p[0], v), lerp(st[1], h.p[1], v * v) + (h.top ? 0 : .8 * v * (1 - v)), lerp(st[2], h.p[2], v)], sp = (1 - v) * 7; lumps.put(p, [h.r[0] + sp * h.k, h.r[1] + sp, h.r[2] + sp * .7], [LU, LU * (k2 >= 1 ? land((q - h.t) * 1.2, .12, 14, 6) : 1), LU], null, [0, 0, 0, h.k * 17]); }
    }
    plant(SC.f10, q, 44.75, [1.72, .45, 5.15], 12, 1.62);
    popF(Cc ? (ht > 0 ? SWEET : []) : [[.30, .90, .30, 31.95], [-.30, .93, .26, 32.1], [.14, .985, .22, 32.2], ...(q > 38 ? [[.50, .32, .30, 39.2], [-.55, .35, .28, 39.35], [.02, .43, .30, 39.5]] : [])], q);
    if (ht >= 0) burst(q, HT, [0, 1.4, HZ + .3], 60, { c: ['#FFFFFF', '#FFF3E0', '#F7E6D0'], v0: 3, v1: 8, s: .75, floor: .05, fade: 1.4 });
    const CK = { pos: [2.69, 6.86, 18.01], tgt: [-.17, 2.07, 6.51], fov: 33, ap: .09, focus: 14.2 }, bh = PF.at([-.50, 2.45, .18]);
    cam = camT(q, [30.25, VL], [31.0, V1, 's'], [35.5, { ...V1, pos: [12.25, 6.4, 13.2] }, 'l'], [36.4, { ...V1, pos: [12.4, 6.45, 13.0] }, 's'], [40.8, { ...V1, pos: [12.0, 6.6, 12.7] }, 'l'], [41.9, CK, 's'], [47.2, { ...CK, pos: [2.2, 6.7, 17.6] }, 'l'], [49.2, { pos: add(bh, [1.15, .22, 3.85]), tgt: add(bh, [0, -.32, 0]), fov: 30, ap: .06, focus: 4.1 }, 'i']); cam.pos = add(cam.pos, [imp * .12 * sin(q * 19), imp * .12 * cos(q * 23), 0]);
  }
  lumps.end(); SC.pin.end(); return { show: ['lab', 'cast'], L: LAB, cam, pts, center: [0, 2, 3], rad: 10, look: { flash: ht >= 0 && ht < .125 ? .15 : 0, flashC: [1, .96, .88] } };
}

// ================= 第五场：没标数字的曲线 =================
function sceneE(q) {
  const bd = SC.board, dr = tr(q, [49.2, .02], [49.5, .04], [51.6, 1, 's']), A = tr(q, [54.75, .85], [55.0, .78], [55.75, 4.55, 'q'], [56.0, 4.25]) + (q > 55.75 ? .22 * exp(-(q - 55.75) * 2.2) * sin((q - 55.75) * 14) : 0), k = tr(q, [54.9, 0], [55.75, 1, 's']), wb = q > 55.75 ? 2.2 * exp(-(q - 55.75) * 2) * sin((q - 55.75) * 12) : 0;
  bd.draw(max(.02, dr), A, k); const pk = [bd.X(.5), bd.Y(.5, A, k), .16];
  // 尺子上没有数
  const bq = q >= 52.0; bd.ruler.rotation.z = (bq ? 7 * exp(-(q - 52) * 2.2) * sin((q - 52) * 12) : 0) * RAD;
  SC.qm.forEach((c, i) => { const t0 = 52 + i * .25; c.pose(-3.62, [6.95, 5.51, 4.07][i] + .06 * sin(q * 3 + i * 2), .16, 0, 0, 9 * sin(q * 2.4 + i * 1.7), .80 * (q < t0 ? 0 : q < 54.6 ? back(seg(q, t0, t0 + .35)) : 1 - seg(q, 54.6, 54.85))); });
  // 横轴上的牌子
  SC.ax.forEach((c, i) => { const t0 = 51 + i * .1875, z = back(seg(q, t0, t0 + .3)); c.pose(bd.X([.035, .27, .5, .73, .965][i]), 1.28, .20, 0, 0, i % 2 ? 2 : -2, z * .88); });
  // 先生举着刷子，沿着画
  const pen = [bd.X(dr), bd.Y(dr, A, k), .16], walking = q < 51.6, px = walking ? pen[0] + .62 : tr(q, [51.6, bd.X(1) + .62], [52.5, 6.05, 's']), sg = q >= 52.2 && q < 54.4, up = q >= 54.6, wk = q * PI * 4, s = 1.42; PF.show(true);
  PF.pose({ x: px, y: .02 + (walking ? .06 * abs(sin(wk)) : 0), z: 1.35, ry: walking ? -24 : sg ? -18 : -30, s, eye: up ? 'wide' : sg ? 'line' : 'dot', mouth: up ? 'o' : sg ? 'wave' : 'smile', brow: sg ? 'worry' : null, ra: walking ? [-.50, clamp((pen[1] - .55) / s, 1.0, 1.9), .10] : up ? [-.52, 1.62, .2] : sg ? [-.66, 1.22, .25] : null, la: sg ? [.66, 1.22, .25] : up ? [.52, 1.62, .2] : null, bru: walking ? [150, 0, 8] : up ? [165, 0, 10] : [-30, 0, 24], lf: walking ? [.17, .08 * max(0, sin(wk)), .10 * cos(wk)] : null, rf: walking ? [-.17, .08 * max(0, -sin(wk)), -.10 * cos(wk)] : null, bx: up ? -.14 : 0, rz: walking ? 2 * sin(wk) : 0 });
  // 筷子夹住最高点，往上一拽
  const cs = q >= 53.9 && q < 57.2; SC.chop.on(cs); if (cs) { const yy = q < 54.75 ? tr(q, [53.9, 12], [54.75, pk[1] + .05, 'o']) : q < 56.1 ? pk[1] + .05 : pk[1] + .05 + 7 * ei(seg(q, 56.1, 57.1)), gp = tr(q, [54.5, .95], [54.75, .24, 's'], [55.95, .24], [56.1, .9, 'o']); SC.chop.pose([pk[0], yy, .30], [.30, .93, .22], gp, gp + 1.1, [1, 0, 0]); }
  // 山顶上是“有”，山脚下是“没有”
  const c = C5.甜, t1 = 56.5, kk = seg(q, t1, t1 + .45), tf = q - 58.9, fall = tf >= 0; c.show(q >= t1 && q < 59.4);
  if (q >= t1) { const jy = pk[1] - .02, j = beat(q, .10); c.pose({ x: lerp(3.2, pk[0] - .02, kk), y: lerp(9.6, jy, kk * kk) + (kk >= 1 && !fall ? j.y : 0) - (fall ? 26 * tf * tf - 2.6 * tf : 0), z: .42 + (fall ? 1.6 * tf : 0), s: .92, ry: 6, eye: fall || kk < 1 ? 'wide' : 'arc', mouth: 'open', sy: kk >= 1 ? land(q - t1 - .45, .30) * j.sy : 1.1, la: [.50, 1.05, .12], ra: fall ? [-.5, 1.15, .1] : [-.46, .98, .20], rz: fall ? 220 * tf : 0 }); }
  plant(SC.fyou, q, 57.0, [pk[0] + 1.42, pk[1] - 1.15, .34], 0, 1.15); plant(SC.fno1, q, 57.1, [bd.X(.11), bd.Y(.11, A, k) + .02, .36], 0, .95); plant(SC.fno2, q, 57.1, [bd.X(.89), bd.Y(.89, A, k) + .02, .36], 0, .95);
  [['酸', .235, 1], ['咸', .765, -1]].forEach(([n, u, sd], i) => { const a = 56.95, me = C5[n], z = seg(q, a, a + .4); me.show(z > 0); if (z > 0) me.pose({ x: bd.X(u), y: bd.Y(u, A, k) + .08 + 2.4 * pow(1 - z, 2), z: .46, ry: sd * 24, s: .80, eye: 'dot', mouth: 'sad', brow: 'worry', bx: -.10, sy: land(q - a - .4, .2), la: [.36, .52, .12], ra: [-.36, .52, .12] }); });
  const bp = [pen[0], pen[1] + .25, .3], c0 = { pos: [bp[0] + 2.0, bp[1] + .15, 6.2], tgt: [bp[0] + .1, bp[1] - .50, 0], fov: 30, ap: .07, focus: 6.3 }, c1 = { pos: [.6, 5.2, 19.3], tgt: [0, 3.92, 0], fov: 33, ap: .10, focus: 19.2 };
  const cam = camT(q, [49.2, c0], [49.6, c0], [51.2, c1, 's'], [54.7, { ...c1, pos: [.2, 5.0, 18.9] }, 'l'], [55.75, { ...c1, pos: [-.6, 4.3, 19.3] }, 'q'], [58.9, { ...c1, pos: [-1.0, 4.2, 18.9] }, 'l'], [59.4, { ...c1, pos: [-.5, 2.6, 17.6], tgt: [0, .6, 0] }, 'i']); cam.roll = wb * .004;
  return { show: ['board', 'cast'], L: LAB, cam, center: [0, 4, 0], rad: 9.5, pts: [{ p: [-7, 6, 5], k: 3.5, c: '#FFB45A', r: 16 }] };
}

// ================= 第六场：画成地盘，一本抄一本 =================
const ZN = [['甜', 60.0], ['咸', 60.75], ['酸', 61.5], ['苦', 62.25]], SP = 3.62, LD = [65.0, 65.875, 66.5, 67.0, 67.375], SPOT = { 甜: [-.40, 1.02], 咸: [.66, .74], 酸: [-.66, .12], 苦: [.46, -.78] };
function sceneF(q) {
  const L = SC.lib, bx = i => i * SP; L.list.forEach((b, i) => { const a = LD[i], d = i < 2 ? .55 : .40, k = i < 5 ? tr(q, [a - d, 0], [a, 1, 'i'], [a + .16, 1], [a + .16 + d * .8, 0, 's']) : 0; b.g.position.set(bx(i) + L.BW / 2, 0, 0); b.g.rotation.set(0, 0, -k * PI * .985); b.printed(i === 0 ? q < 64.25 : q >= LD[i - 1]); }); // 第一本：地盘盖上去以后换成印好的封面
  // 四块地盘砸下来，上面各骑着一个守卫
  ZN.forEach(([n, t0], i) => {
    const t = q - t0, k = clamp((q - t0 + .55) / .55), y = L.TH + .045 + 7.5 * (1 - k * k), zs = SC.zone[n], on = k > 0 && q < 64.25, lv = clamp((q - 64.0 - i * .07) / .5), me = C5[n], [sx, sz] = SPOT[n]; zs.pose(0, y, .366, 0, (1 - k) * 34, (1 - k) * (i % 2 ? 24 : -24), on ? 1 : 0, t >= 0 ? land(t, .34, 12, 6) : 1); me.show(k > 0 && lv < 1); if (k <= 0 || lv >= 1) return;
    const b = beat(q, .07), gd = t > .3; me.pose({ x: sx - 5.5 * lv, y: y + .09 + (t >= 0 ? b.y * seg(q, t0 + .3, t0 + .6) : 0) + 9 * lv * (1 - lv) - 1.2 * lv, z: .366 + sz * .92 + 1.2 * lv, rz: 300 * lv, ry: sx * -10, s: .50, eye: t < 0 ? 'wide' : gd ? 'line' : 'squint', mouth: t < 0 ? 'open' : 'flat', brow: gd ? 'angry' : null, sy: t >= 0 ? land(t, .32) * b.sy : 1.1, la: t < 0 ? [.5, 1.15, .1] : [.42, .66, .16], ra: t < 0 ? [-.5, 1.15, .1] : [-.42, .66, .16] });
    if (t >= 0) burst(q, t0, [sx, L.TH + .1, .366 + sz * .9], 16, { c: [FK.C[n], '#FFF6E2'], v0: 2, v1: 5, s: .7, floor: .05, fade: .6 });
  });
  // 年份牌子
  SC.yr.forEach((f, i) => plant(f, q, LD[i] + .05, [bx(i + 1), -.2, -3.0], 0, 1.5, 999, 1.6)); LD.forEach((a, i) => { if (q >= a && q < a + 1.2) burst(q, a, [bx(i + 1), L.TH + .05, 1.4], 12, { c: ['#FFF6E2', '#E9DDBF'], v0: 2, v1: 5, s: .6, floor: .05, fade: .3 }); });
  // 镜头跟着往右跑；最后一本跳起来，糊到镜头上
  const z5 = q - 67.875, cx = tr(q, [64.1, 0], [65.0, bx(1) * .55, 's'], [65.875, bx(2) - .6, 's'], [66.5, bx(3) - .6, 's'], [67.0, bx(4) - .5, 's'], [67.6, bx(5), 's']), cam = camT(q, [59.4, { pos: [0, 7.35, 1.75], tgt: [0, 1.06, -2.48], fov: 31, ap: .05, focus: 7.9 }], [60.05, { pos: [0, 7.28, 5.09], tgt: [0, 1.07, .92], fov: 31, ap: .05, focus: 7.8 }, 'o'], [63.4, { pos: [0, 6.9, 4.81], tgt: [0, 1.10, .91], fov: 31, ap: .05, focus: 7.4 }, 'l'], [64.6, { pos: [0, 7.2, 11.6], tgt: [0, .75, -.6], fov: 33, ap: .10, focus: 13.2 }, 's'], [69, { pos: [0, 7.0, 11.4], tgt: [0, .75, -.6], fov: 33, ap: .10, focus: 13.0 }]);
  const hits = [...ZN.map(z => z[1]), ...LD].reduce((s, a) => s + (q >= a ? exp(-(q - a) * 7) : 0), 0) * .05; cam.pos = add(cam.pos, [cx, hits * sin(q * 40), 0]); cam.tgt = add(cam.tgt, [cx, 0, 0]);
  if (z5 >= 0) { const k = clamp(z5), b = G.basis(cam.pos, cam.tgt), hh = Math.tan(cam.fov * PI / 360), dd = lerp(13, 2.6, ei(k) * .4 + k * .6), cxx = cam.shx * hh * 16 / 9 * dd, p1 = add(cam.pos, b.f.map((f, j) => f * dd + b.r[j] * cxx)), kk = smooth(k), c = mix([bx(5), L.TH / 2, 0], p1, kk); cam.focus = hypot(...sub(c, cam.pos)); cam.ap = lerp(.10, .02, kk); const pit = lerp(0, 90 - Math.asin(-b.f[1]) / RAD, kk), b5 = L.list[5]; b5.g.position.set(c[0] + L.BW / 2, c[1] - L.TH / 2 + 1.1 * sin(PI * k) * (1 - k), c[2]); b5.g.rotation.set(pit * RAD, 0, 0); }
  return { show: ['books', 'cast'], L: BKL, cam, center: [cx, 1, 0], rad: 9.5 };
}

// ================= 第七、八场：学生以为自己错了 → 是图错了 =================
const XT = [74.0, 74.5], VT = 78.5, OUT = 80.5, RIP = 84.125, BKP = { x: -4.55, y: .75, z: 4.3, rx: 24, ry: 14, s: .84 }, NT = { x: 4.35, y: .75, z: 4.35, rx: 24, ry: -14, rz: -3 };
const SEAT = [['鲜', .02, .46, 81.0], ['甜', -.60, .53, 81.5], ['苦', .33, .85, 82.0], ['咸', -.44, .83, 82.5], ['酸', .64, .56, 83.0]]; // 谁、站哪儿、第几拍落下：故意不按老地图站
const TC = ['甜', '酸', '苦', '咸', '鲜'].map(n => hex(FK.C[n]).map(x => lerp(x, 1, .16)));
function sceneG(q) {
  const sad = smooth(seg(q, 72.7, 73.6)) * (1 - smooth(seg(q, 77.375, 78.25))), L = mixL(DAY, SAD, sad), bk = SC.bookG;
  SC.stage.cr.visible = false; const cam0 = { pos: [0, 9.2, 17.4], tgt: [0, 2.15, 4.0], fov: 31, ap: .09, focus: 15.0 };
  // 课本从镜头前落回桌上
  { let bp = [BKP.x, BKP.y, BKP.z], rx = BKP.rx, ry = BKP.ry; if (q < 69.75) { const b = G.basis(cam0.pos, cam0.tgt), k = seg(q, 69, 69.75), kk = k * k * (1.6 - .6 * k); const R0 = 90 - Math.asin(-b.f[1]) / RAD, hh = Math.tan(cam0.fov * PI / 360), d0 = 2.22, M0 = add(cam0.pos, add(mul(b.f, d0), add(mul(b.r, .1 * hh * 16 / 9 * d0), mul(b.u, -.327)))); bk.pose(0, 0, 0, R0, 0, 0, BKP.s, 5, 1); const of = bk.at([1.5 * cos(5 * RAD), .37 + 1.5 * sin(5 * RAD), .08]); bp = mix(sub(M0, of), bp, kk); rx = lerp(R0, rx, kk); ry = lerp(0, ry, kk); } // 第一帧右页的地图正好盖住上一场封面上的地图
    bk.pose(...bp, rx, ry, 0, BKP.s, 5, 1); bk.page(-1, 'pageL'); bk.page(1, q >= RIP + .25 ? 'blankP' : 'pageR'); }
  // 本子
  const nk = seg(q, 70.0, 70.4); SC.note.pose(NT.x, NT.y + 3 * pow(1 - nk, 2), NT.z, NT.rx - 90, NT.ry, NT.rz, nk > 0 ? 1 : 0); SC.note.updateMatrixWorld(true);
  // 红叉 → 对勾
  const onN = p => new THREE.Vector3(...p).applyMatrix4(SC.note.matrixWorld).toArray(), a = 1.15, s1 = seg(q, XT[0] - .25, XT[0]), s2 = seg(q, XT[1] - .25, XT[1]), vk = smooth(seg(q, VT, VT + .5)), fl = seg(q, 77.75, 78.375), X1 = SC.x1, X2 = SC.x2; X1.on = q >= XT[0] - .25 && q < 78.375; X2.on = q >= XT[1] - .25;
  if (X1.on) { const li = 5 * pow(1 - s1, 2) + 6 * ei(fl), dx = 5 * ei(fl); X1.put([[-a + dx, a, .16 + li], [-a * .33 + dx, a * .35, .20 + li], [a * .33 + dx, -a * .35, .20 + li], [a + dx, -a, .16 + li]].map(onN), .17); }
  if (X2.on) { const li = 5 * pow(1 - s2, 2), P0 = [[a, a], [a * .33, a * .33], [-a * .33, -a * .33], [-a, -a]], P1 = [[a * 1.1, a * 1.05], [a * .35, 0], [-a * .30, -a * .85], [-a, -a * .05]], tj = q - VT - .5, j = tj >= 0 ? 1 + .18 * exp(-tj * 4) * cos(tj * 14) : 1; X2.put(P0.map((p, i) => onN([lerp(p[0], P1[i][0], vk) * j, lerp(p[1], P1[i][1], vk) * j, .18 + li + .5 * sin(PI * vk) * (i === 3 ? 1 : .2)])), .17); X2.tint(vk >= .5 ? '#3FA34D' : '#E8232F'); }
  const thw = XT.reduce((s, b) => s + (q >= b ? exp(-(q - b) * 6) : 0), 0);
  // 小孩：左看看课本，右看看本子
  const cmp = tr(q, [70.5, [-24, -20]], [70.85, [24, -20], 'o'], [71.3, [24, -20]], [71.65, [-24, -20], 'o'], [72.0, [-24, -20]], [72.35, [24, -20], 'o'], [73.2, [22, -22]], [75.4, [18, -24]], [76.2, [2, -26]], [77.6, [2, -26]], [78.4, [22, -18], 'o'], [80.0, [20, -16]], [80.6, [0, -10], 'o'], [81.2, [0, -18]], [83.6, [0, -18]], [84.1, [-24, -12], 'o'], [84.35, [-24, -12]], [84.7, [0, 8], 'o'], [85.5, [0, 8]], [85.875, [26, 20], 'o'], [86.25, [26, 20]], [86.6, [0, -10], 's']), out = q >= OUT, smile = q >= 79.125 && !out, hp = (q >= 79.375 && q < 80.25) || (q >= 82.75 && q < 84) || q >= 86.4, dn = smooth(seg(q, 75, 76)), to = q - OUT;
  KD.pose({ pit: lerp(-8, -20, smooth(seg(q, OUT - .2, OUT + .2))) + 8 * sad * dn, yaw: cmp[0] * .22, look: cmp, mouth: out ? 'open' : smile ? 'smile' : q < 70.4 ? 'flat' : q < 73 ? 'wave' : q < 78.5 ? 'sad' : 'o', lid: tr(q, [72.5, .10], [73.6, .40, 's'], [75, .42], [76.2, .55], [77.6, .55], [78.4, .02, 'o'], [84, .08], [84.3, -.05, 'o']), tilt: tr(q, [72.5, 0], [73.6, 16, 's'], [77.6, 16], [78.3, 0]), low: thw * .7, brow: tr(q, [70, .3], [72.4, .5], [73.6, .15, 's'], [77.6, .1], [78.4, 1.2, 'b'], [84, .6], [84.3, 1.4, 'b']), bt: tr(q, [70, 6], [73.6, 26, 's'], [77.6, 28], [78.4, 4, 's']), happy: hp ? 1 : 0, sy: 1 - .035 * thw - .05 * sad * dn + (out ? .07 * exp(-to * 3) * cos(to * 13) : 0), cow: -20 * sad + (out ? 16 * exp(-to * 1.5) * sin(to * 12) : 0) + 5 * sin(q * PI) * (1 - sad), cows: 1 - .25 * sad + (out ? .3 * exp(-to * 2) : 0) }); KD.rig.boil(floor(q * 2) % 3 * .31);
  // 舌头伸出来，五个味道想站哪儿站哪儿
  TG.mesh.on = out; if (out) { const hit = SEAT.map(p => [p, q - p[3]]).filter(x => x[1] >= 0 && x[1] < 2); TG.tg.set(0, 0, 0, 0); TG.tg2.set(0, 0, 0, 1); TG.tg3.set(...col(TPINK), 1); TG.set({ len: tr(q, [OUT, .30], [OUT + .375, 1.05, 'o'], [OUT + .625, .97], [OUT + .875, 1]), dy: hit.length ? (x, s) => hit.reduce((v, [p, tt]) => v - .22 * exp(-(pow(x - p[1] * WMAX, 2) + pow((s - p[2]) * TLEN, 2)) / .6) * exp(-tt * 3.4) * cos(tt * 12), 0) : null, wag: .06 * sin(q * PI / 2) * seg(q, 81, 82) }); }
  for (const [n, u, s, t0] of SEAT) {
    const me = C5[n], k = (q - t0 + .6) / .6; me.show(k > 0); if (k <= 0) continue; const P = TG.at(u, s).p, from = [u < 0 ? -9 : 9, .5, P[2] + 1], v = clamp(k), tt = q - t0, b = beat(q, .14), pt = q >= 84.25 && q < 85.75;
    me.pose({ x: lerp(from[0], P[0], v), y: lerp(from[1], P[1] - .03, v) + 7.5 * v * (1 - v) + (tt > 0 ? b.y * seg(q, t0 + .4, t0 + .7) : 0), z: lerp(from[2], P[2], v), ry: tt > 0 ? -u * 14 : u < 0 ? 60 : -60, rz: tt < 0 ? (u < 0 ? -1 : 1) * 360 * (1 - v) : 0, s: n === '鲜' ? 1.0 : .92, eye: tt < 0 ? 'wide' : tt < .3 ? 'squint' : pt ? 'wide' : 'arc', mouth: pt ? 'o' : 'open', sy: tt >= 0 ? land(tt, .32) * b.sy : 1.08, la: tt > .4 ? [.50, 1.08 + .12 * sin(q * 2 * PI + u * 9), .14] : null, ra: n !== '鲜' && tt > .4 ? [-.50, 1.08 + .12 * sin(q * 2 * PI + u * 9 + 1), .14] : undefined });
  }
  // 镜头
  const c1 = { pos: [0, 9.2, 17.0], tgt: [0, 2.15, 4.05], fov: 31, ap: .09, focus: 14.8 }, cN = { pos: [1.9, 7.9, 13.9], tgt: [1.48, 1.92, 3.75], fov: 31, ap: .09, focus: 11.8 }, cS = { pos: [.9, 7.2, 13.9], tgt: [.75, 2.35, 3.3], fov: 31, ap: .09, focus: 12.0 }, cE = { pos: [0, 12.05, 18.75], tgt: [0, 2.21, 5.70], fov: 33, ap: .10, focus: 17.0 };
  const cam = camT(q, [69, cam0], [72.6, c1, 'l'], [73.8, cN, 's'], [74.9, cN], [76.4, cS, 's'], [77.5, cS], [78.4, cN, 's'], [79.6, cN], [80.6, cE, 's'], [88.7, { ...cE, pos: [0, 11.85, 18.49] }, 'l']), sh = thw * .06 + (out ? .04 * exp(-to * 4) : 0); cam.pos = add(cam.pos, [sh * sin(q * 40), sh * cos(q * 33), 0]); if (q < 70) { const k = smooth(seg(q, 69, 69.9)); cam.focus = lerp(hypot(...sub(bk.at([1.5, .4, 0]), cam.pos)), cam0.focus, smooth(seg(q, 69.6, 70))); cam.ap = lerp(.015, cam0.ap, k); }
  if (q >= RIP) { const k = smooth(seg(q, RIP + .25, RIP + .625)) * (1 - smooth(seg(q, 85.5, 86.0))); cam.focus = lerp(cam.focus, 10, k); cam.ap = lerp(cam.ap, .075, k); } // 图举到眼前时对焦到图上
  // 那张图：撕下来，举到镜头前给你看一眼，揉成一团，扔掉
  const rp = SC.rip, act = q >= 83.375 && q < 86.125; rp.on = q >= RIP && q < 86.125; SC.chop.on(act); if (act) {
    const V = G.basis(cam.pos, cam.tgt), hh = Math.tan(cam.fov * PI / 360), D0 = 10, at3 = (x, y, z = 0) => cam.pos.map((o, i) => o + V.f[i] * (D0 + z) + V.r[i] * (cam.shx * hh * 16 / 9 * D0 + x) + V.u[i] * y); // 镜头前面那块地方
    const kf = smooth(seg(q, RIP + .25, RIP + .625)), ck = smooth(seg(q, 84.95, 85.425)), th = seg(q, 85.5, 86.0), an = bump(q, 85.375, 85.625), pull = tr(q, [RIP - .01, 0], [RIP + .25, .95, 'o']);
    const grab = bk.at([1.5, .45, -1.5]), O = bk.at([1.5, .40, 0]), n3 = norm3, X0 = n3(sub(bk.at([2.5, .40, 0]), O)), Z0 = n3(sub(bk.at([1.5, .40, -1]), O)), sw = (q > 84.6 ? 13 * exp(-(q - 84.6) * 2.6) * sin((q - 84.6) * 12) : 0) * RAD + kf * (1 - kf) * 1.1;
    const X1 = n3(mix(X0, V.r, kf)), Z1 = n3(mix(Z0, V.u, kf)), X = X1.map((x, i) => x * cos(sw) + Z1[i] * sin(sw)), Z = Z1.map((x, i) => x * cos(sw) - X1[i] * sin(sw)), N = n3([X[1] * Z[2] - X[2] * Z[1], X[2] * Z[0] - X[0] * Z[2], X[0] * Z[1] - X[1] * Z[0]]), sz = lerp(BKP.s, .95, kf);
    const piv0 = add(O, Z0.map(x => x * 1.60 * BKP.s)), piv = add(mix(piv0, at3(0, .56 + 1.60 * .95), kf), V.u.map(x => x * .9 * sin(PI * kf))), bc = at3(-.9 * an + 13 * th * th, .95 + 3.4 * th - 1.2 * th * th, -1.6 * th), pk = N.map((n, i) => piv[i] + n * pull * (1 - kf)), hand = mix(pk, add(bc, V.u.map(x => x * .62)), ck);
    SC.chop.pose(q < RIP ? mix([grab[0] - 4.5, grab[1] + 7, grab[2] + 1], grab, eo(seg(q, 83.375, RIP - .125))) : hand, n3(mix([-.50, .84, .36], [-.34, .86, .10], kf)), lerp(.9, lerp(.20, 1.0, ck), smooth(seg(q, RIP - .25, RIP))), 1.9, [.8, 0, .6]);
    if (rp.on) {
      const ro = 5 * th * th, cr = cos(ro), sr = sin(ro);
      rp.set((u, v) => {
        const a0 = (u - .5) * 2.95 * sz, b0 = ((v - .5) * 3.89 - 1.60) * sz, r = hypot(a0 / 1.5, b0 / 1.5), li = pull * (1 - kf) * exp(-r * r * 1.1) - kf * (1 - kf) * 2.6 * pow(1 - v, 1.5) + kf * (.07 * sin(v * 5 + u * 2 + floor(q * 4)) + .16 * pow(abs(u - .5) * 2, 2) * (1 - v));
        const p = piv.map((o, i) => o + X[i] * a0 + Z[i] * b0 + N[i] * li); if (ck <= 0) return p;
        const f1 = abs(vn(u * 9, v * 9, 4) - .5), f2 = abs(vn(u * 9 + 7, v * 9, 8) - .5); let d = [vn(u * 3.1 + 1, v * 3.1, 3.3) - .5 + .5 * (f1 - .2), vn(u * 3.1 + 9, v * 3.1, 7.7) - .5 + .5 * (f2 - .2), vn(u * 3.1 + 5, v * 3.1, 1.1) - .5 + .4 * (f1 - f2)]; const l = hypot(...d) || 1, rr = .88 * (.55 + .45 * min(1, l * 2.2)) * (1 - .25 * f1) / l; d = d.map(x => x * rr); d = [d[0] * cr - d[1] * sr, d[0] * sr + d[1] * cr, d[2]];
        return p.map((o, i) => lerp(o, bc[i] + V.r[i] * d[0] + V.u[i] * d[1] - V.f[i] * d[2], ck));
      });
    }
    if (q >= RIP) burst(q, RIP, grab, 14, { c: ['#FFF6E2', '#EADFC4'], v0: 2, v1: 5, s: .7, floor: .05, fade: .5 });
  }
  // 垂头丧气：叹出一小团气
  for (let i = 0; i < 7; i++) { const k = (q - 75.25 - i * .055) / 1.5; if (k <= 0 || k >= 1) continue; const e = eo(k), a = i * 2.4, sp = .12 + .30 * e; SC.bits.put([.15 + 1.35 * e + sp * cos(a), 1.50 - .25 * e + .55 * e * e + sp * .7 * sin(a), 3.0 + 1.9 * e + .10 * sin(a * 2)], [i, q * .6 + i, 0], (2.2 + 1.5 * rnd(i, 4)) * min(1, k * 5) * (1 - smooth(seg(k, .62, 1))), i % 3 ? '#F2F3FF' : '#DCE0F6', [0, 0, 0, i]); }
  SC.flw.start(); SC.flk.start(); if (q > 85.2) FP.forEach(([u, s, r], i) => { const k = q - 85.3 - hypot(u * WMAX, (s - .62) * TLEN) / 3.2; if (k <= 0) return; const a = TG.at(u, s), o = clamp(k / .5), z = r * .98 * back(min(1, k / .45)) * (1 + .05 * sin(q * PI * 2 + i)), up = [a.n[2] * .8, i * 2.4, -a.n[0] * .8]; SC.flw.put(a.p, up, z, TC[i * 3 % 5], [o, sin(i * 3.1), .12, i % 31]); SC.flk.put(a.p, up, z * (o > .3 ? 1 : 0)); }); SC.flw.end(); SC.flk.end();
  plant(SC.follow, q, 86.05, [4.9, -.42, -.2], -8, 1.72);
  return { show: ['stage', 'cast'], L, cam, center: [0, 2, 3.4], rad: 10 };
}

// ================= 声音时间表（给 mix.py 用，时间和画面同一套拍子） =================
const ev = (n, s, o = {}) => window.EV.push({ t: +tOf(n).toFixed(4), n: +n.toFixed(4), s, ...o });
function events() {
// 每个地方一条环境底
[['desk', -1, 12], ['micro', 11.7, 20.3], ['desk', 20.0, 24.5], ['lab', 24.3, 49.3], ['lab', 49.1, 59.5], ['books', 59.3, 69.1], ['desk', 68.9, S.Z]].forEach(([id, a, b]) => ev(a, 'scene', { id, end: tOf(b) }));
// —— 一：放粒糖 ——
for (let i = 0; i < 4; i++) ev(i * .62 + .55, 'hop', { i }); ev(2.38, 'stare'); ev(4.6, 'chopin', { end: tOf(6.1) }); [5.05, 5.3, 5.5].forEach((a, i) => ev(a, 'turn', { i })); ev(6.5, 'gulp'); ev(7.1, 'lift', { end: tOf(7.74) }); ev(7.74, 'let');
ev(HIT, 'hit'); ev(HIT + .05, 'ripple', { end: tOf(HIT + 1.9) }); [[0, 1.5], [1, 1.75], [3, 1.25], [2, 2.1]].forEach(([i, T_]) => { ev(HIT + .1, 'fly', { i, end: tOf(HIT + T_) }); ev(HIT + T_, 'splat', { i }); });
FP.forEach(([u, s, r, bud], i) => { if (!bud) ev(HIT + .22 + hypot((u - IP[0]) * WMAX, (s - IP[1]) * TLEN) / 4.4 + .12, 'bloom', { i, u, r: +r.toFixed(3), k: 0 }); }); ev(HIT + 1.0, 'sweet'); ev(10.7, 'dive', { end: tOf(12.02) });
// —— 二：味蕾花海 ——
OP.forEach((a, i) => ev(a, 'petal', { i })); [13.5, 13.875, 14.25].forEach((a, i) => ev(a, 'knock', { i })); ev(14.9, 'swell', { end: tOf(15.25) }); ev(16.62, 'heart'); ev(16.85, 'sea', { end: tOf(19.0) }); [17.375, 17.75, 18.125].forEach((a, i) => ev(a, 'popout', { i })); ev(19.5, 'wipe', { end: tOf(20.875) });
// —— 三：往回翻课本 ——
FLP.forEach(([a, d], i) => ev(a, 'flip', { i, end: tOf(a + d) })); ev(FLP[3][0] + FLP[3][1], 'dust'); ev(23.2, 'sneeze'); ev(23.4, 'dive', { end: tOf(24.5), k: 1 });
// —— 四：1901 ——
for (let k = 0; k < NP; k++) { ev(PT(k), 'dab', { i: k }); ev(PT(k) + .22, 'pin', { i: k, w: (k + .5) / NP }); } ev(30.4, 'pan', { end: tOf(31.0) });
ev(31.5, 'cube', { i: 0 }); ev(31.95, 'yum', { i: 0 }); ev(32.3, 'plant', { i: 0 }); [36.5, 37.25, 38.0, 38.75].forEach((a, i) => ev(a, 'cube', { i: i + 1 })); ev(39.2, 'yum', { i: 1 }); ev(39.3, 'plant', { i: 1 });
ev(41.0, 'cupin', { end: tOf(41.7) }); ev(42.2, 'tilt', { end: tOf(43.2) }); HEAP.forEach((h, i) => h.top || ev(h.t, 'tumble', { i, k: +h.k.toFixed(3) })); ev(HT, 'slam'); ev(44.3, 'cupout', { end: tOf(45.2) }); ev(45.05, 'plant', { i: 2 }); ev(45.0, 'popout', { i: 3 });
SWEET.forEach((p, i) => ev(p[3] + .15, 'bloom', { i, u: p[0], r: p[2], k: 1 })); ev(47.4, 'push', { end: tOf(49.2) });
// —— 五：没标数字 ——
ev(49.45, 'draw', { end: tOf(51.6) }); for (let i = 0; i < 5; i++) ev(51 + i * .1875 + .12, 'card', { i }); ev(52.0, 'ruler'); for (let i = 0; i < 3; i++) ev(52.05 + i * .25, 'huh', { i }); ev(53.9, 'chopin', { end: tOf(54.7), k: 1 }); ev(54.75, 'grip'); ev(55.0, 'stretch', { end: tOf(55.75) }); ev(55.75, 'twang'); ev(56.1, 'release');
ev(56.95, 'land', { i: 0 }); ev(57.3, 'plant', { i: 3 }); ev(57.35, 'sad', { i: 0 }); ev(57.36, 'sad', { i: 1 }); ev(57.4, 'plant', { i: 4 }); ev(57.43, 'plant', { i: 5 }); ev(58.85, 'slip', { end: tOf(60.0) });
// —— 六：一本抄一本 ——
ZN.forEach(([, a], i) => ev(a, 'slab', { i })); for (let i = 0; i < 4; i++) ev(64.02 + i * .07, 'leap', { i }); LD.forEach((a, i) => { ev(a - (i < 2 ? .55 : .40), 'swing', { i, end: tOf(a) }); ev(a, 'copy', { i }); if (i < 4) ev(a + .35, 'year', { i }); }); ev(67.9, 'bookfly', { end: tOf(69.0) });
// —— 七、八：是图错了 ——
ev(69.0, 'bookfall', { end: tOf(69.75) }); ev(69.75, 'bookland'); ev(70.38, 'note'); [70.6, 71.4, 72.1].forEach((a, i) => ev(a, 'eyes', { i })); ev(72.7, 'dark', { end: tOf(77.5) }); XT.forEach((a, i) => ev(a, 'cross', { i })); ev(75.2, 'sigh'); ev(77.4, 'bright', { end: tOf(78.2) }); ev(77.8, 'flyoff', { end: tOf(78.4) }); ev(VT, 'bend', { end: tOf(VT + .5) }); ev(VT + .5, 'check');
ev(OUT, 'tongue'); SEAT.forEach(([n, u, , a], i) => { ev(a - .6, 'jump', { i, u, end: tOf(a) }); ev(a, 'seat', { i, u }); }); ev(83.375, 'chopin', { end: tOf(84.0), k: 2 }); ev(RIP, 'rip', { end: tOf(RIP + .3) }); ev(RIP + .25, 'flap', { end: tOf(84.75) }); ev(84.95, 'crumple', { end: tOf(85.425) }); ev(85.5, 'toss', { end: tOf(86.0) });
FP.forEach(([u, s, r], i) => ev(85.42 + hypot(u * WMAX, (s - .62) * TLEN) / 3.2, 'bloom', { i, u, r: +r.toFixed(3), k: 2 })); ev(86.35, 'plant', { i: 6 }); ev(86.4, 'yay');
LINES.forEach(([id, off, ...ps]) => ps.forEach(([a]) => a >= 0 && ev(a, 'line', { id, off: tOf(off) }))); window.EV.sort((a, b) => a.t - b.t);
}
// ================= 封面：舌头上那张图，打一个大叉 =================
function cover() {
  const tall = H > W, q = 3.0; allOff(); const o = sceneA(q); SC.chop.on(false); SC.sugar.visible = false; for (const k in C5) C5[k].show(false);
  KD.pose({ pit: -19, look: [0, 15], lid: -.12, brow: 1.45, bt: 16, pup: .84, cow: 6, cows: 1.35, sy: 1.01 }); TG.set({ wag: 0 });
  const A = (u, s) => { const a = TG.at(u, s); return [a.p[0], a.p[1] + .36, a.p[2]]; }, bar = (m, a, b) => { m.on = true; m.tint('#E8232F'); const P = A(...a), Q_ = A(...b), Y = max(P[1], Q_[1], A(0, .7)[1]) + .02; m.put([0, .33, .67, 1].map(k => [lerp(P[0], Q_[0], k), lerp(lerp(P[1], Q_[1], k), Y, .7), lerp(P[2], Q_[2], k)]), .27); }; bar(SC.x1, [-1.0, .50], [.98, .90]); bar(SC.x2, [1.0, .49], [-.98, .89]);
  o.cam = tall ? { pos: [0, 12.6, 18.2], tgt: [0, 2.35, 5.0], fov: 41.5, ap: .06, focus: 16.6, shx: 0, shy: .36 } : { pos: [0, 12.6, 18.2], tgt: [0, 2.35, 5.2], fov: 34.5, ap: .06, focus: 16.6, shx: 0, shy: .30 };
  o.L = { ...o.L, eW: [0, 0, 0] }; o.look = {}; SC.bits.end(); G.frame(o, SPP); g.clearRect(0, 0, W, H);
  const word = (s, cx, cy, fs, c, edge) => { const ws = [...s].map(ch => adv(ch, fs) * 1.0), tot = ws.reduce((a, b) => a + b, 0); let x = cx - tot / 2; [...s].forEach((ch, i) => { const gl = glyph(ch, Array.isArray(c) ? c[i] : c, fs, i % 3, edge); g.save(); g.translate(x + ws[i] / 2, cy + (rnd(i, 5) - .5) * fs * .07); g.rotate((rnd(i, 3) - .5) * .09); g.drawImage(gl.c, -gl.n / 2, -gl.n / 2, gl.n, gl.n); g.restore(); x += ws[i]; }); };
  if (tall) { word('舌头地图', W / 2, H * .112, 238, CR, '#43201C'); word('是错的!', W / 2 + 12, H * .270, 236, PK, '#8E1436'); }
  else { const z = 184; word('舌头地图', W / 2 - z * 1.5, H * .130, z, CR, '#43201C'); word('是错的', W / 2 + z * 2, H * .130, z, PK, '#8E1436'); }
}
// ================= 总调度 =================
const SCN = [[S.A, sceneA], [S.B, sceneB], [S.C, sceneC], [S.D, sceneD], [S.E, sceneE], [S.F, sceneF], [S.G, sceneG]]; let last = null; const DBG = Q.get('cam'); // ?cam={…} 临时换机位，只给自己检查用
window.render = t => {
  if (COVER) return cover(); const n = nOf(t); if (CHECK) return draw(n); const q = max(S.A, quant(n));
  if (q !== last) { allOff(); let f = SCN[0][1]; for (const [a, fn] of SCN) if (q >= a - 1e-6) f = fn; const o = f(q); SC.bits.end(); const fl = 1 + .010 * (rnd(floor(q * 8), 77) - .5) * 2; o.look = { exp: fl, ...o.look }; if (DBG) Object.assign(o.cam, JSON.parse(DBG)); G.frame(o, SPP); last = q; }
  draw(n);
};
if (!CHECK) { await build(); events(); }
window.READY = true;
