"""Synthesized music bed + SFX stems for the "Pengemis dan Restoran Mewah".
Writes music.wav + sfx.wav ONLY. Levels are locked afterwards by mix.py (music and SFX at 50% of voice). No ducking here."""
import numpy as np, subprocess, wave

SR = 48000
def _dur():
    try:
        d = float(subprocess.run(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0","voice.mp3"],capture_output=True,text=True).stdout)
        return round(d * 30) / 30
    except Exception:
        return 3395 / 30
DUR = _dur()   # = total frames / 30, taken from the voiceover
N = int(DUR * SR)
rng = np.random.default_rng(7)
t_all = np.arange(N) / SR

def load_voice():
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", "voice.mp3", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
    v = np.frombuffer(raw, np.float32).copy()
    out = np.zeros(N, np.float32); out[:min(N, len(v))] = v[:N]; return out

def env(n, a=0.005, r=0.2, sus=None):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / r)
    return e

def lp(x, k):  # one-pole low-pass, k in (0,1)
    y = np.empty_like(x); acc = 0.0
    for i in range(len(x)): acc += k * (x[i] - acc); y[i] = acc
    return y

def lp_fast(x, cutoff):
    # FFT brick-ish low-pass (fast, fine for beds)
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / (1 + (f / cutoff) ** 4); return np.fft.irfft(X, len(x)).astype(np.float32)

def hp_fast(x, cutoff):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 - 1 / (1 + (f / cutoff) ** 4); return np.fft.irfft(X, len(x)).astype(np.float32)

def place(buf, sig, t0, gain=1.0):
    i = int(t0 * SR); j = min(N, i + len(sig))
    if i < N and j > i: buf[i:j] += sig[: j - i] * gain

midi = lambda m: 440 * 2 ** ((m - 69) / 12)

# ---------------- music ----------------
music = np.zeros(N, np.float32)
midi = lambda m: 440 * 2 ** ((m - 69) / 12)
def pad(notes, dur, bright=0.35):
    n = int(dur * SR); t = np.arange(n) / SR; s = np.zeros(n)
    for m in notes:
        f = midi(m)
        for dt in (-0.0025, 0.0, 0.0025):
            s += (np.sin(2 * np.pi * f * (1 + dt) * t) + bright * np.sin(2 * np.pi * 2 * f * (1 + dt) * t)) / 3
    a = np.minimum(1, t / min(1.2, dur * 0.3)) * np.minimum(1, (dur - t) / min(1.4, dur * 0.4)).clip(0)
    return (s * a / len(notes)).astype(np.float32)
def pluck(f, dur=0.9, bright=0.45):
    n = int(dur * SR); t = np.arange(n) / SR
    s = sum((bright ** k) * np.sin(2 * np.pi * f * (k + 1) * t) / (k + 1) for k in range(5))
    return (s * np.minimum(1, t / 0.004) * np.exp(-t / (dur * 0.33))).astype(np.float32)
# (start s, end s, chords [bass, triad], bpm, arpeggio gain, pad gain)
Dm = [(50, [62, 65, 69]), (46, [58, 62, 65]), (53, [57, 60, 65]), (48, [55, 60, 64])]     # warm minor: Dm Bb F C
Am = [(45, [57, 60, 64]), (41, [57, 60, 65]), (48, [55, 60, 64]), (43, [55, 59, 62])]     # sadder: Am F C G
Gj = [(55, [59, 62, 67]), (52, [60, 64, 67]), (57, [60, 64, 69]), (50, [62, 66, 69])]     # flashback major: G C Am D
SEC = [(0, 42.8, Dm, 84, 0.55, 0.5), (42.8, 59.65, Am, 66, 0.35, 0.55), (59.65, 90.1, Dm, 72, 0.4, 0.5),
       (90.15, 103.9, Gj, 92, 0.6, 0.45), (103.9, 107.3, Am, 60, 0.18, 0.5), (107.4, DUR, Dm, 66, 0.3, 0.7)]
for (a, b, ch, bpm, ga, gp) in SEC:
    bar = 4 * 60 / bpm; k = 0; t = a
    while t < b - 0.2:
        bass, tri = ch[k % 4]; d = min(bar, b - t)
        place(music, pad([bass] + tri, d + 0.6), t, gp)
        step = 60 / bpm / 2
        for j in range(8):
            tt = t + j * step
            if tt >= b - 0.1: break
            m = tri[[0, 1, 2, 1, 2, 1, 0, 1][j % 8]] + (12 if j % 8 in (2, 4) else 0)
            place(music, pluck(midi(m), 0.9), tt, ga * (0.7 + 0.3 * (j % 2 == 0)))
        t += bar; k += 1
place(music, pluck(midi(62), 2.5, 0.3), 110.45, 0.9); place(music, pluck(midi(57), 3.0, 0.3), 111.6, 0.8)  # last two soft notes
i0 = int((DUR - 1.6) * SR); music[i0:] *= np.linspace(1, 0, N - i0) ** 2

def brass(fs, dur):
    n = int(dur * SR); t = np.arange(n) / SR; s = np.zeros(n)
    for f in fs:
        ph = 2 * np.pi * f * t + 0.003 * np.sin(2 * np.pi * 5 * t)
        s += sum(np.sin((k + 1) * ph) / (k + 1) ** 1.3 for k in range(8))
    a = np.minimum(1, t / 0.08) * np.minimum(1, (dur - t) / 0.15).clip(0)
    return lp_fast((s * a).astype(np.float32), 1800) / len(fs)

# ---------------- sfx ----------------
sfx = np.zeros(N, np.float32)
def noise(d): return rng.standard_normal(int(d * SR)).astype(np.float32)
def thunk(f0=90, d=0.3):
    n = int(d * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * f0 * t * (1 + 0.6 * np.exp(-t * 40))) * np.exp(-t * 14) + lp_fast(noise(d), 1200) * np.exp(-t * 30) * 0.5).astype(np.float32)
