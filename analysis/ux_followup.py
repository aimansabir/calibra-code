#!/usr/bin/env python3
"""Follow-up formative usability study: V1 (original interface) vs V2 (redesign).

usage:
  python analysis/ux_followup.py DATA OUT_DIR [observer.csv] [--include-demo]

DATA is either the follow-up server's DATA_DIR (folder of *.jsonl files, preferred:
it keeps every server-side step boundary) or a researcher export file
(calibra-export.json from /api/export/all.json). Never point it at the original
study's data: original-study participants are counted and ignored, never analysed.

Writes to OUT_DIR:
  ux_summary.md                 human-readable formative report
  ux_summary.json               every number in the report, machine-readable
  ux_participants.csv           one row per participant x version (paired, long)
  ux_paired_differences.csv     one row per participant: V2 - V1 per measure
  ux_aggregate.csv              paired medians and per-participant direction
  ux_by_taskset.csv             medians by version x task set
  ux_by_order.csv               medians by interface order x version
  ux_questionnaire_scoring.csv  SUS item values, stored vs recalculated score
  ux_exclusions.csv             participant flow and every exclusion
  ux_validation.json            integrity checks (counts, duplicates, ranges, timing)
  fig_ux_*.svg (+ .png when matplotlib is installed)

Rules (see docs/followup/protocol.md):
  * Demo sessions are excluded unless --include-demo (used only for pipeline tests).
  * Only participants who reached the debrief are analysed; others are listed.
  * Technical exclusions come only from researcher-recorded technical issues.
  * Missing measurements stay missing. Observer fields left blank are NOT zero.
  * n is small: medians, individual differences and counts only. No significance claims.
"""
from __future__ import annotations

import csv
import datetime as dt
import html
import json
import os
import statistics as st
import sys
from collections import Counter, defaultdict

ARGS = [a for a in sys.argv[1:] if not a.startswith('--')]
INCLUDE_DEMO = '--include-demo' in sys.argv
if len(ARGS) < 2:
    sys.exit(__doc__)
DATA, OUT = ARGS[0], ARGS[1]
OBS = ARGS[2] if len(ARGS) > 2 else None
os.makedirs(OUT, exist_ok=True)

SUS_IDS = [f'sus_{i}' for i in range(1, 11)]
TARGET_IDS = ['ux_effort', 'ux_repetitive', 'ux_engaged', 'ux_progress', 'ux_evidence']
PREF_IDS = ['ux_prefer_overall', 'ux_prefer_evidence', 'ux_prefer_effort']
PREF_LABELS = {'ux_prefer_overall': 'Preferred overall', 'ux_prefer_evidence': 'Easier to evaluate AI suggestions', 'ux_prefer_effort': 'Felt less tiring'}
PREF_OPTIONS = {'First version', 'Second version', 'No preference / neutral'}
TASK_SETS = {'X': ['average-positive', 'letter-grade'], 'Y': ['sum-to-n', 'second-largest']}
SET_BY_TASK = {t: s for s, ts in TASK_SETS.items() for t in ts}
UX_ORDERS = [['v1', 'v2'], ['v2', 'v1']]
PROGRESS_OPTIONS = {'0', '1', '2', '3', '4', "I don't know"}
MAX_TASK_MS = 3 * 60 * 60 * 1000  # longer than this is flagged as implausible, not dropped

# ----------------------------------------------------------------------------- loading

def read_collections(path: str) -> tuple[dict[str, list[dict]], str]:
    names = ['participants', 'sessions', 'attempts', 'surveys', 'events', 'technical_issues']
    if os.path.isfile(path):
        with open(path, encoding='utf-8') as f:
            blob = json.load(f)
        return {n: list(blob.get(n) or []) for n in names}, 'export'
    out: dict[str, list[dict]] = {}
    for n in names:
        p = os.path.join(path, f'{n}.jsonl')
        rows: list[dict] = []
        if os.path.exists(p):
            with open(p, encoding='utf-8') as f:
                for i, line in enumerate(f, 1):
                    if not line.strip():
                        continue
                    try:
                        rows.append(json.loads(line))
                    except json.JSONDecodeError:
                        RAW_PROBLEMS.append(f'{n}.jsonl line {i}: not valid JSON (skipped)')
        out[n] = rows
    return out, 'data_dir'


RAW_PROBLEMS: list[str] = []
RAW, SOURCE = read_collections(DATA)


def latest_by_id(rows: list[dict], merge: bool = False) -> tuple[dict[str, dict], int]:
    """Append-only logs: the latest row per id wins (participants are merged). Counts resent ids."""
    by: dict[str, dict] = {}
    resent = 0
    for r in rows:
        rid = str(r.get('id', ''))
        if not rid:
            continue
        if rid in by:
            resent += 1
            by[rid] = {**by[rid], **r} if merge else r
        else:
            by[rid] = dict(r)
    return by, resent


def parse_iso(v) -> dt.datetime | None:
    if not isinstance(v, str) or not v:
        return None
    try:
        return dt.datetime.fromisoformat(v.replace('Z', '+00:00'))
    except ValueError:
        return None


def num(v) -> float | None:
    if v is None or v == '' or isinstance(v, bool):
        return None
    try:
        x = float(v)
    except (TypeError, ValueError):
        return None
    return x if x == x else None  # NaN -> None


def dur_s(a, b) -> float | None:
    """Seconds from a to b; None (never negative) when either is missing or out of order."""
    ta, tb = parse_iso(a), parse_iso(b)
    if not ta or not tb:
        return None
    d = (tb - ta).total_seconds()
    return round(d, 2) if d >= 0 else None


def ms_s(v) -> float | None:
    x = num(v)
    return round(x / 1000, 2) if x is not None and x >= 0 else None


def sus(responses: dict) -> float | None:
    total = 0.0
    for i, k in enumerate(SUS_IDS, 1):
        v = num(responses.get(k))
        if v is None or not (1 <= v <= 5) or v != int(v):
            return None
        total += (v - 1) if i % 2 == 1 else (5 - v)
    return round(total * 2.5, 2)


people_all, resent_participants = latest_by_id(RAW['participants'], merge=True)
attempts_map, resent_attempts = latest_by_id(RAW['attempts'])
surveys_map, resent_surveys = latest_by_id(RAW['surveys'])
events_map, resent_events = latest_by_id(RAW['events'])
issues_map, _ = latest_by_id(RAW['technical_issues'])

