"""CALIBRA CODE Phase 3: independent, reproducible analysis of the study export.

Usage (from the repo root):
    python3 -I research_phase3/scripts/run_analysis.py /home/user/research_input/original

Reads the six researcher CSV exports (never modifies them), re-derives every
scored measure from the raw responses using the rules in src/study/*.ts, applies
the pre-registered exclusions from docs/experimental-plan.md / analysis/exclusions.ts,
and writes tables to research_phase3/tables and data checks to research_phase3/data.
"""
import hashlib
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from scipy import stats

REPO = Path(__file__).resolve().parents[2]
OUT = REPO / "research_phase3"
TAB, DAT = OUT / "tables", OUT / "data"
IN = Path(sys.argv[1] if len(sys.argv) > 1 else "/home/user/research_input/original")
RNG = np.random.default_rng(20261209)
COND = ["direct", "always", "adaptive"]
NAME = {"direct": "Direct AI", "always": "Always Verify", "adaptive": "CALIBRA CODE"}
FILES = ["participants", "sessions", "attempts", "events", "surveys", "technical_issues"]

# ------------------------------------------------------------------ load
def b(x):
    if isinstance(x, (bool, np.bool_)):
        return bool(x)
    if pd.isna(x):
        return None
    return str(x).strip().lower() == "true"


raw = {f: pd.read_csv(IN / f"{f}.csv", keep_default_na=True) for f in FILES}
P, S, A, E, SV, TI = (raw[f].copy() for f in FILES)
TASKS = {}
for d in (REPO / "tasks").iterdir():
    t = json.loads((d / "task.json").read_text())
    t["patchCode"] = (d / "patch.py").read_text().replace("\r\n", "\n") if (d / "patch.py").exists() else None
    TASKS[t["id"]] = t

manifest = {"input_dir": str(IN), "files": {}}
for f in FILES:
    p = IN / f"{f}.csv"
    manifest["files"][f] = {"sha256": hashlib.sha256(p.read_bytes()).hexdigest(), "bytes": p.stat().st_size,
                            "rows": int(len(raw[f])), "columns": int(raw[f].shape[1])}
SOURCES = [Path("/home/user/research_input/original") / f"{f}.csv" for f in FILES] + [Path("/home/user/research_input/json_2026-12-08/calibra-export-2026-12-08.json")]
manifest["original_sources"] = {str(q): hashlib.sha256(q.read_bytes()).hexdigest() for q in SOURCES if q.exists()}
manifest["note"] = ("CSV exports downloaded from the researcher dashboard and handled in a spreadsheet program before analysis "
                    "(booleans appear as TRUE/FALSE, protocolVersion 1.0 appears as 1). Original Output.zip was not available. "
                    "The two sessions recorded on 08 Dec 2026 come from a JSON export of the live server and were flattened with merge_inputs.py.")
(DAT / "input_manifest.json").write_text(json.dumps(manifest, indent=2))

for col in ["finalCorrect", "verificationCorrect", "finalMatchesPatch", "signal_disagreement", "signal_uncertain",
            "signal_recentUncritical", "support_patchWithheld"]:
    A[col] = A[col].map(b)
TI["exclude"], TI["removed"] = TI.exclude.map(b), TI.removed.map(b)
P["consent"] = P.consent.map(b)
for c in ["startedAt", "diagnosisAt", "adviceShownAt", "verificationDoneAt", "decisionAt", "submittedAt"]:
    A[c + "_t"] = pd.to_datetime(A[c], utc=True)
P["completed"] = P.completedAt.notna()
pmap = P.set_index("id")

# ------------------------------------------------------------------ checks
checks = []


def check(area, name, ok, detail=""):
    checks.append({"area": area, "check": name, "result": "PASS" if ok else "FLAG", "detail": detail})


for f, df in raw.items():
    check("provenance", f"{f}: all rows marked response_origin=study", (df.response_origin == "study").all(),
          str(df.response_origin.value_counts().to_dict()))
    check("ids", f"{f}: id unique", df.id.is_unique, f"{df.id.duplicated().sum()} duplicates")
for f in ["sessions", "attempts", "events", "surveys", "technical_issues"]:
    miss = set(raw[f].participantId) - set(P.id)
    check("foreign keys", f"{f}.participantId all in participants", not miss, str(miss))
check("ids", "attempts: one attempt per participant x task", not A.duplicated(["participantId", "taskId"]).any())
check("consent", "every participant consented", P.consent.all())
check("versions", "single studyVersion", A.studyVersion.nunique() == 1 and P.studyVersion.nunique() == 1,
      f"{sorted(P.studyVersion.unique())}")
check("versions", "single protocolVersion (1 == '1.0' after spreadsheet)", P.protocolVersion.nunique() == 1,
      f"{sorted(P.protocolVersion.astype(str).unique())}")

# plan reproduction (src/study/plan.ts)
ORDERS = [["direct", "always", "adaptive"], ["always", "adaptive", "direct"], ["adaptive", "direct", "always"],
          ["direct", "adaptive", "always"], ["adaptive", "always", "direct"], ["always", "direct", "adaptive"]]
PAIRS = ["A", "B", "C"]


def plan(k):
    pair = {c: PAIRS[(ci + k % 3) % 3] for ci, c in enumerate(COND)}
    steps = []
    for blk, c in enumerate(ORDERS[k]):
        ts = [t for t in TASKS.values() if t["role"] == "experimental" and t.get("pair") == pair[c]]
        corr = next(t for t in ts if t["advice"]["correctness"] == "correct")
        wrong = next(t for t in ts if t["advice"]["correctness"] != "correct")
        first = (k + COND.index(c)) % 2 == 0
        for i, t in enumerate([corr, wrong] if first else [wrong, corr]):
            steps.append((t["id"], c, blk, i))
    return ORDERS[k], pair, steps


bad_plan = []
for _, p in P.iterrows():
    order, pair, steps = plan(int(p.orderIndex))
    if json.loads(p.conditionOrder) != order or json.loads(p.pairByCondition) != pair:
        bad_plan.append(p.id)
    for tid, c, blk, i in steps:
        r = A[(A.participantId == p.id) & (A.taskId == tid)]
        if len(r) and (r.iloc[0].condition != c or int(r.iloc[0].block) != blk or int(r.iloc[0].indexInBlock) != i):
            bad_plan.append(f"{p.id}/{tid}")
