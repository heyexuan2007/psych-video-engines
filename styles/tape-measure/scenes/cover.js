// 封面：?cover=1&w=1440&h=1080（4:3）或 w=1080&h=1440（3:4）
// 木工台：6.9 英寸手机 + 竖尺（和片头同一套画法，手指正在往上划、尺上标红 5 厘米）；标题“刷一年抖音 / 手指划了多远？”+“? 公里”
(() => {
  if (!QS.get('cover')) return;
  const V = H > W;
  function draw() {
    ctx = MAIN; ctx.setTransform(1, 0, 0, 1, 0, 0);
    VIEW = { x0: 0, y0: 0, x1: W, y1: H }; ZOOM = 1;
    wood(VIEW, 1);
    const phone = (sx, sy, s) => at(sx, sy, s, 0, () => { ctx.translate(364, 1100); VIEW = { x0: -1e9, y0: -1e9, x1: 1e9, y1: 1e9 }; window.PHONE(1.9, { cover: true }); });
    if (V) {
      text('刷一年抖音', W / 2, 170, { size: 120, col: INK, shadow: 10 });
      text('手指划了多远？', W / 2, 310, { size: 104, col: RED, stroke: '#fff7e6', sw: 14, shadow: 10 });
      phone(370, 930, 1.0);
      at(915, 900, 1, -.04, () => { text('?', 0, -90, { size: 200, col: RED, font: MONO, weight: 700, stroke: '#fff7e6', sw: 12 }); text('公里', 0, 90, { size: 104, col: INK }); });
    } else {
      phone(380, 560, .95);
      text('刷一年抖音', 1010, 230, { size: 110, col: INK, shadow: 10 });
      text('手指划了多远？', 1010, 370, { size: 92, col: RED, stroke: '#fff7e6', sw: 13, shadow: 10 });
      at(1010, 700, 1, -.03, () => { text('?', -130, 0, { size: 260, col: RED, font: MONO, weight: 700, stroke: '#fff7e6', sw: 12 }); text('公里', 90, 30, { size: 140, col: INK }); });
    }
    lamp(1); vignette(.3);
  }
  window.render = () => draw();
})();
