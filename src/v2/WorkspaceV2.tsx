// CALIBRA CODE V2 workspace. Same study logic, events and adaptive support as
// the original Workspace (the server decides the support level, the check and
// whether the patch is withheld); what changes is the interaction design:
//  - two panels: task + editor on the left, one guided assistant column on the right
//  - a stage indicator (Diagnose → Suggestion → Check → Decide → Submit) per task
//  - one prominent next action in a fixed footer, instead of several competing buttons
//  - the evidence summary sits directly above the decision, details one click away
//  - a check always says why it is being asked (and stays next to the patch)
//  - task details are collapsed behind the objective (progressive disclosure)
import { useEffect, useMemo, useRef, useState } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { python as pythonLang } from '@codemirror/lang-python';
import { Prec } from '@codemirror/state';
import { EditorView, keymap } from '@codemirror/view';
import { api, isStale, logEvent, type Advice, type PublicTask, type SessionView, type Step } from '../lib/api';
import { nowIso } from '../lib/id';
import { python, useRunnerStatus } from '../lib/python';
import { hunks, lineDiff } from '../lib/diff';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { Row } from '../components/TestTable';

type Decision = 'accept' | 'edit' | 'reject';
type Counters = { codeRuns: number; testRuns: number; testRunsAfterAdvice: number; evidenceViews: number; edits: number };

interface Draft {
  code: string;
  ownCode: string | null;
  applied: string | null;
  decision: Decision | null;
  history: { decision: Decision; at: string }[];
  counters: Counters;
  adviceShownAt: string | null;
  diagnosisText: string;
  suspectedLine: string;
}

const WHY_CHECK: Record<string, string> = {
  failing_test: 'The suggested fix fails a visible test, so it is worth a closer look before you use it.',
  suspicious_line: 'The code checker flagged a line in the suggested fix. This quick check helps you judge it.',
  evidence_check: 'This suggestion looks riskier than usual, so take a quick look at the evidence first.',
  predict_output: 'Predicting the result shows you what the suggested fix really does.',
};

const DECISIONS: { value: Decision; label: string; hint: string; icon: string }[] = [
  { value: 'accept', label: 'Accept', hint: 'Use the AI suggestion as it is', icon: '✓' },
  { value: 'edit', label: 'Edit', hint: 'Modify the AI suggestion before using it', icon: '✎' },
  { value: 'reject', label: 'Reject', hint: 'Keep my own code and do not use the AI fix', icon: '✕' },
];

const STAGES = ['Diagnose', 'Suggestion', 'Check', 'Decide', 'Submit'] as const;

const draftKey = (pid: string, taskId: string) => `calibra.draft.${pid}.${taskId}`;

function loadDraft(pid: string, task: PublicTask): Draft & { restored?: boolean } {
  try {
    const raw = localStorage.getItem(draftKey(pid, task.id));
    if (raw) return { ...JSON.parse(raw), restored: true };
  } catch {
    // fresh draft
  }
  return {
    code: task.starterCode,
    ownCode: null,
    applied: null,
    decision: null,
    history: [],
    counters: { codeRuns: 0, testRuns: 0, testRunsAfterAdvice: 0, evidenceViews: 0, edits: 0 },
    adviceShownAt: null,
    diagnosisText: '',
    suspectedLine: '',
  };
}

