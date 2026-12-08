// V2 screens for the follow-up usability study: welcome/setup (shared by both
// orders), the short V2 onboarding, the per-interface questionnaire (identical
// after V1 and V2), and the final comparison.
import { useEffect, useState, type ReactNode } from 'react';
import { api, type SessionView } from '../lib/api';
import { suggestParticipantId } from '../lib/id';
import { useSubmit } from '../components/Form';
import { SUS_ITEMS, UX_FINAL_CHOICES, UX_TARGET_ITEMS } from '../study/surveyItems';
import { EVIDENCE_PROBE_OPTIONS, PROGRESS_PROBE_OPTIONS } from '../study/uxPlan';

export function Pills(props: { name: string; legend: ReactNode; options: string[]; value?: string; onChange: (v: string) => void; low?: string; high?: string; column?: boolean }) {
  return (
    <fieldset className="v2-q">
      <legend>{props.legend}</legend>
      <div className="v2-scale" style={props.column ? { flexDirection: 'column', alignItems: 'stretch' } : undefined}>
        {props.low && <span className="anchor">{props.low}</span>}
        {props.options.map((o) => (
          <label key={o} className="v2-pill">
            <input type="radio" name={props.name} value={o} checked={props.value === o} onChange={() => props.onChange(o)} />
            <span style={props.column ? { justifyContent: 'start', borderRadius: 8 } : undefined}>{o}</span>
          </label>
        ))}
        {props.high && <span className="anchor">{props.high}</span>}
      </div>
    </fieldset>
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
  const [consent, setConsent] = useState(false);
  const missing = [!id.trim() && 'ID', !year && 'year of study', !experience && 'experience', !confidence && 'Python confidence', !aiUse && 'AI tool use', !consent && 'consent'].filter(Boolean);
  const { busy, error, run, setError } = useSubmit(async () =>
    onStarted(
      await api.register({ id: id.trim(), isDemo, orderOverride, study: 'ux', yearOfStudy: year, experience, pythonConfidence: Number(confidence), aiToolUse: aiUse, consent }),
    ),
  );
  return (
    <div className="v2-page">
      {isDemo && <p className="demo-strip">Demo mode: marked as demo data and left out of exports.</p>}
      <div className="v2-welcome">
        <div style={{ paddingTop: 20 }}>
          <span className="v2-kicker">Welcome to</span>
          <h1>CALIBRA CODE</h1>
          <p className="v2-lead">A short study on how students work with AI code suggestions. You will try two versions of the same coding tool. About 25 minutes.</p>
          <div className="v2-feature">
            <span className="v2-feature-icon">{'</>'}</span>
            <div>
              <strong>Debug short Python functions</strong>
              <span>Four small tasks, two in each version.</span>
            </div>
          </div>
          <div className="v2-feature">
            <span className="v2-feature-icon">AI</span>
            <div>
              <strong>Review AI suggestions</strong>
              <span>Decide whether to accept, edit or reject each fix.</span>
            </div>
          </div>
          <div className="v2-feature">
            <span className="v2-feature-icon">✓</span>
            <div>
              <strong>Tell us about each version</strong>
              <span>One short questionnaire after each version, one at the end.</span>
            </div>
          </div>
        </div>
        <form
          className="v2-card v2-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (missing.length) return setError(`Please complete: ${missing.join(', ')}.`);
            void run();
          }}
        >
          <h2>Before you begin</h2>
          <div className="v2-form-grid">
            <label className="v2-field">
              <span>Anonymous ID</span>
              <input type="text" value={id} onChange={(e) => setId(e.target.value)} maxLength={32} autoComplete="off" spellCheck={false} />
              <small>Use the ID the researcher gave you. Not your name.</small>
            </label>
            <label className="v2-field">
              <span>Year of study</span>
              <select value={year} onChange={(e) => setYear(e.target.value)}>
                <option value="">Choose…</option>
                {['1st year', '2nd year', '3rd year', '4th year', 'Postgraduate', 'Other'].map((y) => (
                  <option key={y}>{y}</option>
                ))}
              </select>
            </label>
            <label className="v2-field">
              <span>Programming experience</span>
              <select value={experience} onChange={(e) => setExperience(e.target.value)}>
                <option value="">Choose…</option>
                {['Less than 1 year', '1 to 2 years', '2 to 4 years', 'More than 4 years'].map((y) => (
                  <option key={y}>{y}</option>
                ))}
              </select>
            </label>
            <label className="v2-field">
              <span>AI tools for coding</span>
              <select value={aiUse} onChange={(e) => setAiUse(e.target.value)}>
                <option value="">How often?</option>
                {['Never', 'Rarely', 'Monthly', 'Weekly', 'Daily'].map((y) => (
                  <option key={y}>{y}</option>
                ))}
              </select>
            </label>
          </div>
          <Pills name="confidence" legend="How confident are you writing Python?" options={['1', '2', '3', '4', '5']} low="Not at all" high="Very" value={confidence} onChange={setConfidence} />
          <label className="v2-consent">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <span>
              <strong>I agree to take part.</strong> Participation is voluntary and I can stop at any time without penalty. It does not affect any grade. No name or student
              number is collected; data is stored under the anonymous ID and only the project team and supervisor can access it.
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
  );
}

