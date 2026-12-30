# 声音工具箱：嘴、泥、纸、木头、小乐器。全部用代码合成，没有用任何现成录音
import os, re, subprocess, sys, tempfile
import numpy as np
from scipy.signal import butter, fftconvolve, istft, lfilter, resample, sosfilt, stft
from scipy.ndimage import maximum_filter1d, uniform_filter1d
import soundfile as sf

SR = 48000; rng = np.random.default_rng(19011219)
PI2 = 2 * np.pi

# ================= 基本工具 =================
def tt(d): return np.arange(int(round(d * SR))) / SR
def noise(n): return rng.standard_normal(int(n))
def but(x, kind, f, o=2): return sosfilt(butter(o, np.clip(np.asarray(f, float) / (SR / 2), 1e-4, .99), kind, output='sos'), x)
def lp(x, f, o=2): return but(x, 'low', f, o)
def hp(x, f, o=2): return but(x, 'high', f, o)
def bp(x, a, b, o=2): return but(x, 'band', [a, b], o)
def reson(x, f, q): w = PI2 * f / SR; a = np.sin(w) / (2 * q); return lfilter(np.array([a, 0, -a]) / (1 + a), [1, -2 * np.cos(w) / (1 + a), (1 - a) / (1 + a)], x)
def path(p, n): p = np.asarray(p, float); return np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(p)), p)
def osc(f): return np.sin(PI2 * np.cumsum(f) / SR)
def modal(fs, ds, gs, d, at=.0007): t = tt(d); return sum(np.sin(PI2 * f * t + rng.random() * 6) * np.exp(-t * k) * g for f, k, g in zip(fs, ds, gs)) * np.minimum(1, t / at)
def slow(n, hz, lo=0., hi=1.): k = max(4, int(n / SR * hz) + 4); return lo + (hi - lo) * np.interp(np.linspace(0, k - 1.01, n), np.arange(k), rng.random(k))
def env(n, a, r): t = np.arange(n) / SR; return np.minimum(1, t / a) * np.clip((n / SR - t) / r, 0, 1)
def swell(n, a, b, p=1.0): t = np.linspace(0, 1, n); return np.minimum(np.clip(t / a, 0, 1), np.clip((1 - t) / b, 0, 1)) ** p
def seg(x, a, b): return np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)
def ease(x): return x * x * (3 - 2 * x)
def st(x, pan=0.0): x = np.asarray(x, float); p = np.clip(pan, -1, 1); return np.stack([x * np.cos((p + 1) * np.pi / 4) * 1.414, x * np.sin((p + 1) * np.pi / 4) * 1.414])
def stereo(fn): return np.stack([fn(), fn()])
def mtof(m): return 440 * 2 ** ((np.asarray(m, float) - 69) / 12)
def mixat(parts, d):
    o = np.zeros(int(d * SR))
    for at, x in parts:
        i = int(at * SR); m = min(len(x), len(o) - i)
        if m > 0: o[i:i + m] += x[:m]
    return o
def half(x, k=2.0): return resample(x, int(len(x) * k))                         # 放慢 k 倍：变低、变大个
def shape(x, gain, nps=1024, hop=256):
    """时变滤波：gain(频率, 进度 0–1) 给出每个时频格子乘多少"""
    x = np.asarray(x, float); n = len(x); f, t, X = stft(x, SR, nperseg=nps, noverlap=nps - hop); y = istft(X * gain(f[:, None], np.clip(t / max(n / SR, 1e-6), 0, 1)[None, :]), SR, nperseg=nps, noverlap=nps - hop)[1]
    return y[:n] if len(y) >= n else np.pad(y, (0, n - len(y)))
def along(p): p = np.asarray(p, float); return lambda u: np.interp(u, np.linspace(0, 1, len(p)), p)
def sweep(x, p, q=1.0): f = along(p); return shape(x, lambda F, u: 1 / np.sqrt(1 + (q * (F / f(u) - f(u) / np.maximum(F, 1))) ** 2), 512, 128)

