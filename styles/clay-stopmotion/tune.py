# 小曲《弹舌进行曲》，F 大调。鼓全是嘴：咚（大鼓）、哒（弹舌）、嘶（镲）、啵。
# 主题就是“酸甜苦咸鲜”那五个音：do re fa la do'（C D F A C）。
from snd import *

P = lambda s: {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}[s[0]] + s.count('#') - s.count('b') + 12 * (int(s[-1]) + 1)
BT = .53405

def music(N, T, render, IR):
    nb = lambda: {k: Bus(N) for k in IR}
    M, OLD, WET, HITB = nb(), nb(), nb(), nb()                                  # 干净的；1901 年的老唱片；舌面上闷着的；第 8 拍那一下
    mk, mh = M['desk'], M['hall']
    def q(b, sig, n, g=.2, pan=0.0, wet=.25): b.add(sig, T(n), g, pan, wet)
    def run(inst, b, notes, g=.2, pan=0.0, wet=.25, **k): [q(b, inst(P(m), d * BT, **k), n, g, pan, wet) for n, m, d in notes]
    def strum(b, n, ch, g=.22, up=0, v=.8, d=.55, pan=.25): ms = [P(m) for m in ch.split()]; [b.add(uke(m, d, v * (1 - .06 * i)), T(n) + .011 * i, g * 1.42, pan, .2) for i, m in enumerate(ms[::-1] if up else ms)]
    def kit(b, a, z, pat, g=1.0):                                               # pat：每格四分之一拍。b 咚 c 哒 s 嘶 p 啵 . 空
        for i in range(int(round((z - a) * 4))):
            c, n = pat[i % len(pat)], a + i / 4
            if c == 'b': q(b, mboom(56, 1), n, .39 * g, 0, .06)
            if c == 'c': q(b, cluck(1180 + 60 * (i % 3), 1), n, .20 * g, .18, .22)
            if c == 's': q(b, tss(.045, 1), n, .050 * g, -.3, .15)
            if c == 'p': q(b, smack(430, 1), n, .17 * g, -.22, .2)
            if c == 'C': q(b, mixat([(0, cluck(980, 1)), (.012, cluck(1320, .8)), (0, tss(.07, .22))], .16), n, .26 * g, 0, .3)
    def tutti(b, n, ch, g=1.0, d=1.2):
        ms = [P(m) for m in ch.split()]; b['hall'].add(brassh(ms, d * BT), T(n), .15 * g, 0, .25); b['hall'].add(strs([m + 12 for m in ms[:4]], d * BT, .01, .08, 4200, 1, .7), T(n), .17 * g, 0, .3); D_ = b['desk']
        q(D_, timp(P('F2')), n, .32 * g, 0, .2); q(D_, mboom(50, 1, .4), n, .55 * g, 0, .05); q(b['hall'], cym(1.3), n, .26 * g, .2, .3); q(D_, bass(P('F2'), .9), n, .36 * g, 0, .1); D_.add(tuba(P('F2'), d * BT), T(n), .34 * g, 0, .15)
    def lead(b, notes, g=1.0, k=1): run(kazoo, b, notes, .255 * g, -.12, .3); [q(b, glock(float(mtof(P(m) + 12)), .8), n, .044 * g, .25, .4) for n, m, d in notes] if k else None

    # —— 开头：五个音的主题刚唱完就全体愣住 ——
    for n, ch in [(0, 'F3 C4 F4 A4'), (1, 'F3 D4 F4 A4'), (2, 'E3 Bb3 C4 G4')]: strum(mk, n, ch, .24)
    for n, ch in [(.5, 'C4 F4 A4'), (1.5, 'D4 F4 A4')]: strum(mk, n, ch, .16, 1)
    for n, m in [(0, 'F2'), (1, 'D2'), (2, 'C2')]: q(mk, bass(P(m), .5), n, .34, -.1, .1)
    kit(mk, 0, 2.25, 'b.scb.sc'); lead(mk, [(0, 'C5', .42), (.5, 'D5', .42), (1, 'F5', .42), (1.5, 'A5', .42), (2, 'C6', .30)])
    q(mk, pizz(P('F2'), .5, .7), 3.5, .26, 0, .3)                                  # 大眼瞪小眼
    # —— 筷子夹着糖过来：踮着脚往上走 ——
    for i, (n, m) in enumerate([(4.5, 'C3'), (5, 'Db3'), (5.5, 'D3'), (6, 'Eb3'), (6.5, 'E3')]): q(mk, pizz(P(m), .5, .7 + .06 * i), n, .30, -.1, .2); q(mk, cluck(900 + 120 * i, 1), n + .25, .12 + .012 * i, .25, .25)
    mh.add(strs([P(m) for m in ('C4', 'E4', 'Bb4', 'Db5')], 1.02 * BT, .42, .02, 2300, 1, .85), T(6.82), .13, 0, .3)
    # —— 第 8 拍 ——
    tutti(HITB, 8, 'F4 A4 C5 F5 A5', 1.05)
    for n, ch in [(9, 'F3 C4 F4 A4'), (10, 'F3 D4 F4 A4'), (11, 'Bb3 D4 F4 A4')]: strum(mk, n, ch, .24); strum(mk, n + .5, ' '.join(ch.split()[1:]), .16, 1)
    for n, m in [(9, 'F2'), (9.75, 'C2'), (10, 'D2'), (10.75, 'A2'), (11, 'Bb2'), (11.5, 'C3')]: q(mk, bass(P(m), .5), n, .32, -.1, .1)
    kit(mk, 8.5, 12, 'sc.bs.Csb.scpsC.'); lead(mk, [(9, 'C5', .22), (9.25, 'D5', .22), (9.5, 'F5', .22), (9.75, 'A5', .22), (10, 'C6', .46), (10.5, 'A5', .22), (10.75, 'G5', .22), (11, 'F5', .45), (11.5, 'G5', .22)])
    # —— 舌面上：又慢又闷，花一开就亮 ——
    wk, wh = WET['mic'], WET['hall']
    for n, ch, d in [(12, 'Bb2 F3 D4 A4', 1.6), (13.5, 'C3 G3 E4 Bb4', 1.8), (15.25, 'F3 C4 A4', 1.8)]: wh.add(strs([P(m) for m in ch.split()], d * BT, .18, .3, 1500), T(n), .16, 0, .4)
    for i, (n, m) in enumerate([(12.25, 'F4'), (12.5, 'A4'), (12.75, 'D5'), (13, 'F5'), (14.5, 'E5'), (14.75, 'Bb4')]): q(wk, kalim(float(mtof(P(m))), .9), n, .098, .3 * (-1) ** i, .5)
    AR = [(16.5, 'F4 A4 C5 F5 A5 F5 C5 A4'), (17.5, 'D4 F4 A4 D5 F5 D5 A4 F4'), (18.5, 'Bb3 D4 F4 Bb4 D5 F5 Bb5 D6')]
    for k, (n0, ch) in enumerate(AR): [q(mk if k else wk, marim(float(mtof(P(m))), .5), n0 + i * .125, .085 + .018 * k, .5 * np.sin(i * 1.3), .4) for i, m in enumerate(ch.split())]
    for n, ch, d in [(16.5, 'F3 C4 F4 A4', 1.1), (17.5, 'D3 A3 F4 A4', 1.1), (18.5, 'Bb2 F3 D4 A4', 1.3)]: mh.add(strs([P(m) for m in ch.split()], d * BT, .15, .25, 2600), T(n), .15, 0, .4); q(mk, bass(P(ch.split()[0]) - (12 if P(ch.split()[0]) > 48 else 0), .9), n, .30, 0, .15)
    mh.add(choir([P('F4'), P('A4'), P('C5')], 1.05 * BT, 'oa', 1, .12, .2), T(17.45), .10, 0, .5); mh.add(choir([P('F4'), P('Bb4'), P('D5')], 1.2 * BT, 'a', 1, .06, .3), T(18.5), .12, 0, .5)
    [q(mk, snap(1), n, .10, .2, .4) for n in (17, 18, 19)]; mh.add(st(hp(noise(int(1.6 * BT * SR)), 3200) * np.linspace(0, 1, int(1.6 * BT * SR)) ** 2.4), T(18.05), .055, 0, .3)
    # —— “那这张图是哪来的？”：翻一页，往回退一步 ——
    run(clar, mk, [(20.5, 'C5', .2), (20.75, 'Db5', .2), (21, 'C5', .4)], .19, -.15, .35)
    for i, (n, b, ch) in enumerate([(21, 'F2', 'A3 C4 F4'), (21.625, 'Eb2', 'G3 Bb3 Eb4'), (22.125, 'Db2', 'F3 Ab3 Db4'), (22.625, 'B1', 'D#3 F#3 B3')]): q(mk, pizz(P(b) + 12, .5, 1), n, .32, -.1, .2); b_ = OLD['lab'] if i > 1 else mk; [b_.add(melod(P(m), .36 * BT, .8), T(n) + .004 * j, .17, .2, .3) for j, m in enumerate(ch.split())]
    ok, oh = OLD['lab'], OLD['hall']; [ok.add(melod(P(m), 1.0 * BT, .8), T(23.15), .16, .1, .35) for m in ('Bb2', 'E3', 'G3', 'C4')]; q(ok, tuba(P('C2'), .9 * BT), 23.15, .34, 0, .2)
    # —— 1901：三根针一小节的圆舞曲，主旋律就是那排针 ——
    for k, (b, ch) in enumerate([('F2', 'A3 C4'), ('D2', 'F3 A3'), ('Bb1', 'D4 F4'), ('D2', 'F3 A3'), ('C2', 'Bb3 E4')]):
        n = 25.22 + 1.125 * k; q(ok, tuba(P(b) + 12, .26 * BT), n, .36, -.1, .25); [ok.add(clar(P(m), .16 * BT, .6), T(n + .375 * j), .085, .2, .3) for j in (1, 2) for m in ch.split()]
    [ok.add(clar(P(m), .55 * BT, .6), T(30.845), .09, .15, .35) for m in ('F3', 'A3', 'C4')]; q(ok, tuba(P('F2'), .5 * BT), 30.845, .32, -.1, .25)
    # 讲数字的时候轻一点：低音管踱步，单簧管在远处哼
    for n, m in [(32, 'F2'), (33, 'C3'), (34, 'D3'), (35, 'A2')]: q(ok, bsn(P(m), .32 * BT, .7), n, .15, -.2, .25)
    run(clar, ok, [(32.5, 'A4', .4), (33, 'C5', .4), (33.5, 'D5', .9), (34.5, 'C5', .4), (35, 'A4', .8)], .10, .25, .5, v=.55)
    for n, m, d in [(36.5, 'F2', .4), (37.25, 'G2', .4), (38, 'A2', .4), (38.75, 'Bb2', .3)]: q(ok, tuba(P(m), d * BT), n, .34, -.1, .25); q(ok, bsn(P(m) + 12, d * BT, .7), n, .12, -.2, .25)      # 舌根一块一块往上加
    for m in ('C4', 'E4', 'G4', 'Bb4'): ok.add(clar(P(m), .40 * BT, .6), T(38.75), .06, .2, .4)
    for m in ('F3', 'A3', 'C4', 'F4'): ok.add(clar(P(m), 1.2 * BT, .6), T(39.2), .075, .2, .45)
    q(ok, tuba(P('F2'), .9 * BT), 39.2, .34, -.1, .25); run(clar, ok, [(40, 'F4', .2), (40.25, 'A4', .2), (40.5, 'C5', .4)], .10, .25, .5, v=.6)
    # —— 一杯可乐倒下来 ——
    for i, n in enumerate((41, 42, 43)): q(mk, bass(P(['C2', 'D2', 'E2'][i]) + 12, .6), n, .34, -.1, .12); q(mk, mboom(), n, .42, 0, .06); q(mk, cluck(1100, 1), n + .5, .20, .2, .25)
    for i in range(8): q(mk, cluck(820 + 75 * i, 1), 43 + i * .11, .10 + .012 * i, -.3 + .08 * i, .2)
    mh.add(strs([P(m) for m in ('G3', 'C4', 'E4', 'Bb4')], 1.9 * BT, .7, .03, 2400, 1, .6), T(42.05), .13, 0, .3)
    tutti(M, 44, 'F4 A4 C5 F5', .85, .9)
    for n, a_, b_ in [(45, 'D3 A3 D4 F4', 'A3 D4 F4'), (46, 'Bb3 D4 F4 Bb4', 'D4 F4 Bb4'), (47, 'C4 E4 G4 Bb4', 'E4 G4 Bb4'), (48, 'F3 C4 F4 A4', 'C4 F4 A4')]: strum(mk, n, a_, .24); strum(mk, n + .5, b_, .17, 1)
    for n, m in [(45, 'D2'), (45.75, 'A2'), (46, 'Bb2'), (46.75, 'D3'), (47, 'C3'), (47.75, 'E2'), (48, 'F2')]: q(mk, bass(P(m), .5), n, .34, -.1, .1)
    kit(mk, 44.5, 48.5, 'sc.bs.Csb.scpsC.'); lead(mk, [(45, 'C5', .22), (45.25, 'D5', .22), (45.5, 'F5', .22), (45.75, 'A5', .22), (46, 'D6', .7), (46.75, 'C6', .22), (47, 'Bb5', .22), (47.25, 'A5', .22), (47.5, 'G5', .42), (48, 'F5', .8)])
    mh.add(choir([P('F4'), P('Bb4'), P('D5')], .95 * BT, 'a', 1, .04, .2), T(46), .09, 0, .5); mh.add(choir([P('F4'), P('A4'), P('C5')], .9 * BT, 'a', 1, .04, .3), T(48), .10, 0, .5)
    # —— 没标数字：踮着脚的低音，打响指 ——
    for i, m in enumerate(['F2', 'F2', 'Ab2', 'F2', 'Bb2']): q(mk, pizz(P(m) + 12, .5, .85), 49.5 + i * .5, .28, -.15, .2); i % 2 and q(mk, snap(1), 49.5 + i * .5, .11, .25, .35)
    run(clar, mk, [(52, 'C5', .16), (52.25, 'Db5', .16), (52.5, 'D5', .34)], .15, .3, .4); [q(mk, pizz(P(m), .5, .7), n, .22, -.1, .3) for n, m in [(53.25, 'C3'), (54, 'Db3'), (54.5, 'D3')]]
    n_ = int(.76 * BT * SR); gl = np.zeros((2, n_))                              # 弦乐跟着橡皮筋一起往上滑
    for m in ('F3', 'Ab3', 'C4'):
        for c in (0, 1): ph = np.cumsum(float(mtof(P(m))) * np.exp(np.linspace(0, 1, n_) ** 1.5 * np.log(2.9)) * (1 + .004 * (c - .5))) / SR; gl[c] += 2 * (ph % 1) - 1
    mh.add(np.stack([lp(lp(x, 2600), 4000) for x in gl]) * np.linspace(.15, 1, n_) * env(n_, .03, .012) / 6, T(55), .26, 0, .3)
    q(mh, cym(.9), 55.75, .20, .2, .25); q(mk, timp(P('F2')), 55.75, .26, 0, .2); q(mk, mboom(52), 55.75, .40, 0, .05)
    mh.add(brassh([P(m) for m in ('F4', 'A4', 'C5', 'F5')], .26 * BT), T(57), .11, 0, .3); mh.add(brassh([P(m) for m in ('F4', 'A4', 'C5', 'F5')], .5 * BT), T(57.25), .13, 0, .3)               # “有”：嗒—哒
    for n, m, d in [(57.75, 'Db3', .3), (58.125, 'C3', .55)]: q(mk, bsn(P(m), d * BT, .9), n, .20, -.25, .3); q(mk, bsn(P(m) - 5, d * BT, .9), n, .14, .2, .3)                                  # “没有”：呜—
    # —— 画地盘：进行曲 ——
    for i, (n, ch) in enumerate([(60, 'F3 A3 C4'), (60.75, 'G3 Bb3 D4'), (61.5, 'A3 C4 F4'), (62.25, 'Bb3 D4 G4')]): mh.add(brassh([P(m) for m in ch.split()], .42 * BT), T(n), .14, 0, .25); mk.add(tuba(P(ch.split()[0]) - 12, .4 * BT), T(n), .36, 0, .15); q(mk, timp(P('F2') + [0, 2, 4, 5][i]), n, .20, 0, .2)
    for n in (63, 63.5): mk.add(tuba(P('C2') + (12 if n > 63 else 0), .3 * BT), T(n), .34, 0, .15); q(mk, bsn(P('E3'), .22 * BT, .8), n + .25, .12, .2, .2)
    kit(mk, 60.25, 64, '..c.s.c.s.c.cccc', .8); mh.add(brassh([P(m) for m in ('E3', 'G3', 'Bb3', 'C4')], .7 * BT), T(63), .09, 0, .3)
    # 一本抄一本：越抄越快，低音一格一格往上爬，弹舌越打越密
    LD = [65, 65.875, 66.5, 67, 67.375]; BS = ['F2', 'Gb2', 'G2', 'Ab2', 'A2', 'Bb2']
    for i, n in enumerate([64.1] + LD): mk.add(tuba(P(BS[i]), .34 * BT), T(n), .34 * (1 - .05 * i), -.1, .15); q(mk, mboom(54 + 3 * i), n, .34, 0, .05); [mk.add(bsn(P(BS[i]) + k, .2 * BT, .8), T(n + .25), .09, .2, .2) for k in (16, 19, 22)] if i < 4 else None
    r = 64.4
    while r < 68.9: q(mk, cluck(820 + 130 * (r - 64.4), 1), r, .07 + .017 * (r - 64.4), .5 * np.sin(r * 5), .2); r += .25 / (1 + .42 * max(0, r - 64.8))
    mh.add(strs([P(m) for m in ('Bb3', 'E4', 'G4', 'C5')], 2.0 * BT, .85, .02, 3000, 1, .8), T(66.95), .16, 0, .3); mh.add(st(hp(noise(int(1.2 * BT * SR)), 3000) * np.linspace(0, 1, int(1.2 * BT * SR)) ** 2.6), T(67.75), .075, 0, .3)
    # —— “肯定是我做错了”：只剩一把口风琴 ——
    q(mk, pizz(P('F2'), .6, .7), 70.5, .24, 0, .3); run(melod, mk, [(71.1, 'A4', .35), (71.5, 'Ab4', 1.0)], .20, -.1, .45)
    for n, ch, d in [(72.9, 'F2 C3 Ab3', 1.6), (74.5, 'Db2 Ab2 F3', 1.5), (76, 'C2 G2 E3', 1.6)]: mh.add(strs([P(m) + 12 for m in ch.split()], d * BT, .25, .35, 1300), T(n), .13, 0, .4)
    run(melod, mk, [(73, 'C5', .45), (73.5, 'Ab4', .45), (74, 'F4', .95), (75, 'Db4', .5), (75.5, 'F4', .5), (76, 'E4', 1.4)], .24, -.1, .5); q(mk, timp(P('C2') + 12), 74, .16, 0, .2); q(mk, timp(P('C2') + 12), 74.5, .18, 0, .2)
    # —— 天亮：一步一步走回大调 ——
    for n, ch, d in [(77.5, 'Db3 Ab3 F4 Ab4', 1.0), (78.5, 'Eb3 Bb3 G4 Bb4', .5), (79, 'F3 C4 A4 C5', 1.4)]: mh.add(strs([P(m) for m in ch.split()], d * BT, .12 if n < 78 else .04, .15, 3000), T(n), .17, 0, .35); q(mk, bass(P(ch.split()[0]) - 12 if P(ch.split()[0]) > 48 else P(ch.split()[0]), .8), n, .34, 0, .12)
    for i, m in enumerate('F4 Ab4 C5 F5 Ab5 C6'.split()): q(mk, toy(float(mtof(P(m))), .9), 77.75 + i * .125, .065, -.3 + .1 * i, .4)
    strum(mk, 79, 'F3 C4 F4 A4', .24); strum(mk, 79.5, 'C4 F4 A4', .17, 1); strum(mk, 80, 'C4 F4 G4 Bb4', .22); kit(mk, 79, 80.5, 'b.scb.')
    # —— 五个味道站回舌头上 ——
    for n, a_, b_ in [(81, 'F3 C4 F4 A4', 'C4 F4 A4'), (82, 'Bb3 D4 F4 Bb4', 'D4 F4 Bb4'), (83, 'C4 E4 G4 Bb4', 'E4 G4 Bb4')]: strum(mk, n, a_, .24); strum(mk, n + .5, b_, .17, 1)
    for n, m in [(80.5, 'C3'), (81, 'F2'), (81.75, 'A2'), (82, 'Bb2'), (82.75, 'D3'), (83, 'C3'), (83.5, 'E2'), (83.75, 'G2')]: q(mk, bass(P(m), .5), n, .34, -.1, .1)
    kit(mk, 81, 84, 'b.scb.sCb.scbscC'); mh.add(strs([P(m) for m in ('E4', 'G4', 'Bb4', 'C5')], 1.1 * BT, .4, .02, 2600, 1, .5), T(83), .12, 0, .3)
    # —— 刺啦：停。图揉成团扔出去，大家一起回来 ——
    q(mk, pizz(P('F2'), .5, .8), 84.625, .26, 0, .3); [q(mk, cluck(900 + 100 * i, 1), 85.0 + i * .1, .09 + .02 * i, -.2 + .1 * i, .2) for i in range(5)]
    q(mh, cym(1.2), 85.5, .16, .4, .3); q(mk, mboom(52), 85.5, .40, 0, .05)
    for n, a_, b_, r_ in [(86, 'Bb3 D4 F4 Bb4', 'D4 F4 Bb4', 'Bb2'), (87, 'C4 E4 G4 Bb4', 'E4 G4 Bb4', 'C3')]: strum(mk, n, a_, .25); strum(mk, n + .5, b_, .18, 1); q(mk, bass(P(r_), .5), n, .36, -.1, .1); q(mk, bass(P(r_) - 5, .4), n + .75, .26, -.1, .1); mh.add(strs([P(m) for m in a_.split()], .95 * BT, .05, .12, 3000), T(n), .13, 0, .35)
    kit(mk, 85.75, 88, '.b.scb.sC'[:9]); run(kazoo, mk, [(86, 'F5', .22), (86.25, 'D5', .22), (86.5, 'Bb4', .2), (86.75, 'C5', .22), (87, 'D5', .22), (87.25, 'F5', .22), (87.5, 'A5', .22), (87.75, 'C6', .24)], .235, -.12, .3)
    tutti(M, 88, 'F4 A4 C5 F5', .72, .5); strum(mk, 88, 'F3 C4 F4 A4', .24); q(mk, glock(float(mtof(P('F6'))), 1.0), 88, .07, .2, .5); q(mk, cluck(1250, 1), 88.375, .16, .2, .3)

    # ---- 合到一起 ----
    def warp(x, dep=.0016, hz=.9): t = np.arange(x.shape[1]); s = t + dep * SR * .5 * np.sin(PI2 * hz * t / SR) + dep * SR * .12 * np.sin(PI2 * 6.3 * t / SR); return np.stack([np.interp(s, t, c) for c in x])       # 老唱片转得不太匀
    o = warp(render(OLD)); m1 = .7 * o.mean(0) + 0 * o[0]; o = np.stack([bp(m1 + .3 * c, 230, 3900) for c in o]) * 1.35
    w = render(WET); w = np.stack([lp(c, 1500, 1) + .25 * lp(c, 5000, 1) for c in w])
    m = render(M); t = np.arange(N) / SR; k = np.interp(t, [0, T(10.8), T(11.9), T(12.0), T(12.3), N / SR], [0, 0, 1, 1, 0, 0]); m = m * (1 - k) + np.stack([lp(c, 420) for c in m]) * k * 1.2          # 扎进花苞：曲子也闷下去
    h = render(HITB); y = m + o + w + h; cut = lambda a, b, r=.02: np.interp(t, [0, a - r, a, b - .002, b, N / SR], [1, 1, 0, 0, 1, 1])
    return y * cut(T(2.46), T(3.45), .05) * cut(T(7.885), T(8) - .0005, .02) * cut(T(84.16), T(84.6), .04)