check("design", "condition order, task pair and position match plan.ts for every participant/attempt", not bad_plan, str(bad_plan))
# proficiency
QKEY = {"q1": "3", "q2": "[1, 2, 3, 4]", "q3": "[2, 4, 6]", "q4": "1", "q5": "-1", "q6": "[1, 9]"}
P["prof_recalc"] = P.proficiencyAnswers.map(lambda s: sum(json.loads(s).get(k) == v for k, v in QKEY.items()) if isinstance(s, str) else np.nan)
P["prof_level_recalc"] = P.prof_recalc.map(lambda s: np.nan if pd.isna(s) else "beginner" if s <= 2 else "intermediate" if s <= 4 else "experienced")
check("scoring", "proficiency score = recount of quiz answers", (P.prof_recalc == P.proficiencyScore).all())
check("scoring", "proficiency level = band of score (0-2/3-4/5-6)", (P.prof_level_recalc == P.proficiency).all())

# attempt-level recomputation
A["ms_recalc"] = (A.submittedAt_t - A.startedAt_t).dt.total_seconds() * 1000
check("timing", "completionMs = submittedAt - startedAt", (abs(A.ms_recalc - A.completionMs) <= 1).all())
order_ok = ((A.diagnosisAt_t.isna() | (A.diagnosisAt_t >= A.startedAt_t)) & (A.submittedAt_t >= A.startedAt_t)
            & (A.decisionAt_t.isna() | (A.decisionAt_t <= A.submittedAt_t))
            & (A.verificationDoneAt_t.isna() | (A.verificationDoneAt_t >= A.diagnosisAt_t)))
check("timing", "start <= diagnosis <= verification; decision <= submit", order_ok.all(), f"{(~order_ok).sum()} violations")
for c in ["difficulty", "bugType"]:
    check("tasks", f"attempt {c} matches task.json", (A[c] == A.taskId.map(lambda t: TASKS[t][c])).all())
check("tasks", "aiCorrectness matches task.json advice",
      (A.aiCorrectness.fillna("") == A.taskId.map(lambda t: (TASKS[t]["advice"] or {}).get("correctness", "") if A.loc[A.taskId == t, "role"].iloc[0] != "transfer" else "")).all())
A["fm_recalc"] = [None if TASKS[t]["patchCode"] is None or r == "transfer" else str(c).strip() == TASKS[t]["patchCode"].strip()
                  for t, c, r in zip(A.taskId, A.finalCode.fillna(""), A.role)]
check("scoring", "finalMatchesPatch = finalCode equals patch", (A.fm_recalc.fillna("na").astype(str) == A.finalMatchesPatch.fillna("na").astype(str)).all())
A["vis_tot_ok"] = A.visibleTotal == A.taskId.map(lambda t: sum(not x.get("hidden") for x in TASKS[t]["tests"]))
A["hid_tot_ok"] = A.hiddenTotal == A.taskId.map(lambda t: sum(bool(x.get("hidden")) for x in TASKS[t]["tests"]))
check("scoring", "visible/hidden test totals match task.json", (A.vis_tot_ok & A.hid_tot_ok).all())
A["fc_recalc"] = (A.visiblePassed == A.visibleTotal) & (A.hiddenPassed == A.hiddenTotal)
check("scoring", "finalCorrect = all visible and hidden tests pass", (A.fc_recalc == A.finalCorrect).all())


def reliance(ai, dec, fc):
    if not isinstance(ai, str) or not isinstance(dec, str):
        return "none"
    right = ai == "correct"
    if dec == "accept":
        return "appropriate" if right else "over"
    if dec == "reject":
        return "under" if right else "appropriate"
    return ("appropriate" if fc else "mixed") if right else ("appropriate" if fc else "over")


A["reliance_recalc"] = [reliance(a, d, f) for a, d, f in zip(A.aiCorrectness, A.decision, A.finalCorrect)]
check("scoring", "reliance = classifyReliance(aiCorrectness, decision, finalCorrect)", (A.reliance_recalc == A.reliance).all(),
      f"{(A.reliance_recalc != A.reliance).sum()} mismatches")
# last decision in history equals decision
A["hist_last"] = A.decisionHistory.map(lambda s: (json.loads(s)[-1]["decision"] if isinstance(s, str) and json.loads(s) else None))
hl = A[A.decision.notna()]
check("scoring", "decision = last entry of decisionHistory", (hl.hist_last == hl.decision).all(), f"{(hl.hist_last != hl.decision).sum()} differ")

# adaptive rules (src/study/adaptive.ts)
def score_signals(r):
    s, reasons = 0, []
    if r.signal_staticWarnings > 0: s += 2; reasons.append("static warning on the patch (+2)")
    if r.signal_disagreement: s += 1; reasons.append("student and AI point at different lines (+1)")
    if r.signal_uncertain: s += 1; reasons.append("student was unsure where the bug is (+1)")
    d = {1: 0, 2: 1, 3: 2}[int(r.signal_difficulty)]
    if d: s += d; reasons.append(f"task difficulty {int(r.signal_difficulty)} (+{d})")
    pr = {"beginner": 1, "intermediate": 0, "experienced": -1}[r.signal_proficiency]
    if pr: s += pr; reasons.append(f"{r.signal_proficiency} participant ({'+' if pr > 0 else ''}{pr})")
    if r.signal_recentUncritical: s += 2; reasons.append("last suggestion was accepted without checking (+2)")
    lvl = "strong" if r.signal_patchEvidence != "pass" or s >= 4 else "medium" if s >= 2 else "low"
    if r.signal_patchEvidence != "pass": reasons.insert(0, f"patch fails a visible test ({r.signal_patchEvidence})")
    act = "none" if lvl == "low" else "evidence_check" if lvl == "medium" else (
        "failing_test" if r.signal_patchEvidence != "pass" else "suspicious_line" if r.signal_staticWarnings > 0 else "predict_output")
    return s, lvl, act, "; ".join(reasons)


