# 06 UI/UX evaluation of the running application

## Scope and method

- **What was evaluated.**
  - The build participants used: branch `main`, run locally with `npm start` on a local data directory.
  - No contact was made with the production Render deployment.
  - Demo mode (`?demo=1`) was used throughout, so nothing was submitted to the study.
- **Scripted sessions.** `scripts/ui/capture.cjs`, Playwright with Chromium.
  - **Session A:** order 2, experienced.
  - **Session B:** order 1, beginner.
  - **Session C:** order 3, experienced, at a mobile viewport of 390 × 844.
  - **R:** the researcher dashboard.
- **Captures.** Viewport 1440 × 900, full-page screenshots. This gives 138 screenshots in `screenshots/original/`, with an index in `screenshots/original/INDEX.json`.
- **Evaluator.** A single evaluator applied the methods below. There was no independent second evaluator, so treat severities as one expert's judgement.
- **Methods.**
  - Nielsen's 10 heuristics, with severity rated 0–4 (Nielsen 1994).
  - A cognitive walkthrough of the decision step.
  - A comparison of interactions across conditions.
  - An automated accessibility scan with axe-core, plus manual keyboard checks.
  - Triangulation with the behavioural and qualitative data (`08_evidence_triangulation.md`).

## Key findings

| # | Finding | Heuristic | Severity | Evidence |
|---|---|---|---|---|
| HE2 | On wrong patches that **pass all visible tests** (second-largest, count-peaks), the only visible cue is a single checker warning. It sits at the bottom of the "Evidence about this suggestion" panel, which is collapsed by default and below the fold at 1440 × 900. | Visibility of system status | **4** | `annotated/ann_B_t07_…`; overreliance 70% / 57% on these tasks vs 50% on letter-grade, whose patch fails a visible test |
| HE3 | Two "Visible tests" tables look identical but test different code: the participant's editor, and the AI patch. Neither label says which. | Match with real world; consistency | 3 | `B_t02_direct_h_…`; comment: "the tests I ran didn't show it" |
| HE4 | The check feedback explains the flaw ("Not quite… heights[i − 1] reads the last element"), but nothing links it to Accept / Edit / Reject, which carry equal visual weight. | Error prevention | 3 | `B_t07_adaptive_e_…`; 4/13 gap |
| HE5 | The adaptive behaviour (number of steps, withholding the patch) changes between tasks with no explanation. | Help; visibility | 2 | 4 participants: "not sure why one task had more steps", "the hidden fix thing was weird" |
| HE6 | Changing an accepted patch silently switches the decision to Edit. | Visibility; user control | 2 | code review |
| HE9 | Under strong support, the decision and submit controls fall below the fold. | Visibility | 2 | `B_t07_adaptive_d_…` |
| HE8 | There is no responsive layout. At 390 px the page is about 1030 px wide and scrolls horizontally. | Flexibility | 2 | `C_mobile_*` (out of scope for a laptop lab study) |
| HE11 | The evidence-option wording (supports / contradicts / mixed) felt vague, and one participant reported a line-number mismatch. | Match with real world | 2 | CLARITY theme |
| HE7 | The AI diagnosis card says "Lines 5" for a single line. | Consistency | 1 | screenshot |

**Strengths (severity 0):**

- **System status.** "Python ready", "All progress saved", the time the draft was saved, and a progress bar.
- **Diagnosis-first constraint.** The task cannot proceed until the participant writes one, and a diagnosis that is too short gets a specific error message.
- **Safety.** Replace and submit both ask for confirmation.
- **Shortcuts.** Keyboard shortcuts are documented under the editor.
- **Neutral labels.** The interface shows only Part 1, Part 2 and Part 3, never the condition names.

The full register is in `tables/heuristic_evaluation.csv` and `tables/usability_issue_register.csv`.

## Cognitive walkthrough: deciding on a wrong patch that passes the visible tests (count-peaks, beginner, strong support)

| Step | Will the user try the right action? | Will they notice it is available? | Will they connect action and goal? | Feedback adequate? |
|---|---|---|---|---|
| 1 Write diagnosis, Get suggestion | Yes (enforced) | Yes | Yes | Yes |
| 2 Answer suspicious-line check | Yes (enforced) | Yes | Partly; the purpose is unexplained | Yes ("Not quite…" explains the flaw) |
| 3 Run tests to check the patch | Maybe | Yes | **No**: the tests panel runs the participant's code; the patch's own results are in the collapsed evidence panel | **Misleading**: an all-pass on the patch reads as "patch is right" |
| 4 Open evidence | **Unlikely**: collapsed, with a generic label | Below the fold | – | The warning appears at the bottom only |
| 5 Choose Accept / Edit / Reject | Yes | Yes | **No link** from steps 2 and 4 | None until after submission |

**Breakdowns at steps 3–5** match the behavioural gap: on wrong-AI tasks where the check was answered correctly, only 4 of 13 ended appropriately.

## Comparing interactions across conditions

Data from `tables/interface_comparison.csv` and `logs/axe/original_interaction_counts.json`.

**Minimum actions in the scripted path:**

| Condition | Minimum actions | Path |
|---|---|---|
| Direct | 7 | run tests → diagnosis → line → Get AI → decision → Submit → confirm |
| Always | 9 | Direct path + check answer + Submit answer |
| CALIBRA, low support | 7 | same as Direct |
| CALIBRA, medium or strong support | 9 | same as Always |

**Outcomes:**

- In the study, 12 of 47 CALIBRA tasks needed no required check.
- This is consistent with the lower TLX compared with Always Verify.
- The mean time was nevertheless the same as Always Verify.

## Accessibility

Accessibility was checked in two ways:

- **Automated.** axe-core 4.x, injected into each screen. Results are in `logs/axe/`.
- **Manual.** Keyboard-only checks.

This is **not** a WCAG conformance claim; automated tools detect only a subset of issues.

| Rule | Impact | Where | Original | Redesign branch |
|---|---|---|---|---|
| aria-input-field-name (`.cm-content`, the code editor has no accessible name) | serious | workspace | 6 screens | **0** (R5) |
| scrollable-region-focusable (`.cm-scroller`) | serious | workspace | 4 | 4 (open) |
| region (content outside landmarks) | moderate | all | 20 | 16 |
| landmark-one-main | moderate | setup, researcher | 4 | 2 |

**Manual keyboard checks:**

- All controls are reachable with Tab.
- The editor documents how to leave it with the keyboard (Esc, then Tab).
- The focus ring is visible on buttons.
- **Colour.** Pass and fail are shown with an icon and text, not colour alone. The condition colours are used only in the analysis figures.

## Measurement-validity note

In medium support, the evidence question's "correct" answer is defined by whether the AI is correct, not by what the *visible* evidence shows. For example, on a wrong patch that passes all visible tests, "the evidence supports the suggestion" is scored as incorrect. As a result, `verificationCorrect` partly measures knowledge of the ground truth rather than reading of the evidence. We report this as a limitation. The redesign (R3) deliberately uses only the visible evidence.
