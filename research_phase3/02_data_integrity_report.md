# 02 Data integrity report

## Inputs (read-only; files set to `chmod a-w`; never committed)

| Source | Content | SHA-256 (prefix) |
|---|---|---|
| `research_input/original/*.csv` | Spreadsheet-handled CSV export: participants, sessions, attempts, events, surveys, technical_issues | attempts 6e2136fb…, events cddef9df…, participants 43248f82…, sessions 57916bef…, surveys 509439ae…, technical_issues aeba203b… |
| `research_input/json_2026-12-08/calibra-export-2026-12-08.json` | Export from the live site, 2026-12-08T13:48Z: 2 participants (the "friend" sessions), 10 attempts, 12 surveys, 89 events, 1 issue | d03608ad… |
| `research_input/combined/` | Merged by `scripts/merge_inputs.py`, flattened like `server/app.ts`; no ID clashes (asserted) | see `data/input_manifest.json` |

**Merged totals:** 32 participants, 228 attempts, 3,442 events, 303 surveys, 5 technical issues.

## Checks

`data/data_quality_checks.csv` holds 69 automated checks: **65 PASS, 4 FLAG**.

| Flag | Detail | Handling |
|---|---|---|
| TLX values not in steps of 5 | 154 of 498 values were off-grid. The team reports they nudged values by ±1–2 while exploring the file, and that the values were not simulated. | Restored to the nearest multiple of 5. This is unambiguous because every shift was smaller than 2.5. Log: `data/tlx_restoration_log.csv`, 83 rows. A sensitivity analysis on the values as exported gives the same H2 result. |
| Final items "useful" and "interruptions" missing | The keys are absent even in the raw JSON | Reported as missing. Not imputed. |
| Order imbalance (8/6/5/5/5/3) | The server lost earlier data, so least-used balancing restarted | Position-effect tests: none detected |
| Duplicate comments | 4 of 41 comments are identical to another participant's; 11 sentences are shared verbatim | Participants copy-pasted, according to the team. Flagged in `tables/qualitative_repeated_sentences.csv`. Comments are not removed. |

## Other verification

- **Re-grading.** Every attempt's `finalCode` was re-run against the task's visible and hidden tests using the app's own harness (`scripts/regrade.py`). Stored correctness matched in **228/228** attempts. This shows that the spreadsheet handling did not corrupt the code or the correctness fields.
- **Recomputation checks (all PASS).**
  - Every attempt's adaptive support was recomputed from its signals with the plan's rules: score, level, activity, reasons, and patch withholding.
  - Reliance was re-classified, and proficiency was re-scored from the quiz answers.
  - SUS, Raw TLX and agency were recomputed from the items.
  - Event counts match each attempt's counters (test runs, code runs, evidence opens).
  - Timing is ordered: start ≤ diagnosis ≤ verification, and decision ≤ submit.
  - Condition order, task pair and position match `plan.ts` for every attempt.
- **Range checks.** SUS items are 1–5; TLX items are 0–100; agency and post-task ratings are 1–7.
- **Technical issues.** There were 5 in total:
  - 2 excluded tasks: P-SR5TP count-peaks (adaptive) and P-QW39V second-largest (direct).
  - 1 issue marked for exclusion with no saved attempt: P-6WQV7, network loss mid-study. This participant is incomplete.
  - 2 issues flagged and kept, as the plan's rule requires `exclude = TRUE` before a task is excluded.
- **Incomplete participants (8).** Their last step indices were 3, 5, 7, 8, 12, 18, 18 and 20. They are reported in `data/participant_flow.csv` and excluded from paired tests, as planned.

## Correction found during the restore dry run (8 Dec)

`merge_inputs.py` originally read the CSVs with pandas defaults. These turn the literal text `None` into an empty cell. Three participants had answered `None` to a predict-the-output check (`verificationAnswer`), so the combined copy lost those three answers.

- **Fix.** The script now treats only an empty cell as missing.
- **Impact.** None of the results change: no analysis uses `verificationAnswer`, and the statistics tables are byte-identical after re-running.
- **Scope.** No other cell in the six CSVs contains a pandas NA token.

## Notes on the 8-Dec sessions

- **What they are.** Two sessions recorded by friends of the team on the live site.
- **Status.** One is complete. The other has a network issue and is incomplete.
- **P-7EJZW (the completed session).**
  - Very fast: 0.4–1.4 min per task, and 6 s on the transfer task.
  - Comment: "idk python lol".
- **How they are handled.**
  - Kept in the primary analysis, because the pre-registered rules give no speed-based exclusion.
  - A sensitivity analysis excludes both sessions. No conclusion changes.

## Privacy

- **No direct identifiers.** The data contains no names, emails or student numbers.
- **Participant-level files** stay under `research_phase3/data/` and `tables/participant_*`. They are git-ignored and must not be committed.