class Bus:
    def __init__(s, N): s.N = N; s.dry = np.zeros((2, N)); s.wet = np.zeros((2, N))
    def add(s, sig, at=0.0, g=1.0, pan=0.0, wet=.15):
        sig = st(sig, pan) if np.ndim(sig) == 1 else sig; i = int(round(at * SR)); a = max(0, -i); i = max(0, i); m = min(sig.shape[1] - a, s.N - i)
        if m <= 0: return
        s.dry[:, i:i + m] += sig[:, a:a + m] * g; s.wet[:, i:i + m] += sig[:, a:a + m] * g * wet
def moving(x, pans): p = path(pans, len(x)); return np.stack([x * np.cos((p + 1) * np.pi / 4) * 1.414, x * np.sin((p + 1) * np.pi / 4) * 1.414])
def kw(x): return sosfilt(butter(2, 70 / (SR / 2), 'high', output='sos'), x) + .55 * sosfilt(butter(1, 1800 / (SR / 2), 'high', output='sos'), x)
def nrm(sig, db, q=92):
    """50 毫秒一格量响度，取第 q 百分位（忽略空白），调到 db"""
    x = np.atleast_2d(np.asarray(sig, float)); h = int(.05 * SR); y = np.pad(x, ((0, 0), (0, max(0, h - x.shape[1])))); k = np.array([kw(c) for c in y]); m = k.shape[1] // h
    r = np.sqrt((k[:, :m * h].reshape(len(x), m, h) ** 2).mean(axis=(0, 2))); r = r[r > r.max() * .05]; return np.asarray(sig, float) * (10 ** (db / 20) / np.percentile(r, q))
def ir(d, tau, lo, hi, pre=.004):
    n = int(d * SR); t = np.arange(n) / SR; o = np.stack([bp(noise(n), lo, hi) for _ in range(2)]) * np.exp(-t / tau) * np.minimum(1, t / .003); o = np.pad(o, ((0, 0), (int(pre * SR), 0)))
    for c in (0, 1):
        for _ in range(7): o[c, int((pre + .004 + .03 * rng.random()) * SR)] += (rng.random() - .5) * 2.0
    return o / np.sqrt((o ** 2).sum(1, keepdims=True) if False else (o ** 2).sum(1, keepdims=True))
def lufs(x):
    f = os.path.join(tempfile.gettempdir(), 'tg_l.wav'); sf.write(f, x.T, SR, subtype='FLOAT'); o = subprocess.run(['ffmpeg', '-v', 'info', '-nostats', '-i', f, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True, encoding='utf-8', errors='ignore').stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', o)[-1]), float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', o)[-1])
def limit(x, c=.78): p = np.abs(x).max(0); w = int(.004 * SR); g = np.minimum(1, c / np.maximum(maximum_filter1d(p, 2 * w + 1), 1e-9)); return x * uniform_filter1d(g, w)
def finish(x, target):
    x = np.stack([hp(c, 32) for c in x]); f = int(.004 * SR); x[:, :f] *= np.linspace(0, 1, f); x[:, -f:] *= np.linspace(1, 0, f)
    for _ in range(3): x = limit(x * 10 ** ((target - lufs(x)[0]) / 20))
    return x

