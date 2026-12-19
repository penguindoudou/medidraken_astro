#!/usr/bin/env python3
"""Join PNG frames into one looping animated WebP (called by capture.mjs).

usage: frames-to-webp.py OUT.webp FRAMES_DIR WIDTH MS_PER_FRAME
The first frame shows for 0.8 s and the last for 1.8 s, so the start and end
states are easy to see. The file is kept under 150 KB (lower quality, then smaller). Needs Pillow (python3 -m pip install pillow).
"""
import sys
from pathlib import Path
from PIL import Image

out, frames_dir, width, ms = sys.argv[1], Path(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4])
files = sorted(frames_dir.glob("*.png"))
if not files:
    sys.exit("no frames")
frames = []
for f in files:
    im = Image.open(f).convert("RGB")
    h = round(im.height * width / im.width)
    frames.append(im.resize((width, h), Image.LANCZOS))
durations = [ms] * len(frames)
durations[0] = max(ms, 800)
durations[-1] = max(ms, 1800)
# Keep it under 150 KB for phones: lower the quality, then the size, until it fits.
MAX = 150 * 1024
for quality, scale in ((72, 1), (60, 1), (50, 1), (50, 0.85), (45, 0.7)):
    fr = frames if scale == 1 else [f.resize((round(f.width * scale), round(f.height * scale)), Image.LANCZOS) for f in frames]
    fr[0].save(out, save_all=True, append_images=fr[1:], duration=durations, loop=0, quality=quality, method=4)
    if Path(out).stat().st_size <= MAX:
        break
