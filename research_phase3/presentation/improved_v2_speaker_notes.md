# Speaker notes: CALIBRA CODE V2 presentation

Per slide: the one point, the number you must say, and what not to say. Keep these with you.

## Slide 1: Title

- **Point:** We built, tested, found where it failed, redesigned it.
- **Must say:** 24 students
- **Do not:** Do not call V2 'better'; it is untested until the follow-up is run. **Replace 'Name 1 · Name 2 · Name 3' on the slide.**

## Slide 2: The problem

- **Point:** A wrong fix can pass every visible test.
- **Must say:** 61% (n = 23 Direct; paired tests use 22)
- **Do not:** Do not say 61% 'of students'; it is the mean share of wrong fixes kept.

## Slide 3: Three interfaces

- **Point:** Same AI, three interfaces.
- **Must say:** —
- **Do not:** Do not imply the AI is real-time; advice was pre-written so all saw the same AI.

## Slide 4: How CALIBRA decides

- **Point:** Explainable rules, not ML.
- **Must say:** STRONG ≥ 4 or failing visible test
- **Do not:** Do not say 'AI decides' the support level.

## Slide 5: Demo video (V1)

- **Point:** Talk over the video; it shows V1 adaptive flow.
- **Must say:** 33 s
- **Do not:** If it does not play, narrate the six steps; do not restart repeatedly.

## Slide 6: Method

- **Point:** Fair within-subjects design.
- **Must say:** 32 → 24 completed, 142 tasks
- **Do not:** For data questions point to backup slide 29 (provenance). Do not hide the merged export.

## Slide 7: Workload + preference

- **Point:** Workload down vs Always; most preferred.
- **Must say:** −7.7 TLX, Holm p = .003; 13 of 24
- **Do not:** Not lower than Direct (+2.9, p = .11). Least effort: Direct 14.

## Slide 8: Overreliance (null result)

- **Point:** Main hypothesis not supported.
- **Must say:** 61 / 50 / 65%, Friedman p = .55, n = 22
- **Do not:** Do not explain it away.

## Slide 9: Verification–decision gap

- **Point:** Found the flaw, kept the patch.
- **Must say:** 4 of 13 (Always 6 of 12)
- **Do not:** Descriptive only, small n.

## Slide 10: Findings → requirements

- **Point:** Each finding becomes a requirement.
- **Must say:** 27 per-task ratings + 3 × 20 items
- **Do not:** Links between U1–U3 and the gap are plausible, not causal. 'Team observations' are informal.

## Slide 11: V1 vs V2, same task

- **Point:** Same task, same moment: V1 needs ~1.75 screens; V2 one view.
- **Must say:** decision at 1,754 px vs 879 px (1600×1000)
- **Do not:** This is a design measurement on the demo build, not participant data.

## Slide 12: Five interaction changes

- **Point:** Interaction changes, not just colours. Adaptive rules unchanged.
- **Must say:** 5 changes
- **Do not:** Do not claim each change 'reduces cognitive load'; that is the hypothesis.

## Slide 13: Follow-up study design

- **Point:** New, separate RQ; measure behaviour, not looks.
- **Must say:** n = 6, 3 + 3 counterbalanced
- **Do not:** No significance claims. Whole-experience comparison. Does not change H1–H4.

## Slide 14: Follow-up results

- **Point:** Results or honestly pending.
- **Must say:** from ux_summary.json only
- **Do not:** Never fill numbers by hand. If empty, say sessions are not run yet.

## Slide 15: Conclusion

- **Point:** Verification is easy; turning findings into decisions is the design problem.
- **Must say:** −7.7, 13 of 24, 4 of 13
- **Do not:** Do not say V2 'solves' overreliance.

## Practical

- **Video:** test slide 5 on the presenting laptop in PowerPoint (click the video, not the slide). Keep `calibra_demo_zoom.mp4` next to the deck as a fallback.
- **Live V2 demo (optional, only if time):** run the `phase-four-v2` branch locally and open `http://localhost:3000/?study=ux&demo=1`. Demo sessions are marked and excluded from analysis.
- **Researcher dashboard:** see `local_dashboard_demo.md` (Render free tier lost its disk; the local copy has all 32 participants).
- **Viva answers:**
  - *Is V2 better?* "We do not know yet. It targets specific, documented problems; the follow-up study measures whether it fixes them."
  - *Why only 6?* "Formative usability testing: enough to find major problems, not to estimate effects. We report per-person results."
  - *Couldn't a nicer UI just get nicer ratings?* "That is why we measure time, dead clicks, help requests and two objective probes, not only opinions."
  - *What changed under the hood?* "Nothing in the adaptive rules, AI suggestions, tasks or grader; only the interaction design."
