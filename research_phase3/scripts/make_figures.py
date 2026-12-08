"""Figure library for CALIBRA CODE Phase 3. Reads research_phase3/tables (run run_analysis.py and qual_coding.py first).
Writes SVG (editable) + PNG (300 dpi) + the plotted data as CSV for every figure into research_phase3/figures/.
"""
import json
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd

REPO = Path(__file__).resolve().parents[2]
T, F, D = REPO / "research_phase3/tables", REPO / "research_phase3/figures", REPO / "research_phase3/data"
F.mkdir(parents=True, exist_ok=True)
COND = ["direct", "always", "adaptive"]
NAME = {"direct": "Direct AI", "always": "Always Verify", "adaptive": "CALIBRA CODE"}
# muted slate / teal / purple; validated: CVD & normal-vision separation pass, contrast >= 3:1.
# Slate is intentionally low-chroma (baseline); every chart labels conditions on the axis, so colour is never the only cue.
COL = {"direct": "#4A5568", "always": "#10A39E", "adaptive": "#7B4FC9"}
INK, MUTED, GRID = "#1F2933", "#5F6B7A", "#E3E7EC"
LEVEL = {"low": "#C9D3DF", "medium": "#8A9BB0", "strong": "#3E4C5E"}
plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 10, "axes.edgecolor": "#9AA5B1", "axes.labelcolor": INK,
                     "xtick.color": INK, "ytick.color": INK, "axes.spines.top": False, "axes.spines.right": False,
                     "axes.grid": True, "grid.color": GRID, "grid.linewidth": .8, "axes.axisbelow": True,
                     "axes.titleweight": "bold", "axes.titlesize": 11, "axes.titlelocation": "left", "svg.fonttype": "none"})
RNG = np.random.default_rng(7)
INDEX = []
PC = pd.read_csv(T / "participant_condition_metrics.csv")
PC = PC.assign(timeMin=PC.timeSec / 60)
A = pd.read_csv(D / "cleaned_analysis_data.csv")
X = A[A.analysed & (A.role == "experimental")]
N = PC.participant.nunique()
_O = pd.read_csv(T / "statistical_tests.csv"); _O = _O[_O.dataset.str.startswith("primary")].set_index("measure")
_P = pd.read_csv(T / "pairwise_comparisons.csv"); _P = _P[_P.dataset.str.startswith("primary")]
def fp(m):
    v = _O.loc[m, "p"]; return "p < .001" if v < .001 else f"p = {v:.3f}".replace("0.", ".")
def hp(m, comp, col="p_holm_within_measure"):
    v = _P[(_P.measure == m) & (_P.comparison == comp)][col].iloc[0]; return "p < .001" if v < .001 else f"p = {v:.3f}".replace("0.", ".")
NAD = int((X.condition == "adaptive").sum())
SRV = pd.read_csv(Path(__import__("os").environ.get("CALIBRA_INPUT", "/home/user/research_input/combined")) / "surveys.csv")


def save(fig, name, title, data, source, calc, n, usage, caption):
    fig.savefig(F / f"{name}.svg", bbox_inches="tight")
    fig.savefig(F / f"{name}.png", dpi=300, bbox_inches="tight")
    plt.close(fig)
    data.to_csv(F / f"{name}_data.csv", index=False)
    INDEX.append({"figure": name, "title": title, "source": source, "calculation": calc, "n": n, "png": f"figures/{name}.png",
                  "svg": f"figures/{name}.svg", "data": f"figures/{name}_data.csv", "suggested_use": usage, "caption": caption})


def boot(xs, B=5000):
    xs = np.asarray(xs, float)
    xs = xs[np.isfinite(xs)]
    m = RNG.choice(xs, (B, len(xs))).mean(1)
    return np.percentile(m, [2.5, 97.5])


def cond_points(ax, key, ylab, pct=False, ylim=None, note=None):
    rows = []
    for i, c in enumerate(COND):
        xs = PC[PC.condition == c][key].dropna().values
        lo, hi = boot(xs)
        k = 100 if pct else 1
        ax.scatter(i + RNG.uniform(-.13, .13, len(xs)), xs * k, s=16, color=COL[c], alpha=.45, lw=0, zorder=2)
        ax.errorbar(i + .28, xs.mean() * k, yerr=[[xs.mean() * k - lo * k], [hi * k - xs.mean() * k]], fmt="o", color=COL[c],
                    ms=8, capsize=4, lw=2, zorder=3, mec="white", mew=1.5)
        ax.annotate(f"{xs.mean() * k:.1f}{'%' if pct else ''}", (i + .38, xs.mean() * k), va="center", fontsize=9, color=INK)
        rows.append({"condition": NAME[c], "n": len(xs), "mean": xs.mean(), "boot95_lo": lo, "boot95_hi": hi})
    ax.set_xticks(range(3), [f"{NAME[c]}\n(n={PC[PC.condition == c][key].notna().sum()})" for c in COND])
    ax.set_xlim(-.5, 2.8)
    ax.set_ylabel(ylab)
    if ylim: ax.set_ylim(*ylim)
    if note: ax.text(0, -.2, note, transform=ax.transAxes, fontsize=8, color=MUTED, va="top")
    return pd.DataFrame(rows)


