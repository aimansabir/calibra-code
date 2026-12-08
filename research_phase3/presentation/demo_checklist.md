# Demo checklist (optional live demo, about 60 s if time allows)

**Rule: never demo on the production study.** Use demo mode (`/?demo=1`). It is excluded from exports, but it still writes to the server, so run it on a local copy if you can.

## Before the session (morning of 9 Dec)
- [ ] Laptop charged; HDMI/USB-C adapter; presenter clicker.
- [ ] Open `CALIBRA_CODE_Final_Presentation.pptx` **and** the `.pdf` (fallback if PowerPoint fails).
- [ ] Local app running: `npm install && npm run build && npm start` (or `npm run dev`). Open `http://localhost:<port>/?demo=1&order=1`.
- [ ] Skip ahead to the CALIBRA CODE part on the *Count the peaks* task (the strong-support case), so you don't type the whole session live.
- [ ] Zoom the browser to 125% so the room can read it.
- [ ] Turn off notifications. Close tabs that show researcher keys or the `/researcher` dashboard.

## Demo path (60 s)
1. Write a diagnosis ("the loop goes past the end", line 5) → Get AI suggestion.
2. Point out the strong-support banner: the patch is withheld until the check is done.
3. Answer the check and show the "Not quite…" feedback.
4. Open "Evidence about this suggestion" and show that the patch passes all visible tests and has one checker warning. **This is the finding on slide 9.**

## Offline fallback (no network / app won't start)
- Use the screenshots in `screenshots/original/`. In order:
  - `B_t07_adaptive_d_suggestion_1440x900.png`
  - `B_t07_adaptive_e_check_feedback_1440x900.png`
  - `B_t07_adaptive_f_evidence_open_1440x900.png`
  - `screenshots/before_after/ba_focus_B_t07_decision_panel.png`
- Say: "These are screenshots from a scripted demo session of the same build participants used."
