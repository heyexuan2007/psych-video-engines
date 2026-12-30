// 《你选的那张》选择盲视 · 整片 44.3 秒，10 句字幕，全部在一整块软木板上（镜头推拉平移）
// O 开场 (0,0)：两张拍立得 + 2 秒倒计时 → 闪光 → 翻面调换位置 → “当然会”打勾
// E 实验 (1700,0)：2005 隆德大学 → 选了这张（红圈）→ 翻面、叠在一起、调包 → 翻开是另一张 → 13% 便签
// R 揭晓：推近耳环 → 原来那张翻开，耳朵是空的，“没戴耳环”章，两处用红线连起来
// J 超市 (3150,960)：两头都能拧开的果酱罐倒过来 → 2/3 没发现
// 结尾：拉远看整块板 → 飞回开场，一张被拿走，剩下那张翻到背面写着问题
window.DUR = 44.3;
window.EXTRA_CHARS = '秒当然会选了这张调包为什么选她她很有光彩……我喜欢耳环！没戴耳环年瑞典隆德大学人两张脸里更好看的次被识破其余没发现超市试吃位顾客种果酱一苹果肉桂苦柚子嗯好吃你是否也有过选择盲视关注';
(() => {
  // ================= 字幕 =================
  cap('c1', '3 秒，选一张你觉得更好看的', 0.10, 2.86, '更好看');
  cap('c2', '如果我偷偷换成另一张，你会发现吗？', 3.00, 5.78, '你会发现吗');
  cap('c3', '2005 年，瑞典学者让 120 人在两张脸里，选更好看的一张', 5.90, 11.40, '选更好看的一张');
  cap('c4', '选完后，实验员用魔术手法调包，再问：你为什么选她？', 11.52, 17.40, '调包');
  cap('c5', '被调包的照片里，只有 13% 当场被识破', 17.52, 22.00, '只有 13%');
  cap('c6', '其余的人照样讲理由：“她很有光彩，我喜欢耳环！”', 22.12, 27.00, '我喜欢耳环');
  cap('c7', '可他原来选的那张，根本没戴耳环', 27.12, 31.10, '根本没戴耳环');
  cap('c8', '超市试吃也一样：苹果肉桂酱换成苦柚子酱，2/3 的人没发现', 31.25, 37.00, '2/3 的人没发现');
  cap('c9', '你说出的理由，常常是选完才编出来的', 37.12, 41.00, '选完才编出来的');
  cap('c10', '你是否也有过选择盲视？', 41.12, 43.90, '选择盲视');

  // ================= 两张脸（原创插画） =================
  const FA = ['A', { bg: ['#78aea6', '#3f6f6e'], skin: ['#f7d9c5', '#e9b99c', '#c98e6e'], hair: ['#3a2a22', '#1e1411', '#6b5444'], style: 'bun', ear: null,
    smile: .25, eye: '#4a3426', lip: '#c4545a', blush: .35, browY: 0, browArch: 8, eyeOpen: 1, top: ['#f4f1ea', '#cfc8bb'] }];
  const FB = ['B', { bg: ['#e9bcae', '#b9786e'], skin: ['#f3d2bb', '#e3ae8e', '#bf8463'], hair: ['#7a4a2c', '#4e2c17', '#b27c55'], style: 'long', ear: 'hoop',
    smile: .85, eye: '#5a3b22', lip: '#c64a50', blush: .45, browY: 4, browArch: 6, eyeOpen: .9, top: ['#2d3c5e', '#1b2640'] }];
  // 照片里某个像素（640 制）在世界里的位置
  const photoPt = (st, ix, iy) => {
    const k = PIMG / 640, lx = (-PW0 / 2 + PM + ix * k) * st.s, ly = (-PH0 / 2 + PM + iy * k) * st.s, c = Math.cos(st.rot), s = Math.sin(st.rot);
    return [st.x + lx * c - ly * s, st.y + lx * s + ly * c];
  };
  const EAR_B = [423, 338], EAR_A = [419, 318];

  // ================= 镜头 =================
  CAMK.push(
    [0, 0, -20, 1.25, 0], [2.9, 0, -20, 1.3, 0], [3.6, 0, -5, 1.0, 0], [5.75, 0, 10, 1.0, 0],
    [6.6, 1700, 20, 1.0, -.01], [11.4, 1700, 20, 1.03, 0], [17.5, 1700, 20, 1.0, 0],
    [18.3, 1900, 20, .9, .01], [22.1, 1900, 20, .92, 0],
    [22.9, 1680, 110, 1.9, 0], [25.0, 1680, 110, 1.95, 0], [25.8, 0, 0, 3.0, 0],   // 第 12 行在 PREP 里填成耳环坐标
    [27.1, 0, 0, 3.0, 0], [27.8, 1700, 115, 1.3, 0], [31.25, 1700, 115, 1.32, 0],
    [32.2, 3150, 960, 1.0, .012], [37.1, 3150, 960, 1.04, 0],
    [38.6, 1500, 480, .42, 0], [38.9, 1500, 480, .42, 0], [40.2, 0, -20, 1.0, 0],
    [41.2, 0, -25, 1.02, 0], [44.3, 0, -30, 1.3, 0],
  );

  // ================= 各张照片的状态 =================
  const fl = (t, a, b) => E.io(seg(t, a, b));
  function opA(t) {
    const p = fl(t, 3.6, 4.6), out = E.in(seg(t, 40.3, 40.9));
    return { x: lerp(-215, 215, p) + out * 900, y: -10 - Math.sin(Math.PI * p) * 70 - out * 800, rot: lerp(-.045, .04, p) + Math.sin(Math.PI * p) * .12 + out * .8,
      s: 1, lift: Math.max(Math.sin(Math.PI * p), seg(t, 40.15, 40.35)), flip: fl(t, 3.1, 3.45) - fl(t, 4.75, 5.1), face: FA, a: 1 - seg(t, 40.7, 40.9) };
  }
  function opB(t) {
    const p = fl(t, 3.6, 4.6), m = fl(t, 40.7, 41.2);
    return { x: lerp(lerp(215, -215, p), 0, m), y: lerp(-10 + Math.sin(Math.PI * p) * 50, -30, m), rot: lerp(lerp(.05, -.04, p) - Math.sin(Math.PI * p) * .1, -.015, m),
      s: 1, lift: Math.max(Math.sin(Math.PI * p), Math.sin(Math.PI * m) * .6), flip: fl(t, 3.2, 3.55) - fl(t, 4.85, 5.2) + fl(t, 41.35, 41.85), face: FB,
      back: () => { hand('你是否也有过', 0, -40, 50, INK, seg(t, 41.9, 42.6)); hand('选择盲视？', 0, 40, 58, PEN, seg(t, 42.5, 43.1)); } };
  }
  function eA(t) {   // 实验里被选中的那张（没耳环）
    const m1 = fl(t, 12.25, 12.75), m2 = fl(t, 13.0, 13.5), wig = (t > 12.75 && t < 13.0) ? Math.sin(t * 70) * 7 : 0, d = E.out(seg(t, 7.0, 7.35));
    return { x: lerp(lerp(1530, 1690, m1), 1870, m2) + wig, y: 135 - Math.sin(Math.PI * m2) * 40, rot: lerp(lerp(-.03, .01, m1), .03, m2),
      s: lerp(.9, .78, d), a: seg(t, 7.0, 7.12), lift: Math.max(1 - d, Math.sin(Math.PI * m1) * .5, Math.sin(Math.PI * m2) * .7),
      flip: fl(t, 11.7, 12.05) - fl(t, 27.9, 28.3), face: FA };
  }
  function eB(t) {   // 被换上去的那张（有耳环）
    const m1 = fl(t, 12.25, 12.75), m2 = fl(t, 13.0, 13.5), wig = (t > 12.75 && t < 13.0) ? -Math.sin(t * 70) * 7 : 0, d = E.out(seg(t, 7.3, 7.65));
    return { x: lerp(lerp(1870, 1710, m1), 1530, m2) + wig, y: 135 + Math.sin(Math.PI * m2) * 40, rot: lerp(lerp(.03, -.01, m1), -.03, m2),
      s: lerp(.9, .78, d), a: seg(t, 7.3, 7.42), lift: Math.max(1 - d, Math.sin(Math.PI * m1) * .5, Math.sin(Math.PI * m2) * .7),
      flip: fl(t, 11.8, 12.15) - fl(t, 13.8, 14.2), face: FB };
  }

  // ================= 纸屑 =================
  const BURSTS = [{ t: 2.95, x: 0, y: -20, n: 170, v: 1900, seed: 1 }];
  const CONF = ['#cf2b23', '#f7df6b', '#fbf8f1', '#78aea6', '#e9bcae', '#2b62c9'];
  function confetti(t, b) {
    const dt = t - b.t; if (dt < 0 || dt > 2.2) return;
    const R = rng(b.seed * 977), k = 3.2;
    for (let i = 0; i < b.n; i++) {
      const a = R() * Math.PI * 2, v = b.v * (.35 + R() * .75), w = 8 + R() * 14, h = 5 + R() * 8, sp = (R() - .5) * 22, col = CONF[Math.floor(R() * CONF.length)], life = 1.2 + R() * 1.0;
      if (dt > life) continue;
      const dist = v * (1 - Math.exp(-k * dt)) / k, x = b.x + Math.cos(a) * dist, y = b.y + Math.sin(a) * dist + 120 * dt * dt;
      alpha(1 - seg(dt, life * .6, life), () => at(x, y, 1, a + sp * dt, () => {
        ctx.scale(1, Math.abs(Math.cos(sp * dt * .7)) * .8 + .2); ctx.fillStyle = col; ctx.fillRect(-w / 2, -h / 2, w, h);
      }));
    }
  }

  // ================= 卡片积木 =================
  function card(x, y, w, h, rot, fn, a, pinP, pinCol = 'red') {
    if (a <= 0) return;
    const d = E.out(a);
    alpha(clamp(a * 3), () => at(x, y, lerp(1.12, 1, d), rot, () => {
      ctx.save(); ctx.shadowColor = 'rgba(30,14,4,.45)'; ctx.shadowBlur = 16 + (1 - d) * 30; ctx.shadowOffsetY = 8 + (1 - d) * 20; ctx.shadowOffsetX = 4;
      ctx.fillStyle = PAPER; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.restore();
      ctx.strokeStyle = 'rgba(70,120,200,.28)'; ctx.lineWidth = 1.5;
      for (let yy = -h / 2 + 46; yy < h / 2 - 6; yy += 34) { ctx.beginPath(); ctx.moveTo(-w / 2 + 8, yy); ctx.lineTo(w / 2 - 8, yy); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(220,60,60,.45)'; ctx.beginPath(); ctx.moveTo(-w / 2 + 44, -h / 2); ctx.lineTo(-w / 2 + 44, h / 2); ctx.stroke();
      fn();
    }));
    pin(x + Math.sin(rot) * 0, y - h / 2 + 16, pinCol, seg(a, .55, 1));
  }
  function note(x, y, w, h, rot, col, fn, a, pinCol = 'blue') {
    if (a <= 0) return;
    sticky(x, y, w, h, rot, col, fn, clamp(a * 3), lerp(1.15, 1, E.out(a)));
    pin(x, y - h / 2 + 18, pinCol, seg(a, .55, 1));
  }
  function doubleJar(x, y, s, rot) {
    at(x, y, s, rot, () => {
      ctx.save(); ctx.shadowColor = 'rgba(30,14,4,.45)'; ctx.shadowBlur = 20; ctx.shadowOffsetY = 10;
      ctx.fillStyle = '#f2ece0'; rr(-78, -205, 156, 410, 26); ctx.fill(); ctx.restore();
      const half = (dir, fill, label) => at(0, 0, 1, dir < 0 ? 0 : Math.PI, () => {
        ctx.fillStyle = 'rgba(250,246,238,.9)'; rr(-75, -180, 150, 168, 22); ctx.fill();
        ctx.fillStyle = fill; rr(-66, -150, 132, 134, 18); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.35)'; rr(-56, -142, 16, 110, 8); ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = 4.5; rr(-75, -180, 150, 168, 22); ctx.stroke();
        ctx.fillStyle = '#d8d2c6'; rr(-66, -206, 132, 30, 8); ctx.fill(); ctx.stroke();
        ctx.lineWidth = 2; for (let i = -54; i <= 54; i += 12) { ctx.beginPath(); ctx.moveTo(i, -202); ctx.lineTo(i, -180); ctx.stroke(); }
        ctx.fillStyle = PAPER; rr(-62, -112, 124, 56, 6); ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
        hand(label, 0, -84, 32, INK);
      });
      half(-1, '#cf8a3a', '苹果肉桂'); half(1, '#e36f63', '苦柚子');
      ctx.fillStyle = '#b8322b'; ctx.fillRect(-82, -18, 164, 36); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.strokeRect(-82, -18, 164, 36);
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-76, -8); ctx.lineTo(76, -8); ctx.stroke();
    });
  }

  // ================= 世界 =================
  WORLD = (t) => {
    // ---- O：开场 ----
    const A = opA(t), B = opB(t);
    const drawO = () => { polaroid(B); polaroid(A); };
    const sp = E.back(seg(t, -1, 0)) * (1 - E.in(seg(t, 2.95, 3.1)));
    note(0, 250, 300, 110, -.03, '#f7df6b', () => { checkbox(-82, 8, seg(t, 5.2, 5.45), 42); hand('当然会', 34, 10, 52, INK); }, seg(t, 4.4, 4.7) * (1 - seg(t, 40.1, 40.4)), 'blue');
    drawO();
    if (sp > 0) at(0, -20, sp, -.06, () => {   // 倒计时贴纸
      ctx.save(); ctx.shadowColor = 'rgba(30,14,4,.5)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 8;
      ctx.fillStyle = radial(-20, -24, 110, [[0, '#ef4a3c'], [1, '#b81f17']]); ctx.beginPath(); ctx.arc(0, 0, 86, 0, 7); ctx.fill(); ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 4; ctx.setLineDash([10, 8]); ctx.beginPath(); ctx.arc(0, 0, 74, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      const f1 = seg(t, .98, 1.22), f2 = seg(t, 2.04, 2.28), sy = Math.abs(Math.cos(Math.PI * (f2 > 0 ? f2 : f1)));
      const dg = f2 >= .5 ? '1' : f1 >= .5 ? '2' : '3';
      ctx.save(); ctx.scale(1, Math.max(.04, sy)); text(dg, 0, -8, { size: 112, font: MONO, col: '#fff8ee' }); ctx.restore();
      text('秒', 0, 52, { size: 26, weight: 900, col: '#fff8ee' });
    });
    // 重拍：白光圈 + 纸屑迸出
    const rp = seg(t, 2.95, 3.5);
    if (rp > 0 && rp < 1) alpha(1 - rp, () => { ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 26 * (1 - rp) + 3; ctx.beginPath(); ctx.arc(0, -20, 60 + E.out(rp) * 900, 0, 7); ctx.stroke(); });
    for (const b of BURSTS) confetti(t, b);

    // ---- 线：开场 → 实验 ----
    yarn([[0, 205], [1700, -222]], seg(t, 5.75, 6.6), '#c8231c', 160);

    // ---- E：实验 ----
    card(1700, -170, 640, 130, -.015, () => {
      hand('2005 · 瑞典隆德大学', 0, -22, 46, INK); hand('120 人 · 两张脸里选更好看的', 0, 34, 34, BLUE);
    }, seg(t, 6.45, 6.75));
    penCircle(1530, 135, 160, 192, seg(t, 8.5, 9.0), -.04, PEN, 7);
    hand('选了这张', 1285, 282, 58, PEN, seg(t, 9.0, 9.4));
    penArrow(1325, 240, 1392, 185, -.3, seg(t, 9.25, 9.55));
    const sA = eA(t), sB = eB(t);
    // 叠起来之前 A 在上；调包分开以后 B 在上
    if (t < 12.9) { polaroid(sB); polaroid(sA); } else { polaroid(sA); polaroid(sB); }
    alpha(seg(t, 12.9, 13.1) - seg(t, 15.8, 16.2), () => at(1700, -55, 1, -.06, () => hand('调包！', 0, 0, 58, PEN)));
    bubble(1290, -70, 330, 110, 90, [60, 46], () => hand('为什么选她？', 0, 4, 46, INK), seg(t, 14.4, 14.7) * (1 - seg(t, 17.2, 17.4)), -.03);
    // 13% 便签
    note(2290, 40, 400, 450, .025, '#f7df6b', () => {
      hand('354 次调包里', 0, -150, 42, INK); hand('当场被识破的', 0, -96, 42, INK);
      const n = Math.round(13 * E.out(seg(t, 18.4, 19.0)));
      if (t >= 18.4) text(n + '%', 0, 22, { size: 150, font: MONO, col: PEN });
      ctx.strokeStyle = INK; ctx.lineWidth = 3; rr(-160, 112, 320, 30, 6); ctx.stroke();
      ctx.fillStyle = PEN; rr(-160, 112, 320 * .13 * E.out(seg(t, 18.4, 19.0)), 30, 6); ctx.fill();
      hand('其余 87% 没发现', 0, 186, 38, INK, seg(t, 19.6, 20.3));
    }, seg(t, 17.95, 18.25), 'red');

    // ---- R：揭晓 ----
    bubble(1850, 30, 380, 220, -120, [-70, 60], () => { hand('她很有光彩……', 0, -42, 46, INK); hand('我喜欢耳环！', 0, 40, 56, INK); },
      seg(t, 22.6, 22.9) * (1 - seg(t, 24.9, 25.2)), .02);
    const eb = photoPt(sB, ...EAR_B), ea = photoPt(sA, ...EAR_A);
    penCircle(eb[0], eb[1], 24, 27, seg(t, 25.8, 26.35), .1, PEN, 3.5);
    penCircle(ea[0], ea[1], 24, 27, seg(t, 28.6, 29.1), -.1, PEN, 3.5);
    if (t > 28.3) { const sp2 = photoPt(sA, 320, 575); stamp(sp2[0], sp2[1], '没戴耳环', sA.rot - .1, seg(t, 29.3, 29.45), { size: 30, sub: 'NO EARRINGS', pad: 40 }); }
    yarn([[eb[0], eb[1] + 27], [ea[0], ea[1] + 27]], seg(t, 29.8, 30.4), '#c8231c', 40, 3.5);

    // ---- 线：揭晓 → 超市 ----
    yarn([[ea[0] + 20, ea[1]], [3150, 723]], seg(t, 31.25, 32.2), '#c8231c', 180);

    // ---- J：超市 ----
    card(3150, 770, 640, 130, .012, () => {
      hand('2010 · 瑞典超市试吃', 0, -22, 46, INK); hand('180 位顾客 · 两种果酱选一种', 0, 34, 34, BLUE);
    }, seg(t, 32.0, 32.3), 'green');
    const ja = seg(t, 32.5, 32.8);
    if (ja > 0) alpha(clamp(ja * 3), () => {
      ctx.save(); doubleJar(2960, 1040, 1.05 * lerp(1.12, 1, E.out(ja)), Math.PI * fl(t, 33.7, 34.4) + Math.sin(Math.PI * seg(t, 33.7, 34.4)) * .2); ctx.restore();
    });
    hand('选了这罐', 2700, 880, 52, PEN, seg(t, 33.0, 33.35));
    penArrow(2730, 915, 2845, 940, .25, seg(t, 33.25, 33.55));
    alpha(1 - seg(t, 33.65, 33.8), () => {});
    bubble(2700, 1200, 260, 100, 70, [50, 40], () => hand('嗯，好吃！', 0, 4, 44, INK), seg(t, 34.6, 34.9), -.04);
    note(3390, 1000, 360, 320, -.03, '#f7df6b', () => {
      text('2/3', 0, -30, { size: 150, font: MONO, col: PEN }); hand('的人没发现', 0, 92, 52, INK);
    }, seg(t, 35.2, 35.45), 'red');

    // ---- 结尾：关注 ----
    note(345, 175, 230, 96, .05, '#fbf8f1', () => text('＋ 关注', 0, 6, { size: 40, weight: 900, col: PEN }), seg(t, 42.9, 43.15), 'red');
  };

  window.PREP = () => {
    // 推近耳环的那一帧镜头：对准调包后 B 的耳环
    const st = eB(26), p = photoPt(st, ...EAR_B);
    for (const k of CAMK) if (k[3] === 3.0) { k[1] = p[0] + 30; k[2] = p[1] + 40; }
  };

  // 闪光 + 结尾淡出
  window.OVER = t => {
    const f = t >= 2.95 ? Math.exp(-(t - 2.95) * 9) * (t < 3.6 ? 1 : 0) : 0;
    if (f > .01) { ctx.fillStyle = `rgba(255,253,245,${f})`; ctx.fillRect(0, 0, W, H); }
    if (t > 43.9) { ctx.fillStyle = `rgba(0,0,0,${E.sine(seg(t, 43.9, 44.3))})`; ctx.fillRect(0, 0, W, H); }
  };
  const kick = (t, t0, d, a) => (t > t0 && t < t0 + d) ? (1 - seg(t, t0, t0 + d)) * a : 0;
  window.SHAKE = t => {
    const k = kick(t, 29.45, .25, 6) + kick(t, 35.45, .3, 7) + kick(t, 2.95, .45, 16) + PUMPS.reduce((m, b) => m + kick(t, b, .18, 4), 0);
    return k ? [Math.sin(t * 150) * k, Math.cos(t * 130) * k * .8] : [0, 0];
  };

  // ================= 卡点（按 112 BPM 的配乐排的；4.435 s 重拍 = 快门）=================
  // 锚点：左边是画面时间里“咚”的那一刻，右边是它在成片里落的拍；之间线性插值
  const FILM = [0, 2.95, 4.7, 6.75, 14.2, 18.25, 25.8, 28.3, 29.45, 32.3, 34.4, 35.45, 37.1, 40.2, 41.85, 44.3];
  const OUT  = [0, 4.435, 6.536, 8.673, 16.126, 20.387, 27.841, 30.499, 32.09, 35.294, 37.431, 38.499, 40.182, 43.305, 44.989, 47.439];
  const pwl = (xs, ys, x) => { let i = 1; while (i < xs.length - 1 && x > xs[i]) i++; return ys[i - 1] + (ys[i] - ys[i - 1]) * (x - xs[i - 1]) / (xs[i] - xs[i - 1]); };
  window.WARP = t => pwl(OUT, FILM, t);
  const UNWARP = t => pwl(FILM, OUT, t);
  // 重拍后 4 拍：每拍照片跳一下、冒一小团纸屑（拍点按成片时间算，再换回画面时间）
  const PUMPS = [4.969, 5.503, 6.037, 6.571].map(b => window.WARP(b));
  PUMPS.forEach((b, i) => BURSTS.push({ t: b, x: i % 2 ? 215 : -215, y: -10, n: 26, v: 700, seed: 10 + i }));
  PUMPS.forEach((b, i) => ev(b, 'puff', { g: .45, pan: i % 2 ? .35 : -.35, f: 1 + i * .06 }));

  // ================= 音效事件 =================
  ev(0, 'bed', { d: 31.4, k: 0 });
  ev(1.08, 'flipnum', { g: .5 }); ev(2.14, 'flipnum', { g: .5, f: 1.1 });
  ev(2.2, 'charge', { d: .75, g: .45 });
  ev(2.95, 'shutter', { g: .9 }); ev(2.95, 'burst', { g: .8 });
  ev(3.1, 'flip', { g: .55, pan: -.3 }); ev(3.2, 'flip', { g: .55, pan: .3, f: 1.08 });
  ev(3.6, 'shuffle', { d: 1.0, g: .6 });
  ev(4.68, 'pin', { g: .65 });
  ev(4.75, 'flip', { g: .5, pan: .3 }); ev(4.85, 'flip', { g: .5, pan: -.3, f: 1.1 });
  ev(5.2, 'check', { g: .6 });
  ev(5.75, 'yarn', { d: .85, g: .5 });
  ev(6.72, 'pin', { g: .7, f: .95 });
  ev(7.0, 'drop', { g: .55, pan: -.25 }); ev(7.3, 'drop', { g: .55, pan: .25, f: 1.1 });
  ev(8.5, 'marker', { d: .5, g: .55, pan: -.3 });
  ev(9.0, 'write', { d: .4, g: .45, pan: -.5 });
  ev(9.25, 'marker', { d: .3, g: .45, pan: -.5, f: 1.15 });
  ev(11.7, 'flip', { g: .55, pan: -.25 }); ev(11.8, 'flip', { g: .55, pan: .25, f: 1.06 });
  ev(12.25, 'slide', { d: .5, g: .5 });
  ev(12.75, 'sleight', { d: .25, g: .65 });
  ev(12.9, 'write', { d: .3, g: .4, f: 1.2 });
  ev(13.0, 'slide', { d: .5, g: .5, f: 1.15 });
  ev(13.8, 'flip', { g: .65, pan: -.3, f: .92 });
  ev(14.4, 'bubble', { g: .5, pan: -.4 });
  ev(17.5, 'pan', { d: .8, g: .35 });
  ev(18.22, 'pin', { g: .7, pan: .4, f: 1.05 });
  ev(18.4, 'count', { d: .6, g: .55, pan: .4 });
  ev(18.4, 'marker', { d: .6, g: .3, pan: .4, f: 1.3 });
  ev(19.6, 'write', { d: .7, g: .4, pan: .4 });
  ev(22.1, 'push', { d: .8, g: .45 });
  ev(22.6, 'bubble', { g: .5, pan: .35, f: .9 });
  ev(25.0, 'push', { d: .8, g: .5, f: 1.2 });
  ev(25.8, 'marker', { d: .55, g: .6 });
  ev(27.1, 'pan', { d: .7, g: .35, f: .9 });
  ev(27.9, 'flip', { g: .7, pan: .25, f: .9 });
  ev(28.6, 'marker', { d: .5, g: .55, pan: .2, f: 1.08 });
  ev(29.44, 'stamp', { g: .9, pan: .2 });
  ev(29.8, 'yarn', { d: .6, g: .4, f: 1.2 });
  ev(31.25, 'yarn', { d: .95, g: .45, f: .9 });
  ev(31.3, 'pan', { d: .9, g: .4, f: .85 });
  ev(31.5, 'bed', { d: 7.2, k: 1 });
  ev(32.27, 'pin', { g: .65 });
  ev(32.5, 'glass', { g: .6, pan: -.3 });
  ev(33.0, 'write', { d: .35, g: .4, pan: -.5 });
  ev(33.25, 'marker', { d: .3, g: .4, pan: -.4, f: 1.2 });
  ev(33.7, 'jarflip', { d: .7, g: .7, pan: -.3 });
  ev(34.6, 'bubble', { g: .45, pan: -.4, f: 1.1 });
  ev(35.42, 'pin', { g: .8, pan: .3, f: .9 });
  ev(35.42, 'stamp', { g: .6, pan: .3, f: 1.2 });
  ev(37.1, 'zoomout', { d: 1.5, g: .55 });
  ev(38.5, 'bed', { d: 5.8, k: 0 });
  ev(38.9, 'pan', { d: 1.3, g: .45 });
  ev(40.15, 'unpin', { g: .5, pan: .3 });
  ev(40.3, 'toss', { g: .55, pan: .5 });
  ev(40.7, 'slide', { d: .5, g: .45, f: .9 });
  ev(41.35, 'flip', { g: .6, f: .95 });
  ev(41.9, 'write', { d: 1.2, g: .5 });
  ev(43.13, 'pin', { g: .55, pan: .4, f: 1.15 });
  ev(43.55, 'end', { g: .4 });
  for (const e of EV) { if (e.d) e.d = +(UNWARP(e.t + e.d) - UNWARP(e.t)).toFixed(3); e.t = +UNWARP(e.t).toFixed(3); }
  window.DUR = OUT[OUT.length - 1];
})();
