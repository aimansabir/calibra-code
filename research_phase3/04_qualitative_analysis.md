# 04 Qualitative analysis

## Method

- **Corpus.** 41 open responses from 25 participants:
  - per-part comments in the post-condition survey;
  - the final "anything confusing?" item.
- **Coding approach.** Deductive-inductive coding by a **single analyst**, with a written codebook (13 themes). The codebook gives each theme a definition and inclusion/exclusion rules (`tables/qualitative_themes.csv`).
- **Unit.** A response can carry more than one code. Counts are given as participants per theme.
- **Deviation from plan.** The plan called for two independent coders, so no reliability statistic is available.
- **Data caveats.**
  - Some responses were translated from Urdu by the team.
  - 11 sentences recur verbatim across participants (23 responses contain one), because participants copy-pasted. These are listed in `tables/qualitative_repeated_sentences.csv`.
  - Counts therefore overstate independence.
- **Quotes.** Quotes are reproduced exactly as stored in the data, typos included.

## Themes (participants)

| Theme | n | Where | Example |
|---|---|---|---|
| Uncertainty about when to trust | 9 | Direct | "Easy but i didn't really have a way to know if it was right" |
| Shallow or no checking | 7 | Direct | "i only checked the vsible tests" |
| Speed and convenience valued | 7 | Direct (6) | "i liked that it just told me the answer, saved time" |
| Evidence or check helped | 7 | CALIBRA (6) | "caught the bad suggesiton on letter_grade thanks to the evidence panel" |
| Verification friction | 6 | Always (4), CALIBRA (2) | "the predict-the-output thing is kind of like an exam question haha" |
| Selective checking accepted | 6 | CALIBRA | "didnt mind the question since it wasnt every time" |
| Adaptive behaviour hard to predict | 4 | CALIBRA, final | "not sure why one task had more steps than the other" |
| Instruction or wording clarity | 4 | final | "The wording of the evidence options (supports/contradicts/mixed) was vague." |
| Felt like cheating | 3 | Direct | "felt like cheating a bit" |
| Routinised verification | 2 | Always | "i started to just pick the answer I'd worked out before reading the options" |
| Acting on own diagnosis | 2 | Direct | "the suggestion didn't match what I'd found myself so I rewrote it" |
| System felt responsive | 2 | CALIBRA | "It felt like the tool was paying attention to what I wrote in my diagnosis." |
| Lack of programming knowledge | 1 | – | "idk python lol" |

## Interpretation

The themes show a clear pattern by condition:

- **Direct AI** comments are about speed and uncertainty.
- **Always Verify** comments are about friction and routine.
- **CALIBRA CODE** comments are about evidence helping and about checks being acceptable because they were selective. They also mention confusion about why support varied.

This matches the workload result (H2). It also supports the UI finding that the adaptive logic was not explained (HE5, R4). Several participants believed the evidence helped them, yet behavioural overreliance did not fall. Self-reports of verification should therefore not be taken as evidence that verification worked.
