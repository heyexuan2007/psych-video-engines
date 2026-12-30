# 音效轨：读 events.json，合成《蔡格尼克效应》的音效（雨夜、镇流器嗡嗡、继电器、启辉、短路、碎玻璃……），不加 BGM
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
rng = np.random.default_rng(1927)

def tt(d): return np.arange(int(d * SR)) / SR
def mx(*xs):
    o = np.zeros(max(len(x) for x in xs))
    for x in xs: o[:len(x)] += x
    return o
def at_(x, d, sig):   # 把 sig 放到 x 的 d 秒处
    i = int(d * SR); n = min(len(sig), len(x) - i)
    if n > 0: x[i:i + n] += sig[:n]
    return x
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
def norm(x, g=1.0): m = np.abs(x).max(); return x / m * g if m > 0 else x

def add(sig, at, gain=1.0, pan=0.0, wet=0.3):
    i = int(at * SR)
    if i >= N or i < 0: return
    sig = sig[: N - i] * gain
    l = np.cos((pan + 1) * np.pi / 4) * 1.414; r = np.sin((pan + 1) * np.pi / 4) * 1.414
    DRY[0, i:i + len(sig)] += sig * l * (1 - wet * .5); DRY[1, i:i + len(sig)] += sig * r * (1 - wet * .5)
    WET[0, i:i + len(sig)] += sig * l * wet; WET[1, i:i + len(sig)] += sig * r * wet

# ---------------- 基础 ----------------
def click(d=0.004, lo=1500, hi=7000): t = tt(d * 6); return bp(noise(d * 6), lo, hi) * np.exp(-t / d)
def tone(f, d, dec=4, a=0.005): t = tt(d); return np.sin(2 * np.pi * f * t) * env(t, a, dec)
def bellp(f, d, parts=((1, 1, 2.2), (2.76, .35, 5), (5.4, .15, 9), (8.9, .07, 14))):
    t = tt(d); s = np.zeros(len(t))
    for r, a, dc in parts: s += a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * dc)
    return s * att(t, 0.002)
def thump(f0=120, f1=45, d=.35, k=24): t = tt(d); return np.sin(ph(f1 + (f0 - f1) * np.exp(-t * k))) * np.exp(-t * 9)
def ballast(d, f=100, fizz=.25, seed_wob=0):
    """镇流器：100Hz 嗡 + 谐波 + 高频的滋滋声（跟着 100Hz 起伏）"""
    t = tt(d); base = np.abs(np.sin(2 * np.pi * f / 2 * t))   # 全波整流的那种嗡
    h = (base - base.mean()) * .6 + .25 * np.sin(2 * np.pi * f * 2 * t) + .12 * np.sin(2 * np.pi * f * 3 * t)
    fz = bp(noise(d), 3500, 9000) * (.5 + .5 * np.sin(2 * np.pi * f * t)) * fizz
    return lp(h, 1200) + fz
def flicker_env(d, rate=30, low=.25, p_drop=.1, seed=1):
    r = np.random.default_rng(seed); n = int(d * rate) + 1
    steps = np.where(r.random(n) < p_drop, low, .75 + .25 * r.random(n))
    e = np.repeat(steps, int(SR / rate))[:int(d * SR)]
    return lp(e, 120)

# ---------------- 环境 ----------------
def rainbed(d):
    t = tt(d); x = bp(noise(d), 700, 9000) * .55 + lp(noise(d), 260) * .5
    x *= 1 + .15 * lp(noise(d), 1.5) / .3
    for _ in range(int(d * 26)):   # 落在水洼里的雨点
        j = rng.random() * (d - .05); c = bp(noise(.03), 1800 + rng.random() * 3000, 9000) * np.exp(-tt(.03) * (120 + rng.random() * 100)) * (.3 + rng.random() * .7)
        at_(x, j, c)
    rev = next((e['t'] for e in EVF['ev'] if e['s'] == 'reveal'), d)
    duck = np.ones(len(t)); duck *= 1 - .45 * np.clip((t - rev) / 1.2, 0, 1)   # 睡着后雨小一点
    return fade(x * duck * .1, .4, .6)
