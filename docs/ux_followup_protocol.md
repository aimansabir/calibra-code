# Follow-up study: does the V2 redesign reduce interaction fatigue without weakening verification?

Formative, moderated usability evaluation. Planned n = 6. Within-subjects, counterbalanced.

## Research question

> Can a streamlined interface reduce interaction fatigue and improve usability while preserving meaningful verification of AI-generated code?

This is a **new, separate** question. It does not change or re-test the original study's hypotheses (H1–H4), which stay as preregistered and reported.

## What is compared

| | V1 (original) | V2 (redesign) |
|---|---|---|
| Onboarding | Original "How the tasks work" page (session description adjusted to this study) | 4-step card, one screen |
| Workspace | Three columns: task, editor, diagnosis/AI/evidence/decision | Two panels: task + editor, one guided assistant column |
| Progress | Top progress bar + step label | "Task n of 4" + segment bar + per-task stages (Diagnose → Suggestion → Check → Decide → Submit) |
| Next action | Several buttons compete | One primary button in a fixed footer, with a one-line hint |
| Evidence | Collapsible panel below the AI suggestion | Summary chips (tests, code checker) directly above the decision; details one click away |
| Check | Card with short "why" line | Card that states why it is asked; shrinks to the answer when done |
| Questionnaires inside the block | 4 ratings after **each** task (original workflow) | none inside the block |

**Held constant:** the adaptive verification mechanism (same server code decides support level, check activity, withheld patch, evidence), the AI suggestions, the tasks, the grader, the per-version questionnaire, and the event log.

Because layout and questionnaire workflow change together, the comparison evaluates **the redesigned experience as a whole**. It cannot say which single change caused a difference.

## Design

- Each participant uses both versions: 2 tasks in each (4 tasks in total).
- Interface order is counterbalanced: 3 participants V1 → V2 (`order=1`), 3 participants V2 → V1 (`order=2`). The server assigns the least-used order automatically; the researcher can pin it with `?order=1` or `?order=2`.
- Task set X (`average-positive` correct AI, `letter-grade` wrong AI) is always first; task set Y (`sum-to-n` correct AI, `second-largest` wrong AI) is always second. With the order counterbalanced, each version meets each set equally often.
- **Known imbalance:** both sets contain one easy (difficulty 1) and one medium (difficulty 2) task, and one correct and one wrong suggestion, but the wrong suggestion is on the easy task in X and on the medium task in Y. The existing six study tasks allow no better split. Counterbalancing spreads this across both versions; report it as a limitation.
- All tasks run under the adaptive (CALIBRA) condition.

## Measures

| Measure | How it is collected | Direction |
|---|---|---|
| Task time | Server: task open → submit, per task; questionnaire time is **not** included | lower |
| Time to decision | Server: task open → first Accept/Edit/Reject | lower |
| Unnecessary interactions | Event log `ui_press`: presses on disabled controls or non-interactive areas during tasks ("dead presses"); all presses as context | lower |
| Help requests | Observer sheet: participant asks the moderator how to do something | lower |
| Confusion moments | Observer sheet (definition below) | lower |
| Ability to locate evidence | Probe after each version: "what did the evidence show about the last AI fix?", scored against what the evidence really showed | higher |
| Progress awareness | Probe after each version: "how many tasks are left?", scored against the real number; plus a 1–7 rating | higher |
| Perceived effort, repetitiveness, engagement, next-action clarity, check usefulness | 1–7 agreement items after each version | see item |
| Usability | SUS (10 items, standard scoring) after each version | higher |
| Correct decisions about AI suggestions | Server: reliance classification (appropriate / over / under) for each task | higher |
| Preference | Final page: overall, easier to judge the AI, less tiring | — |

The questionnaire is identical after V1 and V2 and is always shown in the same visual style, so it is not part of the difference being tested.

**Do not** ask "does the new one look better?" Attractive interfaces get better first reactions; the measures above are about whether people can use it.

## Observer sheet

One row per participant **per version** in `observer.csv`:

```
participant,version,help_requests,confusion_moments,notes
P01,v1,0,2,"looked for the test results for 20 s"
P01,v2,0,0,""
```

- **Help request:** the participant asks the moderator what to do or where something is. Count each question once.
- **Confusion moment:** any of (a) a pause of 10 s or more with the mouse moving between areas without acting, (b) the participant says they are unsure what to do next, (c) a control is pressed and then immediately undone. Count each episode once.
- The moderator answers help requests only with "What would you try?" first; if still stuck after 30 s, gives the minimum hint and notes it.
- Notes: short and factual. No names. Quote the participant's words only if they agree.

If possible, have a second observer code the same sessions independently for confusion moments, and report agreement.

## Procedure (about 25 minutes per participant)

1. **Before.** Use a fresh browser profile. Start the app on the researcher laptop with its **own data folder** (never the main study's data, never the production server):
   ```
   DATA_DIR=./ux-data RESEARCH_KEY=<choose one> npm start
   ```
   Open `http://localhost:3000/?study=ux`. For a practice run of your own, add `&demo=1` (marked as demo, excluded from the analysis).
2. **Consent.** Read the welcome screen with the participant. Same consent terms as the main study: voluntary, no grade impact, anonymous ID, team + supervisor access only.
3. **Instruction to the participant (read aloud):** "You'll use two versions of the same tool, two tasks each. Work as you normally would. I can't help with the Python itself, but tell me if you get stuck with the tool. I'm testing the tool, not you."
4. **Quiz → first version → questionnaire → second version → questionnaire → final page → debrief.** The moderator sits slightly behind, fills the observer sheet, does not point at the screen.
5. **After.** Two minutes of open questions: "What was the most annoying moment? What helped most?" Write down short notes.
6. **Analysis.**
   ```
   python3 analysis/ux_followup.py ./ux-data ./ux-results observer.csv
   ```
   Writes a paired table, a summary with medians and per-participant direction, comments, and two figures.

## Reporting rules

- Report n, medians, each participant's direction ("5 of 6 faster in V2"), and the per-participant plots. Do not claim statistical significance from 6 people; the exploratory p-value is for transparency only.
- Report results that go against V2 the same way as results that favour it.
- Keep the follow-up separate from the original study's results. It does not change H1–H4.
- Exclusions: only sessions that did not complete, or a documented technical failure, decided **before** looking at the results. List every exclusion.
- Raw data stays on the researcher laptop, the same as the main study. Never commit it.

## Limitations to state

- Small, convenience sample; formative, not confirmatory.
- Layout and questionnaire workflow change together (whole-experience comparison).
- Participants may guess which version is newer; the versions are called "first" and "second" only.
- Task sets are not perfectly matched (see Design).
- The moderator knows which version is the redesign (no blinding of the observer).