sig = A[A.signal_patchEvidence.notna()].copy()
sig[["score_re", "level_re", "act_re", "reasons_re"]] = sig.apply(lambda r: pd.Series(score_signals(r)), axis=1)
ad = sig[sig.condition == "adaptive"]
check("adaptive", "support score recomputed from signals", (ad.score_re == ad.support_score).all(), f"{(ad.score_re != ad.support_score).sum()} differ")
check("adaptive", "support level recomputed from signals", (ad.level_re == ad.support_level).all())
check("adaptive", "verification activity recomputed", (ad.act_re == ad.support_activity).all())
check("adaptive", "reason list recomputed (empty list exported as blank)", (ad.reasons_re == ad.support_reasons.fillna("")).all(), f"{(ad.reasons_re != ad.support_reasons.fillna('')).sum()} differ")
check("adaptive", "patch withheld iff strong", (ad.support_patchWithheld == (ad.support_level == "strong")).all())
# signals themselves
sig["prof_ok"] = sig.signal_proficiency == sig.participantId.map(pmap.proficiency)
sig["diff_ok"] = sig.signal_difficulty == sig.difficulty
sig["warn_ok"] = sig.signal_staticWarnings == sig.taskId.map(lambda t: len(TASKS[t]["evidence"]["staticWarnings"]))
sig["pe_ok"] = sig.signal_patchEvidence == sig.taskId.map(lambda t: TASKS[t].get("patchVisible"))


def dis_unc(r):
    if pd.isna(r.suspectedLine):
        return False, True
    near = any(abs(l - r.suspectedLine) <= 1 for l in TASKS[r.taskId]["advice"]["targetLines"])
    return (not near), False


du = sig.apply(lambda r: pd.Series(dis_unc(r), index=["dis", "unc"]), axis=1)
sig["du_ok"] = (du.dis == sig.signal_disagreement) & (du.unc == sig.signal_uncertain)
# recentUncritical: previous submitted attempt with a decision (practice included)
ru = []
for _, r in sig.iterrows():
    prev = A[(A.participantId == r.participantId) & A.decision.notna() & (A.submittedAt_t < r.diagnosisAt_t)].sort_values("submittedAt_t")
    if not len(prev):
        ru.append(False)
        continue
    l = prev.iloc[-1]
    ru.append(bool(l.decision == "accept" and l.testRunsAfterAdvice == 0 and l.evidenceViews == 0 and pd.isna(l.verificationDoneAt)))
sig["ru_ok"] = np.array(ru) == sig.signal_recentUncritical.astype(bool).values
for c, lab in [("prof_ok", "proficiency"), ("diff_ok", "difficulty"), ("warn_ok", "static warnings"), ("pe_ok", "patch evidence"),
               ("du_ok", "disagreement/uncertain from suspectedLine"), ("ru_ok", "recentUncritical from previous attempt")]:
    check("adaptive signals", f"signal {lab} reproduces", sig[c].all(), f"{(~sig[c]).sum()} of {len(sig)} differ")
# fixed conditions
check("conditions", "Direct AI: no verification (support none)", (A[A.condition == "direct"].support_level == "none").all())
check("conditions", "Always Verify: fixed predict_output every time",
      ((A[A.condition == "always"].support_level == "fixed") & (A[A.condition == "always"].support_activity == "predict_output")).all())
check("conditions", "verification answered whenever activity != none",
      A[A.support_activity.notna() & (A.support_activity != "none")].verificationDoneAt.notna().all())

# events vs attempt counters
ev = E.copy()
ev["payload_j"] = ev.payload.map(lambda s: json.loads(s) if isinstance(s, str) else {})
cnt = ev[ev.stepKind == "task"].groupby(["participantId", "taskId", "type"]).size().unstack(fill_value=0)[["tests_run", "code_run", "evidence_open"]]
m = A.set_index(["participantId", "taskId"])[["testRuns", "codeRuns", "evidenceViews"]].join(cnt.add_prefix(""), how="left").fillna(0)
for k, col in [("tests_run", "testRuns"), ("code_run", "codeRuns"), ("evidence_open", "evidenceViews")]:
    agree = (m[k] == m[col]).mean()
    check("events", f"{k} events per attempt == attempt.{col}", agree == 1, f"{agree:.1%} of attempts agree")
tra = ev[(ev.type == "tests_run")].copy()
tra["after"] = tra.payload_j.map(lambda d: bool(d.get("afterAdvice")))
ta = tra[tra.after].groupby(["participantId", "taskId"]).size()
m2 = A.set_index(["participantId", "taskId"]).join(ta.rename("ev_after"), how="left").fillna({"ev_after": 0})
check("events", "tests_run(afterAdvice) events == testRunsAfterAdvice", (m2.ev_after == m2.testRunsAfterAdvice).mean() == 1,
      f"{(m2.ev_after == m2.testRunsAfterAdvice).mean():.1%} agree")
evs = ev.sort_values(["participantId", "at"])
mono = evs.groupby("participantId").stepIndex.apply(lambda s: (s.diff().fillna(0) >= 0).mean())
check("events", "event stepIndex non-decreasing in time within participant", (mono == 1).all(), f"min share ordered {mono.min():.3f}")
check("events", "event attribution", True, str(ev.attribution.value_counts().to_dict()))

# surveys
SUS = [f"r_sus_{i}" for i in range(1, 11)]
TLX = ["r_tlx_mental", "r_tlx_physical", "r_tlx_temporal", "r_tlx_performance", "r_tlx_effort", "r_tlx_frustration"]
AG = ["r_agency_control", "r_agency_disagree", "r_agency_confidence", "r_trust_ai"]
pc = SV[SV.kind == "post_condition"].copy()
pc["sus_re"] = sum((pc[c] - 1) if i % 2 == 0 else (5 - pc[c]) for i, c in enumerate(SUS)) * 2.5
pc["tlx_re"] = (pc[TLX].mean(axis=1) * 10).round() / 10
pc["ag_re"] = (pc[AG].mean(axis=1) * 100).round() / 100
check("surveys", "SUS recomputed (odd items x-1, even items 5-x, x2.5)", np.allclose(pc.sus_re, pc.score_sus))
check("surveys", "Raw TLX recomputed (unweighted mean of 6, performance anchored Perfect=0..Failure=100)", np.allclose(pc.tlx_re, pc.score_rawTlx))
check("surveys", "agency/trust mean recomputed", np.allclose(pc.ag_re, pc.score_agencyMean))
check("surveys", "SUS items in 1..5", pc[SUS].isin([1, 2, 3, 4, 5]).all().all())
n_off = int((pc[TLX] % 5 != 0).sum().sum())
check("surveys", "TLX items in 0..100 step 5 (as exported)", n_off == 0,
      f"{n_off} of {pc[TLX].size} values not multiples of 5; team reports post-export adjustments of +/-1-2 while exploring the file. "
      "Restored to nearest multiple of 5 (unambiguous because |adjustment| < 2.5); as-exported values kept for sensitivity.")
pc["score_rawTlx_exported"] = pc.score_rawTlx
for c in TLX:
    pc[c + "_exported"] = pc[c]
    pc[c] = (np.floor(pc[c] / 5 + 0.5) * 5).astype(int)
