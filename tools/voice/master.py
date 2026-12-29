"""Master one trimmed, dry pilot call. Requires NumPy, SciPy and FFmpeg."""
import argparse
from pathlib import Path
import subprocess

import numpy as np
from scipy.signal import fftconvolve

args = argparse.ArgumentParser(description=__doc__)
args.add_argument("take", type=Path)
args.add_argument("output", type=Path)
opts = args.parse_args()
pcm = ["-ar", "48000", "-ac", "1", "-f", "f32le"]
ffmpeg = ["ffmpeg", "-loglevel", "error"]
raw = subprocess.check_output([*ffmpeg, "-i", opts.take, *pcm, "-"])
x = np.frombuffer(raw, "<f4").astype(float)
if len(x) < 4800 or not np.any(x):
    args.error("Expected a non-silent take at least 100 ms long")
h = np.loadtxt(Path(__file__).with_name("radio.txt"))
y = fftconvolve(x, h, "same")
for _ in range(6):
    y = np.clip(y * .118 / np.sqrt(np.mean(y * y)), -.36, .36)
y[:480] *= np.linspace(0, 1, 480)
y[-960:] *= np.linspace(1, 0, 960)
subprocess.run([*ffmpeg, "-n", *pcm, "-i", "-", "-b:a", "112k", opts.output],
               input=y.astype("<f4").tobytes(), check=True)
