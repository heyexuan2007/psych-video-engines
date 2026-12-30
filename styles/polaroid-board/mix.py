# 音效轨：读 events.json，合成《你选的那张》的音效（拍立得快门、图钉、翻照片、毛线、马克笔、果酱罐）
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
rng = np.random.default_rng(1209)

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
    """长度不同的几段相加，短的补零"""
    n = max(len(x) for x in xs); return sum(np.pad(np.asarray(x, float), (0, n - len(x))) for x in xs)
def place(buf, d, sig):
    i = int(d * SR); n = min(len(sig), len(buf) - i)
    if n > 0 and i >= 0: buf[i:i + n] += sig[:n]
    return buf
def fade(x, a=0.01, b=0.05):
    n = len(x); ia, ib = int(a * SR), int(b * SR)
    if ia: x[:ia] *= np.linspace(0, 1, ia)
    if ib and ib < n: x[-ib:] *= np.linspace(1, 0, ib)
    return x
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

# ---------------- 相机 ----------------
def charge(d):
    """闪光灯充电：越来越高的细尖啸"""
    t = tt(d); u = t / d; f = 2600 + 5200 * u ** 1.4
    return np.sin(ph(f)) * (u ** .7) * .25 * np.minimum(1, (d - t) / .02) + bp(noise(d), 6000, 12000) * .03 * u
def shutter():
    """拍立得：快门咔嚓 + 闪光 pop + 马达吐片的嗡嗡"""
    o = blank(1.4)
    place(o, 0, S(click(1, .03, 900, 7000) * 1.2, thump(300, 140, .06, 60, 50) * .5))
    place(o, .05, click(.7, .025, 600, 5000) * .8)
    place(o, .02, bp(noise(.12), 2000, 9000) * env(tt(.12), .001, 35) * .5)
    d = .9; t = tt(d); step = .55 + .45 * np.sign(np.sin(2 * np.pi * 31 * t))
    mot = (np.sin(ph(np.full(len(t), 640))) * .3 + bp(noise(d), 250, 1200) * .7) * step * np.minimum(1, t / .05) * np.minimum(1, (d - t) / .12)
    place(o, .28, mot * .55)
    return o
def flipnum():
    """倒计时贴纸翻页：纸片扑一下"""
    return S(bp(noise(.08), 700, 4000) * env(tt(.08), .003, 45), thump(200, 120, .06, 50, 50) * .3)

# ---------------- 照片 / 纸 ----------------
def flip(f=1.0):
    """拍立得翻面：硬卡纸边擦过 + 落下的“啪”"""
    d = .22; t = tt(d)
    swish = bp(noise(d), 1200 * f, 6000 * f) * np.sin(np.pi * t / d) ** 2 * .5
    return S(swish, np.pad(S(click(.6 * f, .02, 900, 5000), thump(240 * f, 140 * f, .05, 60, 60) * .5), (int(.16 * SR), 0)))
def slide(d, f=1.0):
    t = tt(d); return bp(noise(d), 900 * f, 4500 * f) * np.sin(np.pi * t / d) ** 1.4 * .7
def shuffle(d):
    """两张照片在板上交换：两道交错的擦声 + 中间碰一下"""
    a = slide(d * .9, 1.0); b = slide(d * .9, 1.3)
    o = blank(d); place(o, 0, a); place(o, d * .08, b * .8); place(o, d * .45, click(.8, .02, 1200, 6000) * .6); return o
def sleight(d):
    """调包：很快的一串卡片拨动（像洗牌的 riffle）"""
    o = blank(d + .05); n = 14
    for i in range(n): place(o, d * i / n, click(1.1 + .3 * rng.random(), .012, 1800, 9000) * (.5 + .5 * rng.random()))
    return o
def drop(f=1.0):
    """照片落到板上：轻的一拍"""
    return S(thump(190 * f, 100 * f, .1, 40, 35) * .6, bp(noise(.06), 800, 4000) * env(tt(.06), .002, 60) * .4)
