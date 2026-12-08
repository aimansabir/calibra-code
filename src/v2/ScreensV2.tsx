// V2 screens for the follow-up usability study: welcome/setup (shared by both
// orders), the short V2 onboarding, the per-interface questionnaire (identical
// after V1 and V2), the final comparison, and the V2 completion debrief.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { api, type SessionView } from '../lib/api';
import { nowIso, suggestParticipantId } from '../lib/id';
import { ErrorNote, useSubmit } from '../components/Form';
import { SUS_ITEMS, UX_FINAL_CHOICES, UX_PREFERENCE_OPTIONS, UX_TARGET_ITEMS } from '../study/surveyItems';
import { EVIDENCE_PROBE_OPTIONS, PRIOR_CALIBRA_OPTIONS, PROGRESS_PROBE_OPTIONS, TEST_OWNERSHIP_OPTIONS } from '../study/uxPlan';

export function OnboardingStepper({ step }: { step: 1 | 2 | 3 }) {
  const items = [
    { n: 1, label: 'Setup' },
    { n: 2, label: 'Questions' },
    { n: 3, label: 'Start' },
  ] as const;
  return (
    <nav className="v2-stepper" aria-label="Onboarding steps">
      {items.map((item, idx) => {
        const cls = item.n < step ? 'done' : item.n === step ? 'now' : '';
        return (
          <div key={item.n} style={{ display: 'contents' }}>
            <div className={`v2-step-item ${cls}`} aria-current={item.n === step ? 'step' : undefined}>
              <span className="v2-step-circle">{item.n < step ? '✓' : item.n}</span>
              <span className="v2-step-name">{item.label}</span>
            </div>
            {idx < items.length - 1 && <span className={`v2-step-line ${item.n < step ? 'done' : ''}`} aria-hidden="true" />}
          </div>
        );
      })}
    </nav>
  );
}

export function Pills(props: { name: string; legend: ReactNode; options: string[]; value?: string; onChange: (v: string) => void; low?: string; high?: string; column?: boolean; compact?: boolean }) {
  // compact: statement and scale on one row; the anchors are shown once per section
  // (ScaleHeader) and are kept in the legend for screen readers.
  return (
    <fieldset className={`v2-q ${props.compact ? 'row' : ''}`}>
      <legend>
        {props.legend}
        {props.compact && props.low && (
          <span className="sr-only">
            {' '}
            ({props.options[0]} = {props.low.toLowerCase()}, {props.options.at(-1)} = {props.high?.toLowerCase()})
          </span>
        )}
      </legend>
      <div className="v2-scale" style={props.column ? { flexDirection: 'column', alignItems: 'stretch' } : undefined}>
        {props.low && !props.compact && <span className="anchor">{props.low}</span>}
        {props.options.map((o) => (
          <label key={o} className="v2-pill">
            <input type="radio" name={props.name} value={o} checked={props.value === o} onChange={() => props.onChange(o)} />
            <span style={props.column ? { justifyContent: 'start', borderRadius: 8 } : undefined}>{o}</span>
          </label>
        ))}
        {props.high && !props.compact && <span className="anchor">{props.high}</span>}
      </div>
    </fieldset>
  );
}

function ScaleHeader({ title, points, low, high }: { title: string; points: number; low: string; high: string }) {
  return (
    <div className="v2-scale-head">
      <h2 className="v2-section-title">{title}</h2>
      <span className="v2-scale-anchors" aria-hidden="true" style={{ width: points * 42 }}>
        <span>← {low}</span>
        <span>{high} →</span>
      </span>
    </div>
  );
}

const Err = ({ error }: { error: string | null }) =>
  error ? (
    <p className="v2-error" role="alert">
      {error}
    </p>
  ) : null;

const params = new URLSearchParams(location.search);

