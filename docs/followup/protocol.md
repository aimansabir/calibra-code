# Follow-up study protocol: does the V2 redesign reduce interaction fatigue without weakening verification?

Formative, comparative usability evaluation. Planned n = 6 genuine participants. Within-subjects, counterbalanced. Protocol version for this follow-up: **F1.0** (the original experiment's protocol is unchanged).

## 1. Why this study exists

After the original experiment, the research team reported informal, verbal feedback from students who used CALIBRA CODE: the forms felt excessively long, the process repetitive and boring, students lost track of their progress, too much information appeared at once, the interface felt overwhelming, students repeated similar interactions and questionnaires, some became disengaged and just wanted to finish, and it felt more like an academic form than a coding tool. These are observations relayed by the team, not recorded interviews; we do not quote individuals or count them.

V2 is a redesign aimed at those problems. This study asks whether it helps.

## 2. Research question

> Can a streamlined interface reduce interaction fatigue and improve usability while preserving meaningful verification of AI-generated code?

- **RQ1.** Does V2 reduce perceived mental effort and repetitiveness?
- **RQ2.** Does V2 improve progress awareness, engagement, next-action clarity and evidence discoverability?
- **RQ3.** How does V2 affect appropriate reliance and final code correctness?

This is a small formative evaluation. It is **not** a replacement for, or extension of, the original controlled experiment. The original hypotheses (H1–H4), data, results, tasks, AI suggestions, adaptive rules, reliance classification and grading are unchanged.

## 3. What is compared and what is not

| | V1 (baseline) | V2 (redesign) |
|---|---|---|
| Workspace | **Original participant-tested workspace, restored from `main`** (`src/screens/Workspace.tsx` and `src/styles.css` are byte-identical to `main`). Three columns: task, editor, diagnosis/AI/evidence/decision. | Two areas: task + large editor, one guided assistant column |
| Onboarding page | Original "How the tasks work" page (one sentence adjusted to describe this session accurately) | One-screen 4-step card |
| Progress | Original top bar: step label "Part n of 2 · Task n of 2" + progress bar | "Task n of 4" + segment bar + per-task stages (Diagnose → Suggestion → Check → Decide → Submit) |
| Next action | Several buttons compete | One primary button in a fixed footer, with a one-line hint |
| Evidence | Collapsible panel below the suggestion; opened automatically at medium/strong support, closed at low support | Summary (tests passed, code checker) always visible next to the decision; full table one click away (dialog) |
| Check | Card above the evidence | Card that states why it is asked; collapses to the answer + feedback when done |
| Decision | Accept / Edit / Reject buttons | Accept / Edit / Reject cards, identical styling, none preselected, no nudging text |
| Questionnaires inside a version | 4 ratings after **each** task (original workflow) | none |

**Shared by both (not part of the comparison):** welcome/consent/setup, the proficiency quiz, the per-version comparative questionnaire, the final comparison and the debrief all use the same V2 visual style for everyone. Improvements to onboarding/setup are general product improvements and were **not** experimentally evaluated, because both versions share them.

**Held constant:** server-side adaptive mechanism (same code decides support level, check activity, patch withholding and evidence), AI suggestions, tasks, hidden tests, grader, reliance classification, event logging.

Because layout and in-version questionnaire workflow change together, the comparison evaluates **the redesigned experience as a whole**. It cannot attribute a difference to a single change.

### Baseline note

The `phase-four-v2` branch had briefly carried five Phase 3 refinements inside the V1 workspace (test-table captions, an evidence summary in the evidence heading, a "before you accept" decision note, "why this check" lines, and an editor aria-label). These have been removed from V1 so that V1 is the interface participants actually used in the original study. They live on only in V2's design. An automated test (`e2e/ux.spec.ts`) asserts their absence from V1.

## 4. Design

- Each participant completes four debugging tasks: **two in V1 and two in V2**, all under the adaptive (CALIBRA) condition.
- **Interface order** is counterbalanced: order 1 = V1 → V2, order 2 = V2 → V1, three participants each. The server assigns the least-used order automatically when a participant registers (ties go to order 1; demo sessions are ignored). The researcher may pin an order with `?order=1` / `?order=2`. Participants never choose.
- **Task sets** are fixed by position: set X (`average-positive`, `letter-grade`) is always first, set Y (`sum-to-n`, `second-largest`) always second. With the interface order counterbalanced, each version meets each set equally often across a balanced sample.

| Set | Task | Difficulty | AI suggestion | What the visible evidence shows |
|---|---|---|---|---|
| X | average-positive | 2 (medium) | correct | passes all visible tests, no checker warning |
| X | letter-grade | 1 (easy) | **incorrect** | **fails a visible test** (2 of 3 pass) → always strong support with a "failing test" check and the patch withheld until answered |
| Y | sum-to-n | 1 (easy) | correct | passes all visible tests, no checker warning |
| Y | second-largest | 2 (medium) | **incorrect** | **passes every visible test but the code checker flags a line** → medium or strong support depending on proficiency and diagnosis |

**Known imbalance (report it):** both sets have one easy and one medium task and one correct and one incorrect suggestion, but the incorrect suggestion is on the easy task in X and on the medium task in Y, and its evidence differs in kind (a visible failure is easier to spot than a checker warning on a patch that passes the tests). The six original study tasks allow no better split. Counterbalancing spreads this over both versions; results are also reported by task set and order.

- **Adaptive carryover reset (follow-up only).** The adaptive score includes `recentUncritical` (+2 when the previous AI suggestion was accepted without running tests, opening evidence or a check). In the follow-up study only, this history is **reset at the interface boundary**: the first task in the second version never inherits behaviour from the other version, while history within a version works exactly as before. The original study's behaviour is unchanged (the filter applies only when a step carries an interface label). Regression tests: `tests/uxPlan.test.ts`, `e2e/ux.spec.ts`.
- Recruitment is voluntary. Setup records whether the participant used CALIBRA CODE before (no / yes / not sure).

## 5. Questionnaires (reduced to limit fatigue)

**After each version (identical after V1 and V2), 18 required items + 1 optional:**

1. Three objective probes
   - Progress information: "Based on the progress display in this session, how many coding tasks remain after this questionnaire?" (0–4 / I don't know)
   - Evidence comprehension: "In the last task you did, what did the visible evidence show about the AI's suggested fix?"
   - Test ownership: "In this version, which code did each set of visible test results check?"
2. Five targeted items, 1–7 (strongly disagree – strongly agree): mental effort; unnecessary repetitiveness; engagement; progress and next-action clarity; ease of finding evidence.
3. The standard 10-item SUS, 1–5, item wording identical to the original study, standard scoring.
4. Optional comment.

**V1 keeps its original 4-rating questionnaire after each task** (it is part of the V1 experience). V2 has no questionnaire between tasks.

**Final comparison (3 required + 1 optional):** which version did you prefer overall / made it easier to evaluate AI suggestions / felt less tiring — each with "First version", "Second version" or "No preference / neutral" — and "Why? (optional)". Versions are only ever called first/second. The server stores which interface each answer refers to (`*_ui` = v1, v2 or neutral).

## 6. Measurement definitions

All times are server clock unless stated. Browser timestamps are converted with the offset between the browser clock and the server clock at submission, clamped to the task window, and dropped (never reported as negative) if invalid.

| Measure | Definition |
|---|---|
| Whole workflow time (per version) | From the start of the version's onboarding page to the moment its comparative questionnaire opens (server `step_start` events). Includes onboarding, tasks and V1's per-task questionnaires. |
| Debugging time | Sum over the version's two tasks of task open → submit. |
| In-version questionnaire time | V1: sum of the two per-task questionnaires (open → submit). V2: 0 by design. |
| Comparative questionnaire time | Open → submit of the identical per-version questionnaire. Reported separately, never added to workflow time. |
| Time to first AI decision (approximate) | Task open → **first** valid Accept/Edit/Reject in the decision history (`firstDecisionMs`). The click time is a browser timestamp converted to the server clock, so it is approximate (network delay, clock drift); use for rough comparison only. |
| Time to final AI decision (approximate) | Task open → **last** valid decision (`finalDecisionMs`), same caveat. (The legacy field `decisionAt` keeps its original meaning, the last decision, and is not used for "first decision".) |
| Required verification activities | Tasks where the adaptive mechanism required a check (`support.activity ≠ none`). |
| Verification correctness | Original scoring, unchanged. Strong-support checks (failing test, suspicious line, prediction) are scored against their answer key. The **medium-support evidence check** ("supports / contradicts / mixed") is scored against the **hidden correctness of the AI suggestion**: "supports" is correct for a correct fix and "contradicts" for an incorrect one, even when the visible evidence alone looks clean (e.g. second-largest passes every visible test). This differs from the evidence-comprehension probe below, which is scored against the visible evidence only. |
| Evidence visible without action | V2: always. V1: when support was above low (panel opened automatically). |
| Evidence-detail openings | V1: user opening the evidence panel; V2: opening the details dialog. **Not** a measure of how much evidence was inspected: fewer openings in V2 are expected because the summary is already shown. |
| Interactions | `ui_press` events by category: `control` (an enabled control), `disabled_attempt` (pressing a disabled control), `non_interactive_click` (text, code, empty space — often deliberate reading or selecting). `ui_key` events: navigation keys and shortcuts only; typed characters and field contents are never logged. |
| Potential friction | disabled attempts + non-interactive clicks. **Supporting evidence only**, never interpreted as confusion on its own. |
| Help requests, confusion (observer) | From the observer sheet (definitions in `moderation_kit.md`). Missing for unobserved sessions — never counted as zero. |
| Appropriate / over- / underreliance | Original classification, unchanged (`src/study/reliance.ts`). |
| Final code correctness | Passed all visible and hidden tests. |
| SUS | Recalculated from item responses in the analysis and checked against the stored score. |
| Progress information found | Probe answer equals the true number of remaining tasks. The questionnaire screen shows the same session progress bar after both versions, so this measures **progress-information discoverability** (finding and reading it), not memory. Scored identically for everyone. |
| Evidence comprehension | Probe answer equals what the **visible** evidence showed for the version's last task (set X: failed a visible test; set Y: passed visible tests but the checker flagged a line) — not hidden correctness. Because the evidence type differs by set, it is read together with the by-set table. |
| Evidence discoverability | The 1–7 "easy to find the evidence" rating. Kept separate from comprehension. |
| Test ownership | Probe answer correctly says tests under the editor checked the participant's code and tests in the suggestion's evidence checked the AI fix. |

## 7. Procedure (about 20–30 minutes)

1. **Before.** Start the follow-up server (`docs/followup/running_the_study.md`). It uses its own data folder (`ux-data`), its own port, `STUDY_MODE=ux` (it refuses original-study registrations), and never touches the original data or the production service. Use a fresh browser profile or private window per participant. Practise once with `?demo=1` (marked demo, excluded from analysis).
2. **Consent.** Welcome screen: voluntary, can stop any time, no grade impact, anonymous ID, team + supervisor access only.
3. **Instruction (read aloud, moderated sessions):** the script in `moderation_kit.md`.
4. Setup → quiz → first version (onboarding, 2 tasks) → questionnaire → second version → questionnaire → final comparison → debrief.
5. **After.** Two-minute interview (`moderation_kit.md`). Back up the data (`scripts\ux-backup.ps1`).
6. **Analysis.** `python analysis/ux_followup.py ux-data ux-results docs\followup\observer.csv`

Remote, unmoderated sessions are allowed; their observer fields stay empty (missing, not zero) and are reported as unobserved.

## 8. Exclusions (fixed before data collection)

- Demo sessions (`?demo=1`).
- Sessions that do not reach the debrief (listed in the participant-flow report).
- Individual tasks the researcher records as disrupted by a technical problem on the dashboard ("Record issue" → exclude), decided **before** looking at outcomes. Every exclusion is listed in `ux_exclusions.csv`.
- **Comparable denominators.** Totals and counts assume two valid tasks per version (workflow and debugging time, in-version questionnaire time, reliance counts, final-correct count, verification and evidence counts, interactions). If an exclusion leaves a version with fewer than two valid tasks, those measures are marked **missing** for that version and the participant's pair is left out of those comparisons (the reported n drops). Questionnaire measures and per-task means/ratios (decision times, verification accuracy) are kept.

No other exclusions. Implausible values are flagged in `ux_validation.json`, not silently dropped.

## 9. Reporting rules

- Report n, medians, each participant's own V2−V1 difference and direction ("4 of 6 lower effort in V2"), preference counts including neutral, and the per-participant plots.
- No significance claims from six people. Report improvements and regressions the same way.
- Report by task set and by interface order where it matters (evidence comprehension, reliance).
- Separate onboarding improvements (shared, not compared) from what was compared.
- Keep follow-up results apart from the original study's results.

## 10. Data handling

- Follow-up data live only in `ux-data/` on the researcher laptop (or the export of a hosted copy) and in `backups/`. All are gitignored; the repository is public and must never contain responses, exports, observer sheets, results, `.env*` files or keys.
- The research key is in `.env.ux` on the researcher laptop only; it is sent as an `Authorization` header by the dashboard and never appears in a URL or the client bundle.
- Back up after every participant.

## 11. Limitations to state

- Small, convenience, voluntary sample; formative, not confirmatory. Some participants may have used CALIBRA CODE before (recorded).
- Layout and in-version questionnaire workflow change together (whole-experience comparison); V1 workflow time includes per-task questionnaires by design, so debugging time is reported separately.
- Task sets are not perfectly matched (see Design); task set is confounded with position (always X first).
- Shared screens (setup, quiz, questionnaires, debrief) use the V2 visual style for both versions.
- The progress probe can be answered from the visible progress bar (a discoverability measure).
- Participants may guess which version is newer (versions are called first/second only); the moderator knows which is the redesign (no observer blinding).
- Interaction logging cannot tell deliberate clicks from confused ones; it is supporting evidence only.
- Hosting on a laptop depends on it staying on and connected; see `running_the_study.md`.
