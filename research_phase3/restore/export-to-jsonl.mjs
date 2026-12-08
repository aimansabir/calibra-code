// Turns a researcher export (GET /api/export/all.json?demo=1) back into the six .jsonl
// collection files, rows written exactly as exported (including _savedAt and isDemo).
// Only needed if the live disk is empty (e.g. a free Render instance that spun down, or a
// disk attached after the backup), so the live participants must be restored from the backup.
//   node export-to-jsonl.mjs <calibra-export.json> <outDir>
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
const [file, outDir] = process.argv.slice(2);
if (!file || !outDir) { console.error('usage: node export-to-jsonl.mjs <export.json> <outDir>'); process.exit(2); }
const d = JSON.parse(readFileSync(file, 'utf8'));
mkdirSync(outDir, { recursive: true });
for (const c of ['participants', 'sessions', 'attempts', 'surveys', 'events', 'technical_issues']) {
  if (!Array.isArray(d[c])) { console.error(`ABORT: export has no ${c} array`); process.exit(1); }
  const f = join(outDir, `${c}.jsonl`);
  if (existsSync(f) && readFileSync(f, 'utf8').trim()) { console.error(`ABORT: ${f} is not empty`); process.exit(1); }
  writeFileSync(f, d[c].map((r) => JSON.stringify(r)).join('\n') + (d[c].length ? '\n' : ''));
  console.log(`${c}: ${d[c].length} rows`);
}
