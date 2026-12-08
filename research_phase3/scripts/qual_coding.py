"""Deductive-inductive thematic coding of all open responses (single analyst; see 04_qualitative_analysis.md).

Every recorded open response is listed once, keyed by survey id suffix, with one or more theme codes.
The codes and their definitions are in THEMES. Output: tables/qualitative_coding.csv (response level)
and tables/qualitative_themes.csv (theme level, response and participant counts per condition).
"""
import re
import sys
from pathlib import Path

import pandas as pd

REPO = Path(__file__).resolve().parents[2]
IN = Path(sys.argv[1] if len(sys.argv) > 1 else "/home/user/research_input/combined")

THEMES = {
    "UNCERTAIN_TRUST": ("Uncertainty about when to trust", "Says they did not know whether the AI was right or when to second-guess it.",
                        "Explicit doubt about correctness/trust; excludes general confusion about the interface."),
    "SPEED_VALUE": ("Speed and convenience valued", "Values getting the answer immediately / fewer steps / less work.",
                    "Positive mention of speed or absence of steps; excludes complaints about extra steps (FRICTION)."),
    "SHALLOW_CHECK": ("Shallow or no checking", "Reports accepting without checking, relying on visible tests or on the explanation's fluency.",
                      "Self-reported limited verification behaviour; excludes uncertainty alone."),
    "EVIDENCE_HELPED": ("Evidence or check helped detect problems", "Evidence panel, failing test or check question helped notice a wrong patch.",
                        "Concrete benefit of evidence/verification; excludes neutral mentions."),
    "FRICTION": ("Verification friction", "Check felt like an exam, another click, tiring, patronising or irritating.",
                 "Negative affect or effort attributed to the verification step."),
    "SELECTIVE_OK": ("Selective checking accepted", "Appreciates that extra checks did not appear every time / easy tasks flowed.",
                     "Positive about adaptivity of checks; excludes confusion about why (UNPREDICTABLE)."),
    "UNPREDICTABLE": ("Adaptive behaviour hard to predict", "Did not understand why tasks had different numbers of steps, or patch was hidden.",
                      "Confusion about the rationale for varying support; includes the withheld patch first time."),
    "ROUTINISED": ("Routinised verification", "Check answered by habit / from prior work rather than engaging with evidence.",
                   "Describes a routine or shortcut for the check."),
    "LEGITIMACY": ("Felt like cheating", "Unease that using the AI answer was illegitimate.", "Explicit 'cheating' framing."),
    "OWN_JUDGEMENT": ("Acting on own diagnosis", "Rewrote or disagreed with the patch because it conflicted with their own finding.",
                      "Behavioural agency; excludes generic 'I could disagree'."),
    "RESPONSIVE": ("System felt responsive to the user", "Felt the tool paid attention to their diagnosis.", "Perceived personalisation."),
    "SKILL_GAP": ("Lack of programming knowledge", "Attributes difficulty to not knowing Python/programming.",
                  "Self-reported skill gap, not interface problems."),
    "CLARITY": ("Instruction or wording clarity", "Unclear diagnosis format, vague evidence options, line-number mismatch.",
                "Concrete interface wording/labelling problems; from the final 'confusing' item mostly."),
}

