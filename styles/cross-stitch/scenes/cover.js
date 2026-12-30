// 封面：?cover=1&w=1440&h=1080（4:3）或 w=1080&h=1440（3:4）
// 十字绣布：绣绷里一颗红心，四周撞衫的衣服用红线连着；标题“撞衫 4 次 / 是缘分吗？”
(() => {
  if (!QS.get('cover')) return;
  const V = H > W;
  function title(x, y, s) {
    text('撞衫 4 次', x, y, { size: 150 * s, weight: 900, col: '#fffaf0', stroke: '#8a0f18', sw: 22 * s });
    text('是缘分吗？', x, y + 160 * s, { size: 104 * s, weight: 900, col: HL, stroke: '#fbf6ea', sw: 18 * s });
  }
  function draw() {
    ctx = MAIN; ctx.setTransform(1, 0, 0, 1, 0, 0);
    cloth({ x0: 0, y0: 0, x1: W, y1: H });
    const hc = V ? [W / 2, 900] : [1060, 620], r = V ? 300 : 280;
    hoop(hc[0], hc[1], r);
    stitch(heartMask(17), hc[0], hc[1] + 8, 16, 'red', 1, { seed: 7 });
    const pairs = V
      ? [['shirt', 230, 560], ['coat', 850, 560], ['jacket', 230, 1310], ['shoe', 850, 1310]]
      : [['shirt', 330, 770], ['coat', 600, 985], ['jacket', 1250, 165], ['shoe', 1090, 1010]];
    pairs.forEach(([k, x, y]) => {
      garment(k, x - 62, y, 'navy', .52); garment(k, x + 62, y, 'pink', .52);
      thread([[x - 62, y], [x + 62, y]], 1, 'red', 20, 4);
      thread([[x, y], [hc[0] + Math.sign(x - hc[0]) * 150, hc[1] + Math.sign(y - hc[1]) * 90]], 1, 'red', 30, 4);
    });
    if (V) title(W / 2, 210, 1); else title(420, 330, .95);
    lamp(1); vignette(.35);
  }
  window.render = () => draw();
})();
