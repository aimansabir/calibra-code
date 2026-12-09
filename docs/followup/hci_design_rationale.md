# CALIBRA CODE V2: HCI design rationale and evaluation plan

Status: **implemented and tested with scripted demo sessions; not yet validated with participants.** Nothing below claims that V2 improves the experience — that is what the follow-up study (`protocol.md`) is for.

Screenshots are authentic captures of the running application (`e2e/capture.spec.ts`), in `screenshots/`, named `<screen>_<width>x<height>.png`. Pairs marked *same task* show V1 and V2 on the **same task and support level at the same viewport**.

## 1. Source of the requirements

Informal verbal feedback relayed by the research team after the original study (no transcripts, counts or quotations exist, and none are implied):

| # | Reported problem |
|---|---|
| F1 | The forms were excessively long. |
| F2 | The overall process was repetitive and boring. |
| F3 | Students lost track of their progress midway. |
| F4 | Too much information appeared simultaneously. |
| F5 | The interface felt overwhelming. |
| F6 | Students repeatedly went through similar interactions and questionnaires. |
| F7 | Some students became disengaged and simply wanted to finish. |
| F8 | It felt more like completing an academic form than using a coding application. |

## 2. Feedback-to-design traceability matrix

| Feedback | Usability problem | HCI principle | Design requirement | Implemented solution (V2) | Evaluation metric | Screenshot |
|---|---|---|---|---|---|---|
| F1, F6 | Questionnaire after every task (4 ratings × 2 tasks) on top of per-part questionnaires | Minimise user effort; interaction cost | No questionnaire inside the task flow; one short, identical questionnaire per version | V2 has no per-task questionnaire. Comparative questionnaire cut from 19 to 18 required items (5 targeted items instead of 7; SUS kept complete) and laid out as a compact matrix with anchors once per section | Workflow time; in-version questionnaire time; repetitiveness (1–7) | `v1_03_post_task_questions` vs (none in V2); `shared_05_version_questionnaire` |
| F3 | Progress shown as an unlabeled bar over all steps | Visibility of system status | Always show where the participant is in the session **and** in the task | Header: "Task n of 4 · k done" + segment bar; per-task stage indicator Diagnose → Suggestion → Check → Decide → Submit with `aria-current`; "Task n of 4" tag on the task card | Progress information probe; progress/next-action rating | `v2_10_task1_same_as_v1_a_diagnose` vs `v1_02_task1_a_diagnose` |
| F4, F5 | Three dense columns; task text, examples, constraints, diagnosis, AI, check, evidence and decision all visible at once | Progressive disclosure; cognitive load; minimalist design | Show what the current stage needs; details on demand | Task objective visible, details collapsed; one assistant column that reveals sections as the stage advances; evidence summary always visible, full table in a dialog; completed check collapses to the answer + feedback | Mental effort (1–7); SUS; evidence discoverability | `v2_10_…_c_evidence_decision` vs `v1_02_…_c_evidence_decision`; `v2_10_…_d_evidence_details` |
| F5, F7 | Several buttons compete; unclear next action | Recognition rather than recall; clear affordances | One primary action at a time | Fixed footer with the single primary button for the current stage and a one-line hint (e.g. "Answer the quick check to unlock your decision.") | Progress/next-action rating; confusion & help requests (observer); disabled-control attempts | `v2_11_…_b_check` |
| F4 | Evidence below the fold; users must remember to open it | Visibility; recognition rather than recall | Evidence summary next to the decision | "Evidence" card with tests-passed chip, per-test pass/fail rows and code-checker line directly above the decision; "Inspect details →" for the full table | Evidence discoverability (rating) vs evidence comprehension (probe) | `v2_11_…_c_evidence_decision` vs `v1_04_…_c_evidence_decision` |
| F4 | Two test tables (own code vs AI patch) easily confused | Match between system and real world; consistency | Make ownership of each test result explicit | Under the editor: "Your code · n of 3 visible tests pass"; in the assistant: "Evidence" for the AI fix; dialog titled "Visible Test Results (AI Fix)" | Test-ownership probe | `v2_10_…_d_evidence_details` |
| F7 | Unexplained checks feel like busywork | Help users understand system behaviour (transparency) | Say why a check is required | "Why this check: …" line naming the trigger (failing test, checker warning, risk) | Verification correctness; repetitiveness rating; observer repetitive signs | `v2_11_…_b_check` |
| F8 | Looks like a form | Aesthetic and minimalist design; domain match | Look and behave like a code tool | Dark editor as the largest element, file bar with Run / Run tests, keyboard shortcuts shown, monospaced test rows, product-style cards | SUS; engagement rating | `v2_10_…_a_diagnose_1920x1080` |
| F2, F7 | Uncertain whether work is saved; fear of losing progress | Visibility of system status; error recovery | Clear save confirmation and recovery | "Saved" status in header; "Draft saved in this browser at hh:mm" under the editor; "Draft restored" after reload; task-complete toast; offline notice with retry | Technical issues (observer); reload tests (automated) | `v2_03_task_saved_confirmation` |
| — (research integrity) | Interface could steer decisions | Neutral choice architecture | Accept, Edit, Reject equally presented | Identical cards and icon styles, none preselected, no "before you accept" nudge; status chip states only what the evidence shows | Appropriate / over- / underreliance | `v2_10_…_e_ready_to_submit` |
| — (accessibility) | Keyboard and screen-reader barriers | Accessibility (WCAG 2.1 AA as a target) | Operable without a mouse; announced state changes | Focus moves to each new screen's heading; evidence dialog traps focus, closes with Esc, restores focus; stage changes announced (`role=status`); labelled inputs; scrollable regions focusable; contrast fixed | axe scan; keyboard e2e tests | `accessibility-scan.json` |

