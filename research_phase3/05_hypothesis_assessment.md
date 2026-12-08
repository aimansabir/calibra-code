# 05 Hypothesis assessment (H1–H5)

The hypotheses are quoted **verbatim** from `docs/experimental-plan.md` §2, which was written in Phase 1 before data collection. None was reworded after seeing the results. The tests are the ones the plan specifies in §11: Friedman, then Wilcoxon signed-rank with Holm correction within each measure, α = .05 after correction. Bootstrap CIs are participant-level, with 10,000 resamples and seed 20261209.

The primary dataset is the 24 completed participants, with technical exclusions applied (142 experimental tasks). The machine-readable version is `tables/hypothesis_results.csv`.

| | Hypothesis (verbatim) | Verdict |
|---|---|---|
| H1 | CALIBRA CODE gives lower overreliance than Direct AI. | **Not supported** |
| H2 | CALIBRA CODE gives lower workload than Always Verify. | **Supported** |
| H3 | CALIBRA CODE improves appropriate reliance without lowering final code correctness. | **Not supported** (no improvement; correctness also not lower) |
| H4 | Beginners get strong support more often; experienced students get fewer unnecessary interruptions. | **Supported, descriptively** |
| H5 | Experience with adaptive verification helps on a later debugging task done without AI. | **Inconclusive** (exploratory) |

---

## H1: overreliance (CALIBRA CODE vs Direct AI)

- **Measure.** The plan's table says "share of incorrect suggestions that were accepted". Its §9.1 reliance definition says over = "accepting a wrong suggestion, or editing it into code that still fails". The primary analysis uses the §9.1 definition, which is the one implemented in `src/study/reliance.ts`. The literal "accepted" wording is reported as a secondary check.
- **Result (primary).** Direct 60.9% (14/23 pooled), Always 50.0% (12/24), CALIBRA 65.2% (15/23). Friedman χ²(2) = 1.20, p = .549, W = .03, n = 22. CALIBRA − Direct = 0.0 pp [−31.8, 31.8], Holm p = 1.00.
- **Accept-only check.** 40.9 / 27.3 / 31.8%, Friedman p = .61.
- **Interpretation.** There is no evidence that CALIBRA CODE lowered overreliance. Each participant sees one incorrect suggestion per condition, so the per-person values are 0 or 1. The CI is ±32 pp, which is far too wide to rule out a moderate effect in either direction.
- **Robustness.** The result is not significant in all 4 sensitivity datasets (p = .49–.68).

## H2: workload (CALIBRA CODE vs Always Verify)

- **Measure.** Raw NASA-TLX: the unweighted mean of 6 items, 0–100.
- **Result.** Direct 34.3, Always 44.9, CALIBRA 37.2. Friedman χ²(2) = 20.74, p < .001, W = .43. CALIBRA − Always = −7.7 [−12.0, −3.8], Wilcoxon Holm p = .003, rank-biserial r = −.75. 20 of 24 participants were lower in CALIBRA, 3 were higher and 1 tied.
- **Robustness.** Holm p ranges from .003 to .005 across all five datasets, including the TLX values as exported (before the ±1–2 restoration; see `02_data_integrity_report.md`).
- **Which items drive it (exploratory).** CALIBRA was lower than Always on mental demand (−13.8, Holm p = .010), effort (−9.4, p = .018) and frustration (−10.4, p = .032).
- **Boundaries.**
  - CALIBRA was **not faster** than Always (377 vs 379 s, p = .60).
  - CALIBRA was **not lower than Direct** (+2.9 [−0.7, 6.3], p = .114).

## H3: appropriate reliance without lowering correctness

- **Appropriate reliance.** 62.5 / 68.8 / 66.7%, Friedman p = .560. CALIBRA − Direct = +4.2 pp [−12.5, 20.8].
- **Final code fully correct.** 58.3 / 64.6 / 60.4%, p = .412. CALIBRA − Direct = +2.1 pp [−10.4, 14.6].
- **Verdict.** The "improves appropriate reliance" clause is not supported. Correctness was not detectably lower, but the plan specified no equivalence test, so this cannot be claimed as "no reduction".

## H4: support by proficiency

The plan specifies a descriptive cross-tab, so no significance test is applied (`tables/adaptive_support_analysis.csv`, `h4_interruptions.csv`, fig16_17).

| Proficiency | Strong | Medium | Low | Medium/strong on correct-AI tasks |
|---|---|---|---|---|
| Beginner (9) | 11/17 | 4/17 | 2/17 | 7/9 |
| Intermediate (8) | 7/16 | 5/16 | 4/16 | 4/8 |
| Experienced (7) | 5/14 | 3/14 | 6/14 | 1/7 |

- **Pattern.** The pattern matches the hypothesis.
- **Caveats.**
  - Proficiency is itself an input to the score (+1 for beginners, −1 for experienced), so part of the pattern holds by construction.
  - The remainder depends on which task and advice each person met in the adaptive condition.
  - Strong support went to 20 of 23 wrong-AI tasks.
  - Appropriate reliance was 100% under low support (12), 75% under medium (12) and 43% under strong (23). This is confounded by indication, because strong support is assigned to the risky suggestions.

## H5: transfer (exploratory)

| Condition before transfer | n | Fully correct | Median time |
|---|---|---|---|
| CALIBRA CODE | 8 | 3 | 2.8 min |
| Always Verify | 8 | 2 | 4.0 min |
| Direct AI | 8 | 2 | 4.8 min |

- **Test.** Kruskal–Wallis on time, p = .17.
- **Why inconclusive.** All participants used all three interfaces, and the comparison is between three groups of 8. This cannot separate a learning effect from individual differences.

## Additional findings (not hypotheses; labelled exploratory)

- **Verification–decision gap.** On wrong-AI tasks in CALIBRA where the check was answered correctly, only 4 of 13 ended in an appropriate decision (`tables/verification_correct_vs_reliance.csv`).
- **Preferences.**
  - Overall: CALIBRA 13, Direct 9, Always 2 (χ² uniform p = .021).
  - Least effort: Direct 14, CALIBRA 8, Always 2 (p = .011).
  - Trust: Direct 10, CALIBRA 10, Always 4 (p = .22).
- **SUS.** CALIBRA 68.9 vs Always 60.4, raw p = .066, Holm p = .199 (not significant).
- **Confidence vs correctness.** ρ = .46 at the task level; 6 tasks rated ≥ 6/7 were incorrect.

## What we can and cannot claim

- **Can claim.**
  - Adaptive verification produced lower self-reported workload than verifying every suggestion, with no detectable loss of correctness.
  - Students preferred it overall.
- **Cannot claim.**
  - That CALIBRA CODE reduced overreliance.
  - That it improved reliance or correctness.
  - That it is faster.
  - That it is superior to Direct AI.
  - That it improves learning.
