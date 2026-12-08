# Follow-up usability study: V1 (original) vs V2 (redesign)

_Generated 2026-12-08 20:31 UTC from `C:/Users/Bilal/AppData/Local/Temp/claude/e8804e888eb4720e/7630332f-9a15-4353-8ef6-d29052bfea30/scratchpad/empty`._

> **Formative evaluation.** A small within-subjects comparison (target n = 6). Results describe these participants and point to likely strengths and problems; they are not evidence of general superiority. Layout and questionnaire workflow changed together, so differences belong to the redesigned experience as a whole. This study is separate from, and does not change, the original experiment or its hypotheses.

## Participant flow

- Original-study records in this data source (ignored): 0
- Demo sessions excluded: 0
- Follow-up participants registered: 0
- Incomplete (excluded): 0
- Complete and analysed: **0** · interface orders: none yet
- Task-level technical exclusions: 0
- Prior use of CALIBRA CODE: –
- Sessions with an observer record: 0 of 0 (missing observer data are reported as missing, not zero)

**Data checks:** 0 problem(s) found.
- SUS recalculated from the item responses: 0 questionnaires, 0 mismatch(es) with the stored score.

## Paired comparison

Medians over participants with both versions. "Favours V2/V1" counts individual participants whose own difference goes that way; descriptive measures have no better/worse direction.

### RQ1 — mental effort and repetitiveness

| Measure | n | V1 median | V2 median | Median V2−V1 | Favours V2 | Favours V1 | Same |
|---|---|---|---|---|---|---|---|
| Mental effort (1-7) | 0 | – | – | – | – | – | – |
| Perceived repetitiveness (1-7) | 0 | – | – | – | – | – | – |
| Whole workflow per version, s (onboarding + tasks + in-version questionnaires) | 0 | – | – | – | – | – | – |
| Debugging time, 2 tasks, s | 0 | – | – | – | – | – | – |
| In-version questionnaire time, s (V1 per-task questions) | 0 | – | – | – | – | – | – |
| Comparative questionnaire time, s (identical in both) | 0 | – | – | – | – | – | – |
| Onboarding page time, s | 0 | – | – | – | – | – | – |

### RQ2 — progress awareness, engagement, next action, evidence

| Measure | n | V1 median | V2 median | Median V2−V1 | Favours V2 | Favours V1 | Same |
|---|---|---|---|---|---|---|---|
| SUS (0-100) | 0 | – | – | – | – | – | – |
| Engagement (1-7) | 0 | – | – | – | – | – | – |
| Progress and next-action clarity (1-7) | 0 | – | – | – | – | – | – |
| Evidence discoverability, rated (1-7) | 0 | – | – | – | – | – | – |
| Progress-information discoverability (probe, 0/1; not memory) | 0 | – | – | – | – | – | – |
| Evidence comprehension (probe, 0/1) | 0 | – | – | – | – | – | – |
| Knew which tests checked own code vs AI fix (0/1) | 0 | – | – | – | – | – | – |
| Time to first AI decision, s (approximate; mean of tasks) | 0 | – | – | – | – | – | – |
| Time to final AI decision, s (approximate; mean of tasks) | 0 | – | – | – | – | – | – |
| Control interactions during tasks | 0 | – | – | – | – | – | – |
| Keyboard navigation/shortcut presses | 0 | – | – | – | – | – | – |
| Potential friction: disabled + non-interactive presses (supporting only) | 0 | – | – | – | – | – | – |
| Help requests (observer) | 0 | – | – | – | – | – | – |
| Confusion moments (observer) | 0 | – | – | – | – | – | – |

### RQ3 — appropriate reliance and final correctness

| Measure | n | V1 median | V2 median | Median V2−V1 | Favours V2 | Favours V1 | Same |
|---|---|---|---|---|---|---|---|
| Appropriate reliance (of 2) | 0 | – | – | – | – | – | – |
| Overreliance (of 2) | 0 | – | – | – | – | – | – |
| Underreliance (of 2) | 0 | – | – | – | – | – | – |
| Final code fully correct (of 2) | 0 | – | – | – | – | – | – |
| Required verification activities | 0 | – | – | – | – | – | – |
| Verification answers correct (share; original scoring) | 0 | – | – | – | – | – | – |
| Tasks with evidence visible without any action | 0 | – | – | – | – | – | – |
| Explicit evidence-detail openings (not a measure of inspection) | 0 | – | – | – | – | – | – |
| Test runs after seeing the suggestion | 0 | – | – | – | – | – | – |

Reading notes:
- Workflow time runs from the version's onboarding page to the moment the identical comparative questionnaire opens (server clock). V1 includes its per-task questionnaires; V2 has none by design. Debugging time alone is reported separately so time saved by removing questionnaires is not read as faster debugging.
- V2 shows an evidence summary automatically; V1 opens its evidence panel automatically only above low support. Fewer explicit evidence openings therefore do not mean less evidence was seen.
- Decision times are approximate: they come from browser timestamps converted to the server clock at submission and clamped to the task window; use them for rough comparison only.
- Verification correctness uses the original scoring. For the medium-support evidence check this is judged against the hidden correctness of the AI suggestion ("supports" for a correct fix, "contradicts" for an incorrect one), unlike the evidence-comprehension probe, which is scored against what the visible evidence showed.
- If a technical exclusion leaves a version with fewer than two valid tasks, the totals and counts for that version are marked missing and the pair is left out of those comparisons (n drops); per-task means and ratios are kept.
- The progress probe is answered on a screen that shows the session progress bar after both versions, so it measures whether participants find and read progress information, not memory.
- Evidence comprehension is scored against what the visible evidence showed for the last task of the version (set X: the fix failed a visible test; set Y: the fix passed visible tests but the code checker flagged a line), not against hidden correctness. Because the evidence type differs by task set, read it together with the by-task-set table.

## By task set

| Version / set | n | Workflow s | Debugging s | SUS | Effort | Repetitive | Appropriate | Over | Final correct |
|---|---|---|---|---|---|---|---|---|---|

## By interface order

| Order / version | n | Workflow s | Debugging s | SUS | Effort | Repetitive | Appropriate | Over | Final correct |
|---|---|---|---|---|---|---|---|---|---|

## Preferences (final comparison)

| Question | V1 | V2 | No preference | Chose the version used first | Chose the version used second |
|---|---|---|---|---|---|
| Preferred overall | 0 | 0 | 0 | 0 | 0 |
| Easier to evaluate AI suggestions | 0 | 0 | 0 | 0 | 0 |
| Felt less tiring | 0 | 0 | 0 | 0 | 0 |

## Individual participants

| Participant | Order | SUS V1→V2 | Effort V1→V2 | Repetitive V1→V2 | Workflow s V1→V2 | Reliance V1 (app/over/under) | Reliance V2 |
|---|---|---|---|---|---|---|---|

## Comments (verbatim, anonymous ID)

- none

## Exclusions

- none

Figures: `fig_ux_paired_core`, `fig_ux_time`, `fig_ux_effort`, `fig_ux_evidence`, `fig_ux_preferences` (.svg, and .png if matplotlib is installed).
