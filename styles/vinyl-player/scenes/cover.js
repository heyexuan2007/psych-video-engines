// 封面：?cover=1&w=1440&h=1080（4:3）或 w=1080&h=1440（3:4）
(() => {
  if (!QS.get('cover')) return;
  const V = H > W;
  function vinylAt(x, y, r) {
    at(x, y, 1, 0, () => {
      ctx.fillStyle = 'rgba(60,40,20,.13)'; ctx.beginPath(); ctx.arc(16, 24, r, 0, 7); ctx.fill();
      circle(0, 0, r, C.ink, { w: 0 });
      ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.lineWidth = 2;
      for (let k = r * .42; k < r - 8; k += 9) { ctx.beginPath(); ctx.arc(0, 0, k, 0, 7); ctx.stroke(); }
      arcL(0, 0, r * .72, -.5, .1, { w: 12, color: 'rgba(255,255,255,.22)' }); arcL(0, 0, r * .86, 2.6, 3.1, { w: 12, color: 'rgba(255,255,255,.22)' });
      circle(0, 0, r * .36, C.red, { w: 0 });
      ctx.fillStyle = C.paper; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = fnt(900, r * .17); ctx.fillText('♪', 0, -r * .1);
      circle(0, 0, 10, C.ink, { w: 0 });
    });
  }
  function draw() {
    paper();
    if (!V) {
      vinylAt(300, 640, 330);
      text('越听', 760, 330, { size: 190, align: 'left', weight: 900 });
      text('越上头？', 760, 540, { size: 190, align: 'left', weight: 900 });
      ctx.fillStyle = C.red; ctx.fillRect(770, 570, 560, 14);
      counter(760, 860, 8, { size: 230, unit: '遍' });
      stick(1230, 700, .78, { mood: 'hum', pose: 'dance', nod: -.12, blush: 1, phones: 0, phase: 1 });
      notes(1320, 930, 0.4, 1, 3);
      rrect(80, 70, 260, 76, 38, C.ink, { w: 0 }); text('曝光效应', 210, 123, { size: 40, color: C.paper });
    } else {
      rrect(390, 90, 300, 80, 40, C.ink, { w: 0 }); text('曝光效应', 540, 145, { size: 42, color: C.paper });
      text('越听越上头？', 540, 360, { size: 150, weight: 900 });
      ctx.fillStyle = C.red; ctx.fillRect(140, 395, 800, 14);
      vinylAt(330, 860, 330);
      counter(600, 700, 8, { size: 200, unit: '遍' });
      stick(860, 980, .78, { mood: 'hum', pose: 'dance', nod: -.12, blush: 1, phones: 0, phase: 1 });
      notes(900, 930, 0.4, 1, 3);
      text('你以为是自己喜欢的', 540, 1330, { size: 56, color: C.grey, weight: 800 });
    }
  }
  SCENES.length = 0; TRANS.length = 0; CAPS.length = 0; window.FLASH = null;
  SCENES.push({ t0: 0, t1: 99, draw });
})();
