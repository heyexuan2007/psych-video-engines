// 《曝光效应》整片，约 37.3 秒，十句字幕
// 0–5.6 唱片循环（×1 → ×8）｜5.6–12.2 镜子与照片｜12.2–22.3 1968 实验（翻卡 → 打分柱）
// 22.3–27.3 大脑里的小路｜27.3–31.1 闹钟越听越烦｜31.1–37.3 回到唱片：听腻 → 摘耳机，大脑躺平
window.DUR = 37.3;
(() => {
  // ================= 字幕 =================
  cap('c1', '这首歌第一遍，你觉得一般。', 0.15, 2.85, '一般');
  cap('c2', '第八遍，已经跟着哼了。', 3.05, 5.45, '跟着哼了');
  cap('c3', '照镜子还行，看照片总觉得怪。', 5.75, 8.8, '怪');
  cap('c4', '因为镜子里那张反脸，你看了二十年。', 8.95, 12.15, '二十年');
  cap('c5', '1968 年，心理学家给人看一堆不认识的字，\n有的看 1 次，有的看 25 次。', 12.4, 17.52, '25 次');
  cap('c6', '再问这些字意思好不好：看得越多，打分越高。', 17.7, 22.2, '打分越高');
  cap('c7', '见过的东西，大脑处理得更顺。\n这种“顺”，被你当成了“喜欢”。', 22.4, 27.2, '“喜欢”');
  cap('c8', '但一开始就讨厌的，只会越听越烦。', 27.45, 31.0, '越听越烦');
  cap('c9', '听太多遍，也会腻。', 31.25, 33.9, '腻');
  cap('c10', '你不是没主见，只是大脑偷了个懒。', 34.05, 37.2, '偷了个懒');

  // ================= 唱片播放器（开头 + 结尾） =================
  const VX = 450, VY = 440, VR = 250;
  const STEPS = [3.1, 3.22, 3.34, 3.46, 3.58, 3.7, 3.82];   // ×1 → ×8 每一格
  const rate = t => t < 3 ? 2.2 : t < 5.6 ? 7 : t < 31.1 ? 0 : t < 34 ? lerp(4, .6, seg(t, 31.1, 33.9)) : lerp(.6, 0, seg(t, 34, 34.6));
  function angle(t) { let a = 0; for (let x = 0; x < t; x += .02) a += rate(x) * Math.min(.02, t - x); return a; }
  function count(t) {
    if (t < 31.1) { let n = 1, last = -9; STEPS.forEach(s => { if (t >= s) { n++; last = s; } }); return { n, prev: n - 1, roll: seg(t, last, last + .11) }; }
    const v = lerp(8, 50, E.io(seg(t, 31.3, 32.2))), n = Math.floor(v);
    return { n, prev: Math.max(8, n - 1), roll: t < 32.2 ? v - n : 1 };
  }
  function favor(t) {
    if (t < 31.1) return .15 + (count(t).n - 1) / 7 * .77 + (t > 3.9 ? .03 * seg(t, 3.9, 4.4) : 0);
    return t < 32.6 ? lerp(.95, 1, seg(t, 31.3, 32.2)) : lerp(1, .28, E.io(seg(t, 32.6, 33.8)));
  }
  function progress(t) {
    if (t < 3) return lerp(.04, .4, t / 3);
    if (t < 3.95) { const i = STEPS.filter(s => t >= s).length; return i ? ((t - STEPS[i - 1]) / .12) % 1 : lerp(.4, 1, seg(t, 3, 3.1)); }
    if (t < 31.1) return .05 + (t - 3.95) * .09;
    return Math.min(.2 + (Math.min(t, 34.1) - 31.1) * .1, 1);
  }
  function vinyl(ang, pause) {
    at(VX, VY, 1, 0, () => {
      ctx.fillStyle = 'rgba(60,40,20,.13)'; ctx.beginPath(); ctx.arc(14, 22, VR, 0, 7); ctx.fill();
      circle(0, 0, VR, C.ink, { w: 0 });
      ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.lineWidth = 2;
      for (let k = VR * .42; k < VR - 8; k += 9) { ctx.beginPath(); ctx.arc(0, 0, k, 0, 7); ctx.stroke(); }
      ctx.rotate(ang);
      arcL(0, 0, VR * .72, -.5, .1, { w: 10, color: 'rgba(255,255,255,.22)' });
      arcL(0, 0, VR * .86, 2.6, 3.1, { w: 10, color: 'rgba(255,255,255,.22)' });
      circle(0, 0, VR * .36, C.red, { w: 0 });
      ctx.fillStyle = C.paper; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = fnt(900, 40); ctx.fillText('♪', 0, -28); ctx.font = fnt(800, 20); ctx.fillText('SIDE A', 0, 30);
      ctx.rotate(-ang);
      if (pause > 0) alpha(pause, () => { circle(0, 0, VR * .36, C.red, { w: 0 }); rrect(-30, -40, 20, 80, 6, C.paper, { w: 0 }); rrect(10, -40, 20, 80, 6, C.paper, { w: 0 }); });
      else circle(0, 0, 9, C.ink, { w: 0 });
    });
  }
  function tonearm(lift) {
    const px = VX + VR + 50, py = VY - VR + 10;
    at(px, py, 1, -lift * .3, () => {
      ln([[0, 0], [-8, 190], [-140, 316]], { w: 9, seed: 21 });
      at(-140, 316, 1, .85, () => { ctx.fillStyle = C.paper; ctx.fillRect(-20, -12, 40, 52); ctx.lineWidth = 7; ctx.strokeStyle = C.ink; ctx.strokeRect(-20, -12, 40, 52); });
    });
    circle(px, py, 26, C.paper, { w: 8 }); circle(px, py, 7, C.ink, { w: 0 });
  }
  function progressBar(p) {
    const x0 = 200, x1 = 1500, y = 722;
    ln([[x0, y], [x1, y]], { w: 12, color: C.soft, j: 0 });
    ln([[x0, y], [lerp(x0, x1, p), y]], { w: 12, j: 0 });
    circle(lerp(x0, x1, p), y, 19, C.red, { w: 6 });
    const s = Math.round(p * 192), f = n => `0${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
    text(f(s), x0, y + 52, { size: 28, align: 'left', color: C.grey, weight: 700 });
    text('03:12', x1, y + 52, { size: 28, align: 'right', color: C.grey, weight: 700 });
  }
  function brainBubble(t, a) {
    // 结尾：头顶冒出思考泡泡，大脑躺在躺椅上打盹
    alpha(a, () => {
      const bx = 1110, by = 300, k = E.back(seg(t, 34.3, 34.8));
      [[1380, 330, 12], [1350, 290, 18], [1305, 262, 24]].forEach(([x, y, r], i) => circle(x, y, r * E.out(seg(t, 34.2 + i * .08, 34.45 + i * .08)), C.white, { w: 6 }));
      at(bx, by, k, 0, () => {
        ctx.save(); ctx.beginPath();
        [[-150, 0, 95], [-60, -60, 100], [60, -55, 100], [150, 5, 90], [70, 60, 95], [-70, 60, 95]].forEach(([x, y, r]) => { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, 7); });
        ctx.fillStyle = C.white; ctx.fill(); ctx.restore();
        ctx.save(); ctx.lineWidth = 7; ctx.strokeStyle = C.ink;
        [[-150, 0, 95], [-60, -60, 100], [60, -55, 100], [150, 5, 90], [70, 60, 95], [-70, 60, 95]].forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); });
        ctx.restore();
        ctx.save(); ctx.beginPath();
        [[-150, 0, 88], [-60, -60, 93], [60, -55, 93], [150, 5, 83], [70, 60, 88], [-70, 60, 88]].forEach(([x, y, r]) => { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, 7); });
        ctx.fillStyle = C.white; ctx.fill(); ctx.restore();
        // 躺椅
        ln([[-150, 70], [-40, 20], [130, 20], [170, -40]], { w: 9, seed: 31 });
        ln([[-110, 52], [-90, 110]], { w: 8 }); ln([[100, 20], [120, 110]], { w: 8 });
        // 大脑（软乎乎的一团，带褶子和小脸）
        const br = Math.sin(t * 2.2) * 3;
        at(10, -30 + br, 1, -.12, () => {
          ctx.save(); ctx.beginPath();
          [[-50, 0, 46], [0, -22, 50], [50, 0, 44], [0, 18, 46]].forEach(([x, y, r]) => { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, 7); });
          ctx.fillStyle = C.redL; ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = C.ink; ctx.stroke(); ctx.restore();
          ctx.save(); ctx.beginPath(); [[-50, 0, 42], [0, -22, 46], [50, 0, 40], [0, 18, 42]].forEach(([x, y, r]) => { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, 7); }); ctx.fillStyle = C.redL; ctx.fill(); ctx.restore();
          ln(qd([-50, -20], [-20, -40], [0, -10]), { w: 5, color: '#b7473a' }); ln(qd([20, -40], [40, -10], [62, -18]), { w: 5, color: '#b7473a' });
          ln([[-30, 14], [-14, 14]], { w: 6 }); ln([[16, 14], [32, 14]], { w: 6 });
          ln(qd([-8, 34], [2, 40], [12, 34]), { w: 5 });
        });
        for (let i = 0; i < 3; i++) { const u = (t * .45 + i / 3) % 1; alpha(Math.sin(u * Math.PI), () => text('z', 90 + u * 60 + i * 8, -60 - u * 90, { size: 34 + i * 8, color: C.grey, weight: 900 })); }
      });
    });
  }
  function player(t) {
    paper();
    tag('⟳ 单曲循环');
    const end = t >= 34;
    vinyl(angle(t), end ? seg(t, 34.5, 34.8) : 0);
    tonearm(end ? E.io(seg(t, 34.2, 34.6)) : 0);
    // 计数器和好感条（结尾让位给思考泡泡）
    const ca = 1 - seg(t, 34.05, 34.35);
    alpha(ca, () => {
      text('已循环', 846, 168, { size: 36, align: 'left', color: C.grey });
      const c = count(t);
      counter(830, 410, c.n, { prev: c.prev, roll: c.roll, size: 230, unit: '遍' });
      favorBar(840, 470, 520, favor(t), { color: t > 33 ? (t > 33.4 ? C.grey : C.red) : C.red });
    });
    if (t > 34.1) brainBubble(t, 1);
    // 火柴人
    let mood = 'flat', pose = 'stand', nod = 0, blush = 0;
    if (t >= 3.3 && t < 31.1) { mood = Math.sin(t * 9) > -.2 ? 'hum' : 'happy'; pose = 'dance'; nod = Math.sin(t * 12.5) * .13 * seg(t, 3.3, 3.6); blush = 1; }
    if (t >= 31.1 && t < 34) {
      const k = 1 - seg(t, 32.0, 32.6);
      mood = t < 32.3 ? 'happy' : t < 32.85 ? 'sleepy' : t < 33.7 ? 'yawn' : 'sleepy'; pose = k > .5 ? 'dance' : 'stand'; nod = Math.sin(t * 8) * .1 * k; blush = k;
    }
    if (t >= 34) { mood = t < 34.5 ? 'sleepy' : 'smile'; blush = seg(t, 34.6, 35); }
    const open = mood === 'yawn' ? Math.sin(Math.PI * seg(t, 32.85, 33.7)) : 1;
    stick(1440, 395, .68, { mood, pose, nod, blush, open, phase: t * 12.5, phones: end ? E.io(seg(t, 34.1, 34.7)) * 1.3 : 0 });
    if (t >= 32.9 && t < 34) alpha(Math.sin(Math.PI * seg(t, 32.9, 33.9)), () => text('哈~', 1530, 330, { size: 40, color: C.grey, weight: 900 }));
    if (t > 3.35 && t < 32.6) notes(1380, 330, t, seg(t, 3.35, 3.7) * (1 - seg(t, 32.0, 32.6)));
    progressBar(progress(t));
  }
  SCENES.push({ t0: 0, t1: 5.6, draw: player });
  SCENES.push({ t0: 31.6, t1: 99, draw: player });

  // 开头 S1→S2 的事件
  ev(0, 'vinylbed', { d: 5.7, g: .9 }); ev(0, 'needle', { g: .8 });
  ev(0.12, 'song', { v: 'thin', d: 2.95, g: .8 });
  STEPS.forEach((s, i) => { ev(s, 'splitflap', { g: .75, pan: .1, f: 1 + i * .05 }); ev(s - .02, 'rewind', { g: .35, pan: -.3 }); });
  ev(3.95, 'song', { v: 'full', d: 1.7, g: .9 });
  ev(5.45, 'shutter', { g: 1 });
  // 结尾
  ev(31.15, 'vinylbed', { d: 6.2, g: .85 });
  ev(31.2, 'song', { v: 'tired', d: 2.95, g: .85 });
  ev(31.3, 'spin', { d: .9, g: .55, pan: .1 });
  ev(32.85, 'yawn', { g: .75, pan: .4 });
  ev(34.1, 'unplug', { g: .9, pan: .4 });
  ev(34.3, 'needleup', { g: .7, pan: -.3 });
  ev(34.3, 'thought', { g: .5, pan: .1 });
  ev(35.2, 'snore', { g: .5, pan: .1 }); ev(36.4, 'snore', { g: .45, pan: .1, f: .93 });

  // 快门闪白（S2 → S3）
  window.FLASH = t => {
    let a = 0;
    if (t > 5.45 && t < 6.1) a = t < 5.6 ? E.in(seg(t, 5.45, 5.6)) : 1 - E.out(seg(t, 5.6, 6.1));
    if (a > 0) { MAIN.globalAlpha = a; MAIN.fillStyle = C.white; MAIN.fillRect(0, 0, W, H); MAIN.globalAlpha = 1; }
  };

  // ================= 镜子与照片 =================
  const MX = 520, MY = 380, PX = 1200, PY = 380;
  function mirror(t) {
    at(MX, MY, 1, 0, () => {
      ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, 222, 272, 0, 0, 7); ctx.fillStyle = C.paper2; ctx.fill(); ctx.lineWidth = 9; ctx.strokeStyle = C.ink; ctx.stroke(); ctx.restore();
      ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, 190, 240, 0, 0, 7); ctx.fillStyle = C.glass; ctx.fill(); ctx.lineWidth = 7; ctx.stroke(); ctx.clip();
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 14; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-150, -60); ctx.lineTo(-60, -170); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-150, 0); ctx.lineTo(-100, -60); ctx.stroke();
      ctx.restore();
      ln([[-40, 272], [-60, 330]], { w: 9 }); ln([[40, 272], [60, 330]], { w: 9 });
      at(0, 10, 1, 0, () => { circle(0, 0, 120, C.paper, { w: 9 }); face(120, { mood: 'smile', tuft: -1, mole: 1, blush: .7 }); });
    });
  }
  function polaroid(x, y, rot, sx, flipped, mood) {
    at(x, y, 1, rot, () => {
      ctx.scale(sx, 1);
      ctx.fillStyle = 'rgba(60,40,20,.15)'; ctx.fillRect(-182, -222, 380, 460);
      rrect(-190, -230, 380, 460, 10, C.white, { w: 8 });
      rrect(-160, -200, 320, 320, 4, '#e6dccb', { w: 6 });
      ctx.save(); ctx.beginPath(); ctx.rect(-160, -200, 320, 320); ctx.clip();
      at(0, -20, 1, 0, () => { if (flipped) ctx.scale(-1, 1); circle(0, 0, 105, C.paper, { w: 8 }); face(105, { mood, tuft: 1, mole: -1 }); });
      ctx.restore();
    });
  }
  function mirrorScene(t) {
    paper();
    const lab = 1 - seg(t, 9.6, 9.9);
    // 镜子
    const mIn = E.out(seg(t, 5.6, 5.95));
    at((1 - mIn) * -500, 0, 1, 0, () => mirror(t));
    alpha(lab * seg(t, 6.0, 6.3), () => { text('镜子里', MX - 30, 785, { size: 40 }); circle(MX + 70, 771, 26 * E.back(seg(t, 6.3, 6.6)), C.mint, { w: 6 }); if (t > 6.45) ln([[MX + 58, 771], [MX + 68, 782], [MX + 84, 759]], { w: 6, color: C.white }); });
    // 照片：吐出来 → 翻面 → 盖到镜子上
    const drop = E.back(seg(t, 6.0, 6.45), 1.2);
    const fl = seg(t, 9.1, 9.65), sx = Math.cos(Math.PI * fl), flipped = fl > .5;
    const mv = E.io(seg(t, 9.9, 10.6));
    const x = lerp(PX, MX, mv), y = lerp(lerp(-400, PY, drop), MY + 10, mv), rot = lerp(.06, 0, mv), op = lerp(1, .55, seg(t, 10.3, 10.6));
    const mood = flipped ? 'smile' : 'awkward';
    if (t > 6.0) alpha(op * (1 - seg(t, 11.0, 11.5)), () => polaroid(x, y, rot, Math.abs(sx) < .02 ? .02 : Math.abs(sx), flipped, mood));
    alpha(lab * seg(t, 6.6, 6.9), () => {
      text('照片里', PX - 30, 785, { size: 40 });
      const q = E.back(seg(t, 7.2, 7.5));
      at(PX + 70, 771, q, Math.sin(t * 6) * .12, () => { circle(0, 0, 26, C.red, { w: 6 }); text('?', 0, 14, { size: 40, color: C.white, weight: 900 }); });
    });
    // 重合后：圈出痣 + ×20 年
    if (t > 10.55) {
      const k = E.back(seg(t, 10.55, 10.85));
      at(MX + 58, MY + 46, k, 0, () => circle(0, 0, 30 + Math.sin(t * 7) * 3, null, { w: 7, color: C.red }));
      alpha(seg(t, 10.7, 10.9), () => {
        text('天天在看', 900, 300, { size: 40, align: 'left', color: C.grey });
        const v = lerp(0, 20, E.out(seg(t, 10.75, 11.35))), n = Math.round(v);
        counter(880, 520, n, { size: 220, unit: '年' });
      });
    }
  }
  SCENES.push({ t0: 5.6, t1: 12.2, draw: mirrorScene });
  ev(5.6, 'roomtone', { d: 6.7, g: .6 });
  ev(6.0, 'polaroid', { g: .8, pan: .4 }); ev(6.42, 'paperland', { g: .7, pan: .4 });
  ev(6.32, 'yes', { g: .55, pan: -.4 });
  ev(7.2, 'huh', { g: .6, pan: .4 });
  ev(9.08, 'paperflip', { g: .8, pan: .4 });
  ev(9.9, 'glassslide', { g: .6, pan: 0 });
  ev(10.55, 'clink', { g: .7, pan: -.3 });
  for (let i = 0; i < 8; i++) ev(10.75 + E.out(i / 8) * .6, 'bead', { g: .45, pan: .3, f: 1 + i * .04 });

  // ================= 1968 实验 =================
  function glyph(x, y, s, seed) {
    // 编出来的“字”：几笔横竖撇点钩，谁都不认识
    const r = rng(seed); const n = 5 + Math.floor(r() * 3), lw = s * .075;
    at(x, y, 1, 0, () => {
      for (let i = 0; i < n; i++) {
        const k = r(), cx = (r() - .5) * s * .6, cy = (r() - .5) * s * .6;
        if (k < .3) ln([[cx - s * .22, cy], [cx + s * .22, cy]], { w: lw, seed: seed + i });
        else if (k < .55) ln([[cx, cy - s * .24], [cx, cy + s * .24], [cx - s * .06, cy + s * .18]], { w: lw, seed: seed + i });
        else if (k < .72) ln(qd([cx + s * .12, cy - s * .2], [cx, cy + s * .05], [cx - s * .2, cy + s * .2]), { w: lw, seed: seed + i });
        else if (k < .86) circle(cx, cy, lw * .7, C.ink, { w: 0 });
        else ln([[cx - s * .14, cy - s * .12], [cx + s * .14, cy - s * .12], [cx + s * .14, cy + s * .12], [cx - s * .14, cy + s * .12]], { w: lw, close: true, seed: seed + i });
      }
    });
  }
  function card(x, y, w, h, sx, up, seed, s = 1) {
    at(x, y, s, 0, () => {
      ctx.scale(Math.max(.02, Math.abs(sx)), 1);
      ctx.fillStyle = 'rgba(60,40,20,.13)'; ctx.fillRect(-w / 2 + 10, -h / 2 + 14, w, h);
      if (up) { rrect(-w / 2, -h / 2, w, h, 16, C.white, { w: 8 }); glyph(0, 0, w * .85, seed); }
      else {
        rrect(-w / 2, -h / 2, w, h, 16, C.red, { w: 8 });
        ctx.save(); ctx.beginPath(); ctx.roundRect(-w / 2 + 18, -h / 2 + 18, w - 36, h - 36, 8); ctx.clip();
        ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 8;
        for (let k = -h; k < w + h; k += 30) { ctx.beginPath(); ctx.moveTo(-w / 2 + k, -h / 2); ctx.lineTo(-w / 2 + k - h, h / 2); ctx.stroke(); }
        ctx.restore(); rrect(-w / 2 + 18, -h / 2 + 18, w - 36, h - 36, 8, null, { w: 5, color: C.white });
      }
    });
  }
  const LX = 600, RX = 1130, CY = 420, CW = 240, CH = 290;
  const FL = Array.from({ length: 25 }, (_, i) => 14.0 + i * .104);
  const BARS = [{ n: 1, v: .3, seed: 101 }, { n: 2, v: .4, seed: 202 }, { n: 5, v: .53, seed: 303 }, { n: 10, v: .7, seed: 404 }, { n: 25, v: .95, seed: 505 }];
  const BX = i => 400 + i * 230, BASE = 640, BH = 330, BT = i => 18.6 + i * .38;
  function lab(t) {
    paper();
    tag('实验 · 1968', seg(t, 13.0, 13.4));
    // 年份大字：盖章 → 缩进标签
    if (t < 13.5) {
      const st = E.back(seg(t, 12.35, 12.6), 2.4), go = E.io(seg(t, 13.0, 13.45));
      alpha(1 - go, () => at(lerp(864, 330, go), lerp(380, 160, go), lerp(lerp(1.4, 1, st), .25, go), lerp(-.05, 0, st), () => text('1968', 0, 60, { size: 200, color: C.red, weight: 900 })));
    }
    const toBars = E.io(seg(t, 17.3, 17.9));
    // 左卡：看 1 次
    const lUp = t > 13.4 && t < 13.95, lsx = t < 13.65 ? Math.cos(Math.PI * seg(t, 13.3, 13.5)) : Math.cos(Math.PI * seg(t, 13.85, 14.05));
    const rIdx = FL.findIndex(f => t >= f && t < f + .104);
    let rUp = false, rsx = 1;
    if (rIdx >= 0) { const u = (t - FL[rIdx]) / .104; rUp = u > .2 && u < .8; rsx = Math.cos(Math.PI * (u < .2 ? u / .2 * .5 + .5 : u > .8 ? (u - .8) / .2 * .5 : 0)); }
    if (toBars < 1) {
      const cin = E.back(seg(t, 13.1, 13.45));
      alpha(1 - toBars, () => {
        card(lerp(LX, BX(0), toBars), lerp(CY, BASE + 70, toBars), CW, CH, lsx, lUp || t > 13.48 && t < 13.9 || toBars > 0, BARS[0].seed, cin * lerp(1, .3, toBars));
        card(lerp(RX, BX(4), toBars), lerp(CY, BASE + 70, toBars), CW, CH, rsx, rUp || toBars > 0, BARS[4].seed, cin * lerp(1, .3, toBars));
        const ln1 = t >= 13.4 ? 1 : 0, rn = FL.filter(f => t >= f).length, rl = FL[rn - 1] ?? 0;
        alpha(cin * (1 - toBars * 2), () => {
          counter(LX - 90, 690, ln1, { size: 100, color: ln1 ? C.red : C.grey, prev: 0, roll: seg(t, 13.4, 13.5), unit: '次' });
          counter(RX - 110, 690, rn, { size: 100, color: rn ? C.red : C.grey, prev: Math.max(0, rn - 1), roll: seg(t, rl, rl + .09), unit: '次' });
        });
      });
    }
    if (toBars > 0) {
      // 问题气泡
      const q = E.back(seg(t, 17.7, 18.0));
      at(864, 222, q, 0, () => {
        rrect(-270, -48, 540, 96, 48, C.white, { w: 7 });
        ln([[-30, 46], [-48, 84], [6, 46]], { w: 7, fill: C.white, j: 0 });
        ctx.fillStyle = C.white; ctx.fillRect(-36, 38, 44, 12);
        text('这个字的意思，好不好？', 0, 14, { size: 40 });
      });
      // 坐标轴
      alpha(toBars, () => {
        ln([[250, BASE], [1440, BASE]], { w: 8, j: 0 });
        ln([[250, BASE], [250, 300]], { w: 8, j: 0 }); ln([[236, 316], [250, 296], [264, 316]], { w: 8, j: 0 });
        text('好感分', 280, 318, { size: 30, align: 'left', color: C.grey });
        BARS.forEach((b, i) => {
          const g = E.back(seg(t, BT(i), BT(i) + .35), 1.2), h = BH * b.v * g, x = BX(i);
          if (h > 1) {
            ctx.save(); ctx.beginPath(); ctx.roundRect(x - 70, BASE - h, 140, h, [14, 14, 0, 0]); ctx.fillStyle = i === 4 ? C.red : C.redL; ctx.fill();
            ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 10;
            for (let k = -200; k < 400; k += 34) { ctx.beginPath(); ctx.moveTo(x - 70 + k, BASE + 10); ctx.lineTo(x - 70 + k + 200, BASE - 200 - h); ctx.stroke(); }
            ctx.restore();
            ctx.save(); ctx.beginPath(); ctx.roundRect(x - 70, BASE - h, 140, h, [14, 14, 0, 0]); ctx.lineWidth = 7; ctx.strokeStyle = C.ink; ctx.stroke(); ctx.restore();
          }
          const lk = i === 0 || i === 4 ? 1 : seg(t, 17.7 + i * .08, 18.0 + i * .08);
          alpha(lk, () => { card(x - 34, BASE + 46, CW, CH, 1, true, b.seed, .26); text('×' + b.n, x + 10, BASE + 64, { size: 40, align: 'left', color: i === 4 ? C.red : C.ink, weight: 900 }); });
        });
        // 最高那根：小皇冠 + 心
        const cr = E.back(seg(t, 21.0, 21.3), 2);
        if (cr > 0) at(BX(4), BASE - BH * .95 - 50, cr, Math.sin(t * 5) * .08, () => { ctx.font = fnt(900, 70); ctx.fillStyle = C.red; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('♥', 0, 0); });
      });
    }
  }
  SCENES.push({ t0: 12.2, t1: 22.3, draw: lab });
  TRANS.push({ t0: 11.95, t1: 12.45, a: mirrorScene, b: lab, kind: TR.pushUp });
  ev(11.95, 'paperslide', { g: .6 });
  ev(12.35, 'labhum', { d: 10.1, g: .55 });
  ev(12.4, 'stamp', { g: .9 });
  ev(13.0, 'suck', { g: .4, pan: -.5 });
  ev(13.3, 'cardflip', { g: .8, pan: -.35 }); ev(13.85, 'cardflip', { g: .6, pan: -.35, f: .9 });
  FL.forEach((f, i) => ev(f, 'flick', { g: .38 + .2 * (i % 2), pan: .35, f: 1 + i * .012 }));
  ev(17.3, 'shuffle', { g: .6 });
  ev(17.7, 'knock', { g: .6 });
  BARS.forEach((b, i) => ev(BT(i), 'kalimba', { g: .7, f: [1, 1.122, 1.26, 1.335, 1.498][i], pan: -.5 + i * .25 }));
  ev(21.0, 'sparkle', { g: .6, pan: .5 });

  // ================= 为什么：大脑里的小路 =================
  const HX = 820, HY = 425, HR = 272;
  const ROAD = [[606, 560], [730, 660], [900, 250], [1040, 320]];
  const roadAt = u => { const [a, b, c, d] = ROAD, v = 1 - u; return [v * v * v * a[0] + 3 * v * v * u * b[0] + 3 * v * u * u * c[0] + u * u * u * d[0], v * v * v * a[1] + 3 * v * v * u * b[1] + 3 * v * u * u * c[1] + u * u * u * d[1]]; };
  const ROADPTS = Array.from({ length: 41 }, (_, i) => roadAt(i / 40));
  const TUFTS = (() => { const r = rng(77), o = []; for (let i = 0; i < 46; i++) { const u = r(), p = roadAt(u), off = (r() - .5) * 90; o.push({ x: p[0] + off * .8, y: p[1] + off * .5 - 6, s: .7 + r() * .6, d: r() }); } return o; })();
  function brain(t) {
    paper();
    tag('为什么');
    const pave = E.io(seg(t, 24.4, 25.0));
    // 大头
    arcL(HX, HY - 8, HR + 24, Math.PI * 1.12, Math.PI * 1.88, { w: 12 });
    [-1, 1].forEach(s => rrect(HX + s * (HR + 18) - 28, HY - 80, 56, 120, 22, C.mint, { w: 9 }));
    circle(HX, HY, HR, C.white, { w: 10 });
    text('你的大脑', HX, HY + HR - 36, { size: 32, color: C.grey });
    // 路：一开始是一串淡淡的点，被走多了变成铺好的路
    ctx.save(); ctx.beginPath(); ctx.arc(HX, HY, HR - 6, 0, 7); ctx.clip();
    alpha(1 - pave, () => ln(ROADPTS, { w: 6, color: C.soft, j: 0 }));
    if (pave > 0) {
      ln(ROADPTS, { w: 70 * pave, color: C.ink, j: 0 }); ln(ROADPTS, { w: 56 * pave, color: C.soft, j: 0 });
      ctx.save(); ctx.setLineDash([22, 22]); ln(ROADPTS, { w: 5 * pave, color: C.white, j: 0 }); ctx.restore();
    }
    // 草丛：被踩平
    TUFTS.forEach((g, i) => {
      const k = 1 - E.in(seg(t, 24.4 + g.d * .4, 24.7 + g.d * .4));
      if (k <= 0) return;
      at(g.x, g.y, g.s * k, 0, () => { ln([[-10, 0], [-14, -26]], { w: 6, color: C.mint, seed: i }); ln([[0, 0], [2, -34]], { w: 6, color: C.mint, seed: i + 1 }); ln([[10, 0], [16, -24]], { w: 6, color: C.mint, seed: i + 2 }); });
    });
    // 小人：先磕磕绊绊，后面一路小跑
    let u, pose, mood, bob = 0, ph;
    if (t < 24.4) { const p = seg(t, 22.5, 24.4); u = p * .34 + Math.sin(p * 20) * .006; pose = 'walk'; mood = 'awkward'; ph = t * 7; bob = Math.abs(Math.sin(t * 7)) * -6 + (Math.sin(t * 3.1) > .85 ? 8 : 0); }
    else if (t < 25.0) { u = .34; pose = 'stand'; mood = 'flat'; ph = 0; }
    else { u = ((t - 25.0) / 1.05 + .34) % 1; pose = 'run'; mood = 'grin'; ph = t * 22; bob = -Math.abs(Math.sin(t * 22)) * 8; }
    const p = roadAt(u), q = roadAt(Math.min(1, u + .01)), dir = q[0] >= p[0] ? 1 : -1;
    at(p[0], p[1] - 92 + bob, .24, 0, () => { ctx.scale(dir, 1); stick(0, 0, 1, { pose, mood, phase: ph, lw: 12 }); });
    if (t < 24.4 && Math.sin(t * 3.1) > .85) alpha(1, () => text('!', p[0] + 30, p[1] - 140, { size: 40, color: C.red, weight: 900 }));
    if (t > 25.0) for (let i = 0; i < 3; i++) ln([[p[0] - dir * (40 + i * 6), p[1] - 110 + i * 22], [p[0] - dir * (80 + i * 12), p[1] - 110 + i * 22]], { w: 5, color: C.grey });
    ctx.restore();
    // 右边计数：走过几次
    text('走过', 1190, 250, { size: 36, align: 'left', color: C.grey });
    const v = t < 24.4 ? 1 : lerp(1, 25, E.io(seg(t, 24.4, 25.0))), n = Math.floor(v);
    counter(1170, 400, n, { size: 130, prev: Math.max(1, n - 1), roll: t < 25 && t > 24.4 ? v - n : 1, color: C.red });
    // 左边：顺 → 喜欢
    const s1 = E.back(seg(t, 25.4, 25.7)), s2 = E.back(seg(t, 26.2, 26.5));
    if (s1 > 0) at(330, 360, s1, 0, () => { circle(0, 0, 78, C.white, { w: 8 }); text('顺', 0, 30, { size: 86, weight: 900 }); });
    if (s2 > 0) {
      ln([[330, 455], [330, 520]], { w: 8 }); ln([[314, 504], [330, 524], [346, 504]], { w: 8 });
      at(330, 600, s2, Math.sin(t * 5) * .06, () => { circle(0, 0, 78, C.red, { w: 8 }); text('喜欢', 0, 16, { size: 46, color: C.white, weight: 900 }); });
    }
  }
  SCENES.push({ t0: 22.3, t1: 27.3, draw: brain });
  TRANS.push({ t0: 22.05, t1: 22.5, a: lab, b: brain, kind: TR.pushL });
  ev(22.05, 'paperslide', { g: .55, f: .9 });
  ev(22.3, 'breeze', { d: 5.1, g: .55 });
  for (let x = 22.6, i = 0; x < 24.35; x += .3 + (i % 3) * .07, i++) ev(x, 'grass', { g: .55, pan: -.2 + i * .04 });
  ev(23.85, 'stumble', { g: .5 });
  ev(24.4, 'trample', { g: .65 }); ev(24.4, 'spin', { d: .6, g: .45, pan: .4 });
  for (let x = 25.0, i = 0; x < 27.2; x += .135, i++) ev(x, 'patter', { g: .3 + .1 * (i % 2), pan: Math.sin(i * .5) * .4 });
  ev(25.4, 'woodbell', { g: .7, pan: -.6 });
  ev(26.2, 'warm', { g: .65, pan: -.6 });

  // ================= 但是：闹钟 =================
  const RINGS = [[27.6, .45], [28.35, .4], [28.95, .35], [29.45, .3], [29.85, .26], [30.18, .23], [30.46, .22], [30.72, .26]];
  function alarm(t) {
    paper();
    tag('但是', 1, C.red);
    const ri = RINGS.findIndex(([a, d]) => t >= a && t < a + d), ring = ri >= 0, n = RINGS.filter(([a]) => t >= a).length;
    const sh = ring ? Math.sin(t * 70) * (.05 + ri * .012) : 0;
    at(560, 440, 1, sh, () => {
      ln([[-110, 150], [-150, 210]], { w: 10 }); ln([[110, 150], [150, 210]], { w: 10 });
      [-1, 1].forEach(s => { at(s * 120, -150, 1, s * .5, () => { ctx.save(); ctx.beginPath(); ctx.arc(0, 0, 62, Math.PI, 0); ctx.closePath(); ctx.fillStyle = C.red; ctx.fill(); ctx.lineWidth = 9; ctx.strokeStyle = C.ink; ctx.stroke(); ctx.restore(); }); });
      ln([[0, -205], [0, -180]], { w: 10 }); circle(0, -212, 14, C.ink, { w: 0 });
      circle(0, 0, 190, C.red, { w: 10 }); circle(0, 0, 150, C.white, { w: 8 });
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; ln([[Math.cos(a) * 128, Math.sin(a) * 128], [Math.cos(a) * 140, Math.sin(a) * 140]], { w: 6, j: 0 }); }
      ln([[0, 0], [0, -95]], { w: 10 }); ln([[0, 0], [70, 40]], { w: 10 }); circle(0, 0, 12, C.ink, { w: 0 });
    });
    if (ring) { const k = ri + 1; [-1, 1].forEach(s => { for (let i = 0; i < 3; i++) ln([[560 + s * (230 + i * 26), 290 - i * 22], [560 + s * (262 + i * 30), 270 - i * 30]], { w: 6 + k * .4, color: i % 2 ? C.red : C.ink, j: 0 }); }); }
    text('响了', 880, 175, { size: 36, align: 'left', color: C.grey });
    const last = RINGS[Math.max(0, n - 1)][0];
    counter(870, 340, Math.max(1, n), { size: 150, prev: Math.max(1, n - 1), roll: n ? seg(t, last, last + .1) : 1, unit: '次' });
    const fv = lerp(.38, .03, E.io(seg(t, 27.6, 30.9)));
    favorBar(880, 400, 470, fv, { color: fv < .15 ? C.grey : C.red });
    const fx = shakeAt(t, ri >= 0 ? RINGS[ri][0] : 0, 6, 6);
    stick(1430 + fx, 420, .62, { pose: 'ears', mood: 'angry', nod: ring ? Math.sin(t * 40) * .05 : 0 });
    if (n >= 4) alpha(seg(t, 29.5, 29.7), () => at(1505, 345, 1 + Math.sin(t * 14) * .08, 0, () => [0, 1, 2, 3].forEach(i => at(0, 0, 1, i * Math.PI / 2, () => ln(qd([8, -22], [8, -8], [22, -8]), { w: 7, color: C.red, j: 0 })))));
  }
  SCENES.push({ t0: 27.3, t1: 31.1, draw: alarm });
  TRANS.push({ t0: 27.05, t1: 27.5, a: brain, b: alarm, kind: TR.dropIn });
  ev(27.3, 'thud', { g: .8 });
  RINGS.forEach(([a, d], i) => ev(a, 'alarm', { d, g: .45 + i * .06, f: 1 + i * .02 }));
  ev(29.5, 'grumble', { g: .5, pan: .5 });

  // 闹钟 → 唱片：唱片大小的圆从中心张开
  TRANS.push({ t0: 31.1, t1: 31.6, a: alarm, b: player, kind: (p, A, B) => TR.disc(p, A, B, VX, VY) });
  ev(31.1, 'swoosh', { g: .5 });
})();