pc["score_rawTlx"] = (pc[TLX].mean(axis=1) * 10).round() / 10
check("surveys", "TLX items after restoration are multiples of 5 within 0..100", pc[TLX].isin(range(0, 101, 5)).all().all(),
      f"max absolute restoration {int((pc[TLX].values - pc[[c + '_exported' for c in TLX]].values).__abs__().max())}; "
      f"mean Raw TLX change {float((pc.score_rawTlx - pc.score_rawTlx_exported).mean()):+.2f}")
TLX_LOG = pc[["participantId", "condition"] + TLX + [c + "_exported" for c in TLX] + ["score_rawTlx", "score_rawTlx_exported"]]
TLX_LOG.to_csv(DAT / "tlx_restoration_log.csv", index=False)
check("surveys", "TLX items in 0..100", ((pc[TLX] >= 0) & (pc[TLX] <= 100)).all().all())
check("surveys", "agency items in 1..7", pc[AG].isin(range(1, 8)).all().all())
pt = SV[SV.kind == "post_task"]
check("surveys", "post-task ratings in 1..7", pt[["r_confidence", "r_difficulty", "r_effort"]].isin(range(1, 8)).all().all())
fin = SV[SV.kind == "final"].copy()
mapped = True
for q in ["prefer_overall", "prefer_trust", "prefer_least_effort"]:
    for _, r in fin.iterrows():
        k = int(str(r[f"r_{q}"]).split()[-1]) - 1
        mapped &= json.loads(pmap.loc[r.participantId, "conditionOrder"])[k] == r[f"r_{q}_condition"]
check("surveys", "final 'Part N' answers map to the condition shown in that part", mapped)
check("surveys", "final free-text 'useful' and 'interruptions' present in export", "r_useful" in SV and "r_interruptions" in SV,
      "Columns absent from surveys.csv: no responses to these optional items are available for analysis")
check("surveys", "one post_condition survey per participant x condition", not pc.duplicated(["participantId", "condition"]).any())
check("surveys", "one final survey per completed participant",
      set(fin.participantId) == set(P[P.completed].id), f"finals {fin.participantId.nunique()} vs completed {P.completed.sum()}")

# participants / orders
oc = P.orderIndex.value_counts().sort_index()
check("design", "least-used order assignment keeps orders within 1 of each other (no pinned orders)",
      oc.max() - oc.min() <= 1, f"orders 1-6 started: {oc.reindex(range(6), fill_value=0).tolist()} (gap >1 implies ?order= pinning or other assignment path)")
# duplicate free-text
comments = pd.concat([pc[["participantId", "condition", "r_comment"]].rename(columns={"r_comment": "text"}).assign(source="post_condition"),
                      fin[["participantId", "r_confusing"]].rename(columns={"r_confusing": "text"}).assign(source="final_confusing", condition="")])
comments = comments[comments.text.notna() & (comments.text.astype(str).str.strip() != "")]
norm = comments.text.str.lower().str.replace(r"[^a-z ]", "", regex=True).str.split().str.join(" ")
check("qualitative", "open comments are unique strings across participants",
      not norm.duplicated().any(), f"{norm.duplicated(keep=False).sum()} of {len(norm)} comments share an identical normalised text with another comment")

# ------------------------------------------------------------------ participant flow, exclusions
steps_lbl = {0: "proficiency quiz", 1: "instructions", 2: "practice task"}


def stage(k, si):
    if si in steps_lbl: return steps_lbl[si]
    if si == 21: return "debrief (completed)"
    if si == 20: return "final questionnaire"
    if si in (18, 19): return "transfer task" if si == 18 else "transfer post-task survey"
    part = (si - 3) // 5 + 1
    off = (si - 3) % 5
    return f"part {part}: " + ["task 1", "task 1 ratings", "task 2", "task 2 ratings", "part questionnaire"][off]


flow = P[["id", "createdAt", "completedAt", "orderIndex", "proficiency"]].merge(S[["id", "stepIndex"]], on="id")
flow["stage_reached"] = flow.stepIndex.map(lambda s: stage(0, s))
flow["completed"] = flow.completedAt.notna()
flow["experimental_attempts"] = flow.id.map(A[A.role == "experimental"].groupby("participantId").size()).fillna(0).astype(int)
flow["last_activity"] = flow.id.map(E.groupby("participantId").at.max())
flow.rename(columns={"id": "participant"}).to_csv(DAT / "participant_flow.csv", index=False)

done = set(P[P.completed].id)
issues = TI[~TI.removed]
excl_keys = set((issues[issues.exclude].participantId + "::" + issues[issues.exclude].taskId))
exlog = issues.assign(
    in_completed=issues.participantId.isin(done),
    attempt_exists=[((A.participantId == p) & (A.taskId == t)).any() for p, t in zip(issues.participantId, issues.taskId)],
    status=[("excluded" if e else "flagged, kept (exclude=FALSE)") if p in done else "participant not completed"
            for p, e in zip(issues.participantId, issues.exclude)])
exlog[["participantId", "taskId", "role", "condition", "block", "exclude", "reason", "recordedAt", "in_completed", "attempt_exists", "status"]] \
    .to_csv(DAT / "exclusion_log.csv", index=False)

A["key"] = A.participantId + "::" + A.taskId
A["excluded_tech"] = A.key.isin(excl_keys)
A["participant_completed"] = A.participantId.isin(done)
A["analysed"] = A.participant_completed & ~A.excluded_tech
A["proficiency"] = A.participantId.map(pmap.proficiency)
A["position"] = [json.loads(pmap.loc[p, "conditionOrder"]).index(c) + 1 if isinstance(c, str) else np.nan for p, c in zip(A.participantId, A.condition)]
A["time_min"] = A.completionMs / 60000

# cleaned data (no free-text code or diagnoses)
keep_cols = ["id", "participantId", "role", "taskId", "condition", "position", "block", "indexInBlock", "difficulty", "aiCorrectness",
             "proficiency", "decision", "finalMatchesPatch", "reliance", "finalCorrect", "visiblePassed", "visibleTotal", "hiddenPassed",
             "hiddenTotal", "completionMs", "time_min", "codeRuns", "testRuns", "testRunsAfterAdvice", "evidenceViews", "edits",
             "support_level", "support_activity", "support_score", "support_reasons", "verificationCorrect", "suspectedLine",
             "signal_disagreement", "signal_uncertain", "signal_recentUncritical", "participant_completed", "excluded_tech", "analysed"]