def cityhum(d):
    t = tt(d); x = lp(noise(d), 110) * 1.2
    for c0 in (4.5, 16.0, 27.5, 34.0):   # 远处开过去的车
        if c0 < d:
            cd = 4.0; ct = tt(cd); car = bp(noise(cd), 250, 1400) * np.sin(np.pi * ct / cd) ** 2 * .5
            at_(x, c0, car)
    return fade(x * .4, .5, .8)
def neonhum(d): return fade(ballast(d) * .5, .25, .35)
def gapbuzz(d):
    h = ballast(d, 100, .5) * flicker_env(d, 30, .15, .14, seed=int(rng.random() * 999))
    cr = np.zeros(int(d * SR))
    for _ in range(int(d * 22)):   # 缺口那头噼啪
        j = rng.random() * (d - .02); at_(cr, j, click(.0015 + rng.random() * .002, 2000, 9000) * (.5 + rng.random()))
    return fade(h * .7 + cr * .8, .03, .08)
def transformer(d):
    t = tt(d); x = ballast(d, 100, .35) + .6 * np.sin(2 * np.pi * 50 * t)
    return fade(x * np.minimum(1, t / .25) * (1 - .3 * np.clip((t - d + .8) / .8, 0, 1)) * .5, .02, .4)
def clockbuzz(d): t = tt(d); return fade((.5 * np.sin(2 * np.pi * 120 * t) + .08 * np.sin(2 * np.pi * 3150 * t) * (1 + np.sin(2 * np.pi * 7 * t)) / 2) * .35, .3, .5)

# ---------------- 灯和开关 ----------------
def relay(): return mx(click(.002, 1200, 7000), np.pad(click(.002, 900, 5000) * .7, (int(.012 * SR), 0)), thump(220, 120, .08, 40) * .4)
def flip(f=1.0): return mx(relay() * .7, tone(2400 * f, .04, 60) * .2)
def tick(f=1.0): return mx(click(.0015, 2500, 8000) * .6, tone(1800 * f, .07, 45) * .35)
def strike():
    s = np.zeros(int(.7 * SR))
    for d0 in (0, .06, .15): at_(s, d0, click(.002, 1500, 8000) * .8)   # 启辉器 嗒嗒嗒
    at_(s, .2, tone(2600, .25, 18) * .25)                                 # 灯丝“叮”一下
    hum = ballast(.5, 100, .3) * np.minimum(1, tt(.5) / .2) * np.exp(-tt(.5) * 2) * .5
    return at_(s, .2, hum)
def zap(): d = .18; return mx(ballast(d, 100, .9) * np.exp(-tt(d) * 14), click(.002, 2000, 9000))
def tubeoff():
    d = .45; t = tt(d); f = 100 * np.exp(-t * 2.5)
    x = np.sign(np.sin(ph(f))) * .3 * np.exp(-t * 6); x = lp(x, 900)
    return mx(x, bp(noise(d), 3000, 8000) * np.exp(-t * 10) * .25, tone(3400, .1, 40) * .15)
def clunk(): return mx(thump(140, 55, .5, 18) * 1.0, click(.004, 600, 4000) * 1.2, ballast(.3, 100, .4) * np.exp(-tt(.3) * 8) * .5)
def boom(): t = tt(1.4); return np.sin(ph(38 + 30 * np.exp(-t * 5))) * np.exp(-t * 2.2) * att(t, .01)
def chargeup(d): t = tt(d); return fade(np.sin(ph(300 + 600 * (t / d) ** 1.5)) * .25 * (t / d) + ballast(d, 100, .3) * .3 * (t / d), .02, .05)
def stall():
    d = .6; t = tt(d); f = 900 * np.exp(-t * 4) + 120
    x = np.sin(ph(f)) * np.exp(-t * 3) * .4
    sp = np.zeros(len(t))
    for j in np.linspace(.12, .55, 7): at_(sp, j + rng.random() * .03, click(.002, 2000, 8000) * .9)
    return mx(x, sp, thump(200, 80, .2, 30) * .5)
