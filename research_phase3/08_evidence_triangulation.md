# 08 Evidence triangulation

Each claim is checked against four sources: statistics, behavioural logs, open comments, and the UI evaluation. The matrix is in `tables/evidence_triangulation.csv`.

| Claim | Quant | Logs | Comments | UI eval | Verdict |
|---|---|---|---|---|---|
| Adaptive verification lowers workload compared with always verifying | TLX −7.7 [−12.0, −3.8], Holm p = .003 | 12/47 CALIBRA tasks needed no check | SELECTIVE_OK (6): "didn't mind the question since it wasn't every time"; FRICTION was mostly in Always (4/6) | 7 vs 9 required actions on low-support tasks | **Converges** |
| CALIBRA CODE reduces overreliance compared with Direct | 65.2 vs 60.9%, Holm p = 1.00 | Strong support was given on 20/23 wrong-AI tasks | EVIDENCE_HELPED (7), mostly in the adaptive condition | Decisive cue is hidden (HE2) | **Diverges**: perceived help without a behavioural effect |
| Checks find problems but don't change decisions | 4/13 appropriate after a correct check | Correct check answer followed by Accept | "I think I accepted a wrong fix… the tests I ran didn't show it" | Feedback not linked to the decision (HE4) | **Converges** |
| Wrong patches that pass visible tests are the hardest | Overreliance 70% (second-largest), 57% (count-peaks), 50% (letter-grade) | All visible tests pass on the patch | "I only checked the visible tests" | Ambiguous test tables (HE3) | **Converges** |
| Variable support is accepted but not understood | CALIBRA preferred by 13/24 | – | UNPREDICTABLE (4) vs SELECTIVE_OK (6) | No explanation shown (HE5) | **Partial** |
| Confidence tracks correctness | ρ = .46; 6 high-confidence wrong tasks | – | UNCERTAIN_TRUST (9) | – | **Partial** |

## Reading the matrix

- **Workload.** The one hypothesis supported by the statistics (H2) is also supported by every other source.
- **Overreliance (the null on H1).** Here the sources disagree. Participants *said* the evidence helped, and the adaptive engine *did* target the risky suggestions. Even so, the decisions did not improve.
- **What links them.** The UI evaluation identifies a plausible mechanism: the decisive evidence was hidden, and checking was not connected to deciding. This is a hypothesis for future work, not a demonstrated cause.

**Caveat on the comments.**

- Some comments were translated from Urdu by the team.
- 11 sentences appear word for word across participants; the team reports these were copy-pasted.
- For these reasons, theme counts are indicative only (`04_qualitative_analysis.md`).
