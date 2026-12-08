# CALIBRA CODE: Phase 3 research package

This package holds the analysis, evaluation and presentation materials for the CALIBRA CODE study: a within-subjects study with 24 completed participants, 3 conditions and 142 analysed tasks.

## Open these first (for the 9 Dec presentation)

1. `presentation/CALIBRA_CODE_Final_Presentation.pptx`: 11 main slides plus 5 backup slides. A `.pdf` copy sits alongside it.
2. `presentation/presentation_script.md`: the spoken script, about 7 min, with timings.
3. `14_viva_preparation.md`: a one-page revision sheet and 43 Q&As.
4. `05_hypothesis_assessment.md`: the verdicts for H1–H5.
5. `presentation/demo_checklist.md`: an offline fallback if the demo fails.

## Headline results

- **H2 supported.** Raw TLX was 7.7 points lower in CALIBRA CODE than in Always Verify (95% CI [−12.0, −3.8], Holm p = .003). This is robust across all sensitivity analyses.
- **H1 and H3 not supported.** Overreliance, appropriate reliance and final correctness did not differ between conditions.
- **H4 supported descriptively.** **H5 inconclusive.**
- **Verification–decision gap.** A correct check led to the right decision in only 4 of 13 wrong-AI CALIBRA tasks.
- **Preference.** 13 of 24 participants preferred CALIBRA CODE overall.

## Contents

| File | What |
|---|---|
| 01_protocol_audit.md | Plan vs implementation vs execution; deviations |
| 02_data_integrity_report.md | Sources, hashes, 69 checks, regrade 228/228, TLX restoration, disclosures |
| 03_statistical_analysis.md | Methods, primary results, sensitivity, reproduction commands |
| 04_qualitative_analysis.md | Codebook, themes, quotes, caveats |
| 05_hypothesis_assessment.md | H1–H5 verdicts (hypotheses verbatim) |
| 06_ui_ux_evaluation.md | Heuristics, cognitive walkthrough, interaction comparison, accessibility |
| 07_redesign.md | R1–R5 on branch `phase-three-ui-refinement` (**not evaluated with participants**) |
| 08_evidence_triangulation.md | Claims checked against 4 evidence sources |
| 09_figure_guide.md | Which figure to use where |
| 10_paper_requirements_matrix.md, 11_paper_outline.md | Paper planning (due 12 Dec) |
| 12_limitations_and_ethics.md | Limitations and ethics |
| 13_presentation_guide.md | Deck structure and how to rebuild it |
| 14_viva_preparation.md | Viva Q&A |
| 15_final_quality_assurance.md | Status of every deliverable |
| verified_references.md, references.bib | References with verification status |
| tables/ | All result tables (CSV) |
| figures/ | 25 figures (SVG, PNG and data CSV) plus FIGURE_INDEX.md |
| screenshots/ | original (138 + INDEX.json), redesigned (93), before_after, annotated |
| wireframes/ | Low-fidelity wireframe of the redesigned decision panel |
| scripts/ | Every script used; see 03 for the run order |

## Data handling

- **Raw data stays outside the repository.** It lives in `/home/user/research_input/` (read-only).
- **Participant-level outputs are git-ignored.** See `.gitignore` in this folder.
- **No production contact.** Nothing was sent to the production deployment. All UI work used a local server in demo mode.