def simple(key, name, title, ylab, pct=False, ylim=None, caption="", note=None, usage="paper; backup"):
    fig, ax = plt.subplots(figsize=(6.2, 4.2))
    d = cond_points(ax, key, ylab, pct, ylim, note)
    ax.set_title(title)
    save(fig, name, title, d, "tables/participant_condition_metrics.csv", f"participant-level mean of '{key}' per condition; dots = participants; "
         "marker = mean with 95% participant-level bootstrap CI (5,000 resamples)", f"{N} completed participants", usage, caption)


# 1 participant flow
flow = pd.read_csv(D / "participant_flow.csv")
stages = flow[~flow.completed].stage_reached.value_counts()
fig, ax = plt.subplots(figsize=(8, 3.6))
ax.axis("off")
box = dict(boxstyle="round,pad=0.5", fc="#F4F6F8", ec="#9AA5B1")
ax.text(.02, .75, f"Registered and consented\nn = {len(flow)}", bbox=box, fontsize=10, va="center")
ax.text(.36, .75, f"Completed all three parts\nn = {int(flow.completed.sum())}  ({flow.completed.mean():.0%})", bbox=box, fontsize=10, va="center")
ax.text(.70, .75, f"Primary analysis\n{N} participants, {len(X)} experimental tasks\n(2 tasks excluded: technical issue)", bbox=box, fontsize=10, va="center")
ax.text(.36, .18, "Did not finish, n = {}\n".format(int((~flow.completed).sum())) + "\n".join(f"stopped at {k}: {v}" for k, v in stages.items()),
        bbox=dict(boxstyle="round,pad=0.5", fc="white", ec="#C3CAD3"), fontsize=8.5, va="center")
for x0, x1 in [(.25, .35), (.60, .69)]:
    ax.annotate("", (x1, .75), (x0, .75), arrowprops=dict(arrowstyle="->", color=MUTED))
ax.annotate("", (.37, .36), (.30, .66), arrowprops=dict(arrowstyle="->", color=MUTED))
ax.set_title("Participant flow")
save(fig, "fig01_participant_flow", "Participant flow", flow[["participant", "completed", "stage_reached", "experimental_attempts"]],
     "data/participant_flow.csv", "counts of registrations, completions and last step reached", f"{len(flow)} registered", "slide 5; paper methods",
     "Flow of participants. Incomplete participants are kept in the data but excluded from paired tests, as pre-specified.")

# 2 proficiency
ch = pd.read_csv(T / "participant_characteristics.csv")
pr = ch[ch.variable == "proficiency"].set_index("value").reindex(["beginner", "intermediate", "experienced"]).reset_index()
fig, ax = plt.subplots(figsize=(5.5, 3.4))
ax.barh(pr.value, pr.completed_n, color="#7E8FA3", height=.55)
for y, v, a in zip(pr.value, pr.completed_n, pr.all_registered_n):
    ax.text(v + .15, y, f"{v} completed (of {a} registered)", va="center", fontsize=9)
ax.set_xlabel("Participants (completed)")
ax.set_xlim(0, 13)
ax.invert_yaxis()
ax.set_title("Proficiency group (6-item Python quiz: 0–2 / 3–4 / 5–6 correct)")
save(fig, "fig02_proficiency", "Proficiency distribution", pr, "tables/participant_characteristics.csv", "counts by quiz band", f"{N} completed",
     "slide 5 / backup demographics", "Proficiency groups from the six-item quiz; used by the adaptive rules and in H4.")

# 3 counterbalancing
od = ch[ch.variable == "order"].copy()
fig, ax = plt.subplots(figsize=(7.5, 3.6))
y = np.arange(len(od))
ax.barh(y, od.all_registered_n, color="#D5DCE4", height=.6, label="registered")
ax.barh(y, od.completed_n, color="#5F6B7A", height=.6, label="completed")
for yy, c, r in zip(y, od.completed_n, od.all_registered_n):
    ax.text(r + .1, yy, f"{c} / {r}", va="center", fontsize=9)
