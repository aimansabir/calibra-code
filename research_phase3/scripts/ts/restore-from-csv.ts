// Rebuilds the server's data folder from the six researcher CSV exports.
//   npx tsx scripts/restore-from-csv.ts <folder with the CSVs> [data dir]
// Undoes what the CSV export does: nested objects come back from their prefixed
// columns (signal_, support_, r_, score_), JSON cells are parsed, numbers and
// booleans get their types back, and response_origin becomes isDemo again.
// Every row keeps its original _savedAt, so the dashboard shows the real timeline.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { supportFor } from '../../../src/study/adaptive';
import { getTask } from '../../../src/study/tasks';
import type { AdaptiveSignals, Condition } from '../../../src/study/types';
import { PROTOCOL_VERSION } from '../../../server/version';

const [inDir, outDir = 'data'] = process.argv.slice(2);
if (!inDir) throw new Error('Usage: tsx scripts/restore-from-csv.ts <csv folder> [data dir]');

type Row = Record<string, string>;
type Obj = Record<string, unknown>;

function parseCsv(text: string): Row[] {
  text = text.replace(/^﻿/, '');
  const records: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') (cell += '"'), i++;
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') row.push(cell), (cell = '');
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell), records.push(row), (row = []), (cell = '');
    } else cell += ch;
  }
  if (cell || row.length) row.push(cell), records.push(row);
  const [header, ...body] = records.filter((r) => r.some((c) => c !== ''));
  return body.map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] ?? ''])));
}

const read = (c: string) => {
  const f = join(inDir, `${c}.csv`);
  return existsSync(f) ? parseCsv(readFileSync(f, 'utf8')) : [];
};

// Converters. Empty cells were null (or absent) in the original data.
const str = (v: string) => (v === '' ? null : v);
const num = (v: string) => (v === '' ? null : Number(v));
const bool = (v: string) => (v === '' ? null : /^true$/i.test(v));
const json = (v: string) => (v === '' ? null : JSON.parse(v));
// Spreadsheet programs turn "1.0" into "1"; the server only ever wrote PROTOCOL_VERSION.
const protocol = (v: string) => (v === '' ? null : Number(v) === Number(PROTOCOL_VERSION) ? PROTOCOL_VERSION : v);
const isDemo = (r: Row) => /^demo/i.test(r.response_origin ?? '');

function typed(r: Row, spec: Record<string, (v: string) => unknown>, { dropEmpty = [] as string[] } = {}) {
  const out: Obj = {};
  for (const [k, v] of Object.entries(r)) {
    if (k === 'response_origin' || /^(signal_|support_|r_|score_)/.test(k)) continue;
    if (dropEmpty.includes(k) && v === '') continue;
    out[k] = k === 'protocolVersion' ? protocol(v) : (spec[k] ?? str)(v);
  }
  out.isDemo = isDemo(r);
  return out;
}

const prefixed = (r: Row, p: string, conv: (k: string, v: string) => unknown) =>
  Object.fromEntries(Object.entries(r).filter(([k, v]) => k.startsWith(p) && v !== '').map(([k, v]) => [k.slice(p.length), conv(k.slice(p.length), v)]));

const problems: string[] = [];

// ---- participants ----
const participants = read('participants').map((r) =>
  typed(
    r,
    { pythonConfidence: num, consent: bool, orderIndex: num, conditionOrder: json, pairByCondition: json, proficiencyScore: num, proficiencyAnswers: json },
    { dropEmpty: ['proficiencyScore', 'proficiency', 'proficiencyAnswers', 'completedAt'] },
  ),
);

// ---- sessions ----
const sessions = read('sessions').map((r) => typed(r, { stepIndex: num, current: json }));

// ---- attempts ----
const attempts = read('attempts').map((r) => {
  const a = typed(r, {
    block: num, indexInBlock: num, difficulty: num, completionMs: num, suspectedLine: num,
    verificationCorrect: bool, decisionHistory: json, finalMatchesPatch: bool,
    visiblePassed: num, visibleTotal: num, hiddenPassed: num, hiddenTotal: num, finalCorrect: bool,
    codeRuns: num, testRuns: num, testRunsAfterAdvice: num, evidenceViews: num, edits: num,
  });
  if (a.decisionHistory == null) a.decisionHistory = [];
  const sig = prefixed(r, 'signal_', (k, v) => (['disagreement', 'uncertain', 'recentUncritical'].includes(k) ? bool(v) : ['staticWarnings', 'difficulty'].includes(k) ? num(v) : v));
  a.signals = Object.keys(sig).length ? sig : null;
  if (r.support_level) {
    // The export kept level, activity, score, patchWithheld and reasons. The rest
    // follows from the rules, so recompute the plan and check it agrees.
    const condition = (r.role === 'practice' ? 'practice' : r.condition) as Condition | 'practice';
    const plan = supportFor(condition, a.signals as unknown as AdaptiveSignals, getTask(r.taskId));
    const exported = { level: r.support_level, activity: r.support_activity, score: num(r.support_score), patchWithheld: bool(r.support_patchWithheld), reasons: r.support_reasons ? r.support_reasons.split('; ') : [] };
    const same = plan.level === exported.level && plan.activity === exported.activity && plan.score === exported.score && plan.patchWithheld === exported.patchWithheld && plan.reasons.join('; ') === exported.reasons.join('; ');
    if (!same) problems.push(`attempt ${r.id}: exported support differs from the rules; kept the exported values`);
    a.support = { condition, ...exported, showComparison: plan.showComparison, showEvidence: plan.showEvidence };
  } else a.support = null;
  return a;
});

// ---- surveys ----
const TEXT_ANSWERS = /^(prefer_|useful$|interruptions$|confusing$)/;
const surveys = read('surveys').map((r) => {
  const s = typed(r, { block: num });
  s.responses = prefixed(r, 'r_', (k, v) => (TEXT_ANSWERS.test(k) ? v : Number.isFinite(Number(v)) ? Number(v) : v));
  s.scores = prefixed(r, 'score_', (_k, v) => Number(v));
  return s;
});

// ---- events ----
const events = read('events').map((r) => {
  const e = typed(r, { stepIndex: num, block: num, indexInBlock: num, receivedAtStepIndex: num, payload: json });
  if (e.payload == null) e.payload = {};
  return e;
});

// ---- technical issues ----
const issues = read('technical_issues').map((r) => typed(r, { block: num, indexInBlock: num, stepIndex: num, exclude: bool, removed: bool }));

// Write in the order the server saved them.
mkdirSync(outDir, { recursive: true });
const write = (c: string, rows: Obj[]) => {
  const f = join(outDir, `${c}.jsonl`);
  if (existsSync(f) && readFileSync(f, 'utf8').trim()) throw new Error(`${f} already has data; restore into an empty folder.`);
  rows.sort((a, b) => String(a._savedAt ?? '').localeCompare(String(b._savedAt ?? '')));
  writeFileSync(f, rows.map((r) => JSON.stringify(r)).join('\n') + (rows.length ? '\n' : ''));
  console.log(`${c}: ${rows.length} rows`);
};
write('participants', participants);
write('sessions', sessions);
write('attempts', attempts);
write('surveys', surveys);
write('events', events);
write('technical_issues', issues);
if (problems.length) console.log(`\n${problems.length} note(s):\n` + problems.join('\n'));