# ----------------------------------------------------------------------------- participant flow

flow = Counter()
exclusions: list[dict] = []
ux_people: dict[str, dict] = {}
for pid, p in sorted(people_all.items()):
    if p.get('study') != 'ux':
        flow['original_study_records_ignored'] += 1
        continue
    if p.get('isDemo') and not INCLUDE_DEMO:
        flow['demo_sessions_excluded'] += 1
        continue
    ux_people[pid] = p
flow['follow_up_registered'] = len(ux_people)

complete: dict[str, dict] = {}
for pid, p in ux_people.items():
    if not p.get('completedAt'):
        exclusions.append({'participant': pid, 'scope': 'participant', 'what': 'all', 'reason': 'did not reach the debrief (incomplete session)', 'decided': 'rule set before data collection'})
        continue
    complete[pid] = p
flow['incomplete_excluded'] = len(ux_people) - len(complete)
flow['complete_analysed'] = len(complete)

tech_excl = {
    (str(i.get('participantId')), str(i.get('taskId'))): i
    for i in issues_map.values()
    if not i.get('removed') and i.get('exclude') and str(i.get('participantId')) in complete
}

attempts = [a for a in attempts_map.values() if a.get('participantId') in ux_people]
surveys = [s for s in surveys_map.values() if s.get('participantId') in ux_people]
events = [e for e in events_map.values() if e.get('participantId') in ux_people]

validation: dict = {
    'source': SOURCE,
    'raw_problems': RAW_PROBLEMS,
    'resent_rows_collapsed': {'participants': resent_participants, 'attempts': resent_attempts, 'surveys': resent_surveys, 'events': resent_events},
    'logical_duplicates': [],
    'missing_records': [],
    'allocation_problems': [],
    'range_problems': [],
    'timing_problems': [],
    'attribution_problems': [],
    'sus_mismatches': [],
    'notes': [],
}
if SOURCE == 'export':
    validation['notes'].append('Loaded from an export file. Step-boundary events are included; raw resend history is not.')

# Logical duplicates: two rows for the same participant/task or participant/questionnaire.
def dup_check(rows, keyf, label):
    c = Counter(keyf(r) for r in rows)
    for k, n in c.items():
        if n > 1:
            validation['logical_duplicates'].append(f'{label} {k}: {n} records')

dup_check(attempts, lambda a: (a.get('participantId'), a.get('taskId')), 'attempt')
dup_check(surveys, lambda s: (s.get('participantId'), s.get('kind'), s.get('ui'), s.get('taskId')), 'survey')

# ----------------------------------------------------------------------------- observer sheet

OBS_FIELDS = ['help_requests', 'confusion_moments', 'hesitation_moments', 'evidence_difficulty', 'progress_issues', 'test_misunderstanding', 'repetitive_signs', 'technical_issues']
obs: dict[tuple[str, str], dict] = {}
if OBS:
    if os.path.exists(OBS):
        with open(OBS, newline='', encoding='utf-8-sig') as f:
            for r in csv.DictReader(f):
                pid, ver = (r.get('participant') or '').strip(), (r.get('version') or '').strip().lower()
                if pid and ver:
                    obs[(pid, ver)] = r
    else:
        validation['notes'].append(f'Observer file {OBS} not found; observer measures are missing (not zero).')

# ----------------------------------------------------------------------------- per participant x version

def step_starts(pid: str) -> dict[int, str]:
    out: dict[int, str] = {}
    for e in events:
        if e.get('participantId') == pid and e.get('type') == 'step_start' and isinstance(e.get('stepIndex'), int):
            out.setdefault(e['stepIndex'], e.get('at'))
    return out


def ux_steps(order: list[str]) -> list[tuple[str, str | None]]:
    """Mirror of server buildUxSteps: (kind, ui) per step index."""
    steps: list[tuple[str, str | None]] = [('proficiency', None)]
    for ui in order:
        steps.append(('instructions' if ui == 'v1' else 'ux_intro', ui))
        for _ in range(2):
            steps.append(('task', ui))
            if ui == 'v1':
                steps.append(('post_task', ui))
        steps.append(('ux_feedback', ui))
    steps += [('ux_final', None), ('debrief', None)]
    return steps


# Measures whose value depends on how many valid tasks a version had.
TASK_TOTALS = ['workflow_s', 'debugging_s', 'inblock_questionnaire_s', 'required_verifications', 'verification_correct',
               'evidence_visible_without_action', 'evidence_detail_opens', 'test_runs_after_advice', 'control_interactions',
               'disabled_attempts', 'non_interactive_clicks', 'keyboard_interactions', 'potential_friction',
               'appropriate', 'overreliance', 'underreliance', 'mixed', 'final_correct']

rows: list[dict] = []
scoring_rows: list[dict] = []
pref_rows: list[dict] = []

