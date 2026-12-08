#!/usr/bin/env python3
"""Build the follow-up section of the presentation (.pptx) from real artefacts only:
authentic screenshots of the running app and the output of analysis/ux_followup.py.

usage: python analysis/build_followup_slides.py RESULTS_DIR SCREENSHOT_DIR OUT.pptx

With no participant data yet (e.g. RESULTS_DIR = docs/followup/results_template) the
results slide shows empty charts marked "Awaiting participant data". Rerun after the
study with the real ux-results folder. Requires: pip install python-pptx
"""
import json
import os
import sys

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.util import Emu, Inches, Pt

if len(sys.argv) < 4:
    sys.exit(__doc__)
RES, SHOTS, OUT = sys.argv[1:4]

INK, MUTED, PURPLE, LAV, WHITE = RGBColor(0x1D, 0x1B, 0x26), RGBColor(0x59, 0x57, 0x69), RGBColor(0x70, 0x55, 0xCF), RGBColor(0xF4, 0xF1, 0xFC), RGBColor(0xFF, 0xFF, 0xFF)
prs = Presentation()
prs.slide_width, prs.slide_height = Inches(13.333), Inches(7.5)
BLANK = prs.slide_layouts[6]
W, H = prs.slide_width, prs.slide_height

summary = {}
sp = os.path.join(RES, 'ux_summary.json')
if os.path.exists(sp):
    with open(sp, encoding='utf-8') as f:
        summary = json.load(f)
n_complete = (summary.get('participant_flow') or {}).get('complete_analysed', 0)


def shot(name):
    p = os.path.join(SHOTS, name)
    return p if os.path.exists(p) else None


def slide(title, kicker='Follow-up study'):
    s = prs.slides.add_slide(BLANK)
    bg = s.background.fill
    bg.solid()
    bg.fore_color.rgb = RGBColor(0xFA, 0xF9, 0xFD)
    tb = s.shapes.add_textbox(Inches(0.6), Inches(0.35), Inches(12), Inches(0.4))
    r = tb.text_frame.paragraphs[0].add_run()
    r.text = kicker.upper()
    r.font.size, r.font.bold, r.font.color.rgb = Pt(12), True, PURPLE
    tb = s.shapes.add_textbox(Inches(0.6), Inches(0.7), Inches(12.2), Inches(0.8))
    r = tb.text_frame.paragraphs[0].add_run()
    r.text = title
    r.font.size, r.font.bold, r.font.color.rgb = Pt(30), True, INK
    return s


def bullets(s, items, x, y, w, h, size=17):
    tb = s.shapes.add_textbox(x, y, w, h)
    tf = tb.text_frame
    tf.word_wrap = True
    for i, it in enumerate(items):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        sub = it.startswith('  ')
        r = p.add_run()
        r.text = ('– ' if sub else '• ') + it.strip()
        r.font.size = Pt(size - 3 if sub else size)
        r.font.color.rgb = MUTED if sub else INK
        p.space_after = Pt(6)
        if sub:
            p.level = 1
    return tb


def picture(s, path, x, y, w=None, h=None):
    if path:
        return s.shapes.add_picture(path, x, y, width=w, height=h)
    tb = s.shapes.add_textbox(x, y, w or Inches(4), Inches(0.5))
    tb.text_frame.text = '(screenshot missing: run the capture spec)'


def caption(s, text, x, y, w):
    tb = s.shapes.add_textbox(x, y, w, Inches(0.4))
    r = tb.text_frame.paragraphs[0].add_run()
    r.text = text
    r.font.size, r.font.color.rgb = Pt(12), MUTED


def table(s, rows, x, y, w, col_w=None, size=12):
    t = s.shapes.add_table(len(rows), len(rows[0]), x, y, w, Inches(0.35) * len(rows)).table
    for i, row in enumerate(rows):
        for j, val in enumerate(row):
            c = t.cell(i, j)
            c.text = str(val)
            for p in c.text_frame.paragraphs:
                for r in p.runs:
                    r.font.size = Pt(size)
                    r.font.bold = i == 0
                    r.font.color.rgb = WHITE if i == 0 else INK
            c.fill.solid()
            c.fill.fore_color.rgb = PURPLE if i == 0 else (WHITE if i % 2 else LAV)
    if col_w:
        for j, cw in enumerate(col_w):
            t.columns[j].width = cw
    return t


