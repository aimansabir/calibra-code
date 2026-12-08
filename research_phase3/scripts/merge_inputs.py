"""Combine the CSV export (sessions up to 01 Dec 2026, recovered after the server data loss) with the JSON export
downloaded from the live dashboard on 08 Dec 2026 (the two sessions recorded that day).

The JSON rows are flattened exactly as server/app.ts flatten() does for CSV exports, then appended.
Inputs are read-only; the combined folder is a derived artefact.
Usage: python3 -I merge_inputs.py <csv_dir> <json_file> <out_dir>
"""
import json
import sys
from pathlib import Path

import pandas as pd

csv_dir, json_file, out = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
out.mkdir(parents=True, exist_ok=True)
J = json.loads(json_file.read_text())


def flatten(r):
    r = dict(r)
    responses, scores, signals, support = r.pop("responses", None), r.pop("scores", None), r.pop("signals", None), r.pop("support", None)
    is_demo = r.pop("isDemo", None)
    o = {k: (json.dumps(v, separators=(",", ":")) if isinstance(v, (dict, list)) else v) for k, v in r.items()}
    if isinstance(is_demo, bool):
        o["response_origin"] = "demonstration" if is_demo else "study"
    for k, v in (signals or {}).items():
        o[f"signal_{k}"] = v
    if support:
        o.update({"support_level": support["level"], "support_activity": support["activity"], "support_score": support["score"],
                  "support_patchWithheld": support["patchWithheld"], "support_reasons": "; ".join(support.get("reasons") or [])})
    for k, v in (responses or {}).items():
        o[f"r_{k}"] = v
    for k, v in (scores or {}).items():
        o[f"score_{k}"] = v
    return o


report = {}
for name in ["participants", "sessions", "attempts", "events", "surveys", "technical_issues"]:
    # Only an empty cell is missing: a participant answer like "None" must stay text.
    old = pd.read_csv(csv_dir / f"{name}.csv", keep_default_na=False, na_values=[""])
    new = pd.DataFrame([flatten(r) for r in J.get(name, [])])
    clash = set(old.id) & set(new.id) if len(new) else set()
    assert not clash, f"{name}: ids present in both exports {clash}"
    comb = pd.concat([old, new], ignore_index=True, sort=False)
    comb.to_csv(out / f"{name}.csv", index=False)
    report[name] = {"csv_rows": len(old), "json_rows": len(new), "combined": len(comb), "new_columns": sorted(set(new.columns) - set(old.columns))}
(out / "MERGE_REPORT.json").write_text(json.dumps({"csv_dir": str(csv_dir), "json_file": str(json_file), "json_exportedAt": J.get("exportedAt"),
                                                   "collections": report}, indent=2))
print(json.dumps(report, indent=1))
