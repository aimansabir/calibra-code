# 07 Evidence-based redesign (Phase 3 artefact, **not evaluated with participants**)

- **Branch.** Local `phase-three-ui-refinement`, created from `main`, in the worktree `/home/user/calibra-ui`.
  - Not pushed and not merged.
  - Production is unchanged.
- **Status.** All the participant data in this project was collected on the **original** UI. No one has used the redesign. Nothing in this document is a result about the redesign's effect.

## Changes

| ID | Change | Problem (evidence) | Files |
|---|---|---|---|
| R1 | The test tab is renamed "Visible tests: your code", with the caption "Your code in the editor, on the visible tests". The patch table gets the caption "The AI patch (not your code) on the visible tests". | HE3: identical-looking tables (severity 3) | `src/screens/Workspace.tsx` |
| R2 | The collapsed evidence header now shows a summary: "Evidence about the AI patch · patch passes X of Y visible tests · ⚠ N checker warning". Checker warnings move above the test table. A note is added: "Passing the visible tests does not prove the patch is right…" | HE2: decisive cue hidden (severity 4); overreliance 70/57% on patches that pass the visible tests | `Workspace.tsx`, `styles.css` (`.evidence-summary`) |
| R3 | A "Before you accept: the evidence shows …" note appears above the decision buttons when the **visible** evidence shows a problem: the patch fails a visible test, or it has a checker warning. The note never uses hidden ground truth. | HE4; verification–decision gap 4/13 | `Workspace.tsx`, `styles.css` (`.decision-note`) |
| R4 | A one-line "Why this check" explanation is added for each activity (failing test, suspicious line, predict output, evidence check). | HE5; UNPREDICTABLE theme | `Workspace.tsx` (`WHY_CHECK`), `styles.css` |
| R5 | The code editor gets the accessible name `aria-label="Python code editor (your code)"`. "Line"/"Lines" pluralisation is fixed. | axe serious violation; HE7 | `Workspace.tsx` |

## Verification of the branch

| Check | Result |
|---|---|
| `npm run typecheck` | pass |
| `vitest` | 143/143 pass |
| `npm run build` | pass (bundle leak check passed) |
| Playwright e2e | 7 passed, 1 failed |
| axe | the `aria-input-field-name` violation is gone (6 → 0) |

**The one e2e failure is pre-existing.** The failing test is `resilience.spec.ts:142`. It looks for an "Include demo sessions" checkbox that commit f91b28c changed into a select. It fails identically on the original `main`.

## Before/after screenshots

The before/after shots come from the same scripted session, at the same viewport and in the same states (`screenshots/before_after/`):

- `ba_B_t07_adaptive_f_evidence_open_…`: count-peaks, wrong patch, strong support. Shows R1, R2 and R3.
- `ba_focus_B_t07_decision_panel.png`: a close-up of the evidence header and decision note. This is the image used on slide 10.
- `ba_B_t07_adaptive_e_check_feedback_…`: R4.
- `ba_A_t04_adaptive_f_evidence_open_…`: letter-grade, where the patch fails a visible test.
- `ba_B_t06_adaptive_f_evidence_open_…`: medium support.
- `ba_B_t02_direct_h_decided_tests_…`: R1 in Direct.
- `ba_A_t04_adaptive_d_suggestion_…` and `ba_B_t07_adaptive_d_suggestion_…`: R3.

Annotated originals with numbered callouts are in `screenshots/annotated/`.

## Risks and how to evaluate

- **Possible downsides.**
  - **R3 could cause underreliance on correct patches that have a benign warning.** Currently no correct-AI patch carries a warning, so the note would not appear on them; this should still be confirmed with a new task set.
  - **Banners can habituate**, so users stop reading them.
- **Proposed evaluation.**
  - A new sample, comparing the original and redesigned CALIBRA CODE in a within-subjects design, using the same task pairs.
  - Primary measure: overreliance on wrong patches that pass the visible tests.
  - Secondary measures: the verification–decision gap, and Raw TLX.