def powerdown():
    d = .8; t = tt(d); f = 100 * np.exp(-t * 2.2) + 20
    return mx(lp(np.sign(np.sin(ph(f))) * .35, 700) * np.exp(-t * 3), click(.003, 800, 5000) * .6)
def blackout():
    d = .9; t = tt(d)
    return mx(thump(160, 40, .9, 14) * 1.3, click(.006, 400, 3000) * 1.5, lp(np.sign(np.sin(ph(100 * np.exp(-t * 6) + 10))), 600) * np.exp(-t * 7) * .4)
def slam():
    return mx(thump(130, 42, .9, 12) * 1.4, click(.005, 500, 4000) * 1.3, np.pad(zap() * 1.2, (int(.05 * SR), 0)), np.pad(boom() * .5, (int(.02 * SR), 0)))

# ---------------- 电视、手 ----------------
def swish(): d = .3; t = tt(d); return bp(noise(d), 900, 5000) * np.sin(np.pi * t / d) ** 2 * .5
def tap(): return mx(click(.0012, 3000, 9000) * .9, tone(2200, .08, 50) * .3, thump(300, 150, .05, 60) * .3)
def snap():
    d = .14; t = tt(d); return mx(np.sin(ph(400 + 1400 * (t / d))) * np.exp(-t * 12) * .45, click(.002, 2000, 9000))
def ding(f=1.0): return bellp(1320 * f, 1.2) * .55
def doorcreak():
    d = .55; t = tt(d); f = 140 + 60 * np.sin(2 * np.pi * 3 * t) + 40 * t
    saw = 2 * ((np.cumsum(f) / SR) % 1) - 1
    gate = (np.sin(2 * np.pi * (18 + 10 * t) * t) > .2).astype(float)
    return fade(bp(saw * lp(gate, 200), 500, 2800) * np.sin(np.pi * t / d) * .5, .01, .08)
def static(): d = .14; return fade(bp(noise(d), 800, 9000) * (np.random.default_rng(3).random(int(d * SR)) > .3) * .5, .003, .02)

# ---------------- 钻进缺口、镜头 ----------------
def dive():
    d = .9; t = tt(d); x = noise(d); s = np.zeros(len(t)); blk = 960
    for k in range(0, len(t), blk):
        fc = 300 + 6000 * (k / len(t)) ** 2; s[k:k + blk] = bp(x[k:k + blk + 200], fc * .5, fc)[:len(s[k:k + blk])]
    s *= (t / d) ** 1.5 * .7
    suck = np.sin(ph(420 * np.exp(-t * 2.5) + 50)) * (t / d) * .3
    s = mx(s, suck); s[-int(.05 * SR):] *= np.linspace(1, 0, int(.05 * SR))
    return s
def zoom(): d = .55; t = tt(d); return bp(noise(d), 500, 3500) * np.sin(np.pi * t / d) ** 2 * .35 + np.sin(ph(180 + 220 * t / d)) * np.sin(np.pi * t / d) * .12
def zoomout(): d = .55; t = tt(d); return bp(noise(d), 400, 3000) * np.sin(np.pi * t / d) ** 2 * .3 + np.sin(ph(400 - 220 * t / d)) * np.sin(np.pi * t / d) * .1
def slide(): d = .45; t = tt(d); return lp(noise(d), 1500) * np.sin(np.pi * t / d) ** 2 * .35
def whip():
    d = .32; t = tt(d); x = noise(d); s = np.zeros(len(t)); blk = 480
    for k in range(0, len(t), blk):
        fc = 7000 - 5500 * k / len(t); s[k:k + blk] = bp(x[k:k + blk + 100], fc * .5, fc)[:len(s[k:k + blk])]
    return s * np.sin(np.pi * t / d) ** 1.5 * .8