# ================= 嘴 =================
VOW = {'a': (850, 1300, 2800), 'o': (500, 880, 2700), 'u': (340, 760, 2500), 'e': (520, 1400, 2600), 'i': (310, 2350, 3100), 'E': (580, 1900, 2700), 'm': (270, 1050, 2300), 'n': (300, 1500, 2500)}
VA = {'m': (1, .10, .04), 'n': (1, .14, .06)}
def vox(f0, d, vow='a', kid=1.25, br=.05, vib=.012, vr=6.0, a=.015, r=.08, rough=0.0, rr=27.0):
    """张嘴出声：f0 是音高曲线，vow 是一串口型，比如 'uao'；rough 是舌头打嘟噜"""
    n = int(d * SR); t = np.arange(n) / SR; f = path(np.atleast_1d(f0) if np.ndim(f0) else [f0, f0], n) * (1 + vib * np.sin(PI2 * vr * t) * seg(t, .06, .2)) * (1 + .010 * (slow(n, 18) - .5)); ph = np.cumsum(f) / SR
    s = lp(2 * (ph % 1) - 1, 3600, 1) + br * noise(n) * (.6 + .4 * (ph % 1)); s *= 1 - rough * (.5 + .5 * np.cos(PI2 * rr * t)) ** 1.5
    F = [along([VOW[c][j] * kid for c in vow] * (1 if len(vow) > 1 else 2)) for j in range(3)]; A = [along([VA.get(c, (1, .55, .26))[j] for c in vow] * (1 if len(vow) > 1 else 2)) for j in range(3)]; bw = (95 * kid, 130 * kid, 200 * kid)
    return shape(s, lambda Q, u: sum(A[j](u) / (1 + ((Q - F[j](u)) / (bw[j] / 2)) ** 2) ** .7 for j in range(3)) + .012, 1024, 256) * env(n, a, min(r, d * .5))
def cluck(f=1250, v=1.0, d=.13):                                                # 弹舌：哒
    t = tt(d); fr = f * (.50 + .50 * np.exp(-t * 55)); return ((osc(fr) * np.exp(-t * 46) + .45 * osc(fr * 2.12) * np.exp(-t * 90) + .40 * osc(fr * .42) * np.exp(-t * 38)) * np.minimum(1, t / .0008) + bp(noise(len(t)), 1800, 7000) * np.exp(-t * 480) * .5) * v
def smack(f=460, v=1.0, up=1.7, d=.13):                                         # 嘴唇：啵
    t = tt(d); fr = f * (1 + up * (1 - np.exp(-t * 52))); return (osc(fr) * np.exp(-t * 40) * np.minimum(1, t / .002) + .25 * osc(fr * 2.0) * np.exp(-t * 70) + bp(noise(len(t)), 700, 4200) * np.exp(-t * 240) * .4) * v
def mboom(f=58, v=1.0, d=.26): t = tt(d); return (osc(f * (1 + 1.7 * np.exp(-t * 42))) * np.exp(-t * 13) + lp(noise(len(t)), 640) * np.exp(-t * 60) * .7) * np.minimum(1, t / .002) * v           # 嘴里的大鼓：咚
def tss(d=.06, v=1.0, f=5200): t = tt(d + .03); return hp(noise(len(t)), f) * np.exp(-((t - .008) / (d * .42)) ** 2) * v                                                                                    # 嘶
def rroll(p, d, rate=(24, 30), vow='ea', a=.05): n = int(d * SR); x = vox(p, d, vow, 1.2, .10, 0, 6, a, .02); ph = np.cumsum(path(rate, n)) / SR; return x * (.18 + .82 * np.clip(np.sin(PI2 * ph) * 1.6 + .4, 0, 1))      # 大舌音
def rasp(d, f=(30, 24)):                                                        # 吐舌头：噗噜噜
    n = int(d * SR); ph = np.cumsum(path(f, n) * (1 + .10 * (slow(n, 14) - .5))) / SR; p = np.exp(-(ph % 1) * 6) * np.minimum(1, (ph % 1) / .05); s = noise(n) * .6 + (2 * ((ph * 5) % 1) - 1) * .5; return (reson(s, 420, 2.2) + .7 * reson(s, 1150, 3) + .25 * bp(s, 2200, 5200)) * p * env(n, .012, .05)
def gulp(v=1.0): t = tt(.30); return (osc(path([260, 420, 190, 130], len(t))) * np.exp(-((t - .07) / .05) ** 2) + .8 * osc(path([150, 240, 420, 300], len(t))) * np.exp(-((t - .19) / .035) ** 2) + lp(noise(len(t)), 900) * np.exp(-((t - .12) / .06) ** 2) * .25) * v
def breath(d, p=(900, 500), a=.15, r=.7): n = int(d * SR); x = noise(n); f = along(p); return shape(x, lambda F, u: 1 / (1 + ((F - f(u)) / 260) ** 2) + .45 / (1 + ((F - 2.6 * f(u)) / 420) ** 2) + .05 * (F > 2500), 1024, 256) * swell(n, a, r, 1.3)

