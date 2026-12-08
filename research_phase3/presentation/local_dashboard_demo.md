# Showing the researcher dashboard with all 32 participants (local, offline)

Render is on the free tier: its files are wiped on every restart, and there is no shell to restore data
into. So for the presentation, run the **same dashboard on your laptop** with the validated merged data.
Nothing on Render changes.

## What you need

- Node.js 22.13 or newer (`node -v`).
- The project on the `phase-three-analysis` branch (clone it, or download the ZIP from GitHub).
- `calibra-local-dashboard-data.zip`, sent to you in the chat. It is **not** in GitHub: it holds participant
  data, and the repository is public. Keep it on your laptop only.

The data folder is the tested merge: the 30 CSV participants plus the 2 live sessions of 8 Dec,
giving 32 participants (24 completed, 8 incomplete) and 228 attempts. This was checked by loading it into a
fresh local server: `/api/overview` reported `participants 32, completed 24, attempts 228`.

## Steps (do them tonight, not in class)

1. Unzip `calibra-local-dashboard-data.zip`. You get a folder `calibra-dashboard-data` with six `.jsonl` files.
2. In the project folder, install and build once (needs internet, takes a few minutes):

```bash
npm install
```

```bash
npm run build
```

3. Start the server on the data folder (replace the path with where you unzipped it; any key of 16+ characters works):

```bash
DATA_DIR=/path/to/calibra-dashboard-data RESEARCH_KEY=calibra-local-demo-2026 npm start
```

   On Windows PowerShell:

```powershell
$env:DATA_DIR="C:\path\to\calibra-dashboard-data"; $env:RESEARCH_KEY="calibra-local-demo-2026"; npm start
```

4. Open `http://localhost:3000/researcher` and enter the key `calibra-local-demo-2026`.
5. Check the header shows **32 participants, 24 completed** before you leave home.

## In class (30 seconds, only if asked or in the viva)

- Say: "The live server is on Render's free tier, which wipes its disk on restart, so we show the full
  validated dataset from a local copy of the same dashboard."
- Show the participant count and the condition-order balance; do not open individual comments on the
  projector (they are participant data).
- Close the server with `Ctrl+C` afterwards.

## Notes

- The server writes a `credentials.jsonl` into the data folder the first time; that is normal.
- Work on a **copy** of the data folder if you want to keep the original zip contents untouched.
- If `npm run build` fails, the deck's backup slide and the recorded demo video still cover the product.