def toss():
    """照片被拿起来甩走"""
    d = .5; t = tt(d); return bp(noise(d), 500, 3000) * np.sin(np.pi * t / d) ** 2 * .6
def bubble(f=1.0):
    """纸剪的对话框贴上去：两层纸的软扑"""
    return S(bp(noise(.1), 400 * f, 2500 * f) * env(tt(.1), .01, 30) * .7, thump(260 * f, 170 * f, .08, 40, 40) * .3)

# ---------------- 软木板 ----------------
def pin(f=1.0):
    """图钉按进软木：尖端扎进去的细“嗤” + 闷的软木一顿 + 塑料钉帽的嗒"""
    pierce = bp(noise(.05), 2500 * f, 9000) * env(tt(.05), .002, 50) * .5
    body = thump(150 * f, 70 * f, .12, 35, 28) * .8
    cap = modal([1900 * f, 3400 * f], [80, 120], [.6, .25], .06) * .5
    return S(pierce, np.pad(S(body, cap), (int(.025 * SR), 0)))
def unpin():
    """拔图钉：吱一声 + 弹出"""
    d = .12; t = tt(d); sq = np.sin(ph(1400 + 900 * t / d)) * .2 * np.sin(np.pi * t / d)
    return S(sq + bp(noise(d), 1500, 6000) * .25 * np.sin(np.pi * t / d), np.pad(click(1.2, .02, 2000, 8000), (int(.11 * SR), 0)))
def yarn(d, f=1.0):
    """拉毛线：纤维摩擦的沙沙 + 末端绷紧的一声低“嘣”"""
    t = tt(d); fib = bp(noise(d), 1500 * f, 5000 * f) * (.4 + .6 * np.abs(np.sin(2 * np.pi * 7 * t))) * np.sin(np.pi * t / d) ** .5 * .35
    tw_ = tt(.5); twang = np.sin(ph(np.full(len(tw_), 165 * f))) * np.exp(-tw_ * 9) * .5 + np.sin(ph(np.full(len(tw_), 330 * f))) * np.exp(-tw_ * 14) * .2
    o = blank(d + .5); place(o, 0, fib); place(o, d - .02, twang * att(tw_, .003)); return o
def marker(d, f=1.0):
    """马克笔：比圆珠笔粗、带一点湿的吱吱声"""
    t = tt(d); u = t / d
    sq = np.sin(ph(900 * f + 300 * np.sin(2 * np.pi * 3 * u))) * .08 * np.sin(np.pi * u)
    return bp(noise(d), 700 * f, 3500 * f) * (np.sin(np.pi * u) ** .6) * (1 + .5 * np.sin(2 * np.pi * 11 * t)) * .55 + sq
def check():
    return S(marker(.12, 1.2), np.pad(marker(.2, 1.05), (int(.1 * SR), 0)))
def write(d, f=1.0):
    """手写：一笔一笔的短擦声"""
    o = blank(d + .1); n = max(2, int(d * 9))
    for i in range(n): place(o, d * i / n + rng.random() * .03, marker(.05 + rng.random() * .06, (1.3 + .4 * rng.random()) * f) * (.5 + .5 * rng.random()))
    return o
def stamp(f=1.0):
    stick = np.pad(bp(noise(.08), 1500, 5000) * env(tt(.08), .01, 40) * .25, (int(.12 * SR), 0))
    return S(thump(140 * f, 55 * f, .3, 30, 14), click(.5 * f, .03, 400, 3000) * .6, stick)
def count(d):
    """数字往上跳：翻页计数器的细嗒嗒"""
    o = blank(d + .1); n = 13
    for i in range(n):
        u = i / (n - 1); place(o, d * (1 - (1 - u) ** 2), S(modal([1800, 2700], [110, 160], [1, .4], .03) * .5, click(1, .012, 2000, 7000) * .3))
    return o