def rumble(d):
    n = int(d * SR); t = np.arange(n) / SR
    s = lp_fast(noise(d), 160) * 3 * np.minimum(1, t / 0.15) * np.exp(-t / (d * 0.45))
    return s.astype(np.float32)
def crash(d=1.2):
    n = int(d * SR); t = np.arange(n) / SR; s = np.zeros(n, np.float32)
    for k in range(14):
        tk = rng.uniform(0, d * 0.6); i = int(tk * SR); g = thunk(rng.uniform(60, 160), 0.35) * rng.uniform(0.3, 0.9)
        s[i:i + len(g)] += g[: n - i]
    s += lp_fast(noise(d), 2500) * np.exp(-t * 3) * 0.25
    return s
def cuckoo():
    out = []
    for f, d in [(740, 0.16), (587, 0.24)]:
        n = int(d * SR); t = np.arange(n) / SR
        out.append(np.sin(2 * np.pi * f * t) * np.minimum(1, t / 0.01) * np.exp(-t * 6)); out.append(np.zeros(int(0.06 * SR)))
    return np.concatenate(out).astype(np.float32)
def scrape(d=0.8):
    n = int(d * SR); t = np.arange(n) / SR
    s = noise(d) * (0.5 + 0.5 * np.sin(2 * np.pi * 13 * t)) * np.sin(np.pi * t / d)
    s = hp_fast(lp_fast(s, 5000), 1500)
    ring = np.sin(2 * np.pi * 1870 * t) * np.exp(-t * 3) * 0.2
    return (s * 0.6 + ring).astype(np.float32)
def ting():
    n = int(1.2 * SR); t = np.arange(n) / SR
    return (sum(np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, k in [(2093, 4), (3136, 6), (4186, 8)]) * 0.3).astype(np.float32)
def sting():
    n = int(2.0 * SR); t = np.arange(n) / SR
    low = np.sin(2 * np.pi * 41 * t) * np.exp(-t * 1.5) * 1.2
    hit = lp_fast(noise(2.0), 900) * np.exp(-t * 6) * 0.8
    stab = brass([midi(45), midi(48), midi(51)], 1.4); s = low + hit; s[: len(stab)] += stab * 2.2 * np.exp(-np.arange(len(stab)) / SR * 2)
    return s.astype(np.float32)
def creak(d=0.6, f0=140):
    n = int(d * SR); t = np.arange(n) / SR
    rate = f0 * (1 + 0.35 * np.sin(2 * np.pi * 1.3 * t / d))
    ph = np.cumsum(rate) / SR; pulses = (np.mod(ph, 1) < 0.08).astype(np.float32)
    s = lp_fast(pulses * (0.6 + 0.4 * rng.random(n).astype(np.float32)), 2200) * np.sin(np.pi * t / d)
    return hp_fast(s, 200) * 2.5
def snap():
    d = 0.5; n = int(d * SR); t = np.arange(n) / SR
    return (hp_fast(noise(d), 800) * np.exp(-t * 18) * 1.4 + np.pad(thunk(120, 0.4), (0, n - int(0.4 * SR))) * 0.6).astype(np.float32)
