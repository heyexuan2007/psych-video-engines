# 音效轨：读 events.json，合成《撞衫 4 次》的音效（十字绣：针扎布、拉线、缝纫机、拆线、布标、剪刀、纽扣），不加 BGM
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

# ---------------- 针和布 ----------------
def pierce(f=1.0):
    """针穿过绷紧的布：一声小“噗” + 布面像鼓皮一样轻轻的低音 + 线跟着穿过去的短“嘶”"""
    pop = bp(noise(.03), 1800 * f, 6000 * f) * env(tt(.03), .0008, 160) * .8
    drum = thump(220 * f, 150 * f, .09, 50, 38) * .45
    t = tt(.12); hiss = bp(noise(.12), 3500 * f, 9000) * np.sin(np.pi * t / .12) ** 2 * .18
    return S(pop, drum, np.pad(hiss, (int(.03 * SR), 0)))
def stitchrun(d, f=1.0):
    """一串快速的十字针：噗噗噗 + 拉线"""
    o = blank(d + .2); n = max(3, int(d * 16))
    for i in range(n): place(o, d * i / n + rng.random() * .01, pierce(f * (.9 + .2 * rng.random())) * (.5 + .5 * rng.random()))
    return o
def zip_(d, f=1.0):
    """长线从布里拉过去：纤维摩擦的沙沙，越拉越快、越来越高"""
    t = tt(d); u = t / d
    x = np.zeros(len(t)); n = noise(d); B = 1024
    for i in range(0, len(t), B):
        k = i / len(t); lo = (1400 + 1800 * k) * f; s = bp(n[max(0, i - 1024):i + B], lo, lo * 2.6)[-min(B, len(t) - i):]; x[i:i + len(s)] = s
    am = .55 + .45 * np.abs(np.sin(2 * np.pi * (9 + 14 * u) * t))
    return x * am * np.sin(np.pi * u) ** .5 * .6
def twang(f=1.0):
    """绷紧的线被拨一下"""
    t = tt(.9); x = np.zeros(len(t))
    for h, g in [(1, 1), (2, .45), (3, .22), (4, .12)]: x += np.sin(ph(np.full(len(t), 196 * f * h)) + 0) * g * np.exp(-t * (5 + h * 3))
    return x * att(t, .002) * (1 + .1 * np.sin(2 * np.pi * 5 * t)) * .6
def tremble(d):
    """红线在颤：很轻的低频嗡嗡，带一点拍频"""
    t = tt(d); return (np.sin(ph(np.full(len(t), 98))) * .5 + np.sin(ph(np.full(len(t), 101.5))) * .5) * np.sin(np.pi * t / d) * .25
def machine(d, f=1.0):
    """缝纫机：马达呜呜 + 针杆每秒 18 下的哒哒"""
    t = tt(d); u = t / d
    ramp = np.minimum(1, t / .25) * np.minimum(1, (d - t) / .2)
    motor = (np.sin(ph(np.full(len(t), 120 * f))) * .4 + np.sin(ph(np.full(len(t), 240 * f))) * .2 + bp(noise(d), 300, 1500) * .35) * ramp
    o = blank(d + .1)
    rate = 18 * f; k = 0
    while k / rate < d - .02:
        place(o, k / rate, S(click(1.1, .015, 1500, 7000) * .7, thump(320, 200, .03, 80, 90) * .4) * ramp[min(len(ramp) - 1, int(k / rate * SR))]); k += 1
    place(o, 0, motor * .5)
    return o
def unpick(d):
    """拆线：一针一针被挑开——短促的“嘶啦”，越拆越快"""
    o = blank(d + .2); tc = 0; i = 0
    while tc < d:
        dd = .06 + rng.random() * .05; t = tt(dd)
        place(o, tc, S(bp(noise(dd), 1200, 5000) * np.sin(np.pi * t / dd) ** .7 * (.5 + .5 * rng.random()), click(.9, .012, 2000, 8000) * .3))
        i += 1; tc += max(.035, .12 - i * .004)
    return o
def tag(f=1.0):
    """布标“啪”地落在布上：两层布的软拍 + 一点缎面的沙"""
    return S(thump(170 * f, 90 * f, .14, 40, 26) * .7, bp(noise(.07), 600 * f, 3500 * f) * env(tt(.07), .002, 55) * .6)
