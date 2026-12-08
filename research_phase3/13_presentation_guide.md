# 13 Presentation guide

## Deck (`presentation/CALIBRA_CODE_Final_Presentation.pptx`, with a matching .pdf)

| # | Slide | Time | Who (suggested) |
|---|---|---|---|
| 1 | Title | 0:20 | Member A |
| 2 | Problem and RQ | 0:45 | A |
| 3 | Three interfaces + adaptive rules | 1:00 | B |
| 4 | Method | 1:00 | B |
| 5 | H1/H3: no difference in reliance or correctness | 0:55 | C |
| 6 | H2: lower workload than Always Verify | 0:50 | C |
| 7 | Preferences and SUS | 0:35 | D |
| 8 | H4 and the verification–decision gap | 0:55 | D |
| 9 | UI evaluation | 0:35 | E |
| 10 | Redesign proposal (not evaluated) | 0:20 | E |
| 11 | Conclusion and hypothesis scoreboard | 0:20 | A |
| 12–16 | Backup | – | – |

The total is about 7:35. The script is in `presentation/presentation_script.md`, and the "do not say" list is in `presentation/speaker_notes.md`. Team names and the speaker split are placeholders; fill in your own.

## Rebuild

```bash
cd research_phase3
npm install --prefix /tmp/deck pptxgenjs        # outside the repo
NODE_PATH=/tmp/deck/node_modules APPLY_THEME=<pptx-skill>/scripts/apply_theme.js node scripts/build_deck.cjs
```

**Without the skill helper.** Remove the `applyTheme` call. PowerPoint will then use Office default theme colours for any scheme colours.

**Design system:**

- Cambria for titles and Calibri for body text; both ship with Office.
- Condition colours match the figures.
- Dark title and conclusion slides; light content slides.