# ================= 泥 =================
def gloop(f=500, up=1.6, d=.06): t = tt(d); return osc(f * (1 + (up - 1) * (t / d) ** 1.4)) * np.exp(-t * 3.2 / d) * np.minimum(1, t / .003)
def squish(d, lo=260, hi=1500, dens=80, wet=1.0):                               # 捏泥巴：闷闷的、带一点黏
    n = int(d * SR); k = max(3, int(d * 14)); x = sweep(noise(n), np.exp(rng.uniform(np.log(lo), np.log(hi), k)), 2.4) * (.35 + .65 * slow(n, 22)) * 1.6; o = np.zeros(n + SR)
    for i in np.sort(rng.integers(0, max(1, n - 1), max(2, int(dens * d)))): b = gloop(lo * 1.1 + (hi - lo) * .8 * rng.random() ** 1.6, 1.2 + .9 * rng.random(), .014 + .035 * rng.random()) * rng.lognormal(-.5, .5); o[i:i + len(b)] += b
    return (x + wet * o[:n]) * env(n, min(.02, d * .2), min(.08, d * .4))
def thump(f=62, d=.34, v=1.0, k=34, n_=520): t = tt(d); return (osc(f * (1 + 1.8 * np.exp(-t * k))) * np.exp(-t * 10) + lp(noise(len(t)), n_) * np.exp(-t * 55) * .9) * np.minimum(1, t / .0012) * v
def splat(v=1.0, f=1.0, d=.30): return mixat([(0, thump(88 * f, .2, .9, 40, 900)), (.002, squish(.17, 300 * f, 1900 * f, 120) * np.exp(-tt(.17) * 16) * 1.5), (.004, bp(noise(.10 * SR), 900 * f, 5200) * np.exp(-tt(.10) * 60) * .7)], d) * v   # 泥团落地：吧唧
def jelly(f=150, d=1.0, wob=9.0, dep=.30): t = tt(d); fr = f * (1 + dep * np.exp(-t * 2.4) * np.sin(PI2 * wob * t)); p = PI2 * np.cumsum(fr) / SR; return (np.sin(p) + .5 * np.sin(2 * p) + .22 * np.sin(3 * p)) * (.35 + .65 * np.abs(np.cos(np.pi * wob * t))) * np.exp(-t * 2.9) * np.minimum(1, t / .01)   # 果冻晃
def pip(f, d=.05, v=1.0): t = tt(d); return (osc(f * (1 + .35 * np.exp(-t * 130))) * np.exp(-t * 62) + .3 * osc(np.full(len(t), f * 2.76)) * np.exp(-t * 120)) * np.minimum(1, t / .001) * v    # 一朵小花冒出来