def splash(d=1.0):
    n = int(d * SR); t = np.arange(n) / SR
    s = lp_fast(noise(d), 4000) * (np.exp(-t * 4) * np.minimum(1, t / 0.01)) + lp_fast(noise(d), 400) * np.exp(-t * 7) * 1.5
    return s.astype(np.float32)
def whoosh(d=0.5):
    n = int(d * SR); t = np.arange(n) / SR
    return (lp_fast(noise(d), 1500) * np.sin(np.pi * t / d) ** 2 * 0.6).astype(np.float32)
def snore(d=1.1):
    n = int(d * SR); t = np.arange(n) / SR
    buzz = (np.mod(np.cumsum(60 + 25 * np.sin(np.pi * t / d)) / SR, 1) < 0.3).astype(np.float32)
    return (lp_fast(buzz * 0.5 + noise(d) * 0.15, 700) * np.sin(np.pi * t / d) ** 2).astype(np.float32)
def leaves(d):
    n = int(d * SR); t = np.arange(n) / SR
    return (hp_fast(lp_fast(noise(d), 6000), 2500) * (0.3 + 0.3 * np.sin(2 * np.pi * 0.7 * t) ** 2) * np.minimum(1, t / 0.4) * np.minimum(1, (d - t) / 0.4)).astype(np.float32)
def water(d):
    n = int(d * SR); t = np.arange(n) / SR
    return (lp_fast(noise(d), 900) * 0.5 + hp_fast(lp_fast(noise(d), 3000), 1200) * 0.15 * (0.6 + 0.4 * np.sin(2 * np.pi * 0.4 * t))).astype(np.float32)

F = lambda f: f / 30
def rainbed(a, b): place(sfx, water(b - a), a, 0.3)
place(sfx, whoosh(0.7), 0.55, 0.5)             # hook pull-back
place(sfx, ting(), 5.7, 0.25)                  # the coin refused
place(sfx, thunk(80, 0.35), 11.2, 0.8)         # "Namun"
place(sfx, thunk(70, 0.35), 13.6, 0.5)         # owner points
place(sfx, whoosh(0.35), 24.6, 0.6)            # snap-zoom on the owner
place(sfx, thunk(75, 0.4), 27.45, 1.0)         # "memecat"
place(sfx, whoosh(0.5), 42.8, 0.7)             # time-jump flash
for i, t in enumerate([43.0, 43.4, 43.85, 44.25]): place(sfx, snap(), t, 0.22)   # calendar pages
rainbed(42.8, 59.65)
place(sfx, creak(0.9, 120), 44.9, 0.6)         # TUTUP sign swings
place(sfx, sting(), 47.78, 0.8); place(sfx, crash(1.0), 47.8, 0.45)               # DISITA slam + notes burst
place(sfx, thunk(70, 0.4), 49.4, 0.7)          # DIJUAL sign lands
place(sfx, whoosh(0.6), 53.5, 0.35)
place(sfx, creak(0.9, 130), 59.9, 0.55)        # small restaurant sign
place(sfx, ting(), 66.9, 0.5); place(sfx, thunk(60, 0.4), 66.9, 0.7)              # recognition
place(sfx, whoosh(0.5), 90.15, 0.7)            # flashback flash
place(sfx, rumble(3.0), 93.2, 0.25)
for i in range(9): place(sfx, thunk(150 + 15 * (i % 3), 0.18), 93.0 + i * 0.52, 0.25)  # hammering
place(sfx, thunk(65, 0.45), 99.9, 1.0)         # BUNGA 0% stamp
place(sfx, ting(), 101.5, 0.3)
place(sfx, whoosh(0.5), 103.9, 0.4)
place(sfx, sting(), 106.35, 0.45)              # "Sayangnya,"
place(sfx, whoosh(0.8), 107.4, 0.5)            # reveal of the grand restaurant
place(sfx, thunk(120, 0.2), 112.5, 0.25); place(sfx, ting(), 112.55, 0.25)         # glass arrives

def write(name, x):
    x = x.copy(); fade = int(0.04 * SR); x[-fade:] *= np.linspace(1, 0, fade)
    pcm = (np.clip(x, -1, 1) * 32767).astype(np.int16)
    with wave.open(name, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
# raw stems at natural level; mix.py sets the 50% ratio against the voice
pk = max(np.abs(music).max(), 1e-6); write("music.wav", music / pk * 0.9)
pk = max(np.abs(sfx).max(), 1e-6); write("sfx.wav", sfx / pk * 0.9)
print("ok stems", N / SR)
