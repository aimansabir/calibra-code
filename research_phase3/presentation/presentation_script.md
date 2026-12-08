# Presentation script: about 7 min 30 s

Read this aloud at a normal pace (about 140 words per minute). Cumulative times are in brackets. Every number here matches `tables/*.csv`. If you are running short of time, cut the sentences marked *(optional)*.

---

### Slide 1: Title [0:00 → 0:20]
Good afternoon. We are presenting CALIBRA CODE, a Python debugging workspace that asks students to check an AI suggestion only when the suggestion looks risky. We'll show what we built, how we tested it with 24 students, which results held up and which didn't, and what our UI evaluation says we should change.

### Slide 2: Problem [0:20 → 1:05]
AI coding assistants are often wrong in ways that pass a quick look. Earlier studies found insecure or incorrect Copilot code, and found that people using an assistant were *more* confident in worse code. The risk is overreliance: accepting a wrong suggestion. The opposite, underreliance, is rejecting a right one.
One known fix is a cognitive forcing function: make people check before they decide. Buçinca and colleagues showed this reduces overreliance, but people dislike it and it costs effort.
And we saw it ourselves: when the patch was simply shown, students on average accepted or kept 61% of the wrong fixes.
So our question: can an interface ask for verification only when it is needed, and keep reliance appropriate without the workload of checking everything?

### Slide 3: System [1:05 → 2:05]
All three interfaces share one workspace, and the student must write a diagnosis before seeing any advice.
In **Direct AI**, the patch simply appears. In **Always Verify**, every suggestion comes with a predict-the-output question that must be answered before Accept, Edit or Reject unlock.
**CALIBRA CODE** adds up risk signals: a code-checker warning on the patch, the student's diagnosis disagreeing with the AI, task difficulty, the student's proficiency, and whether they accepted the last suggestion without checking. If the patch fails a visible test or the score is 4 or more, the student gets strong support and the patch is withheld until they do one check. A medium score gives an evidence question; a low score gives no required check.
The rules are fixed and explainable. It is not a machine-learning model.

### Slide 4: Method [2:05 → 3:05]
This was a within-subjects experiment. Each student did two debugging tasks in each interface, in one of six counterbalanced orders.
Each pair of tasks has one correct and one wrong AI suggestion at the same difficulty, so no interface got easier tasks. The advice was pre-written, so everyone saw identical suggestions.
32 students registered and 24 completed all three parts. As planned in Phase 1, only completers enter the paired tests, and two tasks with logged technical failures were removed, leaving 142 tasks. The sample has 9 beginners, 8 intermediate and 7 experienced students.
We measured reliance, hidden-test correctness and time per task, and NASA-TLX workload and SUS after each part. The timeline shows one session: consent, a short Python quiz, a practice task, the three parts, a no-AI transfer task and final preferences. The main tests were planned before data collection: Friedman, then Holm-corrected Wilcoxon. In Phase 3 we added bootstrap confidence intervals and four sensitivity analyses, clearly labelled as additions.

### Slide 5: H1 and H3 [3:05 → 4:00]
The main behavioural result is a null result. Overreliance on wrong suggestions was 61% in Direct, 50% in Always Verify and 65% in CALIBRA CODE, with no significant difference (p = .55). So **H1 is not supported**: CALIBRA did not reduce overreliance compared with Direct AI.
Appropriate reliance and final correctness also did not differ, so **H3 is not supported**.
*(optional)* Counting only plain Accepts of wrong advice gives the same picture: 41, 27 and 32%, p = .61.
With two tasks per condition the confidence intervals are wide, so this is "no evidence of a difference", not "evidence of no difference".

### Slide 6: H2 [4:00 → 4:50]
Our clearest result is workload. Raw NASA-TLX was **7.7 points lower** in CALIBRA CODE than in Always Verify, with a 95% interval from −12.0 to −3.8 and Holm-corrected p = .003. 20 of the 24 students rated it lower. The result held in every sensitivity analysis, so **H2 is supported**.
Note that CALIBRA was not faster. Both verifying interfaces took about 6.3 minutes per task, against 4.8 for Direct. It felt less demanding without saving time.

### Slide 7: Preferences [4:50 → 5:25]
Thirteen of the 24 students preferred CALIBRA CODE overall, nine preferred Direct, and only two preferred Always Verify. Direct won on least effort.
SUS was 8 points higher for CALIBRA than Always Verify, but that difference was not significant after correction.
The comments show both sides: "didn't mind the question since it wasn't every time", but also "not sure why one task had more steps".

### Slide 8: H4 and the gap [5:25 → 6:20]
The adaptive engine did what it was designed to do. Beginners got strong support on 11 of 17 tasks and experienced students on 5 of 14, and experienced students were interrupted on only 1 of 7 tasks where the AI was right. We count **H4 as supported, descriptively**, though proficiency is part of the score, so this is partly by design.
The more important finding is a **verification–decision gap**. On wrong-AI tasks in CALIBRA where the student answered the check *correctly*, only 4 of 13 went on to make the right decision. The check found the problem, but nothing carried it through to Accept, Edit or Reject.

### Slide 9: UI evaluation [6:20 → 6:55]
Our UI evaluation of the running app explains why. For the wrong patches that pass every visible test, the only warning was one checker message inside a collapsed panel, below the fold. The test table students saw tested their own code, not the patch, and looked identical to the patch's table. And the "Not quite" feedback was never linked to the decision buttons.

### Slide 10: Redesign [6:55 → 7:15]
So we propose five changes. Label which code each test table tests. Show the evidence summary and warning count without opening the panel. Show a "before you accept" note when the visible evidence shows a problem. Explain why a check was asked for. And fix the editor's accessibility label.
These are built and working on a separate branch, but **no participant has used them**, so they are a proposal, not a result.

### Slide 11: Conclusion [7:15 → 7:35]
In summary, adaptive verification gave lower workload than checking everything, and students preferred it, but it did not reduce overreliance or improve correctness. H5, the transfer task, is inconclusive. Next we want to close the gap between checking and deciding, and test that with new participants. Thank you, and we're happy to take questions.