# ---------------- 任务、实验 ----------------
def scribble(d):
    """电笔在描：嗡 + 不规则的吱吱"""
    t = tt(d); saw = 2 * ((180 * t) % 1) - 1
    am = lp((np.random.default_rng(7).random(int(d * 40) + 1) > .35).astype(float).repeat(int(SR / 40))[:len(t)], 30)
    sq = bp(noise(d), 1500, 4500) * am * .5
    return fade(lp(saw, 1500) * .18 * am + sq + ballast(d, 100, .2) * .15, .02, .05)
def stopclack():
    d = .35; t = tt(d); buzz = np.sign(np.sin(2 * np.pi * 220 * t)) * .3 + np.sign(np.sin(2 * np.pi * 277 * t)) * .2
    return mx(relay() * 1.5, thump(160, 60, .3, 20) * .8, fade(lp(buzz, 2500) * att(t, .005), .002, .05), zap() * .6)
def cutoff(f=1.0):
    d = .12; t = tt(d); x = mx(np.sin(2 * np.pi * 620 * f * t) * .35, bp(noise(d), 2000, 7000) * .3)
    x[-int(.004 * SR):] = 0   # 戛然而止
    return x * att(t, .003)
def softding(f=1.0):
    t = tt(.7); fr = 880 * f
    return (np.sin(2 * np.pi * fr * t) * np.exp(-t * 6) + .3 * np.sin(2 * np.pi * fr * 3.9 * t) * np.exp(-t * 18)) * att(t, .003) * .45
def ping(f=1.0): return bellp(2100 * f, .5, ((1, 1, 6), (2.4, .3, 12))) * .35
def paper(): d = .06; return mx(bp(noise(d), 2500, 8000) * np.exp(-tt(d) * 60) * .5, tick(1.3) * .3)
def overload(d):
    t = tt(d); u = t / d
    h = ballast(d, 100 + 8 * np.sin(2 * np.pi * 3 * t).mean(), .6) * (.4 + .9 * u) * flicker_env(d, 40, .2, .1 + .3 * 1, seed=11)
    cr = np.zeros(len(t))
    for _ in range(int(d * 60)):
        j = (rng.random() ** .5) * (d - .01); at_(cr, j, click(.0015, 1500, 9000) * (.4 + rng.random()))
    return fade(h * .6 + cr * .7, .05, .03)
def short():
    d = .4; t = tt(d)
    crack = bp(noise(d), 900, 9000) * np.exp(-t * 18) * 1.2
    sizzle = bp(noise(d), 4000, 10000) * np.exp(-t * 5) * (np.random.default_rng(5).random(len(t)) > .6) * .5
    return mx(crack, sizzle, thump(200, 70, .2, 30) * .6)
def glass():
    d = 1.1; t = tt(d); s = bp(noise(d), 2500, 10000) * np.exp(-t * 14) * .7
    for _ in range(26):
        j = rng.random() ** 2 * .5; f = 2800 + rng.random() * 5200
        at_(s, j, tone(f, .3, 25 + rng.random() * 30, .001) * (.15 + rng.random() * .3))
    return mx(s, thump(260, 120, .1, 40) * .4)

# ---------------- 泥狗回来 ----------------
def step():
    d = .2; t = tt(d)
    return mx(lp(noise(d), 300) * np.exp(-t * 30) * .7, bp(noise(d), 1800, 6000) * np.exp(-t * 40) * .35)
def closeloop(f=1.0):
    """环合上：咔哒 + 一个暖和弦慢慢舒展开"""
    d = 2.2; t = tt(d); root = 196 * f
    chord = sum(np.sin(2 * np.pi * root * k * t) * a for k, a in ((1, .5), (1.26, .35), (1.5, .35), (2, .25), (3, .08)))
    chord *= np.minimum(1, t / .05) * np.exp(-t * 1.4) * .5
    return mx(relay() * 1.2, thump(180, 70, .25, 25) * .6, chord, bellp(784 * f, 1.5) * .25)
def relief(d):
    t = tt(d); x = sum(np.sin(2 * np.pi * f * t) for f in (110, 165, 220)) / 3
    return fade(x * np.sin(np.pi * t / d) * .3, .05, .2)

