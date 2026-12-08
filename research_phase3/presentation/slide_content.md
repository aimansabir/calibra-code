<!-- Slide number: 1 -->
CALIBRA CODE: asking students to verify AI code only when it looks risky
![Screenshot of CALIBRA CODE: strong support withholds the AI patch until the student answers a check](Image 0)
Phase 3 results: a within-subjects study with 24 students
HCI Final Project · IBA Karachi · 9 December 2026
The real study interface: on a risky suggestion, the patch stays hidden until the student checks it.

### Notes:
Introduce the team and the one-line idea. CALIBRA CODE is a Python debugging workspace that asks for extra checking of an AI suggestion only when the suggestion looks risky. Today: what we built, how we tested it with 24 students, what held up and what did not, and what the UI evaluation says we should change. (~20 s)

<!-- Slide number: 2 -->
Students accept AI code they have not checked
AI coding assistants are often wrong in ways that pass a quick look (Pearce et al. 2022; Perry et al. 2023).
Overreliance means accepting a wrong suggestion; underreliance means rejecting a right one (Parasuraman & Riley 1997; Lee & See 2004).
Forcing a check on every suggestion reduces overreliance but users dislike it and it costs effort (Buçinca et al. 2021).
Research question
Can an adaptive interface ask for verification only when it is needed, and so keep reliance appropriate without the workload of checking everything?
61%
of wrong AI fixes were accepted or kept, on average, when the patch was simply shown (Direct AI condition, our data, n = 22)
2

### Notes:
The problem: AI code suggestions are often wrong in subtle ways and people accept them anyway. Prior work shows cognitive forcing (making people check) reduces overreliance, but people dislike it and it adds work. Our question is whether we can get the benefit with less of the cost, by asking for checks only when the suggestion looks risky. Point to the 61% card: in our own Direct AI condition students on average accepted or kept 61% of wrong fixes (per-student mean, n = 22). (~45 s)

<!-- Slide number: 3 -->
Three interfaces: same tasks, different verification
![Flowchart of the adaptive rules: signals add points, score and failing tests set low, medium or strong support](Image 0)
Direct AI
Advice shown right after the student's diagnosis. No check.
Always Verify
Every suggestion needs a 'predict the output' answer before deciding.
CALIBRA CODE
Rule-based risk score picks low, medium or strong support per suggestion.
Signals: checker warning +2, diagnosis disagrees +1, unsure +1, difficulty +1/+2, beginner +1 / experienced −1, last accept unchecked +2. Strong if a visible test fails or score ≥ 4.
3

### Notes:
All three conditions share one workspace. The student must write a diagnosis before seeing any advice. Direct AI just shows the patch. Always Verify asks a predict-the-output question every time. CALIBRA CODE adds points for risk signals, such as a code checker warning or the student disagreeing with the AI, and picks low, medium or strong support. Strong support withholds the patch until the student does one check. The rules are fixed and explainable, not a trained model. (~60 s)

<!-- Slide number: 4 -->
Method: every student used all three interfaces
32 → 24
142
6
9 / 8 / 7
registered → completed all three parts
experimental tasks analysed (2 excluded for technical failure)
counterbalanced condition orders (two Latin squares)
beginner / intermediate / experienced (6-item quiz)
Consent
+ background
Python quiz
6 items
Practice
1 task
Part 1
2 tasks + TLX/SUS
Part 2
2 tasks + TLX/SUS
Part 3
2 tasks + TLX/SUS
Transfer
no AI
Final
preferences, debrief
3 difficulty-matched task pairs: in every part one AI suggestion is right and one is wrong; pre-written advice, so everyone saw the same AI.
Analysis planned before data collection (Friedman + Holm-corrected Wilcoxon); Phase 3 adds bootstrap 95% CIs and 4 labelled sensitivity analyses. Every number is scripted.
4

### Notes:
Within-subjects design: each student did two tasks in each interface, in one of six counterbalanced orders. Each pair of tasks has one correct and one wrong AI suggestion at matched difficulty, so no condition got easier tasks. 32 registered, 24 completed; incomplete participants are excluded from paired tests as pre-registered, and two tasks with logged technical failures were dropped. Analysis follows the plan written in Phase 1: Friedman, then Wilcoxon with Holm correction. Bootstrap CIs and the four sensitivity analyses are Phase 3 additions and are labelled as such. Walk the timeline left to right in one breath. (~60 s)

<!-- Slide number: 5 -->
Reliance and correctness did not differ between interfaces
![Overreliance by condition, participant means with 95% CI](Image 0)
![Appropriate reliance by condition, participant means with 95% CI](Image 1)
H1 not supported
Overreliance on wrong AI: Direct 61%, Always 50%, CALIBRA 65% (Friedman p = .55).
 
