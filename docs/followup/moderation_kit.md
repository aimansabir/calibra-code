# Moderation kit: follow-up usability study

For the research team running sessions. Print one observer sheet per participant (`observer_sheet_template.csv` has the columns; a paper version is below).

## 1. Recruitment message (WhatsApp)

> Hi everyone! For our HCI project we're testing two versions of a small coding tool, **CALIBRA CODE**, that shows AI suggestions while you fix short Python bugs. It takes about **25 minutes** and runs in your browser (nothing to install). You'll fix four short Python functions, two in each version, and answer a few questions about each version.
>
> Taking part is completely **voluntary**, anonymous (you get a random ID, no names), and has **no effect on any grade**. You can stop at any time. We're testing the tool, not you.
>
> If you'd like to help, reply here and we'll send you the link / book a slot. Thank you!

Do not describe either version as new, improved or better, and do not say what we hope to find.

## 2. Before each session

- [ ] Server running (`scripts\ux-start.ps1`), laptop plugged in, sleep off.
- [ ] Fresh private/incognito window opened at the participant link. **Do not** add `&order=` unless you are deliberately filling an order; the server balances automatically. Check the dashboard (Follow-up study table) to see how many each order has.
- [ ] Observer sheet ready with the participant ID once it appears on screen (top right).
- [ ] Phone notifications off; no one else looking at the screen.

## 3. Moderator script (read aloud)

> "Thanks for helping. You'll use two versions of the same coding tool — we just call them the first and second version. In each, you fix two short Python functions; an AI suggests a fix and you decide what to do with it. After each version there's a short questionnaire, and a final page comparing them.
>
> Please work as you normally would. There are no right or wrong answers about the tool — we're testing the tool, not you. I can't help with the Python itself or tell you whether to use the AI's suggestion, but if you're stuck with **how the tool works**, tell me. It helps if you think aloud a little, but you don't have to.
>
> It's voluntary and anonymous, and you can stop at any time. Ready?"

**During the session — the moderator must not:**
- help solve the Python tasks, hint at the bug, or say whether a suggestion is right;
- suggest Accept, Edit or Reject, or react to a decision;
- point at the screen or explain where things are before the participant has looked for 30 s.

**If asked for help with the tool:** first "What would you try?" If still stuck after 30 seconds, give the minimum hint ("the button at the bottom of the right-hand panel") and record it as a help request.
**If asked about the Python or the AI:** "I'm afraid I can't help with that part — just do what you think is best."

## 4. Observer sheet (one row per participant per version)

Count each episode once. Leave a field **blank** if you did not observe that part (remote / you were away). Blank means *missing*, never zero.

| Field | Count when… |
|---|---|
| help_requests | The participant asks the moderator what to do or where something is (tool, not Python). |
| confusion_moments | (a) says they are unsure what to do next, or (b) presses a control and immediately undoes it, or (c) a pause ≥ 10 s while visibly searching between areas without acting. |
| hesitation_moments | A pause ≥ 10 s before a decision or the next action that is **not** reading/thinking about code (cursor hovering between options, going back and forth). |
| evidence_difficulty | Looks for the AI's test results or checker warning and does not find them within ~10 s, or says they can't find them. |
| progress_issues | Asks or says something showing they don't know how far they are or what comes next. |
| test_misunderstanding | Says or acts as if the AI's test results were their own code's (or vice versa). |
| repetitive_signs | Sighs/comments about repetition, clicks through a questionnaire without reading, says "again?" etc. Write what happened in notes. |
| technical_issues | Crash, freeze, Python not loading, lost connection. Also record it on the researcher dashboard ("Record issue") and decide exclusion **before** looking at results. |
| notes | Short factual notes. No names. Quote words only if the participant agrees. |

Paper version:

```
Participant ID: ________   Order: V1→V2 / V2→V1   Observed: yes / partly / no

            help  confusion  hesitation  evidence  progress  test-mixup  repetitive  technical
First  (v_)  ___     ___        ___         ___       ___        ___         ___         ___
Second (v_)  ___     ___        ___         ___       ___        ___         ___         ___

Notes (first): ___________________________________________________________
Notes (second): __________________________________________________________
```

Afterwards, type it into `docs/followup/observer.csv` (gitignored — never commit it) with `version` = `v1` or `v2` (the interface, not the position).

## 5. Post-study interview (2–3 minutes, after the debrief)

Ask neutrally, in this order, and write short notes. Do not ask which version "looked better".

1. "What was the most frustrating or tiring moment, if any?"
2. "Was there a moment you weren't sure what to do next? Where?"
3. "How did you decide whether to trust the AI's suggestion?"
4. "Where did you look for the test results for the AI's fix? Was it easy to find?"
5. "Anything you would change in either version?"

Thank them, remind them not to share which suggestions were wrong until the study is over.

## 6. After each session

```powershell
powershell -ExecutionPolicy Bypass -File scripts\ux-backup.ps1 -SecondCopy "D:\calibra-ux-backups"
```

Check the dashboard shows the participant as completed. If something went wrong, record the technical issue now.