# ---------------- 蒙太奇 ----------------
def badge(): return mx(tone(1320, .12, 25) * .5, np.pad(tone(1760, .2, 18) * .5, (int(.07 * SR), 0)), click(.0015, 3000, 9000) * .5)
def stuckload(d):
    s = np.zeros(int((d + .4) * SR))
    for k, j in enumerate((0, .1, .2, .3, .44, .62)): at_(s, j, tick(1.0 + k * .02) * .8)
    at_(s, d - .05, (np.sign(np.sin(2 * np.pi * 180 * tt(.25))) * .25 * np.exp(-tt(.25) * 6)))   # 卡住的“哔”
    return s
def teaser():
    """下集更精彩：三个上行的拨弦 + 一个挂留和弦停在半空"""
    s = np.zeros(int(1.4 * SR))
    def pluck(f, d=.5): t = tt(d); return (np.sin(2 * np.pi * f * t) + .4 * np.sin(2 * np.pi * 2 * f * t) + .2 * np.sin(2 * np.pi * 3 * f * t)) * np.exp(-t * 7) * att(t, .003)
    for j, f in ((0, 392), (.12, 440), (.24, 523.3)): at_(s, j, pluck(f) * .4)
    t = tt(1.0); sus = sum(np.sin(2 * np.pi * f * t) for f in (587.3, 784, 880)) / 3 * np.minimum(1, t / .08) * np.exp(-t * 1.6) * .35
    return at_(s, .38, sus)
def slats():
    d = .75; t = tt(d); motor = lp(2 * ((ph(70 + 50 * t / d) / (2 * np.pi)) % 1) - 1, 600) * np.sin(np.pi * t / d) * .3
    s = motor.copy()
    for k in range(12): at_(s, .05 + k * .045, mx(click(.003, 800, 5000) * .8, thump(300, 160, .04, 60) * .3))
    return s

# ---------------- 睡前 ----------------
def pop(f=1.0): d = .14; t = tt(d); return np.sin(ph(320 * f + 900 * f * t / d)) * np.exp(-t * 20) * .5
def rustle(): d = .7; t = tt(d); return bp(noise(d), 1500, 6000) * lp(np.abs(noise(d)), 8) * 3 * np.sin(np.pi * t / d) * .35
def pen(d):
    t = tt(d); strokes = (np.sin(2 * np.pi * 9 * t) > -.2).astype(float)
    return fade(bp(noise(d), 2200, 7000) * lp(strokes, 60) * .4, .01, .03)
def reveal():
    d = 3.2; t = tt(d)
    bells = mx(bellp(659.3, d) * .35, np.pad(bellp(987.8, d - .08) * .25, (int(.08 * SR), 0)), np.pad(bellp(1318.5, d - .16) * .2, (int(.16 * SR), 0)))
    swell = np.sin(2 * np.pi * 82.4 * t) * np.minimum(1, t / .3) * np.exp(-t * 1.0) * .45
    air = bp(noise(d), 4000, 10000) * np.exp(-t * 2) * .06
    return mx(bells, swell, air)