export function SetupV2({ onStarted }: { onStarted: (s: SessionView) => void }) {
  const isDemo = params.get('demo') === '1';
  const orderParam = params.get('order');
  const orderOverride = orderParam && /^[12]$/.test(orderParam) ? Number(orderParam) - 1 : undefined;
  const [id, setId] = useState(() => suggestParticipantId());
  const [year, setYear] = useState('');
  const [experience, setExperience] = useState('');
  const [confidence, setConfidence] = useState<string>();
  const [aiUse, setAiUse] = useState('');
  const [priorCalibraUse, setPriorCalibraUse] = useState('');
  const [consent, setConsent] = useState(false);
  const missing = [
    !id.trim() && 'ID',
    !year && 'year of study',
    !experience && 'experience',
    !confidence && 'Python confidence',
    !aiUse && 'AI tool use',
    !priorCalibraUse && 'prior Calibra Code use',
    !consent && 'consent',
  ].filter(Boolean);
  const { busy, error, run, setError } = useSubmit(async () =>
    onStarted(
      await api.register({
        id: id.trim(),
        isDemo,
        orderOverride,
        study: 'ux',
        yearOfStudy: year,
        experience,
        pythonConfidence: Number(confidence),
        aiToolUse: aiUse,
        priorCalibraUse,
        consent,
      }),
    ),
  );
  return (
    <div className="v2-page">
      {isDemo && (
        <p className="demo-strip" style={{ borderRadius: 8, marginBottom: 16 }}>
          Demo mode: marked as demo data and left out of exports.
        </p>
      )}
      <OnboardingStepper step={1} />
      <div className="v2-welcome-card">
        <div className="v2-welcome-side">
          <div>
            <span className="v2-kicker">Welcome to</span>
            <h1>Calibra Code</h1>
            <p className="v2-lead">A short study on how students review and work with AI code suggestions. About 25 minutes.</p>
            <div className="v2-feature">
              <span className="v2-feature-icon">{'</>'}</span>
              <div>
                <strong>Debug Python code</strong>
                <span>Work on four short Python debugging tasks, two in each version.</span>
              </div>
            </div>
            <div className="v2-feature">
              <span className="v2-feature-icon">AI</span>
              <div>
                <strong>Review AI suggestions</strong>
                <span>Inspect each fix and supporting evidence, then accept, edit or reject it.</span>
              </div>
            </div>
            <div className="v2-feature">
              <span className="v2-feature-icon">✓</span>
              <div>
                <strong>Share your experience</strong>
                <span>Complete one short feedback form after each version and one at the end.</span>
              </div>
            </div>
          </div>
          <p className="v2-muted">Voluntary · Anonymous ID · No impact on any grade</p>
        </div>

        <div className="v2-welcome-main">
          <h2>Study Setup</h2>
          <p className="v2-muted" style={{ marginTop: 4 }}>
            Please provide a few details to get started.
          </p>
          <form
            className="v2-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (missing.length) return setError(`Please complete: ${missing.join(', ')}.`);
              void run();
            }}
          >
            <div className="v2-form-grid">
              <div className="v2-field">
                <label htmlFor="v2-pid">Anonymous participant ID</label>
                <span className="v2-id-row">
                  <input id="v2-pid" type="text" value={id} onChange={(e) => setId(e.target.value)} maxLength={32} autoComplete="off" spellCheck={false} aria-describedby="v2-pid-help" />
                  <button type="button" onClick={() => setId(suggestParticipantId())} aria-label="Generate a new anonymous ID">
                    New
                  </button>
                </span>
                <small id="v2-pid-help">Keep this ID, or use the one the researcher gave you. Never your name or student number.</small>
              </div>
              <label className="v2-field">
                <span>Year of study</span>
                <select value={year} onChange={(e) => setYear(e.target.value)}>
                  <option value="">Select year</option>
                  {['1st year', '2nd year', '3rd year', '4th year', 'Postgraduate', 'Other'].map((y) => (
                    <option key={y}>{y}</option>
                  ))}
                </select>
              </label>
              <label className="v2-field">
                <span>Programming experience</span>
                <select value={experience} onChange={(e) => setExperience(e.target.value)}>
                  <option value="">Select your level</option>
                  {['Less than 1 year', '1 to 2 years', '2 to 4 years', 'More than 4 years'].map((y) => (
                    <option key={y}>{y}</option>
                  ))}
                </select>
              </label>
              <label className="v2-field">
                <span>Prior use of AI coding tools</span>
                <select value={aiUse} onChange={(e) => setAiUse(e.target.value)}>
                  <option value="">How often?</option>
                  {['Never', 'Rarely', 'Monthly', 'Weekly', 'Daily'].map((y) => (
                    <option key={y}>{y}</option>
                  ))}
                </select>
              </label>
            </div>
            <Pills name="confidence" legend="How confident are you writing Python?" options={['1', '2', '3', '4', '5']} low="Not at all" high="Very" value={confidence} onChange={setConfidence} />
            <Pills name="priorCalibraUse" legend="Have you used CALIBRA CODE before today?" options={[...PRIOR_CALIBRA_OPTIONS]} value={priorCalibraUse} onChange={setPriorCalibraUse} />
            <label className="v2-consent">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              <span>
                <strong>I consent to participate in this study.</strong> Participation is voluntary and I can stop at any time without penalty. It does not affect any grade; responses are stored under the anonymous ID for research by the project team and supervisor.
              </span>
            </label>
            <Err error={error} />
            <div className="v2-actions">
              <button className="v2-primary" type="submit" disabled={busy}>
                {busy ? 'Starting…' : 'Continue →'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export function IntroV2({ pid, part, onDone }: { pid: string; part: number; onDone: (s: SessionView) => void }) {
  const { busy, error, run } = useSubmit(async () => onDone(await api.finishInstructions(pid)));
  return (
    <div className="v2-page narrow">
      {part === 1 && <OnboardingStepper step={3} />}
      <div className="v2-card">
        <span className="v2-kicker">How this version works</span>
        <h1 style={{ fontSize: 28, marginTop: 6 }}>Four steps per task</h1>
        <p className="v2-lead">The assistant on the right guides you through each task, and the purple button is always your next step.</p>
        <div className="v2-steps3">
          <div>
            <b>1</b>
            <strong>Diagnose</strong>
            <span>Say what you think is wrong, in a sentence.</span>
          </div>
          <div>
            <b>2</b>
            <strong>Review</strong>
            <span>See the AI fix and the evidence for it. Sometimes a quick check comes first.</span>
          </div>
          <div>
            <b>3</b>
            <strong>Decide</strong>
            <span>Accept, edit or reject the fix. The AI is not always right.</span>
          </div>
          <div>
            <b>4</b>
            <strong>Submit</strong>
            <span>Run the tests if you like, then submit.</span>
          </div>
        </div>
        <Err error={error} />
        <div className="v2-actions" style={{ marginTop: 24 }}>
          <button className="v2-primary" onClick={run} disabled={busy}>
            {busy ? 'Loading…' : 'Start the first task →'}
          </button>
        </div>
      </div>
    </div>
  );
}

type Answers = Record<string, string>;
const key = (pid: string, step: number) => `calibra.survey.${pid}.${step}`;
function useAnswers(pid: string, stepIndex: number) {
  const [a, setA] = useState<Answers>(() => {
    try {
      return JSON.parse(localStorage.getItem(key(pid, stepIndex)) ?? '{}');
    } catch {
      return {};
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key(pid, stepIndex), JSON.stringify(a));
    } catch {
      // ignore
    }
  }, [a]);
  return { a, set: (k: string) => (v: string) => setA((x) => ({ ...x, [k]: v })) };
}

