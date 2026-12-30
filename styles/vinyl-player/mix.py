# 音效轨：读 events.json，合成《曝光效应》的音效（唱片、快门、拍立得、翻卡、草地、闹钟……），不加 BGM
# 用法：python mix.py → out/sfx.wav
import json, os, sys, subprocess, tempfile, re
import numpy as np
from scipy.signal import lfilter, butter, fftconvolve
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
EVF = json.load(open(os.path.join(HERE, 'events.json'), encoding='utf-8'))
SR = 48000
DUR = EVF['dur'] + 0.6
N = int(SR * DUR)
DRY = np.zeros((2, N)); WET = np.zeros((2, N))
rng = np.random.default_rng(37)

def tt(d): return np.arange(int(d * SR)) / SR
def mx(*xs):
    o = np.zeros(max(len(x) for x in xs))
    for x in xs: o[:len(x)] += x
    return o
def lp(x, fc, o=2): b, a = butter(o, min(fc / (SR / 2), 0.99)); return lfilter(b, a, x)
def hp(x, fc, o=2): b, a = butter(o, fc / (SR / 2), 'high'); return lfilter(b, a, x)
def bp(x, lo, hi, o=2): b, a = butter(o, [lo / (SR / 2), min(hi / (SR / 2), 0.99)], 'band'); return lfilter(b, a, x)
def ph(f): return 2 * np.pi * np.cumsum(f) / SR
def att(t, a=0.004): return np.minimum(1, t / a)
def noise(d): return rng.standard_normal(int(d * SR))
def env(t, a, d): return att(t, a) * np.exp(-t * d)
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

# ---------------- 基础音色 ----------------
def click(d=0.004, lo=1500, hi=7000): t = tt(d * 6); return bp(noise(d * 6), lo, hi) * np.exp(-t / d)
def tone(f, d, dec=4, a=0.005, kind='sin'):
    t = tt(d); p = 2 * np.pi * f * t
    w = np.sin(p) if kind == 'sin' else (2 / np.pi) * np.arcsin(np.sin(p)) if kind == 'tri' else 2 * ((f * t) % 1) - 1
    return w * env(t, a, dec)
def bellp(f, d, parts=((1, 1, 2.5), (2.76, .4, 5), (5.4, .2, 9), (8.9, .1, 14))):
    t = tt(d); s = np.zeros(len(t))
    for r, a, dc in parts: s += a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * dc)
    return s * att(t, 0.002)
def marimba(f, d=0.6): t = tt(d); return (np.sin(2 * np.pi * f * t) * np.exp(-t * 7) + .3 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t * 25)) * att(t, 0.002)