# ================= 木头、糖、牌子 =================
def stick(f=1500, d=.13, v=1.0): return (modal([f, f * 2.71, f * 4.9], [52, 92, 150], [1, .6, .35], d) + np.pad(bp(noise(.02 * SR), 2500, 8000) * np.exp(-tt(.02) * 300) * .4, (0, int(round(d * SR)) - int(.02 * SR)))) * v
def chops(v=1.0, f=1.0): a = f * (1 + .08 * (rng.random() - .5)); return mixat([(0, stick(1430 * a)), (.010 + .006 * rng.random(), stick(1690 * a, .12, .7))], .18) * v            # 两根筷子碰一下
def grains(d, dens=600, lo=2600, hi=9500, p=.5): n = int(d * SR); x = np.zeros(n); k = int(dens * d); np.add.at(x, (rng.random(k) ** (1 / p if p > 1 else 1) * (n - 1)).astype(int), np.minimum(rng.lognormal(-.6, .8, k), 1.5) * rng.choice([-1, 1], k)); return bp(x, lo, hi) * 3   # 糖粒
def cube(f=1.0, v=1.0): a = f * (1 + .10 * (rng.random() - .5)); return mixat([(0, modal([560 * a, 1340 * a, 2380 * a, 3900 * a], [58, 88, 130, 190], [1, .8, .45, .22], .16)), (.001, grains(.09, 900) * np.exp(-tt(.09) * 40) * .9)], .2) * v                                # 方糖：笃，掉点渣
def board(f=1.0, v=1.0, d=.28): return (modal([330 * f, 790 * f, 1460 * f, 2350 * f], [26, 40, 62, 95], [1, .8, .5, .25], d) + np.pad(lp(noise(.03 * SR), 2400) * np.exp(-tt(.03) * 170) * .6, (0, int(round(d * SR)) - int(.03 * SR)))) * v
def flagin(f=1.0):                                                              # 插旗子：咻—噔嘚嘚
    t = tt(.42); w = 21 * np.exp(-t * 1.2); return mixat([(0, sweep(noise(.11 * SR), [2600, 900], 1.2) * swell(int(.11 * SR), .7, .2, 1.4) * .8), (.10, stick(760 * f, .16, 1.0) + .6 * np.pad(thump(170, .12, 1, 30, 1600), (0, int(.04 * SR)))), (.12, reson(np.abs(np.sin(np.pi * np.cumsum(w) / SR)) ** 8 * noise(len(t)), 620 * f, 5) * np.exp(-t * 9) * 1.4)], .6)
def ruler(f0=52, d=1.1): n = int(d * SR); t = np.arange(n) / SR; ph = np.cumsum(path([f0, f0 * 1.10], n)) / SR; p = np.exp(-(ph % 1) * 8) * np.minimum(1, (ph % 1) / .02); s = p * (1 + .5 * noise(n)); return (reson(s, 390, 3) + .8 * reson(s, 910, 4) + .5 * reson(s, 2050, 5) + .06 * np.sin(PI2 * ph)) * np.exp(-t * 3.6) * np.minimum(1, t / .004)     # 尺子按在桌边一拨：噔愣愣愣

# ================= 纸 =================
def crackle(n, rate, sig=.9): x = np.zeros(n); k = rng.random(n) < np.broadcast_to(rate, (n,)) / SR; x[k] = np.minimum(rng.lognormal(-.6, sig, k.sum()), 1.5) * rng.choice([-1, 1], k.sum()); return x
def rustle(d, lo=900, hi=8500, fl=60, dens=700): n = int(d * SR); return bp(noise(n), lo, hi) * (slow(n, fl) ** 2.2) * .9 + bp(crackle(n, dens), lo * 1.4, hi) * 2.2
def pageflip(d=.26, old=0.0):                                                   # 翻一页：哗—啪。越旧越脆
    n = int(d * SR); x = sweep(noise(n), [700, 2300 - 700 * old, 1500, 600], .8) * swell(n, .35, .3, 1.5) * (.6 + .4 * slow(n, 45)) + rustle(d, 1400, 9000, 80, 500 + 1600 * old) * swell(n, .3, .4, 1.2) * (.45 + .5 * old); m = int(.12 * SR); f = lp(noise(m), 1500) * np.exp(-tt(.12) * 60) * .9 + bp(noise(m), 1500, 6500) * np.exp(-tt(.12) * 110) * .5; return mixat([(0, x), (d * .92, f)], d + .14)
def tear(d):                                                                    # 撕：刺啦
    n = int(d * SR); r = path([500, 2600, 3600, 1800], n) * (.35 + 1.3 * slow(n, 30)); x = crackle(n, r, .7); return (bp(x, 1100, 4200) * 1.6 + hp(x, 3600) * .8 + sweep(noise(n), [1500, 3200, 5200], .9) * slow(n, 70) ** 2 * .9) * swell(n, .08, .12, .6)
def crumple(d, k=7):                                                            # 揉纸
    n = int(d * SR); x = np.zeros(n)
    for _ in range(k): c = rng.random() * d * .85; m = int((.03 + .06 * rng.random()) * SR); i = int(c * SR); b = crackle(m, 2600, 1.0) * np.hanning(m); e = min(n, i + m); x[i:e] += b[:e - i] * rng.lognormal(0, .4)
    return bp(x, 800, 7500) * 3 + .8 * reson(x, 1300, 2) + .5 * reson(x, 2700, 3)
