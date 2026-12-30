// ---------------- 角色：小人（脚底为原点，高约 420） ----------------
function drop(x, y, s = 1, rot = 0, c = BL) { at(x, y, rot, s, () => shape(sm([[0, -16], [9, 3], [0, 12], [-9, 3]], true, 5), { fill: c, fa: 0.75, c, w: 3 })); }
function blush(x, y, s = 1) { for (let i = -1; i <= 1; i++) stroke([[x + i * 11 * s - 5 * s, y + 8 * s], [x + i * 11 * s + 5 * s, y - 8 * s]], { c: PK, w: 4.5, a: 0.85 }); }
function clipTo(pts, fn) { const P = pts.map(tp); for (const c of [F, L]) { c.save(); trace(c, P); c.closePath(); c.clip(); } try { fn(); } finally { F.restore(); L.restore(); } }
function human(m, k = {}) {
  sd(100); const look = k.look || [0, 0], tilt = k.tilt ?? -0.05;
  shape(tube([[-28, -98], [-34, -55], [-38, -16]], 40), { fill: WH, fa: 0.3 });
  shape(tube([[28, -98], [34, -58], [38, -16]], 40), { fill: WH, fa: 0.3 });
  shape(sm([[-80, -4], [-68, -26], [-28, -26], [-14, -4], [-44, 4]], true), { fill: WH, fa: 0.6 });
  shape(sm([[14, -4], [28, -26], [68, -26], [82, -4], [50, 4]], true), { fill: WH, fa: 0.6 });
  at(0, k.bob || 0, 0, 1, () => {
    const body = sm([[-66, -218], [-90, -150], [-74, -88], [0, -72], [74, -88], [90, -150], [66, -218], [0, -234]], true);
    shape(body, { fill: WH, fa: 0.4, vol: [-30, -190, 160] });
    clipTo(body, () => { shape(rrect(-100, -150, 200, 90, 4), { erase: false, fill: YE, fa: 0.3, w: 0 }); });
    shape(rrect(-40, -186, 80, 64, 10), { erase: false, fill: YE, fa: 0.3, c: YE, w: 4 });
    stroke([[-38, -184], [-56, -222]], { c: YE, w: 6 }); stroke([[38, -184], [56, -222]], { c: YE, w: 6 });
    dot(-30, -176, 5, YE); dot(30, -176, 5, YE);
    sd(140);
    const arm = (pts, hx, hy) => { shape(tube(pts, 34), { fill: WH, fa: 0.32 }); shape(ell(hx, hy, 22, 20), { fill: WH, fa: 0.6 }); };
    if (m === 'calm' || m === 'write') { arm([[-66, -200], [-94, -150], [-88, -106]], -88, -98); }
    if (m === 'aha') { arm([[-66, -200], [-94, -150], [-88, -106]], -88, -98); }
    // 头
    sd(160);
    at(0, -228, tilt, 1, () => {
      shape(ell(-106, -82, 17, 23), { fill: WH, fa: 0.3 }); shape(ell(106, -82, 17, 23), { fill: WH, fa: 0.3 });
      shape(ell(0, -88, 110, 98), { fill: WH, fa: 0.46, vol: [-40, -130, 180] });
      stroke(sm([[-58, -168], [-40, -200], [-22, -178], [-6, -232], [14, -184], [40, -222], [48, -176], [74, -192], [72, -158]]), { w: 8 });
      stroke(sm([[-70, -160], [-30, -182], [20, -180], [70, -156]]), { w: 5, a: 0.6 });
      sd(180);
      if (m === 'happy') { for (const sx of [-42, 42]) stroke(sm([[sx - 26, -78], [sx, -102], [sx + 26, -78]]), { w: 9 }); }
      else if (k.blink) { for (const sx of [-42, 42]) stroke([[sx - 24, -84], [sx + 24, -84]], { w: 8 }); }
      else if (m === 'worry') { for (const sx of [-42, 42]) { shape(ell(sx, -86, 27, 33), { fill: WH, fa: 0.96, w: 3 }); hole(ell(sx + look[0] * 0.6, -80 + look[1] * 0.6, 8, 9)); } }
      else if (m === 'aha') { for (const sx of [-42, 42]) { shape(ell(sx, -90, 29, 36), { fill: WH, fa: 0.96, w: 3 }); hole(ell(sx + look[0], -90 + look[1], 9, 10)); } }
      else { for (const sx of [-42, 42]) { shape(ell(sx, -86, 24, 30), { fill: WH, fa: 0.96, w: 3 }); hole(ell(sx + look[0], -84 + look[1], 11, 13)); } }
      sd(200);
      if (m === 'worry') { stroke([[-76, -124], [-22, -148]], { w: 8 }); stroke([[22, -148], [78, -124]], { w: 8 }); }
      else if (m === 'aha') { stroke(sm([[-70, -140], [-44, -156], [-18, -142]]), { w: 8 }); stroke(sm([[18, -142], [44, -156], [70, -140]]), { w: 8 }); }
      else if (m === 'happy') { stroke(sm([[-70, -128], [-44, -142], [-18, -130]]), { w: 7 }); stroke(sm([[18, -130], [44, -142], [70, -128]]), { w: 7 }); }
      else { stroke([[-70, -134], [-22, -138]], { w: 8 }); stroke([[22, -138], [70, -134]], { w: 8 }); }
      sd(210);
      if (m === 'worry') { shape(sm([[-38, -34], [-20, -44], [0, -36], [20, -44], [38, -34], [28, -8], [0, -2], [-28, -8]], true), { fill: PK, fa: 0.75, w: 5 }); stroke([[-26, -26], [26, -26]], { w: 4, a: 0.9 }); }
      else if (m === 'aha') shape(ell(0, -24, 19, 23), { fill: PK, fa: 0.8, w: 5 });
      else if (m === 'happy') shape(sm([[-40, -42], [0, -36], [40, -42], [28, -8], [0, 2], [-28, -8]], true), { fill: PK, fa: 0.8, w: 5 });
      else stroke(sm([[-24, -32], [0, -20], [24, -32]]), { w: 7 });
      blush(-82, -46); blush(84, -46);
    });
    sd(240);
    if (m === 'calm') arm([[62, -204], [104, -176], [112, -128]], 114, -120);
    if (m === 'write') { arm([[62, -204], [116, -196], [154, -238]], 160, -244); at(176, -262, 0.6, 1, () => shape(rrect(-7, -34, 14, 40, 4), { fill: WH, fa: 1, w: 3 })); }
    if (m === 'aha') { arm([[62, -204], [124, -226], [150, -300]], 152, -308); }
    if (m === 'worry') { arm([[-66, -204], [-140, -250], [-112, -348]], -104, -356); arm([[66, -204], [140, -250], [112, -348]], 104, -356); }
    if (m === 'happy') { arm([[-62, -206], [-128, -262], [-150, -352]], -152, -362); arm([[62, -206], [128, -262], [150, -352]], 152, -362); }
  });
  sd(270);
  if (m === 'worry') { drop(-150, -330, 1.25, 0.5); drop(150, -366, 1.2, -0.55); drop(176, -290, 0.95, -0.9); drop(-120, -440, 1.0, 0.3); drop(96, -452, 0.9, -0.2); }
  if (m === 'aha') txt('!', 150, -446, 120, { c: YE, font: NUM });
}
