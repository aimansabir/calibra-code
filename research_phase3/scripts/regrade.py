"""Independent re-grading of every submitted solution.

Runs each attempt's recorded finalCode against the task's full test list
(visible + hidden) with the study's own public/harness.py under CPython,
in a separate subprocess with a timeout. The server graded with the same
harness under Pyodide, so results should agree with the recorded
visiblePassed / hiddenPassed / finalCorrect columns.

Usage: python3 -I research_phase3/scripts/regrade.py <attempts.csv> <out.csv>
"""
import csv
import json
import subprocess
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
HARNESS = (REPO / "public" / "harness.py").read_text()
RUNNER = HARNESS + "\nimport sys, json\nd = json.load(sys.stdin)\nprint(run_tests(d['code'], json.dumps(d['tests'])))\n"


def tests_for(task_id):
    return json.loads((REPO / "tasks" / task_id / "task.json").read_text())["tests"]


def grade(code, tests):
    try:
        out = subprocess.run([sys.executable, "-I", "-c", RUNNER], input=json.dumps({"code": code, "tests": tests}),
                             capture_output=True, text=True, timeout=10)
        res = json.loads(out.stdout.strip().splitlines()[-1])["results"]
    except Exception as e:  # timeout or crash: count every test as failed
        return None, str(e)
    vis = [r for r in res if not r.get("hidden")]
    hid = [r for r in res if r.get("hidden")]
    return (sum(r["passed"] for r in vis), len(vis), sum(r["passed"] for r in hid), len(hid)), None


def main(src, dst):
    csv.field_size_limit(10**8)
    rows = list(csv.DictReader(open(src, newline="", encoding="utf-8")))
    out = []
    for r in rows:
        g, err = grade(r["finalCode"], tests_for(r["taskId"]))
        vp, vt, hp, ht = g if g else (0, 0, 0, 0)
        rec_correct = r["finalCorrect"].strip().lower() == "true"
        out.append({
            "attemptId": r["id"], "taskId": r["taskId"], "role": r["role"],
            "rec_visible": f'{r["visiblePassed"]}/{r["visibleTotal"]}', "regrade_visible": f"{vp}/{vt}",
            "rec_hidden": f'{r["hiddenPassed"]}/{r["hiddenTotal"]}', "regrade_hidden": f"{hp}/{ht}",
            "rec_finalCorrect": rec_correct, "regrade_finalCorrect": bool(g) and vp == vt and hp == ht,
            "match": f'{r["visiblePassed"]}/{r["visibleTotal"]}' == f"{vp}/{vt}" and f'{r["hiddenPassed"]}/{r["hiddenTotal"]}' == f"{hp}/{ht}"
                     and rec_correct == (bool(g) and vp == vt and hp == ht),
            "error": err or "",
        })
    with open(dst, "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(out[0]))
        w.writeheader()
        w.writerows(out)
    n_match = sum(o["match"] for o in out)
    print(f"re-graded {len(out)} attempts: {n_match} agree with the recorded grading, {len(out) - n_match} differ")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
