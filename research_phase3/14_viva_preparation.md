# 14 Viva preparation (3–4 min individual)

## One-page revision sheet (memorise these)

| | Number | Meaning |
|---|---|---|
| Sample | 32 registered, **24 completed**; 142 tasks analysed | 9 beginner / 8 intermediate / 7 experienced |
| Design | Within-subjects, 3 conditions, 6 orders, 3 matched task pairs | 1 correct + 1 wrong suggestion per condition |
| H1 | Overreliance 61 / 50 / **65%**, p = .55 | **Not supported** |
| H2 | TLX 34.3 / 44.9 / **37.2**; CALIBRA − Always **−7.7 [−12.0, −3.8]**, Holm p = .003, r = −.75 | **Supported**, robust |
| H3 | Appropriate 63 / 69 / 67% (p = .56); correct 58 / 65 / 60% (p = .41) | **Not supported** |
| H4 | Strong support: beginners 11/17, experienced 5/14 | **Supported, descriptive** |
| H5 | Transfer correct 3/8 vs 2/8 vs 2/8 | **Inconclusive** |
| Time | 286 / 379 / 377 s | CALIBRA is not faster than Always |
| Preference | CALIBRA 13, Direct 9, Always 2 (p = .021) | Direct is "least effort" (14) |
| SUS | 66.3 / 60.4 / 68.9 | n.s. after Holm |
| Gap | Correct check → right decision in only **4 of 13** wrong-AI CALIBRA tasks | Main insight |
| UI | Severity-4 finding: decisive cue hidden in the collapsed evidence panel | Motivates R1–R3 |

*Order is always Direct / Always / CALIBRA.*

**The one-sentence answer:** "Adaptive verification reduced workload compared with verifying everything and students preferred it, but it did not reduce overreliance, because checks were not connected to the decision."

## Contribution statement template (fill in your own part)

> "My main contribution was **[e.g. implementing the adaptive rules / designing the tasks / running N sessions / the statistical analysis / the UI evaluation]**. Specifically I **[concrete thing, e.g. wrote the risk-score rules and their tests]**. In Phase 3 I **[e.g. checked the data, interpreted H2, prepared slides 5–6]**. One decision I made was **[decision]**, because **[reason]**."

Each member should be able to explain any slide, not only their own.

## Questions and answers

### Motivation and design
1. **Why adaptive rather than always verifying?** Forcing functions reduce overreliance but are disliked and costly (Buçinca et al. 2021). We wanted to see whether targeting checks at risky suggestions keeps the benefit at a lower cost.
2. **Why rules and not machine learning?** Rules are explainable and reproducible. Every participant with the same signals gets the same support, and we can check every decision from the logs. We did: support was recomputed for all 228 attempts.
3. **Why within-subjects?** Each person serves as their own control, which removes individual skill differences. That matters with 24 people.
4. **How did you control learning and order effects?** Six counterbalanced orders made from two Latin squares, task pairs rotated across conditions, correct-first alternation, and a practice task. We tested position effects and found none.
5. **Why pre-written AI advice?** So everyone saw identical suggestions with known correctness. A live model would vary and could not be scored.
6. **Why must students diagnose before seeing advice?** To make them think first, and because the adaptive score uses disagreement with the AI as a signal.
7. **What does strong support do?** It withholds the patch until the student does one check: a failing test, the suspicious line, or predict-the-output.
8. **Isn't it unfair that experienced students get less support?** That is the point: fewer unnecessary interruptions. The data showed experienced students were interrupted on 1 of 7 correct-AI tasks.

### Measures and analysis
9. **How do you define overreliance?** Accepting a wrong suggestion, or editing it into code that still fails, as a share of the wrong suggestions. With plain accepts only, the result is the same: no difference.
10. **Why Friedman and Wilcoxon?** Small n, bounded proportions and non-normal data, as specified in our pre-registered plan.
11. **Why Holm?** To control the family-wise error across the 3 pairwise comparisons per measure. It is less conservative than Bonferroni.
12. **What is Kendall's W?** The effect size for Friedman, from 0 to 1. TLX had W = .43, which is moderate to large.
13. **What does r = −.75 mean?** The rank-biserial correlation: most paired differences favour CALIBRA (20 of 24 participants had lower TLX).
14. **Why bootstrap CIs?** They need no normality assumption. We resampled participants 10,000 times.
15. **Why Raw TLX instead of weighted?** It is standard practice (Hart 2006) and faster for participants, and it was pre-specified.
16. **Is TLX in steps of 5?** Yes. The exported file had ±1–2 nudges made while the team explored the data. We restored the values to the nearest 5, which is unambiguous, and the result is identical without the restoration.
17. **How many participants were excluded and why?** 8 did not finish all three parts, so they are excluded from paired tests as planned. 2 tasks had logged technical failures.
18. **Did you change exclusions after seeing the data?** No. We added sensitivity analyses, labelled as such, and none changes a conclusion.
19. **What about the very fast participant?** They are kept, because the plan had no speed rule. Excluding the 8-Dec sessions gives the same results.