for pid, p in sorted(complete.items()):
    order = p.get('uiOrder') or []
    if order not in UX_ORDERS:
        validation['allocation_problems'].append(f'{pid}: unexpected interface order {order}')
        continue
    if p.get('uxOrder') is not None and UX_ORDERS[int(p['uxOrder']) % 2] != order:
        validation['allocation_problems'].append(f'{pid}: uxOrder {p.get("uxOrder")} does not match uiOrder {order}')
    steps = ux_steps(order)
    starts = step_starts(pid)
    p_att = [a for a in attempts if a['participantId'] == pid]
    p_srv = [s for s in surveys if s['participantId'] == pid]
    p_evt = [e for e in events if e['participantId'] == pid]

    finals = [s for s in p_srv if s.get('kind') == 'ux_final']
    if len(finals) != 1:
        validation['missing_records'].append(f'{pid}: expected 1 final comparison, found {len(finals)}')
    for s in finals:
        r = s.get('responses') or {}
        for k in PREF_IDS:
            if r.get(k) not in PREF_OPTIONS:
                validation['range_problems'].append(f'{pid}: {k}={r.get(k)!r} is not a valid option')
        pref_rows.append({'participant': pid, 'order': '→'.join(order), **{k: r.get(f'{k}_ui', '') for k in PREF_IDS}, 'reason': r.get('reason', '')})

    for pos, ui in enumerate(order, 1):
        tset = 'X' if pos == 1 else 'Y'
        at_all = sorted([a for a in p_att if a.get('ui') == ui], key=lambda a: a.get('submittedAt', ''))
        if [a.get('taskId') for a in at_all] != TASK_SETS[tset]:
            validation['allocation_problems'].append(f'{pid} {ui}: tasks {[a.get("taskId") for a in at_all]} expected {TASK_SETS[tset]} (set {tset})')
        corr = sorted(a.get('aiCorrectness') for a in at_all)
        if len(at_all) == 2 and corr != ['correct', 'incorrect']:
            validation['allocation_problems'].append(f'{pid} {ui}: AI correctness {corr}, expected one correct and one incorrect')
        at = []
        for a in at_all:
            if (pid, str(a.get('taskId'))) in tech_excl:
                i = tech_excl[(pid, str(a.get('taskId')))]
                exclusions.append({'participant': pid, 'scope': 'task', 'what': f"{a.get('taskId')} ({ui})", 'reason': f"technical issue: {i.get('description') or i.get('reason') or ''}".strip(), 'decided': 'researcher record'})
            else:
                at.append(a)

        post = [s for s in p_srv if s.get('kind') == 'post_task' and s.get('ui') == ui]
        want_post = 2 if ui == 'v1' else 0
        if len(post) != want_post:
            validation['missing_records'].append(f'{pid} {ui}: expected {want_post} per-task questionnaires, found {len(post)}')
        fbs = [s for s in p_srv if s.get('kind') == 'ux_feedback' and s.get('ui') == ui]
        if len(fbs) != 1:
            validation['missing_records'].append(f'{pid} {ui}: expected exactly 1 comparative questionnaire, found {len(fbs)}')
        fb = fbs[-1] if fbs else None
        resp = (fb or {}).get('responses') or {}
        scores = (fb or {}).get('scores') or {}

        # Questionnaire scoring and ranges
        sus_calc = sus(resp) if fb else None
        stored = num(scores.get('sus'))
        if fb:
            if sus_calc is None:
                validation['range_problems'].append(f'{pid} {ui}: SUS items missing or outside 1-5')
            elif stored is not None and abs(stored - sus_calc) > 0.01:
                validation['sus_mismatches'].append({'participant': pid, 'ui': ui, 'stored': stored, 'recalculated': sus_calc})
            for k in TARGET_IDS:
                v = num(resp.get(k))
                if v is None or not (1 <= v <= 7):
                    validation['range_problems'].append(f'{pid} {ui}: {k}={resp.get(k)!r} outside 1-7')
            if str(resp.get('probe_progress')) not in PROGRESS_OPTIONS:
                validation['range_problems'].append(f'{pid} {ui}: progress probe answer {resp.get("probe_progress")!r} not an option')
            scoring_rows.append({
                'participant': pid, 'version': ui, 'position': pos,
                **{k: resp.get(k, '') for k in SUS_IDS},
                'sus_stored': stored if stored is not None else '', 'sus_recalculated': sus_calc if sus_calc is not None else '',
                'sus_match': '' if stored is None or sus_calc is None else abs(stored - sus_calc) <= 0.01,
                **{k: resp.get(k, '') for k in TARGET_IDS},
                'probe_progress': resp.get('probe_progress', ''), 'probe_progress_truth': resp.get('probe_progress_truth', ''),
                'probe_evidence': resp.get('probe_evidence', ''), 'probe_evidence_truth': resp.get('probe_evidence_truth', ''), 'probe_evidence_task': resp.get('probe_evidence_task', ''),
                'probe_test_ownership': resp.get('probe_test_ownership', ''),
            })

        # Timing. Workflow = from the start of this version's onboarding page to the moment the
        # identical comparative questionnaire opens (server clock, same boundaries for V1 and V2).
        idx = [i for i, (k, u) in enumerate(steps) if u == ui]
        intro_i = idx[0]
        fb_i = next(i for i in idx if steps[i][0] == 'ux_feedback')
        first_task_i = next(i for i in idx if steps[i][0] == 'task')
        workflow = dur_s(starts.get(intro_i), starts.get(fb_i))
        onboarding = dur_s(starts.get(intro_i), starts.get(first_task_i))
        if workflow is None:
            validation['timing_problems'].append(f'{pid} {ui}: step boundaries missing, workflow time not computed')
        task_ms = [num(a.get('completionMs')) for a in at]
        for a, m in zip(at, task_ms):
            if m is None or m < 0:
                validation['timing_problems'].append(f"{pid} {a.get('taskId')}: invalid task time {a.get('completionMs')!r}")
            elif m > MAX_TASK_MS:
                validation['timing_problems'].append(f"{pid} {a.get('taskId')}: task time over 3 h ({m / 60000:.0f} min), kept but check the notes")
            f, l = num(a.get('firstDecisionMs')), num(a.get('finalDecisionMs'))
            if a.get('decision') and (f is None or l is None):
                validation['timing_problems'].append(f"{pid} {a.get('taskId')}: decision time missing (older record or invalid clock)")
            if f is not None and l is not None and (f > l or (m is not None and l > m)):
                validation['timing_problems'].append(f"{pid} {a.get('taskId')}: decision times out of order (first {f}, final {l}, task {m})")
        debugging = round(sum(task_ms) / 1000, 2) if at and all(m is not None and m >= 0 for m in task_ms) else None
        post_q = [ms_s(s.get('completionMs')) for s in post]
        inblock_q = 0.0 if ui == 'v2' and not post else (round(sum(post_q), 2) if post and all(x is not None for x in post_q) else None)
        comp_q = ms_s((fb or {}).get('completionMs'))
        first_dec = [ms_s(a.get('firstDecisionMs')) for a in at if a.get('decision')]
        final_dec = [ms_s(a.get('finalDecisionMs')) for a in at if a.get('decision')]
        first_dec = [x for x in first_dec if x is not None]
        final_dec = [x for x in final_dec if x is not None]

        # Verification
        required = [a for a in at if (a.get('support') or {}).get('activity') not in (None, 'none')]
        ver_correct = [a for a in required if a.get('verificationCorrect') is True]
        levels = [(a.get('support') or {}).get('level', '') for a in at]

        # Evidence: what was visible without any action vs explicit detail openings.
        auto_visible = sum(1 for a in at if (a.get('support') or {}).get('showEvidence') and (ui == 'v2' or (a.get('support') or {}).get('level') != 'low'))

        # Interactions during this version's tasks, by category. Never contains typed text.
        valid_ids = {a.get('taskId') for a in at}
        tev = [e for e in p_evt if e.get('ui') == ui and e.get('stepKind') == 'task' and e.get('taskId') in valid_ids]
        for e in tev:
            a = next((x for x in at_all if x.get('taskId') == e.get('taskId')), None)
            if a is not None and a.get('ui') != e.get('ui'):
                validation['attribution_problems'].append(f"{pid}: event {e.get('id')} labelled {e.get('ui')} on a {a.get('ui')} task")
        cat = Counter((e.get('payload') or {}).get('category') for e in tev if e.get('type') == 'ui_press')
        keys = sum(1 for e in tev if e.get('type') == 'ui_key')
        o = obs.get((pid, ui), {})

        def obs_val(k):
            v = (o.get(k) or '').strip()
            return v  # blank stays blank: unobserved is not zero

        row = {
            'participant': pid, 'version': ui, 'position': pos, 'task_set': tset, 'order': '→'.join(order),
            'proficiency': p.get('proficiency', ''), 'prior_calibra_use': p.get('priorCalibraUse', ''),
            'tasks_analysed': len(at),
            'workflow_s': workflow if workflow is not None else '',
            'onboarding_s': onboarding if onboarding is not None else '',
            'debugging_s': debugging if debugging is not None else '',
            'inblock_questionnaire_s': inblock_q if inblock_q is not None else '',
            'comparative_questionnaire_s': comp_q if comp_q is not None else '',
            'first_decision_s_mean': round(st.mean(first_dec), 2) if first_dec else '',
            'final_decision_s_mean': round(st.mean(final_dec), 2) if final_dec else '',
            'support_levels': '/'.join(levels),
            'required_verifications': len(required),
            'verification_correct': len(ver_correct),
            'verification_accuracy': round(len(ver_correct) / len(required), 3) if required else '',
            'evidence_visible_without_action': auto_visible,
            'evidence_detail_opens': sum(int(num(a.get('evidenceViews')) or 0) for a in at),
            'test_runs_after_advice': sum(int(num(a.get('testRunsAfterAdvice')) or 0) for a in at),
            'control_interactions': cat.get('control', 0),
            'disabled_attempts': cat.get('disabled_attempt', 0),
            'non_interactive_clicks': cat.get('non_interactive_click', 0),
            'keyboard_interactions': keys,
            'potential_friction': cat.get('disabled_attempt', 0) + cat.get('non_interactive_click', 0),
            'appropriate': sum(a.get('reliance') == 'appropriate' for a in at),
            'overreliance': sum(a.get('reliance') == 'over' for a in at),
            'underreliance': sum(a.get('reliance') == 'under' for a in at),
            'mixed': sum(a.get('reliance') == 'mixed' for a in at),
            'final_correct': sum(bool(a.get('finalCorrect')) for a in at),
            'decisions': '/'.join(str(a.get('decision')) for a in at),
            'sus': sus_calc if sus_calc is not None else '',
            **{k: (num(resp.get(k)) if num(resp.get(k)) is not None else '') for k in TARGET_IDS},
            'progress_info_found': scores.get('probeProgressCorrect', ''),
            'evidence_comprehension': scores.get('probeEvidenceCorrect', ''),
            'test_ownership_correct': scores.get('probeTestOwnershipCorrect', ''),
            **{f'obs_{k}': obs_val(k) for k in OBS_FIELDS},
            'obs_notes': obs_val('notes'),
            'observed': 'yes' if o else 'no',
            'comment': resp.get('comment', ''),
        }
        # Comparable denominators: totals and counts assume two valid tasks per version. If a
        # technical exclusion (or a missing record) leaves fewer, those totals are marked missing
        # for this version, so the pair drops out of that comparison instead of comparing 1 task
        # with 2. Per-task means and ratios (decision times, verification accuracy) are kept.
        row['complete_task_set'] = 'yes' if len(at) == 2 else 'no'
        if len(at) != 2:
            for k in TASK_TOTALS:
                row[k] = ''
            validation['notes'].append(f'{pid} {ui}: {len(at)} valid task(s); task-count-dependent totals marked missing for this version.')
        rows.append(row)

