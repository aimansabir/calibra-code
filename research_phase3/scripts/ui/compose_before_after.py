"""Side-by-side before/after composites + annotated originals (Phase 3 redesign artefact).
Before = original UI (main). After = phase-three-ui-refinement branch. Same scripted demo
session, same viewport (1440x900). Redesign is UNVALIDATED - no participant used it."""
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
R = Path(__file__).resolve().parents[2]
O, N = R/"screenshots/original", R/"screenshots/redesigned"
BA, AN = R/"screenshots/before_after", R/"screenshots/annotated"
BA.mkdir(exist_ok=True); AN.mkdir(exist_ok=True)
def font(s):
    for f in ["/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"]:
        try: return ImageFont.truetype(f, s)
        except OSError: pass
    return ImageFont.load_default()
PAIRS = [
 ("B_t07_adaptive_f_evidence_open_1440x900.png", "R1/R2: evidence summary & warning surfaced (count-peaks, wrong AI patch)"),
 ("B_t07_adaptive_e_check_feedback_1440x900.png", "R4: 'why this check' explanation (strong support)"),
 ("A_t04_adaptive_f_evidence_open_1440x900.png", "R1/R2: evidence on failing patch (letter-grade)"),
 ("B_t06_adaptive_f_evidence_open_1440x900.png", "R1/R2: medium support evidence check (course-averages)"),
 ("B_t02_direct_h_decided_tests_1440x900.png", "R1: test tables labelled 'your code' vs 'AI patch'"),
 ("A_t04_adaptive_d_suggestion_1440x900.png", "R3: decision note before Accept"),
 ("B_t07_adaptive_d_suggestion_1440x900.png", "R3: decision note before Accept"),
]
made = []
for fn, cap in PAIRS:
    a, b = O/fn, N/fn
    if not (a.exists() and b.exists()): print("skip", fn); continue
    A, B = Image.open(a).convert("RGB"), Image.open(b).convert("RGB")
    h = max(A.height, B.height); W = A.width + B.width + 30
    C = Image.new("RGB", (W, h + 110), "white"); d = ImageDraw.Draw(C)
    d.text((10, 8), "BEFORE (original UI, as used by participants)", fill="#4A5568", font=font(26))
    d.text((A.width + 40, 8), "AFTER (redesign proposal - NOT evaluated with participants)", fill="#7B4FC9", font=font(26))
    C.paste(A, (0, 50)); C.paste(B, (A.width + 30, 50))
    d.text((10, h + 62), cap, fill="black", font=font(24))
    out = BA/("ba_" + fn); C.save(out); made.append(out.name)
# annotated originals: full-page captures at 1.5x scale. Callout positions were read off the
# rendered image; banner text lists the findings (see 06_ui_ux_evaluation.md).
ANN = {
 "B_t07_adaptive_f_evidence_open_1440x900.png": (
   [((1548, 1729), "1"), ((508, 1469), "2"), ((1525, 1898), "3")],
   ["1 Evidence collapsed; the only cue (1 checker warning) is inside, below the fold",
    "2 This table tests YOUR code; the AI patch has a separate, identical-looking table (the wrong patch passes all of it)",
    "3 Accept / Edit / Reject have equal weight; nothing links the 'Not quite' feedback to the decision"]),
}
for fn, (marks, notes) in ANN.items():
    p = O/fn
    if not p.exists(): continue
    im = Image.open(p).convert("RGB")
    bh = 50 + 40*len(notes)
    C = Image.new("RGB", (im.width, im.height + bh), "white"); C.paste(im, (0, bh)); d = ImageDraw.Draw(C)
    d.text((15, 10), "Annotated original UI (as used by participants)", fill="black", font=font(28))
    for i, t in enumerate(notes): d.text((15, 50 + 40*i), t, fill="#D7263D", font=font(26))
    for (x, y), t in marks:
        y += bh
        d.ellipse((x-30, y-30, x+30, y+30), fill="#D7263D")
        d.text((x-9, y-17), t, fill="white", font=font(30))
    C.save(AN/("ann_" + fn)); made.append("ann_" + fn)
print("\n".join(made))
