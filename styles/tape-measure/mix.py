# 音效轨：读 events.json，合成《刷抖音一年，手指划了多远？》的音效
# 这期全新：钢卷尺射出 / 收回、卷尺弯折的“嗡哇”、按钮咔、木鱼块、手按计数器、电梯叮、公里桩、旗子、地图卡片、日历涂格
import json, os, sys, subprocess, tempfile, re
import numpy as np
from scipy.signal import lfilter, butter, fftconvolve
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
EVF = json.load(open(os.path.join(HERE, 'events.json'), encoding='utf-8'))
SR = 48000
DUR = EVF['dur'] + 0.4
N = int(SR * DUR)
DRY = np.zeros((2, N)); WET = np.zeros((2, N))
rng = np.random.default_rng(1211)

def tt(d): return np.arange(int(d * SR)) / SR
def lp(x, fc, o=2): b, a = butter(o, min(fc / (SR / 2), 0.99)); return lfilter(b, a, x)
def hp(x, fc, o=2): b, a = butter(o, fc / (SR / 2), 'high'); return lfilter(b, a, x)
def bp(x, lo, hi, o=2): b, a = butter(o, [lo / (SR / 2), min(hi / (SR / 2), 0.99)], 'band'); return lfilter(b, a, x)
def ph(f): return 2 * np.pi * np.cumsum(f) / SR
def att(t, a=0.004): return np.minimum(1, t / a)
def noise(d): return rng.standard_normal(int(d * SR))
def env(t, a, d): return att(t, a) * np.exp(-t * d)
def norm(x, g=1.0): m = np.abs(x).max(); return x / m * g if m > 0 else x
def blank(d): return np.zeros(int(d * SR))
def S(*xs):
    n = max(len(x) for x in xs); return sum(np.pad(np.asarray(x, float), (0, n - len(x))) for x in xs)
def place(buf, d, sig):
    i = int(d * SR); n = min(len(sig), len(buf) - i)
    if n > 0 and i >= 0: buf[i:i + n] += sig[:n]
    return buf
def add(sig, at, gain=1.0, pan=0.0, wet=0.3):
    i = int(at * SR)
    if i >= N or i < 0: return
    sig = sig[: N - i] * gain
    l = np.cos((pan + 1) * np.pi / 4) * 1.414; r = np.sin((pan + 1) * np.pi / 4) * 1.414
    DRY[0, i:i + len(sig)] += sig * l * (1 - wet * .5); DRY[1, i:i + len(sig)] += sig * r * (1 - wet * .5)
    WET[0, i:i + len(sig)] += sig * l * wet; WET[1, i:i + len(sig)] += sig * r * wet

# ---------------- 积木 ----------------
def click(f=1.0, d=.025, lo=1500, hi=9000):
    t = tt(d); return bp(noise(d), lo * f, min(hi * f, 20000)) * env(t, .0004, 260)
def thump(f0=120, f1=40, d=.4, k=22, dec=8): t = tt(d); return np.sin(ph(f1 + (f0 - f1) * np.exp(-t * k))) * np.exp(-t * dec)
def modal(freqs, decs, amps, d, a=0.002):
    t = tt(d); o = np.zeros(len(t))
    for f, k, g in zip(freqs, decs, amps): o += np.sin(2 * np.pi * f * t + rng.random() * 6) * np.exp(-t * k) * g
    return o * att(t, a)
def crackles(d, rate, lo=1800, hi=9000):
    x = blank(d); n = int(d * rate)
    for _ in range(n): place(x, rng.random() * d, click(.7 + rng.random() * .8, .02, lo, hi) * (.3 + rng.random() * .7))
    return x
def ratchet(d, r0, r1, f=1.0, metal=True):
    """一串咔嗒：从每秒 r0 下变到 r1（卷尺齿轮 / 计数器）"""
    o = blank(d + .05); t = 0.0
    while t < d:
        u = t / d; r = r0 + (r1 - r0) * u
        c = click(f * (1 + .1 * rng.random()), .012, 2500, 10000) * .6
        if metal: c = S(c, modal([4200 * f, 6900 * f], [300, 420], [.4, .2], .02) * .5)
        place(o, t, c * (.6 + .4 * rng.random())); t += 1 / max(r, 1)
    return o

