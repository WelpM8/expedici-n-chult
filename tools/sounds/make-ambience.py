"""Genera los sonidos de ambiente del módulo (sounds/*.ogg) por síntesis: ruido filtrado, gotas, truenos y cantos.
No usa grabaciones. Uso: python3 tools/sounds/make-ambience.py <carpeta de salida>  (pide numpy, scipy y ffmpeg)."""
import subprocess, sys
import numpy as np
from scipy.signal import butter, sosfilt

SR, LEN, FADE = 32000, 24, 3
N = SR * (LEN + FADE)
rng = np.random.default_rng(1492)
t = np.arange(N) / SR

def band(x, lo=None, hi=None, order=2):
    if lo and hi: sos = butter(order, [lo, hi], "bandpass", fs=SR, output="sos")
    elif hi: sos = butter(order, hi, "lowpass", fs=SR, output="sos")
    else: sos = butter(order, lo, "highpass", fs=SR, output="sos")
    return sosfilt(sos, x)

noise = lambda: rng.standard_normal(N)
def slow(rate, lo, hi):
    """Curva lenta al azar entre lo y hi."""
    k = max(4, int(N / SR * rate) + 3)
    y = np.interp(np.linspace(0, k - 1, N), np.arange(k), rng.random(k))
    return lo + (hi - lo) * band(y - y.mean(), hi=max(0.2, rate * 2), order=1) / 1.0 + (hi - lo) * y.mean()

def rain(drops, body):
    x = band(noise(), 900, 7500) * 0.10 * body + band(noise(), 200, 900) * 0.10 * body
    n = int(drops * N / SR)
    for p, a, f in zip(rng.integers(0, N - 900, n), rng.random(n) ** 3, rng.uniform(1500, 5200, n)):
        k = np.arange(700)
        x[p:p + 700] += a * 0.20 * np.sin(2 * np.pi * f * k / SR) * np.exp(-k / 90)
    return x * slow(0.25, 0.85, 1.1)

def wind(level):
    g = slow(0.35, 0.25, 1.0)
    return (band(noise(), 120, 520) * 0.5 + band(noise(), 500, 1300) * 0.14 * g) * g * level

def thunder(at, power):
    x, i = np.zeros(N), int(at * SR)
    n = min(N - i, int(5.5 * SR)); k = np.arange(n) / SR
    roll = sum(np.exp(-((k - c) ** 2) / w) * a for c, w, a in [(0.15, 0.02, 1.0), (0.7, 0.12, 0.7), (1.6, 0.4, 0.5), (2.9, 0.9, 0.3)])
    x[i:i + n] = band(rng.standard_normal(n), hi=130, order=3) * roll * power * 3.2 + band(rng.standard_normal(n), 130, 600) * np.exp(-k * 5) * power * 0.35
    return x

def crickets(f, rate, level):
    pulse = (np.sin(2 * np.pi * rate * t) > 0.25).astype(float) * (np.sin(2 * np.pi * 0.55 * t + rng.random() * 6) > -0.2)
    return np.sin(2 * np.pi * f * t) * band(pulse, hi=90, order=1) * level

def frogs(count, level):
    x = np.zeros(N)
    for p in rng.integers(0, N - SR, count):
        f, reps = rng.uniform(230, 520), rng.integers(2, 6)
        for r in range(reps):
            s, n = p + int(r * SR * 0.17), int(SR * 0.10); k = np.arange(n) / SR
            if s + n < N: x[s:s + n] += np.sign(np.sin(2 * np.pi * f * k)) * np.sin(np.pi * k / 0.10) ** 2 * level
    return band(x, 180, 1800)

def birds(count, level):
    x = np.zeros(N)
    for p in rng.integers(0, N - 2 * SR, count):
        f0, up, reps = rng.uniform(1400, 3400), rng.uniform(-900, 1100), rng.integers(1, 5)
        for r in range(reps):
            s, n = p + int(r * SR * 0.24), int(SR * 0.15); k = np.arange(n) / SR
            if s + n < N: x[s:s + n] += np.sin(2 * np.pi * (f0 * k + up * k * k / 0.3)) * np.sin(np.pi * k / 0.15) ** 2 * level * rng.uniform(0.4, 1)
    return x

SOUNDS = {
    "drizzle": lambda: rain(45, 0.55) + birds(5, 0.03),
    "rain": lambda: rain(170, 1.5) + wind(0.08),
    "storm": lambda: rain(230, 2.0) + wind(0.35) + thunder(3.5, 0.9) + thunder(14.5, 0.55),
    "wind": lambda: wind(0.7),
    "jungle": lambda: band(noise(), 2500, 6500) * 0.012 + crickets(4650, 31, 0.018) + crickets(5300, 23, 0.010) + birds(34, 0.10) + frogs(4, 0.02),
    "night": lambda: band(noise(), 300, 900) * 0.02 + crickets(4150, 17, 0.045) + crickets(4800, 21, 0.028) + crickets(3600, 12, 0.020) + frogs(22, 0.10),
}
out = sys.argv[1]
for name, make in SOUNDS.items():
    x = make(); f = SR * FADE; m = SR * LEN
    ramp = np.sin(np.linspace(0, np.pi / 2, f))
    y = x[:m].copy(); y[:f] = x[:f] * ramp + x[m:m + f] * ramp[::-1]   # bucle sin corte
    y = np.tanh(y / (np.sqrt((y ** 2).mean()) * 6.5)) * 0.8
    pcm = (y * 32767).astype("<i2").tobytes()
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "s16le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "libvorbis", "-q:a", "2", f"{out}/{name}.ogg"], input=pcm, check=True)
    print(name, round(float(np.abs(y).max()), 2), round(float(np.sqrt((y ** 2).mean())), 3))
