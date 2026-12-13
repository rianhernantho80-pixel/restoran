#!/usr/bin/env python3
"""Level-locked mix.  python3 mix.py voice.mp3 music.wav sfx.wav [--out mix_raw.wav]

Voice is untouched. Music = 50 % of the voice's gated RMS (-6 dB). SFX = 50 % (or less, if the
peak cap bites): SFX peaks never exceed 0.7x the voice peak. No ducking, no compression:
one linear gain per stem, then ONE linear gain + peak limiter on the sum (ratios unchanged).
Prints measured levels; confirm music = -6.0 dB vs voice and SFX <= -6.0 dB.
"""
import sys, subprocess, numpy as np, wave
SR = 48000
def load(p):
    raw = subprocess.run(["ffmpeg","-v","error","-i",p,"-ac","1","-ar",str(SR),"-f","f32le","-"],capture_output=True).stdout
    return np.frombuffer(raw, np.float32).copy()
def gated_rms(x, win=0.4, gate_db=-40):
    n = int(win*SR)
    if len(x) < n: return float(np.sqrt(np.mean(x**2))+1e-12)
    fr = x[:len(x)//n*n].reshape(-1, n); r = np.sqrt((fr**2).mean(1))+1e-12
    keep = r > r.max()*10**(gate_db/20)
    return float(np.sqrt((fr[keep]**2).mean())) if keep.any() else float(r.mean())
db = lambda a: 20*np.log10(max(a,1e-12))
args = sys.argv[1:]; out = "mix_raw.wav"
if "--out" in args:
    i = args.index("--out"); out = args[i+1]; del args[i:i+2]
voice, music, sfx = load(args[0]), load(args[1]), load(args[2])
N = len(voice); fit = lambda x: np.pad(x[:N], (0, max(0, N-len(x))))
music, sfx = fit(music), fit(sfx)
rv = gated_rms(voice); vpk = float(np.abs(voice).max())
gm = 0.5*rv/gated_rms(music)                              # music -> exactly 50 % of voice RMS
gs = 0.5*rv/gated_rms(sfx)                                # sfx -> 50 % RMS
gs = min(gs, 0.7*vpk/max(float(np.abs(sfx).max()),1e-9))  # ...peaks capped at 0.7x voice peak
mix = voice + music*gm + sfx*gs
pk = float(np.abs(mix).max()); g = 0.89/pk if pk > 0.89 else 1.0   # one linear gain keeps ratios
mix *= g; mix = np.clip(mix, -0.98, 0.98)
print(f"voice gated RMS {db(rv*g):6.1f} dBFS | voice peak {db(vpk*g):6.1f} dBFS")
print(f"music vs voice  {db(gated_rms(music*gm)/rv):6.1f} dB   (target -6.0)")
print(f"sfx   vs voice  {db(gated_rms(sfx*gs)/rv):6.1f} dB   (target <= -6.0) | sfx peak {db(float(np.abs(sfx*gs).max())/vpk):.1f} dB vs voice peak (cap -3.1)")
pcm = (mix*32767).astype(np.int16)
with wave.open(out,"wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print("wrote", out, f"{N/SR:.2f}s")
