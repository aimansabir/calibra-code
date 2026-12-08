# 15 Final quality assurance

**Status values:**

| Status | Meaning |
|---|---|
| COMPLETE | Finished. |
| PARTIALLY COMPLETE | Started; the note says what is still missing. |
| BLOCKED | Could not be done in this environment. |
| NOT APPLICABLE | Does not apply to this package. |

| Deliverable | Status | Notes |
|---|---|---|
| Protocol audit (01) | PARTIALLY COMPLETE | Audited against `docs/experimental-plan.md` and the code. The instructor guidelines, IBA template and Phase 1/2 submissions were not available (BLOCKED). |
| Data integrity (02) | COMPLETE | 69 checks (65 pass, 4 flagged and handled); regrade 228/228; hashes recorded |
| Reproducible statistics (03) | COMPLETE | Friedman, Wilcoxon with Holm, W, r, bootstrap CIs, 4 sensitivity analyses; matches the repository's TypeScript analysis |
| Qualitative coding (04) | PARTIALLY COMPLETE | Single coder; the plan specified two. A second coder could code `tables/qualitative_coding.csv` blind to compute agreement. |
| Hypothesis assessment (05) | COMPLETE | H1–H5 verbatim, unchanged |
| Figure library (25 figures) | COMPLETE | SVG, PNG and CSV for each, plus an index; palette validated |
| UI/UX evaluation (06) | COMPLETE | Single evaluator; screenshots from local demo sessions of the participant build |
| Accessibility | PARTIALLY COMPLETE | Automated axe checks plus basic keyboard checks. No screen-reader testing and no WCAG conformance claim. |
| Evidence triangulation (08) | COMPLETE | `tables/evidence_triangulation.csv` |
| Redesign (07) | COMPLETE (implementation) / NOT EVALUATED | Local branch `phase-three-ui-refinement`; typecheck, unit tests (143/143) and build pass; e2e 7/8, where the 1 failure is pre-existing on `main` |
| Before/after and annotated screenshots | COMPLETE | 8 composites, 2 annotated images, 1 wireframe |
| References | PARTIALLY COMPLETE | Crossref and doi.org were blocked. 11 references verified by web search, 2 partially, 5 standard ones unverified. Check the DOIs before 12 Dec. |
| Paper requirements matrix and outline (10, 11) | PARTIALLY COMPLETE | Based on the team's section list; the official guidelines were not available |
| Presentation .pptx and .pdf | COMPLETE | 11 + 5 slides; validator passed; rendered and visually checked |
| Script, speaker notes, backup, demo checklist | COMPLETE | Script about 7:05 at 140 wpm |
| Viva guide (14) | COMPLETE | 43 Q&As, revision sheet, contribution template. Team members must fill in their own contributions. |
| Team names on slides | BLOCKED | Names not provided. Add them on slide 1. |
| Push, merge, deploy | NOT APPLICABLE | Not done; requires your explicit approval |

## Rule compliance check

- **Original data.** Unmodified: the files are read-only and their hashes were recorded.
- **No fabrication or alteration.**
  - Every number comes from scripts run on the data.
  - Screenshots are real captures.
  - Quotes appear exactly as stored.
  - The only change to response values is the documented restoration of TLX to its original multiples of 5. The team reported the modification, and a sensitivity analysis on the values as exported reaches the same conclusion.
- **No added participants.** No participants were added and no values were imputed.
- **Exclusions.** Exclusion rules are as pre-registered; extra analyses are labelled as sensitivity analyses.
- **Hypotheses.** The hypotheses are unchanged. No superiority claim is made beyond H2 and the preference result.
- **No secrets or identifiers.**
  - There are no API keys or tokens in the outputs.
  - The local research key used was a throwaway for the local server only.
  - Participant IDs are pseudonymous, and participant-level files are git-ignored.
- **Production untouched.** Production was not contacted, and no test sessions were submitted to the study.
- **Branches.** No existing branch was overwritten. Local branches `phase-three-analysis` and `phase-three-ui-refinement` were created from `main`. Nothing was pushed.
- **Citations.** Each citation's verification status is marked, and no paper's full text is claimed to have been read.
- **Redesign.** The redesign is labelled "not evaluated with participants" everywhere it appears.
