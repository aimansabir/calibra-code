// Merges the 30 participants rebuilt from the CSV export (scripts/restore-from-csv.ts on the
// csv-data-import branch) into a live CALIBRA CODE data folder WITHOUT touching the live rows.
//
//   node restore-merge.mjs check  <restoreDir> <dataDir>   read-only: validates and prints the plan
//   node restore-merge.mjs apply  <restoreDir> <dataDir> [manifest.json]   writes: restored lines are PREPENDED to each
//                                                          live file (live bytes kept verbatim, after them)
//   node restore-merge.mjs verify <restoreDir> <dataDir> <manifest.json>
//                                                          read-only: proves the result = restore + live
//
// Dependency-free (Node >= 18) so it runs inside the Render container.
// Guarantees, each enforced as a hard abort:
//  - all six exportable collections are handled; credentials.jsonl is never read or written;
//  - no id in the restore set exists in the live data (so the live participants cannot be
//    overwritten: the server keeps the LAST row per id, and live rows come after restored ones);
//  - every restored row belongs to a restored participant and none is a demo row;
//  - rows are written byte-for-byte as produced by restore-from-csv.ts (no field is changed,
//    including responses, timestamps, scores, _savedAt and isDemo);
//  - a live file that grows while merging aborts that collection (rerun when no session is active).
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync, renameSync, statSync, openSync, fsyncSync, closeSync } from 'node:fs';
import { join } from 'node:path';

const COLLECTIONS = ['participants', 'sessions', 'attempts', 'surveys', 'events', 'technical_issues'];
const [mode, restoreDir, dataDir, manifestPath] = process.argv.slice(2);
if (!['check', 'apply', 'verify'].includes(mode) || !restoreDir || !dataDir) {
  console.error('usage: node restore-merge.mjs check|apply|verify <restoreDir> <dataDir> [manifest.json]');
  process.exit(2);
}
const sha = (b) => createHash('sha256').update(b).digest('hex');
const die = (msg) => { console.error('ABORT: ' + msg); process.exit(1); };
const raw = (dir, c) => (existsSync(join(dir, `${c}.jsonl`)) ? readFileSync(join(dir, `${c}.jsonl`)) : Buffer.alloc(0));
const lines = (buf) => buf.toString('utf8').split('\n').filter((l) => l.trim());
const parse = (buf, where, strict) =>
  lines(buf).flatMap((l, i) => {
    try { return [JSON.parse(l)]; } catch { if (strict) die(`${where}: line ${i + 1} is not valid JSON`); return []; }
  });

// Same semantics as server/store.ts read(): last row per id wins (participants are merged).
function latest(rows, c) {
  const m = new Map();
  for (const r of rows) m.set(String(r.id), c === 'participants' ? { ...m.get(String(r.id)), ...r } : r);
  return [...m.values()];
}

function summarise(dir, strict) {
  const out = {};
  for (const c of COLLECTIONS) {
    const buf = raw(dir, c);
    const rows = parse(buf, `${dir}/${c}.jsonl`, strict);
    out[c] = { buf, rows, ids: new Set(rows.map((r) => String(r.id))), latest: latest(rows, c) };
  }
  return out;
}

if (mode === 'verify') {
  if (!manifestPath) die('verify needs the manifest written by apply');
  const m = JSON.parse(readFileSync(manifestPath, 'utf8'));
  let ok = true;
  for (const c of COLLECTIONS) {
    const now = raw(dataDir, c);
    const e = m.collections[c];
    const head = now.subarray(0, e.restoreBytes), mid = now.subarray(e.restoreBytes, e.restoreBytes + e.liveBytes);
    const checks = [
      ['restored block byte-identical', sha(head) === e.restoreSha256],
      ['live block byte-identical', sha(mid) === e.liveSha256],
      ['size >= restore + live', now.length >= e.restoreBytes + e.liveBytes],
    ];
    for (const [name, pass] of checks) { if (!pass) ok = false; console.log(`${pass ? 'PASS' : 'FAIL'}  ${c}: ${name}`); }
    if (now.length > e.restoreBytes + e.liveBytes) console.log(`note  ${c}: ${now.length - e.restoreBytes - e.liveBytes} bytes appended by the server since apply (new activity)`);
  }
  const s = summarise(dataDir, false);
  const real = s.participants.latest.filter((p) => !p.isDemo);
  console.log(`\nparticipants (non-demo): ${real.length}, completed: ${real.filter((p) => p.completedAt).length}, incomplete: ${real.filter((p) => !p.completedAt).length}`);
  process.exit(ok ? 0 : 1);
}