# ----------------------------------------------------------------------------- aggregates

# direction: 'lower' / 'higher' is better; None = descriptive only (no better/worse judgement).
MEASURES = [
    ('RQ1', 'ux_effort', 'Mental effort (1-7)', 'lower'),
    ('RQ1', 'ux_repetitive', 'Perceived repetitiveness (1-7)', 'lower'),
    ('RQ1', 'workflow_s', 'Whole workflow per version, s (onboarding + tasks + in-version questionnaires)', 'lower'),
    ('RQ1', 'debugging_s', 'Debugging time, 2 tasks, s', 'lower'),
    ('RQ1', 'inblock_questionnaire_s', 'In-version questionnaire time, s (V1 per-task questions)', None),
    ('RQ1', 'comparative_questionnaire_s', 'Comparative questionnaire time, s (identical in both)', None),
    ('RQ1', 'onboarding_s', 'Onboarding page time, s', None),
    ('RQ2', 'sus', 'SUS (0-100)', 'higher'),
    ('RQ2', 'ux_engaged', 'Engagement (1-7)', 'higher'),
    ('RQ2', 'ux_progress', 'Progress and next-action clarity (1-7)', 'higher'),
    ('RQ2', 'ux_evidence', 'Evidence discoverability, rated (1-7)', 'higher'),
    ('RQ2', 'progress_info_found', 'Progress-information discoverability (probe, 0/1; not memory)', 'higher'),
    ('RQ2', 'evidence_comprehension', 'Evidence comprehension (probe, 0/1)', 'higher'),
    ('RQ2', 'test_ownership_correct', 'Knew which tests checked own code vs AI fix (0/1)', 'higher'),
    ('RQ2', 'first_decision_s_mean', 'Time to first AI decision, s (approximate; mean of tasks)', None),
    ('RQ2', 'final_decision_s_mean', 'Time to final AI decision, s (approximate; mean of tasks)', None),
    ('RQ2', 'control_interactions', 'Control interactions during tasks', None),
    ('RQ2', 'keyboard_interactions', 'Keyboard navigation/shortcut presses', None),
    ('RQ2', 'potential_friction', 'Potential friction: disabled + non-interactive presses (supporting only)', 'lower'),
    ('RQ2', 'obs_help_requests', 'Help requests (observer)', 'lower'),
    ('RQ2', 'obs_confusion_moments', 'Confusion moments (observer)', 'lower'),
    ('RQ3', 'appropriate', 'Appropriate reliance (of 2)', 'higher'),
    ('RQ3', 'overreliance', 'Overreliance (of 2)', 'lower'),
    ('RQ3', 'underreliance', 'Underreliance (of 2)', 'lower'),
    ('RQ3', 'final_correct', 'Final code fully correct (of 2)', 'higher'),
    ('RQ3', 'required_verifications', 'Required verification activities', None),
    ('RQ3', 'verification_accuracy', 'Verification answers correct (share; original scoring)', 'higher'),
    ('RQ3', 'evidence_visible_without_action', 'Tasks with evidence visible without any action', None),
    ('RQ3', 'evidence_detail_opens', 'Explicit evidence-detail openings (not a measure of inspection)', None),
    ('RQ3', 'test_runs_after_advice', 'Test runs after seeing the suggestion', None),
]