# 0 divider
s = slide('Follow-up: redesigning CALIBRA CODE for less interaction fatigue', 'Part 2 · separate from the original experiment')
bullets(s, [
    'The original experiment, its data and its results are unchanged and reported separately.',
    'This section: student feedback → V2 redesign → a small formative V1-vs-V2 usability study.',
    f"Status: V2 implemented and tested; follow-up participants analysed so far: {n_complete}.",
], Inches(0.6), Inches(2.0), Inches(12), Inches(3), size=20)

# 1 feedback
s = slide('What students told us after the original study')
bullets(s, [
    'Forms felt excessively long', 'The process felt repetitive and boring', 'Students lost track of their progress midway',
    'Too much information at once; the interface felt overwhelming', 'Similar interactions and questionnaires were repeated',
    'Some became disengaged and just wanted to finish', 'It felt like an academic form, not a coding tool',
], Inches(0.6), Inches(1.7), Inches(7.2), Inches(5))
caption(s, 'Informal verbal feedback relayed by the research team. No transcripts, counts or quotations.', Inches(0.6), Inches(6.7), Inches(12))
table(s, [['Pain point', 'Design goal'], ['Long, repeated forms', 'No questionnaires between tasks'], ['Lost progress', 'Always show Task n of 4 + stage'], ['Overload', 'Progressive disclosure, one next action'], ['Form-like', 'Looks and works like a code tool']], Inches(8.1), Inches(1.9), Inches(4.7), size=13)

# 2 journey
s = slide('Original vs redesigned user journey (one version, two tasks)')
table(s, [
    ['', 'V1 (original)', 'V2 (redesign)'],
    ['Onboarding', '"How the tasks work" page', 'One 4-step card'],
    ['Per task', 'Read 3 columns → diagnose → AI → (check) → open evidence → decide → submit', 'Diagnose ▸ Suggestion ▸ (Check) ▸ Decide ▸ Submit, one button per stage'],
    ['Between tasks', '4-rating questionnaire after every task', 'None'],
    ['Evidence', 'Panel below the suggestion (closed at low support)', 'Summary beside the decision; details on demand'],
    ['Kept in both', 'Diagnosis first, adaptive checks, patch withholding, same AI, tasks, grading', ''],
], Inches(0.6), Inches(1.8), Inches(12.1), [Inches(2), Inches(5), Inches(5.1)], size=14)

# 3 hi-fi V2
s = slide('High-fidelity V2: guided assistant beside a large editor')
picture(s, shot('v2_11_task2_same_as_v1_c_evidence_decision_1440x900.png'), Inches(0.6), Inches(1.6), h=Inches(5.3))
bullets(s, ['Task n of 4 + per-task stages', 'One primary action with a hint', 'Evidence summary next to the decision', 'Accept / Edit / Reject presented equally', '"Why this check" explains each verification'], Inches(9.3), Inches(1.8), Inches(3.8), Inches(5), size=15)
caption(s, 'Screenshot of the running application (demo session), 1440×900.', Inches(0.6), Inches(6.95), Inches(8))

# 4 before/after
s = slide('Before / after: same task, same support level, same viewport')
picture(s, shot('v1_04_task2_b_check_1440x900.png'), Inches(0.4), Inches(1.7), w=Inches(6.2))
picture(s, shot('v2_11_task2_same_as_v1_b_check_1440x900.png'), Inches(6.75), Inches(1.7), w=Inches(6.2))
caption(s, 'V1 (original, restored from main) — strong support, patch withheld', Inches(0.4), Inches(5.65), Inches(6.2))
caption(s, 'V2 (redesign) — same task and check', Inches(6.75), Inches(5.65), Inches(6.2))

