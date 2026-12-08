"""Cell-level comparison: CSVs exported by a server running on the merged data folder vs the
validated combined dataset (original CSVs + flattened 8-Dec JSON). Usage:
  python3 -I compare_exports.py <export_dir> <combined_dir>"""
import sys, json, math
import pandas as pd
exp_dir, ref_dir = sys.argv[1], sys.argv[2]
def norm(v):
    if v is None or (isinstance(v, float) and math.isnan(v)) or v == "": return None
    s = str(v)
    try:
        j = json.loads(s)
        if isinstance(j, (list, dict)): return json.dumps(j, sort_keys=True)
        if isinstance(j, bool): return str(j).lower()
        if isinstance(j, (int, float)): return round(float(j), 9)
    except Exception: pass
    if s.lower() in ("true", "false"): return s.lower()
    return s
total_bad = 0
for c in ["participants", "sessions", "attempts", "surveys", "events", "technical_issues"]:
    e = pd.read_csv(f"{exp_dir}/{c}.csv", dtype=str, keep_default_na=False)
    r = pd.read_csv(f"{ref_dir}/{c}.csv", dtype=str, keep_default_na=False)
    ids_e, ids_r = set(e.id), set(r.id)
    cols = [x for x in r.columns if x in e.columns]
    only_r = [x for x in r.columns if x not in e.columns]; only_e = [x for x in e.columns if x not in r.columns]
    e, r = e.set_index("id"), r.set_index("id")
    bad = []
    for i in ids_r & ids_e:
        for col in cols:
            if col == "id": continue
            a, b = norm(e.at[i, col]), norm(r.at[i, col])
            if a != b: bad.append((i, col, b, a))
    total_bad += len(bad) + len(ids_e ^ ids_r)
    print(f"{c}: rows export={len(ids_e)} reference={len(ids_r)} missing={len(ids_r-ids_e)} extra={len(ids_e-ids_r)} "
          f"cells compared={len(ids_r & ids_e)*(len(cols)-1)} mismatches={len(bad)} cols_only_in_ref={only_r} cols_only_in_export={only_e}")
    for x in bad[:5]: print("   ", x)
    if bad:
        print("    mismatch columns:", pd.Series([x[1] for x in bad]).value_counts().to_dict())
print("TOTAL mismatches:", total_bad)