ax.set_yticks(y, od.value)
ax.invert_yaxis()
ax.set_xlabel("Participants")
ax.legend(frameon=False, loc="lower right")
ax.set_title("Condition orders (target: equal use of all six)")
save(fig, "fig03_counterbalancing", "Counterbalancing", od, "tables/participant_characteristics.csv", "participants per condition order",
     f"{N} completed / {len(flow)} registered", "backup: counterbalancing", "Order use was unequal; position (1st/2nd/3rd part) effects were tested and none was detected.")

# 4-6, 8 reliance and correctness
pooled = pd.read_csv(T / "pooled_task_counts.csv").set_index("condition")
cnt = lambda col, den: "Pooled tasks: " + ", ".join(f"{c} {int(pooled.loc[c, col])}/{int(pooled.loc[c, den])}" for c in pooled.index)
simple("appropriate", "fig04_appropriate_reliance", "Appropriate reliance by condition", "Appropriate reliance (% of a participant's tasks)", True, (-5, 105),
       f"No reliable difference between conditions (Friedman {fp('appropriate')}).", cnt("appropriate_n", "tasks"), "slide 6")
simple("over", "fig05_overreliance", "Overreliance on incorrect AI suggestions", "Overreliance (% of incorrect suggestions)", True, (-5, 105),
       f"Denominator = incorrect suggestions only (one per participant per condition). H1 not supported (Friedman {fp('over')}).",
       cnt("over_n", "wrong_ai_n"), "slide 6")
simple("under", "fig06_underreliance", "Underreliance on correct AI suggestions", "Underreliance (% of correct suggestions rejected)", True, (-5, 105),
       "Denominator = correct suggestions only. Rare in all conditions.", cnt("under_n", "correct_ai_n"), "backup")
simple("correct", "fig08_final_correctness", "Final code correctness", "Tasks passing all visible + hidden tests (%)", True, (-5, 105),
       f"No reliable difference (Friedman {fp('correct')}). A non-significant result does not show equivalence.", cnt("final_correct_n", "tasks"), "slide 6")

# 7 reliance classification stacked
cls = ["appropriate", "over", "under", "mixed"]
shade = {"appropriate": "#2F855A", "over": "#C05621", "under": "#B7791F", "mixed": "#A0AEC0"}
fig, axs = plt.subplots(1, 2, figsize=(10, 3.4), sharey=True)
rows = []
for ax, ai, lab in [(axs[0], True, "Correct AI suggestion"), (axs[1], False, "Incorrect AI suggestion")]:
    for i, c in enumerate(COND):
        s = X[(X.condition == c) & ((X.aiCorrectness == "correct") == ai)]
        left = 0
        for k in cls:
            v = (s.reliance == k).sum()
            if v:
                ax.barh(i, v / len(s) * 100, left=left, color=shade[k], height=.6, edgecolor="white", lw=2)
                if v / len(s) > .07:
                    ax.text(left + v / len(s) * 50, i, f"{k}\n{v}/{len(s)}", ha="center", va="center", color="white", fontsize=8)
                left += v / len(s) * 100
            rows.append({"ai": lab, "condition": NAME[c], "class": k, "n": int(v), "of": len(s)})
    ax.set_title(lab)
    ax.set_xlim(0, 100)
    ax.set_xlabel("% of tasks")
axs[0].set_yticks(range(3), [NAME[c] for c in COND])
axs[0].invert_yaxis()
fig.suptitle("Reliance classification (pooled tasks)", x=.02, ha="left", fontweight="bold")
save(fig, "fig07_reliance_classification", "Reliance classification", pd.DataFrame(rows), "data/cleaned_analysis_data.csv",
     "count of reliance class (src/study/reliance.ts) by condition and AI correctness", f"{len(X)} tasks", "slide 6 / backup",
     "Edit counts as appropriate only if the final code passes all tests; editing an incorrect patch into failing code counts as overreliance. Labels on segments; colour is redundant.")

# 9 time
fig, ax = plt.subplots(figsize=(6.2, 4.2))
rows = []
for i, c in enumerate(COND):
    tt = X[X.condition == c].time_min
    vp = ax.violinplot(tt, [i], widths=.7, showextrema=False)
    for b in vp["bodies"]:
        b.set_facecolor(COL[c]); b.set_alpha(.18); b.set_edgecolor("none")
    ax.scatter(i + RNG.uniform(-.1, .1, len(tt)), tt, s=10, color=COL[c], alpha=.5, lw=0)
    pm = PC[PC.condition == c].timeMin
    lo, hi = boot(pm)
    ax.errorbar(i + .3, pm.mean(), yerr=[[pm.mean() - lo], [hi - pm.mean()]], fmt="o", color=COL[c], ms=8, capsize=4, lw=2, mec="white", mew=1.5)
    ax.annotate(f"{pm.mean():.2f} min", (i + .38, pm.mean()), va="center", fontsize=9)
    rows.append({"condition": NAME[c], "tasks": len(tt), "task_median_min": tt.median(), "participant_mean_min": pm.mean(), "boot_lo": lo, "boot_hi": hi})