def slap(v=1.0, lo=500): t = tt(.14); return (bp(noise(len(t)), lo, 5200) * np.exp(-t * 75) + thump(130, .14, .6, 30, 900)) * v                                      # 纸拍在桌上

# ================= 小玩意儿 =================
def whoosh(d, f, q=.8, sh=(.45, .5), p=1.5): n = int(d * SR); return sweep(noise(n), f, q) * swell(n, *sh, p)
def rubber(p, d, r=(34, 120)):                                                  # 橡皮筋越拉越紧：吱——
    n = int(d * SR); ph = np.cumsum(path(r, n) * (1 + .25 * (slow(n, 26) - .5))) / SR; s = (np.exp(-(ph % 1) * 7) + .12 * noise(n)) * (.5 + .5 * slow(n, 30)); f = along(p); return shape(s, lambda F, u: 1 / (1 + ((F - f(u)) / 70) ** 2) + .5 / (1 + ((F - 2.02 * f(u)) / 110) ** 2) + .22 / (1 + ((F - 3.1 * f(u)) / 160) ** 2) + .015, 1024, 256) * swell(n, .15, .03, .8)
def twang(f=175, d=1.1, wob=10.5, dep=.42): t = tt(d); fr = f * (1 + dep * np.exp(-t * 3.4) * np.sin(PI2 * wob * t + .6)); p = PI2 * np.cumsum(fr) / SR; return sum(np.sin(k * p + k) / k ** 1.05 * np.exp(-t * (2.2 + .9 * k)) for k in range(1, 9)) * np.minimum(1, t / .002) + np.pad(bp(noise(.03 * SR), 800, 5000) * np.exp(-tt(.03) * 200), (0, len(t) - int(.03 * SR)))   # 一松手：嘣~嗡嗡
def partyhorn(d, f=349.2):                                                      # 吹龙：嘟——（舌头伸出来）
    n = int(d * SR); t = np.arange(n) / SR; fr = f * np.interp(t, [0, .05, .12, d - .08, d], [.62, .90, 1.0, 1.01, .86]) * (1 + .012 * np.sin(PI2 * 23 * t)); p = PI2 * np.cumsum(fr) / SR; s = np.tanh(2.6 * np.sin(p) + .9) + .05 * noise(n); x = reson(s, 760, 2) + .9 * reson(s, 1650, 3) + .35 * reson(s, 3100, 4) + .18 * lp(s, 900)
    return x * (.82 + .18 * np.sin(PI2 * 23 * t)) * env(n, .012, .06) + sweep(noise(n), [900, 3600, 2400], 1.1) * swell(n, .25, .5, 1.2) * .30

# ================= 小乐器 =================
def glock(f, d=1.2, v=1.0): return modal([f, f * 2.756, f * 5.404, f * 2.0], [3.8, 9, 22, 6], [1, .32, .12, .18], d, .001) * v
def toy(f, d=.9, v=1.0): return (modal([f, f * 2.02, f * 3.11, f * 5.31, f * 7.9], [5.2, 8, 13, 24, 40], [1, .30, .42, .16, .07], d) + np.pad(stick(1900, .05, .10), (0, int(round(d * SR)) - int(round(.05 * SR))))) * v                              # 玩具钢琴
def marim(f, d=.6, v=1.0): return modal([f, f * 3.93, f * 9.4], [7.5, 22, 50], [1, .28, .07], d, .0015) * v
def kalim(f, d=.9, v=1.0): return (modal([f, f * 5.8, f * 2.0], [4.6, 28, 9], [1, .14, .16], d, .0012) + np.pad(lp(noise(.015 * SR), 1800) * np.exp(-tt(.015) * 260) * .12, (0, int(round(d * SR)) - int(.015 * SR)))) * v
def string(f, d, decay, bright=.5, pick=.13):                                   # 拨弦：一段噪声在一根“弦”里来回跑
    n = int(d * SR); D = SR / f - .5; k = int(D); fr = D - k; x = np.zeros(n); e = lp(noise(k + 1), 900 + 9000 * bright, 1); e -= e.mean(); c = max(1, int(pick * k)); e = e - np.roll(e, c) * .9; m = min(n, k + 1); x[:m] = e[:m]
    g = 10 ** (-3 * (1 / f) / decay); a = np.zeros(k + 3); a[0] = 1; s = .5 * (1.25 - .5 * bright); a[k] -= g * (1 - s) * (1 - fr); a[k + 1] -= g * ((1 - s) * fr + s * (1 - fr)); a[k + 2] -= g * s * fr; y = lfilter([1], a, x); return y / (np.abs(y).max() + 1e-9)