## 3. Nielsen's ten heuristics

| Heuristic | V1 (baseline) | V2 |
|---|---|---|
| 1. Visibility of system status | Step label + unlabeled bar; "All progress saved" | Task n of 4 + segments; per-task stage; Python/save status; draft-saved time; task-complete toast; offline notice |
| 2. Match with the real world | Academic wording ("Part 2 of 3") | Code-tool conventions: `main.py` tab, Run / Run tests, "Your code" vs "Evidence" |
| 3. User control and freedom | Reset code; decisions changeable before submit | Same, plus confirm before replacing edited code; dialog closes with Esc/backdrop; nothing irreversible before "Submit final code" confirmation |
| 4. Consistency and standards | Mixed button styles | One primary button style, one card style, identical decision cards, same questionnaire control everywhere |
| 5. Error prevention | Decision disabled until check done | Same rules (server-enforced), plus disabled primary button with a hint saying exactly what is missing; confirmation before submit and before overwriting edits |
| 6. Recognition rather than recall | Evidence collapsed at low support | Evidence summary always visible beside the decision; "You said / AI says" comparison; check line shown in code |
| 7. Flexibility and efficiency | Ctrl+Enter / Ctrl+Shift+Enter | Same shortcuts, now shown under the editor; keyboard-operable stages and dialog |
| 8. Aesthetic and minimalist design | All information at once | Progressive disclosure; details on demand; one column per concern |
| 9. Help users recognise, diagnose and recover from errors | Error text near buttons | Plain-language errors, "Retry Python", offline notice with "Try again", draft restore after reload, stale-step recovery |
| 10. Help and documentation | One instruction page | Four-step onboarding card; "Why this check"; one-line next-step hint at every stage |

## 4. User journeys

Original (V1) — one version in the follow-up:

```
Setup → Quiz → How the tasks work → Task 1 → 4 questions → Task 2 → 4 questions → Version questionnaire
Task:  read 3 columns → write diagnosis → Get AI suggestion → (check) → find evidence panel → choose → Submit → confirm
```

Redesigned (V2):

```
Setup → Quiz → 4-step card → Task 1 → Task 2 → Version questionnaire
Task:  Diagnose ▸ Suggestion ▸ (Check) ▸ Decide ▸ Submit   — one primary button per stage, evidence beside the decision
```

Removed for V2: 2 questionnaire screens per version (8 ratings), the need to locate and open the evidence panel, and competing buttons. Kept: diagnosis-first, every adaptive check, patch withholding, confirmation before submit.

## 5. Low-fidelity wireframes

V1 workspace (original):