# ---------------- 镜头 ----------------
def pan(d, f=1.0):
    """镜头在板上横移：低的气流掠过"""
    t = tt(d); u = t / d; return bp(noise(d), 180 * f, 900 * f) * np.sin(np.pi * u) ** 2 * .7
def push(d, f=1.0):
    t = tt(d); u = t / d
    return bp(noise(d), 300 * f, 2000 * f) * np.sin(np.pi * u) ** 1.5 * .5 + np.sin(ph(70 + 50 * u)) * np.sin(np.pi * u) * .25
def zoomout(d):
    """拉远看整块板：越来越宽的风声，最后一点房间回声"""
    t = tt(d); u = t / d; x = np.zeros(len(t)); n = noise(d); B = 2048
    for i in range(0, len(t), B):
        k = i / len(t); s = bp(n[max(0, i - 2048):i + B], 900 - 600 * k, 3000 - 1800 * k)[-min(B, len(t) - i):]; x[i:i + len(s)] = s
    return x * np.sin(np.pi * u) ** 1.2 * .7

# ---------------- 果酱罐 ----------------
def glass():
    """玻璃罐放到板上：玻璃的叮 + 闷响"""
    return S(modal([2350, 3870, 5900], [18, 26, 40], [1, .5, .25], .6) * .35, thump(180, 90, .1, 40, 30) * .5)
def jarflip(d):
    """罐子倒过来：盖子拧一下的咔咔 + 果酱在里面晃 + 落定的玻璃声"""
    o = blank(d + .7)
    for i in range(5): place(o, i * .05, click(.8, .015, 1500, 6000) * .5)
    t = tt(d); slosh = lp(noise(d), 500) * np.sin(np.pi * t / d) * (1 + .5 * np.sin(2 * np.pi * 6 * t)) * .5
    place(o, .1, slosh); place(o, d - .05, glass()); return o
def burst():
    """重拍：纸屑炸开——低频一记 + 一大片纸片翻飞的沙沙往外散"""
    d = 1.3; t = tt(d)
    boom = thump(110, 38, .7, 18, 5) * 1.0
    flut = crackles(d, 260, 1500, 9000)[:len(t)] * np.exp(-t * 2.6) * .6
    air = bp(noise(d), 500, 4000) * np.exp(-t * 5) * .5
    return S(boom, flut, air)
def puff(f=1.0):
    """拍点小泵：一小撮纸屑扑出来"""
    d = .35; t = tt(d)
    return S(thump(150 * f, 80 * f, .12, 40, 30) * .5, crackles(d, 160, 2000, 9000)[:len(t)] * np.exp(-t * 9) * .6)
def end():
    """结尾：一声很轻的快门，像把这张照片收起来"""
    return S(click(.8, .03, 900, 6000) * .6, thump(260, 140, .05, 60, 50) * .3)

# ---------------- 环境底 ----------------
def bed(d, k):
    t = tt(d); r = np.random.default_rng(90 + k); x = np.zeros(len(t))
    if k == 0:   # 安静的房间：低的房间声 + 墙上挂钟 + 偶尔窗外远处
        x += lp(noise(d), 600) * .05 + np.sin(2 * np.pi * 60 * t) * .004
        for s0 in np.arange(.3, d, 1.0): place(x, s0, modal([3200, 4700], [160, 220], [1, .4], .04) * .045)
        x += bp(noise(d), 200, 700) * .02 * (.5 + .5 * np.sin(2 * np.pi * .08 * t))
    else:        # 超市：冷柜嗡 + 远处扫码嘀 + 推车 + 人声
        x += (np.sin(2 * np.pi * 50 * t) * .02 + np.sin(2 * np.pi * 150 * t) * .008) + lp(noise(d), 900) * .05
        x += bp(noise(d), 250, 1000) * .035 * (.6 + .4 * np.sin(2 * np.pi * .4 * t + 1) * np.sin(2 * np.pi * .17 * t))
        for s0 in [.8, 2.9, 4.6, 6.3]:
            if s0 < d - .3: bt = tt(.12); place(x, s0, np.sin(2 * np.pi * 2730 * bt) * att(bt, .003) * np.exp(-bt * 6) * .02)
        rt = tt(2.2); place(x, 1.6, lp(noise(2.2), 400) * np.sin(np.pi * rt / 2.2) * (1 + .4 * np.sign(np.sin(2 * np.pi * 9 * rt))) * .04)
    return x * np.minimum(1, t / .4) * np.minimum(1, (d - t) / .5)