# ---------------- 手指 / 卷尺 ----------------
def swipe(d, f=1.0):
    """手指擦过卷尺：软的气流 + 一点点皮肤摩擦的吱"""
    t = tt(d); u = t / d
    air = bp(noise(d), 600 * f, 3500 * f) * np.sin(np.pi * u) ** 1.5 * .6
    sq = np.sin(ph(1300 * f + 250 * u)) * .04 * np.sin(np.pi * u) ** 2
    return air + sq
def pencil(d):
    """铅笔画括号"""
    t = tt(d); u = t / d
    return bp(noise(d), 2500, 7000) * (np.sin(np.pi * u) ** .5) * (1 + .6 * np.sin(2 * np.pi * 23 * t)) * .5
def fall(d):
    """问号掉下来：往下滑的口哨"""
    t = tt(d); u = t / d
    return np.sin(ph(1800 - 1200 * u ** 1.3)) * (u ** .5) * .35 + bp(noise(d), 800, 3000) * u ** 2 * .2
def button():
    """卷尺盒锁扣：硬塑料咔一下"""
    return S(click(.9, .02, 1500, 7000), modal([2100, 3300], [140, 200], [.5, .3], .05) * .5)
def shoot(d):
    """卷尺射出：钢带“嗞——”的金属摩擦 + 越来越快的齿轮"""
    t = tt(d); u = t / d
    zing = bp(noise(d), 3000, 9000) * np.exp(-u * 2.5) * .5 + np.sin(ph(900 + 2600 * u)) * .12 * np.exp(-u * 3)
    rat = ratchet(d, 60, 25, 1.1)[:len(t)]
    return S(zing, rat * .7)
def slam():
    """重拍：问号砸在木工台上——低频一记 + 木板共鸣 + 木屑哗地散开"""
    d = 1.4; t = tt(d)
    boom = thump(110, 38, .8, 18, 4.5)
    board = modal([180, 262, 395], [9, 12, 16], [.6, .4, .25], 1.0) * .6
    crack = click(.5, .04, 300, 3000) * 1.2
    shav = crackles(d, 240, 1200, 7000)[:len(t)] * np.exp(-t * 2.4) * .55
    air = bp(noise(d), 400, 3500) * np.exp(-t * 5) * .45
    return S(boom, board, crack, shav, air)
def puff(f=1.0):
    """拍点小泵：一小撮木屑"""
    d = .35; t = tt(d)
    return S(thump(160 * f, 80 * f, .12, 40, 30) * .5, crackles(d, 150, 1500, 7000)[:len(t)] * np.exp(-t * 9) * .6)
def whip(d, f=1.0):
    """镜头甩过去：一阵急的风"""
    t = tt(d); u = t / d
    return bp(noise(d), 250 * f, 2500 * f) * np.sin(np.pi * u) ** 3 * .8
def tapeext(d, f=1.0):
    """卷尺慢慢拉出来：钢带沙沙 + 均匀的齿轮咔咔"""
    t = tt(d); u = t / d
    rib = bp(noise(d), 2500 * f, 7000 * f) * .18 * np.minimum(1, t / .05) * np.minimum(1, (d - t) / .08)
    return S(rib, ratchet(d, 22, 14, f)[:len(t)] * .7)
def snapback(d):
    """卷尺“啪”地收回：越来越快的呼呼声 + 尺头撞上盒子的咔嚓"""
    t = tt(d); u = t / d
    whir = bp(noise(d), 1500, 6000) * u ** 1.5 * .5 + np.sin(ph(500 + 1800 * u ** 2)) * u * .12
    rat = ratchet(d, 20, 120, 1.2)[:len(t)] * .6
    o = blank(d + .9); place(o, 0, S(whir, rat))
    clack = S(click(.6, .05, 800, 7000) * 1.4, modal([1650, 2780, 4100], [40, 60, 90], [.8, .5, .3], .5) * .6, thump(220, 90, .25, 30, 14) * .9)
    place(o, d, clack); return o
