"""Builds the cropped / annotated screenshots used by the improved presentation (build_deck_v2.cjs).

Input: the element captures written by capture_case_study.cjs (local demo-mode server, demo strip hidden).
    python3 research_phase3/scripts/ui/build_v2_assets.py <case_study dir>
Output: research_phase3/presentation/v2_assets/
Markers and outlines are drawn on top of unmodified screenshots; positions come from the DOM boxes
logged by the capture script (meta.json), not from guesses.
"""
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

SRC = Path(sys.argv[1])
OUT = Path(__file__).resolve().parents[2] / "presentation" / "v2_assets"
OUT.mkdir(parents=True, exist_ok=True)
O, N = SRC / "original", SRC / "redesign"
FONT = "/usr/share/fonts/truetype/crosextra/Carlito-Bold.ttf"
PURPLE, TEAL, RED, AMBER = (123, 79, 201), (16, 163, 158), (215, 38, 61), (232, 163, 61)


def load(p):
    return Image.open(p).convert("RGB")


def save(im, name, q=90):
    path = OUT / name
    if name.endswith(".jpg"):
        im.save(path, quality=q, optimize=True)
    else:
        im.save(path, optimize=True)
    print(name, im.size)


def outline(d, box, col, w=8, r=18):
    d.rounded_rectangle(box, radius=r, outline=col, width=w)


def marker(d, cx, cy, n, col, size=112):
    f = ImageFont.truetype(FONT, int(size * 0.62))
    d.ellipse([cx - size / 2, cy - size / 2, cx + size / 2, cy + size / 2], fill=col, outline=(255, 255, 255), width=8)
    d.text((cx, cy + 2), str(n), font=f, fill=(255, 255, 255), anchor="mm")


# Title hero: the real workspace on a risky suggestion (strong support, patch withheld)
save(load(O / "ws_strong_viewport.png").resize((2400, 1500), Image.LANCZOS), "hero_workspace.jpg")

# Three conditions, same scroll point: AI panel from the suggested patch to the end of the check
save(load(O / "cond_direct_ai.png").crop((0, 30, 808, 713)), "cond_direct.png")
save(load(O / "cond_always_ai.png").crop((0, 672, 808, 1810)), "cond_always.png")
save(load(O / "cond_adaptive_ai.png").crop((0, 672, 808, 1700)), "cond_adaptive.png")

# Problem: the wrong patch passes all visible tests; the only cue is the checker line
ev = load(O / "evidence_open.png")
d = ImageDraw.Draw(ev)
outline(d, (14, 170, 794, 522), TEAL, 6)
outline(d, (14, 532, 794, 772), RED, 6)
save(ev, "problem_evidence.png")

# HCI principles: full workspace with numbered components
meta = json.loads((O / "meta.json").read_text())
bx = meta["boxes"]["ws_strong_full"]
full = load(O / "ws_strong_full.png").crop((0, 0, 2880, 3200))
d = ImageDraw.Draw(full)


def b2(k, pad=6):
    b = bx[k]
    return (2 * b["x"] - pad, 2 * b["y"] - pad, 2 * (b["x"] + b["w"]) + pad, 2 * (b["y"] + b["h"]) + pad)


items = [
    (1, (2150, 4, 2876, 72), TEAL),  # status chips: Python ready / All progress saved
    (2, b2("compare"), PURPLE),  # your diagnosis next to the AI diagnosis
    (3, b2("withheld"), PURPLE),  # patch withheld
    (4, b2("check"), TEAL),  # one targeted question
    (5, (2 * 1025 - 6, 2 * 1445 - 6, 2 * 1413 + 6, 2 * 1580), RED),  # decisions locked until the check
    (7, (2 * 390, 2 * 51, 2 * 633, 2 * 123), TEAL),  # Run code / Run tests buttons
]
for n, box, col in items:
    outline(d, box, col, 10)
for n, box, col in items:
    cx = box[0] - 40 if box[0] > 80 else box[2] + 40
    cy = box[1] + 40 if box[1] > 40 else box[3] + 50
    if n == 1:
        cx, cy = box[0] - 75, 38 + 30
    if n == 7:
        cx, cy = box[0] - 45, (box[1] + box[3]) / 2
    marker(d, cx, cy, n, col)
# task panel: objective, examples, constraints always visible (recognition)
tb = (2 * 11 - 6, 2 * 49, 2 * 311 + 6, 2 * 330)
outline(d, tb, PURPLE, 10)
marker(d, tb[2] + 20, tb[1] + 50, 2, PURPLE)
save(full, "hci_workspace.jpg", q=88)
def feedback_top(im):
    """First row containing the green 'Correct.' feedback text."""
    px = im.load()
    for y in range(im.height // 2, im.height):
        if sum(1 for x in range(0, im.width, 2) if px[x, y][1] > 110 and px[x, y][0] < 60 and px[x, y][2] < 110) > 3:
            return y
    raise SystemExit("feedback text not found")


fb = load(O / "check_feedback.png")
fy = feedback_top(fb) - 34
save(fb.crop((0, fy, fb.width, fb.height)), "hci_feedback.png")
save(load(O / "decision_panel.png"), "hci_decision.png")

# UI evaluation crops (original interface)
save(load(O / "tests_tab.png").crop((0, 0, 1378, 478)), "u2_your_tests.png")
save(load(O / "evidence_open.png").crop((0, 0, 808, 545)), "u2_patch_tests.png")
save(load(O / "check_feedback.png"), "u3_feedback.png")

# Redesign before / after (same scripted session on both builds)
save(load(O / "tests_tab.png").crop((0, 0, 1378, 478)), "r1_before.png")
save(load(N / "tests_tab.png").crop((0, 0, 1378, 520)), "r1_after.png")
save(load(O / "evidence_open.png"), "r2_before.png")
save(load(N / "evidence_open.png"), "r2_after.png")
save(load(O / "decision_panel.png"), "r3_before.png")
save(load(N / "decision_panel.png"), "r3_after.png")
save(load(O / "check_before.png").crop((0, 0, 808, 300)), "r4_before.png")
save(load(N / "check_before.png").crop((0, 0, 808, 400)), "r4_after.png")