# ---------------- 歌（耳机里漏出来的那首）：原创小旋律，C 大调，120 BPM ----------------
MEL = [0, 4, 7, 9, 7, 4, 2, 4, 5, 4, 2, 0, 2, 4, 7, 4]   # 八分音符
BASS = [0, -3, -7, -5]                                 # C A F G，每个一拍半…每小节一个
def song(v, d):
    t = tt(d); out = np.zeros(len(t)); step = 0.25
    full = v != 'thin'
    for k in range(int(d / step) + 1):
        st = k * step; f = 523.25 * 2 ** (MEL[k % 16] / 12)
        n = tone(f, .45, dec=5, a=.01, kind='tri' if full else 'sin') * (.5 if full else .42)
        if full: n = mx(n, tone(f * 2, .3, dec=9) * .12)
        i = int(st * SR); out[i:i + len(n)] += n[: len(out) - i]
        if full and k % 2 == 0:   # 鼓：底鼓 + 轻踩镲
            kt = tt(.25); kick = np.sin(ph(60 + 90 * np.exp(-kt * 30))) * np.exp(-kt * 14) * .55
            out[i:i + len(kick)] += kick[: len(out) - i]
        if full and k % 2 == 1:
            hat = hp(noise(.05), 7000) * np.exp(-tt(.05) * 70) * .18
            out[i:i + len(hat)] += hat[: len(out) - i]
        if full and k % 4 == 0:
            bf = 130.8 * 2 ** (BASS[(k // 4) % 4] / 12); b = tone(bf, .9, dec=2.5, a=.01) * .4
            out[i:i + len(b)] += b[: len(out) - i]
    out = bp(out, 180, 5000 if full else 2600)   # 耳机漏音的那种窄
    if v == 'tired':   # 磁带慢下来、往下掉音
        r = np.linspace(1.0, 0.72, len(out)) ** 1.6
        pos = np.cumsum(r); pos = pos[pos < len(out) - 1]
        out = np.interp(pos, np.arange(len(out)), out); out = lp(out, 2200)
        out *= np.linspace(1, .55, len(out))
    return fade(out, .02, .25)

# ---------------- 各场景音效 ----------------
def vinylbed(d):
    t = tt(d); s = hp(noise(d), 3500) * .012 + lp(noise(d), 90) * .05
    for _ in range(int(d * 14)):
        i = rng.integers(0, len(t) - 400); c = click(.0008 + rng.random() * .0012, 1000, 9000) * (.05 + rng.random() * .12)
        s[i:i + len(c)] += c
    return fade(s, .3, .4)
def needle(): return mx(lp(noise(.12), 220) * np.exp(-tt(.12) * 30) * .8, click(.003, 2000, 8000) * .5)
def splitflap(f=1.0): c1 = click(.002, 1500, 6000); c2 = np.concatenate([np.zeros(int(.018 * SR)), click(.0015, 2500, 8000) * .6]); return mx(c1, c2, tone(900 * f, .05, dec=80) * .2)
def rewind():
    t = tt(.11); f = 2200 + 3000 * t / .11
    return (np.sin(ph(f)) * .25 + bp(noise(.11), 2000, 7000) * .5) * np.sin(np.pi * t / .11)
def shutter():
    a = click(.003, 1200, 8000); b = np.concatenate([np.zeros(int(.07 * SR)), click(.004, 800, 5000) * .8])
    w = np.concatenate([np.zeros(int(.09 * SR)), bp(noise(.18), 600, 2500) * np.sin(np.pi * tt(.18) / .18) * .25])
    return mx(a, b, w)
def spin(d):
    t = tt(d); s = np.zeros(len(t)); x = 0.0
    while x < d - .01:
        c = click(.0012, 1800, 7000) * .5; i = int(x * SR); s[i:i + len(c)] += c[: len(s) - i]
        x += 1 / lerp(18, 45, min(1, x / d))
    return s
def lerp(a, b, p): return a + (b - a) * p
def yawn():
    d = .95; t = tt(d); f0 = 210 - 70 * t / d + 4 * np.sin(2 * np.pi * 5 * t)
    src = (2 * ((np.cumsum(f0) / SR) % 1) - 1) * .5 + noise(d) * .3
    fc = 500 + 500 * np.sin(np.pi * np.minimum(1, t / .6))
    s = np.zeros(len(t)); blk = 960
    for k in range(0, len(t), blk): s[k:k + blk] = bp(src[k:k + blk + 200], fc[k] * .7, fc[k] * 1.6)[:len(s[k:k + blk])]
    return lp(s, 2500) * np.sin(np.pi * t / d) ** .7 * .8
def unplug(): return mx(click(.003, 1500, 6000), lp(noise(.08), 300) * np.exp(-tt(.08) * 40) * .6)
def needleup(): return mx(bp(noise(.15), 1500, 6000) * np.exp(-tt(.15) * 25) * .3, np.concatenate([np.zeros(int(.12 * SR)), click(.003) * .5]))
def thought(): return mx(*[np.concatenate([np.zeros(int(i * .09 * SR)), bellp(700 * 1.26 ** i, 1.0) * .25]) for i in range(3)])
def snore(f=1.0):
    d = 1.0; t = tt(d); buzz = .5 + .5 * np.sin(2 * np.pi * 28 * f * t)
    return lp(noise(d), 500) * buzz * np.sin(np.pi * t / d) ** 2 * .6
def roomtone(d): return fade(lp(noise(d), 350) * .05, .2, .3)
def polaroid():
    d = .45; t = tt(d); m = 2 * ((ph(np.full(len(t), 170)) / (2 * np.pi)) % 1) - 1
    return bp(m * (.6 + .4 * np.sin(2 * np.pi * 30 * t)) + noise(d) * .3, 300, 3000) * np.sin(np.pi * t / d) ** .5 * .5
def paperland(): return mx(lp(noise(.08), 3000) * np.exp(-tt(.08) * 50) * .6, lp(noise(.1), 150) * np.exp(-tt(.1) * 30) * .7)
def yes(): return mx(marimba(660), np.concatenate([np.zeros(int(.1 * SR)), marimba(880)]))
def huh():
    d = .45; t = tt(d); f = 950 - 450 * (t / d) ** 1.3 + 12 * np.sin(2 * np.pi * 9 * t)
    return np.sin(ph(f)) * np.sin(np.pi * t / d) ** .6 * .4
def paperflip():
    d = .28; t = tt(d); s = np.zeros(len(t)); blk = 960; x = noise(d + .01)
    for k in range(0, len(t), blk):
        fc = 900 + 3500 * k / len(t); s[k:k + blk] = bp(x[k:k + blk + 100], fc, fc * 2)[:len(s[k:k + blk])]
    return s * np.sin(np.pi * t / d) * .7
def glassslide():
    d = .55; t = tt(d); f = 1300 + 120 * np.sin(2 * np.pi * 7 * t) + 300 * t
    return (np.sin(ph(f)) * .15 + bp(noise(d), 2000, 6000) * .2) * np.sin(np.pi * t / d)
def clink(): return bellp(2400, 1.2, ((1, 1, 4), (2.32, .5, 7), (3.6, .3, 11)))
def bead(f=1.0): return mx(tone(1700 * f, .04, dec=120), click(.0015, 2500, 8000) * .4)
def paperslide():
    d = .45; t = tt(d); return bp(noise(d), 700, 3200) * np.sin(np.pi * t / d) ** 1.2 * .5
def labhum(d):
    t = tt(d); s = sum(np.sin(2 * np.pi * 120 * k * t) / k ** 1.5 for k in range(1, 6)) * .03 + hp(noise(d), 5000) * .006
    return fade(s, .3, .3)
def stamp(): return mx(np.sin(ph(70 + 60 * np.exp(-tt(.4) * 20))) * np.exp(-tt(.4) * 9), lp(noise(.06), 2000) * np.exp(-tt(.06) * 50) * .6)
def suck(): d = .35; t = tt(d); return bp(noise(d), 800, 5000) * (t / d) ** 2 * .5
def cardflip(f=1.0): return mx(click(.004, 1500, 6000), bp(noise(.06), 2000 * f, 6000) * np.exp(-tt(.06) * 60) * .4)
def flick(f=1.0): return bp(noise(.03), 2500 * f, 7500) * np.exp(-tt(.03) * 140) * .9
def shuffle():
    s = np.zeros(int(.5 * SR))
    for i in range(14):
        c = flick(.8 + rng.random() * .4) * (.5 + rng.random() * .4); j = int((i * .028 + rng.random() * .01) * SR); s[j:j + len(c)] += c[: len(s) - j]
    return s
def knock(): k = lambda: mx(lp(noise(.05), 900) * np.exp(-tt(.05) * 60), tone(420, .08, dec=50) * .5); return mx(k(), np.concatenate([np.zeros(int(.12 * SR)), k() * .8]))
def kalimba(f=1.0): t = tt(1.2); fr = 523.25 * f; return (np.sin(2 * np.pi * fr * t) * np.exp(-t * 3) + .25 * np.sin(2 * np.pi * fr * 5.4 * t) * np.exp(-t * 12)) * att(t, .002)
def sparkle(): return mx(*[np.concatenate([np.zeros(int(i * .06 * SR)), bellp(1568 * 2 ** (s / 12), .9) * .3]) for i, s in enumerate([0, 4, 7, 12])])
def breeze(d):
    t = tt(d); x = noise(d); s = np.zeros(len(t)); blk = 2400
    for k in range(0, len(t), blk):
        fc = 450 + 300 * np.sin(2 * np.pi * .35 * k / SR) + 150 * np.sin(2 * np.pi * .9 * k / SR); s[k:k + blk] = lp(x[k:k + blk + 200], fc)[:len(s[k:k + blk])]
    return fade(s * .12, .4, .5)
def grass():
    d = .16; s = np.zeros(int(d * SR))
    for _ in range(18):
        c = bp(noise(.01), 2000, 8000) * np.exp(-tt(.01) * 300) * rng.random(); j = int(rng.random() * (d - .012) * SR); s[j:j + len(c)] += c
    return s * .8 + lp(noise(d), 250) * np.exp(-tt(d) * 30) * .3
def stumble(): return mx(bp(noise(.25), 1500, 6000) * np.exp(-tt(.25) * 12) * .5, grass())
def trample():
    d = .6; s = np.zeros(int(d * SR))
    for _ in range(90):
        c = bp(noise(.01), 1800, 8000) * np.exp(-tt(.01) * 300) * rng.random(); j = int(rng.random() * (d - .012) * SR); s[j:j + len(c)] += c
    return s * np.sin(np.pi * tt(d) / d) * .7
def patter(): return mx(lp(noise(.03), 1400) * np.exp(-tt(.03) * 120), click(.0012, 2500, 7000) * .3)
def woodbell(): return mx(tone(800, .08, dec=60) * .6, bellp(880, 1.4) * .35)
def warm():
    t = tt(1.8); s = sum(np.sin(2 * np.pi * 261.6 * 2 ** (k / 12) * t) for k in (0, 4, 7, 11)) / 4
    return s * np.minimum(1, t / .12) * np.exp(-t * 1.6) * .8
def thud(): return mx(np.sin(ph(55 + 50 * np.exp(-tt(.35) * 25))) * np.exp(-tt(.35) * 10), bp(noise(.2), 2000, 6000) * np.exp(-tt(.2) * 20) * .25)
def alarm(d, f=1.0):
    t = tt(d); hits = (np.sin(2 * np.pi * 22 * t) > 0).astype(float)
    hits = lp(hits, 300) * np.exp(-((t * 22) % 1) * 3)
    b = (np.sin(2 * np.pi * 2350 * f * t) + .6 * np.sin(2 * np.pi * 3170 * f * t) + .4 * np.sin(2 * np.pi * 4890 * f * t)) * hits
    drive = 1 + (f - 1) * 40
    return fade(np.tanh(b * drive) / np.tanh(drive) * .5, .005, .03)
def grumble():
    d = .45; t = tt(d); src = 2 * ((ph(np.full(len(t), 120) - 30 * t / d) / (2 * np.pi)) % 1) - 1
    return bp(src, 250, 900) * np.sin(np.pi * t / d) * .6
def swoosh():
    d = .5; t = tt(d); x = noise(d); s = np.zeros(len(t)); blk = 960
    for k in range(0, len(t), blk):
        fc = 4000 - 3000 * k / len(t); s[k:k + blk] = bp(x[k:k + blk + 100], fc * .6, fc)[:len(s[k:k + blk])]
    return s * np.sin(np.pi * t / d) * .5

SOUNDS = {
    'vinylbed': lambda e: (vinylbed(e['d']), 1.0, .1), 'needle': lambda e: (needle(), .8, .2),
    'song': lambda e: (song(e['v'], e['d']), .55, .25), 'splitflap': lambda e: (splitflap(e.get('f', 1)), .7, .15),
    'rewind': lambda e: (rewind(), .6, .1), 'shutter': lambda e: (shutter(), .9, .25), 'spin': lambda e: (spin(e['d']), .7, .1),
    'yawn': lambda e: (yawn(), .8, .3), 'unplug': lambda e: (unplug(), .8, .2), 'needleup': lambda e: (needleup(), .7, .2),
    'thought': lambda e: (thought(), .7, .5), 'snore': lambda e: (snore(e.get('f', 1)), .8, .2), 'roomtone': lambda e: (roomtone(e['d']), 1, .1),
    'polaroid': lambda e: (polaroid(), .8, .2), 'paperland': lambda e: (paperland(), .8, .2), 'yes': lambda e: (yes(), .6, .35),
    'huh': lambda e: (huh(), .6, .3), 'paperflip': lambda e: (paperflip(), .8, .2), 'glassslide': lambda e: (glassslide(), .6, .3),
    'clink': lambda e: (clink(), .5, .4), 'bead': lambda e: (bead(e.get('f', 1)), .5, .2), 'paperslide': lambda e: (paperslide(), .7, .2),
    'labhum': lambda e: (labhum(e['d']), 1, .1), 'stamp': lambda e: (stamp(), .9, .3), 'suck': lambda e: (suck(), .6, .2),
    'cardflip': lambda e: (cardflip(e.get('f', 1)), .8, .2), 'flick': lambda e: (flick(e.get('f', 1)), .95, .15), 'shuffle': lambda e: (shuffle(), .7, .2),
    'knock': lambda e: (knock(), .7, .25), 'kalimba': lambda e: (kalimba(e.get('f', 1)), .42, .4), 'sparkle': lambda e: (sparkle(), .6, .45),
    'breeze': lambda e: (breeze(e['d']), 1, .1), 'grass': lambda e: (grass(), .7, .15), 'stumble': lambda e: (stumble(), .7, .2),
    'trample': lambda e: (trample(), .8, .2), 'patter': lambda e: (patter(), .6, .15), 'woodbell': lambda e: (woodbell(), .7, .4),
    'warm': lambda e: (warm(), .6, .45), 'thud': lambda e: (thud(), .9, .25), 'alarm': lambda e: (alarm(e['d'], e.get('f', 1)), .7, .2),
    'grumble': lambda e: (grumble(), .7, .2), 'swoosh': lambda e: (swoosh(), .7, .2),
}
NOVARY = {'song', 'vinylbed', 'roomtone', 'labhum', 'breeze', 'kalimba', 'alarm', 'warm', 'sparkle', 'yes'}

unknown = set()
for e in EVF['ev']:
    fn = SOUNDS.get(e['s'])
    if not fn: unknown.add(e['s']); continue
    sig, g, wet = fn(e)
    v = e.get('vary', 0.0 if e['s'] in NOVARY else 0.06)
    if v > 0:   # 每次触发随机变调一点
        r = 1 + (rng.random() * 2 - 1) * v
        sig = np.interp(np.arange(0, len(sig) - 1, r), np.arange(len(sig)), sig)
    add(sig, e['t'], g * e.get('g', 1.0), e.get('pan', 0.0), wet)
if unknown: print('未映射的事件:', unknown)

ir_t = tt(1.8); ir = rng.standard_normal((2, len(ir_t))) * np.exp(-ir_t * 3.2)
ir = np.stack([lp(ir[0], 6000), lp(ir[1], 6000)]) * 0.06
mix = DRY + np.stack([fftconvolve(WET[c], ir[c])[:N] for c in range(2)])
mix = np.tanh(mix / np.abs(mix).max() * 1.1) / np.tanh(1.1) * 10 ** (-3 / 20)
def lufs_of(x):
    f = os.path.join(tempfile.gettempdir(), 'exposure_lufs.wav'); sf.write(f, x.T.astype(np.float32), SR)
    o = subprocess.run(['ffmpeg', '-v', 'info', '-nostats', '-i', f, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True, encoding='utf-8', errors='ignore').stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', o)[-1])
ceil = 10 ** (-1.2 / 20)
def soft(x): k = ceil * .8; a = np.abs(x); return np.where(a > k, np.sign(x) * (k + (ceil - k) * np.tanh((a - k) / (ceil - k))), x)
for _ in range(2):
    l0 = lufs_of(mix); mix = soft(mix * 10 ** ((-17 - l0) / 20))
print('loudness', round(l0, 1), '->', round(lufs_of(mix), 1), 'LUFS')
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'out', 'sfx.wav')
sf.write(out, mix.T.astype(np.float32), SR, subtype='PCM_24')
print('ok', out, f'{DUR:.1f}s', 'events', len(EVF['ev']))