def wobble(d):
    """钢尺弯来弯去的“嗡哇嗡哇”（尺子拱成山）"""
    t = tt(d); u = t / d
    f = 140 + 90 * np.sin(2 * np.pi * (2.2 + 3 * u) * t) * (1 - u * .5) + 60 * u
    w = np.sin(ph(f)) * .5 + np.sin(ph(2.01 * f)) * .25 + np.sin(ph(3.02 * f)) * .1
    return w * np.sin(np.pi * u) ** .7 * np.exp(-u * .8)

# ---------------- 木工台上的东西 ----------------
def knock(f=1.0):
    """木鱼块：数字落定"""
    return S(modal([780 * f, 1620 * f, 2950 * f], [28, 45, 70], [1, .35, .15], .4), click(.6 * f, .012, 1200, 6000) * .4)
def clockspin(d):
    """时钟指针狂转：先加速再减速的滴答"""
    o = blank(d + .05); t = 0.0
    while t < d:
        u = t / d; r = 6 + 44 * np.sin(np.pi * u) ** 1.2
        place(o, t, S(modal([2900, 4400], [180, 260], [1, .4], .03) * .5, click(1.1, .01, 2500, 8000) * .3)); t += 1 / r
    return o
def tally(d):
    """手按计数器连按：咔-嚓 咔-嚓"""
    o = blank(d + .1); t = 0.0
    while t < d:
        u = t / d; r = 10 + 8 * np.sin(np.pi * u)
        place(o, t, S(click(.9, .015, 1500, 7000) * .7, modal([3100, 5200], [160, 240], [.5, .25], .03) * .4))
        place(o, t + .035, click(1.2, .01, 2500, 9000) * .35); t += 1 / r
    return o
def kachunk():
    """最后一下按到底：重的咔嚓 + 铃"""
    return S(click(.7, .03, 900, 6000) * 1.1, thump(260, 120, .1, 50, 40) * .6, modal([2637, 3951], [6, 9], [.5, .25], 1.0) * .5)
def rise(d):
    """纸楼立起来：卡纸展开的沙"""
    t = tt(d); u = t / d
    return S(bp(noise(d), 500, 3000) * np.sin(np.pi * u) * .5, np.pad(click(.5, .03, 400, 3000) * .6, (int(d * .85 * SR), 0)))
def floor_(f=1.0):
    """爬一层：电梯按钮的短“哔”"""
    d = .09; t = tt(d); return np.sin(2 * np.pi * 1320 * f * t) * env(t, .003, 30) * .5
def elevator():
    """到 15 层：叮——"""
    return S(modal([1568, 3136, 4704], [2.5, 4, 7], [1, .3, .12], 1.8, .003) * .7, np.pad(modal([1245, 2490], [2.5, 4], [1, .3], 1.6, .003) * .5, (int(.32 * SR), 0)))
def stamp(f=1.0):
    stick = np.pad(bp(noise(.08), 1500, 5000) * env(tt(.08), .01, 40) * .25, (int(.12 * SR), 0))
    return S(thump(150 * f, 55 * f, .3, 30, 14), click(.5 * f, .03, 400, 3000) * .6, stick)
def zoomout(d):
    """指数拉远：越来越高、越来越宽的风"""
    t = tt(d); u = t / d; n = noise(d); x = np.zeros(len(t)); B = 2048
    for i in range(0, len(t), B):
        k = i / len(t); s = bp(n[max(0, i - 2048):i + B], 300 + 900 * k, 1500 + 4500 * k)[-min(B, len(t) - i):]; x[i:i + len(s)] = s
    return x * (u ** .8) * np.minimum(1, (d - t) / .15) * .7 + np.sin(ph(60 + 140 * u ** 2)) * u * .15
def odo(d):
    """天数往上滚：越来越密的嗒嗒"""
    return ratchet(d, 8, 70, 1.3, metal=False)
def kmflag(f=1.0):
    """公里桩插下：小木签“笃”"""
    return S(modal([1150 * f, 2300 * f], [50, 80], [1, .3], .15) * .6, click(.8 * f, .01, 1500, 6000) * .4)
def flagpole():
    d = .25; t = tt(d); return bp(noise(d), 600, 2500) * np.sin(np.pi * t / d) * .5
def flag(d):
    """旗子插上峰顶：一声闷的插入 + 布哗啦啦抖"""
    t = tt(d); flap = bp(noise(d), 300, 2500) * (.5 + .5 * np.sign(np.sin(2 * np.pi * 11 * t))) * np.exp(-t * 3) * .6
    return S(thump(140, 70, .2, 30, 20) * .8, flap)
