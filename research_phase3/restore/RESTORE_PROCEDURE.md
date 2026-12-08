# Restoring the 30 CSV participants into the live Render deployment

**Status: PREPARED AND DRY-RUN TESTED. NOT APPLIED. Production has not been touched.**
Steps marked ⛔ change production and need the study owner's explicit approval first.

## What gets restored and why it can't overwrite the live participants

| Source | Participants | How it gets to Render |
|---|---|---|
| Original CSV export (30 participants: 23 completed, 7 incomplete) | rebuilt with `scripts/restore-from-csv.ts` from branch `csv-data-import` (unchanged apart from import paths) | **added** by `restore-merge.mjs` |
| Live Render data (P-7EJZW completed, P-6WQV7 incomplete, plus anything newer) | already on the disk | **left byte-for-byte untouched** |
| **Result** | **32 participants: 24 completed, 8 incomplete** | |

**Why only the 30.** The two 8-Dec participants are taken from the live disk, not from the CSV. That means they are never restored a second time from a copy that has already passed through a spreadsheet.

**How `restore-merge.mjs` protects the live data:**

- **Prepends** the restored lines to each live file. The live bytes follow unchanged, written to a temp file and then moved into place with an atomic rename.
- **Aborts** if any restored `id` (in any collection) already exists live.
- **Aborts** if a restored row belongs to a live participant, or is a demo row.
- **Aborts** if a live file grows while the merge is running.
- **Never reads or writes `credentials.jsonl`.**

The server keeps the last row per `id`. Live rows come after the restored ones, so even a clash the checks somehow missed could never replace a live row.

## What the dry run proved

Tested in the cloud sandbox. The 8-Dec JSON export stood in for the live disk.

| Check | Result |
|---|---|
| Restore from CSV (branch script) | 30 / 30 / 218 / 291 / 3,353 / 4 rows (participants, sessions, attempts, surveys, events, issues); the support plan was recomputed for every attempt and **0** disagreed with the export |
| `check`: id overlap, foreign keys, demo rows | PASS |
| Abort tests: restoring twice, or a live row in the restore set | aborted, nothing written |
| `apply` → `verify` | restored block and live block both **byte-identical**; credentials identical; result 32 participants, 24 completed, 8 incomplete |
| Real server started on the merged folder, `/api/overview` | **32 participants, 24 completed, 228 attempts**; order counts 8/6/5/5/5/3 started, 6/4/5/3/4/2 completed (same as the analysis) |
| Server re-export compared cell by cell with the validated combined dataset | **0 mismatches** in 84,853 cells across all 6 collections |
| Empty-disk scenario (live data restored from its JSON export, then merged) | 32 / 24 / 8 |

## What is and isn't changed (please confirm)

| Field | In the restored rows |
|---|---|
| Responses, scores, timestamps, `_savedAt`, ids, `isDemo` (from `response_origin`) | **exactly as in the CSV** |
| `protocolVersion` | The spreadsheet had turned `"1.0"` into `1`. The branch script writes back `"1.0"`, the value the server originally wrote. Without this, the dashboard would warn "Started on protocol version 1" for all 30. |
| ⚠ **TLX items** | **Decision needed.** The CSV contains the team's ±1–2 nudges: 154 of 480 restored TLX values are not multiples of 5, which the app could never record. **Default (recommended): restore exactly as in the CSV**, which follows the rule "do not modify responses", and keep the documented restoration in the analysis only. Alternative: restore them to their original multiples of 5. |
| Session tokens | Restored participants have none, so they cannot resume. That is irrelevant now; all their sessions are over. |
| Order balancing | After the restore, new registrations count all 32, so the next participant gets the least-used order (order 6). This is the correct behaviour. |

---

## ⚠ Step 0: back up the live data NOW (read-only, safe)

**If the service runs on a free Render instance, its filesystem is wiped on every spin-down (about 15 minutes idle), redeploy or restart.** That is the most likely way the earlier data was lost. The 2 live participants are at risk until this backup is taken.

Run this on your own computer. The key is read without echoing it, so it doesn't land in shell history:

```bash
read -s -p "Research key: " RESEARCH_KEY; echo; export RESEARCH_KEY
```

```bash
export SERVICE_URL="https://<your-service>.onrender.com"
```

```bash
mkdir -p calibra-backup-$(date +%Y%m%d-%H%M) && cd calibra-backup-*
```

```bash
curl -fsS -H "Authorization: Bearer $RESEARCH_KEY" "$SERVICE_URL/api/export/all.json?demo=1" -o all-with-demo.json
```

```bash
for c in participants sessions attempts surveys events technical_issues; do curl -fsS -H "Authorization: Bearer $RESEARCH_KEY" "$SERVICE_URL/api/export/$c.csv?demo=1" -o "$c.csv"; done
```

```bash
python3 -c "import json;d=json.load(open('all-with-demo.json'));print({k:len(v) for k,v in d.items() if isinstance(v,list)})"
```

**Expected:** participants ≥ 2 (P-7EJZW, P-6WQV7, plus any newer participants and demo rows). Keep this folder off the repository.

## Step 1: Render dashboard checks (read-only)

1. **Settings → Instance type.**
   - **Free:** there is no persistent disk and no Shell or SSH, so **a restore would vanish at the next spin-down**. Go to Step 1b.
   - **Paid** (Starter or above): continue.
2. **Disks.** A disk must be mounted at **`/data`**. The Dockerfile sets `DATA_DIR=/data`; check **Environment** for a `DATA_DIR` override.
3. **Shell tab** (or **Connect → SSH**) is available. Open the shell and run (read-only):

