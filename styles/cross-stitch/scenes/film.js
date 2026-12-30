// 《撞衫 4 次》巧合 = 命中注定？ · 整片约 46 秒，11 句字幕，全部在一整块十字绣布上（镜头推拉平移）
// 时间直接按成片写，动作落在 112 BPM 的拍上；4.435 s 重拍 = 红心砸下、“4”崩成线头
// S1 (0,0)      绣绷里的大“4”，四对撞衫的衣服 → 红线连起来 → 重拍红心砸下
// S2 (1900,0)   100 天的格子：4 格变红，96 格被拆掉
// S3 (1900,1250) 缝衣针绕一圈绣出 23 个人 → “？”崩掉、50.7% 砸下 → 253 根线
// S4 (0,1250)   别人的巧合 / 自己的巧合：神奇程度两根条
// S5 (-1900,1250) 别人撞衫“挺巧”，自己撞衫“缘分”
// 结尾：拉远看整块布 → 回到 100 格，96 格重新绣回来
window.EXTRA_CHARS = '衬衫大衣阿迪外套鞋次见面记住没记住个人同一天别人的巧合自己神奇程度挺巧缘分撞衫关注＋';
(() => {
  const B = [0.046, 0.58, 1.115, 1.649, 2.183, 2.717, 3.251, 3.785, 4.435, 4.853, 5.468, 6.002, 6.536, 7.07, 7.605, 8.139, 8.673, 9.207, 9.741, 10.275, 10.809, 11.343, 11.877, 12.411, 12.934, 13.468, 14.002, 14.536, 15.07, 15.592, 16.126, 16.66, 17.194, 17.728, 18.262, 18.797, 19.319, 19.853, 20.387, 20.921, 21.444, 21.989, 22.523, 23.046, 23.58, 24.114, 24.636, 25.17, 25.704, 26.239, 26.773, 27.307, 27.841, 28.363, 28.897, 29.431, 29.954, 30.499, 31.033, 31.556, 32.09, 32.624, 33.158, 33.692, 34.226, 34.76, 35.294, 35.828, 36.362, 36.897, 37.431, 37.965, 38.499, 39.033, 39.567, 40.182, 40.635, 41.169, 41.703, 42.237, 42.771, 43.305, 43.839, 44.455, 44.989];
  const DROP = 4.43, HIT2 = 24.114, HIT3 = 34.226;

  // ================= 字幕 =================
  cap('c0', '他和喜欢的女生，撞衫了 4 次。', 0.10, 2.85, '4 次');
  cap('c1', '他说：这就是缘分。', 3.00, 5.48, '缘分');
  cap('c2', '你有没有过这种“太巧了”的时刻？', 5.62, 8.62, '太巧了');
  cap('c3', '先替他算笔账：假设一学期，两人见了 100 次面。', 8.75, 13.15, '100 次');
  cap('c4', '撞上的 4 次，他记了一整年；没撞的 96 次，一次都没记住。', 13.30, 18.60, '一次都没记住');
  cap('c5', '再算一个：一个班 23 个人，两人同一天生日的概率有多大？', 18.75, 23.95, '同一天生日');
  cap('c6', '50.7%，超过一半。因为不用撞上你，任意两个人撞上就算。', 24.05, 29.85, '任意两个人');
  cap('c7', '1989 年，心理学家 Falk 还发现：', 30.00, 32.90, '');
  cap('c8', '同样的巧合，落在自己身上，就觉得神奇得多。', 33.00, 36.85, '自己身上');
  cap('c9', '别人撞衫叫“挺巧”，自己撞衫，就成了“缘分”。', 37.00, 40.85, '缘分');
  cap('c10', '不是缘分不存在，是你只给“中了”的那几次记了账。', 40.95, 45.20, '记了账');
  const END = 46.2;
  window.DUR = END;

  // ================= 镜头 =================
  CAMK.push(
    [0, 0, 0, .92, 0], [3.2, 0, 0, .94, 0], [4.3, 0, 0, .97, 0], [4.435, 0, 0, .9, 0], [5.2, 0, 0, .93, 0], [8.0, 0, 0, .95, 0],
    [8.9, 1900, 0, 1.0, 0], [13.2, 1900, 0, 1.02, 0], [18.3, 1900, 0, 1.0, 0],
    [19.32, 1900, 1250, 1.0, 0], [23.9, 1900, 1250, 1.02, 0], [24.114, 1900, 1250, .96, 0], [29.4, 1900, 1250, 1.0, 0],
    [29.69, 950, 1260, .8, -.035], [29.954, 0, 1250, 1.0, 0], [36.35, 0, 1250, 1.03, 0],
    [36.65, -950, 1250, .88, .02], [36.95, -1900, 1250, 1.0, 0], [40.3, -1900, 1250, 1.03, 0],
    [41.169, 0, 640, .33, 0], [41.45, 0, 640, .33, 0], [42.237, 1900, 0, 1.0, 0], [46.2, 1900, 0, 1.06, 0],
  );

  // ================= S1：绣绷 + 4 + 四对衣服 =================
  const M4 = maskOf('4', 30, SANS, 900), MH = heartMask(19);
  const PAIRS = [
    { k: 'shirt', x: -610, y: -170, n: '衬衫', t: B[1] },
    { k: 'coat', x: -610, y: 190, n: '大衣', t: B[2] },
    { k: 'jacket', x: 610, y: -170, n: '阿迪外套', t: B[3] },
    { k: 'shoe', x: 610, y: 205, n: '鞋', t: B[4] },
  ];
  const heartK = t => {   // 红心砸下：DROP 落定，之后每拍鼓一下
    let s = t < DROP ? lerp(2.4, 1, E.in(seg(t, DROP - .3, DROP))) : 1;
    for (const b of PUMPS) if (t > b && t < b + .3) s += .09 * (1 - seg(t, b, b + .3));
    return s;
  };
  const PUMPS = [B[9], B[10], B[11], B[12], B[14]];
  function S1(t) {
    if (t > 9.5 && t < 40.5) return;
    hoop(0, 0, 360);
    // 大“4”：第一帧就在；重拍时崩成线头
    if (t < DROP) stitch(M4, 0, 0, 16, 'red', 1, { order: 'row', seed: 4 });
    // 红心
    if (t > DROP - .3) {
      const s = heartK(t), a = seg(t, DROP - .3, DROP - .2);
      alpha(a, () => at(0, 10, s, 0, () => stitch(MH, 0, 0, 16, 'red', 1, { seed: 7 })));
    }
    // 四对衣服
    PAIRS.forEach((P, i) => {
      const p = seg(t, P.t - .45, P.t);
      garment(P.k, P.x - 72, P.y, 'navy', .62, p);
      garment(P.k, P.x + 72, P.y, 'pink', .62, seg(t, P.t - .38, P.t));
      tag(P.x, P.y + (P.k === 'shoe' ? 64 : 94), P.n, { size: 30, p: seg(t, P.t - .12, P.t), rot: (i % 2 ? .03 : -.03), border: null });
      // 红线：先在两件之间连上，再拉向中间
      thread([[P.x - 72, P.y], [P.x + 72, P.y]], seg(t, P.t, P.t + .3), 'red', 26, 4);
      const tx = P.x < 0 ? -220 : 220, ty = P.y * .45, taut = t > DROP ? 1 : 0;
      const wob = (t > 5.6 && t < 8.6) ? Math.sin(t * 34 + i) * 5 * (1 - seg(t, 8.0, 8.6)) : 0;
      thread([[P.x, P.y], [tx, ty]], seg(t, 3.3 + i * .12, 4.25 + i * .04), 'red', lerp(70, 8, taut), 4, wob);
    });
    // 转场：从心上拉出一根线，一路拉到 100 格
    const ep = thread([[200, -10], [880, -260], [1450, -300]], seg(t, 7.9, 8.673), 'red', 30, 4.5);
    if (t > 7.9 && t < 8.673) needle(ep[0], ep[1], Math.PI + .25, 1);
  }

  // ================= S2：100 天的格子 =================
  const G0 = [1450, -280], GP = 56, GC = 14;
  const RED = { 13: B[25], 38: B[26], 61: B[27], 87: B[28] };
  const UNP = (() => { const R = rng(21), a = []; for (let i = 0; i < 100; i++) if (!(i in RED)) a.push(i); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } const r = {}; a.forEach((d, k) => r[d] = k); return r; })();
  const dayXY = i => [G0[0] + (i % 10) * GP, G0[1] + Math.floor(i / 10) * GP];
  function day(i, t) {
    const [x, y] = dayXY(i), tA = 9.05 + i * .027, red = i in RED;
    let f = seg(t, tA, tA + .14) * 9, a = 1, col = 'navy';
    if (red && t > RED[i]) col = 'red';
    let pop = red ? (t > RED[i] && t < RED[i] + .3 ? 1 + .35 * (1 - seg(t, RED[i], RED[i] + .3)) : 1) : 1;
    if (red && t > 44.455 && t < 44.85) pop += .25 * Math.sin(Math.PI * seg(t, 44.455, 44.85));
    if (!red) {
      const tu = 15.45 + UNP[i] * (2.55 / 96), u = seg(t, tu, tu + .28), tb = 42.25 + i * .0158, b = seg(t, tb, tb + .12);
      if (t < 42.25) a = 1 - u; else { a = 1; f = b * 9; }
      if (u > 0 && u < 1 && t < 42.25) pop = 1 - u * .5;
    }
    if (f <= 0 || a <= 0) return;
    at(x + GC * 1.5, y + GC * 1.5, pop, 0, () => { for (let k = 0; k < 9 && k < Math.ceil(f); k++) xs(-GC * 1.5 + (k % 3) * GC, -GC * 1.5 + Math.floor(k / 3) * GC, GC, col, i * 9 + k, 1 + .3 * (1 - clamp(f - k)), a); });
  }
  const M100 = maskOf('100', 24, MONO, 700);
  function S2(t) {
    if (t < 7.8 || (t > 20 && t < 40.4)) return;
    // 格子外框（回针绣）
    const fp = seg(t, 8.75, 9.2);
    backstitch([[G0[0] - 22, G0[1] - 22], [G0[0] + 10 * GP, G0[1] - 22], [G0[0] + 10 * GP, G0[1] + 10 * GP], [G0[0] - 22, G0[1] + 10 * GP], [G0[0] - 22, G0[1] - 22]], 'grey', 4, 14, fp);
    for (let i = 0; i < 100; i++) day(i, t);
    // 右边一列：100 / 次见面 / 记住 4 次 / 没记住 96 次
    stitch(M100, 2250, -170, 8, 'navy', seg(t, 11.1, B[22]), { order: 'col', seed: 100 });
    tag(2250, -60, '次见面', { size: 32, p: seg(t, B[22], B[23]), border: null });
    tag(2250, 70, '记住 4 次', { size: 38, p: seg(t, B[28] - .15, B[28]), bg: HL, col: '#fff8ee', border: '#ffd7d7', rot: -.03 });
    tag(2250, 185, '没记住 96 次', { size: 34, p: seg(t, B[34] - .15, B[34]), bg: '#e2ddd2', col: '#6e6a62', border: null, rot: .02 });
    tag(2250, 330, '＋ 关注', { size: 34, p: seg(t, B[84] - .15, B[84]), col: HL, rot: -.04 });
  }

  // ================= S3：23 个人 =================
  const RC = [1680, 1250], RR = 290, NP = 23;
  const PERSON = maskArt([' ## ', ' ## ', '####', '####']);
  const PP = Array.from({ length: NP }, (_, i) => { const a = -Math.PI / 2 + i / NP * Math.PI * 2; return [RC[0] + Math.cos(a) * RR, RC[1] + Math.sin(a) * RR]; });
  const tP = i => 19.45 + i * .138;   // 针扎到第 i 个人
  const PAIRLIST = (() => { const a = []; for (let i = 0; i < NP; i++) for (let j = i + 1; j < NP; j++) a.push([i, j]); const R = rng(253); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; })();
  const HIT = [4, 15], tMatch = B[54];
  const MQ = maskOf('?', 30, SANS, 900), M507 = maskOf('50.7%', 24, MONO, 700);
  function needlePos(t) {
    if (t < 18.4) return null;
    if (t < tP(0)) { const p = E.io(seg(t, 18.4, tP(0))); return [lerp(1730, PP[0][0], p), lerp(300, PP[0][1], p), lerp(Math.PI * .6, Math.PI * .85, p)]; }
    for (let i = 0; i < NP - 1; i++) if (t < tP(i + 1)) { const p = seg(t, tP(i), tP(i + 1)); return [lerp(PP[i][0], PP[i + 1][0], p), lerp(PP[i][1], PP[i + 1][1], p) - Math.sin(Math.PI * p) * 26, Math.atan2(PP[i + 1][1] - PP[i][1], PP[i + 1][0] - PP[i][0]) + Math.PI + .5]; }
    if (t < 23.1) { const p = E.in(seg(t, tP(NP - 1), 23.1)); return [lerp(PP[NP - 1][0], 2100, p), lerp(PP[NP - 1][1], 800, p), Math.PI * .75]; }
    return null;
  }
  function S3(t) {
    if (t < 18.3 || t > 30.2) return;
    // 线：针后面拖着
    const np = needlePos(t);
    if (np && t < tP(0)) thread([[1730, 260], [np[0], np[1]]], 1, 'red', 60, 4);
    // 253 根线（先画在人底下）
    const lp = seg(t, B[47], B[52]);
    if (lp > 0) {
      const n = Math.ceil(lp * PAIRLIST.length);
      ctx.save(); ctx.lineCap = 'round';
      for (let k = 0; k < n; k++) {
        const [i, j] = PAIRLIST[k], g = clamp((lp * PAIRLIST.length - k) / 8), a = PP[i], b = PP[j];
        ctx.strokeStyle = 'rgba(150,25,35,.42)'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(lerp(a[0], b[0], g), lerp(a[1], b[1], g)); ctx.stroke();
      }
      ctx.restore();
    }
    if (t > tMatch) thread([PP[HIT[0]], PP[HIT[1]]], seg(t, tMatch - .25, tMatch), 'red', 0, 6);
    PP.forEach(([x, y], i) => {
      const p = seg(t, tP(i), tP(i) + .16), red = HIT.includes(i) && t > tMatch;
      const pop = red && t < tMatch + .35 ? 1 + .5 * (1 - seg(t, tMatch, tMatch + .35)) : 1;
      at(x, y, pop, 0, () => stitch(PERSON, 0, 0, 12, red ? 'red' : 'navy', p, { seed: 300 + i }));
    });
    // 中间的“23 个人”
    tag(RC[0], RC[1], '23 个人', { size: 40, p: seg(t, B[42] - .15, B[42]), a: 1 - seg(t, 25.0, 25.4), border: null });
    // 右边：？ → 50.7%
    if (t < HIT2) stitch(MQ, 2250, 1230, 9, 'navy', seg(t, 22.75, B[44]), { order: 'row', seed: 9 });
    if (t > HIT2 - .3) {
      const s = lerp(2.3, 1, E.in(seg(t, HIT2 - .3, HIT2))) + (t > B[46] && t < B[46] + .3 ? .06 * (1 - seg(t, B[46], B[46] + .3)) : 0) + (t > B[48] && t < B[48] + .3 ? .06 * (1 - seg(t, B[48], B[48] + .3)) : 0);
      alpha(seg(t, HIT2 - .3, HIT2 - .2), () => at(2300, 1200, s, -.03, () => stitch(M507, 0, 0, 6.5, 'red', 1, { seed: 507 })));
    }
    tag(2300, 1340, '253 对', { size: 40, p: seg(t, B[52] - .15, B[52]), rot: .03, border: null, col: '#8a0f18' });
    tag(2300, 1430, '同一天生日', { size: 30, p: seg(t, tMatch - .1, tMatch + .05), bg: HL, col: '#fff8ee', border: '#ffd7d7', rot: -.04 });
    if (np) needle(np[0], np[1] - 4, np[2], 1);
  }

  // ================= S4：别人的巧合 / 自己的巧合 =================
  const BIGP = maskArt(['  ####  ', ' ###### ', ' ###### ', '  ####  ', '   ##   ', ' ###### ', '########', '########', '########']);
  const SQ = maskArt(['##', '##']);
  const MSTAR = maskArt(['  #  ', ' ### ', '#####', ' ### ', '  #  ']);
  function S4(t) {
    if (t < 29.3 || t > 37.2) return;
    const L = [-340, 1150], R = [340, 1150];
    stitch(BIGP, L[0], L[1], 21, 'grey', seg(t, 29.95, 30.45), { order: 'rand', seed: 41 });
    const bump = t > HIT3 && t < HIT3 + .4 ? 1 + .15 * Math.sin(Math.PI * seg(t, HIT3, HIT3 + .4)) : 1;
    at(R[0], R[1], bump, 0, () => stitch(BIGP, 0, 0, 21, 'navy', seg(t, 30.1, 30.6), { order: 'rand', seed: 42 }));
    tag(L[0], L[1] - 170, '别人的巧合', { size: 40, p: seg(t, B[57] - .15, B[57]), border: null, col: '#6e6a62', rot: -.03 });
    tag(R[0], R[1] - 170, '自己的巧合', { size: 40, p: seg(t, B[58] - .15, B[58]), rot: .03 });
    tag(0, 1385, '有多神奇', { size: 32, p: seg(t, B[59] - .15, B[59]), border: null, bg: '#e9e2d2' });
    // 两根条：每格一针块
    const bar = (x0, n, col, ta, tb, seed) => {
      for (let k = 0; k < n; k++) {
        const tk = lerp(ta, tb, n > 1 ? k / (n - 1) : 1), p = seg(t, tk - .08, tk);
        if (p <= 0) continue;
        at(x0 + k * 36 + 18, 1385, 1 + .4 * (1 - p), 0, () => stitch(SQ, 0, 0, 16, col, 1, { seed: seed + k }));
      }
    };
    bar(L[0] - 200, 3, 'grey', 31.65, B[60], 600);
    bar(R[0] - 200, 12, 'red', 33.1, HIT3, 700);
    // 重拍：右边的人头顶冒出金色的星
    if (t > HIT3) for (let k = 0; k < 7; k++) {
      const a = -Math.PI / 2 + (k - 3) * .42, d = 160 + E.out(seg(t, HIT3, HIT3 + .5)) * 70 + Math.sin(t * 5 + k) * 4;
      alpha(seg(t, HIT3, HIT3 + .15), () => at(R[0] + Math.cos(a) * d, R[1] - 20 + Math.sin(a) * d, .9 + .15 * Math.sin(t * 6 + k), 0, () => stitch(MSTAR, 0, 0, 8, 'gold', 1, { seed: 800 + k })));
    }
  }

  // ================= S5：挺巧 / 缘分 =================
  const MH2 = heartMask(11);
  function S5(t) {
    if (t < 36.2 || t > 41.6) return;
    const Lx = -2250, Rx = -1550, y = 1220;
    tag(Lx, y - 265, '别人撞衫', { size: 38, p: seg(t, 36.95, 37.1), border: null, col: '#6e6a62' });
    tag(Rx, y - 265, '自己撞衫', { size: 38, p: seg(t, 37.05, 37.2), border: null });
    garment('jacket', Lx - 105, y, 'grey', .85, seg(t, 36.85, 37.25)); garment('jacket', Lx + 105, y, 'grey', .85, seg(t, 36.9, 37.3));
    garment('shirt', Rx - 105, y, 'navy', .85, seg(t, 36.9, 37.3)); garment('shirt', Rx + 105, y, 'pink', .85, seg(t, 36.95, 37.35));
    tag(Lx, y + 160, '挺巧', { size: 64, p: seg(t, B[70] - .15, B[70]), border: null, bg: '#e2ddd2', col: '#6e6a62', rot: -.05 });
    thread([[Rx - 105, y - 10], [Rx + 105, y - 10]], seg(t, B[71], B[72] - .1), 'red', 20, 5);
    tag(Rx, y + 160, '缘分', { size: 68, p: seg(t, B[72] - .15, B[72]), bg: HL, col: '#fff8ee', border: '#ffd7d7', rot: .05 });
    if (t > B[72]) at(Rx, y - 125, 1 + .12 * Math.sin(Math.PI * seg(t, B[72], B[72] + .4)) + (t > B[74] && t < B[74] + .3 ? .08 * (1 - seg(t, B[74], B[74] + .3)) : 0), 0, () => stitch(MH2, 0, 0, 11, 'red', seg(t, B[72], B[72] + .35), { order: 'rand', seed: 77 }));
  }

  // ================= 粒子 =================
  const BURSTS = [];
  WORLD = (t) => {
    S1(t); S2(t); S3(t); S4(t); S5(t);
    for (const b of BURSTS) sparks(t, b);
    ring(t, DROP, 0, 10, 80, 1100, .6);
    ring(t, HIT2, 2300, 1200, 60, 700, .5);
    ring(t, HIT3, 340 - 200 + 11 * 36 + 18, 1385, 20, 300, .4, '#ffe9a8', 14);
  };
  window.PREP = () => {
    const p4 = cellsWorld(M4, 0, 0, 16);
    BURSTS.push({ t: DROP, pts: p4, cx: 0, cy: 0, v: 1700, col: 'red', seed: 1, c: 16, life: 1.5 });
    BURSTS.push({ t: DROP, x: 0, y: 10, n: 90, v: 1500, cols: ['pink', 'navy', 'cream', 'gold'], seed: 2, c: 14, life: 1.4 });
    PUMPS.forEach((b, i) => BURSTS.push({ t: b, x: 0, y: 10, n: 16, v: 650, cols: ['red', 'pink'], seed: 10 + i, c: 11, life: .8 }));
    BURSTS.push({ t: HIT2, pts: cellsWorld(MQ, 2250, 1230, 9), cx: 2250, cy: 1230, v: 1200, col: 'navy', seed: 30, c: 9, life: 1.2 });
    BURSTS.push({ t: HIT2, x: 2300, y: 1200, n: 70, v: 1300, cols: ['red', 'gold', 'cream'], seed: 31, c: 12, life: 1.2 });
    BURSTS.push({ t: HIT3, x: 340 - 200 + 11 * 36 + 18, y: 1385, n: 40, v: 700, cols: ['gold', 'red'], seed: 40, c: 9, life: .9 });
    BURSTS.push({ t: B[72], x: -1550, y: 1095, n: 22, v: 600, cols: ['red', 'pink'], seed: 50, c: 9, life: .8 });
  };

  // 闪光 + 结尾淡出
  window.OVER = t => {
    let f = 0;
    if (t >= DROP && t < DROP + .7) f = Math.exp(-(t - DROP) * 9);
    if (t >= HIT2 && t < HIT2 + .6) f = Math.max(f, .55 * Math.exp(-(t - HIT2) * 10));
    if (f > .01) { ctx.fillStyle = `rgba(255,252,244,${f})`; ctx.fillRect(0, 0, W, H); }
    if (t > END - .5) { ctx.fillStyle = `rgba(0,0,0,${E.sine(seg(t, END - .5, END))})`; ctx.fillRect(0, 0, W, H); }
  };
  const kick = (t, t0, d, a) => (t > t0 - .04 && t < t0 + d) ? Math.min(seg(t, t0 - .04, t0), 1 - seg(t, t0, t0 + d)) * a : 0;
  window.SHAKE = t => {
    const k = kick(t, DROP, .45, 16) + kick(t, HIT2, .4, 11) + kick(t, HIT3, .3, 5) + kick(t, B[72], .25, 4) + PUMPS.reduce((m, b) => m + kick(t, b, .18, 3.5), 0);
    return k ? [Math.sin(t * 150) * k, Math.cos(t * 130) * k * .8] : [0, 0];
  };

  // ================= 音效事件（成片时间） =================
  ev(0, 'bed', { d: END, k: 0 });
  ev(0.02, 'hoop', { g: .7 });
  PAIRS.forEach((P, i) => { ev(P.t - .45, 'stitchrun', { d: .45, g: .55, pan: P.x < 0 ? -.45 : .45, f: 1 + i * .05 }); ev(P.t, 'tag', { g: .45, pan: P.x < 0 ? -.45 : .45, f: 1 + i * .04 }); });
  ev(3.3, 'zip', { d: 1.0, g: .55 });
  ev(DROP - .3, 'riser', { d: .3, g: .5 });
  ev(DROP, 'boom', { g: 1 });
  PUMPS.forEach((b, i) => ev(b, 'pump', { g: .5, f: 1 + i * .04 }));
  ev(5.9, 'tremble', { d: 2.5, g: .3 });
  ev(7.9, 'zip', { d: .78, g: .55, f: 1.2 });
  ev(8.0, 'whoosh', { d: .9, g: .45 });
  ev(8.75, 'stitchrun', { d: .45, g: .35, f: .9 });
  ev(9.05, 'machine', { d: 2.75, g: .6 });
  ev(11.1, 'stitchrun', { d: .75, g: .4, pan: .4, f: 1.2 });
  ev(B[22], 'tag', { g: .45, pan: .4 });
  [25, 26, 27, 28].forEach((k, i) => ev(B[k], 'ping', { g: .5, f: 1 + i * .12, pan: -.2 }));
  ev(B[28], 'tag', { g: .55, pan: .4, f: .95 });
  ev(15.45, 'unpick', { d: 2.8, g: .55 });
  ev(B[34], 'tag', { g: .5, pan: .4, f: .9 });
  ev(18.4, 'whoosh', { d: .9, g: .45, f: .85 });
  ev(18.4, 'zip', { d: 1.0, g: .4, f: .9 });
  ev(0, 'bed', { d: 0 });
  for (let i = 0; i < NP; i++) ev(tP(i), 'pierce', { g: .45, f: .9 + (i % 5) * .05, pan: (PP[i][0] - 1900) / 700 });
  ev(19.3, 'bed', { d: 10.8, k: 1 });
  ev(B[42], 'tag', { g: .45 });
  ev(22.75, 'stitchrun', { d: .8, g: .45, pan: .4 });
  ev(HIT2 - .3, 'riser', { d: .3, g: .45, f: 1.1 });
  ev(HIT2, 'boom', { g: .85, f: 1.12 });
  ev(B[47], 'plucks', { d: B[52] - B[47], g: .55 });
  ev(B[52], 'tag', { g: .55, pan: .4 });
  ev(tMatch - .25, 'zip', { d: .25, g: .5, f: 1.3 });
  ev(tMatch, 'twang', { g: .6 });
  ev(tMatch, 'tag', { g: .4, pan: .4, f: 1.1 });
  ev(29.4, 'whoosh', { d: .6, g: .55, f: 1.1 });
  ev(29.95, 'stitchrun', { d: .65, g: .45 });
  ev(B[57], 'tag', { g: .45, pan: -.4 }); ev(B[58], 'tag', { g: .45, pan: .4, f: 1.05 }); ev(B[59], 'tag', { g: .4, f: 1.1 });
  ev(31.6, 'pierce', { g: .4, pan: -.4 }); ev(31.82, 'pierce', { g: .4, pan: -.4, f: 1.05 }); ev(B[60], 'pierce', { g: .45, pan: -.4, f: 1.1 });
  for (let k = 0; k < 12; k++) ev(lerp(33.1, HIT3, k / 11) - .02, 'pierce', { g: .3 + k * .02, pan: .4, f: .9 + k * .04 });
  ev(HIT3, 'sparkle', { g: .7, pan: .35 });
  ev(36.35, 'snip', { g: .55 });
  ev(36.4, 'whoosh', { d: .6, g: .5, f: .95 });
  ev(36.85, 'stitchrun', { d: .5, g: .45 });
  ev(B[70], 'tag', { g: .65, pan: -.3, f: .9 });
  ev(B[71], 'zip', { d: .45, g: .45, f: 1.3 });
  ev(B[72], 'tag', { g: .75, pan: .3, f: 1.05 }); ev(B[72], 'pump', { g: .45, f: 1.2 });
  ev(40.3, 'zoomout', { d: 1.9, g: .55 });
  ev(42.25, 'machine', { d: 1.6, g: .5, f: 1.05 });
  ev(44.455, 'ping', { g: .45, f: 1.25 });
  ev(B[84], 'button', { g: .55, pan: .3 });
  // 去掉占位
  for (let i = EV.length - 1; i >= 0; i--) if (EV[i].s === 'bed' && !EV[i].d) EV.splice(i, 1);
})();
