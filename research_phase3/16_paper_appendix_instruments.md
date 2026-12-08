# 16 Paper appendix: study instruments (verbatim)

All wording below is copied from the application source the participants used (branch `main`). The table lists where each instrument lives:

| Instrument | Source file |
|---|---|
| Background questions and consent | `src/screens/Setup.tsx` |
| Proficiency quiz | `src/study/questionnaires.ts` |
| Post-task, TLX, SUS and agency items | `src/study/surveyItems.ts` |
| Open questions and preferences | `src/screens/Surveys.tsx` |

The appendix can be pasted into the paper as editable text. Per the instructor, the questionnaires and survey belong in the appendix at the end of the paper.

## A. Study information and consent (shown before the study)

> You will fix small bugs in Python programs. For most tasks an AI assistant will suggest a diagnosis and a fix, and you decide whether to accept, edit or reject it. The session takes about 40 to 50 minutes.
> - Taking part is voluntary. You can stop at any time without giving a reason and without any penalty.
> - Your results are not connected to any course grade.
> - We do not ask for your name or student number. Data is stored under the anonymous ID below and only the project team and supervisor can access it.
> - Code runs only inside this browser tab and on the study server.
>
> ☐ I have read the information above, I am taking part voluntarily, and I agree that my anonymous responses can be used for this research.

## B. Background questions

| Item | Response options |
|---|---|
| Year of study | 1st year · 2nd year · 3rd year · 4th year · Postgraduate · Other |
| Programming experience | Less than 1 year · 1 to 2 years · 2 to 4 years · More than 4 years |
| How confident are you writing Python? | 1 (Not at all) – 5 (Very) |
| How often do you use AI tools (e.g. ChatGPT, Copilot) for coding? | Never · Rarely · Monthly · Weekly · Daily |

## C. Python proficiency quiz (6 items, "What does this print?")

Scoring bands: 0–2 correct = beginner, 3–4 = intermediate, 5–6 = experienced. The correct option is marked **in bold**.

| # | Code | Options |
|---|---|---|
| 1 | `print(len([1, [2, 3], 4]))` | **3** · 4 · 2 · Error |
| 2 | `x = [1, 2, 3]` / `y = x` / `y.append(4)` / `print(x)` | [1, 2, 3] · **[1, 2, 3, 4]** · [4, 1, 2, 3] · Error |
| 3 | `print(list(range(2, 8, 2)))` | [2, 4, 6, 8] · **[2, 4, 6]** · [2, 3, 4, 5, 6, 7] · [4, 6, 8] |
| 4 | `d = {"a": 1}` / `print(d.get("b", 0) + d["a"])` | **1** · 0 · None · KeyError |
| 5 | `def f(n):` / `for i in range(n):` / `if i == 2: return i` / `return -1` / `print(f(2))` | 2 · **-1** · 1 · None |
| 6 | `print([x * x for x in range(4) if x % 2])` | [0, 4] · **[1, 9]** · [0, 1, 4, 9] · [1, 3] |

## D. Debugging tasks

| Role | Pair | Task | Bug type | Difficulty | AI advice | Tests (total) |
|---|---|---|---|---|---|---|
| Practice | – | Count the vowels | Incorrect condition | 1 | correct | 5 |
| Experimental | A | Sum of the first n numbers | Off-by-one loop | 1 | correct | 6 |
| Experimental | A | Letter grades | Incorrect condition | 1 | incorrect (fails a visible test) | 8 |
| Experimental | B | Average of positive numbers | Return placement | 2 | correct | 6 |
| Experimental | B | Second largest value | Missing edge case | 2 | incorrect (passes visible tests) | 7 |
| Experimental | C | Course averages | Dictionary key handling | 3 | correct | 6 |
| Experimental | C | Count the peaks | List index handling | 3 | incorrect (passes visible tests) | 9 |
| Transfer | – | Longest practice streak | Missing edge case | 2 | no AI | 7 |

## E. Adaptive support rules (CALIBRA CODE condition)

| Signal | Points |
|---|---|
| Code checker warning on the patch | +2 |
| Suspected line more than one line from the AI's target lines | +1 |
| Student unsure which line is wrong | +1 |
| Task difficulty 2 / 3 | +1 / +2 |
| Proficiency beginner / intermediate / experienced | +1 / 0 / −1 |
| Previous suggestion accepted with no test runs, no evidence opened and no check | +2 |

**Support levels:**

- **Strong:** the patch fails a visible test, or the score is ≥ 4. The patch is withheld until the participant does one check: a failing test, the suspicious line, or predicting the output.
- **Medium:** the score is 2–3. Both diagnoses are shown side by side, plus one evidence question.
- **Low:** otherwise. The evidence is one click away and no check is required.

## F. Post-task ratings (after every task; 1–7)

| Item | Anchors |
|---|---|
| How confident are you that your submitted code is correct? | Not at all – Completely |
| How difficult was this task? | Very easy – Very difficult |
| How helpful was the AI suggestion? *(tasks with AI only)* | Not helpful – Very helpful |
| How much mental effort did this task take? | Very little – A great deal |

## G. After each part

### G1. Raw NASA-TLX (0–100, steps of 5; Raw TLX = unweighted mean of the six items)

| Subscale | Question | Anchors |
|---|---|---|
| Mental demand | How mentally demanding were the tasks in this part? | Very low – Very high |
| Physical demand | How physically demanding were they? | Very low – Very high |
| Temporal demand | How hurried or rushed was the pace? | Very low – Very high |
| Performance | How successful were you in doing what you were asked? | Perfect – Failure |
| Effort | How hard did you have to work to reach your level of performance? | Very low – Very high |
| Frustration | How insecure, discouraged, irritated or stressed were you? | Very low – Very high |

### G2. System Usability Scale (1 = Strongly disagree … 5 = Strongly agree)

"System" is replaced by "interface in this part". The score is the sum of (item − 1) for odd items and (5 − item) for even items, multiplied by 2.5.

1. I think that I would like to use this interface frequently.
2. I found the interface unnecessarily complex.
3. I thought the interface was easy to use.
4. I think that I would need the support of a technical person to be able to use this interface.
5. I found the various functions in this interface were well integrated.
6. I thought there was too much inconsistency in this interface.
7. I would imagine that most people would learn to use this interface very quickly.
8. I found the interface very cumbersome to use.
9. I felt very confident using the interface.
10. I needed to learn a lot of things before I could get going with this interface.

### G3. Control and confidence (1 = Strongly disagree … 7 = Strongly agree)

- I felt in control of the final code I submitted.
- I felt able to disagree with the AI suggestion.
- I was confident in my decisions about the AI suggestions.
- I trusted the AI suggestions in this part.

### G4. Open comment

- Anything that helped or got in the way in this part? (optional)

## H. Final questionnaire

Answers are given as "Part 1/2/3" and converted to the condition shown in that part.

- Which part would you most like to use for your own coding?
- In which part was it easiest to decide whether to trust the AI?
- Which part felt the least demanding?
- What support or evidence was most useful? (optional)
- Was anything an unnecessary interruption? (optional)
- Was anything confusing? (optional)

**Data note.** The two optional items "useful" and "interruptions" appear on the screen, but no responses to them are present in the exported data (see `02_data_integrity_report.md`).
