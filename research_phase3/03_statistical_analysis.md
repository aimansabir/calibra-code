# 03 Statistical analysis: methods and results

## Reproduce

```bash
cd research_phase3
python3 scripts/merge_inputs.py      # original CSVs + 8-Dec JSON -> combined/ (local only)
python3 scripts/run_analysis.py /home/user/research_input/combined
python3 scripts/regrade.py           # re-runs every submission against the task tests
python3 scripts/qual_coding.py
python3 scripts/make_figures.py
```

- Python 3.13, with pandas, numpy, scipy and matplotlib (`scripts/requirements.txt`).
- The bootstrap seed is fixed at 20261209.
- The repository's own TypeScript analysis (`npm run analyze` logic, via `scripts/ts/restore-from-csv.ts`) was also run on the original 30-participant CSV, and its output matched the Python values (`logs/ts_analysis/summary.md`).

## Methods (as pre-registered in docs/experimental-plan.md §11)

1. **Unit.** The participant × condition mean over that condition's 2 tasks.
   - Overreliance uses the incorrect-AI task(s) only; underreliance uses the correct-AI task(s) only.
2. **Omnibus test.** Friedman χ²(2), with Kendall's W as the effect size. Complete cases only.
3. **Pairwise tests.** Wilcoxon signed-rank, with Holm correction across the 3 comparisons within each measure.
   - Zero differences are dropped.
   - The test is exact when n ≤ 30 with no ties; otherwise it uses a normal approximation with continuity correction. This matches the repository's `stats.ts`.
   - The effect size is the rank-biserial r.
4. **Uncertainty.** Participant-level bootstrap 95% CIs of the mean paired difference, 10,000 resamples.
5. **Tiers.**
   - Primary: H1 overreliance, H2 Raw TLX, H3 appropriate reliance and correctness.
   - Secondary: underreliance, time, evidence use, SUS, agency, confidence.
   - Exploratory: TLX and agency items, position, task, proficiency, transfer.
6. **Exclusions (pre-registered).**
   - Practice and demo data.
   - Participants who did not complete all three parts are excluded from paired tests; 8 incomplete participants are reported in `data/participant_flow.csv`.
   - Tasks with a recorded technical failure where `exclude = TRUE`: 2 tasks, P-SR5TP count-peaks and P-QW39V second-largest.
7. **Sensitivity analyses.** These were added in Phase 3 and labelled as such:
   - (a) no technical exclusions;
   - (b) excluding the 8-Dec sessions;
   - (c) all participants, available case;
   - (d) Raw TLX exactly as exported, without the ±1–2 restoration.

## Primary results (n = 24)

| Measure | Direct | Always | CALIBRA | Friedman χ²(2), p, W |
|---|---|---|---|---|
| Overreliance (n = 22) | 60.9% | 50.0% | 65.2% | 1.20, .549, .03 |
| Appropriate reliance | 62.5% | 68.8% | 66.7% | 1.16, .560, .02 |
| Underreliance | 12.5% | 8.3% | 4.2% | 1.20, .549, .03 |
| Final code fully correct | 58.3% | 64.6% | 60.4% | 1.77, .412, .04 |
| Hidden-test pass rate | 80% | 83% | 81% | 1.93, .381, .04 |
| Time per task (s) | 286 | 379 | 377 | 16.33, < .001, .34 |
| Test runs after advice | 0.48 | 1.06 | 1.02 | 6.87, .032, .14 |
| Evidence panel opens | 0.00 | 0.90 | 1.00 | 23.62, < .001, .49 |
| **Raw TLX** | 34.3 | 44.9 | 37.2 | **20.74, < .001, .43** |
| SUS | 66.3 | 60.4 | 68.9 | 3.32, .190, .07 |
| Agency/trust (1–7) | 4.51 | 4.67 | 4.75 | 2.60, .273, .05 |
| Confidence (1–7) | 4.67 | 4.79 | 4.79 | 0.18, .915, .00 |

**Significant pairwise comparisons (Holm)**

- **Time.**
  - Always > Direct: +93 s [63, 124], p < .001.
  - CALIBRA > Direct: +91 s [44, 144], p = .001.
  - CALIBRA ≈ Always: p = .603.
- **Raw TLX.**
  - CALIBRA < Always: −7.7 [−12.0, −3.8], p = .003, r = −.75.
  - Always > Direct: +10.6 [7.2, 14.1], p < .001.
  - CALIBRA vs Direct: +2.9 [−0.7, 6.3], p = .114.
- **Test runs after advice.** Both verifying conditions are higher than Direct (p = .011).
- **Evidence opens.** Both verifying conditions are higher than Direct (p ≤ .001). Direct has no evidence panel, so this follows from the design.

Full tables: `tables/statistical_tests.csv`, `tables/pairwise_comparisons.csv`, `tables/descriptive_statistics.csv`.

## Sensitivity (Friedman p; TLX CALIBRA − Always with Holm p)

| Dataset | Over | Appropriate | Correct | TLX |
|---|---|---|---|---|
| Primary | .549 | .560 | .412 | −7.7 (.003) |
| No technical exclusions | .494 | .549 | .360 | −7.7 (.003) |
| Excluding 8-Dec sessions (n = 23) | .549 | .701 | .518 | −7.8 (.005) |
| Incl. incomplete (available case) | .678 | .907 | .601 | −7.7 (.003) |
| Raw TLX as exported | – | – | – | robust (Holm ≤ .005) |

No analysis choice changes any conclusion.

## Exploratory checks

- **Position (order) effects.** None detected (`tables/position_tests.csv`).
- **Pair balance.** Pair-by-condition counts are in `tables/pair_balance.csv`.
- **Overreliance by task** (`tables/task_summary.csv`).
  - Second-largest: 70%. The wrong patch passes the visible tests.
  - Count-peaks: 57%. The wrong patch passes the visible tests.
  - Letter-grade: 50%. The wrong patch fails a visible test.
- **Confidence vs correctness.** Spearman ρ = .46 at the task level. Tasks are not independent, so p is indicative only.
- **Trust vs overreliance.** ρ = .04.

## Power and limitations

- **Sample.** 24 participants, against a target of 24 and a practical minimum of 18.
- **Task-level coarseness.** There is one incorrect suggestion per condition per participant, so overreliance takes only the values 0 or 1. The study was powered only for large effects on reliance.
- **Correctness of the null on H1/H3.** The H1/H3 nulls should be read as "no evidence of a difference", not as equivalence.
- **Order balance.** The order counts are uneven: 8/6/5/5/5/3 started and 6/4/5/3/4/2 completed. This is because the server lost data and balancing restarted (see `02_data_integrity_report.md`). Position effects were checked and none were detected.