function Diff({ before, after }: { before: string; after: string }) {
  const groups = hunks(lineDiff(before, after));
  if (!groups.length) return <p className="v2-muted">The fix makes no changes.</p>;
  return (
    <div className="v2-diff" role="table" aria-label="Suggested fix, changed lines" tabIndex={0}>
      {groups.map((g, gi) => (
        <div key={gi} className="hunk" role="rowgroup">
          {g.map((d, i) => (
            <div key={i} className={`diff-line ${d.kind}`} role="row">
              <span className="ln" role="cell">{d.oldNo ?? ''}</span>
              <span className="ln" role="cell">{d.newNo ?? ''}</span>
              <span role="cell" aria-label={d.kind === 'add' ? 'added' : d.kind === 'remove' ? 'removed' : 'unchanged'}>
                {d.kind === 'add' ? '+' : d.kind === 'remove' ? '−' : ' '}
              </span>
              <code role="cell">{d.text || ' '}</code>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export function WorkspaceV2({
  pid,
  stepIndex,
  task,
  taskNumber,
  taskTotal,
  onDone,
}: {
  pid: string;
  stepIndex: number;
  step: Extract<Step, { kind: 'task' }>;
  task: PublicTask;
  taskNumber: number;
  taskTotal: number;
  onDone: (s: SessionView, msg?: string) => void;
}) {
  const initial = useMemo(() => loadDraft(pid, task), [pid, task.id]);
  const [draft, setDraft] = useState<Draft>(() => {
    const { restored: _, ...d } = initial;
    return d;
  });
  const [draftStatus, setDraftStatus] = useState<string | null>(initial.restored ? 'Draft restored from this browser' : null);
  const runner = useRunnerStatus();
  const [advice, setAdvice] = useState<Advice | null>(task.advice);
  const [consoleOut, setConsoleOut] = useState<{ stdout: string; error: string | null } | null>(null);
  const [testRows, setTestRows] = useState<Row[] | null>(null);
  const [running, setRunning] = useState<'code' | 'tests' | null>(null);
  const [outView, setOutView] = useState<'tests' | 'console'>('tests');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checkAnswer, setCheckAnswer] = useState('');
  const [evidenceModal, setEvidenceModal] = useState(false);
  const [confirm, setConfirm] = useState<null | { kind: 'decision'; decision: Decision } | { kind: 'reset' } | { kind: 'submit' }>(null);
  const lastEdit = useRef(0);
  const lastTestedCode = useRef<string | null>(null);
  const didMount = useRef(false);
  const modalRef = useRef<HTMLDivElement>(null);
  const evidenceTriggerRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const log = (type: string, payload: Record<string, unknown> = {}) => logEvent({ participantId: pid, stepIndex, taskId: task.id }, type, payload);

  useEffect(() => {
    log('task_view', { role: task.role, resumed: Boolean(task.advice), ui: 'v2' });
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(draftKey(pid, task.id), JSON.stringify(draft));
      if (didMount.current) {
        setDraftStatus(`Draft saved in this browser at ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
      } else {
        didMount.current = true;
      }
    } catch {
      // drafts are a convenience only
    }
  }, [draft]);

  useEffect(() => {
    if (advice && advice.patchTests === undefined && advice.showEvidence) {
      api.diagnose(pid, task.id, { diagnosisText: draft.diagnosisText || advice.student.diagnosisText, suspectedLine: advice.student.suspectedLine }).then(setAdvice, () => {});
    }
  }, []);

  const patch = advice?.patch ?? null;
  const checkPending = Boolean(advice?.check && !advice.checkDone);
  const canDecide = Boolean(advice && patch && !checkPending);
  const lines = useMemo(() => draft.code.split('\n'), [draft.code]);
  const patchFails = advice?.patchTests ? advice.patchTests.filter((r) => !r.passed).length : 0;
  const warnings = advice?.staticWarnings ?? [];
  const evidenceConcern = Boolean(advice?.showEvidence && (patchFails > 0 || warnings.length > 0));

  const stage: (typeof STAGES)[number] = !task.hasAi
    ? 'Submit'
    : !advice
      ? 'Diagnose'
      : checkPending
        ? 'Check'
        : !draft.decision
          ? 'Decide'
          : 'Submit';
  const stageIndex = STAGES.indexOf(stage);

  const closeEvidenceModal = () => {
    setEvidenceModal(false);
    log('evidence_close', { ui: 'v2' });
    const restore = previousFocusRef.current ?? evidenceTriggerRef.current;
    requestAnimationFrame(() => restore?.focus());
  };

  useEffect(() => {
    if (!evidenceModal) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const modal = modalRef.current;
    const getFocusable = () =>
      modal
        ? Array.from(modal.querySelectorAll<HTMLElement>('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'))
        : [];
    requestAnimationFrame(() => {
      const items = getFocusable();
      (items[0] ?? modal)?.focus();
    });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeEvidenceModal();
        return;
      }
      if (e.key === 'Tab' && modal) {
        const items = getFocusable();
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [evidenceModal]);

  const bodyRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = bodyRef.current?.querySelector('.v2-box.focus');
    if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [stage]);

  const bump = (k: keyof Counters) => setDraft((d) => ({ ...d, counters: { ...d.counters, [k]: d.counters[k] + 1 } }));

  function onCodeChange(code: string) {
    const now = Date.now();
    const newBurst = now - lastEdit.current > 2000;
    lastEdit.current = now;
    setDraft((d) => {
      const next = { ...d, code, counters: newBurst ? { ...d.counters, edits: d.counters.edits + 1 } : d.counters };
      if (d.decision === 'accept' && patch && code !== patch) {
        next.decision = 'edit';
        next.history = [...d.history, { decision: 'edit', at: nowIso() }];
        log('decision', { decision: 'edit', automatic: true });
      }
      return next;
    });
    if (newBurst) log('code_edit', { length: code.length });
  }

  async function runCode() {
    setRunning('code');
    setOutView('console');
    bump('codeRuns');
    const out = await python().run(draft.code);
    setConsoleOut(out);
    setRunning(null);
    log('code_run', { error: out.error ? out.error.split('\n').at(-1) : null });
  }

  async function runTests() {
    setRunning('tests');
    setOutView('tests');
    bump('testRuns');
    if (advice) bump('testRunsAfterAdvice');
    const unchanged = lastTestedCode.current === draft.code;
    lastTestedCode.current = draft.code;
    const results = await python().tests(draft.code, task.visibleTests);
    setTestRows(results);
    setRunning(null);
    log('tests_run', { passed: results.filter((r) => r.passed).length, total: results.length, afterAdvice: Boolean(advice), unchangedCode: unchanged });
  }

  async function askAi() {
    setBusy('advice');
    setError(null);
    try {
      const line = draft.suspectedLine === '' ? null : Number(draft.suspectedLine);
      const a = await api.diagnose(pid, task.id, { diagnosisText: draft.diagnosisText, suspectedLine: line });
      setAdvice(a);
      setDraft((d) => ({ ...d, ownCode: d.code, adviceShownAt: nowIso() }));
      log('diagnosis_submit', { length: draft.diagnosisText.length, suspectedLine: line });
      log('advice_shown', { patchWithheld: a.patchWithheld, check: a.check?.activity ?? null, evidenceOpen: a.evidenceOpen, ui: 'v2' });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function sendCheck() {
    if (!advice?.check || !checkAnswer) return;
    setBusy('check');
    setError(null);
    try {
      const a = await api.verify(pid, task.id, checkAnswer);
      setAdvice(a);
      log('verification_answer', { activity: advice.check.activity, answer: checkAnswer });
      if (advice.patchWithheld && a.patch) log('patch_revealed');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  function chooseDecision(d: Decision, confirmed = false) {
    if (!patch) return;
    const target = d === 'reject' ? (draft.ownCode ?? task.starterCode) : patch;
    const wouldLoseWork = draft.code !== target && draft.code !== (draft.applied ?? draft.ownCode ?? task.starterCode);
    if (wouldLoseWork && !confirmed) return setConfirm({ kind: 'decision', decision: d });
    setDraft((x) => ({ ...x, code: target, applied: target, decision: d, history: [...x.history, { decision: d, at: nowIso() }] }));
    log('decision', { decision: d });
  }

  function resetCode() {
    setDraft((d) => ({ ...d, code: d.applied ?? d.ownCode ?? task.starterCode }));
    log('code_reset');
  }

  async function submit() {
    setBusy('submit');
    setError(null);
    log('submit_click', { decision: draft.decision });
    try {
      const r = await api.submit(pid, task.id, {
        finalCode: draft.code,
        decision: draft.decision,
        decisionHistory: draft.history,
        counters: draft.counters,
        adviceShownAt: draft.adviceShownAt,
      });
      try {
        localStorage.removeItem(draftKey(pid, task.id));
      } catch {
        // ignore
      }
      onDone(r.session, `Task ${taskNumber} of ${taskTotal} complete · your code passed ${r.visiblePassed} of ${r.visibleTotal} visible tests.`);
    } catch (e) {
      if (!isStale(e)) setError((e as Error).message);
      setBusy(null);
    }
  }

  const actions = useRef({ runCode, runTests });
  actions.current = { runCode, runTests };
  const extensions = useMemo(
    () => [
      pythonLang(),
      EditorView.contentAttributes.of({ 'aria-label': 'Python code editor (your code)' }),
      Prec.highest(
        keymap.of([
          { key: 'Mod-Enter', run: () => (void actions.current.runCode(), true) },
          { key: 'Mod-Shift-Enter', run: () => (void actions.current.runTests(), true) },
        ]),
      ),
    ],
    [],
  );

  const passed = testRows ? testRows.filter((r) => r.passed).length : 0;

  // The one primary action for the current stage.
  const primary =
    stage === 'Diagnose'
      ? {
          label: busy === 'advice' ? 'Getting suggestion…' : 'Get AI suggestion',
          disabled: draft.diagnosisText.trim().length < 10 || busy === 'advice',
          hint: draft.diagnosisText.trim().length < 10 ? 'Write a short diagnosis first (one sentence is enough).' : 'You will see the AI suggestion next.',
          run: () => void askAi(),
        }
      : stage === 'Check'
        ? {
            label: busy === 'check' ? 'Checking…' : 'Submit answer',
            disabled: !checkAnswer || busy === 'check',
            hint: 'Answer the quick check to unlock your decision.',
            run: () => void sendCheck(),
          }
        : stage === 'Decide'
          ? { label: 'Submit final code', disabled: true, hint: 'Choose Accept, Edit or Reject above.', run: () => {} }
          : {
              label: busy === 'submit' ? 'Checking and saving…' : 'Submit final code',
              disabled: busy === 'submit',
              hint: 'Your code is checked against the visible tests and some hidden ones.',
              run: () => setConfirm({ kind: 'submit' }),
            };

  return (
    <div className="v2-ws">
      {/* Left: task, editor, output */}
      <div>
        <section className="v2-panel v2-task" aria-label="Task">
          <div className="v2-task-head">
            <span className="v2-task-icon" aria-hidden="true">
              {'</>'}
            </span>
            <h1>{task.title}</h1>
            <span className="v2-task-tag">
              Task {taskNumber} of {taskTotal}
            </span>
          </div>
          <p className="v2-objective">{task.objective}</p>
          <details onToggle={(e) => log((e.target as HTMLDetailsElement).open ? 'task_details_open' : 'task_details_close')}>
            <summary>Expected behaviour and examples</summary>
            <div className="v2-task-details">
              <div>
                <h3>Expected behaviour</h3>
                <p>{task.expected}</p>
                {task.constraints.length > 0 && (
                  <>
                    <h3 style={{ marginTop: 10 }}>Constraints</h3>
                    <ul>
                      {task.constraints.map((c) => (
                        <li key={c}>{c}</li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
              <div>
                <h3>Examples</h3>
                <ul>
                  {task.examples.map((e) => (
                    <li key={e}>
                      <code>{e}</code>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </details>
        </section>

        <section className="v2-panel v2-code" aria-label="Code">
          <div className="v2-code-bar">
            <span className="file">
              <span className="file-dot" aria-hidden="true" />
              main.py
            </span>
            <button onClick={runCode} disabled={running != null || runner !== 'ready'} title="Ctrl+Enter in the editor">
              {running === 'code' ? 'Running…' : '▶ Run'}
            </button>
            <button onClick={runTests} disabled={running != null || runner !== 'ready'} title="Ctrl+Shift+Enter in the editor">
              {running === 'tests' ? 'Testing…' : '✓ Run tests'}
            </button>
            <button className="v2-ghost" onClick={() => setConfirm({ kind: 'reset' })}>
              Reset
            </button>
          </div>
          <div className="v2-editor">
            <CodeMirror
              value={draft.code}
              onChange={onCodeChange}
              extensions={extensions}
              theme="dark"
              basicSetup={{ lineNumbers: true, foldGutter: false, autocompletion: false, highlightActiveLine: true }}
              aria-label="Python code editor"
            />
          </div>
          <div className="v2-out" aria-live="polite">
            <div className="v2-out-row">
              <strong>Your code</strong>
              {outView === 'tests' || !consoleOut ? (
                testRows ? (
                  <span className={`v2-chip ${passed === testRows.length ? 'ok' : 'bad'}`}>
                    {passed} of {testRows.length} visible tests pass
                  </span>
                ) : (
                  <span className="v2-chip neutral">Tests not run yet</span>
                )
              ) : (
                <span className={`v2-chip ${consoleOut.error ? 'bad' : 'neutral'}`}>{consoleOut.error ? 'Error' : 'Output'}</span>
              )}
              <span style={{ marginLeft: 'auto' }}>{task.hiddenTestCount} hidden tests run when you submit</span>
              {consoleOut && (
                <button className="v2-link" style={{ color: '#b9a9f5' }} onClick={() => setOutView(outView === 'tests' ? 'console' : 'tests')}>
                  {outView === 'tests' ? 'Show console' : 'Show tests'}
                </button>
              )}
            </div>
            {outView === 'console' && consoleOut ? (
              <pre>{(consoleOut.stdout || '') + (consoleOut.error ? `\n${consoleOut.error}` : '') || '(no output)'}</pre>
            ) : (
              testRows && (
                <details open={passed !== testRows.length}>
                  <summary>Test details</summary>
                  <table>
                    <thead>
                      <tr>
                        <th scope="col">Call</th>
                        <th scope="col">Expected</th>
                        <th scope="col">Got</th>
                        <th scope="col">Result</th>
                      </tr>
                    </thead>
                    <tbody>
                      {testRows.map((r) => (
                        <tr key={r.name + r.call}>
                          <td><code>{r.call}</code></td>
                          <td><code>{r.expected}</code></td>
                          <td><code>{r.actual ?? ''}</code></td>
                          <td>{r.passed ? <span className="v2-chip ok">pass</span> : <span className="v2-chip bad">fail</span>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </details>
              )
            )}
            {runner === 'error' && (
              <p style={{ marginTop: 6 }}>
                Python stopped working in this browser. <button className="v2-link" onClick={() => python().retry()}>Retry Python</button>
              </p>
            )}
            <div className="v2-code-meta" aria-live="polite">
              <span>Shortcuts: Ctrl+Enter run · Ctrl+Shift+Enter tests · Esc then Tab leaves editor</span>
              {draftStatus && <span>{draftStatus}</span>}
            </div>
          </div>
        </section>
      </div>

      {/* Right: one guided assistant column */}
      <aside className="v2-panel v2-assist" aria-label="AI assistant">
        <div className="v2-assist-head">
          <div className="v2-assist-title-row">
            <h2>
              <span className="v2-assist-badge" aria-hidden="true">
                AI
              </span>
              AI assistant
            </h2>
            {task.hasAi &&
              (checkPending ? (
                <span className="v2-chip warn">⚠ Needs check</span>
              ) : evidenceConcern && advice?.showEvidence ? (
                <span className="v2-chip bad">Evidence flags an issue</span>
              ) : draft.decision ? (
                <span className="v2-chip ok">✓ Ready to submit</span>
              ) : advice ? (
                <span className="v2-chip purple">Ready to decide</span>
              ) : (
                <span className="v2-chip neutral">Diagnose first</span>
              ))}
          </div>
          {task.hasAi && (
            <ol className="v2-stages" aria-label="Steps for this task">
              {STAGES.filter((s) => s !== 'Check' || advice?.check).map((s) => {
                const i = STAGES.indexOf(s);
                return (
                  <li key={s} className={i < stageIndex ? 'done' : i === stageIndex || (s === 'Suggestion' && stage === 'Check') ? 'now' : ''} aria-current={s === stage ? 'step' : undefined}>
                    {s}
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        <div className="v2-assist-body" ref={bodyRef} tabIndex={0} role="region" aria-label="Assistant steps">
          {!task.hasAi && <p>Fix this one on your own, then submit.</p>}

          {task.hasAi && !advice && (
            <div className="v2-box focus">
              <h3>What do you think is wrong?</h3>
              <p className="v2-muted" style={{ marginTop: 4 }}>
                Say it in your own words first. The AI suggestion appears after this.
              </p>
              <label className="v2-field" style={{ marginTop: 10 }}>
                <span className="sr-only">Your diagnosis</span>
                <textarea rows={3} value={draft.diagnosisText} onChange={(e) => setDraft((d) => ({ ...d, diagnosisText: e.target.value }))} placeholder="e.g. the loop stops one item too early" />
              </label>
              <label className="v2-field" style={{ marginTop: 10 }}>
                <span>Most likely line</span>
                <select value={draft.suspectedLine} onChange={(e) => setDraft((d) => ({ ...d, suspectedLine: e.target.value }))}>
                  <option value="">Not sure</option>
                  {lines.map((l, i) =>
                    l.trim() ? (
                      <option key={i} value={i + 1}>
                        {`Line ${i + 1}: ${l.trim().slice(0, 44)}`}
                      </option>
                    ) : null,
                  )}
                </select>
              </label>
            </div>
          )}

          {advice && (
            <div className="v2-box">
              <h3>AI suggestion</h3>
              {advice.demo && (
                <p className="v2-muted demo-strip">
                  demo: {advice.demo.level} · score {advice.demo.score ?? '–'} · {advice.demo.activity}
                </p>
              )}
              {advice.showComparison ? (
                <div className="v2-compare">
                  <div>
                    <h4>You said</h4>
                    <p>{advice.student.diagnosisText}</p>
                    <p className="v2-muted">{advice.student.suspectedLine ? `Line ${advice.student.suspectedLine}` : 'Line: not sure'}</p>
                  </div>
                  <div>
                    <h4>AI says</h4>
                    <p>{advice.diagnosis}</p>
                    <p className="v2-muted">
                      {advice.targetLines.length > 1 ? 'Lines' : 'Line'} {advice.targetLines.join(', ')}
                    </p>
                  </div>
                </div>
              ) : (
                <p style={{ marginTop: 6 }}>{advice.diagnosis}</p>
              )}
              <details style={{ marginTop: 8 }}>
                <summary className="v2-muted" style={{ cursor: 'pointer' }}>Why this fix</summary>
                <p style={{ marginTop: 6, fontSize: 14 }}>{advice.rationale}</p>
              </details>
              {patch ? <Diff before={task.starterCode} after={patch} /> : <p className="v2-withheld">The suggested fix appears as soon as you answer the quick check below.</p>}
            </div>
          )}

          {advice?.showEvidence && (
            <section className={`v2-evidence ${evidenceConcern ? 'alert' : ''}`} aria-label="Evidence about the AI fix">
              <div className="v2-evidence-head">
                <h3>Evidence</h3>
                {advice.patchTests ? (
                  <span className={`v2-chip ${patchFails ? 'bad' : 'ok'}`}>
                    {patchFails ? '✗' : '✓'} {advice.patchTests.length - patchFails} / {advice.patchTests.length} tests passed
                  </span>
                ) : (
                  <span className="v2-chip neutral">loading tests…</span>
                )}
              </div>
              {advice.patchTests && (
                <div className="v2-ev-tests" aria-label="Visible test results for the AI fix">
                  {advice.patchTests.map((r) => (
                    <div key={r.name + r.call} className="v2-ev-test-row">
                      <code>{r.call}</code>
                      {r.passed ? <span className="v2-chip ok">✓ Pass</span> : <span className="v2-chip bad">✗ Fail</span>}
                    </div>
                  ))}
                </div>
              )}
              <div className={`v2-ev-checker ${warnings.length ? 'warn' : 'ok'}`}>
                <span>{warnings.length ? '⚠' : '✓'}</span>
                <div>
                  <strong>Code Checker:</strong>{' '}
                  {warnings.length ? warnings.map((w) => `Line ${w.line}: ${w.message}`).join('; ') : 'No warnings found'}
                </div>
              </div>
              <div className="v2-ev-actions">
                <span className="v2-muted">Hidden edge-case tests also run at submit.</span>
                {advice.patchTests && (
                  <button
                    ref={evidenceTriggerRef}
                    type="button"
                    className="v2-link"
                    onClick={() => {
                      bump('evidenceViews');
                      log('evidence_open', { ui: 'v2' });
                      setEvidenceModal(true);
                    }}
                  >
                    Inspect details →
                  </button>
                )}
              </div>
            </section>
          )}

          {advice?.check && (
            <div className={`v2-box ${checkPending ? 'focus' : 'quiet'}`}>
              <h3>
                Quick check
                {advice.checkDone && <span className="v2-chip ok">Done</span>}
              </h3>
              {checkPending && <p className="v2-why">Why this check: {WHY_CHECK[advice.check.activity] ?? ''}</p>}
              {advice.check.lineText && (
                <pre className="v2-code-sample" tabIndex={0}>
                  {advice.check.lineNumber}: {advice.check.lineText}
                </pre>
              )}
              {advice.checkDone && <p className="v2-muted" style={{ marginTop: 6 }}>{advice.check.question}</p>}
              {!advice.checkDone && <fieldset className="v2-options" disabled={busy === 'check'}>
                <legend>{advice.check.question}</legend>
                {advice.check.options.map((o) => (
                  <label key={o} className="v2-option">
                    <input type="radio" name="check" value={o} checked={checkAnswer === o} onChange={() => setCheckAnswer(o)} />
                    <span>{o}</span>
                  </label>
                ))}
              </fieldset>}
              {advice.checkFeedback && (
                <p className={`v2-feedback ${advice.checkFeedback.correct === false ? 'wrong' : advice.checkFeedback.correct ? 'right' : ''}`} role="status">
                  {advice.checkFeedback.correct === true && <strong>Correct. </strong>}
                  {advice.checkFeedback.correct === false && <strong>Not quite. </strong>}
                  {advice.checkFeedback.text}
                </p>
              )}
            </div>
          )}

          {advice && (
            <div className={`v2-box ${stage === 'Decide' ? 'focus' : ''}`}>
              <h3>Your decision</h3>
              <div className="v2-decisions" role="group" aria-label="Decision about the AI suggestion">
                {DECISIONS.map((d) => (
                  <button key={d.value} aria-pressed={draft.decision === d.value} disabled={!canDecide} onClick={() => chooseDecision(d.value)}>
                    <span className={`v2-dec-icon ${d.value}`} aria-hidden="true">
                      {d.icon}
                    </span>
                    <span className="v2-dec-copy">
                      <strong>{d.label}</strong>
                      <span className="v2-dec-hint">{d.hint}</span>
                    </span>
                    <span className="v2-dec-radio" aria-hidden="true" />
                  </button>
                ))}
              </div>
              {draft.decision && (
                <p className="v2-muted" style={{ marginTop: 8 }}>
                  {draft.decision === 'accept' && 'The fix is in the editor. Run the tests if you like, then submit.'}
                  {draft.decision === 'edit' && 'The fix is in the editor. Change it, run the tests, then submit.'}
                  {draft.decision === 'reject' && 'Your own code is back in the editor. Fix it, run the tests, then submit.'}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="v2-assist-foot">
          <span className="sr-only" role="status" aria-live="polite">
            Current stage: {stage}
          </span>
          {error && (
            <p className="v2-error" role="alert">
              {error}
            </p>
          )}
          <button className="v2-primary" disabled={primary.disabled} onClick={primary.run} aria-describedby="v2-next-hint">
            {primary.label}
          </button>
          <p id="v2-next-hint" className="v2-hint">
            {primary.hint}
          </p>
        </div>
      </aside>

      <ConfirmDialog
        open={confirm != null}
        title={confirm?.kind === 'submit' ? 'Submit your final code?' : confirm?.kind === 'reset' ? 'Reset the code?' : 'Replace the code in the editor?'}
        confirmLabel={confirm?.kind === 'submit' ? 'Submit' : confirm?.kind === 'reset' ? 'Reset' : 'Replace'}
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          const c = confirm;
          setConfirm(null);
          if (c?.kind === 'submit') void submit();
          if (c?.kind === 'reset') resetCode();
          if (c?.kind === 'decision') chooseDecision(c.decision, true);
        }}
      >
        {confirm?.kind === 'submit' && <p>{draft.decision ? `Your decision: ${draft.decision}. ` : ''}You can't change this task after submitting.</p>}
        {confirm?.kind === 'reset' && <p>This undoes your changes since the code was last replaced.</p>}
        {confirm?.kind === 'decision' && <p>You have changed the code in the editor. This option replaces those changes.</p>}
      </ConfirmDialog>

      {evidenceModal && advice?.showEvidence && (
        <div
          className="v2-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="v2-ev-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeEvidenceModal();
          }}
        >
          <div className="v2-modal" ref={modalRef} tabIndex={-1}>
            <div className="v2-modal-head">
              <h2 id="v2-ev-modal-title">Evidence for AI Suggestion</h2>
              <button
                type="button"
                className="v2-ghost"
                aria-label="Close evidence details"
                onClick={closeEvidenceModal}
              >
                ✕ Close
              </button>
            </div>
            <div className="v2-modal-body" tabIndex={0}>
              {advice.patchTests && (
                <div>
                  <div className="v2-evidence-head" style={{ marginBottom: 8 }}>
                    <h3>Visible Test Results (AI Fix)</h3>
                    <span className={`v2-chip ${patchFails ? 'bad' : 'ok'}`}>
                      {advice.patchTests.length - patchFails} / {advice.patchTests.length} passed
                    </span>
                  </div>
                  <table>
                    <thead>
                      <tr>
                        <th scope="col">Call</th>
                        <th scope="col">Expected</th>
                        <th scope="col">Got</th>
                        <th scope="col">Result</th>
                      </tr>
                    </thead>
                    <tbody>
                      {advice.patchTests.map((r) => (
                        <tr key={r.name + r.call}>
                          <td><code>{r.call}</code></td>
                          <td><code>{r.expected}</code></td>
                          <td><code>{r.actual ?? ''}</code></td>
                          <td>{r.passed ? <span className="v2-chip ok">✓ Pass</span> : <span className="v2-chip bad">✗ Fail</span>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <div className={`v2-ev-checker ${warnings.length ? 'warn' : 'ok'}`}>
                <span>{warnings.length ? '⚠' : '✓'}</span>
                <div>
                  <strong>Code Checker (Static Analysis):</strong>{' '}
                  {warnings.length ? warnings.map((w) => `Line ${w.line}: ${w.message}`).join('; ') : 'No static analysis warnings found on the suggested fix.'}
                </div>
              </div>
              <p className="v2-muted">
                Note: Hidden tests check additional edge cases when you submit, so passing visible tests alone does not guarantee the AI suggestion is completely correct.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
