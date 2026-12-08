"""Turn the screencast frames written by record_demo.cjs into an MP4 of the slow-played CALIBRA task.

    python3 research_phase3/scripts/ui/assemble_demo.py <OUT dir> <output.mp4>
"""
import json
import subprocess
import sys
from pathlib import Path

d = Path(sys.argv[1])
out = Path(sys.argv[2])
fr = json.loads((d / "frames.json").read_text())
sg = json.loads((d / "segment.json").read_text())
a = sg["t0Wall"] + sg["start"] - 0.5
b = sg["t0Wall"] + sg["end"]
prev = [f for f in fr if f["t"] < a]
sel = prev[-1:] + [f for f in fr if a <= f["t"] <= b]
lines = []
for i, f in enumerate(sel):
    dur = (sel[i + 1]["t"] - max(f["t"], a)) if i + 1 < len(sel) else 1.5
    lines.append(f"file '{(d / 'raw' / f['name']).resolve()}'\nduration {max(dur, 0.001):.3f}")
lines.append(f"file '{(d / 'raw' / sel[-1]['name']).resolve()}'")
lst = d / "list.txt"
lst.write_text("\n".join(lines) + "\n")
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(lst),
                "-vf", "fps=30,scale=1440:900:flags=lanczos,format=yuv420p", "-c:v", "libx264", "-crf", "20",
                "-movflags", "+faststart", str(out)], check=True)
print(out, len(sel), "frames")