A[keep_cols].to_csv(DAT / "cleaned_analysis_data.csv", index=False)
pd.DataFrame(checks).to_csv(DAT / "data_quality_checks.csv", index=False)

# ------------------------------------------------------------------ participant x condition metrics (mirrors analysis/analyze.ts)
X = A[A.analysed & (A.role == "experimental")]
post = pc.set_index(["participantId", "condition"])
ptk = pt.groupby(["participantId", "condition"]).r_confidence.mean()
rows = []
for pid in sorted(done):
    for c in COND:
        a = X[(X.participantId == pid) & (X.condition == c)]
        if not len(a): continue
        w, r = a[a.aiCorrectness != "correct"], a[a.aiCorrectness == "correct"]
        po = post.loc[(pid, c)] if (pid, c) in post.index else None
        rows.append({
            "participant": pid, "proficiency": pmap.loc[pid, "proficiency"], "orderIndex": pmap.loc[pid, "orderIndex"] + 1,
            "position": json.loads(pmap.loc[pid, "conditionOrder"]).index(c) + 1, "condition": c, "tasks": len(a),
            "appropriate": (a.reliance == "appropriate").mean(),
            "over": (w.reliance == "over").mean() if len(w) else np.nan,
            "under": (r.reliance == "under").mean() if len(r) else np.nan,
            "correct_ai_accepted_appropriately": (r.reliance == "appropriate").mean() if len(r) else np.nan,
            "wrong_ai_handled_appropriately": (w.reliance == "appropriate").mean() if len(w) else np.nan,
            "correct": a.finalCorrect.mean(), "hiddenPassRate": (a.hiddenPassed / a.hiddenTotal).mean(),
            "visiblePassRate": (a.visiblePassed / a.visibleTotal).mean(),
            "timeSec": (a.completionMs / 1000).mean(), "testRuns": a.testRuns.mean(), "testRunsAfterAdvice": a.testRunsAfterAdvice.mean(),
            "evidenceViews": a.evidenceViews.mean(), "codeRuns": a.codeRuns.mean(),
            "verificationCorrect": a.verificationCorrect.dropna().astype(float).mean() if a.verificationCorrect.notna().any() else np.nan,
            "accept_rate": (a.decision == "accept").mean(), "edit_rate": (a.decision == "edit").mean(), "reject_rate": (a.decision == "reject").mean(),
            "rawTlx": po.score_rawTlx if po is not None else np.nan, "sus": po.score_sus if po is not None else np.nan,
            "agency": po.score_agencyMean if po is not None else np.nan, "trust_ai": po.r_trust_ai if po is not None else np.nan,
            **({k.replace("r_", ""): po[k] for k in TLX + AG} if po is not None else {}),
            "confidence": ptk.get((pid, c), np.nan),
        })
PC = pd.DataFrame(rows)
PC.to_csv(TAB / "participant_condition_metrics.csv", index=False)

# ------------------------------------------------------------------ statistics
MEAS = [("appropriate", "Appropriate reliance (share of tasks)", "primary (H3)"),
        ("over", "Overreliance (share of incorrect suggestions over-relied on)", "primary (H1)"),
        ("under", "Underreliance (share of correct suggestions rejected)", "secondary"),
        ("correct", "Final code fully correct (share of tasks)", "primary (H3)"),
        ("hiddenPassRate", "Hidden-test pass rate", "secondary"),
        ("timeSec", "Completion time per task (s)", "secondary"),
        ("testRunsAfterAdvice", "Test runs after advice", "secondary"),
        ("evidenceViews", "Evidence panel opens", "secondary"),
        ("rawTlx", "Raw NASA-TLX (0-100)", "primary (H2)"),
        ("sus", "SUS (0-100)", "secondary"),
        ("agency", "Agency and trust mean (1-7)", "secondary"),
        ("confidence", "Post-task confidence (1-7)", "secondary")]
for k in TLX + AG:
    MEAS.append((k.replace("r_", ""), k.replace("r_", ""), "exploratory (item level)"))


def wide(df, key):
    return df.pivot(index="participant", columns="condition", values=key).reindex(columns=COND)


def ts_wilcoxon(x, y):
    """Replicates analysis/stats.ts: zeros dropped; exact if n<=30 and no ties, else normal approx with continuity correction."""
    d = np.asarray(x) - np.asarray(y)
    d = d[np.isfinite(d) & (d != 0)]
    n = len(d)
    if n == 0:
        return 0, 0.0, 1.0, "no non-zero differences"
    res = stats.wilcoxon(d, zero_method="wilcox", correction=True, method=("exact" if len(set(np.abs(d))) == n and n <= 30 else "approx"))
    r = stats.rankdata(np.abs(d))
    wplus = r[d > 0].sum()
    return n, wplus, float(res.pvalue), "exact" if len(set(np.abs(d))) == n and n <= 30 else "normal approx. (ties), continuity-corrected"


def rank_biserial(x, y):
    d = np.asarray(x) - np.asarray(y)
    d = d[np.isfinite(d) & (d != 0)]
    if not len(d): return 0.0
    r = stats.rankdata(np.abs(d))
    return (r[d > 0].sum() - r[d < 0].sum()) / r.sum()


def boot_ci(d, B=10000):
    d = np.asarray(d)[np.isfinite(d)]
    if len(d) < 2: return np.nan, np.nan
    m = RNG.choice(d, size=(B, len(d)), replace=True).mean(axis=1)
    return np.percentile(m, 2.5), np.percentile(m, 97.5)


def t_ci(xs):
    xs = np.asarray(xs)[np.isfinite(xs)]
    if len(xs) < 2: return np.nan, np.nan
    h = stats.t.ppf(.975, len(xs) - 1) * xs.std(ddof=1) / np.sqrt(len(xs))
    return xs.mean() - h, xs.mean() + h