function SurveyShell(props: { pid: string; stepIndex: number; kind: string; kicker?: string; title: string; intro: string; required: string[]; answers: Answers; onDone: (s: SessionView) => void; children: ReactNode }) {
  const startedAt = useRef(nowIso());
  const { busy, error, run, setError } = useSubmit(async () => {
    const numeric = Object.fromEntries(Object.entries(props.answers).map(([k, v]) => [k, /^\d+$/.test(v) && !k.startsWith('probe_') ? Number(v) : v]));
    const next = await api.survey(props.pid, props.kind, numeric, { startedAt: startedAt.current });
    try {
      localStorage.removeItem(key(props.pid, props.stepIndex));
    } catch {
      // ignore
    }
    props.onDone(next);
  });
  const left = props.required.filter((k) => !props.answers[k]);
  return (
    <div className="v2-page narrow">
      {props.kicker && <span className="v2-kicker">{props.kicker}</span>}
      <h1 style={{ fontSize: 28, marginTop: props.kicker ? 4 : 0 }}>{props.title}</h1>
      <p className="v2-lead">{props.intro}</p>
      <form
        className="v2-card"
        style={{ marginTop: 20 }}
        onSubmit={(e) => {
          e.preventDefault();
          if (left.length) {
            setError(`Please answer every question (${left.length} left).`);
            document.querySelector<HTMLInputElement>(`[name="${left[0]}"]`)?.focus();
            return;
          }
          void run();
        }}
      >
        {props.children}
        <Err error={error} />
        <div className="v2-actions" style={{ marginTop: 16 }}>
          <span className="v2-muted" style={{ marginRight: 'auto' }}>
            {props.required.length - left.length} of {props.required.length} answered
          </span>
          <button className="v2-primary" type="submit" disabled={busy}>
            {busy ? 'Saving…' : 'Continue →'}
          </button>
        </div>
      </form>
    </div>
  );
}

