#!/usr/bin/env python3
"""Follow-up formative usability study (V1 original vs V2 redesign).

Reads the follow-up study's own DATA_DIR (never the main study's data), keeps
non-demo participants with study == 'ux', and writes:

  <out>/ux_participants.csv     one row per participant x version (paired data)
  <out>/ux_summary.md           medians, paired differences, "k of n" counts, comments
  <out>/ux_summary.json         the same numbers for the slide builder
  <out>/fig_ux_*.png            paired dot plots (one line per participant)

Optional: an observer sheet CSV (see docs/ux_followup_protocol.md) with columns
participant,version,help_requests,confusion_moments,notes. Observer counts are
merged in as recorded; nothing is imputed.

This is a small formative evaluation (planned n = 6). The script reports
descriptive statistics and per-participant direction only. A Wilcoxon signed-rank
p-value is printed for transparency but marked as not a basis for claims.

usage: python3 analysis/ux_followup.py DATA_DIR OUT_DIR [observer.csv] [--include-demo]
"""
import csv
import json
import os
import statistics as st
import sys
from collections import defaultdict

args = [a for a in sys.argv[1:] if not a.startswith('--')]
INCLUDE_DEMO = '--include-demo' in sys.argv
if len(args) < 2:
    sys.exit(__doc__)
DATA, OUT = args[0], args[1]
OBS = args[2] if len(args) > 2 else None
os.makedirs(OUT, exist_ok=True)


def read(name):
    p = os.path.join(DATA, f'{name}.jsonl')
    if not os.path.exists(p):
        return []
    with open(p, encoding='utf-8') as f:
        return [json.loads(l) for l in f if l.strip()]


# participants.jsonl is append-only: later rows add fields (e.g. completedAt).
people = {}
for r in read('participants'):
    people.setdefault(r['id'], {}).update(r)
people = {k: v for k, v in people.items() if v.get('study') == 'ux' and (INCLUDE_DEMO or not v.get('isDemo'))}
complete = {k: v for k, v in people.items() if v.get('completedAt')}

attempts = [a for a in read('attempts') if a.get('participantId') in complete and a.get('study') == 'ux']
surveys = [s for s in read('surveys') if s.get('participantId') in complete and s.get('study') == 'ux']
events = [e for e in read('events') if e.get('participantId') in complete and e.get('study') == 'ux']

SUS = [f'sus_{i}' for i in range(1, 11)]
TARGET = ['ux_effort', 'ux_repetitive', 'ux_engaged', 'ux_progress', 'ux_evidence', 'ux_check_useful', 'ux_next_action']

obs = {}
if OBS and os.path.exists(OBS):
    with open(OBS, newline='', encoding='utf-8') as f:
        for r in csv.DictReader(f):
            obs[(r['participant'].strip(), r['version'].strip().lower())] = r

rows = []
for pid, p in sorted(complete.items()):
    for ui in ('v1', 'v2'):
        at = [a for a in attempts if a['participantId'] == pid and a.get('ui') == ui]
        sv = next((s for s in surveys if s['participantId'] == pid and s['kind'] == 'ux_feedback' and s.get('ui') == ui), None)
        ev = [e for e in events if e['participantId'] == pid and e.get('ui') == ui and e.get('stepKind') == 'task']
        presses = [e for e in ev if e['type'] == 'ui_press']
        dead = [e for e in presses if e['payload'].get('disabled') or not e['payload'].get('control')]
        dec_s = [
            (__import__('datetime').datetime.fromisoformat(a['decisionAt'].replace('Z', '+00:00')) - __import__('datetime').datetime.fromisoformat(a['startedAt'].replace('Z', '+00:00'))).total_seconds()
            for a in at
            if a.get('decisionAt')
        ]
        o = obs.get((pid, ui), {})
        r = {
            'participant': pid,
            'version': ui,
            'position': (p.get('uiOrder') or []).index(ui) + 1 if ui in (p.get('uiOrder') or []) else '',
            'proficiency': p.get('proficiency', ''),
            'tasks': len(at),
            'task_time_s_total': round(sum(a['completionMs'] for a in at) / 1000, 1),
            'time_to_first_decision_s_mean': round(st.mean(dec_s), 1) if dec_s else '',
            'appropriate_decisions': sum(a['reliance'] == 'appropriate' for a in at),
            'overreliance': sum(a['reliance'] == 'over' for a in at),
            'final_code_correct': sum(bool(a['finalCorrect']) for a in at),
            'ui_presses': len(presses),
            'dead_presses': len(dead),
            'evidence_probe_correct': (sv or {}).get('scores', {}).get('probeEvidenceCorrect', ''),
            'progress_probe_correct': (sv or {}).get('scores', {}).get('probeProgressCorrect', ''),
            'sus': (sv or {}).get('scores', {}).get('sus', ''),
            **{k: (sv or {}).get('responses', {}).get(k, '') for k in TARGET},
            'help_requests': o.get('help_requests', ''),
            'confusion_moments': o.get('confusion_moments', ''),
            'comment': (sv or {}).get('responses', {}).get('comment', ''),
        }
        rows.append(r)