// ---- check / apply ----
const R = summarise(restoreDir, true);
const L = summarise(dataDir, false);
const restoredPids = new Set(R.participants.rows.map((r) => String(r.id)));
const livePids = new Set(L.participants.rows.map((r) => String(r.id)));

if (existsSync(join(restoreDir, 'credentials.jsonl'))) die('restore set must not contain credentials.jsonl');
if (R.participants.ids.size !== R.participants.rows.length) die('restore set has duplicate participant ids');
for (const c of COLLECTIONS) {
  if (R[c].ids.size !== R[c].rows.length) die(`restore set ${c} has duplicate ids`);
  const clash = [...R[c].ids].filter((id) => L[c].ids.has(id));
  if (clash.length) die(`${c}: ${clash.length} restore id(s) already exist live, e.g. ${clash.slice(0, 3).join(', ')}`);
  for (const r of R[c].rows) {
    if (r.isDemo) die(`${c} ${r.id}: restore set contains a demo row`);
    const pid = c === 'participants' ? r.id : r.participantId;
    if (!restoredPids.has(String(pid))) die(`${c} ${r.id}: participantId ${pid} is not a restored participant`);
    if (livePids.has(String(pid))) die(`${c} ${r.id}: belongs to a LIVE participant ${pid}`);
  }
}
// sessions use the participant id as their id
for (const id of R.sessions.ids) if (!restoredPids.has(id)) die(`session ${id} has no restored participant`);

const plan = {};
for (const c of COLLECTIONS) {
  plan[c] = {
    restoreRows: R[c].rows.length, liveLines: lines(L[c].buf).length, liveIds: L[c].ids.size,
    afterIds: R[c].ids.size + L[c].ids.size,
    restoreBytes: R[c].buf.length, restoreSha256: sha(R[c].buf), liveBytes: L[c].buf.length, liveSha256: sha(L[c].buf),
  };
}
const livePart = L.participants.latest.filter((p) => !p.isDemo);
console.log(`live participants (non-demo): ${livePart.length} [${livePart.map((p) => p.id).join(', ')}], demo: ${L.participants.latest.length - livePart.length}`);
console.log(`restore participants: ${R.participants.rows.length} (completed ${R.participants.rows.filter((p) => p.completedAt).length})`);
console.table(Object.fromEntries(COLLECTIONS.map((c) => [c, { restore: plan[c].restoreRows, liveIds: plan[c].liveIds, afterIds: plan[c].afterIds }])));
console.log('credentials.jsonl: not touched');

if (mode === 'check') { console.log('\nCHECK PASSED (nothing written).'); process.exit(0); }

// apply: per collection, write restore + live to a temp file, then atomically rename.
const manifest = { appliedAt: new Date().toISOString(), restoreDir, dataDir, collections: {} };
for (const c of COLLECTIONS) {
  const f = join(dataDir, `${c}.jsonl`);
  const before = existsSync(f) ? statSync(f).size : 0;
  if (before !== plan[c].liveBytes) die(`${c}: live file changed since it was read; rerun when no session is active`);
  let restore = R[c].buf;
  if (restore.length && restore[restore.length - 1] !== 0x0a) restore = Buffer.concat([restore, Buffer.from('\n')]);
  const tmp = `${f}.restore-tmp`;
  writeFileSync(tmp, Buffer.concat([restore, L[c].buf]));
  const fd = openSync(tmp, 'r'); fsyncSync(fd); closeSync(fd);
  const after = existsSync(f) ? statSync(f).size : 0;
  if (after !== before) die(`${c}: live file grew during merge; temp file left at ${tmp}, live file untouched`);
  renameSync(tmp, f);
  manifest.collections[c] = { ...plan[c], restoreBytes: restore.length, restoreSha256: sha(restore) };
  console.log(`merged ${c}`);
}
const out = manifestPath || `/tmp/restore-manifest-${Date.now()}.json`;
writeFileSync(out, JSON.stringify(manifest, null, 2));
console.log(`\nAPPLIED. Manifest: ${out}\nNext: node restore-merge.mjs verify ${restoreDir} ${dataDir} ${out}`);