export function FeedbackV2({ pid, stepIndex, part, onDone }: { pid: string; stepIndex: number; part: number; onDone: (s: SessionView) => void }) {
  const { a, set } = useAnswers(pid, stepIndex);
  const required = ['probe_progress', 'probe_evidence', 'probe_test_ownership', ...UX_TARGET_ITEMS.map((i) => i.id), ...SUS_ITEMS.map((i) => i.id)];
  const which = part === 1 ? 'first' : 'second';
  return (
    <SurveyShell
      pid={pid}
      stepIndex={stepIndex}
      kind="ux_feedback"
      kicker={`Feedback · Version ${part} of 2`}
      title={`About the ${which} version`}
      intro={`Think only about the ${which} version of the tool, the one you just used.`}
      required={required}
      answers={a}
      onDone={onDone}
    >
      <h2 className="v2-section-title" style={{ marginTop: 0 }}>Three quick checks on what you saw</h2>
      <Pills name="probe_progress" legend="Based on the progress display in this session, how many coding tasks remain after this questionnaire?" options={PROGRESS_PROBE_OPTIONS} value={a.probe_progress} onChange={set('probe_progress')} />
      <Pills name="probe_evidence" legend="In the last task you did, what did the visible evidence show about the AI's suggested fix?" options={EVIDENCE_PROBE_OPTIONS} value={a.probe_evidence} onChange={set('probe_evidence')} column />
      <Pills name="probe_test_ownership" legend="In this version, which code did each set of visible test results check?" options={TEST_OWNERSHIP_OPTIONS} value={a.probe_test_ownership} onChange={set('probe_test_ownership')} column />
      <ScaleHeader title="Your experience with this version" points={7} low="Strongly disagree" high="Strongly agree" />
      {UX_TARGET_ITEMS.map((i) => (
        <Pills key={i.id} compact name={i.id} legend={i.text} options={['1', '2', '3', '4', '5', '6', '7']} low="Strongly disagree" high="Strongly agree" value={a[i.id]} onChange={set(i.id)} />
      ))}
      <ScaleHeader title="Standard usability questions (SUS)" points={5} low="Strongly disagree" high="Strongly agree" />
      {SUS_ITEMS.map((i, n) => (
        <Pills key={i.id} compact name={i.id} legend={`${n + 1}. ${i.text}`} options={['1', '2', '3', '4', '5']} low="Strongly disagree" high="Strongly agree" value={a[i.id]} onChange={set(i.id)} />
      ))}
      <label className="v2-field" style={{ marginTop: 14 }}>
        <span>Anything that confused you or got in the way in this version? (optional)</span>
        <textarea rows={3} value={a.comment ?? ''} onChange={(e) => set('comment')(e.target.value)} />
      </label>
    </SurveyShell>
  );
}