fields = list(rows[0].keys()) if rows else ['participant', 'version']
with open(os.path.join(OUT, 'ux_participants.csv'), 'w', newline='', encoding='utf-8') as f:
    w = csv.DictWriter(f, fieldnames=fields)
    w.writeheader()
    w.writerows(rows)

# Paired summaries. lower_is_better decides which direction counts as "better in V2".
MEASURES = [
    ('task_time_s_total', 'Task time, 2 tasks (s)', True),
    ('time_to_first_decision_s_mean', 'Time to decision per task (s)', True),
    ('dead_presses', 'Dead presses (disabled / non-interactive)', True),
    ('ui_presses', 'All presses during tasks', True),
    ('help_requests', 'Help requests (observer)', True),
    ('confusion_moments', 'Confusion moments (observer)', True),
    ('evidence_probe_correct', 'Evidence probe correct (0/1)', False),
    ('progress_probe_correct', 'Progress probe correct (0/1)', False),
    ('appropriate_decisions', 'Appropriate AI decisions (of 2)', False),
    ('sus', 'SUS (0-100)', False),
    ('ux_effort', 'Mental effort (1-7)', True),
    ('ux_repetitive', 'Felt repetitive (1-7)', True),
    ('ux_engaged', 'Stayed engaged (1-7)', False),
    ('ux_progress', 'Knew where I was (1-7)', False),
    ('ux_evidence', 'Evidence easy to find (1-7)', False),
    ('ux_check_useful', 'Check felt useful, not interruption (1-7)', False),
    ('ux_next_action', 'Next action always clear (1-7)', False),
]

by = defaultdict(dict)
for r in rows:
    by[r['participant']][r['version']] = r


def num(v):
    try:
        return float(v)
    except (TypeError, ValueError):
        return None


summary = {'n_registered': len(people), 'n_complete': len(complete), 'orders': {}, 'measures': [], 'preferences': {}}
for p in complete.values():
    k = '→'.join(p.get('uiOrder') or [])
    summary['orders'][k] = summary['orders'].get(k, 0) + 1

for key, label, lower in MEASURES:
    pairs = [(num(v['v1'].get(key)), num(v['v2'].get(key))) for v in by.values() if 'v1' in v and 'v2' in v]
    pairs = [(a, b) for a, b in pairs if a is not None and b is not None]
    if not pairs:
        summary['measures'].append({'key': key, 'label': label, 'n': 0})
        continue
    d = [b - a for a, b in pairs]
    better = sum((x < 0) if lower else (x > 0) for x in d)
    worse = sum((x > 0) if lower else (x < 0) for x in d)
    m = {
        'key': key,
        'label': label,
        'n': len(pairs),
        'v1_median': st.median(a for a, _ in pairs),
        'v2_median': st.median(b for _, b in pairs),
        'median_diff_v2_minus_v1': st.median(d),
        'better_in_v2': better,
        'worse_in_v2': worse,
        'tied': len(d) - better - worse,
        'lower_is_better': lower,
    }
    try:
        from scipy.stats import wilcoxon

        if len(pairs) >= 5 and any(d):
            m['wilcoxon_p_exploratory'] = round(float(wilcoxon([b for _, b in pairs], [a for a, _ in pairs]).pvalue), 3)
    except Exception:
        pass
    summary['measures'].append(m)

for s in surveys:
    if s['kind'] != 'ux_final':
        continue
    for k, v in s['responses'].items():
        if k.endswith('_ui'):
            summary['preferences'].setdefault(k[:-3], {'v1': 0, 'v2': 0})[v] += 1

