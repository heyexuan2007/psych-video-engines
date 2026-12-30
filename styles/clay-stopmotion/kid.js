// 主角：趴在桌上伸着大舌头的小孩。眼珠、眼皮、眉毛、腮红、头顶一撮呆毛都能单独动；嘴是整块替换的
import * as THREE from 'three';
import { B, T, K, baked, cap2, sph, horn, rbox, tube, hex } from './geo.js';
import { skinZ } from './shapes.js';
const PI = Math.PI, D = PI / 180, lerp = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const SKIN = '#F8C8A2', HAIR = '#3A2530';
const cache = {}, get = n => cache[n] ??= baked(n); const EYE = [.88, 2.92, 1.84], ER = .60;
export async function kid(G, grp, o = {}) {
  const skin = o.skin || SKIN, hc = o.hair || HAIR, rg = G.rig(grp, { h: 5, seed: 1, lump: 1.1, print: 1.25, freq: .8 }), root = rg.root, own = q => ({ rig: rg, sss: [.15, .06, .04], ...q }), sk = hex(skin), dk = [.16, .008, .012];
  const hb = new B(); hb.add(await get('headO'), T(), { c: skin, k: K.HEAD, r: .52, x: [1, 1, 0, 0] }); const headO = G.add(root, hb.build(), own());
  const hc_ = new B(); hc_.add(await get('headC'), T(), { c: skin, k: K.CLAY, r: .52, x: [1, 1, 0, 0] }); const headC = G.add(root, hc_.build(), own()); headC.on = false;
  let hairM = null; if (o.hairStyle !== 'none') { const q = new B(); q.add(await get('hair'), T(), { c: hc, k: K.CLAY, r: .42, x: [.8, 1.1, 0, 0] }); hairM = G.add(root, q.build(), own({ sss: [.02, .01, .008] })); }
  // 呆毛：两瓣小芽
  const cg = new THREE.Group(); cg.position.set(.05, 4.85, -.15); root.add(cg); let cow = null; if (o.hairStyle !== 'none') { const q = new B(); q.add(horn([[0, -.2, 0], [.06, .25, .02], [.30, .62, .02], [.72, .70, .04]], u => .15 * (1 - u * .78) + .05 * Math.sin(PI * u), 22, 12), T(), { c: hc, k: K.CLAY, r: .42, x: [.4, 1, 0, 0] }); q.add(horn([[0, -.2, 0], [-.05, .2, 0], [-.22, .46, 0], [-.52, .50, -.02]], u => .13 * (1 - u * .75) + .04 * Math.sin(PI * u), 20, 12), T(), { c: hc, k: K.CLAY, r: .42, x: [.4, 1, 0, 0] }); cow = G.add(cg, q.build(), own({ sss: [.02, .01, .008] })); }
  // 鼻子、腮红、门牙
  const f = new B(); f.add(sph(.27, 40, 28), T(0, 2.36, skinZ(0, 2.36) + .08, 0, 0, 0, [1.15, .92, .9]), { c: '#F09A7C', k: K.CLAY, r: .48, x: [.35, .9, 0, 0] }); const nose = G.add(root, f.build(), own());
  const ch = new B(); for (const s of [1, -1]) ch.add(sph(.44, 40, 24), T(s * 1.82, 2.02, skinZ(1.82, 2.02) - .02, -.10, s * .80, 0, [1, .80, .22]), { c: '#F0807A', k: K.CLAY, r: .55, x: [.4, 1, 0, 0] }); const cheeks = G.add(root, ch.build(), own());
  const tb = new B(); for (const s of [1, -1]) tb.add(rbox(.44, .46, .22, .10, 4), T(s * .235, 1.70, 2.06, -.10, s * -.05, 0), { c: '#FBF6EA', k: K.CLAY, r: .30, x: [.2, .35, 0, 0] }); const teeth = G.add(root, tb.build(), own());
  // 眼睛
  const E = [1, -1].map(s => {
    const g = new THREE.Group(), eb = new THREE.Group(), lg = new THREE.Group(); g.position.set(EYE[0] * s, EYE[1], EYE[2]); g.scale.set(1, 1.06, .74); g.rotation.y = s * .20; root.add(g); g.add(eb); g.add(lg); eb.rotation.order = 'YXZ';
    const b = new B(); b.add(sph(ER, 56, 40), T(), { c: '#FDFBF4', k: K.EYE, r: .12, x: [0, 0, 0, 0] }); const ball = G.add(g, b.build(), own());
    const p = new B(); p.add(sph(.345, 44, 30), T(0, 0, 0, 0, 0, 0, [1, 1, .42]), { c: '#1B1216', k: K.EYE, r: .10 }); p.add(sph(.100, 20, 16), T(-.11, .14, .108, 0, 0, 0, [1, 1, .5]), { c: '#FFFFFF', k: K.EMIT, e: 1.1 }); p.add(sph(.050, 16, 12), T(.13, -.11, .118, 0, 0, 0, [1, 1, .5]), { c: '#FFFFFF', k: K.EMIT, e: .9 }); const pup = new THREE.Group(); pup.position.z = ER - .045; eb.add(pup); const pm = G.add(pup, p.build(), own());
    const lid = [0, 1].map(() => { const q = new B(); q.add(cap2(ER + .055, .001, PI / 2, -PI, PI, 26, 56, .05), T(), { c: skin, k: K.CLAY, r: .5, x: [0, .6, 0, 0] }); const m = G.add(lg, q.build(), own()); m.rotation.order = 'ZXY'; return m; });
    // 笑眼：一道弯弧
    const a = new B(); a.add(tube([[-.44, -.10, .06], [-.22, .20, .14], [0, .29, .16], [.22, .20, .14], [.44, -.10, .06]], .095, 30, 12), T(0, 0, .42), { c: '#2A1A1E', k: K.CLAY, r: .4, x: [.1, .5, 0, 0] }); const arc = G.add(g, a.build(), own()); arc.on = false; return { s, g, eb, pup, pm, ball, lid, arc };
  });
  const br = [1, -1].map(s => { const g = new THREE.Group(); g.position.set(s * .92, 3.80, 1.98); root.add(g); const b = new B(); b.add(horn([[-.46, -.06, -.05], [-.16, .07, .08], [.16, .07, .08], [.46, -.06, -.05]], u => .105 + .03 * Math.sin(PI * u), 20, 12), T(), { c: hc, k: K.CLAY, r: .45, x: [.3, 1, 0, 0] }); return { s, g, m: G.add(g, b.build(), own({ sss: [.02, .01, .008] })) }; });
  // 闭嘴时的几种嘴形
  const mth = {}; const mk = (n, pts, r = .07) => { const b = new B(); b.add(horn(pts, u => r * (.75 + .35 * Math.sin(PI * u)), 30, 12), T(), { c: '#7A2E2E', k: K.CLAY, r: .45, x: [.2, .6, 0, 0] }); const m = G.add(root, b.build(), own()); m.on = false; mth[n] = m; };
  mk('sad', [[-.62, 1.14, 2.40], [-.32, 1.36, 2.49], [0, 1.43, 2.51], [.32, 1.36, 2.49], [.62, 1.14, 2.40]]); mk('smile', [[-.80, 1.50, 2.34], [-.42, 1.22, 2.47], [0, 1.12, 2.50], [.42, 1.22, 2.47], [.80, 1.50, 2.34]]); mk('flat', [[-.5, 1.30, 2.44], [0, 1.28, 2.50], [.5, 1.32, 2.44]]); mk('wave', [[-.62, 1.24, 2.42], [-.34, 1.40, 2.48], [-.05, 1.24, 2.50], [.24, 1.40, 2.49], [.60, 1.22, 2.42]]);
  { const b = new B(); b.add(sph(.30, 32, 24), T(0, 1.22, 2.40, 0, 0, 0, [1, 1.1, .45]), { c: dk, k: K.CLAY, r: .5, x: [.2, .4, 0, 0] }); const m = G.add(root, b.build(), own()); m.on = false; mth.o = m; }
  // lid: 上眼皮 0 睁开 … 1 闭上；tilt: 眼皮外侧往下（委屈）/ 往里压（生气）
  function pose(q = {}) {
    root.position.set(q.x || 0, q.y || 0, q.z || 0); root.rotation.set((q.pit || 0) * D, (q.yaw || 0) * D, (q.rol || 0) * D); root.scale.setScalar(q.s || 1); rg.shape(q.sy ?? 1, q.bx || 0, q.bz || 0, q.tw || 0, 0, q.sx);
    const open = (q.mouth ?? 'open') === 'open'; headO.on = open; headC.on = !open; teeth.on = open; for (const n in mth) mth[n].on = n === q.mouth; const hp = q.happy || 0;
    E.forEach((e, i) => { const l = Array.isArray(q.look) ? q.look : [0, 0]; e.eb.rotation.set(-l[1] * D, l[0] * D, 0); const ps = q.pup ?? 1; e.pup.scale.setScalar(ps); const v = !hp; e.ball.on = v; e.pm.on = v; e.lid[0].on = e.lid[1].on = v; e.arc.on = !!hp; const a = lerp(-58, 86, q.lid ?? .12), t = (q.tilt || 0) * e.s; e.lid[0].rotation.set(a * D, 0, -t * D); e.lid[1].rotation.set((180 + 40 - (q.low || 0) * 70) * D, 0, 0); });
    br.forEach(b => { const u = q.brow || 0, w = (q.bt || 0); b.g.position.y = 3.80 + u * .30; b.g.position.z = 1.98 - u * .10; b.g.rotation.z = w * b.s * D; }); cg.rotation.set((q.cowx || 0) * D, 0, (q.cow || 0) * D); cg.scale.set(1, q.cows ?? 1, 1); root.updateMatrixWorld(true);
  }
  pose({}); return { rig: rg, root, pose, E, br, parts: { headO, headC, hairM, cow, cg, nose, cheeks, teeth } };
}