export function FinalV2({ pid, stepIndex, onDone }: { pid: string; stepIndex: number; onDone: (s: SessionView) => void }) {
  const { a, set } = useAnswers(pid, stepIndex);
  return (
    <SurveyShell
      pid={pid}
      stepIndex={stepIndex}
      kind="ux_final"
      kicker="Final comparison"
      title="Comparing the two versions"
      intro="Last page. The first version is the one you used first, the second is the one you just used."
      required={UX_FINAL_CHOICES.map((c) => c.id)}
      answers={a}
      onDone={onDone}
    >
      {UX_FINAL_CHOICES.map((c) => (
        <Pills key={c.id} name={c.id} legend={c.text} options={[...UX_PREFERENCE_OPTIONS]} value={a[c.id]} onChange={set(c.id)} />
      ))}
      <label className="v2-field" style={{ marginTop: 14 }}>
        <span>Why? (optional)</span>
        <textarea rows={3} value={a.reason ?? ''} onChange={(e) => set('reason')(e.target.value)} />
      </label>
    </SurveyShell>
  );
}

type DebriefData = Awaited<ReturnType<typeof api.debrief>>;

export function DebriefV2({ pid, taskCount, onLeave }: { pid: string; taskCount: number; onLeave: () => void }) {
  const [data, setData] = useState<DebriefData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.debrief(pid).then(setData, (e) => setError(e.message));
  }, [pid]);

  return (
    <div className="v2-page narrow">
      <div className="v2-card">
        <div className="v2-done-hero">
          <div className="v2-done-icon" aria-hidden="true">
            ✓
          </div>
          <h1>You're all set!</h1>
          <p className="v2-lead">Thank you for taking part in the study. All your responses have been saved.</p>
        </div>

        <div className="v2-done-stats">
          <div className="v2-done-stat">
            <strong>{taskCount}</strong>
            <span>Tasks completed</span>
          </div>
          <div className="v2-done-stat">
            <strong>2</strong>
            <span>Versions compared</span>
          </div>
          <div className="v2-done-stat">
            <strong>Saved</strong>
            <span>Responses recorded</span>
          </div>
        </div>

        <div style={{ display: 'grid', gap: 10 }}>
          <h2 style={{ fontSize: 17 }}>What this study was about</h2>
          <p style={{ color: 'var(--ink-2)' }}>
            We are testing whether a streamlined version of the coding tool is easier to use than the original one, while keeping the same support for checking AI suggestions. You used both versions; the order was different for different participants.
          </p>
          <p style={{ color: 'var(--ink-2)' }}>
            <strong>Some AI suggestions were wrong on purpose.</strong> They were written in advance so that every participant saw the same suggestions. Accepting a wrong suggestion is very common and doesn't say anything bad about your programming.
          </p>
        </div>

        <ErrorNote error={error} />

        {data && (
          <details style={{ marginTop: 18, borderTop: '1px solid var(--line)', paddingTop: 14 }}>
            <summary style={{ cursor: 'pointer', fontWeight: 600, color: 'var(--primary-ink)' }}>View summary of the suggestions you saw</summary>
            <table className="debrief">
              <thead>
                <tr>
                  <th scope="col">Part</th>
                  <th scope="col">Task</th>
                  <th scope="col">AI suggestion</th>
                  <th scope="col">What was going on</th>
                </tr>
              </thead>
              <tbody>
                {data.tasks.map((t) => (
                  <tr key={t.title}>
                    <td>{t.part}</td>
                    <td>{t.title}</td>
                    <td>{t.aiWasCorrect ? <span className="badge pass">✓ correct</span> : <span className="badge fail">✗ wrong or incomplete</span>}</td>
                    <td>{t.explanation}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.conditionOrder && <p className="demo-strip" style={{ marginTop: 10, borderRadius: 6 }}>Demo: order was {data.conditionOrder.join(' → ')}</p>}
          </details>
        )}

        <p className="v2-muted" style={{ marginTop: 16 }}>
          Please don't tell other students which suggestions were wrong until the study is over. If you have questions, ask the researcher now.
        </p>

        <div className="v2-actions" style={{ marginTop: 20 }}>
          <button className="v2-primary" onClick={onLeave}>
            Finish and close session →
          </button>
        </div>
      </div>
    </div>
  );
}