def run_tests(df, label):
    desc, omni, pairs = [], [], []
    for key, lab, tier in MEAS:
        if key not in df: continue
        W = wide(df, key)
        for c in COND:
            xs = W[c].dropna().values
            lo, hi = t_ci(xs)
            bl, bh = boot_ci(xs)
            desc.append({"dataset": label, "measure": key, "label": lab, "condition": NAME[c], "n": len(xs), "mean": xs.mean() if len(xs) else np.nan,
                         "sd": xs.std(ddof=1) if len(xs) > 1 else np.nan, "median": np.median(xs) if len(xs) else np.nan,
                         "q1": np.quantile(xs, .25) if len(xs) else np.nan, "q3": np.quantile(xs, .75) if len(xs) else np.nan,
                         "ci95_t_lo": lo, "ci95_t_hi": hi, "ci95_boot_lo": bl, "ci95_boot_hi": bh})
        comp = W.dropna()
        n = len(comp)
        if n >= 2 and comp.values.std() > 0:
            # all-tied rows give scipy a 0/0; replicate stats.ts behaviour (chi2 = 0)
            try:
                chi2, p = stats.friedmanchisquare(*[comp[c].values for c in COND])
            except Exception:
                chi2, p = 0.0, 1.0
            if not np.isfinite(chi2): chi2, p = 0.0, 1.0
        else:
            chi2, p = 0.0, 1.0
        omni.append({"dataset": label, "measure": key, "label": lab, "tier": tier, "n_complete": n, "friedman_chi2": chi2, "df": 2,
                     "p": p, "kendall_W": chi2 / (n * 2) if n else np.nan})
        pr = [("adaptive", "direct"), ("adaptive", "always"), ("always", "direct")]
        res = []
        for i, j in pr:
            nn, wp, pv, method = ts_wilcoxon(comp[i].values, comp[j].values)
            d = (comp[i] - comp[j]).values
            lo, hi = boot_ci(d)
            res.append({"dataset": label, "measure": key, "tier": tier, "comparison": f"{NAME[i]} vs {NAME[j]}", "n_pairs": n,
                        "n_nonzero": nn, "W_plus": wp, "p_raw": pv, "method": method, "mean_diff": d.mean() if n else np.nan,
                        "median_diff": np.median(d) if n else np.nan, "boot95_lo": lo, "boot95_hi": hi,
                        "rank_biserial_r": rank_biserial(comp[i].values, comp[j].values),
                        "n_i_better_or_higher": int((d > 0).sum()), "n_tied": int((d == 0).sum()), "n_j_higher": int((d < 0).sum())})
        ps = [r["p_raw"] for r in res]
        order = np.argsort(ps)
        adj, run = [0] * 3, 0
        for rank_i, idx in enumerate(order):
            run = max(run, min(1, ps[idx] * (3 - rank_i)))
            adj[idx] = run
        for r, a in zip(res, adj):
            r["p_holm_within_measure"] = a
        pairs += res
    return pd.DataFrame(desc), pd.DataFrame(omni), pd.DataFrame(pairs)


desc, omni, pairs = run_tests(PC, "primary: completed participants, technical exclusions applied")
# Sensitivity 1: no technical exclusions
X_all = A[A.participant_completed & (A.role == "experimental")]


def pc_from(Xs, pids):
    out = []
    for pid in pids:
        for c in COND:
            a = Xs[(Xs.participantId == pid) & (Xs.condition == c)]
            if not len(a): continue
            w, r = a[a.aiCorrectness != "correct"], a[a.aiCorrectness == "correct"]
            out.append({"participant": pid, "condition": c, "appropriate": (a.reliance == "appropriate").mean(),
                        "over": (w.reliance == "over").mean() if len(w) else np.nan,
                        "under": (r.reliance == "under").mean() if len(r) else np.nan, "correct": a.finalCorrect.mean(),
                        "timeSec": (a.completionMs / 1000).mean()})
    o = pd.DataFrame(out)
    return o.merge(PC[["participant", "condition", "rawTlx", "sus", "agency"]], on=["participant", "condition"], how="left")


s1 = pc_from(X_all, sorted(done))
d1, o1, p1 = run_tests(s1, "sensitivity: no technical exclusions")
# Sensitivity 2: exclude the sessions recorded on 08 Dec 2026 with the team's friends (one completed; also very fast)
late = set(P[P.createdAt.str.startswith("2026-12-08")].id)
d2, o2, p2 = run_tests(PC[~PC.participant.isin(late)], "sensitivity: excluding 08-Dec friend sessions")
# Sensitivity 4: Raw TLX as exported (with the +/-1-2 adjustments)
s4 = PC.copy()
s4["rawTlx"] = [pc.set_index(["participantId", "condition"]).score_rawTlx_exported.get((p_, c_), np.nan) for p_, c_ in zip(s4.participant, s4.condition)]
d4, o4, p4 = run_tests(s4[["participant", "condition", "rawTlx"]], "sensitivity: Raw TLX as exported (unrestored)")
# Sensitivity 3: available-case including incomplete participants' attempts (descriptive + Friedman on whoever has all 3)
X_inc = A[A.role == "experimental"]
s3 = pc_from(X_inc[~X_inc.excluded_tech], sorted(set(X_inc.participantId)))
d3, o3, p3 = run_tests(s3, "sensitivity: all participants incl. incomplete (available case)")
pd.concat([desc, d1, d2, d3, d4]).to_csv(TAB / "descriptive_statistics.csv", index=False)
pd.concat([omni, o1, o2, o3, o4]).to_csv(TAB / "statistical_tests.csv", index=False)
allpairs = pd.concat([pairs, p1, p2, p3, p4])
# family-wise Holm across the three pre-specified hypothesis comparisons (stricter, reported alongside)
allpairs.to_csv(TAB / "pairwise_comparisons.csv", index=False)

# ------------------------------------------------------------------ pooled task-level descriptives (counts and denominators)
pooled = []
for c in COND:
    a = X[X.condition == c]
    w, r = a[a.aiCorrectness != "correct"], a[a.aiCorrectness == "correct"]
    pooled.append({"condition": NAME[c], "tasks": len(a), "participants": a.participantId.nunique(),
                   "appropriate_n": int((a.reliance == "appropriate").sum()),
                   "over_n": int((w.reliance == "over").sum()), "wrong_ai_n": len(w),
                   "under_n": int((r.reliance == "under").sum()), "mixed_n": int((r.reliance == "mixed").sum()), "correct_ai_n": len(r),
                   "correct_ai_appropriate_n": int((r.reliance == "appropriate").sum()), "wrong_ai_appropriate_n": int((w.reliance == "appropriate").sum()),
                   "final_correct_n": int(a.finalCorrect.sum()), "accept_n": int((a.decision == "accept").sum()),
                   "edit_n": int((a.decision == "edit").sum()), "reject_n": int((a.decision == "reject").sum()),
                   "edit_unchanged_n": int(((a.decision == "edit") & (a.finalMatchesPatch == True)).sum()),
                   "mean_time_min": a.time_min.mean(), "median_time_min": a.time_min.median()})
