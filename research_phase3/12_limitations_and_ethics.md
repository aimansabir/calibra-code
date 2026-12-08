# 12 Limitations and ethics

## Limitations

1. **Power.** There were 24 participants, and each had one wrong suggestion per condition. Overreliance per person can therefore only be 0 or 1, and the CIs are ±32 pp. The H1 and H3 nulls are inconclusive, not evidence of equivalence.
2. **Task realism.** The study used six short, single-function bugs with pre-written advice. This differs from real assistants and from real codebases.
3. **Sample.** Students from one institution, recruited voluntarily.
4. **Data handling.**
   - The earlier server data was lost.
   - The CSVs were handled in a spreadsheet, and some TLX values were nudged by ±1–2. The values were restored, and a sensitivity check shows no change.
   - Two final open-ended items were never recorded.
   - Re-grading confirmed correctness for 228 of 228 attempts.
5. **Order imbalance.** Orders were completed 6/4/5/3/4/2 times because balancing restarted after the data loss. No position effects were detected.
6. **Qualitative data.** A single coder (the plan specified two); some comments were translated; some were copy-pasted verbatim between participants.
7. **Confounding in H4 and the support-level outcomes.** Proficiency is an input to the support score, and strong support is assigned to risky suggestions (confounding by indication).
8. **Measurement.** In medium support, the evidence-check answer is scored against the AI's ground truth rather than against the visible evidence (see 06).
9. **UI evaluation.** One evaluator. Accessibility was checked only with automated tools and basic keyboard checks.
10. **Redesign.** Not evaluated with any participants.

## Ethics

- **Consent and anonymity.**
  - Participation was voluntary, consent was given on screen, and participants could stop at any time.
  - IDs are anonymous, and no names or student numbers were collected.
- **Deception and debrief.** Some AI suggestions were deliberately wrong. The instructions told participants the AI may be wrong, and the debrief showed which suggestions were wrong and why.
- **Phase 3 conduct.**
  - Raw data was kept local and read-only.
  - Participant-level files are git-ignored.
  - No test sessions were submitted to production; all UI work used a local server in demo mode.
  - No participant responses were created, imputed or altered. The one exception is the documented restoration of TLX values to their original multiples of 5.