def dashed(d):
    """铅笔画虚线：一段一段"""
    o = blank(d + .1); n = 7
    for i in range(n): place(o, d * i / n, pencil(.05))
    return o
def cardslide(d, f=1.0):
    t = tt(d); u = t / d
    return bp(noise(d), 700 * f, 4000 * f) * np.sin(np.pi * u) ** 1.2 * .7
def thud():
    return S(thump(170, 80, .2, 35, 18) * .7, bp(noise(.06), 500, 3000) * env(tt(.06), .002, 60) * .4)
def pinpop(f=1.0):
    """地图上的红点：泡泡“啵”"""
    d = .12; t = tt(d); return np.sin(ph(500 * f + 900 * f * np.exp(-t * 40))) * env(t, .002, 30) * .6
def calfill(d):
    """日历一格一格涂满：马克笔点点点"""
    o = blank(d + .1); n = 38
    for i in range(n):
        u = i / n; dt = .02 + rng.random() * .03; tq = tt(dt)
        place(o, d * u, bp(noise(dt), 900, 4000) * np.sin(np.pi * tq / dt) * (.5 + .5 * rng.random()))
    return o
def flip():
    d = .28; t = tt(d)
    return S(bp(noise(d), 1000, 5500) * np.sin(np.pi * t / d) ** 2 * .5, np.pad(thump(230, 130, .06, 60, 60) * .5, (int(.22 * SR), 0)))
def hover(d):
    """手指停在半空：很轻的一口气"""
    t = tt(d); u = t / d; return lp(noise(d), 900) * np.sin(np.pi * u) ** 2 * .4
def follow():
    return S(knock(1.2), np.pad(knock(1.6), (int(.11 * SR), 0)))
def end():
    return S(click(.7, .03, 900, 6000) * .5, modal([1650, 2780], [30, 45], [.4, .2], .4) * .4)

# ---------------- 环境底 ----------------
def bed(d, k):
    t = tt(d); r = np.random.default_rng(90 + k); x = np.zeros(len(t))
    if k == 0:   # 木工间：低的房间声 + 日光灯嗡 + 远处偶尔一声刨木
        x += lp(noise(d), 500) * .05 + np.sin(2 * np.pi * 100 * t) * .004 + np.sin(2 * np.pi * 200 * t) * .002
        for s0 in np.arange(2.5, d - 1, 5.3):
            pt = tt(.6); place(x, s0, bp(noise(.6), 1500, 5000) * np.sin(np.pi * pt / .6) ** 2 * .02)
    elif k == 1: # 山顶的风
        n = noise(d); x += bp(n, 150, 900) * (.6 + .4 * np.sin(2 * np.pi * .35 * t) * np.sin(2 * np.pi * .13 * t + 1)) * .12
        x += bp(noise(d), 1500, 4000) * .02 * (.5 + .5 * np.sin(2 * np.pi * .5 * t))
    else:        # 地图：远处海浪 + 一两声海鸥
        x += lp(noise(d), 700) * (.5 + .5 * np.sin(2 * np.pi * .18 * t) ** 2) * .07
        for s0 in [.9, 2.6]:
            gt = tt(.35); place(x, s0, np.sin(ph(1500 + 600 * np.sin(np.pi * gt / .35))) * np.sin(np.pi * gt / .35) * .015)
    return x * np.minimum(1, t / .4) * np.minimum(1, (d - t) / .5)