def snip():
    """剪刀咔嚓剪线"""
    o = blank(.35)
    place(o, 0, modal([2900, 4400, 6100], [60, 90, 120], [.7, .4, .25], .1) * .6)
    place(o, .07, S(click(1.2, .02, 2500, 10000), modal([3300, 5200], [90, 140], [.8, .4], .08) * .7))
    return o
def button():
    """结尾：一颗纽扣落在布上，弹两下"""
    o = blank(.6)
    for k, (dt, g) in enumerate([(0, 1), (.13, .45), (.21, .2)]): place(o, dt, S(modal([2100, 3500, 5400], [70, 90, 130], [1, .45, .2], .1) * g, thump(400, 260, .04, 60, 70) * g * .4))
    return o
def hoop():
    """开场：木绷子扣上、螺丝拧紧的两声木头响 + 布绷紧"""
    o = blank(.8)
    place(o, 0, S(modal([520, 1310, 2240], [22, 40, 60], [1, .5, .25], .4) * .7, thump(200, 110, .08, 40, 40) * .5))
    place(o, .2, S(*[np.pad(click(.8, .01, 1500, 6000) * .4, (int(k * .03 * SR), 0)) for k in range(4)]))
    t = tt(.3); place(o, .35, np.sin(ph(140 + 160 * t / .3)) * np.sin(np.pi * t / .3) * .2)
    return o

# ---------------- 重拍 ----------------
def riser(d, f=1.0):
    """砸下前：吸气似的上扬"""
    t = tt(d); u = t / d; return bp(noise(d), 800 * f, 6000 * f) * u ** 2 * .6 + np.sin(ph(200 * f + 500 * f * u ** 2)) * u ** 2 * .15
def boom(f=1.0):
    """重拍：低音一记 + 线被崩断的一串高音弦 + 布片线头翻飞"""
    d = 1.5; t = tt(d)
    low = thump(105 * f, 36 * f, 1.0, 16, 4.5)
    snaps = blank(d)
    for k in range(7): place(snaps, k * .018 + rng.random() * .01, twang(f * (1.6 + rng.random() * 1.6))[:int(.5 * SR)] * .35)
    flut = crackles(d, 220, 1500, 9000)[:len(t)] * np.exp(-t * 2.4) * .55
    air = bp(noise(d), 400, 3500) * np.exp(-t * 4.5) * .5
    return S(low * 1.1, snaps, flut, air)
def pump(f=1.0):
    """拍点小泵：心跳似的一下 + 几粒线头"""
    d = .4; t = tt(d)
    return S(thump(95 * f, 55 * f, .25, 25, 12) * .8, crackles(d, 120, 2000, 8000)[:len(t)] * np.exp(-t * 10) * .45)
def ping(f=1.0):
    """一格变红：清脆的小铃（绣花针碰到瓷盘）"""
    return modal([1760 * f, 2640 * f, 4180 * f], [9, 14, 22], [1, .45, .2], 1.0) * .5
def plucks(d):
    """253 根线一根根拉上：越来越密的轻拨弦（五声音阶，随机音高）"""
    o = blank(d + 1.0); scale = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880]
    n = 46
    for i in range(n):
        u = (i / n) ** 1.6; f = scale[rng.integers(len(scale))]
        t = tt(.6); s = (np.sin(ph(np.full(len(t), f))) + .3 * np.sin(ph(np.full(len(t), f * 2)))) * np.exp(-t * 7) * att(t, .002)
        place(o, u * d, s * (.25 + .35 * rng.random()))
    return o
def sparkle():
    """神奇程度冲顶：一串上行的亮铃"""
    o = blank(1.4)
    for k, f in enumerate([1568, 1976, 2349, 3136, 3951]): place(o, k * .045, modal([f, f * 2.01], [6, 10], [1, .3], 1.1) * (.6 - k * .06))
    return o

# ---------------- 镜头 ----------------
def whoosh(d, f=1.0):
    """镜头横扫：一块布被甩开的风声"""
    t = tt(d); u = t / d
    return bp(noise(d), 250 * f, 1800 * f) * np.sin(np.pi * u) ** 2 * .7 + bp(noise(d), 1500, 4000) * np.sin(np.pi * u) ** 6 * .2