# 5 principles
s = slide('HCI principles behind the changes')
table(s, [
    ['Principle', 'In V2'],
    ['Visibility of system status', 'Task n of 4, stage indicator, saved / Python status, task-complete toast'],
    ['Progressive disclosure / cognitive load', 'Details and full evidence on demand; completed check collapses'],
    ['Recognition rather than recall', 'Evidence and "You said / AI says" where the decision is made'],
    ['Error prevention & user control', 'Disabled actions explain why; confirm before submit/overwrite'],
    ['Consistency, minimalist design', 'One primary button, one card style, compact questionnaire'],
    ['Neutral choice architecture', 'No nudge toward Accept, Edit or Reject'],
    ['Accessibility', 'Focus management, dialog focus trap, contrast fixes; 0 automated axe violations on V2'],
], Inches(0.6), Inches(1.8), Inches(12.1), [Inches(4), Inches(8.1)], size=14)

# 6 method
s = slide('Follow-up method: small formative within-subjects comparison')
bullets(s, [
    'RQ: can a streamlined interface reduce interaction fatigue while preserving meaningful verification?',
    'Target n = 6 volunteers; each does 2 tasks in V1 and 2 in V2 (all adaptive condition)',
    '  Order counterbalanced by the server: 3 × V1→V2, 3 × V2→V1; task set X first, Y second',
    '  Each version: one correct and one incorrect AI suggestion',
    'Same questionnaire after each version: SUS + 5 targeted items + 3 objective probes',
    '  V1 keeps its per-task questions; V2 has none. Final: preference incl. "no preference"',
    'Logged: workflow & debugging time, first/final decision time, verification, reliance, final correctness, interactions',
    'Analysis: paired medians, individual differences, preference counts. No significance claims.',
], Inches(0.6), Inches(1.7), Inches(12.2), Inches(5.3), size=17)

# 7 results
s = slide('Follow-up results' + ('' if n_complete else ' (awaiting participant data)'))
figs = [('fig_ux_effort.png', 'RQ1 effort & repetitiveness'), ('fig_ux_paired_core.png', 'RQ2/RQ3 SUS & decision quality'), ('fig_ux_time.png', 'Time per version'), ('fig_ux_preferences.png', 'Preferences')]
pos = [(Inches(0.4), Inches(1.6)), (Inches(6.8), Inches(1.6)), (Inches(0.4), Inches(4.45)), (Inches(6.8), Inches(4.45))]
for (f, label), (x, y) in zip(figs, pos):
    p = os.path.join(RES, f)
    picture(s, p if os.path.exists(p) else None, x, y, w=Inches(6.1))
caption(s, f'n = {n_complete} complete participants. Generated by analysis/ux_followup.py from genuine responses only.' if n_complete else 'Charts fill automatically from analysis/ux_followup.py once participants have completed the study.', Inches(0.4), Inches(7.1), Inches(12.5))
if summary.get('measures') and n_complete:
    s2 = slide('Follow-up results: paired medians (formative)')
    keep = ['ux_effort', 'ux_repetitive', 'sus', 'ux_engaged', 'ux_progress', 'ux_evidence', 'workflow_s', 'debugging_s', 'appropriate', 'overreliance', 'final_correct']
    rows = [['Measure', 'n', 'V1 median', 'V2 median', 'Favours V2', 'Favours V1']]
    for m in summary['measures']:
        if m['key'] in keep:
            rows.append([m['label'], m['n_pairs'], m['v1_median'] if m['v1_median'] is not None else '–', m['v2_median'] if m['v2_median'] is not None else '–', m.get('favours_v2', 'n/a'), m.get('favours_v1', 'n/a')])
    table(s2, rows, Inches(0.6), Inches(1.6), Inches(12.1), [Inches(6.1), Inches(0.8), Inches(1.3), Inches(1.3), Inches(1.3), Inches(1.3)], size=12)

# 8 limitations
s = slide('Limitations and next steps')
bullets(s, [
    'Small voluntary sample (n ≈ 6): formative evidence, not general superiority',
    'Whole-experience comparison: layout and questionnaire workflow changed together',
    'Task sets not perfectly matched; set X always first',
    'Shared screens (setup, questionnaires) use the V2 style for both versions; onboarding not compared',
    'Progress probe can be read from the progress bar (a discoverability measure)',
    'Moderator not blind; interaction logs are supporting evidence only',
    'Next: larger counterbalanced study, assistive-technology testing, separate evaluation of each change',
], Inches(0.6), Inches(1.7), Inches(12.2), Inches(5.3), size=18)

prs.save(OUT)
print(f'wrote {OUT} ({len(prs.slides)} slides, {n_complete} participants)')