H3 not supported
Appropriate reliance 63 / 69 / 67% (p = .56); final code correct 58 / 65 / 60% (p = .41).
 
CIs are wide: 2 tasks per condition per student.
5

### Notes:
The main behavioural result is a null. Overreliance on wrong AI suggestions was about the same in all three interfaces; CALIBRA CODE was numerically highest. Appropriate reliance and final correctness also did not differ. Using the stricter wording from our plan, only plain Accepts of wrong advice, gives Direct 41%, Always 27%, CALIBRA 32%, still not significant (p = .61). With only two tasks per condition per student the confidence intervals are wide, so we cannot claim 'no effect' either. (~60 s)

<!-- Slide number: 6 -->
CALIBRA CODE cut workload compared with Always Verify
![Raw NASA-TLX by condition, participant means with 95% CI](Image 0)
−7.7 points
Raw TLX, CALIBRA vs Always Verify; 95% CI [−12.0, −3.8]
H2 supported
Holm p = .003, r = −.75; 20 of 24 students lower. Held in all 5 analyses (Holm p ≤ .005).
 
Time per task: Direct 4.8 min; Always and CALIBRA both 6.3 min. Lower workload, not faster.
6

### Notes:
Our clearest finding: workload. Raw NASA-TLX was 7.7 points lower in CALIBRA CODE than in Always Verify, with a confidence interval well clear of zero, and 20 of 24 students rated it lower. It held in every sensitivity analysis, including using the TLX values exactly as exported. Note that CALIBRA was not faster than Always Verify; both took about 6.3 minutes per task versus 4.8 for Direct. So it felt less demanding without saving time. CALIBRA versus Direct was not significantly different (+2.9, p = .11). (~50 s)

<!-- Slide number: 7 -->
Students preferred CALIBRA CODE overall
![Counts of preferred condition for overall, trust and least-effort questions](Image 0)
13 / 24
chose CALIBRA CODE overall (χ² p = .021)
68.9 vs 60.4
SUS, CALIBRA vs Always (Holm p = .20, n.s.)
Least effort: Direct 14, CALIBRA 8, Always 2. Trust: Direct 10, CALIBRA 10, Always 4.
Comments: "didn't mind the question since it wasn't every time" vs "not sure why one task had more steps".
7

### Notes:
Overall preference favoured CALIBRA CODE: 13 of 24, versus 9 for Direct and only 2 for Always Verify. Direct won 'least effort', which matches the time data. SUS was numerically higher for CALIBRA than Always Verify but not significant after correction. Comments show both sides: students liked that checks were not every time, but some did not understand why tasks had different steps. (~40 s)

<!-- Slide number: 8 -->
Support targeted risk, but checks did not become decisions
![Adaptive support level by proficiency and by AI correctness](Image 0)
11/17 vs 5/14
strong support: beginners vs experienced (H4 supported, descriptive)
4 of 13
wrong-AI tasks where a correct check still led to the right decision
Strong support went to 20 of 23 wrong-AI tasks; experienced students were interrupted on 1 of 7 correct-AI tasks, beginners on 7 of 9.
Students often answered the check correctly and then accepted the wrong patch anyway.
8

### Notes:
H4: the engine behaved as designed. Beginners got strong support on 11 of 17 tasks, experienced students on 5 of 14, and experienced students were rarely interrupted when the AI was right. This is descriptive, and proficiency is built into the score, so it is partly by construction. The key insight is the verification-decision gap: on wrong-AI tasks in CALIBRA where the student answered the check correctly, only 4 of 13 then made the right decision. The check found the problem but the interface did not connect it to Accept, Edit or Reject. (~60 s)

<!-- Slide number: 9 -->
UI evaluation: the evidence was there but easy to miss
Nielsen heuristic findings (severity 0–4)
![Annotated screenshot of the original adaptive workspace on the count-peaks task](Image 0)
Wrong patches pass every visible test; the only cue is one checker warning, collapsed below the fold
4
Two identical-looking test tables test different code (yours vs the AI patch)
3
Check feedback ('Not quite…') is not linked to Accept / Edit / Reject, which have equal weight
3
Original UI, count-peaks task (wrong AI patch). Numbers match the findings: ① collapsed evidence, ② test table for your code, ③ decision buttons.
Adaptive steps change without explanation; no responsive layout at 390 px
2
Also: axe found unlabeled code editor and non-focusable scroll region (serious). Strengths: system status, progress, diagnosis-first, confirm dialogs.
9

### Notes:
We evaluated the running app itself: scripted demo sessions, screenshots, Nielsen's heuristics, a cognitive walkthrough and automated accessibility checks. The worst problem explains the behavioural results: on the wrong patches that pass all visible tests, the only cue was one checker warning inside a collapsed panel below the fold. The test table students saw tested their own code, not the patch, and looked identical to the patch table. And the check feedback was never connected to the decision buttons. (~60 s)