ax.set_xticks(range(3), [NAME[c] for c in COND])
ax.set_xlim(-.6, 2.9)
ax.set_ylim(0, None)
ax.set_ylabel("Completion time per task (minutes)")
ax.set_title(f"Completion time: verification added about {(PC[PC.condition=='always'].timeMin.mean()-PC[PC.condition=='direct'].timeMin.mean()):.1f} minutes per task")
ax.text(0, -.17, f"Dots = individual tasks; marker = participant-level mean, 95% bootstrap CI. Friedman {fp('timeSec')};\n"
        f"Direct < Always Verify (Holm {hp('timeSec','Always Verify vs Direct AI')}), Direct < CALIBRA CODE (Holm {hp('timeSec','CALIBRA CODE vs Direct AI')}); CALIBRA CODE vs Always Verify {hp('timeSec','CALIBRA CODE vs Always Verify')}.",
        transform=ax.transAxes, fontsize=8, color=MUTED, va="top")
save(fig, "fig09_completion_time", "Completion time", pd.DataFrame(rows), "data/cleaned_analysis_data.csv", "completionMs/60000",
     f"{len(X)} tasks / {N} participants", "slide 7", "Task completion time including advice, verification and decision.")

simple("sus", "fig10_sus", "System Usability Scale (0–100, not a percentage)", "SUS score", False, (0, 102),
       "SUS was highest for CALIBRA CODE; differences were not significant after Holm correction.",
       f"Friedman {fp('sus')}; CALIBRA CODE vs Always Verify raw {hp('sus','CALIBRA CODE vs Always Verify','p_raw')}, Holm {hp('sus','CALIBRA CODE vs Always Verify')}.", "slide 7")
simple("rawTlx", "fig12_raw_tlx", "Workload: Raw NASA-TLX (0–100, higher = more workload)", "Raw TLX", False, (0, 102),
       "Always Verify produced the highest workload; CALIBRA CODE was lower than Always Verify (H2).",
       f"Friedman {fp('rawTlx')}, W = {_O.loc['rawTlx','kendall_W']:.2f}; CALIBRA CODE vs Always Verify Holm {hp('rawTlx','CALIBRA CODE vs Always Verify')}; vs Direct AI Holm {hp('rawTlx','CALIBRA CODE vs Direct AI')}.", "slide 7")

# 11 SUS items
SUSTXT = ["Would use frequently", "Unnecessarily complex (−)", "Easy to use", "Need technical support (−)", "Well integrated",
          "Too much inconsistency (−)", "Learn quickly", "Cumbersome (−)", "Felt confident", "Needed to learn a lot (−)"]
srv = SRV
pcs = srv[(srv.kind == "post_condition") & srv.participantId.isin(PC.participant)]
fig, ax = plt.subplots(figsize=(7.5, 5))
rows = []
for j, c in enumerate(COND):
    s = pcs[pcs.condition == c]
    contrib = [((s[f"r_sus_{i + 1}"] - 1) if i % 2 == 0 else (5 - s[f"r_sus_{i + 1}"])).mean() for i in range(10)]
    ax.scatter(contrib, np.arange(10) + (j - 1) * .22, color=COL[c], s=36, label=NAME[c], zorder=3, marker="osD"[j])
    for i, v in enumerate(contrib):
        rows.append({"item": i + 1, "text": SUSTXT[i], "condition": NAME[c], "mean_contribution_0_4": v})
ax.set_yticks(range(10), [f"{i + 1}. {t}" for i, t in enumerate(SUSTXT)])
ax.invert_yaxis()
ax.set_xlim(0, 4)
ax.set_xlabel("Mean item contribution (0–4; reverse-scored items flipped; higher = better usability)")
ax.legend(frameon=False, loc="lower left", fontsize=8)
ax.set_title("SUS item contributions by condition")
save(fig, "fig11_sus_items", "SUS items", pd.DataFrame(rows), "surveys.csv", "odd items x−1, even items 5−x", f"{N} participants × 3", "backup",
     "Item-level SUS contributions; distinct marker shapes per condition.")