by_pid: dict[str, dict[str, dict]] = defaultdict(dict)
for r in rows:
    by_pid[r['participant']][r['version']] = r


def pairs_for(key):
    out = []
    for pid, v in sorted(by_pid.items()):
        if 'v1' in v and 'v2' in v:
            a, b = num(v['v1'].get(key)), num(v['v2'].get(key))
            if a is not None and b is not None:
                out.append((pid, a, b))
    return out


def med(xs):
    xs = [x for x in xs if x is not None]
    return round(st.median(xs), 3) if xs else None


agg = []
for rq, key, label, direction in MEASURES:
    pr = pairs_for(key)
    diffs = [b - a for _, a, b in pr]
    m = {'rq': rq, 'key': key, 'label': label, 'direction': direction or 'descriptive', 'n_pairs': len(pr),
         'v1_median': med([a for _, a, _ in pr]), 'v2_median': med([b for _, _, b in pr]),
         'median_paired_difference_v2_minus_v1': med(diffs),
         'v2_higher': sum(d > 0 for d in diffs), 'v2_lower': sum(d < 0 for d in diffs), 'same': sum(d == 0 for d in diffs)}
    if direction:
        m['favours_v2'] = m['v2_lower'] if direction == 'lower' else m['v2_higher']
        m['favours_v1'] = m['v2_higher'] if direction == 'lower' else m['v2_lower']
    agg.append(m)

paired_rows = []
for pid, v in sorted(by_pid.items()):
    if 'v1' in v and 'v2' in v:
        d = {'participant': pid, 'order': v['v1']['order']}
        for _, key, _, _ in MEASURES:
            a, b = num(v['v1'].get(key)), num(v['v2'].get(key))
            d[f'{key}_v1'], d[f'{key}_v2'] = ('' if a is None else a), ('' if b is None else b)
            d[f'{key}_diff'] = '' if a is None or b is None else round(b - a, 3)
        paired_rows.append(d)

GROUP_KEYS = ['workflow_s', 'debugging_s', 'sus', 'ux_effort', 'ux_repetitive', 'ux_engaged', 'ux_progress', 'ux_evidence', 'evidence_comprehension', 'test_ownership_correct', 'appropriate', 'overreliance', 'underreliance', 'final_correct', 'required_verifications']


def grouped(keyf):
    g = defaultdict(list)
    for r in rows:
        g[keyf(r)].append(r)
    out = []
    for k in sorted(g):
        rs = g[k]
        out.append({'group': ' / '.join(k), 'n': len(rs), **{f'{m}_median': ('' if med([num(r[m]) for r in rs]) is None else med([num(r[m]) for r in rs])) for m in GROUP_KEYS}})
    return out


by_taskset = grouped(lambda r: (r['version'], f"set {r['task_set']}"))
by_order = grouped(lambda r: (r['order'], r['version']))

prefs = {k: {'v1': 0, 'v2': 0, 'neutral': 0, 'missing': 0} for k in PREF_IDS}
prefs_by_position = {k: {'first': 0, 'second': 0, 'neutral': 0} for k in PREF_IDS}
for pr in pref_rows:
    order = pr['order'].split('→')
    for k in PREF_IDS:
        v = pr.get(k) or 'missing'
        prefs[k][v if v in prefs[k] else 'missing'] += 1
        if v in ('v1', 'v2'):
            prefs_by_position[k]['first' if order[0] == v else 'second'] += 1
        elif v == 'neutral':
            prefs_by_position[k]['neutral'] += 1

for (pid, ui) in obs:
    if pid not in complete:
        validation['notes'].append(f'Observer row for {pid}/{ui} has no complete participant (ignored).')

# ----------------------------------------------------------------------------- write files

def write_csv(name, data, fields=None):
    fields = fields or (list(data[0].keys()) if data else ['note'])
    with open(os.path.join(OUT, name), 'w', newline='', encoding='utf-8') as f:
        w = csv.DictWriter(f, fieldnames=fields, extrasaction='ignore')
        w.writeheader()
        w.writerows(data if data else [])


write_csv('ux_participants.csv', rows)
write_csv('ux_paired_differences.csv', paired_rows)
write_csv('ux_aggregate.csv', agg, ['rq', 'key', 'label', 'direction', 'n_pairs', 'v1_median', 'v2_median', 'median_paired_difference_v2_minus_v1', 'favours_v2', 'favours_v1', 'v2_higher', 'v2_lower', 'same'])
write_csv('ux_by_taskset.csv', by_taskset, ['group', 'n'] + [f'{m}_median' for m in GROUP_KEYS])
write_csv('ux_by_order.csv', by_order, ['group', 'n'] + [f'{m}_median' for m in GROUP_KEYS])
write_csv('ux_questionnaire_scoring.csv', scoring_rows)
write_csv('ux_exclusions.csv', exclusions, ['participant', 'scope', 'what', 'reason', 'decided'])
with open(os.path.join(OUT, 'ux_validation.json'), 'w', encoding='utf-8') as f:
    json.dump(validation, f, indent=2)

