# CALIBRA CODE V2 presentation: timed script

Deck: `CALIBRA_CODE_V2_Presentation.pptx` (15 main slides + 16 backup). Target 7:20 of 7–8 min.
Spoken words: 861 (about 6.2 min at 140 wpm; the rest is pauses and the 33 s video, which you talk over).

The earlier decks (`CALIBRA_CODE_Final_Presentation.pptx`, `CALIBRA_CODE_Improved_Presentation.pptx`) are unchanged.

## 0:00–0:15 · Slide 1: Title  (40 words)

Hi, we are [names]. CALIBRA CODE is a debugging workspace that tries to give students the right amount of trust in AI code. We built it, tested it with 24 students, found where the interface failed, and redesigned it. 1

## 0:15–0:45 · Slide 2: The problem  (67 words)

AI code often looks right. This fix passes all three visible tests but fails a hidden one, because it never removes duplicates. The only clue is one checker line. When the patch was simply shown, students accepted or kept 61% of wrong fixes: 23 students with a valid Direct task; the paired tests use 22. So: can an interface ask for checking only when it matters? 2

## 0:45–1:05 · Slide 3: Three interfaces  (48 words)

Every student used all three versions. Direct AI shows the patch at once. Always Verify asks the same question every time. CALIBRA asks only when the suggestion looks risky, and on high risk hides the patch until one targeted check. Real screenshots of the build we tested. 3

## 1:05–1:25 · Slide 4: How CALIBRA decides  (46 words)

CALIBRA adds points for risk signals: a checker warning, accepting the last fix unchecked, difficulty, the student being unsure. A failing visible test or 4 points means strong support; 2 or 3 an evidence question; otherwise no required check. Fixed, explainable rules, not machine learning. 4

## 1:25–1:55 · Slide 5: Demo video (V1)  (51 words)

Click to play; talk over it. Diagnosis first. Risky, so the patch is hidden. One question about the flagged line. Feedback, then the patch. It passes the visible tests, but the checker flags line 6. Only then the decision. If the video fails, the six steps tell the same story. 5

## 1:55–2:15 · Slide 6: Method  (51 words)

Within-subjects: each student used all three interfaces, in six counterbalanced orders. 24 of 32 completed; 142 tasks after two logged technical failures. Every part had one right and one wrong AI suggestion. Tests were planned before data collection. If asked about data handling: backup slide 29 (data provenance and disclosures). 6

## 2:15–2:45 · Slide 7: Workload + preference  (43 words)

Two results held. Workload: 7.7 TLX points lower than Always Verify; 20 of 24 students lower. Not lower than Direct, so checking still costs effort. Preference: 13 of 24 chose CALIBRA. Fairly: for least effort most chose Direct, and trust was split. 7

## 2:45–3:05 · Slide 8: Overreliance (null result)  (42 words)

Our main hypothesis was not supported: 61, 50 and 65 percent of wrong suggestions kept, no significant difference. The bars use 23, 24 and 23 students; the test uses the 22 with complete pairs. Correctness did not improve either. Why not? 8

## 3:05–3:30 · Slide 9: Verification–decision gap  (48 words)

In 13 CALIBRA tasks the student answered the check correctly: they found the flaw. Only 4 of 13 ended with the right decision; Always Verify 6 of 12. Checking was not the problem; acting on it was. We call it the verification–decision gap. Small numbers, so descriptive. 9

## 3:30–4:10 · Slide 10: Findings → requirements  (73 words)

Our results told us what to fix. Students found the flaw but kept the patch. The decisive evidence was below the fold: the decision buttons sat almost two screens down. Two test tables looked identical. Adaptive steps felt unpredictable. And the session was long and repetitive: 27 per-task ratings plus three 20-item questionnaires. Each problem has a specific V2 response on the right. Whether V2 actually fixes them, we test, not assume. 10

## 4:10–4:50 · Slide 11: V1 vs V2, same task  (74 words)

Here is the same task at the same moment. On the left, the original: three dense columns. The decision buttons are below this red line, about 1.75 screens down, so the evidence and the decision are never seen together. On the right, V2: two panels, task progress at the top, and the fix, the evidence, the finished check and the decision in one view. This is measured from the page, not from participants. 11

## 4:50–5:25 · Slide 12: Five interaction changes  (69 words)

V2 is not just a new colour scheme; five interaction changes. One, progress is always visible. Two, each task has a stage bar, so students know where they are. Three, there is one primary next action. Four, the evidence summary sits right above the decision. Five, a shorter journey: one-screen onboarding, checks that explain themselves, and one questionnaire per version. The adaptive rules underneath are exactly the same. 12

## 5:25–6:00 · Slide 13: Follow-up study design  (78 words)

A redesign is only a claim until people use it. So we added a follow-up study with its own question: can a streamlined interface reduce fatigue while keeping meaningful verification? Six students use both versions, half starting with each. We measure behaviour, not opinions about looks: task time without questionnaires, dead clicks, help requests, and two objective probes: what did the evidence show, and how many tasks are left. Six people is formative, so no significance claims. 13

## 6:00–6:40 · Slide 14: Follow-up results  (70 words)

This is where the follow-up results go. The study mode is built and tested end to end, but we have not run the six sessions yet, so the table is empty on purpose: we will not show estimated numbers. What we can say is how we will judge it: V2 must cut time, dead clicks and confusion, and students must still find the evidence and make the right call. 14

## 6:40–7:20 · Slide 15: Conclusion  (61 words)

To conclude: asking for verification is easy; turning what students find into a better decision is the real design problem. Adaptive checking cut workload versus checking everything, and students preferred it, but it did not reduce overreliance. So we turned each finding into a design requirement, built V2, and are testing it with users, measuring behaviour, not looks. Thank you. 15

## If the follow-up sessions are done before you present

Rebuild the deck so slide 14 fills from real data (demo sessions are excluded automatically):

```bash
python3 analysis/ux_followup.py ./ux-data ./ux-results observer.csv   # in the calibra-ui / phase-four-v2 checkout
UX_SUMMARY=./ux-results/ux_summary.json node scripts/build_deck_v3.cjs     # in research_phase3, same command as before
```

Then slide 14's notes switch to the results version automatically. Say results against V2 as clearly as results for it.