def tail(y, r=.05): return y * np.minimum(1, np.arange(len(y))[::-1] / SR / r)
def body(x, fs=(240, 430, 720), g=.6): return x + g * sum(reson(x, f, 4) for f in fs)
def uke(m, d=.8, v=1.0): return tail(body(string(float(mtof(m)), d, .9, .34 + .2 * v, .22), (330, 610, 980), .7), .08) * .5 * v
def pizz(m, d=.5, v=1.0): return tail(body(string(float(mtof(m)), d, .5 if m > 60 else .75, .22 + .25 * v, .18)), .03) * .6 * v
def bass(m, d=.75, v=1.0): f = float(mtof(m)); y = string(f, d, 1.1, .22, .2); t = np.arange(len(y)) / SR; return tail(body(y, (95, 190, 420), .8) * .6 + .40 * np.sin(PI2 * f * 2 * t) * np.exp(-t * 7), .04) * v
def tuba(m, d, v=1.0): n = int(d * SR); t = np.arange(n) / SR; p = PI2 * np.cumsum(float(mtof(m)) * (1 - .05 * np.exp(-t * 45))) / SR; br = .25 + .75 * np.exp(-t * 7); x = sum(np.sin(k * p) / k ** (1.0 + .9 * (1 - br)) for k in range(1, 13)); return (lp(x, 900) + .10 * reson(noise(n), 300, 2) * np.exp(-t * 30)) * env(n, .016, min(.06, d * .4)) * .34 * v
def bsn(m, d, v=1.0): n = int(d * SR); t = np.arange(n) / SR; p = PI2 * np.cumsum(float(mtof(m)) * (1 - .03 * np.exp(-t * 40))) / SR; x = sum(np.sin(k * p + k) / k ** .55 for k in range(1, 20)); return (reson(x, 480, 3) + .5 * reson(x, 1180, 4) + .12 * lp(x, 300)) * env(n, .012, min(.05, d * .4)) * v * .5
def clar(m, d, v=1.0):
    n = int(d * SR); t = np.arange(n) / SR; f = float(mtof(m)) * (1 - .018 * np.exp(-t * 34)) * (1 + .0045 * np.sin(PI2 * 5.2 * t) * seg(t, .18, .4)); p = PI2 * np.cumsum(f) / SR; br = (.5 + .5 * v) * (.75 + .25 * np.exp(-t * 6)); amp = [1, .05, .62 * br, .05, .36 * br ** 1.4, .06, .20 * br ** 1.8, .05, .10 * br ** 2, .03, .06 * br ** 2]
    return (sum(g * np.sin(k * p + k * .7) for k, g in enumerate(amp, 1)) + .05 * reson(noise(n), min(float(mtof(m)) * 3, 6000), 3)) * env(n, .016, min(.05, d * .35)) * v * .42
