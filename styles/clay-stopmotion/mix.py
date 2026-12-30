# 《你学过的舌头地图，是错的》的声音：音效 + 一首自己写的小曲《弹舌进行曲》，全部用代码合成，没有用任何现成录音或旋律。
# 主意：
#   1. 这期讲舌头，所以能用嘴发的声音都用嘴：弹舌、啵、大舌音、吐舌头、吹龙、哼哼。
#   2. 酸甜苦咸鲜各有各的嗓子，合起来是一句五个音的小调子：花开时唱一遍，抄书时一本本抄走样，最后五个人站回舌头上再唱一遍。
#   3. 1901 年沿着舌头插针，每根针的音高就是那个位置对甜的灵敏度：先爬上去再爬下来。后面画曲线，画的是同一条。
#   4. 第 8 拍糖砸下来之前留一小口空白。
# 用法：python mix.py     → out/sfx.wav（音效 + 小曲）
#       python mix.py sfx → out/sfx.wav（只有音效）
import json
from snd import *

HERE = os.path.dirname(os.path.abspath(__file__)); EVF = json.load(open(os.path.join(HERE, 'events.json'), encoding='utf-8')); EV = EVF['ev']
DUR = EVF['dur']; N = int(SR * (DUR + 3)); T0, BT = .163, .53405
E = lambda s, **k: [e for e in EV if e['s'] == s and all(e.get(a) == b for a, b in k.items())]
one = lambda s, i=0: E(s)[i]
T = lambda n: T0 + n * BT
CENT = 1.0; FIVE = [0, 2, 4, 7, 9]
dg = lambda i, o=4: 5 + 12 * (o + 1) + FIVE[i % 5] + 12 * (i // 5)                 # 五声音阶第 i 个音（o=4 时 0 = F4）
hz = lambda i, o=4: float(mtof(dg(i, o))) * CENT
MO = [-2, -1, 0, 2, 3]                                                          # 酸甜苦咸鲜那句小调子
IR = {'desk': ir(.6, .10, 260, 8000), 'mic': ir(.9, .18, 180, 2600, .002), 'lab': ir(1.0, .19, 240, 6000, .008), 'book': ir(1.3, .28, 220, 6500, .010), 'hall': ir(2.4, .55, 200, 7000, .016)}
def render(b): return sum(x.dry + np.stack([fftconvolve(x.wet[c], IR[k][c])[:N] for c in (0, 1)]) for k, x in b.items())
def bed(b, sig, a, z, fa=.3, fb=.3, wet=.1): n = int((z - a) * SR); x = sig[..., :n] * np.minimum(np.clip(np.arange(n) / SR / fa, 0, 1), np.clip((n / SR - np.arange(n) / SR) / fb, 0, 1)); b.add(x, a, 1, 0, wet)
def len_(x): return (x.shape[-1]) / SR

# =====================================================================
# 一、音效
# =====================================================================
S = {k: Bus(N) for k in IR}; desk, mic, lab, book, hall = (S[k] for k in ('desk', 'mic', 'lab', 'book', 'hall')); MID = -.10
# ---------- 五个味道的嗓子：0 酸 1 甜 2 苦 3 咸 4 鲜 ----------
def taste(k, up=0, d=.7, v=1.0):
    f = hz(MO[k] + up, 5)
    if k == 0: x = [(0, kalim(f, .5) * .7), (0, vox([f * .46, f * .515, f * .5], .24, 'iE', 1.45, .05, 0, 6, .008, .08) * 2.2), (0, hp(noise(.05 * SR), 5200) * np.exp(-tt(.05) * 90) * .25)]        # 酸：捏着鼻子吱一声
    if k == 1: x = [(0, glock(f, d)), (.004, glock(f * 2, .6) * .35), (.01, rustle(.12, 3500, 11000, 90, 900) * np.exp(-tt(.12) * 24) * .16)]                                                        # 甜：小钟琴加糖纸
    if k == 2: x = [(0, bsn(dg(MO[2] + up, 3) + (12 * np.log2(CENT)), .30) * 2.0), (0, marim(f / 2, .5) * .6), (.0, squish(.10, 200, 700, 60) * .12)]                                             # 苦：大管闷一声
    if k == 3: x = [(0, marim(f, .6)), (.0, tss(.035, .16)), (.085, tss(.05, .22))]                                                                                                                # 咸：木琴加两下撒盐
    if k == 4: x = [(0, vox([f * .49, f * .5, f * .5], .5, 'mo', 1.1, .03, .012, 5.5, .03, .2) * 1.6), (0, kalim(f, .9) * .6), (.0, kalim(f * 1.5, .7) * .12)]                                       # 鲜：暖暖地哼一声
    return mixat(x, d + .1) * v
GK = {'甜': 1, '咸': 3, '酸': 0, '苦': 2, '鲜': 4}
# ---------- 每个地方一条环境底 ----------
def sparrow(): o = [(0, 0 * tt(.01))]; at = 0.0; [o.append((at + .055 * i + .02 * rng.random(), osc(path([3300, 4900, 4100] if i % 2 else [4600, 3500], int(.045 * SR)) * (1 + .05 * rng.random())) * np.hanning(int(.045 * SR)))) for i in range(3 + rng.integers(0, 3))]; return mixat(o, .5)
def room(a, z, g=-47): n = int((z - a) * SR); bed(desk, nrm(stereo(lambda: lp(noise(n), 480) + .05 * bp(noise(n), 1500, 4000)), g), a, z, .25, .25, .1)
room(0, T(12.0)); room(T(20.2), T(24.6)); room(T(69), DUR + .02)
for n0, p in [(1.6, .7), (3.3, .55), (5.75, .75), (9.6, .6), (11.2, .75), (21.4, .7), (22.9, .8), (69.9, .7), (71.2, .6), (78.6, .75), (80.1, .6), (82.2, .8), (87.0, .7)]: hall.add(nrm(lp(sparrow(), 5200), -37), T(n0), .7, p, 1.4)       # 窗外的麻雀
a, z = T(11.7), T(20.2); n_ = int((z - a) * SR); t = np.arange(n_) / SR; dr = sum(g * np.sin(PI2 * f * t + p + .6 * np.sin(PI2 * .23 * t + p)) for f, g, p in [(87.3 * CENT, 1, 0), (130.8 * CENT, .6, 1), (174.6 * CENT, .35, 2), (262 * CENT, .12, 4)]) * (.75 + .25 * np.sin(PI2 * .31 * t)); bed(mic, nrm(st(dr + .4 * lp(noise(n_), 300)), -41), a, z, .5, .5, .3)       # 舌面上：又暖又闷的一团低音，偶尔冒个泡
for _ in range(46): mic.add(nrm(gloop(180 + 520 * rng.random(), 1.4 + .8 * rng.random(), .05 + .06 * rng.random()), -37 - 6 * rng.random()), a + .3 + rng.random() * (z - a - .9), 1, rng.random() * 1.6 - .8, .6)
a, z = T(24.45), T(59.4); n_ = int((z - a) * SR); bed(lab, nrm(stereo(lambda: hp(noise(n_), 3200) * .4 + .5 * bp(crackle(n_, 9, 1.0), 900, 6000) * 6 + lp(noise(n_), 200) * .5), -45), a, z, .5, .2, .15)                    # 1901：煤油灯嘶嘶响，唱片噼啪
for i, n0 in enumerate(np.r_[np.arange(24.47, 30.6, .375), np.arange(31, 59.0, .5)]): lab.add(nrm(modal([1850, 3100, 4700] if i % 2 else [1480, 2600, 4100], [110, 150, 220], [1, .6, .3], .05) + .4 * np.pad(modal([420], [60], [1], .04), (0, int(.01 * SR))), -36.5 - (3 if n0 > 41 else 0)), T(n0), 1, .55, .5)       # 座钟：滴—答
a, z = T(59.4), T(69); n_ = int((z - a) * SR); bed(book, nrm(stereo(lambda: lp(noise(n_), 260)), -46), a, z, .2, .2, .1)
for i, n0 in enumerate(np.arange(59.5, 68.6, .5)): book.add(nrm(mixat([(0, board(.45 if i % 2 == 0 else .62, 1, .2)), (.03, tss(.05, .25, 3500))], .24), -33 - 2 * (i % 2)), T(n0), 1, .6, .6)                                  # 远处的印刷机：哐嚓、哐嚓
a, z = T(72.8), T(77.9); n_ = int((z - a) * SR); rn = stereo(lambda: bp(noise(n_), 700, 5200) * .5 + bp(crackle(n_, 260, .8), 1200, 6500) * 1.6); bed(desk, nrm(rn, -37.5), a, z, .7, .35, .2)                                       # 难过那会儿，外面下雨

# ================= 第一场：放粒糖 =================
for e in E('hop'): k = [1, 3, 0, 2][e['i']]; desk.add(nrm(squish(.06, 300, 1300, 100), -29), e['t'], 1, .2, .2); desk.add(nrm(taste(k, 0, .4), -23.5), e['t'], 1, [.35, .15, -.3, .25][e['i']], .25)
a = one('stare')['t']; desk.add(nrm(vox([275, 270, 300, 425], .30, 'm', 1.2, .05, 0, 6, .02, .08), -20.5), a + .03, 1, MID, .2); [desk.add(nrm(cluck(1500 + 260 * i, 1, .08), -29), a + [.0, .05, .12, .16][i], 1, [.3, .1, -.3, .2][i], .2) for i in range(4)]      # 全体一愣：嗯？
e = one('chopin'); d = e['end'] - e['t']; desk.add(moving(nrm(whoosh(.5, [500, 1700, 700]), -27), [-1, -.4]), e['t'], 1, 0, .2); desk.add(nrm(chops(1, 1.05), -22), e['t'] + .30, 1, -.6, .25); desk.add(nrm(chops(1, .95), -25), e['t'] + .52, 1, -.45, .25); desk.add(nrm(cube(1.2), -27), e['t'] + .70, 1, -.4, .25)
for e in E('turn'): i = e['i']; desk.add(nrm(vox(np.array([300, 360, 440]) * [1, 1.35, 1.6][i], .11, 'uE', 1.4, .04, 0, 6, .01, .04), -27), e['t'], 1, [.3, .1, -.3][i], .25)
desk.add(nrm(gulp(), -20), one('gulp')['t'], 1, -.25, .2)
e = one('lift'); d = T(7.80) - T(6.9); n_ = int(d * SR); x = rroll(np.array([150, 190, 300]) * CENT, d, (21, 31)); desk.add(nrm(x, -19.5) * np.linspace(.25, 1, n_) ** 1.2, T(6.9), 1, MID, .2); desk.add(nrm(whoosh(d, [400, 900, 2600], 1.2, (.9, .06), 1.6), -28), T(6.9), 1, -.3, .2)        # 大舌音当小军鼓
desk.add(nrm(chops(1, 1.25), -20), one('let')['t'], 1, -.35, .2); m = int(.10 * SR); desk.add(nrm(osc(path([1900, 700], m)) * swell(m, .2, .3), -25), one('let')['t'] + .005, 1, -.3, .15)
H0 = one('hit')['t']
desk.add(nrm(thump(47, .7, 1, 30, 420), -7.5), H0, 1, 0, .06); desk.add(nrm(splat(1, .72, .34), -8.5), H0, 1, -.12, .2); desk.add(nrm(splat(1, 1.15, .3), -15), H0 + .004, 1, .25, .2); desk.add(nrm(board(.55, 1, .4), -12), H0, 1, -.1, .3); desk.add(nrm(grains(.22, 1500) * np.exp(-tt(.22) * 16), -19), H0 + .006, 1, -.25, .25)
m = int(.75 * SR); desk.add(nrm(np.stack([shape(noise(m), lambda F, u: (F > 900 - 500 * u) / (1 + (F / (9500 - 7600 * u)) ** 4), 512, 128) for _ in range(2)]) * np.exp(-tt(.75) * 6.5), -21), H0, 1, 0, .3); hall.add(nrm(jelly(hz(0, 3), 1.15, 8.6, .22), -19.5), H0 + .03, 1, -.15, .25)                  # 冲击波；舌头像果冻一样晃
SCR = {0: ([520, 820, 700, 430], 'aE', .5), 1: ([430, 640, 600, 350], 'oa', .35), 2: ([820, 1180, 1040, 560], 'ia', -.3), 3: ([250, 390, 360, 190], 'ao', .2)}
for e in E('fly'): p, v_, pn = SCR[e['i']]; d = e['end'] - e['t']; desk.add(moving(nrm(vox(np.array(p) * CENT, d, v_, 1.3, .06, .035, 9.5, .03, .05), -27), [pn * .3, pn, pn * .4]), e['t'], 1, 0, .25)                  # 四个守卫：啊——
for e in E('splat'): i = e['i']; k = [1, 3, 0, 2][i]; desk.add(nrm(splat(1, 1.35 - .12 * i, .26), -20), e['t'], 1, [.4, .25, -.1, .2][i], .2); desk.add(nrm(taste(k, 0, .6), -22), e['t'] + .02, 1, [.4, .25, -.1, .2][i], .3)
last = {}
def pops(list_, bus, g, pan, oct_=6, gap=.013, dim=0.0):                       # 一片小花冒出来：每朵一个小音
    L = -1
    for e in list_:
        if e['t'] - L < gap: continue
        L = e['t']; i = int(np.clip((e.get('u', 0) + 1) * 4.5, 0, 9)) - 2 + int(rng.integers(0, 2)); bus.add(nrm(pip(hz(i, oct_), .05), g + 3.5 * (rng.random() - .6)), L + .004 * rng.random(), 1, pan + .45 * e.get('u', 0), .35)
pops(E('bloom', k=0), desk, -37, MID)
a = one('sweet')['t']; hall.add(nrm(choir([dg(i, 4) + 12 * np.log2(CENT) for i in (0, 2, 3)], .95, 'maa', 1, .04, .35), -24), a, 1, 0, .45); [desk.add(nrm(glock(hz(i, 6), .9), -26), a + .05 * j, 1, -.3 + .15 * j, .4) for j, i in enumerate((-2, 0, 2, 3, 5))]                # 甜的！
e = one('dive'); d = e['end'] - e['t']; n_ = int(d * SR); desk.add(nrm(whoosh(d, [260, 700, 2400, 900], .8, (.85, .12), 1.8), -19.5), e['t'], 1, 0, .2); mic.add(nrm(gloop(240, 2.4, .22), -20), e['end'] - .04, 1, 0, .6); mic.add(nrm(squish(.25, 160, 700, 60), -24), e['end'] - .02, 1, 0, .5)        # 一头扎进花苞：咕咚

# ================= 第二场：味蕾 =================
for e in E('knock'): i = e['i']; mic.add(nrm(modal([470 + 20 * i, 1130, 1980], [26, 44, 80], [1, .55, .25], .25) + .7 * np.pad(cluck(820 + 40 * i, 1, .13), (0, int(.12 * SR))), [-21, -20, -18][i]), e['t'], 1, .05, .45)                                                              # 敲敲花苞：笃笃笃
e = one('swell'); d = e['end'] - e['t'] + .05; mic.add(nrm(rubber([260, 420, 820], d, (30, 90)), -25), e['t'], 1, -.05, .4); mic.add(nrm(squish(d, 200, 900, 70), -28), e['t'], 1, 0, .4)
for e in E('petal'): i = e['i']; p = [-.05, .25, .2, -.3, -.35][i]; hall.add(nrm(taste(i, 0, 1.0), -16.5), e['t'], 1, p, .30); mic.add(nrm(sweep(noise(.09 * SR), [500, 2400, 900], 1) * swell(int(.09 * SR), .4, .4) + .3 * np.pad(smack(380 + 40 * i, 1, 1.2, .08), (0, int(.01 * SR))), -24), e['t'] - .01, 1, p, .3)
a = one('heart')['t']; hall.add(nrm(choir([dg(i, 4) + 12 * np.log2(CENT) for i in (0, 2, 3, 5)], .9, 'oa', 1, .10, .5), -24.5), a, 1, 0, .5); [hall.add(nrm(kalim(hz(i, 5), 1.1), -25), a + .04 * j, 1, -.2 + .1 * j, .4) for j, i in enumerate((0, 2, 3, 5, 7))]
e = one('sea'); a, b = e['t'], e['end']                                        # 花一浪一浪地开过去
for i in range(250): u = rng.beta(1.5, 1.9); far = u; mic.add(nrm(lp(pip(hz(int(rng.integers(-3, 9)), 6 if rng.random() < .6 else 5), .05), 7000 - 3800 * far), -36.5 - 7 * far + 3 * rng.random()), a + u * (b - a), 1, (rng.random() * 2 - 1) * .9, .5)
mic.add(nrm(np.stack([whoosh(b - a, [500, 1700, 1000], .5, (.35, .6), 1.2) for _ in range(2)]), -32), a, 1, 0, .4); mic.add(nrm(np.stack([squish(b - a, 260, 1500, 130) for _ in range(2)]), -31), a, 1, 0, .4)
for e in E('popout'):
    if e['i'] < 3: k = [2, 3, 4][e['i']]; p = [-.6, .6, .12][e['i']]; mic.add(nrm(smack([300, 420, 360][e['i']], 1, 2.0), -22), e['t'], 1, p, .4); hall.add(nrm(taste(k, 0, .8), -20.5), e['t'] + .03, 1, p, .35)
a = T(19.625); desk.add(moving(nrm(sweep(noise(.36 * SR), [600, 2000, 1200], .7) * swell(int(.36 * SR), .5, .4, 1.2) * (.6 + .4 * slow(int(.36 * SR), 50)), -18.5), [.9, 0]), a, 1, 0, .15); desk.add(moving(nrm(pageflip(.34, .15), -16.5), [.4, -.9]), T(20.25), 1, 0, .2)                                    # 一张大书页盖过来，再翻过去

# ================= 第三场：往回翻课本 =================
for e in E('flip'): i = e['i']; x = pageflip(e['end'] - e['t'] - .02, i / 3); desk.add(moving(nrm(half(x, 1 + .10 * i) if i else x, -17.5 + .6 * i), [.35, -.4]), e['t'] + .01, 1, 0, .2)
a = one('dust')['t']; desk.add(nrm(breath(.30, (700, 380), .05, .8), -25), a + .02, 1, .05, .3); desk.add(nrm(grains(.25, 260, 1800, 6000), -33), a + .05, 1, .05, .4)
a = one('sneeze')['t']; desk.add(nrm(mixat([(0, vox([300, 430], .11, 'ea', 1.3, .10, 0, 6, .01, .02)), (.125, hp(noise(.07 * SR), 3200) * np.exp(-tt(.07) * 45) * .8), (.135, vox([520, 340], .09, 'i', 1.35, .2, 0, 6, .005, .06) * 1.3)], .30), -20.5), a - .02, 1, .45, .25)                      # 羊被灰呛着：阿嚏
e = one('dive', 1); d = e['end'] - e['t']; desk.add(nrm(whoosh(d, [350, 900, 2200, 700], .8, (.85, .15), 1.6), -21.5), e['t'], 1, 0, .25); n_ = int(.5 * SR); lab.add(nrm(bp(crackle(n_, 90, 1.0), 800, 6000) * np.linspace(0, 1, n_), -32), e['end'] - .4, 1, 0, .2)

# ================= 第四场：1901 =================
CRV = lambda w: np.exp(-((np.asarray(w) - .5) / .235) ** 2)                      # 对甜的灵敏度：舌尖最高（和画面里那条红线一个形状）
for e in E('dab'): m = int(.085 * SR); lab.add(nrm(bp(noise(m), 1300, 5600) * swell(m, .35, .5) * (.5 + .5 * slow(m, 90)) + .25 * np.pad(gloop(420, 1.5, .05), (0, m - int(.05 * SR))), -30), e['t'], 1, 0, .25)
for e in E('pin'): w = e['w']; i = int(round(9 * CRV(w))); p = .5 * np.cos(np.pi * w); lab.add(nrm(toy(hz(i, 5), .8), -20.5), e['t'], 1, p, .4); lab.add(nrm(modal([3900, 6200], [120, 170], [1, .6], .05) + .5 * np.pad(squish(.03, 600, 1800, 60), (0, int(.02 * SR))), -31), e['t'] - .004, 1, p, .3)        # 插针：音高 = 灵敏度
e = one('pan'); lab.add(moving(nrm(whoosh(.42, [500, 1500, 600]), -26), [-.8, .8]), e['t'], 1, 0, .25); [lab.add(nrm(smack(330 + 60 * i, 1, 1.0), -29), T(30.45 + .3 * i), 1, -.2 + .15 * i, .3) for i in range(2)]
for e in E('cube'): i = e['i']; p = -.45 if i == 0 else .15; lab.add(nrm(mixat([(0, cube([1.0, .95, 1.04, 1.15, 1.35][i])), (0, thump(150, .12, .45, 30, 900))], .22), -18.5 - (2 if i == 4 else 0)), e['t'], 1, p, .35)
for e in E('yum'): p = [-.1, .1][e['i']]; lab.add(nrm(vox(np.array([250, 330, 300]) * CENT, .30, 'mm', 1.05, .04, .02, 6, .03, .12), -21.5), e['t'], 1, .25, .3); [lab.add(nrm(glock(hz(j, 6), .7), -26), e['t'] + .03 + .07 * q, 1, p, .45) for q, j in enumerate((0, 2) if e['i'] == 0 else (0, 2, 5))]
PL = {0: (lab, -.5, 1.0, -22), 1: (lab, .25, .88, -22), 2: (lab, .2, .75, -19.5), 3: (lab, .1, 1.2, -22.5), 4: (lab, -.45, .7, -25), 5: (lab, .35, .74, -25), 6: (desk, .5, 1.0, -20)}
for e in E('plant'): b, p, f, g = PL[e['i']]; b.add(nrm(flagin(f), g), e['t'] - .16, 1, p, .3)
def slosh(d, f=(380, 620, 420, 700)): n = int(d * SR); x = sweep(noise(n), f, 2.6) * (.45 + .55 * np.abs(np.sin(PI2 * 2.1 * np.arange(n) / SR))); o = np.zeros(n + SR); [o.__setitem__(slice(i, i + len(b)), o[i:i + len(b)] + b) for i, b in ((int(rng.random() * (n - 1)), gloop(260 + 500 * rng.random(), 1.6, .05 + .05 * rng.random()) * .5) for _ in range(int(22 * d)))]; return x + o[:n]
e = one('cupin'); d = e['end'] - e['t']; lab.add(moving(nrm(whoosh(d + .1, [300, 1100, 400], .8, (.6, .35)), -22), [-1, -.45]), e['t'], 1, 0, .2); lab.add(nrm(slosh(.55), -25), e['end'] - .08, 1, -.5, .25); lab.add(nrm(half(board(.9, 1, .16), 1.3), -24), e['end'], 1, -.5, .3)
a, b = T(41.2), T(45.0); n_ = int((b - a) * SR); lab.add(nrm(lp(hp(crackle(n_, np.interp(np.linspace(0, 1, n_), [0, .3, .6, 1], [900, 1600, 4200, 1100])), 3400), 9500) + .12 * hp(noise(n_), 6000), -35) * swell(n_, .1, .2), a, 1, -.4, .3)                                                                    # 汽水嘶嘶冒泡
e = one('tilt'); d = e['end'] - e['t']; lab.add(nrm(slosh(d, (350, 500, 900, 1300)), -23) * np.linspace(.4, 1, int(d * SR)), e['t'], 1, -.4, .25); lab.add(nrm(rubber([900, 1250, 1050], .22, (50, 80)), -29), e['t'] + .1, 1, -.35, .3)
for e in E('tumble'): lab.add(nrm(cube(.8 + .5 * e['k']), -26 + 3 * rng.random()), e['t'], 1, -.35 + .6 * rng.random(), .35)
n_ = int(.95 * SR); lab.add(nrm(grains(.95, 1100, 2200, 7000) * swell(n_, .5, .3), -29.5), T(42.95), 1, 0, .3)
a = one('slam')['t']; lab.add(nrm(thump(50, .55, 1, 30, 420), -10), a, 1, 0, .08); lab.add(nrm(mixat([(0, cube(.62)), (.004, cube(.8)), (.012, cube(.95)), (0, board(.6))], .32), -11.5), a, 1, 0, .35); lab.add(nrm(grains(.3, 1400) * np.exp(-tt(.3) * 12), -19.5), a + .005, 1, .1, .35); [lab.add(nrm(cube(1 + .4 * rng.random()), -27 - 2 * i), a + .13 + .07 * i, 1, rng.random() - .5, .35) for i in range(5)]
e = one('cupout'); lab.add(moving(nrm(whoosh(.5, [500, 1500, 500], .8, (.5, .45)), -25.5), [-.5, -1]), e['t'], 1, 0, .25)
a = E('popout', i=3)[0]['t']; lab.add(nrm(mixat([(0, smack(260, 1, 2.2)), (.05, vox([180, 240, 160], .13, 'oa', 1.0, .12, 0, 6, .008, .06) * 2), (.24, vox([170, 150], .07, 'e', 1.0, .3, 0, 6, .004, .04) * 1.4), (.35, vox([175, 150], .08, 'e', 1.0, .3, 0, 6, .004, .04) * 1.3)], .5), -21.5), a, 1, -.35, .3)      # 先生钻出来，咳两声
pops(E('bloom', k=1), lab, -33.5, MID)
e = one('push'); lab.add(nrm(whoosh(e['end'] - e['t'], [300, 700, 1800], .8, (.9, .1), 1.8), -27), e['t'], 1, 0, .25)

# ================= 第五场：没标数字 =================
e = one('draw'); d = e['end'] - e['t']; n_ = int(d * SR); u = np.linspace(0, 1, n_); w = ease(u); L_ = np.array([hz(i, 4) for i in range(10)]); f = np.exp(np.interp(9 * CRV(w), np.arange(10), np.log(L_))) * (1 + .006 * np.sin(PI2 * 5.5 * u * d)); p = PI2 * np.cumsum(f) / SR
x = (np.sin(p) + .42 * np.sin(2 * p) + .20 * np.sin(3 * p) + .10 * np.sin(4 * p)) * (.85 + .15 * slow(n_, 30)) + .10 * bp(noise(n_), 1800, 6000) * (.5 + .5 * slow(n_, 60)); lab.add(moving(nrm(x * env(n_, .05, .10), -20), [-.55, .45]), e['t'], 1, 0, .4)                                                          # 刷子画曲线：音高就是线的高低
for e in E('card'): i = e['i']; lab.add(nrm(board(1.25 + .12 * (2 - abs(i - 2)), 1, .2), -24), e['t'], 1, -.45 + .2 * i, .3)
lab.add(nrm(hp(ruler(50, 1.2), 90), -17), one('ruler')['t'], 1, -.55, .3)
for e in E('huh'): i = e['i']; lab.add(nrm(vox(np.array([205, 200, 290 + 30 * i]) * (1 + .13 * i), .17 + .03 * i, 'm', .98, .05, 0, 6, .012, .05), -22), e['t'] + .01, 1, .5, .3); lab.add(nrm(cluck(900 + 260 * i, 1, .1), -25), e['t'], 1, -.5, .3)                                                                  # 嗯？嗯？嗯？
e = E('chopin', k=1)[0]; lab.add(nrm(whoosh(.36, [1600, 700], .9), -26), e['t'], 1, .1, .25); lab.add(nrm(chops(1, 1.1), -24), e['t'] + .2, 1, .1, .3); lab.add(nrm(chops(1, .9), -20.5), one('grip')['t'], 1, 0, .3)
e = one('stretch'); d = e['end'] - e['t']; lab.add(nrm(hp(rubber([330, 520, 900, 1700], d, (30, 130)), 150), -17) * np.linspace(.55, 1, int(d * SR)), e['t'], 1, 0, .25)
a = one('twang')['t']; lab.add(nrm(twang(hz(0, 3), 1.2, 10.5, .38), -15.5), a, 1, 0, .35); lab.add(nrm(stick(900), -20), a, 1, 0, .3)                                                                                                                                                                     # 一松劲：嘣嗡嗡嗡
a = one('release')['t']; lab.add(nrm(chops(1, 1.3), -24), a, 1, 0, .3); lab.add(nrm(whoosh(.4, [700, 1900], .9, (.3, .6)), -29), a + .05, 1, 0, .3)
a = one('land')['t']; lab.add(nrm(splat(1, 1.6, .22), -23), a, 1, 0, .25); lab.add(nrm(taste(1, 5, .8), -20), a + .01, 1, 0, .4); [lab.add(nrm(glock(hz(i, 6), .7), -25), T(57.3) + .07 * j, 1, .12, .45) for j, i in enumerate((2, 5))]
for e in E('sad'): i = e['i']; lab.add(nrm(vox(np.array([300, 280, 190]) * [1.15, .95][i] * CENT, .26, 'ou', 1.25, .06, .02, 6, .02, .12), -23.5), e['t'] + .02, 1, [-.35, .35][i], .3); lab.add(nrm(board(.8, 1, .2), -27), e['t'], 1, [-.35, .35][i], .3)
e = one('slip'); d = T(59.95) - e['t']; n_ = int(d * SR); x = np.linspace(0, 1, n_); lab.add(nrm(osc(np.interp(x, [0, .12, 1], [1250, 1500, 420]) * (1 + .02 * np.sin(PI2 * 11 * x * d))) * env(n_, .02, .04) + .10 * whoosh(d, [1500, 700], 1), -22.5), e['t'], 1, 0, .35)                                          # 糖没站稳，哧溜掉下去

# ================= 第六场：一本抄一本 =================
for e in E('slab'): i = e['i']; k = [1, 3, 0, 2][i]; p = [-.05, .2, -.25, .15][i]; book.add(nrm(mixat([(0, thump(74 - 5 * i, .26, 1, 36, 700)), (0, board(.75 - .05 * i)), (.004, splat(.7, 1.3, .2))], .34), -14.5), e['t'], 1, p, .3); book.add(nrm(taste(k, -5, .6), -22), e['t'] + .02, 1, p, .35)      # 盖地盘：咚
for e in E('leap'): i = e['i']; book.add(nrm(vox(np.array([330, 520, 480]) * [1.3, 1.0, 1.7, .8][i], .13, 'ua', 1.35, .06, 0, 6, .008, .05), -24.5), e['t'], 1, -.2 - .1 * i, .3)
book.add(moving(nrm(whoosh(.45, [600, 1700, 600]), -27), [0, -1]), one('leap')['t'], 1, 0, .3)
STAMP = mixat([(0, thump(84, .2, 1.1, 36, 800)), (0, board(.8)), (.05, rustle(.10, 1500, 8000, 80, 900) * .25)] + [(.10 + .055 * j, taste(k, 0, .3, .55)) for j, k in enumerate((2, 0, 3, 1))], .62)
def copied(x, g):                                                               # 再复印一遍：每抄一次，声音就糊一层
    for j in range(g + 1): x = np.tanh(lp(hp(x, 60 + 45 * j), [20000, 9000, 5600, 3900, 2900, 2200][j]) * (1 + .22 * j)) ; h = [1, 2, 3, 5, 7, 9][j]; x = np.repeat(x[::h], h)[:len(x)]; x = np.pad(x, (0, len(STAMP) - len(x))); b = [2 ** 12, 2 ** 7, 2 ** 6, 2 ** 5, 2 ** 4.4, 2 ** 4][j]; x = np.round(x * b) / b
    return x + .012 * g * bp(noise(len(x)), 1200, 6000) * np.exp(-tt(len(x) / SR) * 3)
for e in E('swing'): i = e['i']; d = e['end'] - e['t']; book.add(nrm(whoosh(d, [400, 1300, 800], .8, (.7, .2), 1.3), -24.5), e['t'], 1, -.1, .25); book.add(nrm(rubber([240, 330], min(.16, d * .6), (40, 70)), -30), e['t'], 1, -.15, .3)
for e in E('copy'): i = e['i']; book.add(nrm(copied(STAMP, i), -18.5 - .5 * i), e['t'], 1, 0, .3)
for e in E('year'): book.add(nrm(flagin(1.1 + .12 * e['i']), -28), e['t'] - .16, 1, .1, .3)
e = one('bookfly'); d = e['end'] - e['t']; book.add(nrm(whoosh(d, [250, 500, 1500, 700], .7, (.85, .14), 1.8), -16), e['t'], 1, 0, .2); book.add(nrm(half(slap(1, 300), 1.6), -17), e['end'] - .03, 1, 0, .25)

# ================= 第七、八场 =================
e = one('bookfall'); desk.add(moving(nrm(whoosh(e['end'] - e['t'], [1200, 500], .8, (.3, .4)), -24), [0, -.45]), e['t'], 1, 0, .2); a = one('bookland')['t']; desk.add(nrm(mixat([(0, thump(70, .3, 1, 34, 800)), (0, slap(1, 350)), (.0, board(.7) * .7), (.05, rustle(.18, 1200, 7000) * np.exp(-tt(.18) * 18) * .25)], .36), -14.5), a, 1, -.4, .25)
desk.add(nrm(slap(.9, 900), -21), one('note')['t'], 1, .45, .25)
for e in E('eyes'): i = e['i']; desk.add(nrm(squish(.05, 500, 1500, 60), -32), e['t'], 1, MID, .2); desk.add(nrm(cluck([820, 1150, 820][i], 1, .1), -27), e['t'] + .03, 1, [.35, -.4, .35][i], .3)
for e in E('cross'): i = e['i']; desk.add(nrm(whoosh(.12, [800, 2600], 1, (.8, .15)), -24), e['t'] - .115, 1, .6, .15); desk.add(nrm(mixat([(0, splat(1, .95 - .1 * i, .28)), (0, board(.62 - .08 * i))], .3), -14), e['t'], 1, .45, .25); t = tt(.34); desk.add(nrm(sum(np.sin(PI2 * f * CENT * t + j) / (j + 1) for j, f in enumerate(([174.6, 185.0, 349, 524] if i == 0 else [130.8, 138.6, 262, 392]))) * np.minimum(1, t / .008) * np.clip((.34 - t) / .06, 0, 1), -22), e['t'] + .01, 1, .3, .3)      # 叉！叉！
e = one('sigh'); desk.add(nrm(breath(1.0, (760, 620, 330), .18, .65) + .10 * vox([240, 190, 130], 1.0, 'eu', 1.2, .5, .01, 5, .15, .5), -19), e['t'], 1, MID, .3)                                                                                                                                                          # 叹气
e = one('bright'); [hall.add(nrm(kalim(float(mtof(77 + [0, 3, 5, 7, 10, 12, 15, 17][i])) * CENT, 1.0), -25 + .4 * i), e['t'] + .05 * i, 1, -.4 + .09 * i, .45) for i in range(8)]
e = one('flyoff'); desk.add(moving(nrm(whoosh(.34, [700, 2600], 1, (.3, .6)), -23), [.4, 1]), e['t'], 1, 0, .25); desk.add(nrm(smack(420, 1, 2.0), -23), e['t'], 1, .45, .3)
e = one('bend'); d = e['end'] - e['t']; desk.add(nrm(squish(d, 260, 1500, 90), -22), e['t'], 1, .45, .25); desk.add(nrm(hp(rubber([350, 480, 760], d, (36, 80)), 150), -25), e['t'], 1, .45, .25)
a = one('check')['t']; [desk.add(nrm(glock(hz(i, 6), 1.1) + .4 * toy(hz(i, 5), 1.1), -17.5), a + .12 * j, 1, .4, .4) for j, i in enumerate((-2, 0))]                                                                                                                                                                  # 对了：叮咚
a = one('tongue')['t']; desk.add(nrm(partyhorn(.46, hz(0, 4)), -16.5), a, 1, MID, .25); desk.add(nrm(squish(.2, 260, 1400, 90), -24), a + .02, 1, MID, .2); desk.add(nrm(slap(.7, 400), -23), a + .22, 1, MID, .25)                                                                                                     # 舌头：嘟——
for e in E('jump'): d = e['end'] - e['t']; i = e['i']; desk.add(moving(nrm(whoosh(d, [700, 1900, 900], 1.1, (.4, .4)) * (.6 + .4 * np.sin(PI2 * 13 * np.arange(int(d * SR)) / SR)), -28), [np.sign(e['u'] + .01) * .9, e['u'] * .4]), e['t'], 1, 0, .25)
for e in E('seat'): i = e['i']; k = [4, 1, 2, 3, 0][i]; p = MID + .4 * e['u']; desk.add(nrm(splat(1, 1.5, .2), -24), e['t'], 1, p, .2); hall.add(nrm(taste(k, 0, 1.0), -17), e['t'] + .005, 1, p, .30)
e = E('chopin', k=2)[0]; desk.add(moving(nrm(whoosh(.36, [600, 1700, 800]), -26), [-1, -.4]), e['t'], 1, 0, .2); desk.add(nrm(chops(1, 1.0), -21.5), T(84.0), 1, -.45, .25)
a = one('rip')['t']; desk.add(moving(nrm(tear(.30), -12.5), [-.5, -.3]), a, 1, 0, .2); desk.add(nrm(stick(700), -22), a, 1, -.45, .25)                                                                                                                                                                              # 刺啦
e = one('flap'); n_ = int(.36 * SR); desk.add(moving(nrm(sweep(noise(n_), [500, 1600, 900], .7) * swell(n_, .3, .5) * (.45 + .55 * np.abs(np.sin(PI2 * 7.5 * np.arange(n_) / SR))) + rustle(.36, 1200, 7000, 70, 500) * .35 * swell(n_, .4, .5), -19.5), [-.4, 0]), e['t'], 1, 0, .25)
e = one('crumple'); desk.add(moving(nrm(crumple(e['end'] - e['t'] + .06, 9), -14.5), [-.15, .1]), e['t'], 1, 0, .2); desk.add(nrm(squish(.2, 300, 1200, 60), -27), e['t'], 1, 0, .2)
e = one('toss'); desk.add(moving(nrm(whoosh(.40, [600, 2400, 1500], .9, (.45, .5)), -18.5), [-.1, .95]), e['t'] - .02, 1, 0, .25); desk.add(nrm(crumple(.16, 3), -27), e['t'] + .08, 1, .5, .3); desk.add(nrm(smack(300, 1, 2.2), -23), e['t'] + .24, 1, .9, .4)
pops(E('bloom', k=2), desk, -32.5, MID)
a = one('yay')['t']; hall.add(nrm(choir([dg(i, 4) + 12 * np.log2(CENT) for i in (0, 2, 3, 5)], .75, 'ia', 1, .02, .3), -19.5), a, 1, 0, .4); [hall.add(nrm(taste(k, 0, 1.1), -18.5), T(86.75 + .25 * k), 1, [-.1, -.3, .1, -.2, 0][k], .4) for k in range(5)]                                                              # 耶！五个味道一起再唱一遍
SFX = render(S); gate = np.interp(np.arange(N) / SR, [0, H0 - .060, H0 - .042, H0 - .001, H0, N], [1, 1, .03, .03, 1, 1]); SFX *= gate                                                                                                                                                                         # 砸下来之前那一小口空白

# =====================================================================
# 二、收尾
# =====================================================================
def wrap(x): n = int(round(DUR * SR)); y = x[:, :n].copy(); k = x.shape[1] - n; y[:, :k] += x[:, n:]; return y       # 结尾的余音接到开头
def out(name, x): sf.write(os.path.join(HERE, 'out', name), x.T, SR, subtype='PCM_24'); l, p = lufs(x); print(f'{name}: {l:.1f} LUFS, 峰值 {p:.1f} dB, {x.shape[1] / SR:.3f} s')
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
SFX = wrap(SFX); SFX = SFX + .18 * np.stack([hp(c, 2400) for c in SFX])             # 手机外放听得清一点
if 'sfx' in sys.argv: out('sfx.wav', finish(SFX, -18.0)); sys.exit()
from tune import music
MUS = wrap(music(N, T, render, IR)); MUS = MUS + .35 * np.stack([hp(c, 1400) for c in MUS])
s = finish(SFX, -18.0); m = finish(MUS, -18.6)
duck = 1 - .38 * np.clip(uniform_filter1d(np.abs(s).max(0), int(.05 * SR)) * 3.2, 0, 1)   # 音效响的地方，曲子让一让
out('sfx.wav', finish(s + m * duck, -15.0))