SOUNDS = {
    'bed': lambda e: (bed(e['d'], e.get('k', 0)), .25, .15),   # 有 BGM，环境底减半
    'swipe': lambda e: (swipe(e['d'], e.get('f', 1)), .5, .2), 'pencil': lambda e: (pencil(e['d']), .4, .15),
    'fall': lambda e: (fall(e['d']), .5, .2), 'button': lambda e: (button(), .6, .2), 'shoot': lambda e: (shoot(e['d']), .7, .25),
    'slam': lambda e: (slam(), .95, .3), 'puff': lambda e: (puff(e.get('f', 1)), .5, .2), 'whip': lambda e: (whip(e['d'], e.get('f', 1)), .5, .3),
    'knock': lambda e: (knock(e.get('f', 1)), .6, .25), 'clockspin': lambda e: (clockspin(e['d']), .5, .2),
    'tally': lambda e: (tally(e['d']), .5, .2), 'kachunk': lambda e: (kachunk(), .8, .3),
    'rise': lambda e: (rise(e['d']), .5, .2), 'tapeext': lambda e: (tapeext(e['d'], e.get('f', 1)), .45, .2),
    'floor': lambda e: (floor_(e.get('f', 1)), .35, .2), 'elevator': lambda e: (elevator(), .6, .4), 'stamp': lambda e: (stamp(e.get('f', 1)), .85, .25),
    'zoomout': lambda e: (zoomout(e['d']), .6, .5), 'odo': lambda e: (odo(e['d']), .4, .2), 'kmflag': lambda e: (kmflag(e.get('f', 1)), .35, .2),
    'wobble': lambda e: (wobble(e['d']), .6, .3), 'flagpole': lambda e: (flagpole(), .5, .2), 'flag': lambda e: (flag(e['d']), .55, .3),
    'dashed': lambda e: (dashed(e['d']), .45, .15), 'cardslide': lambda e: (cardslide(e['d'], e.get('f', 1)), .55, .2), 'thud': lambda e: (thud(), .6, .2),
    'pinpop': lambda e: (pinpop(e.get('f', 1)), .5, .2), 'snapback': lambda e: (snapback(e['d']), .9, .3),
    'calfill': lambda e: (calfill(e['d']), .45, .15), 'flip': lambda e: (flip(), .6, .2), 'hover': lambda e: (hover(e['d']), .35, .3),
    'follow': lambda e: (follow(), .55, .3), 'end': lambda e: (end(), .4, .4),
}
NOVARY = {'bed', 'floor', 'elevator', 'wobble'}

unknown = set()
for e in EVF['ev']:
    fn = SOUNDS.get(e['s'])
    if not fn: unknown.add(e['s']); continue
    sig, g, wet = fn(e)
    sig = np.asarray(sig, float)
    if e['s'] != 'bed': sig = norm(sig, .8)
    v = e.get('vary', 0.0 if e['s'] in NOVARY else 0.06)
    if v > 0:
        r = 1 + (rng.random() * 2 - 1) * v
        sig = np.interp(np.arange(0, len(sig) - 1, r), np.arange(len(sig)), sig)
    add(sig, e['t'], g * e.get('g', 1.0), e.get('pan', 0.0), wet)
if unknown: print('未映射的事件:', unknown)

ir_t = tt(1.0); ir = rng.standard_normal((2, len(ir_t))) * np.exp(-ir_t * 7)
ir = np.stack([lp(ir[0], 4200), lp(ir[1], 4200)]) * 0.07
mix = DRY + np.stack([fftconvolve(WET[c], ir[c])[:N] for c in range(2)])
mix = np.tanh(mix / np.abs(mix).max() * 1.1) / np.tanh(1.1) * 10 ** (-3 / 20)
def lufs_of(x):
    f = os.path.join(tempfile.gettempdir(), 'swipe_lufs.wav'); sf.write(f, x.T.astype(np.float32), SR)
    o = subprocess.run(['ffmpeg', '-v', 'info', '-nostats', '-i', f, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True, encoding='utf-8', errors='ignore').stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', o)[-1])
ceil = 10 ** (-1.2 / 20)
def soft(x): k = ceil * .8; a = np.abs(x); return np.where(a > k, np.sign(x) * (k + (ceil - k) * np.tanh((a - k) / (ceil - k))), x)
i0, i1 = int((EVF['dur'] - .45) * SR), min(N, int(EVF['dur'] * SR)); fo = np.ones(N); fo[i0:i1] = np.linspace(1, 0, i1 - i0) ** 1.5; fo[i1:] = 0
for _ in range(2):
    mix = soft(mix * 10 ** ((-16 - lufs_of(mix)) / 20))
mix = mix * fo
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'out', 'sfx.wav')
sf.write(out, mix.T.astype(np.float32), SR, subtype='PCM_24')
print('loudness ->', round(lufs_of(mix[:, :i0]), 1), 'LUFS', 'ok', out, f'{DUR:.1f}s', 'events', len(EVF['ev']))