def zoomout(d):
    t = tt(d); u = t / d; x = np.zeros(len(t)); n = noise(d); B = 2048
    for i in range(0, len(t), B):
        k = i / len(t); s = bp(n[max(0, i - 2048):i + B], 900 - 600 * k, 3000 - 1800 * k)[-min(B, len(t) - i):]; x[i:i + len(s)] = s
    return x * np.sin(np.pi * u) ** 1.2 * .7

# ---------------- 环境底 ----------------
def bed(d, k):
    t = tt(d); r = np.random.default_rng(90 + k); x = np.zeros(len(t))
    if k == 0:   # 安静的裁缝间：低的房间声 + 远处偶尔一段缝纫机 + 剪刀放下
        x += lp(noise(d), 500) * .045 + np.sin(2 * np.pi * 50 * t) * .003
        for s0 in [6.5, 21.0, 33.5]:
            if s0 < d - 2: place(x, s0, lp(machine(1.4, .8), 1200) * .06)
    else:        # 教室：远处的说话嗡嗡 + 翻书 + 椅子
        x += bp(noise(d), 250, 1100) * .05 * (.6 + .4 * np.sin(2 * np.pi * .3 * t + 1) * np.sin(2 * np.pi * .13 * t))
        for s0 in [1.2, 4.4, 7.9]:
            if s0 < d - .5: place(x, s0, bp(noise(.25), 1500, 5000) * np.sin(np.pi * tt(.25) / .25) * .05)
        place(x, 3.0, lp(noise(.4), 300) * np.sin(np.pi * tt(.4) / .4) * .06)
    return x * np.minimum(1, t / .5) * np.minimum(1, (d - t) / .6)

SOUNDS = {
    'bed': lambda e: (bed(e['d'], e.get('k', 0)), .25, .15),
    'hoop': lambda e: (hoop(), .7, .2), 'pierce': lambda e: (pierce(e.get('f', 1)), .45, .15), 'stitchrun': lambda e: (stitchrun(e['d'], e.get('f', 1)), .55, .15),
    'zip': lambda e: (zip_(e['d'], e.get('f', 1)), .5, .2), 'twang': lambda e: (twang(e.get('f', 1)), .6, .3), 'tremble': lambda e: (tremble(e['d']), .3, .2),
    'machine': lambda e: (machine(e['d'], e.get('f', 1)), .6, .2), 'unpick': lambda e: (unpick(e['d']), .55, .15), 'tag': lambda e: (tag(e.get('f', 1)), .5, .2),
    'snip': lambda e: (snip(), .55, .2), 'button': lambda e: (button(), .55, .35), 'riser': lambda e: (riser(e['d'], e.get('f', 1)), .5, .3),
    'boom': lambda e: (boom(e.get('f', 1)), 1.0, .3), 'pump': lambda e: (pump(e.get('f', 1)), .5, .2), 'ping': lambda e: (ping(e.get('f', 1)), .5, .35),
    'plucks': lambda e: (plucks(e['d']), .55, .4), 'sparkle': lambda e: (sparkle(), .7, .4),
    'whoosh': lambda e: (whoosh(e['d'], e.get('f', 1)), .5, .3), 'zoomout': lambda e: (zoomout(e['d']), .6, .5),
}
NOVARY = {'bed', 'plucks', 'machine'}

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
    f = os.path.join(tempfile.gettempdir(), 'coincide_lufs.wav'); sf.write(f, x.T.astype(np.float32), SR)
    o = subprocess.run(['ffmpeg', '-v', 'info', '-nostats', '-i', f, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True, encoding='utf-8', errors='ignore').stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', o)[-1])
ceil = 10 ** (-1.2 / 20)
def soft(x): k = ceil * .8; a = np.abs(x); return np.where(a > k, np.sign(x) * (k + (ceil - k) * np.tanh((a - k) / (ceil - k))), x)
i0, i1 = int((EVF['dur'] - .5) * SR), min(N, int(EVF['dur'] * SR)); fo = np.ones(N); fo[i0:i1] = np.linspace(1, 0, i1 - i0) ** 1.5; fo[i1:] = 0
for _ in range(2):
    mix = soft(mix * 10 ** ((-16 - lufs_of(mix)) / 20))
mix = mix * fo
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'out', 'sfx.wav')
sf.write(out, mix.T.astype(np.float32), SR, subtype='PCM_24')
print('loudness ->', round(lufs_of(mix[:, :i0]), 1), 'LUFS', 'ok', out, f'{DUR:.1f}s', 'events', len(EVF['ev']))