n_orders = Counter(r['order'] for r in rows if r['version'] == 'v1')
summary = {
    'generatedAt': dt.datetime.now(dt.timezone.utc).isoformat(),
    'source': DATA, 'include_demo': INCLUDE_DEMO,
    'participant_flow': dict(flow), 'orders': dict(n_orders),
    'prior_calibra_use': dict(Counter(p.get('priorCalibraUse') or 'not recorded' for p in complete.values())),
    'observed_sessions': sum(1 for r in rows if r['observed'] == 'yes'),
    'measures': agg, 'by_task_set': by_taskset, 'by_order': by_order,
    'preferences': prefs, 'preferences_by_position': prefs_by_position,
    'comments': [{'participant': r['participant'], 'version': r['version'], 'text': r['comment']} for r in rows if r['comment']],
    'preference_reasons': [{'participant': p['participant'], 'text': p['reason']} for p in pref_rows if p['reason']],
    'exclusions': exclusions, 'validation': validation,
}
with open(os.path.join(OUT, 'ux_summary.json'), 'w', encoding='utf-8') as f:
    json.dump(summary, f, indent=2, ensure_ascii=False)


def fmt(v):
    if v is None or v == '':
        return '–'
    return f'{v:g}' if isinstance(v, (int, float)) else str(v)


issues_total = sum(len(validation[k]) for k in ['logical_duplicates', 'missing_records', 'allocation_problems', 'range_problems', 'timing_problems', 'attribution_problems', 'sus_mismatches'])
L = [
    '# Follow-up usability study: V1 (original) vs V2 (redesign)',
    '',
    f"_Generated {summary['generatedAt'][:16].replace('T', ' ')} UTC from `{DATA}`{' — **includes demo sessions (pipeline test only, not results)**' if INCLUDE_DEMO else ''}._",
    '',
    '> **Formative evaluation.** A small within-subjects comparison (target n = 6). Results describe these participants and point to likely strengths and problems; they are not evidence of general superiority. Layout and questionnaire workflow changed together, so differences belong to the redesigned experience as a whole. This study is separate from, and does not change, the original experiment or its hypotheses.',
    '',
    '## Participant flow',
    '',
    f"- Original-study records in this data source (ignored): {flow['original_study_records_ignored']}",
    f"- Demo sessions excluded: {flow['demo_sessions_excluded']}",
    f"- Follow-up participants registered: {flow['follow_up_registered']}",
    f"- Incomplete (excluded): {flow['incomplete_excluded']}",
    f"- Complete and analysed: **{flow['complete_analysed']}** · interface orders: " + (', '.join(f'{k}: {v}' for k, v in n_orders.items()) or 'none yet'),
    f"- Task-level technical exclusions: {sum(1 for e in exclusions if e['scope'] == 'task')}",
    f"- Prior use of CALIBRA CODE: " + (', '.join(f'{k}: {v}' for k, v in summary['prior_calibra_use'].items()) or '–'),
    f"- Sessions with an observer record: {summary['observed_sessions'] // 2 if rows else 0} of {len(complete)} (missing observer data are reported as missing, not zero)",
    '',
    f"**Data checks:** {issues_total} problem(s) found" + (' — see `ux_validation.json`.' if issues_total else '.'),
]
for k in ['logical_duplicates', 'missing_records', 'allocation_problems', 'range_problems', 'timing_problems', 'attribution_problems']:
    for msg in validation[k]:
        L.append(f'- {k.replace("_", " ")}: {msg}')
L.append(f"- SUS recalculated from the item responses: {len(scoring_rows)} questionnaires, {len(validation['sus_mismatches'])} mismatch(es) with the stored score.")
L += ['', '## Paired comparison', '', 'Medians over participants with both versions. "Favours V2/V1" counts individual participants whose own difference goes that way; descriptive measures have no better/worse direction.', '']
for rq, title in [('RQ1', 'RQ1 — mental effort and repetitiveness'), ('RQ2', 'RQ2 — progress awareness, engagement, next action, evidence'), ('RQ3', 'RQ3 — appropriate reliance and final correctness')]:
    L += [f'### {title}', '', '| Measure | n | V1 median | V2 median | Median V2−V1 | Favours V2 | Favours V1 | Same |', '|---|---|---|---|---|---|---|---|']
    for m in agg:
        if m['rq'] != rq:
            continue
        fv2, fv1 = (m.get('favours_v2'), m.get('favours_v1')) if m['direction'] != 'descriptive' else ('n/a', 'n/a')
        L.append(f"| {m['label']} | {m['n_pairs']} | {fmt(m['v1_median'])} | {fmt(m['v2_median'])} | {fmt(m['median_paired_difference_v2_minus_v1'])} | {fmt(fv2) if m['n_pairs'] else '–'} | {fmt(fv1) if m['n_pairs'] else '–'} | {m['same'] if m['n_pairs'] else '–'} |")
    L.append('')
L += [
    'Reading notes:',
    '- Workflow time runs from the version\'s onboarding page to the moment the identical comparative questionnaire opens (server clock). V1 includes its per-task questionnaires; V2 has none by design. Debugging time alone is reported separately so time saved by removing questionnaires is not read as faster debugging.',
    '- V2 shows an evidence summary automatically; V1 opens its evidence panel automatically only above low support. Fewer explicit evidence openings therefore do not mean less evidence was seen.',
    '- Decision times are approximate: they come from browser timestamps converted to the server clock at submission and clamped to the task window; use them for rough comparison only.',
    '- Verification correctness uses the original scoring. For the medium-support evidence check this is judged against the hidden correctness of the AI suggestion ("supports" for a correct fix, "contradicts" for an incorrect one), unlike the evidence-comprehension probe, which is scored against what the visible evidence showed.',
    '- If a technical exclusion leaves a version with fewer than two valid tasks, the totals and counts for that version are marked missing and the pair is left out of those comparisons (n drops); per-task means and ratios are kept.',
    '- The progress probe is answered on a screen that shows the session progress bar after both versions, so it measures whether participants find and read progress information, not memory.',
    '- Evidence comprehension is scored against what the visible evidence showed for the last task of the version (set X: the fix failed a visible test; set Y: the fix passed visible tests but the code checker flagged a line), not against hidden correctness. Because the evidence type differs by task set, read it together with the by-task-set table.',
    '',
    '## By task set', '', '| Version / set | n | Workflow s | Debugging s | SUS | Effort | Repetitive | Appropriate | Over | Final correct |', '|---|---|---|---|---|---|---|---|---|---|',
]
for g in by_taskset:
    L.append(f"| {g['group']} | {g['n']} | {fmt(g['workflow_s_median'])} | {fmt(g['debugging_s_median'])} | {fmt(g['sus_median'])} | {fmt(g['ux_effort_median'])} | {fmt(g['ux_repetitive_median'])} | {fmt(g['appropriate_median'])} | {fmt(g['overreliance_median'])} | {fmt(g['final_correct_median'])} |")