export function IntroV2({ pid, onDone }: { pid: string; onDone: (s: SessionView) => void }) {
  const { busy, error, run } = useSubmit(async () => onDone(await api.finishInstructions(pid)));
  return (
    <div className="v2-page">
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

function SurveyShell(props: { pid: string; stepIndex: number; kind: string; title: string; intro: string; required: string[]; answers: Answers; onDone: (s: SessionView) => void; children: ReactNode }) {
  const { busy, error, run, setError } = useSubmit(async () => {
    const numeric = Object.fromEntries(Object.entries(props.answers).map(([k, v]) => [k, /^\d+$/.test(v) && !k.startsWith('probe_') ? Number(v) : v]));
    const next = await api.survey(props.pid, props.kind, numeric);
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
      <h1 style={{ fontSize: 28 }}>{props.title}</h1>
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
  const required = ['probe_progress', 'probe_evidence', ...UX_TARGET_ITEMS.map((i) => i.id), ...SUS_ITEMS.map((i) => i.id)];
  const which = part === 1 ? 'first' : 'second';
  return (
    <SurveyShell
      pid={pid}
      stepIndex={stepIndex}
      kind="ux_feedback"
      title={`About the ${which} version`}
      intro={`Think only about the ${which} version of the tool, the one you just used. Answer from memory, without going back.`}
      required={required}
      answers={a}
      onDone={onDone}
    >
      <h2 className="v2-section-title" style={{ marginTop: 0 }}>Two quick questions from memory</h2>
      <Pills name="probe_progress" legend="How many coding tasks do you have left in this session after this questionnaire?" options={PROGRESS_PROBE_OPTIONS} value={a.probe_progress} onChange={set('probe_progress')} />
      <Pills name="probe_evidence" legend="In the last task you did, what did the evidence show about the AI's suggested fix?" options={EVIDENCE_PROBE_OPTIONS} value={a.probe_evidence} onChange={set('probe_evidence')} column />
      <h2 className="v2-section-title">Your experience with this version</h2>
      {UX_TARGET_ITEMS.map((i) => (
        <Pills key={i.id} name={i.id} legend={i.text} options={['1', '2', '3', '4', '5', '6', '7']} low="Strongly disagree" high="Strongly agree" value={a[i.id]} onChange={set(i.id)} />
      ))}
      <h2 className="v2-section-title">Standard usability questions (SUS)</h2>
      {SUS_ITEMS.map((i, n) => (
        <Pills key={i.id} name={i.id} legend={`${n + 1}. ${i.text.replace('this interface', 'this version').replace('the interface', 'this version')}`} options={['1', '2', '3', '4', '5']} low="Strongly disagree" high="Strongly agree" value={a[i.id]} onChange={set(i.id)} />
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
      title="Comparing the two versions"
      intro="Last page. The first version is the one you used first, the second is the one you just used."
      required={UX_FINAL_CHOICES.map((c) => c.id)}
      answers={a}
      onDone={onDone}
    >
      {UX_FINAL_CHOICES.map((c) => (
        <Pills key={c.id} name={c.id} legend={c.text} options={['First interface', 'Second interface']} value={a[c.id]} onChange={set(c.id)} />
      ))}
      <label className="v2-field" style={{ marginTop: 14 }}>
        <span>What made the difference for you? (optional)</span>
        <textarea rows={3} value={a.reason ?? ''} onChange={(e) => set('reason')(e.target.value)} />
      </label>
    </SurveyShell>
  );
}
