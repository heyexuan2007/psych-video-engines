// 《蔡格尼克效应》整片，约 48 秒，十一句字幕
// 0–5.3 电视倒计时 → 点下一集 → 02:47｜5.3–8.3 停在缺口、钻进缺口
// 8.3–25.4 实验墙：1927 → 20 个任务 → 泥狗被喊停 → +90% → 时间线 → +90% 短路熄灭
// 25.4–29.5 泥狗回来补完尾巴，环合上｜29.5–32.5 红点 / 99% / 下集更精彩｜32.5–39.4 睡前：清单一条条合上环，−9 分钟
window.DUR = 48.4;
(() => {
  // ================= 字幕 =================
  cap('c1', '这集停在最要命的一秒', 0.15, 2.75, '最要命');
  cap('c2', '你的手，已经点了下一集', 2.9, 5.15, '下一集');
  cap('c3', '不是剧多好看，是它没演完', 5.3, 7.9, '没演完');
  cap('c4', '1927 年，每人发二十个小任务', 8.1, 12.2, '二十个', NE.amber);
  cap('c5', '每人一半的任务，做到最投入时被喊停', 12.4, 17.05, '被喊停', NE.red);
  cap('c6', '他们事后回忆：没做完的任务，比做完的更能记住', 17.2, 22.8, '更能记住');
  cap('c7', '后来有人重做这个实验，发现之前的结论：', 22.95, 27.9, '重做');
  cap('c7b', '“没做完的任务会被记得更牢”，是站不住的', 28.05, 33.05, '站不住', NE.red);
  cap('c8', '站得住的是：没做完，就想回去做完', 33.25, 37.4, '回去做完', NE.green);
  cap('c9', '红点、99%、下集预告，都靠它', 37.55, 41.5, '都靠它');
  cap('c10', '睡前脑子停不下来，也是它', 41.65, 44.1, '停不下来', NE.violet);
  cap('c11', '把明天的事写下来，平均早 9 分钟睡着', 44.25, 48.25, '早 9 分钟', NE.cyan);

  // ================= 变速表：画面按原时间线写，实验段放慢 =================
  // OUT 是成片时间，FILM 是画面时间线；最后一段之后整体往后推 7.8 秒
  const OUT = [0, 12.3, 17.1, 22.9, 28.0, 31.1, 33.1, 37.3, 41.5], FILM = [0, 12.3, 16.8, 21.2, 23.7, 24.0, 25.3, 29.5, 32.5];
  const pw = (xs, ys, v) => { if (v >= xs[xs.length - 1]) return ys[ys.length - 1] + (v - xs[xs.length - 1]); for (let i = 1; i < xs.length; i++) if (v < xs[i]) return lerp(ys[i - 1], ys[i], (v - xs[i - 1]) / (xs[i] - xs[i - 1])); return ys[0]; };
  window.WARP = t => pw(OUT, FILM, t);     // 成片时间 → 画面时间
  const INV = f => pw(FILM, OUT, f);       // 画面时间 → 成片时间（音效用）

  // 全片环境声
  ev(0, 'rainbed', { d: 40.8, vary: 0 });
  ev(0, 'cityhum', { d: 40.8, vary: 0 });

  // ================= 电视里的几集 =================
  const TV = { x: 200, y: 170, w: 720, h: 450 };
  /** 电视屏里的画面（相对电视左上角）；op: 门打开的进度 */
  function tvShow(t, kind, a, op = 0) {
    if (a <= .01) return;
    at(TV.x, TV.y, 1, 0, () => {
      if (kind === 'door') {
        const dx = 400, dy = 62, dw = 190, dh = 340, open = E.io(op);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= a;
        const lg = ctx.createLinearGradient(dx + 40, 0, dx - 220, 0); lg.addColorStop(0, `rgba(255,190,90,${.5 + open * .4})`); lg.addColorStop(1, 'rgba(255,190,90,0)');
        const sw = 34 + open * 120;
        ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(dx + sw, dy + 4); ctx.lineTo(dx + sw, dy + dh); ctx.lineTo(dx - 230 - open * 60, dy + dh + 4); ctx.lineTo(dx + 10, dy + 4); ctx.closePath(); ctx.fill();
        if (open > 0) { ctx.fillStyle = `rgba(255,220,160,${open * .35})`; ctx.fillRect(dx + 4, dy + 4, sw - 4, dh - 6); }
        ctx.restore();
        tube(poly([[dx, dy + dh], [dx, dy], [dx + dw, dy], [dx + dw, dy + dh]]), NE.amber, 8, a);
        tube(() => { ctx.moveTo(dx + sw, dy + 8); ctx.lineTo(dx + sw, dy + dh - 4); }, NE.white, 5, a);
        const fx = lerp(160, 40, open);   // 门板往里转
        tube(poly([[dx + 46 + open * 120, dy + 10], [dx + fx + open * 120 + (1 - open) * 0, dy + 34], [dx + fx + open * 120, dy + dh - 30], [dx + 46 + open * 120, dy + dh - 6], [dx + 46 + open * 120, dy + 10]]), NE.amber, 6, a);
        tube(() => { ctx.moveTo(dx + 79 + open * 100, dy + 190); ctx.arc(dx + 70 + open * 100, dy + 190, 9, 0, Math.PI * 2); }, NE.amber, 5, a);
        const walk = seg(op, .3, 1);
        if (walk < 1) figure(240 + walk * 190, 148, 1, NE.pink, a * (1 - walk), walk > 0 ? { pose: 'walk', phase: walk * 9 } : { pose: 'reach', reach: [200, 96] });
      } else if (kind === 'phone') {
        tube(() => { ctx.roundRect(300, 70, 150, 290, 26); }, NE.cyan, 7, a);
        tube(() => { ctx.moveTo(355, 330); ctx.lineTo(395, 330); }, NE.cyan, 6, a);
        neonText('?', 375, 245, 120, NE.pink, a * flick(t * 3, 4, .3), { weight: 800 });
        [0, 1, 2].forEach(i => { const r = 110 + i * 40, wv = (Math.sin(t * 20 - i) > 0) ? 1 : .2; tube(() => ctx.arc(375, 215, r, -.5, .5), NE.white, 5, a * wv); tube(() => ctx.arc(375, 215, r, Math.PI - .5, Math.PI + .5), NE.white, 5, a * wv); });
      } else if (kind === 'cliff') {
        tube(poly([[40, 300], [420, 300], [440, 330], [430, 430]]), NE.cyan, 7, a);
        figure(400, 150, .95, NE.pink, a, { pose: 'stand', rot: .18 });
        [0, 1, 2].forEach(i => { const u = ((t * 1.3 + i * .33) % 1); tube(() => { ctx.rect(440 + i * 14, 320 + u * 110, 8, 8); }, NE.cyan, 4, a * (1 - u)); });
      } else if (kind === 'letter') {
        tube(() => { ctx.rect(200, 170, 330, 210); }, NE.amber, 7, a);
        tube(poly([[200, 170], [365, 290], [530, 170]]), NE.amber, 6, a);
        tube(() => { ctx.rect(240, 70, 250, 150); }, NE.white, 5, a);
        [100, 130, 160].forEach((y, i) => tube(() => { ctx.moveTo(268, y); ctx.lineTo(268 + [190, 150, 90][i], y); }, NE.white, 4, a * .8));
        neonText('?', 600, 250, 140, NE.pink, a * flick(t * 2, 9, .2), { weight: 800 });
      }
    });
  }
  function tvFrame(a) {
    tube(() => ctx.roundRect(TV.x, TV.y, TV.w, TV.h, 46), NE.cyan, 10, a);
    [[TV.x + 40, TV.y - 2], [TV.x + TV.w - 40, TV.y - 2], [TV.x + 40, TV.y + TV.h + 2], [TV.x + TV.w - 40, TV.y + TV.h + 2]].forEach(p => clip(...p));
  }
  function staticBurst(t, t0, d = .12) {
    if (t < t0 || t > t0 + d) return;
    const k = Math.floor(t * 60);
    ctx.save(); ctx.beginPath(); ctx.roundRect(TV.x + 8, TV.y + 8, TV.w - 16, TV.h - 16, 40); ctx.clip();
    for (let i = 0; i < 70; i++) { ctx.fillStyle = `rgba(200,230,255,${hash(k * 9 + i) * .35})`; ctx.fillRect(TV.x + hash(k + i * 3.1) * TV.w, TV.y + hash(k * 2 + i) * TV.h, 30 + hash(i + k) * 200, 3); }
    ctx.restore();
  }

  // ================= 镜头 1–2：电视 + 倒计时（0–8.3） =================
  const RC = { x: 1290, y: 436, R: 200 };
  const SWAP = [1.0, 2.0], TAP = 3.3;
  const EPS = [[3.95, 'phone', '第 8 集'], [4.48, 'cliff', '第 9 集'], [5.02, 'letter', '第 10 集']];
  const CLK = [[3.8, '00:30'], [4.05, '00:58'], [4.3, '01:26'], [4.55, '01:55'], [4.8, '02:21'], [5.02, '02:47']];
  function tvScene(t) {
    // 镜头：5.6 起慢慢推向环，7.55 起钻进缺口
    const gapA = -Math.PI / 2 + Math.PI * 2 * .91, gx = RC.x + Math.cos(gapA) * RC.R, gy = RC.y + Math.sin(gapA) * RC.R;
    const push = E.sine(seg(t, 5.6, 7.55)), dive = E.in(seg(t, 7.55, 8.3));
    const cx = lerp(lerp(960, 1200, push), gx, dive), cy = lerp(lerp(430, 410, push), gy, dive), s = lerp(1, 1.42, push) * Math.pow(16, dive);
    ctx.save(); cam(cx, cy, s);
    const P = 1 - dive * .9;
    wall(.9 * P + .1);
    // 墙上光晕
    glow(560, 400, 520, NE.cyan, .32 * P);
    const ringOn = t < 3.55 ? 1 : t < 5.35 ? powerOff(t, 3.55, 2, .3) : powerOn(t, 5.35, 6, .3);
    glow(RC.x, RC.y, 430, NE.amber, .38 * P * (t < 5.35 ? 1 : E.out(seg(t, 5.35, 5.7))));
    // 电视
    tvFrame(flick(t, 1));
    tube(() => { ctx.moveTo(258, 222); ctx.lineTo(258, 262); ctx.moveTo(282, 222); ctx.lineTo(282, 262); }, NE.white, 7, t < TAP ? .85 : 0);
    // 屏里
    if (t < 3.95) tvShow(t, 'door', flick(t, 2), seg(t, TAP + .05, 3.9));
    else { const e = [...EPS].reverse().find(x => t >= x[0]); tvShow(t, e[1], powerOn(t, e[0] + .05, 3, .12)); }
    EPS.forEach(([t0]) => staticBurst(t, t0 - .04));
    const epn = t < 3.95 ? '第 7 集' : [...EPS].reverse().find(x => t >= x[0])[2];
    boxText(epn, TV.x + TV.w - 70, TV.y + 56, 26, NE.cyan, .8, { align: 'right' });
    // 招牌：下集更精彩（“精”字接触不良）
    const S = '下集更精彩'; ctx.save(); ctx.font = `700 64px ${SERIF}`; const sw = ctx.measureText(S).width; ctx.restore();
    let sx = 560 - sw / 2;
    [...S].forEach((ch, i) => { ctx.save(); ctx.font = `700 64px ${SERIF}`; const cw = ctx.measureText(ch).width; ctx.restore(); neonText(ch, sx + cw / 2, 712, 64, NE.pink, i === 3 ? buzz(t, 12) * .7 : flick(t, 20 + i), { font: SERIF }); sx += cw; });
    glow(560, 690, 300, NE.pink, .25 * P);
    // 倒计时环
    let frac;
    if (t < TAP) frac = .45 + .1 * t;
    else if (t < 5.35) frac = lerp(.45 + .1 * TAP, 1, E.out(seg(t, TAP, TAP + .08)));
    else frac = Math.min(.82, lerp(0, .82, E.out(seg(t, 5.45, 6.2))));
    const stalled = t > 6.2 && t < 7.7;
    const ra = (t < TAP ? flick(t, 5) : t < 3.45 ? 1.6 : 1) * ringOn * (stalled ? buzz(t, 8) : 1);
    if (ringOn > .01 || t < 5.35) ring(RC.x, RC.y, RC.R, frac, NE.amber, ra, { w: 13, tip: stalled, t, seed: 4 });
    // 环里：倒数数字（S1）/ 未完待续（S2）
    if (t < TAP + .25) {
      const d = t < SWAP[0] ? '5' : t < SWAP[1] ? '4' : '3', sw0 = t < SWAP[0] ? 0 : t < SWAP[1] ? SWAP[0] : SWAP[1];
      const da = (sw0 ? powerOn(t, sw0, 7, .14) : 1) * (t < TAP ? 1 : powerOff(t, TAP, 3, .2));
      numTube(d, RC.x + 6, RC.y + 6, 250, NE.white, da, { w: 14 });
    }
    neonText('下一集', RC.x, RC.y - RC.R - 34, 46, NE.cyan, (t < 3.6 ? flick(t, 9) : t < 5.35 ? powerOff(t, 3.6, 5, .2) : powerOn(t, 5.4, 8, .3)), { weight: 600 });
    if (t > 5.8) neonText('未完待续', RC.x, RC.y + 30, 74, NE.pink, powerOn(t, 5.85, 10, .3) * buzz(t, 13), { weight: 700, id: 'Lwwdx', vis: t > 6.15 && t < 7.9 ? 1 : 0 });
    // 钟：00:30 → 02:47
    if (t >= 3.8 && t < 5.6) {
      const c = [...CLK].reverse().find(x => t >= x[0]);
      const ca = (t < 5.2 ? 1 : powerOff(t, 5.2, 4, .25)) * powerOn(t, 3.8, 11, .15);
      const big = c[1] === '02:47' ? 1 + .08 * Math.exp(-(t - 5.02) * 8) : 1;
      at(RC.x, RC.y, big, 0, () => numTube(c[1], 0, 0, 150, NE.red, ca, { w: 12 }));
      glow(RC.x, RC.y, 420, NE.red, .4 * ca);
    }
    ctx.restore();
    // 钻缺口：越钻越黑
    if (dive > 0) { ctx.fillStyle = `rgba(0,0,0,${E.in(seg(t, 7.7, 8.25))})`; ctx.fillRect(0, 0, W, H); }
  }
  SCENES.push({ t0: 0, t1: 8.3, draw: tvScene });
  // 观众的手：从右下伸进来点了一下（地面之前的前景层）
  const OVERS = [];
  OVERS.push(t => {
    if (t < 2.75 || t > 4.1) return;
    const inP = E.out(seg(t, 2.75, TAP)), outP = E.in(seg(t, TAP + .12, 4.0)), press = Math.exp(-Math.abs(t - TAP) * 30) * 18;
    const x = lerp(1760, RC.x + 30, inP) + outP * 420, y = lerp(1120, RC.y + 70, inP) + outP * 520 + press;
    hand(x, y, 1.05, NE.white, .95);
  });
  // 声音：S1
  ev(0, 'neonhum', { d: 5.4, g: .5 });
  SWAP.forEach(x => ev(x, 'relay', { g: .7, pan: .35 }));
  ev(2.75, 'swish', { g: .4, pan: .5 });
  ev(TAP, 'tap', { g: .9, pan: .35 }); ev(TAP + .02, 'snap', { g: .8, pan: .35 }); ev(TAP + .05, 'ding', { f: 1.0, g: .5, pan: .35 });
  ev(TAP + .06, 'doorcreak', { g: .45, pan: -.4 });
  ev(3.55, 'tubeoff', { g: .5, pan: .35 });
  EPS.forEach(([x]) => ev(x - .04, 'static', { g: .55, pan: -.4 }));
  CLK.forEach(([x], i) => ev(x, 'flip', { g: .55 + i * .05, pan: .35 }));
  ev(5.02, 'clunk', { g: .9, pan: .2 }); ev(5.02, 'boom', { g: .6 });
  // 声音：S2
  ev(5.35, 'strike', { g: .7, pan: .35 });
  ev(5.45, 'chargeup', { d: .75, g: .5, pan: .35 });
  ev(6.2, 'stall', { g: .75, pan: .35 });
  ev(5.85, 'zap', { g: .5, pan: .3 });
  ev(6.2, 'gapbuzz', { d: 2.0, g: .7, pan: .3 });
  ev(7.5, 'dive', { g: .8 });

  // ================= 镜头 3–6：实验墙（8.3–25.4） =================
  const NAMES = ['box', 'dog', 'puzzle', 'math', 'beads', 'star', 'house', 'flower'];
  const CUT = [1, 1, 0, 0, 1, 0, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 0, 1];   // 被打断的十个（第 2 个是泥狗）
  const CELLS = CUT.map((c, i) => ({ i, x: 760 + (i % 5) * 190, y: 200 + Math.floor(i / 5) * 145, name: i === 1 ? 'dog' : NAMES[(i * 3 + 1) % 8 === 1 ? 2 : (i * 3 + 1) % 8], cut: !!c }));
  const DOG = CELLS[1];
  // 狗的笔画里尾巴是最后一笔：画到尾巴之前的比例
  const DOGSTOP = (() => { const L = s => s.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - s[i][0], p[1] - s[i][1]), 0); const all = ICON.dog.map(L), tot = all.reduce((a, b) => a + b, 0); return (tot - all[all.length - 1]) / tot - .002; })();
  const LIT0 = 8.6, RES0 = 15.3, RES_D = .07;
  const resT = i => RES0 + i * RES_D;
  const recallT = k => 17.05 + k * .07;
  const PAPERS = Array.from({ length: 22 }, (_, i) => ({ x: 340 + hash(i * 3.3) * 1160, y: 506 - hash(i * 7.1) * 46, t: 21.85 + i * .075 }));
  const KILLT = [24.75, 24.5, 24.25, 24.0];
  function labScene(t) {
    // 镜头：12.3–12.95 推到泥狗，14.6–15.25 拉回
    const zin = E.io(seg(t, 12.3, 12.95)), zout = E.io(seg(t, 14.6, 15.25)), z = zin * (1 - zout);
    ctx.save(); cam(lerp(960, DOG.x, z), lerp(430, DOG.y + 20, z), lerp(1, 2.7, z));
    wall(.3 + .6 * E.out(seg(t, 8.25, 8.7)));
    // ---- 1927 + 名字 ----
    const y27 = t < 16.85 ? powerOn(t, 8.3, 21, .35) : powerOff(t, 16.85, 21, .3);
    if (y27 > 0 || t < 16.85) {
      glow(390, 300, 380, NE.amber, .4 * (t < 16.85 ? E.out(seg(t, 8.3, 8.7)) : 1 - E.out(seg(t, 16.85, 17.15))));
      numTube('1927', 390, 300, 170, NE.amber, y27 * flick(t, 22), { w: 13, id: 'L1927' });
      boxText('心理学家 蔡格尼克', 390, 462, 36, NE.cyan, (t < 16.85 ? powerOn(t, 8.8, 23, .3) : powerOff(t, 16.85, 24, .3)), { id: 'Lname' });
    }
    // ---- 任务格子 ----
    const gm = E.io(seg(t, 17.0, 17.6)), gOff = powerOff(t, 21.15, 31, .35);
    ctx.save();
    ctx.translate(lerp(0, 1235 - 1140 * .72, gm), lerp(0, 322 - 418 * .72, gm)); ctx.scale(lerp(1, .72, gm), lerp(1, .72, gm));
    if (t < 21.6) CELLS.forEach(c => {
      const on = powerOn(t, LIT0 + c.i * .12, 40 + c.i, .25) * gOff;
      if (on <= 0 && t < LIT0 + c.i * .12) { ring(c.x, c.y, 62, 0, NE.amber, 0, { w: 6, clips: false }); return; }
      let col = NE.amber, ia = on, ip = E.out(seg(t, LIT0 + c.i * .12, LIT0 + c.i * .12 + .4)), rf = 0, ra = 0, tip = false;
      if (c === DOG) {   // 泥狗：重新捏 → 尾巴前被喊停
        if (t >= 12.55) ip = Math.min(DOGSTOP, seg(t, 12.6, 13.85));
      }
      if (t >= resT(c.i)) {
        const u = seg(t, resT(c.i), resT(c.i) + .25);
        if (c.cut) { if (c !== DOG) ip = lerp(1, .55, E.out(u)); rf = .62 * E.out(u); ra = buzz(t, c.i); col = NE.pink; ia = on * (.7 + .3 * buzz(t, c.i + 50)); tip = true; }
        else { rf = E.out(u); ra = 1; ia = on * lerp(1, .22, seg(t, resT(c.i) + .3, resT(c.i) + .7)); ra = ia; }
      } else if (c === DOG && t >= 13.85) { rf = .62 * E.out(seg(t, 13.85, 14.1)); ra = buzz(t, 1); col = NE.pink; tip = true; }
      // 回忆：没做完的一个个再亮一下
      const k = CELLS.filter(x => x.cut).indexOf(c);
      if (c.cut && k >= 0 && t > recallT(k)) ia *= 1 + .6 * Math.exp(-(t - recallT(k)) * 6);
      if (c.cut && t > 15.2) glow(c.x, c.y, 120, NE.pink, .25 * on);
      ring(c.x, c.y, 62, rf, col, ra * on, { w: 6, tip: tip && t < 21.2, t, seed: c.i, clips: false });
      icon(c.name, c.x, c.y, .92, col, ia, ip, { w: 5, tip: c === DOG && t > 12.6 && t < 13.85, t, ghost: c === DOG && t > 12.55 });
    });
    ctx.restore();
    // 喊停
    if (t > 13.8 && t < 15.0) {
      const sa = powerOn(t, 13.85, 61, .08) * (t < 14.7 ? 1 : powerOff(t, 14.7, 62, .25));
      at(DOG.x + 92, DOG.y - 50, 1 + .25 * Math.exp(-(t - 13.85) * 14), -.12, () => neonText('停！', 0, 0, 62, NE.red, sa, { weight: 900 }));
      glow(DOG.x + 92, DOG.y - 70, 160, NE.red, .5 * sa);
    }
    // ---- +90% ----
    const pPos = E.io(seg(t, 21.3, 21.95));
    const px = lerp(480, 960, pPos), py = lerp(300, 300, pPos), ph = lerp(190, 210, pPos);
    if (t > 17.5) {
      const on = powerOn(t, 17.55, 71, .3);
      const shake = t > 23.75 && t < 24.9 ? (hash(Math.floor(RT * 40)) - .5) * 6 : 0;
      const each = [0, 1, 2, 3].map(i => {
        let a = on * flick(t, 72 + i);
        if (t > 23.75) a *= buzz(t * 1.5, 80 + i) * 1.1;
        return a * powerOff(t, KILLT[i], 90 + i, .28);
      });
      const fall = seg(t, 24.25, 24.6);
      glow(px, py, 460, NE.pink, .5 * E.out(seg(t, 17.55, 17.95)) * (t > 23.75 ? Math.max(...each) : 1));
      at(shake, 0, 1, 0, () => numTube('+90%', px, py, ph, NE.pink, each, { w: 15, id: 'L90', vis: t > 17.85 && t < 24.0 ? 1 : 0, hide: [false, false, t > 24.25, false] }));
      // “0”裂开：右半截还挂在墙上
      if (t > 24.25) {
        const s = ph / 200, w0 = numWidth('+90%', ph), x0 = px - w0 / 2 + (112 + 128) * s + (128 - 28) * s / 2;
        at(x0, py, s, 0, () => tube(() => { ctx.ellipse(0, 0, 46, 98, 0, -Math.PI * .45, Math.PI * .55); }, NE.pink, 15 / s, 0));
      }
      KILLT.forEach((k, i) => { if (t > k - .05 && t < k + .35) { const s = ph / 200, w0 = numWidth('+90%', ph); let xx = px - w0 / 2; for (let j = 0; j < i; j++) xx += advOf('+90%'[j]) * s; spark(xx + (advOf('+90%'[i]) - 28) * s / 2, py + 20, t, 100 + i, 12, NE.pink, 70); } });
      if (t > 17.5 && t < 21.2) boxText('没做完的任务', px, py - ph / 2 - 40, 40, NE.amber, powerOn(t, 17.8, 74, .3) * (t < 21.1 ? 1 : 0), { id: 'Lmw', vis: t > 18.1 && t < 21.1 ? 1 : 0 });
    }
    // ---- 32 个人里 26 个 ----
    if (t > 18.4 && t < 21.6) {
      const fo = powerOff(t, 21.15, 77, .35);
      for (let i = 0; i < 32; i++) {
        const r = Math.floor(i / 16), c = i % 16, x = 950 + c * 39, y = 572 + r * 84;
        const lit = i < 26 ? powerOn(t, 18.6 + i * .06, 200 + i, .12) : 0;
        figure(x, y, .23, i < 26 ? NE.pink : NE.white, lit * fo, { w: 3.5 });
      }
      boxText('32 人里 26 人', 480, 560, 44, NE.cyan, powerOn(t, 18.65, 78, .3) * fo, { id: 'L26', vis: t > 18.95 && t < 21.15 ? 1 : 0 });
    }
    // ---- 时间线：一摞摞重做的论文 ----
    if (t > 21.6) {
      const lp = E.out(seg(t, 21.7, 23.5));
      tube(poly([[300, 560], [lerp(300, 1540, lp), 560]]), NE.cyan, 6, powerOn(t, 21.7, 120, .2));
      [[1927, 300], [1950, 610], [1975, 920], [2000, 1230], [2025, 1540]].forEach(([y, x], i) => {
        const on = powerOn(t, 21.7 + i * .42, 130 + i, .15);
        tube(poly([[x, 548], [x, 572]]), NE.cyan, 5, on);
        boxText(String(y), x, 612, i === 4 ? 40 : 30, i === 4 ? NE.white : NE.cyan, on * (i === 4 ? 1 : .75));
      });
      PAPERS.forEach((p, i) => { const on = powerOn(t, p.t, 300 + i, .12); at(p.x, p.y, 1, (hash(i) - .5) * .3, () => { tube(() => ctx.rect(-14, -18, 28, 36), NE.cyan, 3, on * .8); tube(() => { ctx.moveTo(-7, -7); ctx.lineTo(7, -7); ctx.moveTo(-7, 1); ctx.lineTo(7, 1); ctx.moveTo(-7, 9); ctx.lineTo(3, 9); }, NE.cyan, 2, on * .6); }); });
      boxText('2025 年 汇总研究', 1360, 672, 36, NE.cyan, powerOn(t, 23.3, 140, .3), { id: 'L2025', vis: t > 23.6 ? 1 : 0 });
    }
    ctx.restore();
  }
  SCENES.push({ t0: 8.3, t1: 25.4, draw: labScene });
  TRANS.push({ t0: 8.05, t1: 8.35, a: tvScene, b: labScene, kind: TR.fade });
  window.FLOORA = t => clamp(1 - seg(t, 7.6, 8.0) + seg(t, 8.15, 8.45));
  // 掉到地上的那截灯管
  OVERS.push(t => {
    if (t < 24.25 || t > 25.4) return;
    const ph = 210, s = ph / 200, w0 = numWidth('+90%', ph), x0 = 960 - w0 / 2 + (112 + 128) * s + (128 - 28) * s / 2;
    const u = seg(t, 24.25, 24.6), y = lerp(300 + 20, FLOOR + 26, u * u), x = x0 - 30 * u, rot = u * 1.9;
    if (t < 24.6) at(x, y, s, rot, () => tube(() => { ctx.ellipse(0, 0, 46, 98, 0, Math.PI * .55, Math.PI * 1.55); }, NE.pink, 15 / s, 0));
    else {   // 碎了
      const r = rng(5), d = seg(t, 24.6, 24.9);
      for (let i = 0; i < 14; i++) { const a = r() * Math.PI, sp = 40 + r() * 150; at(x + Math.cos(a) * sp * E.out(d) * (r() < .5 ? -1 : 1), FLOOR + 30 + r() * 20, 1, r() * 3, () => { ctx.strokeStyle = 'rgba(220,225,255,.35)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(8 * r(), 4); ctx.stroke(); }); }
      if (d < 1) spark(x, FLOOR + 30, t, 9, 10, NE.pink, 50);
    }
  });
  // 声音：S3–S6
  ev(8.25, 'strike', { g: .6, pan: -.4 }); ev(8.3, 'clunk', { g: .7, pan: -.4 });
  ev(8.3, 'neonhum', { d: 17.1, g: .45 });
  ev(8.8, 'zap', { g: .35, pan: -.4 });
  CELLS.forEach(c => ev(LIT0 + c.i * .12, 'tick', { f: 1 + c.i * .035, g: .35, pan: (c.x - 960) / 1100 }));
  ev(12.3, 'zoom', { g: .5 });
  ev(12.6, 'scribble', { d: 1.25, g: .55, pan: 0 });
  ev(13.85, 'stopclack', { g: 1.0, pan: .15 });
  ev(13.86, 'cutbuzz', { d: 1.2, g: .35 });
  ev(14.6, 'zoomout', { g: .45 });
  CELLS.forEach(c => ev(resT(c.i), c.cut ? 'cutoff' : 'softding', { f: c.cut ? 1 : 1 + (c.i % 5) * .12, g: c.cut ? .45 : .32, pan: (c.x - 960) / 1100 }));
  ev(15.35, 'gapbuzz', { d: 5.8, g: .32, pan: .35 });
  ev(16.85, 'tubeoff', { g: .45, pan: -.5 });
  ev(17.0, 'slide', { g: .4, pan: .4 });
  CELLS.filter(c => c.cut).forEach((c, k) => ev(recallT(k), 'ping', { f: 1 + k * .06, g: .3, pan: .45 }));
  ev(17.55, 'slam', { g: 1.0, pan: -.4 }); ev(17.55, 'transformer', { d: 3.6, g: .45, pan: -.3 });
  for (let i = 0; i < 26; i++) ev(18.6 + i * .06, 'tick', { f: 1.4 + i * .02, g: .22, pan: .4 });
  ev(21.15, 'powerdown', { g: .5 });
  ev(21.3, 'slide', { g: .35 });
  PAPERS.forEach((p, i) => ev(p.t, 'paper', { g: .3, pan: (p.x - 960) / 1100 }));
  ev(23.3, 'zap', { g: .45, pan: .5 });
  ev(23.7, 'overload', { d: 1.2, g: .6 });
  KILLT.forEach((k, i) => ev(k, 'short', { g: .75, pan: [-.15, -.05, .05, .15][i] }));
  ev(24.6, 'glass', { g: .8, pan: -.05 });

  // ================= 镜头 7：泥狗回来补完尾巴（25.4–29.5） =================
  const DG = { x: 980, y: 400, s: 3.4 }, RG = { x: 980, y: 380, R: 222 };
  const CLOSE = 27.95;
  function dogScene(t) {
    const pw = powerOn(t, 25.5, 5, .4);
    const rest = t < 28.3 ? 1 : lerp(1, .32, E.io(seg(t, 28.3, 29.3)));
    const pwS = E.out(seg(t, 25.5, 25.95));
    wall(.25 + .65 * pwS);
    glow(RG.x, RG.y, 520, t < CLOSE ? NE.pink : NE.amber, .45 * pwS * rest);
    // 地线
    tube(poly([[150, 536], [700, 536]]), NE.cyan, 6, pw * .6 * rest);
    // 环：没合上的，缺口在左上；合上后不再抖
    const fr = t < CLOSE ? .8 : lerp(.8, 1, E.out(seg(t, CLOSE, CLOSE + .2)));
    const ra = (t < CLOSE ? buzz(t, 31) : t < CLOSE + .2 ? 1.6 : 1) * pw * rest;
    ring(RG.x, RG.y, RG.R, fr, t < CLOSE ? NE.pink : NE.amber, ra, { w: 13, tip: t < CLOSE, t, seed: 31 });
    // 泥狗：尾巴之前都在；27.25 起尾巴被补上
    const tail = seg(t, 27.25, 27.85), base = ICON.dog.slice(0, -1);
    at(DG.x, DG.y, DG.s, 0, () => {
      strokes(base, t < CLOSE ? NE.pink : NE.amber, 6 / DG.s, (t < CLOSE ? buzz(t * .8, 33) * .4 + .6 : 1) * pw * rest, 1);
      strokes([ICON.dog[ICON.dog.length - 1]], NE.amber, 6 / DG.s, pw * rest * (t < CLOSE ? 1.2 : 1), tail, { ghost: true, tip: true, tipT: t });
    });
    // 人走回来
    const wk = seg(t, 25.8, 27.0), hx = lerp(180, 720, E.sine(wk));
    const reach = E.out(seg(t, 27.0, 27.25)), tailEnd = cut(ICON.dog[ICON.dog.length - 1], Math.max(.02, tail)).slice(-1)[0];
    const tip = [DG.x + tailEnd[0] * DG.s, DG.y + tailEnd[1] * DG.s];
    const fpose = t < 27.0 ? { pose: 'walk', phase: wk * 14 + 1.2 } : { pose: 'reach', reach: [lerp(30, tip[0] - hx, reach), lerp(130, tip[1] - 300, reach)] };
    figure(hx, 300, 1, NE.white, pw * rest * flick(t, 35), fpose);
    // ✓
    if (t > CLOSE + .1) { const ca = powerOn(t, CLOSE + .12, 36, .2) * rest; at(RG.x + 190, RG.y - 190, 1, 0, () => tube(poly([[-30, 0], [-8, 24], [36, -30]]), NE.green, 12, ca)); glow(RG.x + 190, RG.y - 190, 140, NE.green, .4 * ca); }
  }
  SCENES.push({ t0: 25.4, t1: 29.5, draw: dogScene });
  TRANS.push({ t0: 25.3, t1: 25.5, a: labScene, b: dogScene, kind: (p, A, B) => { if (p < .5) { ctx.globalAlpha = 1 - p * 2; ctx.drawImage(A, 0, 0); ctx.globalAlpha = 1; } } });
  ev(25.3, 'blackout', { g: .95 });
  ev(25.5, 'strike', { g: .6 });
  ev(25.6, 'gapbuzz', { d: 2.36, g: .55, pan: .1 });
  for (let i = 0; i < 4; i++) ev(25.85 + i * .3, 'step', { g: .4, pan: lerp(-.6, -.15, i / 3) });
  ev(27.0, 'swish', { g: .25, pan: -.1 });
  ev(27.25, 'scribble', { d: .6, g: .55, pan: -.1 });
  ev(CLOSE, 'closeloop', { g: 1.0 });
  ev(CLOSE + .12, 'ding', { f: 1.5, g: .5, pan: .3 });
  ev(28.3, 'relief', { d: 1.2, g: .5 });

  // ================= 镜头 8：红点 / 99% / 下集更精彩（29.5–32.5） =================
  const STOPS = [[29.5, 960], [30.45, 960], [30.72, 2880], [31.42, 2880], [31.69, 4800], [33.2, 4800]];
  function camX(t) { for (let i = 1; i < STOPS.length; i++) if (t < STOPS[i][0]) { const [t0, x0] = STOPS[i - 1], [t1, x1] = STOPS[i]; return lerp(x0, x1, E.io(seg(t, t0, t1))); } return 4800; }
  function montage(t) {
    const x = camX(t), v = Math.abs(camX(t + .01) - x) / .01;
    ctx.save(); cam(x, 430, 1);
    wall(.9);
    // 1 红点 99+
    glow(920, 430, 440, NE.cyan, .3); glow(1090, 270, 280, NE.red, .55);
    tube(() => ctx.roundRect(780, 290, 290, 290, 64), NE.cyan, 11, flick(t, 50));
    tube(() => { ctx.moveTo(860, 400); ctx.roundRect(850, 375, 150, 100, 34); ctx.moveTo(880, 475); ctx.lineTo(866, 510); ctx.lineTo(910, 475); }, NE.white, 8, flick(t, 51));
    const pul = 1 + .06 * Math.sin(t * 14);
    at(1070, 300, pul, 0, () => {
      ctx.save(); ctx.shadowColor = NE.red; ctx.shadowBlur = 50; ctx.fillStyle = '#e8243a'; ctx.beginPath(); ctx.arc(0, 0, 78, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      tube(() => ctx.arc(0, 0, 78, 0, Math.PI * 2), NE.red, 9, 1, { glass: false });
      ctx.save(); ctx.font = `900 64px ${SANS}`; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(120,0,20,.9)'; ctx.shadowBlur = 6; ctx.fillText('99+', 0, 23); ctx.restore();
    });
    // 2 进度条卡在 99%
    const X2 = 2880, L = 860, bx = X2 - L / 2;
    glow(X2, 420, 520, NE.amber, .35);
    tube(() => ctx.roundRect(bx, 390, L, 76, 38), NE.cyan, 8, flick(t, 52));
    tube(poly([[bx + 34, 428], [bx + 34 + (L - 68) * .99, 428]]), NE.amber, 30, 1, { glass: false });
    tube(poly([[bx + 34 + (L - 68) * .99, 428], [bx + L - 34, 428]]), NE.amber, 30, 0);
    spark(bx + 34 + (L - 68) * .99, 428, t, 52, 6, NE.amber, 30);
    numTube('99%', X2 + 250, 290, 120, NE.amber, buzz(t, 53) * .3 + .7, { w: 10 });
    // 3 下集更精彩
    const X3 = 4800;
    glow(X3, 360, 480, NE.cyan, .3); glow(X3, 650, 300, NE.pink, .3);
    tube(() => ctx.roundRect(X3 - 300, 180, 600, 360, 40), NE.cyan, 10, flick(t, 54));
    at(X3 - 300, 180, .82, 0, () => at(-TV.x, -TV.y, 1, 0, () => tvShow(t, 'letter', flick(t, 55))));
    neonText('下集更精彩', X3, 660, 70, NE.pink, flick(t, 56), { font: SERIF });
    ring(X3 + 300, 190, 56, .7, NE.amber, buzz(t, 57), { w: 7, tip: true, t, seed: 57, clips: false });
    ctx.restore();
    // 甩镜头时的速度线
    if (v > 1500) { const k = Math.floor(t * 60); ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 26; i++) { ctx.fillStyle = `rgba(220,230,255,${.05 + hash(k + i) * .08})`; ctx.fillRect(hash(i * 3 + k) * W, hash(i * 7.7) * FLOOR, 200 + hash(i + k * 2) * 500, 2); } ctx.restore(); }
  }
  SCENES.push({ t0: 29.5, t1: 32.45, draw: montage });
  TRANS.push({ t0: 29.42, t1: 29.72, a: dogScene, b: montage, kind: (p, A, B) => TR.whip(p, A, B, 1) });
  ev(29.4, 'whip', { g: .6 }); ev(29.72, 'badge', { g: .75, pan: .1 });
  ev(30.42, 'whip', { g: .55 }); ev(30.74, 'stuckload', { d: .6, g: .5 });
  ev(31.4, 'whip', { g: .55 }); ev(31.72, 'teaser', { g: .55 });

  // ================= 镜头 9：睡前（32.45–39.4） =================
  const THO = [{ x: 520, y: 250, ic: 'chat', col: NE.cyan, t: 32.95, fr: .68 }, { x: 710, y: 215, ic: 'doc', col: NE.amber, t: 33.35, fr: .74 }, { x: 900, y: 250, ic: 'bang', col: NE.pink, t: 33.75, fr: .62 }];
  const WRITE = [35.4, 35.85, 36.3], WD = .4, REV = 37.0;
  function tIcon(kind, x, y, s, col, a) {
    at(x, y, s, 0, () => {
      const w = 6 / s;
      if (kind === 'chat') tube(() => { ctx.roundRect(-30, -24, 60, 40, 14); ctx.moveTo(-14, 16); ctx.lineTo(-20, 30); ctx.lineTo(-2, 16); }, col, w, a);
      else if (kind === 'doc') tube(() => { ctx.moveTo(-20, -30); ctx.lineTo(10, -30); ctx.lineTo(22, -18); ctx.lineTo(22, 30); ctx.lineTo(-20, 30); ctx.closePath(); ctx.moveTo(-10, -8); ctx.lineTo(12, -8); ctx.moveTo(-10, 4); ctx.lineTo(12, 4); ctx.moveTo(-10, 16); ctx.lineTo(4, 16); }, col, w, a);
      else tube(() => { ctx.moveTo(0, -28); ctx.lineTo(0, 8); ctx.moveTo(3, 24); ctx.arc(0, 24, 3, 0, Math.PI * 2); }, col, w, a);
    });
  }
  function bedScene(t) {
    const on = powerOn(t, 32.75, 3, .3), dim = lerp(1, .38, E.io(seg(t, REV, REV + .6)));
    const onS = E.out(seg(t, 32.75, 33.15));
    wall(.3 + .6 * onS * (.4 + .6 * dim));
    // 钟
    glow(300, 200, 260, NE.red, .4 * onS * dim);
    numTube('02:47', 300, 200, 96, NE.red, on * flick(t, 60) * lerp(1, .5, E.io(seg(t, REV, REV + .6))), { w: 9 });
    // 床
    const ba = on * dim * flick(t, 61);
    glow(600, 540, 420, NE.violet, .3 * onS * dim);
    tube(poly([[300, 430], [300, 620]]), NE.violet, 9, ba);
    tube(poly([[300, 520], [900, 520], [900, 620]]), NE.violet, 9, ba);
    tube(poly([[300, 566], [900, 566]]), NE.violet, 7, ba * .8);
    tube(() => { ctx.ellipse(372, 506, 52, 16, 0, 0, Math.PI * 2); }, NE.white, 6, ba * .7);
    // 人：躺着，翻来覆去；睡着后闭眼
    const toss = t < 35.2 ? Math.sin(t * 5) * .08 * seg(t, 33.4, 34) : 0;
    const eyes = t < REV + .1 ? 'open' : 'closed';
    const fa = on * flick(t, 62) * (eyes === 'closed' ? .85 : 1);
    at(392, 470, 1, toss, () => {
      tube(() => { ctx.moveTo(38, 0); ctx.arc(0, 0, 38, 0, Math.PI * 2); }, NE.cyan, 7, fa);
      if (eyes === 'open') tube(() => { ctx.moveTo(-10, -6); ctx.arc(-11, -6, 1.5, 0, 7); ctx.moveTo(14, -6); ctx.arc(13, -6, 1.5, 0, 7); }, NE.cyan, 8, fa);
      else tube(() => { ctx.moveTo(-18, -4); ctx.quadraticCurveTo(-11, 3, -4, -4); ctx.moveTo(6, -4); ctx.quadraticCurveTo(13, 3, 20, -4); }, NE.cyan, 5, fa);
      tube(() => { ctx.moveTo(-8, 16); ctx.quadraticCurveTo(2, 20, 10, 15); }, NE.cyan, 4, fa * .8);
    });
    tube(() => { ctx.moveTo(424, 506); ctx.bezierCurveTo(470, 430, 640, 430, 720, 470); ctx.bezierCurveTo(780, 500, 840, 470, 880, 508); }, NE.violet, 9, ba);   // 被子鼓起来
    tube(() => { ctx.moveTo(470, 470); ctx.quadraticCurveTo(520, 448, 560, 470); }, NE.violet, 5, ba * .6);
    // 脑子里没合上的环
    THO.forEach((o, i) => {
      const a0 = powerOn(t, o.t, 70 + i, .2), wt = WRITE[i] + WD;
      const closeU = E.out(seg(t, wt, wt + .15)), off = powerOff(t, wt + .22, 80 + i, .3);
      const a = a0 * off * (t < wt ? buzz(t, 90 + i) : 1.5);
      if (a <= .01 && t > wt) return;
      const bob = Math.sin(t * 2.2 + i) * 6;
      ring(o.x, o.y + bob, 62, lerp(o.fr, 1, closeU), o.col, a, { w: 7, tip: t < wt, t, seed: 90 + i, clips: false });
      tIcon(o.ic, o.x, o.y + bob, .9, o.col, a);
      glow(o.x, o.y, 150, o.col, .3 * a);
      // 念头的小圆点
      [0, 1].forEach(j => tube(() => ctx.arc(lerp(420, o.x, .3 + j * .25), lerp(440, o.y + 70, .3 + j * .25), 5 + j * 3, 0, Math.PI * 2), o.col, 3, a * .7));
    });
    // 便签本：一条条写
    const pad = E.out(seg(t, 35.2, 35.45)) * (1 - E.out(seg(t, 36.75, 36.98))) * flick(t, 95);
    if (pad > 0 || (t > 35.2 && t < REV)) {
      const px = 1100, py = 170;
      glow(1260, 380, 380, NE.white, .2 * E.out(seg(t, 35.2, 35.5)) * (1 - E.out(seg(t, 36.75, 37.0))));
      tube(() => ctx.roundRect(px, py, 330, 420, 22), NE.white, 8, pad);
      for (let k = 0; k < 6; k++) tube(() => ctx.arc(px + 50 + k * 46, py, 9, Math.PI, Math.PI * 2.6), NE.white, 4, pad * .8);
      THO.forEach((o, i) => {
        const y = py + 110 + i * 110, u = seg(t, WRITE[i], WRITE[i] + WD);
        tube(() => ctx.rect(px + 36, y - 22, 40, 40), o.col, 5, pad);
        if (u > 0) {
          tIcon(o.ic, px + 120, y - 2, .55, o.col, pad);
          const pts = []; for (let k = 0; k <= 30; k++) { const xx = px + 160 + k * 4.6; pts.push([xx, y + Math.sin(k * 1.3 + i) * 7 - 2]); }
          strokes([pts], o.col, 5, pad, u, { tip: u < 1, tipT: t });
        }
        if (t > WRITE[i] + WD) tube(poly([[px + 42, y - 2], [px + 54, y + 12], [px + 74, y - 18]]), NE.green, 6, pad * powerOn(t, WRITE[i] + WD, 97 + i, .1));
      });
    }
    // 睡着了：z z
    if (t > REV + .2) [0, 1, 2].forEach(i => { const u = ((t - REV - .2) * .55 + i * .33) % 1; neonText('z', 450 + u * 60 + i * 10, 400 - u * 120, 30 + i * 8, NE.cyan, Math.sin(Math.PI * u) * .9, { weight: 800 }); });
    // −9 分钟
    if (t > REV - .05) {
      const ra = powerOn(t, REV, 98, .25), pop = 1 + .12 * Math.exp(-(t - REV) * 9);
      glow(1240, 360, 520, NE.cyan, .55 * E.out(seg(t, REV, REV + .3)));
      at(1240, 350, pop, 0, () => {
        numTube('−9', -130, 0, 230, NE.white, ra, { w: 16, id: 'Lm9', vis: t > REV + .3 ? 1 : 0 });
        neonText('分钟', 40, 52, 104, NE.cyan, ra, { weight: 700, align: 'left', id: 'Lfz', vis: t > REV + .3 ? 1 : 0 });
      });
      boxText('睡前写 5 分钟清单', 1240, 548, 36, NE.cyan, powerOn(t, REV + .2, 99, .3), { id: 'Llist', vis: t > REV + .5 ? 1 : 0 });
    }
    // 关注
    if (t > 37.6) {
      const fa = powerOn(t, 37.65, 110, .3);
      glow(1380, 660, 200, NE.pink, .4 * fa);
      neonText('关注我', 1330, 676, 50, NE.pink, fa * flick(t, 111), { weight: 800, id: 'Lgz', vis: t > 37.95 ? 1 : 0 });
      tube(() => { const x = 1440, y = 660; ctx.moveTo(x, y + 14); ctx.bezierCurveTo(x - 30, y - 6, x - 14, y - 30, x, y - 12); ctx.bezierCurveTo(x + 14, y - 30, x + 30, y - 6, x, y + 14); }, NE.pink, 6, fa);
    }
  }
  SCENES.push({ t0: 32.45, t1: 99, draw: bedScene });
  TRANS.push({ t0: 32.42, t1: 33.02, a: montage, b: bedScene, kind: TR.slats });
  ev(32.42, 'slats', { g: .7 });
  ev(32.8, 'strike', { g: .45, pan: -.5 });
  ev(32.8, 'clockbuzz', { d: 4.2, g: .3, pan: -.6 });
  THO.forEach((o, i) => { ev(o.t, 'pop', { f: 1 + i * .12, g: .55, pan: (o.x - 960) / 1100 }); ev(o.t + .05, 'gapbuzz', { d: WRITE[i] + WD - o.t - .05, g: .28, pan: (o.x - 960) / 1100 }); });
  ev(34.0, 'rustle', { g: .5, pan: -.5 });
  ev(35.2, 'zap', { g: .4, pan: .4 });
  WRITE.forEach((w, i) => { ev(w, 'pen', { d: WD, g: .55, pan: .35 }); ev(w + WD, 'closeloop', { g: .55 + i * .1, f: [1, 1.12, 1.26][i] }); });
  ev(REV, 'reveal', { g: .95 });
  ev(REV + .3, 'powerdown', { g: .3, pan: -.4 });
  ev(37.65, 'zap', { g: .35, pan: .5 });

  window.OVER = t => OVERS.forEach(f => f(t));
  window.RAINA = t => 1 - .55 * E.io(seg(t, REV, REV + 1.2));
  // 音效事件都按画面时间写的，最后统一换算成成片时间
  EV.forEach(e => { const a = INV(e.t); if (e.d) e.d = +(INV(e.t + e.d) - a).toFixed(3); e.t = +a.toFixed(3); });
})();
