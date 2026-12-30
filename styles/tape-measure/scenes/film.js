// 《刷抖音一年，手指划了多远？》· 约 40 秒，9 句字幕，动作落在 112 BPM 的拍上（4.435 s 重拍 = “？”砸下 + 卷尺射出）
// 0 木工台：卷尺 + “5 厘米”，手指从 0 划到 5 → 按下卷尺盒按钮
// 1 重拍：大问号砸下、“5 厘米”被撞飞、卷尺射出去，木屑迸出 → 镜头顺着卷尺甩到右边
// 2 时钟转 5 圈（5 小时）÷ 20 秒 → 计数器滚到 900 次
// 3 卷尺在拐角竖起来，贴着 15 层楼往上爬 → 45 米
// 4 指数拉远：一天 45 米一段一段接上去，公里桩一根根冒出来 → 砸下“16.4 公里”
// 5 拉直的线拱起来变成两座珠峰（第二座差 14%）
// 6 地图卡片把山推走：上海 → 杭州 164 公里
// 7 卷尺“啪”地收回盒子 → 365 格日历涂满 76 格
// 8 日历翻面：醒着的时间条，刷掉三分之一；手指悬在按钮上方没按下去
window.EXTRA_CHARS = '厘米一次上划？小时秒条次层楼米公里第天珠峰座还差第上海杭州东海年醒着的时间每天睡刷抖音关注≈×÷';
(() => {
  // ================= 字幕 =================
  cap('c0', '刷抖音，手指往上划一下，大约 5 厘米。', 0.05, 3.35, '5 厘米');
  cap('c1', '你猜，一年下来，这根手指划了多远？', 3.42, 6.62, '划了多远');
  cap('c2', '按每天刷 5 小时、20 秒划一条来算，一天要划 900 次。', 6.72, 11.68, '900 次');
  cap('c3', '900 次 × 5 厘米，每天就是 45 米，差不多 15 层楼高。', 11.78, 16.68, '15 层楼高');
  cap('c4', '一年 365 天加起来：16.4 公里。', 16.78, 20.95, '16.4 公里');
  cap('c5', '珠穆朗玛峰高 8849 米，你一年划上去将近两座。', 21.05, 25.6, '将近两座');
  cap('c6', '刷十年，就是 164 公里，差不多从上海划到杭州。', 25.7, 29.85, '从上海划到杭州');
  cap('c7', '但比距离更长的，是时间：一年 1825 小时，整整 76 天。', 29.95, 34.85, '整整 76 天');
  cap('c8', '你划走的不只是 16 公里，还有一年里醒着的三分之一。', 34.95, 39.45, '醒着的三分之一');
  window.DUR = 39.9;

  // ================= 拍点 =================
  const DROP = 4.435;
  const PUMPS = [4.969, 5.503, 6.037];
  const CM = 150, TX0 = -420, TY = -15, TH = 150;     // 卷尺：0 刻度在 x=-420，上沿 y=-15，高 150
  const CASE = [-560, 60, 170];
  const CORNER = 3400, M_PX = 28;                      // 卷尺在 x=3400 拐上楼；竖着 1 米 = 28 像素
  const DAYPX = 45 * M_PX, YEARPX = 365 * DAYPX;       // 一天 1260，一年 459900

  // ================= 镜头 =================
  CAMK.push(
    [0, -60, -1100, 1.0], [3.22, -60, -1100, 1.02], [4.0, -60, -60, 1.0], [DROP, -70, -60, 1.0], [6.08, -40, -60, 1.05],
    [6.78, 2480, -120, 1.0], [11.68, 2480, -120, 1.03],
    [12.45, 3600, -150, .85], [15.07, 3660, -510, .55], [16.68, 3660, -510, .55],
    // 16.68–21.8 由 CAMF 接管（指数拉远 + 推近）
    [21.8, 470000, 60, 1.0], [25.2, 470000, 60, 1.0], [25.704, 471400, 60, 1.0, 'out'], [29.7, 471500, 60, 1.0], [29.953, 473000, 60, 1.0, 'in'],
    [29.954, 60, -60, 1.0], [34.7, 60, -60, 1.04], [39.9, 60, -70, 1.1],
  );
  const zoomOut = t => {   // 16.68 → 19.32：楼的位置从屏幕中间滑到左边，线一直贴着地
    const u = E.io(seg(t, 16.68, 19.32)), z = Math.exp(lerp(Math.log(.55), Math.log(.003), u));
    const sx = lerp(864 + (CORNER - 3660) * .55, 174, E.sine(u)), sy = lerp(470 + (60 + 510) * .55, 470, u);
    return [t, CORNER - (sx - CX) / z, 60 - (sy - CY) / z, z, 0];
  };
  window.CAMF = t => {
    if (t < 16.68 || t >= 21.8) return null;
    if (t < 20.95) return zoomOut(t);
    const a = zoomOut(19.32), u = E.io(seg(t, 20.95, 21.8));   // 推近到线的尽头以外（空台面），木纹回来
    return [t, lerp(a[1], 470000, u), lerp(a[2], 60, u), Math.exp(lerp(Math.log(a[3]), 0, u)), 0];
  };

  // ================= 木屑 =================
  BURSTS.push({ t: DROP, x: -60, y: -150, n: 190, v: 2200, seed: 1 });
  BURSTS.push({ t: DROP, x: -390, y: 60, n: 60, v: 1500, seed: 2, dir: 0, spread: .7 });
  PUMPS.forEach((b, i) => BURSTS.push({ t: b, x: -60 + (i % 2 ? 160 : -160), y: -220, n: 26, v: 700, seed: 10 + i }));
  BURSTS.push({ t: 8.673, x: 2160, y: -330, n: 40, v: 900, seed: 20 });
  BURSTS.push({ t: 10.809, x: 2800, y: -330, n: 60, v: 1100, seed: 21 });
  BURSTS.push({ t: 15.07, x: 3475, y: -1125, n: 90, v: 1700, seed: 22, s: 1.6 });
  BURSTS.push({ t: 29.954, x: -390, y: 60, n: 50, v: 1100, seed: 23, dir: 0, spread: 1.4 });
  BURSTS.push({ t: 33.158, x: 330, y: -110, n: 80, v: 1300, seed: 24 });
  BURSTS.push({ t: 36.362, x: 330, y: 20, n: 50, v: 900, seed: 25 });
  // 屏幕空间里的木屑（拉远 / 山 / 地图那几段）
  const SB = [
    { t: 19.319, x: 864, y: 255, n: 200, v: 2300, seed: 30 },
    { t: 19.853, x: 600, y: 300, n: 24, v: 700, seed: 31 }, { t: 20.387, x: 1130, y: 300, n: 24, v: 700, seed: 32 },
    { t: 23.58, x: 560, y: 260, n: 60, v: 1000, seed: 33 },
    { t: 25.704, x: 864, y: 440, n: 50, v: 1200, seed: 34 },
    { t: 27.841, x: 884, y: 460, n: 70, v: 1200, seed: 35 },
  ];


  // ================= 开头：6.9 英寸手机 + 竖尺（1 厘米 = 40 像素，真实比例） =================
  // 6.9 英寸 19.5:9 屏：对角 17.5 厘米 → 屏高约 15.9、宽约 7.4 厘米；机身取 16.3 × 7.7 厘米
  const PC = 40, PH = [-364, -1100], BODY = [7.7 * PC, 16.3 * PC], SCR = [7.35 * PC, 15.9 * PC];
  const RULX = -190, RULB = PH[1] + BODY[1] / 2 + 4;            // 竖尺：左沿 x，0 刻度在机身底边
  const SW = [[.58, 1.649], [2.25, 2.95]];                       // 两次上划
  const Y0 = PH[1] + 3.5 * PC, Y1 = Y0 - 5 * PC;                  // 指尖从这里划到这里（5 厘米）
  const swipeP = t => SW.reduce((m, [a, b]) => t >= a ? (t < b ? E.io(seg(t, a, b)) : m) : m, 0);
  const swipeIdx = t => SW.filter(([a, b]) => t >= b).length;
  function phoneFinger(t) {
    // 一次划完把手指放回起点（在下一次划之前）
    const k = swipeIdx(t), inSw = SW.some(([a, b]) => t >= a && t < b);
    let y = inSw ? lerp(Y0, Y1, swipeP(t)) : Y1;
    if (!inSw && k === 1 && t > 1.75) y = lerp(Y1, Y0, E.io(seg(t, 1.75, 2.2)));
    return [PH[0] + 30, y];
  }
  function feedCard(i, x, y, w, h) {
    const C = [['#ff9a62', '#c2416b'], ['#5ec4c0', '#2d5f8a'], ['#f6d365', '#e07a2e'], ['#a18cd1', '#5b4b9a']][i % 4];
    ctx.fillStyle = linear(x, y, x, y + h, [[0, C[0]], [1, C[1]]]); ctx.fillRect(x, y, w, h);
    const R = rng(i * 13 + 5);
    // 大一点的简单图形，代表视频画面（不放小字）
    ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(x + w * (.3 + R() * .4), y + h * (.28 + R() * .1), w * .16, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.moveTo(x, y + h * .62); ctx.lineTo(x + w * .35, y + h * .45); ctx.lineTo(x + w * .6, y + h * .56); ctx.lineTo(x + w, y + h * .4); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(x + w - 34, y + h * .55 + k * 62, 18, 0, 7); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,.75)'; rr(x + 22, y + h - 92, w * .55, 14, 7); ctx.fill(); rr(x + 22, y + h - 64, w * .38, 14, 7); ctx.fill();
  }
  function phoneScene(t, o = {}) {
    if (t > 4.3) return;
    const [cx, cy] = PH, [bw, bh] = BODY, [sw, sh] = SCR;
    // 机身
    ctx.save(); ctx.shadowColor = 'rgba(60,30,5,.4)'; ctx.shadowBlur = 30; ctx.shadowOffsetX = 12; ctx.shadowOffsetY = 16;
    ctx.fillStyle = '#1d1d20'; rr(cx - bw / 2, cy - bh / 2, bw, bh, 46); ctx.fill(); ctx.restore();
    ctx.strokeStyle = '#4a4a50'; ctx.lineWidth = 3; rr(cx - bw / 2 + 1.5, cy - bh / 2 + 1.5, bw - 3, bh - 3, 45); ctx.stroke();
    // 屏幕：一页一个视频，往上划一次翻一页
    const pg = swipeIdx(t) + swipeP(t) * (SW.some(([a, b]) => t >= a && t < b) ? 1 : 0);
    const sx = cx - sw / 2, sy = cy - sh / 2;
    ctx.save(); rr(sx, sy, sw, sh, 38); ctx.clip();
    const p0 = Math.floor(pg), fr = pg - p0;
    feedCard(p0, sx, sy - fr * sh, sw, sh); feedCard(p0 + 1, sx, sy + (1 - fr) * sh, sw, sh);
    ctx.restore();
    ctx.fillStyle = '#000'; rr(cx - 46, sy + 16, 92, 26, 13); ctx.fill();   // 灵动岛那块
    // 6.9 英寸：屏幕对角线
    const da = seg(t, .1, .5);
    alpha(da * .9, () => {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.setLineDash([12, 10]);
      ctx.beginPath(); ctx.moveTo(sx + 14, sy + sh - 14); ctx.lineTo(lerp(sx + 14, sx + sw - 14, da), lerp(sy + sh - 14, sy + 14, da)); ctx.stroke(); ctx.setLineDash([]);
    });
    alpha(1, () => at(cx - bw / 2 - 26, cy - 120, 1, 0, () => {
      text('6.9', 0, -30, { size: 74, font: MONO, weight: 700, col: INK, align: 'right' });
      text('英寸手机', 0, 36, { size: 40, col: INK, align: 'right' });
    }));
    // 竖尺
    tapeV(RULX, RULB, 17.5 * PC, 92, PC);
    // 划过的那 5 厘米：尺上标红 + 两条虚线引过去
    const on = Math.max(...SW.map(([a, b]) => t >= a ? 1 : 0)), p = swipeP(t);
    const ytop = swipeIdx(t) >= 1 && !SW.some(([a, b]) => t >= a && t < b) ? Y1 : lerp(Y0, Y1, p);
    if (on) {
      ctx.fillStyle = 'rgba(214,40,32,.35)'; ctx.fillRect(RULX, ytop, 92, Y0 - ytop);
      ctx.strokeStyle = RED; ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
      for (const yy of [Y0, ytop]) { ctx.beginPath(); ctx.moveTo(PH[0] + 30, yy); ctx.lineTo(RULX + 92, yy); ctx.stroke(); }
      ctx.setLineDash([]);
      // 尺子右边的括号
      ctx.strokeStyle = RED; ctx.lineWidth = 7; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(RULX + 108, Y0); ctx.lineTo(RULX + 132, Y0); ctx.lineTo(RULX + 132, ytop); ctx.lineTo(RULX + 108, ytop); ctx.stroke();
    }
    // 大字：第一帧就在
    if (o.cover) { text('5 厘米', RULX + 146, (Y0 + Y1) / 2, { size: 40, col: RED, align: 'left' }); return; }
    at(330, -1150, 1, 0, () => bigNum('5', '厘米', 0, 0, 230));
    alpha(seg(t, 1.5, 1.8), () => { text('一次上划', 330, -1000, { size: 54, col: RED }); });
    alpha(seg(t, 1.6, 1.9), () => penArrowS(RULX + 140, (Y0 + Y1) / 2, 130, -1080));
  }
  window.PHONE = (t, o) => { phoneScene(t, o); finger(...phoneFinger(t), .5, .12); };
  function penArrowS(x0, y0, x1, y1) {
    ctx.strokeStyle = RED; ctx.lineWidth = 5; ctx.lineCap = 'round';
    const mx = (x0 + x1) / 2, my = y0;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(mx, my, x1, y1); ctx.stroke();
    const a = Math.atan2(y1 - my, x1 - mx);
    for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - Math.cos(a + d * .5) * 22, y1 - Math.sin(a + d * .5) * 22); ctx.stroke(); }
  }
  // ================= 场景 0–1：木工台 =================
  const fingerX = t => lerp(TX0, TX0 + 5 * CM, E.io(seg(t, .58, 1.649)));
  const tapeEndH = t => t < DROP ? 980 : lerp(980, CORNER, E.expo(seg(t, DROP, DROP + .5)));
  function scene01(t) {
    if (t > 29.9) return;
    // 卷尺（横）
    const end = tapeEndH(t);
    tapeH(TX0, end, TY, TH, CM);
    if (t < DROP + .6) tapeHook(end, TY + TH / 2, 0, TH);
    // 卷尺射出时的速度线
    const sl = seg(t, DROP, DROP + .45);
    if (sl > 0 && sl < 1) alpha(1 - sl, () => {
      ctx.strokeStyle = 'rgba(255,250,235,.9)'; ctx.lineCap = 'round';
      for (let i = 0; i < 9; i++) { const y = TY - 40 - i * 22 + (i > 4 ? TH + 220 : 0), x0 = -380 + hash(i) * 300, L = 500 + hash(i + 5) * 900; ctx.lineWidth = 5 + hash(i + 2) * 6; ctx.beginPath(); ctx.moveTo(x0 + sl * 600, y); ctx.lineTo(x0 + sl * 600 + L * (1 - sl * .6), y); ctx.stroke(); }
    });
    // 卷尺盒
    const press = t < DROP ? E.in(seg(t, 4.2, DROP)) : 1 - seg(t, DROP + .1, DROP + .35);
    const spin = (t < DROP ? 0 : 50 * E.out(seg(t, DROP, DROP + 1.6))) + (t > 29.954 ? -30 * E.out(seg(t, 29.954, 31)) : 0);
    tapeCase(CASE[0], CASE[1], CASE[2], press, spin);
    // 大问号：从上面砸下来，之后每拍跳一下
    if (t > 4.1 && t < 6.9) {
      const f = E.in(seg(t, 4.12, DROP)), pump = PUMPS.reduce((m, b) => m + Math.exp(-Math.max(0, t - b) * 9) * (t > b ? 1 : 0), 0);
      const land = t > DROP ? Math.exp(-(t - DROP) * 7) * Math.sin((t - DROP) * 30) * .12 : 0;
      const sc = lerp(2.2, 1, f) * (1 + pump * .1 + land), y = lerp(-1100, -200, f);
      at(-60, y, sc, -.05, () => {
        text('？', 8, 14, { size: 380, col: 'rgba(70,40,10,.25)' });
        text('？', 0, 0, { size: 380, col: RED, stroke: '#fff7e6', sw: 14 });
      });
    }
    // 手指：划 → 移到按钮上 → 按下 → 被冲开
    if (t < DROP + .6) {
      const mv = E.io(seg(t, 3.3, 4.15)), dip = t < DROP ? E.in(seg(t, 4.2, DROP)) * 22 : 22;
      const knock = E.out(seg(t, DROP, DROP + .6));
      const [px, py] = phoneFinger(t);
      const x = lerp(px, CASE[0], mv) - 300 * knock, y = lerp(py, CASE[1] - CASE[2] - 30 + dip, mv) + 500 * knock;
      finger(x, y, lerp(.5, .55, mv), lerp(.12, 0, mv) - .6 * knock, 1 - knock);
    }
    shock(t, DROP, -60, -200, 1100);
  }

  // ================= 场景 2：时钟 ÷ 计数器 =================
  function clockFace(x, y, r, turns) {
    ctx.save(); ctx.shadowColor = 'rgba(70,40,10,.35)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 10;
    ctx.fillStyle = '#2a2622'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.restore();
    ctx.fillStyle = PAPER; ctx.beginPath(); ctx.arc(x, y, r * .86, 0, 7); ctx.fill();
    // 已经转过的扇形（淡黄）
    const frac = turns % 1, whole = Math.floor(turns);
    if (turns > 0) { ctx.fillStyle = 'rgba(246,200,28,.45)'; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r * .86, -Math.PI / 2, -Math.PI / 2 + (whole >= 1 && frac < .001 ? Math.PI * 2 : frac * Math.PI * 2)); ctx.fill(); }
    for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, big = i % 5 === 0, r0 = r * (big ? .7 : .77); ctx.strokeStyle = INK; ctx.lineWidth = big ? 5 : 2; ctx.beginPath(); ctx.moveTo(x + Math.sin(a) * r0, y - Math.cos(a) * r0); ctx.lineTo(x + Math.sin(a) * r * .82, y - Math.cos(a) * r * .82); ctx.stroke(); }
    const hand = (a, L, w, c) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(a) * L, y - Math.cos(a) * L); ctx.stroke(); };
    hand(turns / 12 * Math.PI * 2, r * .42, 9, INK); hand(turns * Math.PI * 2, r * .66, 6, RED);
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill();
    text(`${Math.min(5, whole)} 圈`, x, y + r * .4, { size: 30, col: 'rgba(27,23,18,.6)' });
  }
  function counter(x, y, r, val, press) {
    // 手按计数器：银色圆壳 + 指环 + 顶上的按钮 + 三位数字窗
    ctx.save(); ctx.shadowColor = 'rgba(70,40,10,.35)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 10;
    ctx.fillStyle = radial(x - r * .3, y - r * .4, r * 1.3, [[0, '#f3f5f7'], [.6, '#aeb4ba'], [1, '#6c737a']]); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.restore();
    ctx.strokeStyle = '#5b6168'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke();
    ctx.lineWidth = 14; ctx.strokeStyle = '#8f969d'; ctx.beginPath(); ctx.arc(x, y + r + 30, 44, Math.PI * 1.15, Math.PI * 1.85, true); ctx.stroke();
    const by = y - r - 18 + press * 12;
    ctx.fillStyle = linear(0, by - 26, 0, by + 26, [[0, '#e9ecef'], [1, '#7d848b']]); rr(x - 34, by - 26, 68, 40, 8); ctx.fill(); ctx.strokeStyle = '#5b6168'; ctx.lineWidth = 3; ctx.stroke();
    // 数字窗：每一位都是滚轮
    const ww = 64, wh = 92, digits = 3;
    ctx.fillStyle = '#16181b'; rr(x - ww * digits / 2 - 10, y - wh / 2 - 8, ww * digits + 20, wh + 16, 10); ctx.fill();
    for (let d = 0; d < digits; d++) {
      const place = Math.pow(10, digits - 1 - d), v = val / place, cx = x - ww * digits / 2 + ww * d + ww / 2;
      // 低位连续滚、高位只在进位时滚
      const roll = place === 1 ? val : Math.floor(val / place) + Math.max(0, (val % place) - (place - 1));
      ctx.save(); ctx.beginPath(); ctx.rect(cx - ww / 2 + 3, y - wh / 2, ww - 6, wh); ctx.clip();
      ctx.fillStyle = '#fbf8f1'; ctx.fillRect(cx - ww / 2 + 3, y - wh / 2, ww - 6, wh);
      const base = Math.floor(roll), fr = roll - base;
      for (let k = -1; k <= 1; k++) text(String(((base + k) % 10 + 10) % 10), cx, y - (k - fr) * wh * -1 + 4, { size: 74, font: MONO, weight: 700, col: INK });
      ctx.fillStyle = linear(0, y - wh / 2, 0, y + wh / 2, [[0, 'rgba(0,0,0,.35)'], [.25, 'rgba(0,0,0,0)'], [.75, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.35)']]); ctx.fillRect(cx - ww / 2, y - wh / 2, ww, wh);
      ctx.restore();
    }
  }
  const pop = (t, t0, d = .3) => t < t0 ? 0 : E.back(seg(t, t0, t0 + d), 2.4);
  function scene2(t) {
    if (t < 6.3 || t > 12.9) return;
    const a = seg(t, 6.45, 6.8);
    const turns = 5 * E.io(seg(t, 6.95, 8.673));
    alpha(a, () => clockFace(2160, -330, 140, turns));
    alpha(a, () => counter(2800, -330, 130, 900 * E.io(seg(t, 9.85, 10.809)), (t > 9.85 && t < 10.809) ? (Math.sin(t * 60) > 0 ? 1 : 0) : 0));
    const p1 = pop(t, 8.673); if (p1 > 0) at(2160, -140, p1, -.03, () => bigNum('5', '小时', 0, 0, 84, RED, INK));
    const p2 = pop(t, 9.741); if (p2 > 0) at(2480, -330, p2, 0, () => { text('÷', 0, -50, { size: 110, col: INK }); bigNum('20', '秒', 0, 50, 64, INK, INK); });
    const p3 = pop(t, 10.809, .35); if (p3 > 0) at(2800, -140, p3, .03, () => bigNum('900', '次', 0, 0, 96, RED, INK));
  }

  // ================= 场景 3：楼 =================
  const vlen = t => DAYPX * E.io(seg(t, 12.4, 15.07));
  function building(t, a) {
    const x0 = 3600, w = 320, fh = 3 * M_PX, n = 15, gy = TY + TH, top = gy - n * fh, lit = Math.floor(vlen(t) / fh);
    const rise = E.out(a);
    ctx.save(); ctx.translate(x0, gy); ctx.scale(1, rise); ctx.translate(-x0, -gy);
    ctx.save(); ctx.shadowColor = 'rgba(70,40,10,.35)'; ctx.shadowBlur = 20; ctx.shadowOffsetX = 10; ctx.shadowOffsetY = 8;
    ctx.fillStyle = '#f4efe4'; ctx.fillRect(x0, top, w, n * fh); ctx.restore();
    ctx.fillStyle = '#d8cfbd'; ctx.fillRect(x0 - 10, top - 18, w + 20, 18);
    for (let f = 0; f < n; f++) {
      const y = gy - (f + 1) * fh;
      ctx.strokeStyle = 'rgba(27,23,18,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + w, y); ctx.stroke();
      for (let k = 0; k < 4; k++) { ctx.fillStyle = f < lit ? '#ffd760' : '#8fa6b8'; ctx.fillRect(x0 + 22 + k * 74, y + 20, 50, 46); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.strokeRect(x0 + 22 + k * 74, y + 20, 50, 46); }
      text(`${f + 1}F`, x0 + w + 14, y + fh / 2, { size: 34, col: f < lit ? RED : 'rgba(27,23,18,.5)', align: 'left', font: MONO, weight: 700 });
    }
    ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.strokeRect(x0, top, w, n * fh);
    ctx.restore();
  }
  function scene3(t) {
    if (t < 11.6 || t > 29.9) return;
    const b = seg(t, 11.85, 12.4);
    if (t < 21) building(t, b);
    const L = vlen(t);
    if (L > 0 && t < 21) { tapeV(CORNER, TY + TH, L, TH, M_PX); tapeHook(CORNER + TH / 2, TY + TH - L, -Math.PI / 2, TH); }
    if (t < 17.5) {
      const p1 = pop(t, 15.07, .35);
      if (p1 > 0) at(3060, -980, p1, -.03, () => { text('每天', 0, -120, { size: 70, col: INK }); bigNum('45', '米', 0, 10, 180, RED, INK); });
      stamp(4170, -960, '15 层', .08, seg(t, 15.07 - .12, 15.07), { size: 70, sub: '≈ 45 m' });
      shock(t, 15.07, 3475, -1125, 900);
    }
  }

  // ================= 场景 4：一天一段接成一年 =================
  const lineEnd = t => {
    if (t < 16.9) return CORNER;
    const c = zoomOut(t), byCam = c[1] + 640 / c[3];
    return Math.min(CORNER + YEARPX, Math.max(CORNER + YEARPX * E.in(seg(t, 16.9, 19.3)), byCam));
  };
  function scene4(t) {
    if (t < 16.7 || t > 20.951) return;
    const end = lineEnd(t), h = Math.max(TH, 16 / ZOOM);
    tapeH(CORNER, end, 60 - h / 2, h, 1e7);   // 这段不画刻度，只画每天的接缝
    // 每天一段的接缝（够宽才画）
    if (DAYPX * ZOOM > 5) {
      ctx.fillStyle = 'rgba(27,23,18,.7)';
      const a = Math.max(1, Math.floor((VIEW.x0 - CORNER) / DAYPX)), b = Math.min(365, Math.ceil((Math.min(end, VIEW.x1) - CORNER) / DAYPX));
      for (let d = a; d <= b; d++) { const x = CORNER + d * DAYPX; ctx.fillRect(x - 1.5 / ZOOM, 60 - h / 2 - 6 / ZOOM, 3 / ZOOM, h + 12 / ZOOM); }
    }
    // 公里桩
    for (let k = 1; k <= 16; k++) {
      const x = CORNER + k * 1000 * M_PX; if (x > end) break;
      const s = 1 / ZOOM, big = k % 5 === 0, sz = Math.min(1, (28000 * ZOOM) / 60);
      at(x, 60 - h / 2, s, 0, () => {
        ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -(big ? 70 : 40)); ctx.stroke();
        ctx.fillStyle = big ? RED : '#e0574e'; ctx.beginPath(); ctx.moveTo(0, -(big ? 70 : 40)); ctx.lineTo(big ? 34 : 20, -(big ? 60 : 34)); ctx.lineTo(0, -(big ? 50 : 28)); ctx.fill();
        if (big || 28000 * ZOOM > 140) text(`${k} 公里`, 0, -(big ? 96 : 58), { size: big ? 28 : 22, col: INK });
      });
    }
  }

  // ================= 世界 =================
  WORLD = (t) => {
    phoneScene(t);
    scene3(t);
    scene01(t);
    scene2(t);
    scene4(t);
    scene7(t);
    for (const b of BURSTS) burstDraw(t, b);
  };

  // ================= 场景 5–6：屏幕空间（山、地图） =================
  const MT = [[150, 760], [300, 760], [400, 560], [440, 585], [560, 260], [640, 400], [690, 370], [800, 620], [880, 760], [960, 760], [1060, 560], [1100, 585], [1202, 330]];
  const GHOST = [[1202, 330], [1230, 260], [1310, 400], [1360, 370], [1470, 620], [1550, 760]];
  const cum = [0]; for (let i = 1; i < MT.length; i++) cum.push(cum[i - 1] + Math.hypot(MT[i][0] - MT[i - 1][0], MT[i][1] - MT[i - 1][1]));
  const FLAT = MT.map((p, i) => [174 + (1554 - 174) * cum[i] / cum[cum.length - 1], 470]);
  const push = t => -1400 * E.out(seg(t, 25.2, 25.704));       // 地图卡片把山推走
  function mountains(t) {
    if (t < 20.95 || t > 25.9) return;
    const u = E.io(seg(t, 20.95, 22.3)), ox = push(t);
    ctx.save(); ctx.translate(ox, 0);
    // 第二座没封顶的虚线
    const gp = seg(t, 24.114, 24.6);
    if (gp > 0) {
      ctx.strokeStyle = 'rgba(27,23,18,.55)'; ctx.lineWidth = 5; ctx.setLineDash([14, 14]); ctx.beginPath();
      const L = GHOST.length - 1, n = gp * L; ctx.moveTo(...GHOST[0]);
      for (let i = 1; i <= Math.ceil(n); i++) { const f = Math.min(1, n - (i - 1)); ctx.lineTo(lerp(GHOST[i - 1][0], GHOST[i][0], f), lerp(GHOST[i - 1][1], GHOST[i][1], f)); }
      ctx.stroke(); ctx.setLineDash([]);
    }
    const pts = MT.map((p, i) => [lerp(FLAT[i][0], p[0], u), lerp(FLAT[i][1], p[1], u)]);
    const e = tapePath(pts, lerp(16, 72, u), 1, lerp(6, 13, u));
    if (u > .9) tapeHook(e[0], e[1], e[2], 72);
    // 峰顶插旗
    const fp = E.out(seg(t, 23.58 - .25, 23.58));
    if (fp > 0) {
      ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(560, 250); ctx.lineTo(560, 250 - 90 * fp); ctx.stroke();
      const fl = seg(t, 23.58, 23.8);
      if (fl > 0) { ctx.fillStyle = RED; ctx.beginPath(); ctx.moveTo(563, 162); ctx.quadraticCurveTo(600, 162 + Math.sin(t * 12) * 6, 640 * fl + 563 * (1 - fl), 183); ctx.quadraticCurveTo(600, 204 + Math.sin(t * 12 + 1) * 6, 563, 206); ctx.fill(); text('8849 米', 660, 186, { size: 42, col: INK, align: 'left', alpha: fl }); }
    }
    stamp(1080, 128, '≈ 1.86 座珠峰', -.05, seg(t, 24.114 - .12, 24.114), { size: 50 });
    alpha(seg(t, 24.5, 24.75), () => { text('第 2 座', 1230, 222, { size: 36, col: 'rgba(27,23,18,.6)' }); text('还差 14%', 1380, 300, { size: 44, col: RED, align: 'left' }); });
    ctx.restore();
  }
  function bigKm(t) {
    if (t < 19.0 || t > 25.9) return;
    const f = E.in(seg(t, 19.05, 19.319)), mv = E.io(seg(t, 20.95, 21.5));
    const s = lerp(1.8, 1, f) * lerp(1, .45, mv) * (1 + (t > 19.319 ? Math.exp(-(t - 19.319) * 7) * Math.sin((t - 19.319) * 30) * .08 : 0));
    const pumps = [19.853, 20.387].reduce((m, b) => m + (t > b ? Math.exp(-(t - b) * 10) : 0), 0) * .06;
    alpha(clamp(f * 3), () => at(lerp(864, 330, mv) + push(t), lerp(255, 170, mv), s * (1 + pumps), 0, () => {
      text('一年', -440, -6, { size: 72, col: RED, alpha: 1 - mv });
      bigNum('16.4', '公里', 0, 0, 220, INK, INK);
    }));
  }
  function dayCounter(t) {
    if (t < 16.95 || t > 19.6) return;
    const day = Math.max(1, Math.min(365, Math.round((lineEnd(t) - CORNER) / DAYPX)));
    alpha(seg(t, 16.95, 17.2) * (1 - seg(t, 19.15, 19.35)), () => {
      text('第', 300, 200, { size: 50, col: INK, align: 'right' });
      text(String(day), 318, 200, { size: 110, font: MONO, weight: 700, col: RED, align: 'left' });
      text('天', 318 + tw(String(day), 110, 700, MONO) + 14, 214, { size: 50, col: INK, align: 'left' });
    });
  }
  // 地图卡片
  const SH = [300, -190], HZ = [-260, 230];
  function mapCard(t) {
    if (t < 25.1 || t > 29.96) return;
    const cx = 864 + 1400 * (1 - E.out(seg(t, 25.2, 25.704))) - 1700 * E.in(seg(t, 29.7, 29.954)), cy = 440;
    at(cx, cy, 1, -.012, () => {
      const w = 1200, h = 640;
      ctx.save(); ctx.shadowColor = 'rgba(70,40,10,.4)'; ctx.shadowBlur = 24; ctx.shadowOffsetX = 8; ctx.shadowOffsetY = 12;
      ctx.fillStyle = '#f5efdf'; rr(-w / 2, -h / 2, w, h, 8); ctx.fill(); ctx.restore();
      ctx.save(); rr(-w / 2, -h / 2, w, h, 8); ctx.clip();
      ctx.strokeStyle = 'rgba(70,120,160,.18)'; ctx.lineWidth = 1.5;
      for (let x = -w / 2; x <= w / 2; x += 100) { ctx.beginPath(); ctx.moveTo(x, -h / 2); ctx.lineTo(x, h / 2); ctx.stroke(); }
      for (let y = -h / 2; y <= h / 2; y += 100) { ctx.beginPath(); ctx.moveTo(-w / 2, y); ctx.lineTo(w / 2, y); ctx.stroke(); }
      // 东边的海
      ctx.fillStyle = 'rgba(120,175,215,.45)'; ctx.beginPath(); ctx.moveTo(w / 2, -h / 2); ctx.lineTo(390, -h / 2);
      for (let y = -h / 2; y <= h / 2; y += 40) ctx.lineTo(390 - (y + h / 2) * .12 + Math.sin(y * .05) * 18, y);
      ctx.lineTo(w / 2, h / 2); ctx.closePath(); ctx.fill();
      text('东 海', 480, 120, { size: 40, col: 'rgba(40,90,140,.7)', weight: 700, spacing: 10 });
      ctx.restore();
      ctx.strokeStyle = '#5b4a33'; ctx.lineWidth = 4; rr(-w / 2, -h / 2, w, h, 8); ctx.stroke();
      // 指北针
      at(-520, 240, 1, 0, () => { ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 38, 0, 7); ctx.stroke(); ctx.fillStyle = RED; ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(9, 0); ctx.lineTo(-9, 0); ctx.fill(); ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(0, 34); ctx.lineTo(9, 0); ctx.lineTo(-9, 0); ctx.fill(); text('N', 0, -58, { size: 26, col: INK }); });
      // 上海 → 杭州 的卷尺（收回时从杭州缩回上海）
      const p = E.io(seg(t, 26.3, 27.6)) * (1 - E.in(seg(t, 29.55, 29.85)));
      if (p > 0) { const e = tapePath([SH, HZ], 46, p, 10); tapeHook(e[0], e[1], e[2], 46); }
      const dot = (x, y, name, al) => {
        ctx.fillStyle = RED; ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y, 16, 0, 7); ctx.fill(); ctx.stroke();
        text(name, x + (al === 'left' ? 30 : -30), y - 4, { size: 50, col: INK, align: al });
      };
      dot(...SH, '上海', 'left'); dot(...HZ, '杭州', 'right');
      stamp(-330, -200, '× 10 年', -.08, seg(t, 25.704 - .12, 25.704), { size: 60 });
      const p3 = pop(t, 27.841, .35); if (p3 > 0) at(-140, -20, p3, -.04, () => bigNum('164', '公里', 0, 0, 110, RED, INK));
    });
  }
  window.SCREEN = t => {
    dayCounter(t);
    mountains(t);
    bigKm(t);
    mapCard(t);
    for (const b of SB) burstDraw(t, b);
    shock(t, 19.319, 864, 255, 1100);
  };

  // ================= 场景 7–8：日历 =================
  const CAL = [330, -120, 800, 560];
  function calFront(t) {
    text('一年 · 365 天', 0, -232, { size: 44, col: INK });
    const cols = 26, cs = 22, gap = 4, gx = -cols * (cs + gap) / 2 + gap / 2, gy = -190;
    const filled = Math.round(76 * E.io(seg(t, 30.7, 32.09)));
    for (let i = 0; i < 365; i++) {
      const x = gx + (i % cols) * (cs + gap), y = gy + Math.floor(i / cols) * (cs + gap);
      ctx.fillStyle = i < filled ? YEL : '#ece6d8'; ctx.fillRect(x, y, cs, cs);
      ctx.strokeStyle = i < filled ? '#8a6a06' : 'rgba(27,23,18,.25)'; ctx.lineWidth = 1.5; ctx.strokeRect(x, y, cs, cs);
    }
    const p = pop(t, 32.09, .3);
    if (p > 0) at(0, 232, p, 0, () => { text('5 小时 × 365 天 =', -50, 0, { size: 38, col: INK, align: 'right' }); bigNum('1825', '小时', 140, 0, 70, RED, INK); });
    stamp(60, 10, '76 天', -.1, seg(t, 33.158 - .12, 33.158), { size: 120, sub: '整整 76 个 24 小时' });
  }
  function calBack(t) {
    text('一年里醒着的时间', 0, -200, { size: 48, col: INK });
    text('（每天醒 16 小时 × 365 天）', 0, -140, { size: 30, col: 'rgba(27,23,18,.6)', weight: 700 });
    const bw = 660, bh = 90, bx = -bw / 2, by = -40, fill = (1825 / 5840) * E.io(seg(t, 35.4, 36.362));
    ctx.fillStyle = '#ece6d8'; ctx.fillRect(bx, by, bw, bh);
    if (fill > 0) { ctx.save(); ctx.beginPath(); ctx.rect(bx, by, bw * fill, bh); ctx.clip(); const sv = VIEW; VIEW = { x0: -1e9, y0: -1e9, x1: 1e9, y1: 1e9 }; tapeH(bx, bx + bw, by, bh, 26); VIEW = sv; ctx.restore(); }
    ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.strokeRect(bx, by, bw, bh);
    ctx.strokeStyle = 'rgba(27,23,18,.35)'; ctx.lineWidth = 2; ctx.setLineDash([8, 8]);
    for (const k of [1, 2]) { ctx.beginPath(); ctx.moveTo(bx + bw * k / 3, by - 10); ctx.lineTo(bx + bw * k / 3, by + bh + 10); ctx.stroke(); }
    ctx.setLineDash([]);
    text('5840 小时', bx + bw, by + bh + 36, { size: 30, col: 'rgba(27,23,18,.6)', align: 'right', font: MONO, weight: 700 });
    alpha(seg(t, 35.6, 35.9), () => text('刷抖音 1825 小时', bx, by + bh + 36, { size: 32, col: RED, align: 'left' }));
    stamp(110, 170, '≈ 1/3', -.08, seg(t, 36.362 - .12, 36.362), { size: 96 });
  }
  function scene7(t) {
    if (t < 29.954) return;
    // 收回后的卷尺头
    tapeH(TX0, TX0 + 60, TY, TH, CM); tapeHook(TX0 + 60, TY + TH / 2, 0, TH);
    const jolt = 1 + .1 * Math.exp(-(t - 29.954) * 8) * Math.cos((t - 29.954) * 26);
    at(CASE[0], CASE[1], jolt, 0, () => tapeCase(0, 0, CASE[2], 0, -30 * E.out(seg(t, 29.954, 31))));
    // 日历卡：从右边滑进来，34.76–35.294 翻面
    const sl = E.out(seg(t, 30.0, 30.5)), fp = seg(t, 34.76, 35.294), sx = Math.abs(Math.cos(Math.PI * E.io(fp)));
    const back = E.io(fp) > .5;
    at(CAL[0] + 1300 * (1 - sl), CAL[1], 1, -.01, () => {
      ctx.scale(Math.max(.02, sx), 1 + (1 - sx) * .05);
      card(0, 0, CAL[2], CAL[3], 0, () => back ? calBack(t) : calFront(t), 1);
      ctx.strokeStyle = 'rgba(27,23,18,.4)'; ctx.lineWidth = 3; rr(-CAL[2] / 2, -CAL[3] / 2, CAL[2], CAL[3], 8); ctx.stroke();
    });
    // 手指：悬在按钮上方，没按下去
    const fa = E.out(seg(t, 36.6, 37.4));
    if (fa > 0) finger(CASE[0], CASE[1] - CASE[2] - 70 - 320 * (1 - fa) + Math.sin(t * 3) * 6, .55, Math.PI, fa);
    // 关注
    const fo = pop(t, 38.499, .3);
    if (fo > 0) at(600, 195, fo, .05, () => {
      ctx.save(); ctx.shadowColor = 'rgba(70,40,10,.35)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 6;
      ctx.fillStyle = RED; rr(-120, -42, 240, 84, 14); ctx.fill(); ctx.restore();
      text('＋ 关注', 0, 2, { size: 42, col: '#fff' });
    });
  }


  // ================= 音效事件 =================
  const solve = (f, target, a, b) => { for (let i = 0; i < 40; i++) { const m = (a + b) / 2; f(m) < target ? a = m : b = m; } return (a + b) / 2; };
  ev(0, 'bed', { d: 16.75, k: 0 }); ev(20.9, 'bed', { d: 4.9, k: 1 }); ev(25.5, 'bed', { d: 4.4, k: 2 }); ev(29.95, 'bed', { d: 9.9, k: 0 });
  ev(.58, 'swipe', { d: 1.07, g: .7 }); ev(1.5, 'pencil', { d: .35, g: .5 }); ev(2.25, 'swipe', { d: .7, g: .55, f: 1.1 });
  ev(3.22, 'whip', { d: .8, g: .35, f: .75 });
  ev(3.3, 'swipe', { d: .85, g: .35, f: .8 }); ev(4.12, 'fall', { d: .31, g: .6 }); ev(4.2, 'button', { g: .7, pan: -.4 });
  ev(DROP, 'slam', { g: 1 }); ev(DROP, 'shoot', { d: .55, g: .8, pan: .3 });
  PUMPS.forEach((b, i) => ev(b, 'puff', { g: .45, pan: i % 2 ? .3 : -.3, f: 1 + i * .06 }));
  ev(6.08, 'whip', { d: .7, g: .55 });
  ev(6.45, 'knock', { f: .9, g: .5, pan: -.3 }); ev(6.6, 'knock', { f: 1.15, g: .5, pan: .3 });
  ev(6.95, 'clockspin', { d: 1.72, g: .55, pan: -.3 }); ev(8.673, 'knock', { f: 1.0, g: .9, pan: -.3 });
  ev(9.741, 'knock', { f: 1.35, g: .7 }); ev(9.85, 'tally', { d: .96, g: .6, pan: .3 }); ev(10.809, 'kachunk', { g: .9, pan: .3 });
  ev(11.75, 'whip', { d: .7, g: .4, f: 1.2 }); ev(11.85, 'rise', { d: .55, g: .5 }); ev(12.4, 'tapeext', { d: 2.67, g: .45 });
  for (let f = 1; f <= 15; f++) ev(solve(vlen, f * 3 * M_PX, 12.4, 15.07), 'floor', { g: .35, f: Math.pow(2, (f - 1) / 12) });
  ev(15.07, 'elevator', { g: .7 }); ev(15.07, 'stamp', { g: .8, pan: .3 });
  ev(16.68, 'zoomout', { d: 2.64, g: .6 }); ev(16.9, 'odo', { d: 2.4, g: .4 });
  for (let k = 1; k <= 16; k++) ev(solve(lineEnd, CORNER + k * 1000 * M_PX, 16.9, 19.32), 'kmflag', { g: k % 5 ? .3 : .5, f: 1 + k * .03, pan: -.6 + k * .075 });
  ev(19.319, 'slam', { g: 1 }); ev(19.853, 'puff', { g: .45, pan: -.3 }); ev(20.387, 'puff', { g: .45, pan: .3 });
  ev(20.95, 'wobble', { d: 1.4, g: .7 });
  ev(23.33, 'flagpole', { g: .6, pan: -.3 }); ev(23.58, 'flag', { d: .8, g: .55, pan: -.3 });
  ev(24.114, 'stamp', { g: .8, pan: .2 }); ev(24.12, 'dashed', { d: .5, g: .5, pan: .5 });
  ev(25.2, 'cardslide', { d: .5, g: .6 }); ev(25.704, 'stamp', { g: .8, pan: -.3 }); ev(25.704, 'thud', { g: .6 });
  ev(25.95, 'pinpop', { g: .5, pan: .3 }); ev(26.1, 'pinpop', { g: .5, pan: -.3, f: .85 });
  ev(26.3, 'tapeext', { d: 1.3, g: .45, f: 1.1 }); ev(27.841, 'knock', { f: .8, g: 1 }); ev(27.841, 'puff', { g: .4 });
  ev(29.5, 'snapback', { d: .454, g: .9 });
  ev(30.0, 'cardslide', { d: .5, g: .5, f: 1.2 }); ev(30.7, 'calfill', { d: 1.39, g: .45, pan: .3 });
  ev(32.09, 'knock', { f: 1.1, g: .8, pan: .3 }); ev(33.158, 'stamp', { g: 1, pan: .2 }); ev(33.158, 'puff', { g: .5 });
  ev(34.76, 'flip', { g: .6, pan: .3 }); ev(35.4, 'tapeext', { d: .96, g: .4, f: 1.25 }); ev(36.362, 'stamp', { g: .9, pan: .3 });
  ev(36.6, 'hover', { d: .8, g: .35, pan: -.5 }); ev(38.499, 'follow', { g: .6, pan: .4 }); ev(39.25, 'end', { g: .4 });
  // ================= 闪光 / 震屏 / 结尾 =================
  const flash = (t, t0, a, k = 9) => t >= t0 && t < t0 + .6 ? Math.exp(-(t - t0) * k) * a : 0;
  window.OVER = t => {
    const f = flash(t, DROP, 1) + flash(t, 19.319, .7) + flash(t, 29.954, .6, 14);
    if (f > .01) { ctx.fillStyle = `rgba(255,252,240,${Math.min(1, f)})`; ctx.fillRect(0, 0, W, H); }
    if (t > 39.45) { ctx.fillStyle = `rgba(0,0,0,${E.sine(seg(t, 39.45, 39.9))})`; ctx.fillRect(0, 0, W, H); }
  };
  const kick = (t, t0, d, a) => (t > t0 && t < t0 + d) ? (1 - seg(t, t0, t0 + d)) * a : 0;
  window.SHAKE = t => {
    const k = kick(t, DROP, .5, 18) + PUMPS.reduce((m, b) => m + kick(t, b, .18, 4), 0)
      + kick(t, 8.673, .2, 4) + kick(t, 10.809, .25, 6) + kick(t, 15.07, .3, 7) + kick(t, 19.319, .45, 14) + kick(t, 19.853, .15, 3) + kick(t, 20.387, .15, 3)
      + kick(t, 23.58, .2, 4) + kick(t, 24.114, .2, 4) + kick(t, 25.704, .25, 6) + kick(t, 27.841, .25, 6) + kick(t, 29.954, .35, 12) + kick(t, 33.158, .3, 8) + kick(t, 36.362, .3, 7);
    return k ? [Math.sin(t * 150) * k, Math.cos(t * 130) * k * .8] : [0, 0];
  };
})();