L += ['', '## By interface order', '', '| Order / version | n | Workflow s | Debugging s | SUS | Effort | Repetitive | Appropriate | Over | Final correct |', '|---|---|---|---|---|---|---|---|---|---|']
for g in by_order:
    L.append(f"| {g['group']} | {g['n']} | {fmt(g['workflow_s_median'])} | {fmt(g['debugging_s_median'])} | {fmt(g['sus_median'])} | {fmt(g['ux_effort_median'])} | {fmt(g['ux_repetitive_median'])} | {fmt(g['appropriate_median'])} | {fmt(g['overreliance_median'])} | {fmt(g['final_correct_median'])} |")
L += ['', '## Preferences (final comparison)', '', '| Question | V1 | V2 | No preference | Chose the version used first | Chose the version used second |', '|---|---|---|---|---|---|']
for k in PREF_IDS:
    c, pp = prefs[k], prefs_by_position[k]
    L.append(f"| {PREF_LABELS[k]} | {c['v1']} | {c['v2']} | {c['neutral']} | {pp['first']} | {pp['second']} |")
L += ['', '## Individual participants', '', '| Participant | Order | SUS V1→V2 | Effort V1→V2 | Repetitive V1→V2 | Workflow s V1→V2 | Reliance V1 (app/over/under) | Reliance V2 |', '|---|---|---|---|---|---|---|---|']
for pid, v in sorted(by_pid.items()):
    if 'v1' in v and 'v2' in v:
        a, b = v['v1'], v['v2']
        L.append(f"| {pid} | {a['order']} | {fmt(a['sus'])} → {fmt(b['sus'])} | {fmt(a['ux_effort'])} → {fmt(b['ux_effort'])} | {fmt(a['ux_repetitive'])} → {fmt(b['ux_repetitive'])} | {fmt(a['workflow_s'])} → {fmt(b['workflow_s'])} | {a['appropriate']}/{a['overreliance']}/{a['underreliance']} | {b['appropriate']}/{b['overreliance']}/{b['underreliance']} |")
L += ['', '## Comments (verbatim, anonymous ID)', '']
L += [f"- {c['participant']} ({c['version']}): {c['text']}" for c in summary['comments']] or ['- none']
L += [f"- {c['participant']} (why, final comparison): {c['text']}" for c in summary['preference_reasons']]
L += ['', '## Exclusions', '']
L += [f"- {e['participant']} · {e['scope']} · {e['what']}: {e['reason']}" for e in exclusions] or ['- none']
L += ['', 'Figures: `fig_ux_paired_core`, `fig_ux_time`, `fig_ux_effort`, `fig_ux_evidence`, `fig_ux_preferences` (.svg, and .png if matplotlib is installed).']
with open(os.path.join(OUT, 'ux_summary.md'), 'w', encoding='utf-8') as f:
    f.write('\n'.join(L) + '\n')

# ----------------------------------------------------------------------------- figures

INK, MUTED, GRID, V1C, V2C, NEU = '#1d1b26', '#595769', '#e4e2ec', '#5a6578', '#7055cf', '#b8b5c8'


def paired_svg(keys, fname, title):
    pw, h, pl, pr_, pt, pb = 250, 290, 46, 20, 62, 44
    W = pw * len(keys)
    ph = h - pt - pb
    e = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{h}" viewBox="0 0 {W} {h}" font-family="Segoe UI, Inter, sans-serif">',
         f'<rect width="{W}" height="{h}" fill="#ffffff"/>',
         f'<text x="16" y="24" font-size="14" font-weight="700" fill="{INK}">{html.escape(title)}</text>']
    for i, (key, label, lo_hi) in enumerate(keys):
        x0 = i * pw
        xa, xb = x0 + pl + 30, x0 + pw - pr_ - 30
        pr = pairs_for(key)
        e.append(f'<text x="{x0 + pw / 2}" y="48" text-anchor="middle" font-size="11.5" font-weight="600" fill="{MUTED}">{html.escape(label)} · n={len(pr)}</text>')
        lo, hi = lo_hi if lo_hi else ((min([v for _, a, b in pr for v in (a, b)]) if pr else 0), (max([v for _, a, b in pr for v in (a, b)]) if pr else 1))
        if hi == lo:
            hi = lo + 1
        y = lambda v: pt + ph - (v - lo) / (hi - lo) * ph
        for frac in (0, 0.5, 1):
            yv = lo + frac * (hi - lo)
            e.append(f'<line x1="{x0 + pl}" x2="{x0 + pw - pr_}" y1="{y(yv):.1f}" y2="{y(yv):.1f}" stroke="{GRID}"/>')
            e.append(f'<text x="{x0 + pl - 6}" y="{y(yv) + 4:.1f}" text-anchor="end" font-size="10" fill="{MUTED}">{yv:g}</text>')
        e.append(f'<text x="{xa}" y="{h - 18}" text-anchor="middle" font-size="12" fill="{V1C}" font-weight="600">V1</text>')
        e.append(f'<text x="{xb}" y="{h - 18}" text-anchor="middle" font-size="12" fill="{V2C}" font-weight="700">V2</text>')
        if not pr:
            e.append(f'<text x="{x0 + pw / 2}" y="{pt + ph / 2}" text-anchor="middle" font-size="12" fill="{MUTED}">Awaiting participant data</text>')
            continue
        for _, a, b in pr:
            e.append(f'<line x1="{xa}" y1="{y(a):.1f}" x2="{xb}" y2="{y(b):.1f}" stroke="{NEU}" stroke-width="1.4"/>')
            e.append(f'<circle cx="{xa}" cy="{y(a):.1f}" r="4" fill="{V1C}"/><circle cx="{xb}" cy="{y(b):.1f}" r="4" fill="{V2C}"/>')
        ma, mb = st.median(a for _, a, _ in pr), st.median(b for _, _, b in pr)
        e.append(f'<line x1="{xa}" y1="{y(ma):.1f}" x2="{xb}" y2="{y(mb):.1f}" stroke="{INK}" stroke-width="3"/>')
    e.append(f'<text x="16" y="{h - 4}" font-size="10" fill="{MUTED}">Grey lines: one participant each. Black line: medians.</text></svg>')
    with open(os.path.join(OUT, fname), 'w', encoding='utf-8') as f:
        f.write('\n'.join(e))


