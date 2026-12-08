# 11 Paper outline (due 12 Dec)

**Working title:** *Asking for Verification Only When It Looks Risky: An Adaptive Interface for AI-Assisted Debugging*

## Abstract (draft, about 150 words)
AI coding assistants are often wrong, and students frequently accept their suggestions without checking. Forcing a check on every suggestion reduces overreliance, but it adds effort. We built CALIBRA CODE, a Python debugging workspace that uses transparent rules to ask for verification only when a suggestion looks risky. We compared it with an interface that shows the AI suggestion directly and one that always requires verification, in a within-subjects study with 24 students (6 counterbalanced orders, 142 tasks). CALIBRA CODE lowered Raw NASA-TLX workload relative to always verifying (−7.7 points, 95% CI [−12.0, −3.8], Holm p = .003), and 13 of 24 students preferred it overall. However, overreliance on wrong suggestions (65% vs 61% for direct display), appropriate reliance and final correctness did not differ. Logs and a UI evaluation point to a gap between verification and decision: correct checks rarely changed decisions. We propose design changes that link evidence to the decision.

## Sections → sources
1. **Introduction.** Problem, RQ, contributions (system, study, evaluation, redesign).
2. **Related work.** See `10_paper_requirements_matrix.md`.
3. **CALIBRA CODE.**
   - Workspace.
   - Conditions.
   - Adaptive rules: fig00 and the rule table.
4. **Method.**
   - Design, tasks (table), participants (fig01, fig02), counterbalancing (fig03).
   - Measures.
   - Analysis (03).
5. **Results.**
   - 5.1 Reliance and correctness: fig04, fig05, fig07, fig08 (H1, H3).
   - 5.2 Workload and usability: fig12, fig13, fig10 (H2).
   - 5.3 Time: fig09.
   - 5.4 Adaptive support: fig16_17, fig18 (H4).
   - 5.5 Verification behaviour and the gap: fig19.
   - 5.6 Preferences and comments: fig20, fig21.
   - 5.7 Transfer: fig22 (H5).
   - 5.8 Sensitivity.
6. **UI/UX evaluation.** 06; one annotated screenshot.
7. **Redesign proposal.** 07; one before/after figure; explicitly unvalidated.
8. **Discussion.**
   - Workload gains without reliance gains.
   - The verification–decision gap, compared with Buçinca (forcing helps) and Bansal (explanations increase acceptance).
   - Implications for design.
9. **Limitations.** See 01 and 02.
10. **Conclusion.**

## Figures to include (about 8)
fig00, fig01, fig05, fig12, fig16_17, fig19, fig20, and the before/after composite. The rest go in an appendix.

## Wording rules
- "No evidence of a difference", never "no difference".
- Never say "CALIBRA reduced overreliance" or "CALIBRA is better".
- Always attach "not evaluated with participants" to the redesign.
- Report exact p values, effect sizes and CIs.