# 13 TLX dims, 14 agency items: dot plots
def dots(keys, labels, name, title, xlab, xlim, usage, caption):
    fig, ax = plt.subplots(figsize=(7, .55 * len(keys) + 1.4))
    rows = []
    for j, c in enumerate(COND):
        means = [PC[PC.condition == c][k].mean() for k in keys]
        ax.scatter(means, np.arange(len(keys)) + (j - 1) * .2, color=COL[c], s=40, marker="osD"[j], label=NAME[c], zorder=3)
        rows += [{"item": k, "condition": NAME[c], "mean": m} for k, m in zip(keys, means)]
    ax.set_yticks(range(len(keys)), labels)
    ax.invert_yaxis()
    ax.set_xlim(*xlim)
    ax.set_xlabel(xlab)
    ax.legend(frameon=False, fontsize=8, loc="best")
    ax.set_title(title)
    save(fig, name, title, pd.DataFrame(rows), "tables/participant_condition_metrics.csv", "participant-level item means", f"{N} participants",
         usage, caption)


dots(["tlx_mental", "tlx_physical", "tlx_temporal", "tlx_performance", "tlx_effort", "tlx_frustration"],
     ["Mental demand*", "Physical demand", "Temporal demand*", "Performance (0 perfect–100 failure)", "Effort*", "Frustration*"],
     "fig13_tlx_dimensions", "NASA-TLX dimensions", "Mean rating (0–100, higher = more workload)", (0, 80), "slide 7 / backup",
     "* Friedman p < .05 (exploratory, uncorrected). Always Verify is highest on mental, temporal, effort and frustration.")
dots(["agency_control", "agency_disagree", "agency_confidence", "trust_ai"],
     ["Felt in control of final code", "Felt able to disagree with AI", "Confident in my decisions", "Trusted the AI suggestions"],
     "fig14_trust_agency", "Agency and trust items (1–7)", "Mean agreement (1 = strongly disagree, 7 = strongly agree)", (1, 7), "backup",
     "No item differed reliably between conditions (all Friedman p > .10).")

# 15 confidence vs correctness
cc = pd.read_csv(T / "confidence_vs_correctness.csv")
cc = cc[cc.role == "experimental"]
fig, ax = plt.subplots(figsize=(6, 3.8))
ax.bar(cc.r_confidence, cc["mean"] * 100, color="#7E8FA3", width=.6)
for x, m, n in zip(cc.r_confidence, cc["mean"], cc["count"]):
    ax.text(x, m * 100 + 2, f"{m:.0%}\nn={n}", ha="center", fontsize=8)
ax.set_xticks(range(1, 8))
ax.set_ylim(0, 115)
ax.set_xlabel("Post-task confidence that code is correct (1–7)")
ax.set_ylabel("Tasks fully correct (%)")
ax.set_title("Higher confidence went with more correct code")
ax.text(0, -.2, "Experimental tasks pooled; Spearman ρ = .45 (task level, not independent). 6 tasks rated ≥ 6 were incorrect.",
        transform=ax.transAxes, fontsize=8, color=MUTED, va="top")
save(fig, "fig15_confidence_correctness", "Confidence vs correctness", cc, "tables/confidence_vs_correctness.csv", "share correct by confidence level",
     f"{int(cc['count'].sum())} tasks", "backup", "Confidence is ordinal; plotted as observed correctness per level rather than as a calibrated probability.")

# 16-17 adaptive support
ad = pd.read_csv(T / "adaptive_support_analysis.csv")
fig, axs = plt.subplots(1, 2, figsize=(10, 3.6))
for ax, grp, order, title in [(axs[0], "ai_correctness", ["correct", "incorrect"], "By AI correctness"),
                              (axs[1], "proficiency", ["beginner", "intermediate", "experienced"], "By proficiency (H4)")]:
    g = ad[ad.grouping == grp]
    for i, k in enumerate(order):
        left = 0
        for lvl in ["low", "medium", "strong"]:
            r = g[(g.group == k) & (g.level == lvl)].iloc[0]
            w = r.n / r["of"] * 100
            if r.n:
                ax.barh(i, w, left=left, color=LEVEL[lvl], height=.6, edgecolor="white", lw=2)
                ax.text(left + w / 2, i, f"{lvl}\n{int(r.n)}/{int(r['of'])}", ha="center", va="center", fontsize=8,
                        color="white" if lvl == "strong" else INK)
            left += w
    ax.set_yticks(range(len(order)), [f"{o} AI" if grp == "ai_correctness" else o for o in order])
    ax.invert_yaxis()
    ax.set_xlim(0, 100)
    ax.set_xlabel("% of CALIBRA CODE tasks")
    ax.set_title(title)
