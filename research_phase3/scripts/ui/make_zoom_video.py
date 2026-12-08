"""Builds the zoomed product demo (presentation/calibra_demo_zoom.mp4) from the screencast written by
capture_case_study.cjs in VIDEO mode (2880x1800 window, page at 200%, local demo-mode server).

    python3 research_phase3/scripts/ui/make_zoom_video.py <case_video dir>

Each phase logged by the capture script gets a zoom region around the component in focus; the camera
eases between regions. Captions are drawn here; the recorded interface itself is not altered.
"""
import json
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

D = Path(sys.argv[1]) / "original"
OUT = Path(__file__).resolve().parents[2] / "presentation" / "calibra_demo_zoom.mp4"
m = json.loads((D / "meta.json").read_text())
t0, frames = m["t0"], m["frames"]
ph = {p["name"]: p for p in m["phases"]}
W, H, FPS = 1920, 1200, 30
SW, SH = Image.open(D / "frames" / frames[0]["name"]).size  # 2880 x 1800
AR = SW / SH
FONT = ImageFont.truetype("/usr/share/fonts/truetype/crosextra/Carlito-Bold.ttf", 46)
SMALL = ImageFont.truetype("/usr/share/fonts/truetype/crosextra/Carlito-Regular.ttf", 28)

CAPTIONS = {
    "overview": "CALIBRA CODE: the real study interface (beginner, risky AI suggestion)",
    "diagnosis": "1  The student writes their own diagnosis before seeing any AI advice",
    "withheld": "2  Risk is high (checker warning, beginner): the AI patch is withheld",
    "check": "3  One targeted question about the flagged line",
    "feedback": "4  Immediate feedback, then the patch is revealed",
    "evidence": "5  The patch passes all 3 visible tests, but the checker flags line 6",
    "decide": "6  Only then can the student decide: here, Reject the wrong patch",
}


def region(rect, min_w=1500, pad=90):
    """Zoom box (x0, y0, x1, y1) in source pixels around a logged rect, with the source aspect ratio."""
    x, y, w, h = rect["x"], rect["y"], rect["width"], rect["height"]
    rw = max(min_w, w + 2 * pad, (h + 2 * pad) * AR)
    rh = rw / AR
    cx, cy = x + w / 2, y + h / 2
    x0 = min(max(cx - rw / 2, 0), SW - rw)
    y0 = min(max(cy - rh / 2, 0), SH - rh)
    return (x0, y0, x0 + rw, y0 + rh)


FULL = (0, 0, SW, SH)
# Timeline: (source start, source end, caption key, zoom region). The withheld notice is the top of the
# AI panel, so its region is anchored to the top of that rect rather than its (very tall) centre.
wr = ph["withheld"]["rect"]
segs = [
    (ph["diagnosis"]["t"] - t0 - 0.2, ph["diagnosis"]["t"] - t0 + 0.9, "overview", FULL),
    (ph["diagnosis"]["t"] - t0 + 0.9, ph["diagnosis"]["t"] - t0 + 2.1, "diagnosis", region(ph["diagnosis"]["rect"])),  # ends before the click on Get AI suggestion
    (ph["withheld"]["t"] - t0, ph["check"]["t"] - t0, "withheld", region({"x": wr["x"], "y": wr["y"] + 300, "width": wr["width"], "height": 700})),
    (ph["check"]["t"] - t0, ph["feedback"]["t"] - t0, "check", region(ph["check"]["rect"])),
    (ph["feedback"]["t"] - t0, ph["evidence"]["t"] - t0, "feedback", region(ph["feedback"]["rect"])),
    (ph["evidence"]["t"] - t0, ph["decide"]["t"] - t0, "evidence", region(ph["evidence"]["rect"])),
    (ph["decide"]["t"] - t0, ph["end"]["t"] - t0, "decide", region(ph["decide"]["rect"])),
]
cache = {}


def frame_at(t):
    lo, hi = 0, len(frames) - 1
    while lo < hi:
        mid = (lo + hi + 1) // 2
        if frames[mid]["t"] - t0 <= t:
            lo = mid
        else:
            hi = mid - 1
    name = frames[lo]["name"]
    if name not in cache:
        cache.clear()
        cache[name] = Image.open(D / "frames" / name).convert("RGB")
    return cache[name]


def ease(u):
    return 4 * u ** 3 if u < 0.5 else 1 - (-2 * u + 2) ** 3 / 2


def lerp(a, b, u):
    return tuple(x + (y - x) * u for x, y in zip(a, b))


proc = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS),
                         "-i", "-", "-c:v", "libx264", "-crf", "19", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(OUT)], stdin=subprocess.PIPE)
prev_box = FULL
total = 0
for i, (a, b, key, box) in enumerate(segs):
    n = int(round((b - a) * FPS))
    for k in range(n):
        t = a + k / FPS
        u = min(1.0, (k / FPS) / 0.8)  # 0.8 s camera move into this segment's region
        cur = lerp(prev_box, box, ease(u)) if i else box
        im = frame_at(t).crop(tuple(int(round(v)) for v in cur)).resize((W, H), Image.LANCZOS)
        d = ImageDraw.Draw(im, "RGBA")
        cap = CAPTIONS[key]
        tw = d.textlength(cap, font=FONT)
        d.rounded_rectangle([40, H - 130, 40 + tw + 60, H - 40], radius=18, fill=(45, 42, 74, 235))
        d.text((70, H - 85), cap, font=FONT, fill=(255, 255, 255), anchor="lm")
        lab = "Recorded locally in demo mode · no participant data"
        lw = d.textlength(lab, font=SMALL)
        d.rounded_rectangle([40, 70, 40 + lw + 40, 118], radius=12, fill=(255, 255, 255, 225))
        d.text((60, 94), lab, font=SMALL, fill=(74, 85, 104), anchor="lm")
        proc.stdin.write(im.tobytes())
        total += 1
    prev_box = box
# hold the last frame for 1.2 s
for _ in range(int(1.2 * FPS)):
    proc.stdin.write(im.tobytes())
    total += 1
proc.stdin.close()
proc.wait()
print(OUT, f"{total / FPS:.1f} s")