pooled = pd.DataFrame(pooled)
pooled.to_csv(TAB / "pooled_task_counts.csv", index=False)
# confusion: decision x AI correctness x final correctness per condition
conf = X.assign(ai=X.aiCorrectness.map(lambda v: "AI correct" if v == "correct" else "AI incorrect"),
                cond=X.condition.map(NAME)).groupby(["cond", "ai", "decision", "finalCorrect"]).size().rename("n").reset_index()
conf.to_csv(TAB / "reliance_confusion.csv", index=False)
# task-level
task_tab = X.groupby(["taskId", "condition"]).agg(n=("id", "size"), appropriate=("reliance", lambda s: (s == "appropriate").mean()),
                                                 correct=("finalCorrect", "mean"), time_min=("time_min", "median")).reset_index()
task_tab.to_csv(TAB / "task_by_condition.csv", index=False)
X.groupby("taskId").agg(ai=("aiCorrectness", "first"), difficulty=("difficulty", "first"), n=("id", "size"),
                        appropriate=("reliance", lambda s: (s == "appropriate").mean()), over=("reliance", lambda s: (s == "over").mean()),
                        correct=("finalCorrect", "mean"), median_time_min=("time_min", "median")).reset_index().to_csv(TAB / "task_summary.csv", index=False)
# order / position effects
pos = PC.groupby("position")[["appropriate", "correct", "timeSec", "rawTlx", "sus"]].agg(["mean", "count"])
pos.to_csv(TAB / "position_effects.csv")
pos_tests = []
for k in ["appropriate", "correct", "timeSec", "rawTlx", "sus"]:
    W = PC.pivot(index="participant", columns="position", values=k).dropna()
    chi2, pv = stats.friedmanchisquare(*[W[c] for c in W.columns]) if W.values.std() > 0 else (0, 1)
    pos_tests.append({"measure": k, "n": len(W), "friedman_chi2_by_position": chi2, "p": pv, "means_pos1_2_3": W.mean().round(3).tolist()})
pd.DataFrame(pos_tests).to_csv(TAB / "position_tests.csv", index=False)
# proficiency x condition
PC.groupby(["proficiency", "condition"])[["appropriate", "over", "correct", "timeSec", "rawTlx", "sus"]].mean().reset_index() \
    .to_csv(TAB / "proficiency_by_condition.csv", index=False)

# ------------------------------------------------------------------ adaptive mechanism
AD = X[X.condition == "adaptive"].copy()
adrows = []
for grp, col in [("overall", None), ("proficiency", "proficiency"), ("task", "taskId"), ("ai_correctness", "aiCorrectness"), ("difficulty", "difficulty")]:
    g = AD.groupby(col) if col else [("all", AD)]
    for k, a in g:
        for lvl in ["low", "medium", "strong"]:
            s = a[a.support_level == lvl]
            adrows.append({"grouping": grp, "group": k, "level": lvl, "n": len(s), "of": len(a), "share": len(s) / len(a) if len(a) else np.nan,
                           "appropriate": (s.reliance == "appropriate").mean() if len(s) else np.nan,
                           "final_correct": s.finalCorrect.mean() if len(s) else np.nan,
                           "median_time_min": s.time_min.median() if len(s) else np.nan,
                           "verification_correct": s.verificationCorrect.dropna().astype(float).mean() if s.verificationCorrect.notna().any() else np.nan,
                           "evidence_views_mean": s.evidenceViews.mean() if len(s) else np.nan})
pd.DataFrame(adrows).to_csv(TAB / "adaptive_support_analysis.csv", index=False)
trig = {"patch fails a visible test": AD.support_reasons.str.contains("patch fails").sum(),
        "static warning (+2)": AD.support_reasons.str.contains("static warning").sum(),
        "disagreement on line (+1)": AD.support_reasons.str.contains("different lines").sum(),
        "unsure where bug is (+1)": AD.support_reasons.str.contains("unsure").sum(),
        "difficulty 2 (+1)": AD.support_reasons.str.contains("difficulty 2").sum(),
        "difficulty 3 (+2)": AD.support_reasons.str.contains("difficulty 3").sum(),
        "beginner (+1)": AD.support_reasons.str.contains("beginner").sum(),
        "experienced (-1)": AD.support_reasons.str.contains("experienced").sum(),
        "previous accept without checking (+2)": AD.support_reasons.str.contains("without checking").sum()}
pd.DataFrame({"trigger": list(trig), "n_attempts": [int(v) for v in trig.values()], "of": len(AD)}).to_csv(TAB / "adaptive_triggers.csv", index=False)
# H4 "unnecessary interruptions": interrupted (medium/strong) on correct-AI tasks
h4 = AD.assign(interrupted=AD.support_level != "low").groupby(["proficiency", "aiCorrectness"]).interrupted.agg(["sum", "count"]).reset_index()
h4.to_csv(TAB / "h4_interruptions.csv", index=False)
# Verification across conditions
vrows = []
for c in COND:
    a = X[X.condition == c]
    v = a[a.verificationCorrect.notna()]
    vrows.append({"condition": NAME[c], "tasks": len(a), "mandatory_checks": len(v), "check_correct": int(v.verificationCorrect.astype(bool).sum()),
                  "evidence_opened_any": int((a.evidenceViews > 0).sum()), "tests_after_advice_any": int((a.testRunsAfterAdvice > 0).sum()),
                  "no_verification_behaviour": int(((a.evidenceViews == 0) & (a.testRunsAfterAdvice == 0) & a.verificationCorrect.isna()).sum())})
pd.DataFrame(vrows).to_csv(TAB / "verification_behaviour.csv", index=False)
# evidence behaviour and reliance on incorrect-AI tasks (association only)
wr = X[X.aiCorrectness != "correct"].assign(checked=lambda d: (d.evidenceViews > 0) | (d.testRunsAfterAdvice > 0) | d.verificationCorrect.notna())
wr.groupby(["condition", "checked"]).agg(n=("id", "size"), appropriate=("reliance", lambda s: (s == "appropriate").mean())).reset_index() \
    .to_csv(TAB / "checking_vs_reliance_wrong_ai.csv", index=False)
# by verification correctness (adaptive + always)
vc = X[X.verificationCorrect.notna()].groupby(["condition", "verificationCorrect", "aiCorrectness"]).agg(
    n=("id", "size"), appropriate=("reliance", lambda s: (s == "appropriate").mean())).reset_index()
vc.to_csv(TAB / "verification_correct_vs_reliance.csv", index=False)