fig.subplots_adjust(wspace=.45)
fig.suptitle(f"Adaptive support level chosen by the rules ({NAD} tasks)", x=.02, y=1.04, ha="left", fontweight="bold")
save(fig, "fig16_17_adaptive_support", "Adaptive support distribution", ad[ad.grouping.isin(["overall", "ai_correctness", "proficiency"])],
     "tables/adaptive_support_analysis.csv", "count of support level", f"{NAD} adaptive tasks", "slide 8",
     "Strong support went mostly to incorrect suggestions and to beginners (see data CSV). Support was not randomly assigned, so outcomes by level are not causal.")
# separate overall distribution
o = ad[ad.grouping == "overall"]
fig, ax = plt.subplots(figsize=(5, 2.8))
ax.bar(o.level, o.n, color=[LEVEL[l] for l in o.level], edgecolor="#5F6B7A")
for x, n in zip(o.level, o.n): ax.text(x, n + .4, f"{n}/{NAD}", ha="center")
ax.set_ylabel("Tasks")
ax.set_title("Support level in CALIBRA CODE")
save(fig, "fig16_adaptive_distribution", "Adaptive distribution", o, "tables/adaptive_support_analysis.csv", "counts", f"{NAD} tasks", "backup", "Overall distribution of support levels.")

tr = pd.read_csv(T / "adaptive_triggers.csv")
fig, ax = plt.subplots(figsize=(7, 3.8))
ax.barh(tr.trigger, tr.n_attempts, color="#7E8FA3", height=.6)
for y, v in zip(tr.trigger, tr.n_attempts): ax.text(v + .3, y, f"{v}/{NAD}", va="center", fontsize=8)
ax.invert_yaxis()
ax.set_xlabel("CALIBRA CODE tasks where the signal contributed")
ax.set_title("Which risk signals fired")
save(fig, "fig18_adaptive_triggers", "Adaptive triggers", tr, "tables/adaptive_triggers.csv", "count of reasons in support_reasons", f"{NAD} tasks",
     "backup / slide 8", "Frequency of each rule in the deterministic risk score (src/study/adaptive.ts).")

# 19 evidence & verification behaviour
vb = pd.read_csv(T / "verification_behaviour.csv")
fig, ax = plt.subplots(figsize=(7.5, 3.6))
metrics = [("mandatory_checks", "Mandatory check answered"), ("evidence_opened_any", "Evidence panel opened"),
           ("tests_after_advice_any", "Ran tests after advice"), ("no_verification_behaviour", "No checking at all")]
for j, (m, lab) in enumerate(metrics):
    for i, c in enumerate(COND):
        v = vb.iloc[i][m] / vb.iloc[i].tasks * 100
        ax.barh(j + (i - 1) * .25, v, height=.23, color=COL[c], label=NAME[c] if j == 0 else None)
        ax.text(v + 1, j + (i - 1) * .25, f"{v:.0f}%", va="center", fontsize=7.5)
ax.set_yticks(range(4), [l for _, l in metrics])
ax.invert_yaxis()
ax.set_xlim(0, 112)
ax.set_xlabel("% of tasks")
ax.legend(frameon=False, fontsize=8, loc="lower right")
ax.set_title("Verification behaviour by condition")
save(fig, "fig19_verification_behaviour", "Verification behaviour", vb, "tables/verification_behaviour.csv", "share of tasks", f"{len(X)} tasks",
     "slide 8", f"In Direct AI, {int(vb.iloc[0].no_verification_behaviour)}/{int(vb.iloc[0].tasks)} tasks had no test run after advice and no check (no evidence panel exists in Direct AI).")

# 20 preferences
pf = pd.read_csv(T / "preferences.csv")
qs = [("prefer_overall", "Would use for own coding"), ("prefer_trust", "Easiest to decide whether to trust"), ("prefer_least_effort", "Least demanding")]
fig, ax = plt.subplots(figsize=(7.5, 3.4))
for j, (q, lab) in enumerate(qs):
    for i, c in enumerate(COND):
        v = pf[(pf.question == q) & (pf.condition == NAME[c])].n.iloc[0]
        ax.barh(j + (i - 1) * .25, v, height=.23, color=COL[c], label=NAME[c] if j == 0 else None)
        ax.text(v + .2, j + (i - 1) * .25, f"{v}", va="center", fontsize=8)
ax.set_yticks(range(3), [l for _, l in qs])
ax.invert_yaxis()
ax.set_xlabel(f"Participants (of {N})")
ax.legend(frameon=False, fontsize=8, loc="lower right")
ax.set_title("Final preferences")
save(fig, "fig20_preferences", "Preferences", pf, "tables/preferences.csv", "counts of 'Part N' mapped to condition", f"{N} participants", "slide 8",
     "Overall preference counts with χ² test against a uniform split in the data CSV.")