comments = [(r['participant'], r['version'], r['comment']) for r in rows if r['comment']]
reasons = [(s['participantId'], s['responses'].get('reason')) for s in surveys if s['kind'] == 'ux_final' and s['responses'].get('reason')]
summary['comments'] = comments
summary['reasons'] = reasons
with open(os.path.join(OUT, 'ux_summary.json'), 'w', encoding='utf-8') as f:
    json.dump(summary, f, indent=2)

L = [
    '# Follow-up usability study: V1 vs V2 (formative)',
    '',
    f"Complete participants: **{len(complete)}** (registered {len(people)}). Interface orders: {summary['orders']}.",
    '',
    'Formative evaluation with a small sample. Values are medians over participants; "better in V2" counts participants, '
    'not a significance test. The exploratory Wilcoxon p is shown for transparency only. Layout and questionnaire workflow '
    'changed together, so results describe the redesigned experience as a whole, not any single change.',
    '',
    '| Measure | n | V1 median | V2 median | median V2−V1 | better in V2 | worse | tied | p (exploratory) |',
    '|---|---|---|---|---|---|---|---|---|',
]
for m in summary['measures']:
    if not m['n']:
        L.append(f"| {m['label']} | 0 | – | – | – | – | – | – | – |")
        continue
    L.append(
        f"| {m['label']} | {m['n']} | {m['v1_median']:g} | {m['v2_median']:g} | {m['median_diff_v2_minus_v1']:+g} | {m['better_in_v2']} | {m['worse_in_v2']} | {m['tied']} | {m.get('wilcoxon_p_exploratory', '–')} |"
    )
L += ['', '## Preferences (final questionnaire)', '']
for k, v in summary['preferences'].items():
    L.append(f'- {k}: V1 {v["v1"]}, V2 {v["v2"]}')
L += ['', '## Comments (verbatim, anonymous ID)', '']
L += [f'- {p} ({ui}): {c}' for p, ui, c in comments] or ['- none']
L += [f'- {p} (final): {c}' for p, c in reasons]
with open(os.path.join(OUT, 'ux_summary.md'), 'w', encoding='utf-8') as f:
    f.write('\n'.join(L) + '\n')

# Paired dot plots for the slides.
try:
    import matplotlib

    matplotlib.use('Agg')
    import matplotlib.pyplot as plt

    def paired(keys, fname, title):
        fig, axes = plt.subplots(1, len(keys), figsize=(3.2 * len(keys), 3.4), dpi=200)
        axes = axes if len(keys) > 1 else [axes]
        for ax, (key, label) in zip(axes, keys):
            pairs = [(num(v['v1'].get(key)), num(v['v2'].get(key))) for v in by.values() if 'v1' in v and 'v2' in v]
            pairs = [(a, b) for a, b in pairs if a is not None and b is not None]
            for a, b in pairs:
                ax.plot([0, 1], [a, b], color='#B8B5C8', lw=1.2, zorder=1)
            ax.scatter([0] * len(pairs), [a for a, _ in pairs], color='#5A6578', zorder=2, s=28)
            ax.scatter([1] * len(pairs), [b for _, b in pairs], color='#7055CF', zorder=2, s=28)
            if pairs:
                ax.plot([0, 1], [st.median(a for a, _ in pairs), st.median(b for _, b in pairs)], color='#1D1B26', lw=2.4, zorder=3)
            ax.set_xticks([0, 1], ['V1', 'V2'])
            ax.set_xlim(-0.35, 1.35)
            ax.set_title(f'{label}\n(n = {len(pairs)})', fontsize=9)
            for sp in ('top', 'right'):
                ax.spines[sp].set_visible(False)
        fig.suptitle(title, fontsize=10)
        fig.tight_layout()
        fig.savefig(os.path.join(OUT, fname))
        plt.close(fig)

    paired([('task_time_s_total', 'Task time (s)'), ('dead_presses', 'Dead presses'), ('sus', 'SUS')], 'fig_ux_core.png', 'Each line is one participant; black = median')
    paired([('ux_effort', 'Mental effort ↓'), ('ux_repetitive', 'Repetitive ↓'), ('ux_progress', 'Knew progress ↑'), ('ux_evidence', 'Evidence easy ↑')], 'fig_ux_items.png', 'Ratings 1–7; each line is one participant')
except Exception as e:  # plotting is optional
    print('plots skipped:', e)

print(f'complete participants: {len(complete)} -> {OUT}')