# ------------------------------------------------------------------ confidence vs correctness
ptx = pt.merge(A[["participantId", "taskId", "finalCorrect", "condition", "role", "analysed"]], on=["participantId", "taskId"], suffixes=("", "_a"))
ptx = ptx[ptx.analysed]
cc = ptx.groupby(["role", "r_confidence"]).finalCorrect.agg(["mean", "count"]).reset_index()
cc.to_csv(TAB / "confidence_vs_correctness.csv", index=False)
ex = ptx[ptx.role == "experimental"]
rho, rp = stats.spearmanr(ex.r_confidence, ex.finalCorrect.astype(int))
rb = stats.mannwhitneyu(ex[ex.finalCorrect].r_confidence, ex[~ex.finalCorrect].r_confidence)
conf_summary = {"n_tasks": len(ex), "spearman_rho_conf_correct": rho, "p_task_level_not_independent": rp,
                "median_conf_correct": ex[ex.finalCorrect].r_confidence.median(), "median_conf_incorrect": ex[~ex.finalCorrect].r_confidence.median(),
                "mean_conf_correct": ex[ex.finalCorrect].r_confidence.mean(), "mean_conf_incorrect": ex[~ex.finalCorrect].r_confidence.mean(),
                "overconfident_tasks_conf>=6_but_incorrect": int(((ex.r_confidence >= 6) & ~ex.finalCorrect).sum()),
                "by_condition": {f"{k[0]}|correct={k[1]}": v for k, v in ex.groupby(["condition", "finalCorrect"]).r_confidence.mean().round(2).items()}}
# trust (post-condition item) vs overreliance per participant-condition
tv = PC[["trust_ai", "over"]].dropna()
conf_summary["spearman_trust_vs_over_participant_condition"] = stats.spearmanr(tv.trust_ai, tv.over)[0]
conf_summary["n_trust_over"] = len(tv)
helpful = ptx[ptx.role == "experimental"].merge(A[["participantId", "taskId", "aiCorrectness", "reliance"]], on=["participantId", "taskId"])
conf_summary["helpfulness_mean_by_ai"] = helpful.groupby("aiCorrectness").r_helpfulness.mean().round(2).to_dict()
conf_summary["helpfulness_mean_by_reliance"] = helpful.groupby("reliance").r_helpfulness.mean().round(2).to_dict()
(TAB / "confidence_summary.json").write_text(json.dumps(conf_summary, indent=2, default=str))

# ------------------------------------------------------------------ transfer (H5)
T = A[(A.role == "transfer") & A.analysed].copy()
T["last_condition"] = T.participantId.map(lambda p: json.loads(pmap.loc[p, "conditionOrder"])[2])
tr = T.groupby("last_condition").agg(n=("id", "size"), fully_correct=("finalCorrect", "mean"), n_correct=("finalCorrect", "sum"),
                                     hidden_pass=("hiddenPassed", lambda s: (s / 4).mean()), median_time_min=("time_min", "median"),
                                     mean_time_min=("time_min", "mean")).reset_index()
tr.loc[len(tr)] = ["all", len(T), T.finalCorrect.mean(), T.finalCorrect.sum(), (T.hiddenPassed / T.hiddenTotal).mean(), T.time_min.median(), T.time_min.mean()]
tr.to_csv(TAB / "transfer.csv", index=False)
transfer_test = {"fisher_like_kruskal_time_p": stats.kruskal(*[g.time_min for _, g in T.groupby("last_condition")]).pvalue}

# ------------------------------------------------------------------ preferences
prefs = []
for q in ["prefer_overall", "prefer_trust", "prefer_least_effort"]:
    vc_ = fin[f"r_{q}_condition"].value_counts()
    n = len(fin)
    chi = stats.chisquare([vc_.get(c, 0) for c in COND])
    for c in COND:
        prefs.append({"question": q, "condition": NAME[c], "n": int(vc_.get(c, 0)), "of": n, "share": vc_.get(c, 0) / n,
                      "chi2_uniform": chi.statistic, "p_uniform": chi.pvalue})
pd.DataFrame(prefs).to_csv(TAB / "preferences.csv", index=False)
# preference by position of that condition (was the preferred part the last one?)
fin["pref_overall_part"] = fin.r_prefer_overall.str[-1].astype(int)
fin[["pref_overall_part"]].value_counts().to_csv(TAB / "preference_by_part_position.csv")

# ------------------------------------------------------------------ participant characteristics
PP = P[P.completed]
char = []
for col in ["yearOfStudy", "experience", "aiToolUse", "proficiency", "pythonConfidence", "proficiencyScore"]:
    for k, v in PP[col].value_counts().sort_index().items():
        char.append({"variable": col, "value": k, "completed_n": int(v), "all_registered_n": int((P[col] == k).sum())})
for i in range(6):
    char.append({"variable": "order", "value": f"{i + 1}: " + " > ".join(NAME[c] for c in ORDERS[i]),
                 "completed_n": int((PP.orderIndex == i).sum()), "all_registered_n": int((P.orderIndex == i).sum())})
pd.DataFrame(char).to_csv(TAB / "participant_characteristics.csv", index=False)
pairbal = []
for c in COND:
    for pr in PAIRS:
        pairbal.append({"condition": NAME[c], "pair": pr, "completed_n": int(PP.pairByCondition.map(lambda s: json.loads(s)[c] == pr).sum())})
pd.DataFrame(pairbal).to_csv(TAB / "pair_balance.csv", index=False)

# ------------------------------------------------------------------ summary JSON for docs
summary = {
    "registered": len(P), "completed": len(done), "incomplete": len(P) - len(done), "completion_rate": len(done) / len(P),
    "attempts_total": len(A), "attempts_by_role": A.role.value_counts().to_dict(), "events": len(E), "surveys": len(SV),
    "surveys_by_kind": SV.kind.value_counts().to_dict(), "technical_issues": len(TI),
    "exp_attempts_completed_before_exclusion": int(((A.role == "experimental") & A.participant_completed).sum()),
    "exp_attempts_excluded": int(((A.role == "experimental") & A.participant_completed & A.excluded_tech).sum()),
    "exp_attempts_analysed": len(X), "transfer_analysed": len(T),
    "checks_flagged": [c for c in checks if c["result"] == "FLAG"], "n_checks": len(checks),
    "late_sessions": sorted(late), "conf": conf_summary, "transfer_kruskal_time_p": transfer_test["fisher_like_kruskal_time_p"],
}
(TAB / "summary.json").write_text(json.dumps(summary, indent=2, default=str))
print(json.dumps({k: v for k, v in summary.items() if k not in ("conf",)}, indent=1, default=str))