<!-- Slide number: 10 -->
Redesign proposal: link the evidence to the decision
![Before and after screenshots of the count-peaks task](Image 0)
R1  Label test tables 'your code' vs 'AI patch'
R2  Evidence summary in the collapsed header: passes 4 of 4 · ⚠ 1 warning
R3  'Before you accept' note when visible evidence shows a problem
R4  Explain why this check was asked for
R5  Accessible label on the code editor
Built on a separate branch; tests pass. NOT evaluated with participants: a proposal, not a result.
10

### Notes:
Five evidence-based changes, built and screenshotted on a separate branch: label which code each test table tests; put the evidence summary and warning count in the panel header so it is visible without opening; show a 'before you accept' note when the visible evidence shows a problem; explain why a check was asked for; and fix the editor's accessibility label. These are grounded in the findings but have not been tested with users, so we present them as a proposal only. (~45 s)

<!-- Slide number: 11 -->
Lower workload than always checking, but not lower overreliance
H1
Lower overreliance than Direct
Limitations
24 students, 2 tasks per condition; data handled in a spreadsheet and partly re-exported; comments partly translated.
 
Next
Close the check-to-decision gap (R1–R3) and test it with new participants.
Not supported
H2
Lower workload than Always Verify
Supported
H3
Better reliance, same correctness
Not supported
H4
Support matches proficiency
Supported (descriptive)
H5
Helps later no-AI task
Inconclusive (exploratory)
Code, data analysis, figures and this deck: github.com/aimansabir/calibra-code

### Notes:
To sum up: adaptive verification gave lower workload than verifying everything, and students preferred it, but it did not reduce overreliance and did not improve correctness. Support went to the right places; the problem is that finding a problem did not turn into a better decision. Limitations: small sample, two tasks per condition, and data handling issues we disclose in the report. Next step is to close the check-to-decision gap and test the redesign with new participants. Thank you. (~45 s)

<!-- Slide number: 12 -->
Backup: sensitivity analyses

| Analysis | n | Overreliance p | Appropriate p | Correct p | TLX CALIBRA−Always (Holm p) |
| --- | --- | --- | --- | --- | --- |
| Primary | 24 | .549 | .560 | .412 | −7.7 (.003) |
| No technical exclusions | 24 | .494 | .549 | .360 | −7.7 (.003) |
| Excluding 8-Dec sessions | 23 | .549 | .701 | .518 | −7.8 (.005) |
| Incl. incomplete (available case) | 24* | .678 | .907 | .601 | −7.7 (.003) |
| Raw TLX as exported (unrestored) | 24 | – | – | – | robust (Holm ≤ .005) |

Friedman p values. *Complete-case n for paired tests. No exclusion rule changes the direction or significance of any result.
12

### Notes:
If asked about robustness: no sensitivity analysis changes any conclusion.

<!-- Slide number: 13 -->
Backup: transfer task (H5, exploratory)
![Transfer task correctness and time by last condition](Image 0)
7 of 24 fully correct (29%).
By the condition just before: CALIBRA 3/8, Always 2/8, Direct 2/8.
Time differences n.s. (Kruskal p = .17). n = 8 per group: cannot support H5.
13

### Notes:
H5 can only be examined via the last condition before transfer, with 8 per group. Descriptively CALIBRA-last did slightly better but this is not evidence.

<!-- Slide number: 14 -->
Backup: data provenance and disclosures
Original CSV export (30 participants) plus JSON export of 8 Dec (2 sessions) merged; earlier server data was lost.
CSVs were opened in a spreadsheet; some TLX values were shifted ±1–2 while testing. Restored to the nearest 5 (all shifts < 2.5) and checked with a sensitivity analysis.
All 228 final submissions re-graded against the tests: 228/228 agree with stored correctness.
Some comments translated from Urdu by the team; 11 sentences appear verbatim across participants (copy-paste), flagged in the coding.
Two final-survey items (useful support, interruptions) were never recorded.
14

### Notes:
Be upfront about data handling if asked. Everything here is documented in 02_data_integrity_report.md.

<!-- Slide number: 15 -->
Backup: completion time by condition
![Completion time per task by condition](Image 0)
Direct 286 s; Always 379 s; CALIBRA 377 s (Friedman p < .001, W = .34).
Direct faster than both (Holm p ≤ .001); CALIBRA ≈ Always (p = .60).
15

### Notes:
Verification costs time in both verifying conditions.

<!-- Slide number: 16 -->
Backup: what students said
![Qualitative theme counts by condition](Image 0)
41 comments from 25 participants, 13 themes.
Direct: uncertain when to trust, shallow checking.
CALIBRA: evidence helped, selective checking accepted, but unpredictable steps.
Always: friction, routinised answers.
16

### Notes:
Single-coder thematic coding; treat counts as descriptive.