# 21 qualitative themes
qt = pd.read_csv(T / "qualitative_themes.csv").sort_values("n_participants")
fig, ax = plt.subplots(figsize=(7.5, 4.6))
left = np.zeros(len(qt))
for col, lab, c in [("n_direct", "Direct AI", COL["direct"]), ("n_always", "Always Verify", COL["always"]),
                    ("n_adaptive", "CALIBRA CODE", COL["adaptive"]), ("n_final", "Final survey", "#C3CAD3")]:
    ax.barh(qt.theme, qt[col], left=left, color=c, label=lab, edgecolor="white", lw=1.5)
    left += qt[col].values
for y, v, p in zip(qt.theme, left, qt.n_participants): ax.text(v + .15, y, f"{p} participants", va="center", fontsize=8)
ax.set_xlabel("Coded responses (one per participant per source)")
ax.set_xlim(0, 12)
ax.legend(frameon=False, fontsize=8, loc="lower right")
ax.set_title("Themes in open comments (single-analyst coding)")
save(fig, "fig21_qualitative_themes", "Qualitative themes", qt, "tables/qualitative_themes.csv", "responses coded per theme", f"{len(pd.read_csv(T / 'qualitative_coding.csv'))} responses",
     "slide 8 / backup", "Comments were optional and partly translated from Urdu by the team; counts are not population estimates (see 04_qualitative_analysis.md).")

# 22 transfer
tf = pd.read_csv(T / "transfer.csv")
tf = tf[tf.last_condition != "all"].set_index("last_condition").reindex(COND).reset_index()
fig, axs = plt.subplots(1, 2, figsize=(9, 3.4))
axs[0].bar([NAME[c] for c in COND], tf.fully_correct * 100, color=[COL[c] for c in COND])
for i, (m, n, k) in enumerate(zip(tf.fully_correct, tf.n, tf.n_correct)): axs[0].text(i, m * 100 + 2, f"{int(k)}/{int(n)}", ha="center")
axs[0].set_ylim(0, 105); axs[0].set_ylabel("Fully correct (%)"); axs[0].set_title("Transfer task correctness")
axs[1].bar([NAME[c] for c in COND], tf.median_time_min, color=[COL[c] for c in COND])
for i, m in enumerate(tf.median_time_min): axs[1].text(i, m + .1, f"{m:.1f}", ha="center")
axs[1].set_ylabel("Median minutes"); axs[1].set_title("Transfer task time")
fig.text(.01, -.06, "Grouped by the condition used just before the transfer task (n = 8 per group). Exploratory; does not isolate a learning effect.",
         fontsize=8, color=MUTED)
save(fig, "fig22_transfer", "Transfer task", tf, "tables/transfer.csv", "by last condition", "23 participants", "backup (H5)", "Exploratory H5 view.")

# 23 efficiency-accuracy
fig, ax = plt.subplots(figsize=(6.2, 4.4))
rows = []
for c in COND:
    p = PC[PC.condition == c]
    tx, ty = p.timeMin.mean(), p.appropriate.mean() * 100
    (xl, xh), (yl, yh) = boot(p.timeMin), boot(p.appropriate * 100)
    ax.errorbar(tx, ty, xerr=[[tx - xl], [xh - tx]], yerr=[[ty - yl], [yh - ty]], fmt="osD"[COND.index(c)], color=COL[c], ms=9, capsize=3, lw=1.5)
    ax.annotate(f"{NAME[c]}\nTLX {p.rawTlx.mean():.1f}", (tx, ty), (8, 8), textcoords="offset points", fontsize=9)
    rows.append({"condition": NAME[c], "time_min": tx, "appropriate_pct": ty, "rawTlx": p.rawTlx.mean()})
ax.set_xlabel("Mean completion time per task (min)")
ax.set_ylabel("Appropriate reliance (%)")
ax.set_ylim(0, 100)
ax.set_xlim(3, 8.5)
ax.set_title("Efficiency vs appropriate reliance")
ax.text(0, -.17, "Verification added time without a reliable gain in appropriate reliance. 95% bootstrap CIs.", transform=ax.transAxes, fontsize=8, color=MUTED, va="top")
save(fig, "fig23_efficiency_accuracy", "Efficiency–accuracy trade-off", pd.DataFrame(rows), "tables/participant_condition_metrics.csv",
     "condition means with bootstrap CIs", f"{N} participants", "slide 7 / slide 11", "Trade-off view of time vs appropriate reliance.")

