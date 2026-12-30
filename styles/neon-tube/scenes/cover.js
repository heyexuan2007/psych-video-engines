// 封面：?cover=1&w=1440&h=1080（4:3）或 w=1080&h=1440（3:4）
(() => {
  if (!QS.get('cover')) return;
  const V = H > W, T = 6.6;   // 用 6.6 秒的闪烁状态（缺口在冒火花）
  function pill(str, x, y, size, col) {
    ctx.save(); ctx.font = `800 ${size}px ${SANS}`; const w = ctx.measureText(str).width; ctx.restore();
    tube(() => ctx.roundRect(x - w / 2 - size * .6, y - size * 1.0, w + size * 1.2, size * 1.45, size * .72), col, 5, 1);
    boxText(str, x, y, size, col, 1);
  }
  function draw() {
    wall(.95);
    if (!V) {
      glow(390, 440, 520, NE.amber, .45); glow(1040, 430, 520, NE.pink, .3);
      ring(390, 440, 255, .8, NE.amber, 1.1, { w: 15, tip: true, t: T, seed: 4 });
      numTube('5', 396, 446, 300, NE.white, 1, { w: 16 });
      neonText('下一集', 390, 440 - 255 - 34, 50, NE.cyan, 1, { weight: 600 });
      pill('蔡格尼克效应', 1035, 205, 42, NE.cyan);
      boxText('不是你自制力差', 1035, 400, 96, NE.white, 1, { weight: 900 });
      neonText('是剧没演完', 1035, 545, 118, NE.pink, 1, { weight: 800 });
      boxText('为什么总忍不住点下一集？', 1035, 650, 40, NE.amber, 1, { weight: 800 });
    } else {
      glow(540, 560, 560, NE.amber, .45); glow(540, 1150, 500, NE.pink, .3);
      pill('蔡格尼克效应', 540, 150, 44, NE.cyan);
      ring(540, 570, 280, .8, NE.amber, 1.1, { w: 16, tip: true, t: T, seed: 4 });
      numTube('5', 546, 576, 330, NE.white, 1, { w: 17 });
      neonText('下一集', 540, 570 - 280 - 32, 52, NE.cyan, 1, { weight: 600 });
    }
  }
  function front() {   // 地面上的字（竖版的标题在地面上）
    if (!V) return;
    boxText('不是你自制力差', 540, 1105, 100, NE.white, 1, { weight: 900 });
    neonText('是剧没演完', 540, 1250, 120, NE.pink, 1, { weight: 800 });
    boxText('为什么总忍不住点下一集？', 540, 1340, 44, NE.amber, 1, { weight: 800 });
  }
  SCENES.length = 0; TRANS.length = 0; CAPS.length = 0;
  SCENES.push({ t0: 0, t1: 99, draw });
  window.OVER = front; window.RAINA = () => .7; window.FLOORA = () => 1;
})();