def pref_svg(fname):
    W, h = 620, 250
    e = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{h}" viewBox="0 0 {W} {h}" font-family="Segoe UI, Inter, sans-serif">',
         f'<rect width="{W}" height="{h}" fill="#ffffff"/>',
         f'<text x="16" y="24" font-size="14" font-weight="700" fill="{INK}">Final comparison: which version?</text>',
         f'<rect x="230" y="36" width="10" height="10" fill="{V1C}"/><text x="246" y="45" font-size="11" fill="{INK}">V1</text>',
         f'<rect x="280" y="36" width="10" height="10" fill="{V2C}"/><text x="296" y="45" font-size="11" fill="{INK}">V2</text>',
         f'<rect x="330" y="36" width="10" height="10" fill="{NEU}"/><text x="346" y="45" font-size="11" fill="{INK}">No preference</text>']
    for i, k in enumerate(PREF_IDS):
        y0 = 70 + i * 54
        c = prefs[k]
        tot = c['v1'] + c['v2'] + c['neutral']
        e.append(f'<text x="16" y="{y0 + 17}" font-size="12.5" fill="{INK}">{html.escape(PREF_LABELS[k])}</text>')
        bx, bw = 230, 360
        if not tot:
            e.append(f'<rect x="{bx}" y="{y0}" width="{bw}" height="26" rx="5" fill="#f4f3f8" stroke="{GRID}"/><text x="{bx + bw / 2}" y="{y0 + 17}" text-anchor="middle" font-size="11" fill="{MUTED}">Awaiting responses</text>')
            continue
        x = bx
        for b, col in (('v1', V1C), ('v2', V2C), ('neutral', NEU)):
            w = bw * c[b] / tot
            if w:
                e.append(f'<rect x="{x:.1f}" y="{y0}" width="{w:.1f}" height="26" fill="{col}" stroke="#fff"/>')
                e.append(f'<text x="{x + w / 2:.1f}" y="{y0 + 17}" text-anchor="middle" font-size="11.5" font-weight="700" fill="{"#fff" if b != "neutral" else INK}">{c[b]}</text>')
                x += w
    e.append('</svg>')
    with open(os.path.join(OUT, fname), 'w', encoding='utf-8') as f:
        f.write('\n'.join(e))


FIGS = [
    ('fig_ux_paired_core', 'Usability and decision quality', [('sus', 'SUS', (0, 100)), ('appropriate', 'Appropriate reliance', (0, 2)), ('final_correct', 'Final code correct', (0, 2))]),
    ('fig_ux_time', 'Time per version (seconds)', [('workflow_s', 'Whole workflow', None), ('debugging_s', 'Debugging only', None), ('first_decision_s_mean', 'First AI decision', None)]),
    ('fig_ux_effort', 'Effort, repetitiveness, engagement (1–7)', [('ux_effort', 'Mental effort ↓', (1, 7)), ('ux_repetitive', 'Repetitive ↓', (1, 7)), ('ux_engaged', 'Engaged ↑', (1, 7))]),
    ('fig_ux_evidence', 'Evidence discoverability vs comprehension', [('ux_evidence', 'Easy to find (1–7)', (1, 7)), ('evidence_comprehension', 'Read correctly (0/1)', (0, 1)), ('test_ownership_correct', 'Own vs AI tests (0/1)', (0, 1))]),
]
for fname, title, keys in FIGS:
    paired_svg(keys, f'{fname}.svg', title)
pref_svg('fig_ux_preferences.svg')

try:
    import matplotlib

    matplotlib.use('Agg')
    import matplotlib.pyplot as plt

    for fname, title, keys in FIGS:
        fig, axes = plt.subplots(1, len(keys), figsize=(3.3 * len(keys), 3.5), dpi=200)
        for ax, (key, label, lim) in zip(axes, keys):
            pr = pairs_for(key)
            for _, a, b in pr:
                ax.plot([0, 1], [a, b], color=NEU, lw=1.3, zorder=1)
            ax.scatter([0] * len(pr), [a for _, a, _ in pr], color=V1C, s=30, zorder=2)
            ax.scatter([1] * len(pr), [b for _, _, b in pr], color=V2C, s=30, zorder=2)
            if pr:
                ax.plot([0, 1], [st.median(a for _, a, _ in pr), st.median(b for _, _, b in pr)], color=INK, lw=2.6, zorder=3)
            else:
                ax.text(0.5, 0.5, 'Awaiting data', ha='center', va='center', transform=ax.transAxes, color=MUTED)
            if lim:
                ax.set_ylim(lim[0] - 0.05 * (lim[1] - lim[0]), lim[1] + 0.05 * (lim[1] - lim[0]))
            ax.set_xticks([0, 1], ['V1', 'V2'])
            ax.set_xlim(-0.4, 1.4)
            ax.set_title(f'{label}\n(n = {len(pr)})', fontsize=9)
            for sp in ('top', 'right'):
                ax.spines[sp].set_visible(False)
        fig.suptitle(title, fontsize=10.5, fontweight='bold')
        fig.tight_layout()
        fig.savefig(os.path.join(OUT, f'{fname}.png'))
        plt.close(fig)
    fig, ax = plt.subplots(figsize=(6.4, 2.6), dpi=200)
    for i, k in enumerate(PREF_IDS):
        c, left = prefs[k], 0
        for b, col, lab in (('v1', V1C, 'V1'), ('v2', V2C, 'V2'), ('neutral', NEU, 'No preference')):
            ax.barh(i, c[b], left=left, color=col, label=lab if i == 0 else None)
            if c[b]:
                ax.text(left + c[b] / 2, i, str(c[b]), ha='center', va='center', color='white' if b != 'neutral' else INK, fontsize=9, fontweight='bold')
            left += c[b]
    ax.set_yticks(range(3), [PREF_LABELS[k] for k in PREF_IDS])
    ax.invert_yaxis()
    ax.set_xlabel('participants')
    ax.legend(loc='lower right', fontsize=8, frameon=False)
    for sp in ('top', 'right'):
        ax.spines[sp].set_visible(False)
    fig.tight_layout()
    fig.savefig(os.path.join(OUT, 'fig_ux_preferences.png'))
    plt.close(fig)
except ImportError:
    print('matplotlib not installed: SVG figures written, PNG skipped (pip install matplotlib for PNGs).')

print(f"follow-up analysis: {flow['complete_analysed']} complete participant(s), {issues_total} data problem(s) -> {OUT}")