def kazoo(m, d, v=1.0, bend=0.0, vib=.010):                                     # 卡祖笛：嘴哼出来的
    n = int(d * SR); t = np.arange(n) / SR; f = float(mtof(m)) * (1 - .045 * np.exp(-t * 26)) * (1 + vib * np.sin(PI2 * 5.6 * t) * seg(t, .14, .3)) * 2 ** (bend * seg(t, d * .5, d) / 12); ph = np.cumsum(f) / SR; s = 2 * (ph % 1) - 1; s = np.tanh(2.2 * lp(s, 2600, 1)); z = hp(np.abs(reson(s, 1500, 2)) - .2, 900) * .9 + .05 * noise(n)
    return (.55 * reson(s, 620, 1.6) + .85 * reson(s, 1250, 2.4) + .55 * reson(s, 2700, 3) + .30 * lp(z, 6000)) * env(n, .018, min(.05, d * .35)) * .42 * v
def melod(m, d, v=1.0):                                                         # 口风琴
    n = int(d * SR); t = np.arange(n) / SR; o = np.zeros(n)
    for dt in (1, 1.0035): p = np.cumsum(float(mtof(m)) * dt * (1 + .003 * np.sin(PI2 * 5 * t))) / SR; o += np.tanh(3 * (np.sin(PI2 * p) + .35)) - .3
    return (lp(o, 3800) * .6 + .5 * reson(o, 1400, 2)) * env(n, .03, min(.07, d * .4)) * .22 * v
def strs(ms, d, a=.12, r=.2, cut=2600, v=1.0, trem=0.0):
    n = int(d * SR); t = np.arange(n) / SR; L = np.zeros((2, n))
    for m in ms:
        for c in (0, 1):
            for dt in (-.004, .0035, .0009): ph = np.cumsum(float(mtof(m)) * (1 + dt * (1 + .3 * c)) * (1 + .004 * np.sin(PI2 * 5.3 * t + rng.random() * 6))) / SR + rng.random(); L[c] += 2 * (ph % 1) - 1
    return np.stack([lp(lp(x, cut), cut * 1.6) for x in L]) * env(n, a, r) * (1 - trem * (.5 + .5 * np.sin(PI2 * 14 * t))) / len(ms) * v * .5
def brassh(ms, d, v=1.0):
    n = int(d * SR); t = np.arange(n) / SR; o = np.zeros((2, n)); br = (.35 + .65 * np.exp(-t * 6)) * seg(t, 0, .03)
    for m in ms:
        for c in (0, 1): f = float(mtof(m)); ph = PI2 * np.cumsum(f * (1 + (-.003 if c else .003)) * np.ones(n)) / SR + rng.random() * 6; o[c] += sum(np.sin(k * ph) / k ** (1 + 1.4 * (1 - br)) for k in range(1, min(16, int(8000 / f)) + 1))
    return o * env(n, .014, .08) / len(ms) * v * .6
def choir(ms, d, vow='a', v=1.0, a=.08, r=.25, kid=1.18):                       # 一群小朋友：啊——
    o = np.zeros((2, int(d * SR)))
    for m in ms:
        for j in range(3): o += st(vox(float(mtof(m)) * (1 + .006 * rng.standard_normal()), d, vow, kid * (1 + .06 * rng.standard_normal()), .07, .010, 5.2 + rng.random(), a * (1 + .5 * rng.random()), r), (rng.random() - .5) * 1.5)
    return o / (len(ms) * 3) ** .6 * v
def timp(m, d=.9, v=1.0): f = float(mtof(m)); t = tt(d); return (osc(f * (1 + .06 * np.exp(-t * 30))) * np.exp(-t * 5) + .5 * np.sin(PI2 * f * 1.5 * t) * np.exp(-t * 7) + lp(noise(len(t)), 700) * np.exp(-t * 60) * .5) * v
def cym(d=1.4, v=1.0): t = tt(d); return (hp(noise(len(t)), 3600) + .3 * modal([3410, 4730, 5970, 7390, 8810], [3] * 5, [1] * 5, d)) * np.exp(-t * 3.2) * np.minimum(1, t / .003) * v * .35
def snap(v=1.0): t = tt(.10); return (bp(noise(len(t)), 1500, 4200) * np.exp(-t * 90) + .5 * osc(2100 * (1 - .3 * t / .1)) * np.exp(-t * 110)) * v                 # 打响指
