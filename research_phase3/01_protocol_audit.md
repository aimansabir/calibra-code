# 01 Protocol audit: plan vs implementation vs what happened

**Sources:**

- `docs/experimental-plan.md`, the Phase 1 plan.
- The application code in `src/study/*` and `server/*`.
- The exported data.
- The team's account of how the study was run.

The instructor guidelines (.docx), the IBA paper template (PDF) and the Phase 1/2 submissions were **not available** in this environment. As a result, compliance with those documents could not be audited.

| Area | Plan | Implemented as planned? | What happened | Impact |
|---|---|---|---|---|
| Design | Within-subjects design with 3 conditions and 6 orders (two Latin squares) | Yes: least-used order assignment, demo sessions excluded | Orders started 8/6/5/5/5/3 and completed 6/4/5/3/4/2. The server lost earlier data and balancing restarted. | Some imbalance. Position effects were checked and none were found. |
| Tasks | 3 difficulty-matched pairs, one correct and one wrong suggestion per condition, pairs rotated | Yes (`tasks/`, rotation by `k % 3`) | As planned. All 228 submissions regraded, with 228/228 agreeing. | None |
| Adaptive rules | Points table, then low/medium/strong support | Yes (`src/study/adaptive.ts` matches §4) | Strong support was given on 20/23 wrong-AI tasks | None |
| Sample | 24 target, 18 minimum | – | 32 registered, 24 completed (75%) | Target met |
| Proficiency quiz | 6 items; bands 0–2, 3–4 and 5–6 | Yes | 9 beginner, 8 intermediate, 7 experienced (completers) | – |
| Pilot | 2–3 demo-mode pilots | Cannot verify; demo data is excluded from exports | – | – |
| Measures | TLX, SUS, agency, per-task ratings, final preferences, **3 open questions** | Partly. The final items "useful support" and "interruptions" are **absent from the export**, even in the raw JSON. | Only the "confusing" final item and the per-part comments are available | Less qualitative data |
| Exclusions | Practice, demo, incomplete participants (from paired tests), technical failures | Yes | 2 tasks excluded for technical failure. 8 participants were incomplete; their data is reported. | Applied exactly as written |
| Analysis | Friedman, Wilcoxon with Holm, Kendall's W, α = .05 | Yes | Re-implemented in Python. Cross-checked against the repository's TypeScript analysis, which gives identical values. | – |
| Qualitative | **Two coders independently**, disagreements settled by discussion | **Deviation.** Coding in Phase 3 was done by a single analyst using a written codebook. | No inter-rater reliability is available | Theme counts are indicative only |
| Data handling | Export from `/researcher` | – | The CSVs were opened in a spreadsheet. TLX values were shifted by ±1–2 while the team explored the file (154 of 498 values) and then restored to the nearest multiple of 5. Some comments were translated from Urdu. The 8-Dec sessions came as a separate JSON export. | Disclosed. Sensitivity analysis shows no change. |
| Ethics | Consent, anonymous IDs, debrief | Yes (consent and debrief screens captured) | No names in the data; participant IDs are random | – |

## Phase 3 additions (labelled as not pre-registered)

- **Sensitivity analyses (4):**
  - no technical exclusions;
  - excluding the 8-Dec sessions;
  - available-case (including incomplete participants);
  - TLX as exported.
- **Bootstrap CIs and rank-biserial r.**
- **Exploratory analyses:**
  - the verification–decision gap;
  - confidence vs correctness;
  - task-level overreliance.
- **H1 operationalisation.** The plan contradicts itself: "accepted" in §2 versus "accept or edit-to-failing" in §9.1. Both versions are reported; the primary analysis uses §9.1, which matches the code.