# survey-id suffix -> theme codes (assigned by reading each response in full)
CODES = {
    "f36611": ["SHALLOW_CHECK", "UNCERTAIN_TRUST"],
    "2b42da": ["OWN_JUDGEMENT", "SHALLOW_CHECK", "UNCERTAIN_TRUST"],
    "39c88b": ["SHALLOW_CHECK", "UNCERTAIN_TRUST"],
    "201a6a": ["FRICTION", "EVIDENCE_HELPED"],
    "407c56": ["UNCERTAIN_TRUST", "SPEED_VALUE", "SHALLOW_CHECK"],
    "4a292f": ["SPEED_VALUE"],
    "76d056": ["UNPREDICTABLE"],
    "0b3bb7": ["ROUTINISED", "FRICTION"],
    "27efb4": ["EVIDENCE_HELPED"],
    "3f6139": ["SHALLOW_CHECK"],
    "2217d5": ["FRICTION"],
    "e45ca6": ["SELECTIVE_OK"],
    "dd5b44": ["RESPONSIVE", "EVIDENCE_HELPED"],
    "65e4a4": ["UNCERTAIN_TRUST"],
    "63466c": ["SPEED_VALUE", "UNCERTAIN_TRUST", "LEGITIMACY"],
    "9d2b60": ["FRICTION", "ROUTINISED"],
    "44e50b": ["EVIDENCE_HELPED", "SELECTIVE_OK"],
    "1670aa": ["LEGITIMACY"],
    "1c5c64": ["EVIDENCE_HELPED"],
    "bf102f": ["LEGITIMACY"],
    "80c822": ["SELECTIVE_OK"],
    "18264c": ["FRICTION", "EVIDENCE_HELPED", "UNPREDICTABLE"],
    "446288": ["EVIDENCE_HELPED"],
    "1282c8": ["UNPREDICTABLE"],
    "292f67": ["SPEED_VALUE"],
    "84cc0d": ["FRICTION"],
    "6e5744": ["SELECTIVE_OK"],
    "efd5a3": ["SHALLOW_CHECK"],
    "5aeae3": ["SELECTIVE_OK", "SPEED_VALUE"],
    "7ec759": ["SPEED_VALUE", "UNCERTAIN_TRUST"],
    "84a1ca": ["RESPONSIVE", "SELECTIVE_OK"],
    "dd47c1": ["SHALLOW_CHECK", "UNCERTAIN_TRUST", "SPEED_VALUE"],
    "2cc203": ["OWN_JUDGEMENT", "UNCERTAIN_TRUST"],
    # final survey, "Was anything confusing?"
    "22448a": [],  # "no"
    "fcb4fa": ["CLARITY"],
    "c39025": ["CLARITY"],
    "6dd5aa": ["CLARITY"],
    "26f01d": ["UNPREDICTABLE"],
    "08ce78": ["CLARITY"],
    # 08-Dec session (JSON export)
    "f2caf5": ["SKILL_GAP"],  # "that idk python lol"
    "5f0f59": ["SKILL_GAP"],  # "idk its just idk programming"
}

s = pd.read_csv(IN / "surveys.csv")
rows = []
for r in s.itertuples():
    for src, col in (("post_condition_comment", "r_comment"), ("final_confusing", "r_confusing")):
        txt = getattr(r, col)
        if isinstance(txt, str) and txt.strip():
            key = r.id[-6:]
            rows.append({"survey_suffix": key, "participant": r.participantId, "condition": r.condition if isinstance(r.condition, str) else "",
                         "source": src, "text": txt.strip(), "themes": ";".join(CODES[key])})
df = pd.DataFrame(rows)
assert set(df.survey_suffix) == set(CODES), set(df.survey_suffix) ^ set(CODES)

# sentence-level duplicate detection across participants
sent = df.assign(sent=df.text.str.split(r"(?<=[.!?])\s+")).explode("sent")
sent["norm"] = sent.sent.str.lower().str.replace(r"[^a-z ]", "", regex=True).str.split().str.join(" ")
sent = sent[sent.norm.str.len() > 0]
dup = sent.groupby("norm").participant.nunique()
dup_norms = set(dup[dup > 1].index)
df["contains_sentence_repeated_by_other_participant"] = df.survey_suffix.map(
    sent.assign(d=sent.norm.isin(dup_norms)).groupby("survey_suffix").d.any())
df.to_csv(REPO / "research_phase3/tables/qualitative_coding.csv", index=False)
pd.DataFrame({"sentence_normalised": sorted(dup_norms), "n_participants": [int(dup[n]) for n in sorted(dup_norms)]}) \
    .to_csv(REPO / "research_phase3/tables/qualitative_repeated_sentences.csv", index=False)

ex = df.assign(theme=df.themes.str.split(";")).explode("theme")
ex = ex[ex.theme.notna() & (ex.theme != "")]
out = []
for code, (name, definition, incl) in THEMES.items():
    t = ex[ex.theme == code]
    out.append({"code": code, "theme": name, "definition": definition, "inclusion_exclusion": incl,
                "sources": ";".join(sorted(t.source.unique())), "n_responses": len(t), "n_participants": t.participant.nunique(),
                "n_direct": int((t.condition == "direct").sum()), "n_always": int((t.condition == "always").sum()),
                "n_adaptive": int((t.condition == "adaptive").sum()), "n_final": int((t.source == "final_confusing").sum()),
                "example_quotes": " | ".join(t.text.head(3))})
pd.DataFrame(out).sort_values("n_participants", ascending=False).to_csv(REPO / "research_phase3/tables/qualitative_themes.csv", index=False)
print(pd.DataFrame(out)[["code", "n_responses", "n_participants", "n_direct", "n_always", "n_adaptive", "n_final"]].to_string())
print(f"{len(df)} responses from {df.participant.nunique()} participants; {len(dup_norms)} sentences appear verbatim for >1 participant; "
      f"{int(df.contains_sentence_repeated_by_other_participant.sum())} responses contain one")
