// 封面：?cover=1&w=1440&h=1080（4:3）或 w=1080&h=1440（3:4）
// 软木板：两张拍立得，左边被红圈“选了这张”，翻开却是另一张；标题“你选的那张 / 真的是你选的吗？”
(() => {
  if (!QS.get('cover')) return;
  const V = H > W;
  const FA = ['A', { bg: ['#78aea6', '#3f6f6e'], skin: ['#f7d9c5', '#e9b99c', '#c98e6e'], hair: ['#3a2a22', '#1e1411', '#6b5444'], style: 'bun', ear: null,
    smile: .25, eye: '#4a3426', lip: '#c4545a', blush: .35, browY: 0, browArch: 8, eyeOpen: 1, top: ['#f4f1ea', '#cfc8bb'] }];
  const FB = ['B', { bg: ['#e9bcae', '#b9786e'], skin: ['#f3d2bb', '#e3ae8e', '#bf8463'], hair: ['#7a4a2c', '#4e2c17', '#b27c55'], style: 'long', ear: 'hoop',
    smile: .85, eye: '#5a3b22', lip: '#c64a50', blush: .45, browY: 4, browArch: 6, eyeOpen: .9, top: ['#2d3c5e', '#1b2640'] }];
  function draw() {
    ctx = MAIN; ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.save(); cork({ x0: 0, y0: 0, x1: W, y1: H }); ctx.restore();
    const title = (x, y, s) => {
      text('你选的那张', x, y, { size: 130 * s, weight: 900, col: '#fffaf0', stroke: 'rgba(40,20,5,.85)', sw: 18 * s });
      text('真的是你选的吗？', x, y + 140 * s, { size: 92 * s, weight: 900, col: '#ff5a48', stroke: 'rgba(40,20,5,.85)', sw: 16 * s });
    };
    if (V) {
      polaroid({ x: 300, y: 860, rot: -.07, s: 1.35, face: FA, flip: 0 });
      polaroid({ x: 780, y: 940, rot: .06, s: 1.35, face: FB });
      penCircle(780, 940, 270, 315, 1, .04, PEN, 9);
      hand('选了这张', 780, 1320, 80, PEN);
      stamp(540, 640, '调包', -.12, 1, { size: 70, sub: 'SWAPPED' });
      pin(300, 860 - 205 * 1.35 + 24, 'blue'); pin(780, 940 - 205 * 1.35 + 24, 'red');
      title(W / 2, 220, 1);
    } else {
      polaroid({ x: 930, y: 560, rot: -.06, s: 1.12, face: FA });
      polaroid({ x: 1170, y: 640, rot: .07, s: 1.12, face: FB, });
      penCircle(1170, 640, 220, 262, 1, .04, PEN, 9);
      stamp(1040, 360, '调包', -.12, 1, { size: 66, sub: 'SWAPPED' });
      pin(930, 560 - 205 * 1.12 + 20, 'blue'); pin(1170, 640 - 205 * 1.12 + 20, 'red');
      title(470, 420, 1);
      hand('选了这张', 470, 760, 76, PEN);
      penArrow(640, 760, 940, 800, -.2, 1, PEN, 8);
    }
    lamp(1); vignette(.45);
  }
  window.render = () => draw();
})();
