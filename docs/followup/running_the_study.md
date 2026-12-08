# Running the follow-up study (researcher guide)

Everything below is PowerShell on the researcher's Windows laptop, from the project folder.

## 0. One-time setup

```powershell
cd C:\Users\Bilal\Documents\calibra-code
git checkout phase-four-v2
git pull
npm ci
npm run build
python -m pip install --user matplotlib    # optional: PNG figures (SVG figures work without it)
```

## 1. Start the follow-up server

```powershell
powershell -ExecutionPolicy Bypass -File scripts\ux-start.ps1
```

What it does:

- Serves the built app on **port 3100** with `STUDY_MODE=ux`: the bare address opens the follow-up study, and original-study registrations are refused.
- Writes data only to **`ux-data\`** (never `data\`, which holds the original study; the server refuses to start in ux mode if pointed at it).
- Creates **`.env.ux`** with a random research key the first time (gitignored). Read it with `Get-Content .env.ux`.
- Takes a checksummed backup to `backups\ux\` every 10 minutes and once more when you stop it (Ctrl+C). Add `-SecondCopy "D:\calibra-ux-backups"` (USB stick or a OneDrive folder) to keep a second copy elsewhere.
- Prints the links:

| Who | Link |
|---|---|
| Participant on this laptop (in-person sessions) | `http://localhost:3100/` |
| Participant on the same Wi-Fi | `http://<laptop-IP>:3100/` (printed; allow Node.js through the firewall when Windows asks) |
| Researcher dashboard | `http://localhost:3100/researcher` → paste the key from `.env.ux` → Load |

The researcher key is never part of any link. The participant link gives no access to the dashboard or exports.

Keep the window open and the laptop plugged in with sleep disabled while anyone is taking part.

## 2. Remote participants (public HTTPS link)

**Status: not tested by the assistant** (installing the tunnel tool needs your approval). Do these steps yourself and test before sending:

```powershell
winget install --id Cloudflare.cloudflared      # one time
powershell -ExecutionPolicy Bypass -File scripts\ux-start.ps1 -Tunnel
```

The script prints `PUBLIC participant link: https://<random>.trycloudflare.com/`. Before sending it:

1. Open it on your phone **on mobile data** (not the same Wi-Fi) and check the welcome page loads.
2. On a laptop, open it in a private window with `?demo=1` added and complete the first task (Python must say "Python ready"), so you know the code runner loads through the tunnel.
3. Then send the plain link (without `demo=1`).

Risks: the link only works while the laptop, the server and the tunnel run; it changes every time the tunnel restarts; free quick tunnels have no uptime guarantee. Participants who lose connection keep their work in the browser and resume when the link works again (same browser).

### Hosted alternative (only if you need it running without the laptop)

Create a **new, separate** service — never redeploy or change the original study's Render service, whose data could be lost:

- Render → New → Web Service → this repo, branch `phase-four-v2`, Docker runtime.
- Environment: `NODE_ENV=production`, `STUDY_MODE=ux`, `DATA_DIR=/var/data/ux`, `RESEARCH_KEY=<new 24+ character key>` (not the original study's key).
- **Attach a persistent disk mounted at `/var/data`** (paid instance). Without a disk, Render's free tier loses every file when the instance restarts or sleeps after ~15 minutes idle.
- If you nevertheless use a free instance, export after **every** participant: `powershell -ExecutionPolicy Bypass -File scripts\ux-backup.ps1 -Server https://<service>.onrender.com` (asks for the key), and accept that a participant in progress during a restart is lost.

## 3. Participant IDs and interface order

- The welcome page suggests a random anonymous ID (`P-XXXXX`). Participants keep it, or you tell them one to type (e.g. `F01`–`F06`). Never names or student numbers. Duplicate IDs are refused.
- Interface order is assigned automatically to the least-used order (3 × V1→V2, 3 × V2→V1). Watch the dashboard's "Follow-up usability study" table. To fill a specific order (e.g. after a dropout), open `/?order=1` (V1→V2) or `/?order=2` (V2→V1) yourself before the participant starts. Participants never choose.
- Reloading or closing the tab is safe: progress resumes in the same browser.

## 4. Practice run (demo mode)

Open `http://localhost:3100/?demo=1` (add `&order=2` for the other order). Demo sessions are marked, shown with a "Demo mode" strip, ignored for order balancing and excluded from exports and the analysis.

## 5. After every participant: back up

```powershell
powershell -ExecutionPolicy Bypass -File scripts\ux-backup.ps1 -SecondCopy "D:\calibra-ux-backups"
```

Each backup folder has a `manifest.json` with line counts and SHA-256 checksums. Backups, `ux-data\`, exports and results are gitignored; never commit them or upload them anywhere public.

Exports are also on the dashboard (CSV/JSON per collection, or `all.json`). From the command line:

```powershell
$key = ((Get-Content .env.ux) -replace '^RESEARCH_KEY=','')
Invoke-WebRequest http://localhost:3100/api/export/all.json -Headers @{ Authorization = "Bearer $key" } -OutFile backups\ux\calibra-ux-export.json
```

## 6. Analysis

```powershell
python analysis\ux_followup.py ux-data ux-results docs\followup\observer.csv
```

(For a hosted copy, pass the export file instead of `ux-data`.) Output in `ux-results\`: `ux_summary.md`, `ux_summary.json`, paired participant rows, paired differences, aggregate table, by-task-set and by-order tables, questionnaire scoring check, exclusion/participant-flow report, validation report and figures. Then rebuild the result slides:

```powershell
python analysis\build_followup_slides.py ux-results docs\followup\screenshots docs\followup\followup_section.pptx
```

## 7. Checks before recruiting (already run on this branch)

```powershell
npm run typecheck
npm test                                  # unit + server tests
npm run test:e2e                          # builds, then all Playwright tests incl. both follow-up orders
$env:CAPTURE='1'; npx playwright test e2e/capture.spec.ts; Remove-Item Env:CAPTURE   # screenshots + axe scans
```