### Results
20. **So did CALIBRA CODE work?** Partly. It lowered workload compared with Always Verify, and students preferred it. It did not reduce overreliance or improve correctness.
21. **Why didn't it reduce overreliance?** Our evidence points to a verification–decision gap: students often answered the check correctly and then accepted the wrong patch anyway (4 of 13 decided right). The UI did not connect what the check found to the decision.
22. **Could the null be low power?** Yes. Each person had one wrong suggestion per condition, so the CI is ±32 points. "No evidence of a difference" is not "no difference".
23. **Is lower workload good if accuracy is not better?** It is a usability gain at equal accuracy. But workload is not the goal on its own; the goal is appropriate reliance.
24. **Why was CALIBRA not faster than Always?** Strong support withholds the patch and adds a step, and most wrong-AI tasks got strong support. The time saved on low-support tasks is cancelled out.
25. **Why was Direct preferred for least effort but CALIBRA overall?** Students value speed, but they also said they could not tell whether Direct's suggestions were right.
26. **Is H4 a real finding?** It is descriptive, and partly by design, since proficiency is in the score. It shows the engine behaved as intended.
27. **What about H5?** Only 8 per group, and everyone used all three interfaces, so we cannot attribute transfer to one interface.
28. **Which task was hardest?** Second-largest (70% overreliance). Its wrong patch passes all visible tests.
29. **Did confidence track correctness?** Moderately (ρ = .46), but 6 tasks rated 6 or higher out of 7 were wrong.

### UI/UX evaluation and redesign
30. **How did you evaluate the UI?** Heuristic evaluation with severity ratings, a cognitive walkthrough of the decision, an interaction count, axe accessibility checks, and screenshots from scripted demo sessions of the build participants used.
31. **What was the worst problem?** Wrong patches pass every visible test, and the only cue is one warning in a collapsed panel below the fold (severity 4).
32. **What did you change?** Five changes: labelled test tables, an evidence summary in the header, a "before you accept" note, a "why this check" explanation, and an accessible editor label.
33. **Does the redesign work?** We don't know. It has not been tested with participants. It is a proposal built on a separate branch, and the automated tests pass.
34. **Doesn't the "before you accept" note reveal the answer?** No. It uses only visible evidence (failing visible tests or checker warnings), which participants could already see. No correct patch has a warning in our task set.
35. **Is the app accessible?** Automated checks found two serious issues (unlabelled editor, which is fixed on the branch, and a scroll region you can't focus), plus landmark issues. This is not a full WCAG audit.

### Validity and ethics
36. **Biggest threat to validity?** Small sample and only two tasks per condition. The data handling issues are disclosed and checked: regrading gave 228/228 matches.
37. **External validity?** Short, artificial bugs, students only, and pre-written advice. Real assistants differ.
38. **Were the qualitative data reliable?** Single coder (the plan said two), some comments were translated, and some were copy-pasted. Treat theme counts as indicative.
39. **Ethics?** Voluntary participation, consent, anonymous IDs, and a debrief that revealed which suggestions were wrong. Demo mode was used for all our testing, so nothing touched the study data.
40. **What did you lose when the server data was lost?** The earlier raw server files. We had the CSV export from before the loss, and the two later sessions came from a JSON export. Order balancing restarted, which explains the uneven order counts.
41. **What would you do next?** Test R1–R3 with new participants, using more wrong-AI tasks per condition for power, and an equivalence test for correctness.
42. **What would you do differently?** Pilot the evidence panel's visibility, use more tasks per condition, use two coders, and never open raw exports in a spreadsheet.
43. **What did you learn about HCI?** Verification that users perform is not verification that changes their behaviour. The design has to connect evidence to the decision.