```
┌ top bar: CALIBRA CODE  Part 1 of 2 · Task 1 of 2  [=====-----]           Python ready · Saved ┐
├───────────────┬──────────────────────────────┬────────────────────────────────────────────┤
│ Task title    │ main.py [Run][Run tests][Reset]│ 1. Your diagnosis  [textarea][line ▾]     │
│ OBJECTIVE     │ ┌──────── editor ───────────┐ │ [Get AI suggestion]                       │
│ EXPECTED      │ │                            │ │ 2. AI suggestion  You | AI   diff         │
│ EXAMPLES      │ └────────────────────────────┘ │ Quick check (radios) [Submit answer]      │
│ CONSTRAINTS   │ [Visible tests | Console]      │ ▸ Evidence about this suggestion          │
│               │ table                          │ 3. Your decision [Accept][Edit][Reject]   │
│               │                                │ [Submit final code]                       │
└───────────────┴──────────────────────────────┴────────────────────────────────────────────┘
```

V2 workspace (redesign):

```
┌ </> CALIBRA CODE        Task 1 of 4 · 0 done ▰▱▱▱          ● Python ready  Saved  ID ┐
├──────────────────────────────────────────────┬──────────────────────────────────────┤
│ </> Task title                   [Task 1 of 4]│ AI assistant           [status chip] │
│ objective (one line)  ▸ Expected & examples   │ Diagnose ▸ Suggestion ▸ Check ▸ …    │
│ ┌ main.py            [▶ Run][✓ Run tests][Reset]│ ┌ current stage card (highlighted) ┐ │
│ │                                            │ │ │ … earlier cards collapsed/quiet  │ │
│ │        large dark editor                   │ │ │ Evidence: ✓ 3/3 · checker line   │ │
│ │                                            │ │ │ Your decision: Accept/Edit/Reject│ │
│ ├ Your code · 2 of 3 visible tests pass      │ │ └─────────────────────────────────┘ │
│ └ shortcuts · draft saved 12:55              │ [   one primary next action   ]     │
│                                              │  one-line hint                      │
└──────────────────────────────────────────────┴──────────────────────────────────────┘
```

## 6. Before / after at identical viewports

| Stage | V1 | V2 | Viewports |
|---|---|---|---|
| Diagnose (same task) | `v1_02_task1_a_diagnose` | `v2_10_task1_same_as_v1_a_diagnose` | 1366×768, 1440×900, 1920×1080, 390×844 |
| Check (same task, medium support) | `v1_02_task1_b_check` | `v2_10_task1_same_as_v1_b_check` | 1366×768, 1440×900 |
| Evidence + decision (same task) | `v1_02_task1_c_evidence_decision`, `…_d_decision_scrolled` | `v2_10_task1_same_as_v1_c_evidence_decision` | 1366×768, 1440×900 |
| Strong support, patch withheld (same task) | `v1_04_task2_b_check` | `v2_11_task2_same_as_v1_b_check` | 1366×768, 1440×900 |
| Onboarding | `v1_01_instructions` | `v2_01_intro` | 1366×768, 1440×900 |
| In-version questions | `v1_03_post_task_questions` | none (by design) | 1366×768, 1440×900 |
| Landing (not compared; shared in the follow-up) | `v1_00_original_setup` | `v2_00_welcome_setup` | all |

## 7. Cognitive walkthrough (V2, task with strong support)

Persona: second-year student, some Python, uses AI tools weekly. Goal: fix `letter_grade`, decide about the AI fix.

| Step | Will they try the right action? | Will they see the control? | Will they link control and goal? | Will they see progress? | Issues / mitigation |
|---|---|---|---|---|---|
| 1. Read the task | Yes — objective is the first text | Yes | Yes | Task 2 of 4 in header and card | Examples collapsed: may be missed → summary label "Expected behaviour and examples" |
| 2. Run tests | Likely | Yes, in the editor bar | Yes | Result chip "2 of 3 visible tests pass" | — |
| 3. Write diagnosis | Yes — the only highlighted card, primary button disabled with hint | Yes | Yes | Stage "Diagnose" current | Minimum 10 characters explained in hint |
| 4. Get AI suggestion | Yes | Primary button | Yes | Stage moves on | — |
| 5. Answer the quick check (patch withheld) | Yes — "Why this check" explains | Check card highlighted, auto-scrolled into view | Yes | Stage "Check", status chip "Needs check" | Decision cards visibly disabled until done |
| 6. Read the evidence | Likely — summary next to decision | Yes; "Inspect details →" for more | Partly: must interpret a failing test | Chip "2 / 3 tests passed" in red | Ownership labels "Your code" vs "Evidence" |
| 7. Decide | Yes | Three equal cards | Yes | Stage "Decide" | No preselection or recommendation (neutral by design) |
| 8. Submit | Yes — primary becomes "Submit final code" | Yes | Yes | Confirm dialog; toast "Task 2 of 4 complete" | — |