SOUNDS = {
    'bed': lambda e: (bed(e['d'], e.get('k', 0)), .25, .15),   # 有 BGM，环境底减半
    'charge': lambda e: (charge(e['d']), .45, .2), 'shutter': lambda e: (shutter(), .9, .3), 'flipnum': lambda e: (flipnum(), .5, .2),
    'flip': lambda e: (flip(e.get('f', 1)), .6, .2), 'slide': lambda e: (slide(e['d'], e.get('f', 1)), .5, .2), 'shuffle': lambda e: (shuffle(e['d']), .6, .2),
    'sleight': lambda e: (sleight(e['d']), .6, .2), 'drop': lambda e: (drop(e.get('f', 1)), .6, .2), 'toss': lambda e: (toss(), .55, .25),
    'bubble': lambda e: (bubble(e.get('f', 1)), .5, .2), 'pin': lambda e: (pin(e.get('f', 1)), .7, .2), 'unpin': lambda e: (unpin(), .5, .2),
    'yarn': lambda e: (yarn(e['d'], e.get('f', 1)), .5, .25), 'marker': lambda e: (marker(e['d'], e.get('f', 1)), .5, .15),
    'check': lambda e: (check(), .6, .15), 'write': lambda e: (write(e['d'], e.get('f', 1)), .45, .15),
    'stamp': lambda e: (stamp(e.get('f', 1)), .9, .25), 'count': lambda e: (count(e['d']), .5, .2),
    'pan': lambda e: (pan(e['d'], e.get('f', 1)), .45, .3), 'push': lambda e: (push(e['d'], e.get('f', 1)), .5, .3), 'zoomout': lambda e: (zoomout(e['d']), .6, .5),
    'glass': lambda e: (glass(), .6, .3), 'jarflip': lambda e: (jarflip(e['d']), .7, .3), 'end': lambda e: (end(), .4, .4),
    'burst': lambda e: (burst(), .9, .3), 'puff': lambda e: (puff(e.get('f', 1)), .5, .2),
}
NOVARY = {'bed', 'charge'}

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
    f = os.path.join(tempfile.gettempdir(), 'choice_lufs.wav'); sf.write(f, x.T.astype(np.float32), SR)
    o = subprocess.run(['ffmpeg', '-v', 'info', '-nostats', '-i', f, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True, encoding='utf-8', errors='ignore').stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', o)[-1])
ceil = 10 ** (-1.2 / 20)
def soft(x): k = ceil * .8; a = np.abs(x); return np.where(a > k, np.sign(x) * (k + (ceil - k) * np.tanh((a - k) / (ceil - k))), x)
i0, i1 = int((EVF['dur'] - .4) * SR), min(N, int(EVF['dur'] * SR)); fo = np.ones(N); fo[i0:i1] = np.linspace(1, 0, i1 - i0) ** 1.5; fo[i1:] = 0
for _ in range(2):
    mix = soft(mix * 10 ** ((-16 - lufs_of(mix)) / 20))
mix = mix * fo
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'out', 'sfx.wav')
sf.write(out, mix.T.astype(np.float32), SR, subtype='PCM_24')
print('loudness ->', round(lufs_of(mix[:, :i0]), 1), 'LUFS', 'ok', out, f'{DUR:.1f}s', 'events', len(EVF['ev']))