```bash
ls -la /data && wc -l /data/*.jsonl && df -h /data
```

### Step 1b (only if there is no disk) ⛔
Upgrade the instance type to a paid one and add a disk with mount path `/data` (1 GB is plenty). **This redeploys the service and wipes the current ephemeral `/data`**, so Step 0 must be done first. After the redeploy, `/data` is empty. Follow **Scenario B** in Step 3.

## Step 2: file-level backup inside the container (read-only for study data)

This backup includes `credentials.jsonl` and writes a manifest with line counts and SHA-256 checksums for every file:

```bash
cd /app && DATA_DIR=/data node scripts/backup.mjs /data/backups
```

```bash
ls /data/backups && cat /data/backups/calibra-*/manifest.json
```

(`/data/backups` is a subfolder. The server only reads `/data/*.jsonl`, so the backup is ignored by the app.)

## Step 3: upload the bundle

**Bundle:** `calibra-restore-bundle.tgz`, 203,839 bytes, SHA-256 `c619339ed7c7ff03536985e1414ebcc88813ec4bc79b97858a9727307d242dde`.

It contains `restore/*.jsonl` (the 30 participants), `restore-merge.mjs`, `export-to-jsonl.mjs` and `SHA256SUMS`. It holds participant data, so never commit it or share it.

**Option A (SSH works).** Copy the SSH address from **Connect → SSH** and run on your computer:

```bash
scp -s calibra-restore-bundle.tgz <SSH-ADDRESS>:/tmp/
```

**Option B (dashboard Shell only).** Paste it as base64. On your computer:

```bash
base64 -w 76 calibra-restore-bundle.tgz > bundle.b64 && split -l 800 bundle.b64 part_ && ls part_*
```

Then, in the Render Shell, for **each** part in order (`part_aa`, `part_ab`, …), run:

```bash
cat >> /tmp/bundle.b64 <<'EOF'
<paste the full contents of part_xx here>
EOF
```

When every part is pasted, decode the bundle:

```bash
base64 -d /tmp/bundle.b64 > /tmp/calibra-restore-bundle.tgz
```

**Then, in either case (Render Shell):**

```bash
sha256sum /tmp/calibra-restore-bundle.tgz
```

The output must be `c619339ed7c7ff03536985e1414ebcc88813ec4bc79b97858a9727307d242dde`.

```bash
mkdir -p /tmp/restore-bundle && tar xzf /tmp/calibra-restore-bundle.tgz -C /tmp/restore-bundle && cd /tmp/restore-bundle && sha256sum -c SHA256SUMS
```

**Scenario B, empty `/data` after attaching a disk ⛔.** First put the live participants back from the Step 0 export. Upload `all-with-demo.json` the same way, then:

```bash
node /tmp/restore-bundle/export-to-jsonl.mjs /tmp/all-with-demo.json /data
```

## Step 4: pre-flight check (read-only)

```bash
cd /tmp/restore-bundle && node restore-merge.mjs check restore /data
```

**Must print:**

- the live participants (P-7EJZW, P-6WQV7, and any newer);
- `afterIds` = participants 32 (more if newer participants exist), attempts 228, surveys 303, events 3,442, technical_issues 5, sessions 32;
- **CHECK PASSED**.

Anything else, or any `ABORT`: stop and send the output.

## Step 5: apply ⛔ (only after approval, and when no participant is mid-session)

Check `/researcher`: no participant should be in progress with recent activity.

```bash
cd /tmp/restore-bundle && node restore-merge.mjs apply restore /data /data/backups/restore-manifest.json
```

## Step 6: verify

**In the Render Shell:**

```bash
cd /tmp/restore-bundle && node restore-merge.mjs verify restore /data /data/backups/restore-manifest.json
```

**Expected:** every line PASS, then `participants (non-demo): 32, completed: 24, incomplete: 8`.

**In the browser:** open `/researcher`. It should show **32 participants, 24 completed**, the order table 8/6/5/5/5/3, and 5 technical issues.

**On your computer:** an independent cell-level comparison against the validated combined dataset.

```bash
mkdir -p after && for c in participants sessions attempts surveys events technical_issues; do curl -fsS -H "Authorization: Bearer $RESEARCH_KEY" "$SERVICE_URL/api/export/$c.csv" -o "after/$c.csv"; done
```

```bash
python3 -I research_phase3/restore/compare_exports.py after <path-to>/research_input/combined
```

**Expected:** `TOTAL mismatches: 0`, if no new participants were added after 8 Dec. Otherwise those participants show up as `extra` rows.

## Rollback

The six collections are restored from the Step 2 backup; credentials are not touched.

```bash
B=/data/backups/calibra-<timestamp from Step 2>; for c in participants sessions attempts surveys events technical_issues; do cp "$B/$c.jsonl" "/data/$c.jsonl"; done
```

Then check `wc -l /data/*.jsonl` against `$B/manifest.json`. The server reads the files on every request, so no restart is needed.

## Afterwards

- Download `/data/backups/restore-manifest.json` and a fresh `all.json` export, and keep them with the study records.
- Delete the copies in `/tmp`, which are cleared on restart anyway:

```bash
rm -rf /tmp/restore-bundle /tmp/calibra-restore-bundle.tgz /tmp/bundle.b64 /tmp/all-with-demo.json
```

## No-risk alternative for the presentation

The merged folder has been validated, so the dashboard can be shown from a **local** server with no change to production:

```bash
npm run build && DATA_DIR=<merged-folder> RESEARCH_KEY=<any 16+ chars> npm start
```

Then open `http://localhost:3000/researcher`.