Risk points to watch in sessions: step 6 (evidence interpretation) and the collapsed task details in step 1.

## 8. Accessibility results

Automated: axe-core (WCAG 2.0/2.1 A and AA rules) on every participant screen and state in both orders — see `accessibility-scan.json`.

- **V2 and shared screens: 0 automated violations** after fixes (editor gutter and active-line contrast, keyboard-reachable scroll regions, labelled ID field), and **no horizontal overflow at 1366×768 or 390×844**.
- **V1 (original, intentionally unchanged): 2 rule types remain** — the code editor's input has no accessible name (`aria-input-field-name`) and a scrollable region is not keyboard-focusable; the workspace overflows horizontally at 390 px. They are kept because V1 must be the interface participants actually used; they are reported as baseline findings.

Verified by automated end-to-end tests (`e2e/ux.spec.ts`, `e2e/resilience.spec.ts`): focus moves to the heading of each new screen; evidence dialog takes focus, traps Tab, closes with Esc and returns focus to its trigger; editor run/test shortcuts; radio-group questionnaires operable and validated with focus moved to the first unanswered item; stage changes announced via a status region.

Not done: screen-reader testing with NVDA/JAWS/VoiceOver and testing with disabled users. **Automated checks do not establish WCAG conformance**; no conformance claim is made.

## 9. How the design addresses the HCI concepts

- **Cognitive load:** fewer simultaneous elements; one active card; details on demand; no between-task questionnaires.
- **Attention:** the current stage card is highlighted and scrolled into view; one primary button; quiet styling for completed steps.
- **Recognition rather than recall:** evidence summary, "You said / AI says", and the check's code line are shown where the decision is made.
- **Progressive disclosure:** task details, rationale ("Why this fix") and full evidence tables open on demand.
- **Visibility of system status:** session progress, per-task stage, save state, Python status, task-complete confirmation, offline notice.
- **Error prevention:** server-enforced diagnosis-first and check-before-decision, disabled controls with reasons, confirmation before submit and before overwriting edits.
- **User control:** decisions changeable until submit, reset, dismissible dialog and messages.
- **Interaction efficiency:** fewer screens per version, shortcuts, no hunting for the next button.

## 10. Known limitations of the design work

- Feedback was informal and second-hand; requirements may not reflect all students.
- Many changes were made at once, so the follow-up can only evaluate the whole experience.
- V2 shows the evidence summary by default, which may itself change reliance; this is measured (RQ3), not assumed to be neutral.
- Mobile layout is basic; the study targets laptops.
- No expert heuristic evaluation by independent evaluators and no assistive-technology testing yet.

## 11. Research behind the redesign

Students reported losing their place midway through debugging. Nielsen's usability heuristics help explain why V2 shows both the current task and the stage within it. The distinction matters here. A student can know they are on task two and still be unsure whether to inspect the evidence or submit. The progress probe and requests for help give us two ways to check whether the cues work. Keeping the student's diagnosis beside the AI suggestion also supports recognition when making a decision [1].

Debugging already requires students to keep track of code, predictions and test outcomes. Sweller's work on cognitive load during problem solving motivated our decision to keep the evidence summary visible and put the full table behind a control [2]. There is a tradeoff. Hiding details might make an important failing test easier to miss. We therefore interpret perceived effort alongside evidence comprehension and observed difficulty finding details. The original paper did not test this interface.

Removing between-task forms directly addresses the students' reports of repetition. A count of the removed forms establishes what changed. Whether students stayed more engaged requires their own feedback. Because several features changed together, the follow-up evaluates the complete V2 experience.

1. Nielsen, J. (1994). [Enhancing the explanatory power of usability heuristics](https://doi.org/10.1145/191666.191729). Proceedings of CHI ’94, 152–158.
2. Sweller, J. (1988). [Cognitive load during problem solving: Effects on learning](https://doi.org/10.1207/s15516709cog1202_4). Cognitive Science, 12(2), 257–285.