SOUNDS = {
    'rainbed': lambda e: (rainbed(e['d']), 1.0, .05), 'cityhum': lambda e: (cityhum(e['d']), 1.0, .05),
    'neonhum': lambda e: (neonhum(e['d']), .55, .1), 'gapbuzz': lambda e: (gapbuzz(e['d']), .55, .15),
    'transformer': lambda e: (transformer(e['d']), .6, .1), 'clockbuzz': lambda e: (clockbuzz(e['d']), .5, .1),
    'relay': lambda e: (relay(), .8, .2), 'flip': lambda e: (flip(e.get('f', 1)), .8, .2), 'tick': lambda e: (tick(e.get('f', 1)), .7, .25),
    'strike': lambda e: (strike(), .8, .2), 'zap': lambda e: (zap(), .7, .2), 'tubeoff': lambda e: (tubeoff(), .7, .2),
    'clunk': lambda e: (clunk(), .9, .25), 'boom': lambda e: (boom(), .8, .1), 'chargeup': lambda e: (chargeup(e['d']), .6, .2),
    'stall': lambda e: (stall(), .8, .25), 'powerdown': lambda e: (powerdown(), .7, .2), 'blackout': lambda e: (blackout(), 1.0, .3),
    'slam': lambda e: (slam(), 1.0, .3), 'swish': lambda e: (swish(), .6, .2), 'tap': lambda e: (tap(), .9, .15),
    'snap': lambda e: (snap(), .8, .2), 'ding': lambda e: (ding(e.get('f', 1)), .6, .45), 'doorcreak': lambda e: (doorcreak(), .6, .2),
    'static': lambda e: (static(), .6, .1), 'dive': lambda e: (dive(), .9, .3), 'zoom': lambda e: (zoom(), .6, .2),
    'zoomout': lambda e: (zoomout(), .6, .2), 'slide': lambda e: (slide(), .6, .2), 'whip': lambda e: (whip(), .8, .2),
    'scribble': lambda e: (scribble(e['d']), .7, .2), 'stopclack': lambda e: (stopclack(), 1.0, .3), 'cutbuzz': lambda e: (gapbuzz(e['d']) * .7, .5, .15),
    'cutoff': lambda e: (cutoff(e.get('f', 1)), .7, .2), 'softding': lambda e: (softding(e.get('f', 1)), .6, .35), 'ping': lambda e: (ping(e.get('f', 1)), .6, .4),
    'paper': lambda e: (paper(), .6, .2), 'overload': lambda e: (overload(e['d']), .8, .2), 'short': lambda e: (short(), .9, .25),
    'glass': lambda e: (glass(), .9, .35), 'step': lambda e: (step(), .7, .25), 'closeloop': lambda e: (closeloop(e.get('f', 1)), .9, .45),
    'relief': lambda e: (relief(e['d']), .6, .4), 'badge': lambda e: (badge(), .8, .25), 'stuckload': lambda e: (stuckload(e['d']), .7, .2),
    'teaser': lambda e: (teaser(), .7, .4), 'slats': lambda e: (slats(), .8, .2), 'pop': lambda e: (pop(e.get('f', 1)), .7, .3),
    'rustle': lambda e: (rustle(), .7, .2), 'pen': lambda e: (pen(e['d']), .7, .15), 'reveal': lambda e: (reveal(), .9, .5),
}
NOVARY = {'rainbed', 'cityhum', 'neonhum', 'gapbuzz', 'transformer', 'clockbuzz', 'closeloop', 'teaser', 'reveal', 'relief', 'ding', 'softding', 'ping', 'cutbuzz', 'scribble', 'pen', 'overload', 'chargeup', 'stuckload'}

unknown = set()
for e in EVF['ev']:
    fn = SOUNDS.get(e['s'])
    if not fn: unknown.add(e['s']); continue
    sig, g, wet = fn(e)
    v = e.get('vary', 0.0 if e['s'] in NOVARY else 0.05)
    if v > 0:   # 每次触发随机变调一点
        r = 1 + (rng.random() * 2 - 1) * v
        sig = np.interp(np.arange(0, len(sig) - 1, r), np.arange(len(sig)), sig)
    add(sig, e['t'], g * e.get('g', 1.0), e.get('pan', 0.0), wet)
if unknown: print('未映射的事件:', unknown)

# 小巷里的混响：短、偏亮
ir_t = tt(1.4); ir = rng.standard_normal((2, len(ir_t))) * np.exp(-ir_t * 4.2)
ir = np.stack([lp(ir[0], 7000), lp(ir[1], 7000)]) * 0.07
mix = DRY + np.stack([fftconvolve(WET[c], ir[c])[:N] for c in range(2)])
mix = np.tanh(mix / np.abs(mix).max() * 1.1) / np.tanh(1.1) * 10 ** (-3 / 20)
def lufs_of(x):
    f = os.path.join(tempfile.gettempdir(), 'zeigarnik_lufs.wav'); sf.write(f, x.T.astype(np.float32), SR)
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