# 24 paired plots
fig, axs = plt.subplots(1, 3, figsize=(11, 3.8))
rows = []
for ax, key, lab in [(axs[0], "rawTlx", "Raw TLX"), (axs[1], "timeMin", "Minutes per task"), (axs[2], "sus", "SUS")]:
    W = PC.pivot(index="participant", columns="condition", values=key)[COND]
    for pid, r in W.iterrows():
        ax.plot(range(3), r.values, color="#B8C2CC", lw=.8, zorder=1)
    for i, c in enumerate(COND):
        ax.scatter([i] * len(W), W[c], color=COL[c], s=14, zorder=2)
    ax.plot(range(3), W.mean().values, color=INK, lw=2.2, marker="o", zorder=3)
    ax.set_xticks(range(3), ["Direct", "Always", "CALIBRA"])
    ax.set_title(lab)
    rows.append(W.assign(measure=key).reset_index())
fig.suptitle("Each line is one participant (dark line = mean)", x=.02, ha="left", fontweight="bold")
save(fig, "fig24_paired_participants", "Paired participant plot", pd.concat(rows), "tables/participant_condition_metrics.csv",
     "participant-level values", f"{N} participants", "backup", "Individual variation behind the condition means.")

# Adaptive flowchart (editable SVG)
fig, ax = plt.subplots(figsize=(10, 5.4))
ax.axis("off"); ax.grid(False)
def bx(x, y, t, fc="#F4F6F8", ec="#9AA5B1", w=None):
    ax.text(x, y, t, ha="center", va="center", fontsize=9, bbox=dict(boxstyle="round,pad=0.55", fc=fc, ec=ec))
def ar(a, b, t=""):
    ax.annotate("", b, a, arrowprops=dict(arrowstyle="->", color=MUTED, lw=1.2))
    if t: ax.text((a[0] + b[0]) / 2 + .01, (a[1] + b[1]) / 2, t, fontsize=8, color=MUTED)
bx(.5, .93, "Participant writes diagnosis (≥ 10 chars) + suspected line")
bx(.5, .74, "Risk score = static warning +2 · line disagreement +1 · unsure +1\n· difficulty 2/3: +1/+2 · beginner +1 / experienced −1 · last accept unchecked +2")
bx(.5, .55, "Does the patch fail a visible test?", fc="white")
bx(.15, .33, "STRONG\npatch withheld until one check:\nfailing test · suspicious line ·\npredict output", fc="#3E4C5E", ec="#3E4C5E")
ax.texts[-1].set_color("white")
bx(.5, .33, "score ≥ 4 → STRONG\nscore 2–3 → MEDIUM\nscore ≤ 1 → LOW", fc="white")
bx(.5, .08, "MEDIUM: diagnoses side by side,\nevidence open, one evidence question", fc="#8A9BB0", ec="#8A9BB0")
bx(.85, .08, "LOW: full suggestion,\nevidence one click away,\nno required check", fc="#C9D3DF", ec="#C9D3DF")
ar((.5, .89), (.5, .79)); ar((.5, .69), (.5, .59)); ar((.42, .52), (.22, .40), "yes"); ar((.5, .51), (.5, .39), "no")
ar((.42, .33), (.285, .33)); ar((.5, .27), (.5, .13)); ar((.58, .29), (.82, .14))
ax.set_title("CALIBRA CODE adaptive verification rules (deterministic, not machine learning)")
save(fig, "fig00_adaptive_flowchart", "Adaptive flowchart", pd.DataFrame({"rule": ["static warning", "disagreement", "uncertain", "difficulty", "proficiency",
     "recent uncritical", "thresholds"], "points": ["+2", "+1", "+1", "+1/+2", "+1/0/−1", "+2", "medium ≥2, strong ≥4 or failing visible test"]}),
     "src/study/adaptive.ts", "rule specification", "n/a", "slide 4 / backup", "Rules as implemented in src/study/adaptive.ts; recomputed for every adaptive task with 0 discrepancies.")

pd.DataFrame(INDEX).to_csv(F / "figure_index.csv", index=False)
with open(F / "FIGURE_INDEX.md", "w") as f:
    f.write("# Figure index\n\nAll figures are generated by `scripts/make_figures.py` from the verified tables. Each has an editable SVG, a 300-dpi PNG and its plotted data as CSV.\n"
            "Colours: Direct AI slate #4A5568, Always Verify teal #10A39E, CALIBRA CODE purple #7B4FC9 (palette validated for colour-vision deficiency; conditions are always also labelled).\n\n")
    for r in INDEX:
        f.write(f"## {r['figure']} — {r['title']}\n\n- Caption: {r['caption']}\n- Source: `{r['source']}`\n- Calculation: {r['calculation']}\n- n: {r['n']}\n"
                f"- Files: `{r['png']}`, `{r['svg']}`, `{r['data']}`\n- Suggested use: {r['suggested_use']}\n\n")
print(f"{len(INDEX)} figures written")
