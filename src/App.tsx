import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { api, ApiError, flushEvents, logEvent, onSaveState, onStale, storedSession, storeSession, type SaveState, type SessionView, type Step } from './lib/api';
import { python, useRunnerStatus } from './lib/python';
import { Setup } from './screens/Setup';
import { Proficiency } from './screens/Proficiency';
import { Instructions } from './screens/Instructions';
import { Workspace } from './screens/Workspace';
import { PostTask, PostCondition, FinalSurvey } from './screens/Surveys';
import { Debrief } from './screens/Debrief';
import { WorkspaceV2 } from './v2/WorkspaceV2';
import { DebriefV2, FeedbackV2, FinalV2, IntroV2, OnboardingStepper, SetupV2 } from './v2/ScreensV2';
import './v2/v2.css';

const uxStudy = new URLSearchParams(location.search).get('study') === 'ux';

// A short, non-private name for a pressed control. Never reads what a participant
// typed: text fields and the code editor are named by role, and a <label> that wraps
// a text field is named by its caption only (its textContent would include the text).
function controlLabel(el: Element): string {
  if (el.classList.contains('cm-editor')) return 'editor';
  if (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA') {
    const type = el.getAttribute('type');
    if (el.tagName === 'INPUT' && (type === 'radio' || type === 'checkbox')) return `${type}:${el.getAttribute('name') ?? ''}`;
    return el.getAttribute('aria-label') || el.getAttribute('name') || el.tagName.toLowerCase();
  }
  if (el.tagName === 'LABEL' && el.querySelector('textarea, select, input:not([type=radio]):not([type=checkbox])')) {
    return `field:${(el.querySelector('span')?.textContent ?? '').trim().slice(0, 40)}`;
  }
  return (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 40);
}

function stepLabel(step: Step, steps: Step[]) {
  const parts = new Set(steps.flatMap((s) => ('part' in s && s.part ? [s.part] : []))).size;
  switch (step.kind) {
    case 'proficiency':
      return 'Python questions';
    case 'instructions':
      return step.part ? `${step.part === 1 ? 'First' : 'Second'} version · How it works` : 'How it works';
    case 'task':
      if (step.role === 'practice') return 'Practice task';
      if (step.role === 'transfer') return 'Final task';
      return `Part ${step.part} of ${parts} · Task ${step.index} of 2`;
    case 'post_task':
      return step.role === 'transfer' ? 'Final task · Questions' : `Part ${step.part} of ${parts} · Questions`;
    case 'post_condition':
      return `Part ${step.part} of ${parts} · Questions about this part`;
    case 'final':
      return 'Final questions';
    case 'ux_intro':
      return `${step.part === 1 ? 'First' : 'Second'} version · How it works`;
    case 'ux_feedback':
      return `${step.part === 1 ? 'First' : 'Second'} version · Questions`;
    case 'ux_final':
      return 'Final questions';
    case 'debrief':
      return 'Finished';
  }
}

function useOnline() {
  const [online, setOnline] = useState(() => navigator.onLine !== false);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  return online;
}

export function App() {
  const [session, setSession] = useState<SessionView | null>(null);
  const [loading, setLoading] = useState(Boolean(storedSession()));
  const [error, setError] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [save, setSave] = useState<SaveState>({ state: 'saved', pending: 0 });
  const runner = useRunnerStatus();
  const online = useOnline();
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => onSaveState(setSave), []);

  // Follow-up usability study: record control interactions, disabled-control attempts,
  // non-interactive clicks, and keyboard navigation/shortcuts without ever capturing typed text.
  useEffect(() => {
    if (session?.study !== 'ux') return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as HTMLElement | null;
      if (!t || !session) return;
      const el = t.closest('button, a, summary, label, input, select, textarea, [role="tab"], .cm-editor');
      const st = session.steps[session.stepIndex];
      const disabled = Boolean(el && ((el as HTMLButtonElement).disabled || el.closest('fieldset:disabled')));
      const category = !el ? 'non_interactive_click' : disabled ? 'disabled_attempt' : 'control';
      const label = el ? controlLabel(el) : '';
      logEvent({ participantId: session.participantId, stepIndex: session.stepIndex, taskId: 'taskId' in st ? st.taskId : null }, 'ui_press', {
        ui: st.ui ?? null,
        category,
        control: el ? el.tagName.toLowerCase() : null,
        label,
        disabled,
      });
    };
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (!t || !session) return;
      const inEditorOrText = Boolean(t.closest('.cm-editor, textarea, input[type="text"], input:not([type])'));
      const isShortcut = (e.ctrlKey || e.metaKey) && ['Enter', 'ArrowUp', 'ArrowDown'].includes(e.key);
      const isNav = ['Tab', 'Escape', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter', ' '].includes(e.key);
      if (inEditorOrText && !isShortcut && e.key !== 'Escape' && e.key !== 'Tab') return;
      if (!isShortcut && !isNav) return;
      const st = session.steps[session.stepIndex];
      const el = t.closest('button, a, summary, input, select, textarea, [role="tab"], .cm-editor');
      logEvent({ participantId: session.participantId, stepIndex: session.stepIndex, taskId: 'taskId' in st ? st.taskId : null }, 'ui_key', {
        ui: st.ui ?? null,
        category: 'keyboard_nav',
        key: e.key,
        shortcut: isShortcut ? `${e.ctrlKey || e.metaKey ? 'Mod+' : ''}${e.shiftKey ? 'Shift+' : ''}${e.key}` : null,
        control: el ? el.tagName.toLowerCase() : null,
      });
    };
    document.addEventListener('pointerdown', onDown, true);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('pointerdown', onDown, true);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [session?.participantId, session?.stepIndex, session?.study]);

  const load = useCallback(async (message?: string) => {
    const stored = storedSession();
    if (!stored) return setLoading(false);
    setLoading(true);
    setError(null);
    try {
      setSession(await api.session(stored.participantId));
      setFlash(message ?? null);
      void flushEvents();
    } catch (e) {
      if (e instanceof ApiError && (e.status === 404 || e.status === 401)) {
        storeSession(null);
        setSession(null);
      } else setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => void load(), [load]);
  // A step that was already completed (e.g. a submit whose response was lost):
  // pick up wherever the server says the participant is.
  useEffect(() => onStale(() => void load('That step was already saved, so you have been taken to where you are now.')), [load]);

  const update = useCallback((s: SessionView, message?: string) => {
    setSession(s);
    setFlash(message ?? null);
    window.scrollTo(0, 0);
  }, []);

  const stepIndex = session?.stepIndex;
  const step = session ? session.steps[session.stepIndex] : null;

  useEffect(() => {
    if (!session || !step) return;
    logEvent({ participantId: session.participantId, stepIndex: session.stepIndex, taskId: 'taskId' in step ? step.taskId : null }, 'step_open', { kind: step.kind });
  }, [session?.participantId, stepIndex]);

  // Move focus to the new screen's heading so keyboard and screen reader users
  // start at the top of it instead of on a button that no longer exists.
  useLayoutEffect(() => {
    if (stepIndex == null) return;
    document.title = `${step ? stepLabel(step, session!.steps) : 'Study'} · CALIBRA CODE`;
    const target = mainRef.current?.querySelector('h1') ?? mainRef.current;
    if (!target) return;
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  }, [session?.participantId, stepIndex]);

  if (loading) return <Centered>Loading your session…</Centered>;
  if (error)
    return (
      <Centered>
        <p role="alert">{error}</p>
        <button className="primary" onClick={() => void load()}>
          Try again
        </button>
      </Centered>
    );

  if ((!session || !step) && uxStudy) {
    return (
      <div className="v2">
        <V2Header studyBadge />
        <SetupV2
          onStarted={(s) => {
            if (s.token) storeSession({ participantId: s.participantId, token: s.token });
            update(s);
          }}
        />
      </div>
    );
  }

  if (!session || !step) {
    return (
      <Setup
        onStarted={(s) => {
          if (s.token) storeSession({ participantId: s.participantId, token: s.token });
          update(s);
        }}
      />
    );
  }

  const pid = session.participantId;
  const done = session.steps.filter((s) => s.kind === 'task').length;
  const taskPos = session.steps.slice(0, session.stepIndex + 1).filter((s) => s.kind === 'task').length;
  const offline = !online || save.state === 'offline';

  // In the follow-up study only the interface under test changes: V1 instructions, tasks and
  // per-task questions. Shared steps (quiz, per-version questionnaire, final, debrief) always use one style.
  const v1Kinds = ['instructions', 'task', 'post_task'];
  const ui = session.study === 'ux' ? (step.ui === 'v1' && v1Kinds.includes(step.kind) ? 'v1' : 'v2') : 'v1';
  const taskSteps = session.steps.filter((s) => s.kind === 'task');
  const taskNumber = session.steps.slice(0, session.stepIndex + 1).filter((s) => s.kind === 'task').length;

  if (ui === 'v2') {
    let v2;
    switch (step.kind) {
      case 'ux_intro':
        v2 = <IntroV2 pid={pid} part={step.part} onDone={update} />;
        break;
      case 'task':
        v2 = session.task ? (
          <WorkspaceV2 key={session.task.id} pid={pid} stepIndex={session.stepIndex} step={step} task={session.task} taskNumber={taskNumber} taskTotal={taskSteps.length} onDone={update} />
        ) : null;
        break;
      case 'ux_feedback':
        v2 = <FeedbackV2 key={step.part} pid={pid} stepIndex={session.stepIndex} part={step.part} onDone={update} />;
        break;
      case 'ux_final':
        v2 = <FinalV2 pid={pid} stepIndex={session.stepIndex} onDone={update} />;
        break;
      case 'proficiency':
        v2 = (
          <>
            <div style={{ paddingTop: 32, marginBottom: -12 }}>
              <OnboardingStepper step={2} />
            </div>
            <Proficiency pid={pid} onDone={update} />
          </>
        );
        break;
      case 'debrief':
        v2 = (
          <DebriefV2
            pid={pid}
            taskCount={taskSteps.length}
            onLeave={() => {
              void flushEvents();
              storeSession(null);
              setSession(null);
            }}
          />
        );
        break;
      default:
        v2 = null;
    }
    const doneTasks = step.kind === 'task' ? taskNumber - 1 : taskNumber;
    return (
      <div className="v2">
        <a className="skip-link" href="#main">
          Skip to main content
        </a>
        <V2Header
          studyBadge={session.study === 'ux'}
          progress={
            session.study === 'ux' && step.kind !== 'debrief'
              ? { done: doneTasks, current: step.kind === 'task' ? taskNumber : null, total: taskSteps.length, label: stepLabel(step, session.steps) }
              : undefined
          }
          status={{ runner, saved: !offline && save.state === 'saved', offline, pid }}
        />
        {session.isDemo && session.demo && (
          <div className="demo-strip" role="note">
            Demo mode, not study data · interface order: {(session.demo.uiOrder ?? []).join(' → ')} · proficiency: {session.demo.proficiency ?? '–'}
          </div>
        )}
        {offline && (
          <div className="v2-flash" style={{ background: '#fbecec', color: '#7d1f1d', borderColor: '#e9b4b2' }} role="status">
            Can't reach the study server. Your work stays in this browser; tell the researcher if this doesn't clear up.
            <button onClick={() => void flushEvents()}>Try again</button>
          </div>
        )}
        {flash && <Toast key={flash} text={flash} onClose={() => setFlash(null)} />}
        <main id="main" ref={mainRef} tabIndex={-1}>
          {v2}
        </main>
      </div>
    );
  }

  let screen;
  switch (step.kind) {
    case 'proficiency':
      screen = <Proficiency pid={pid} onDone={update} />;
      break;
    case 'instructions':
      screen = <Instructions pid={pid} onDone={update} ux={session.study === 'ux'} />;
      break;
    case 'task':
      screen = session.task ? <Workspace key={session.task.id} pid={pid} stepIndex={session.stepIndex} step={step} task={session.task} onDone={update} /> : null;
      break;
    case 'post_task':
      screen = <PostTask key={step.taskId} pid={pid} stepIndex={session.stepIndex} withAi={step.role !== 'transfer'} onDone={update} />;
      break;
    case 'post_condition':
      screen = <PostCondition key={step.part} pid={pid} stepIndex={session.stepIndex} part={step.part} onDone={update} />;
      break;
    case 'final':
      screen = <FinalSurvey pid={pid} stepIndex={session.stepIndex} parts={session.steps.filter((s) => s.kind === 'post_condition').length} onDone={update} />;
      break;
    case 'debrief':
      screen = (
        <Debrief
          pid={pid}
          onLeave={() => {
            void flushEvents();
            storeSession(null);
            setSession(null);
          }}
        />
      );
      break;
  }

  return (
    <div className="app">
      <a className="skip-link" href="#main">
        Skip to main content
      </a>
      <header className="topbar">
        <span className="brand">CALIBRA CODE</span>
        <span className="step-label">{stepLabel(step, session.steps)}</span>
        {step.kind !== 'debrief' && (
          <progress
            aria-label="Study progress"
            aria-valuetext={`Step ${session.stepIndex + 1} of ${session.steps.length}`}
            max={session.steps.length - 1}
            value={session.stepIndex}
          />
        )}
        <span className="status-group">
          <span className={`status runner-${runner}`} title="Python runtime in your browser" role="status">
            {runner === 'ready' ? 'Python ready' : runner === 'loading' ? 'Python loading…' : 'Python unavailable'}
          </span>
          {runner === 'error' && (
            <button className="topbar-button" onClick={() => python().retry()}>
              Retry Python
            </button>
          )}
          <span className={`status save-${offline ? 'offline' : save.state}`} aria-live="polite">
            {offline ? 'Offline, will retry' : save.state === 'saved' ? 'All progress saved' : 'Saving…'}
          </span>
          <span className="pid">ID {pid}</span>
        </span>
      </header>
      {offline && (
        <div className="offline-banner" role="status">
          <span>
            <strong>{online ? "Can't reach the study server." : 'This computer is offline.'}</strong> You can keep working: your code and answers on this screen
            stay in this browser{save.pending > 0 ? `, and ${save.pending} activity ${save.pending === 1 ? 'record is' : 'records are'} waiting to be sent` : ''}.
            Submitting and moving on need the connection, so tell the researcher if this doesn't clear up.
          </span>
          <button onClick={() => void flushEvents()}>Try again now</button>
        </div>
      )}
      {session.isDemo && session.demo && (
        <div className="demo-strip" role="note">
          Demo mode, not study data · order {session.demo.orderIndex + 1}: {session.demo.conditionOrder.join(' → ')}
          {session.demo.proficiency && ` · proficiency: ${session.demo.proficiency}`}
          {session.demo.stepCondition && ` · this step: ${session.demo.stepCondition}`}
          {step.kind === 'task' && ` · task ${taskPos} of ${done}`}
        </div>
      )}
      {flash && (
        <div className="flash" role="status">
          {flash}
          <button className="link" onClick={() => setFlash(null)} aria-label="Dismiss message">
            ×
          </button>
        </div>
      )}
      <main id="main" ref={mainRef} tabIndex={-1}>
        {screen}
      </main>
    </div>
  );
}

function V2Header({
  progress,
  status,
  studyBadge,
}: {
  progress?: { done: number; current: number | null; total: number; label: string };
  status?: { runner: string; saved: boolean; offline: boolean; pid: string };
  studyBadge?: boolean;
}) {
  return (
    <header className="v2-header">
      <span className="v2-logo">
        <span className="v2-logo-mark" aria-hidden="true">
          {'</>'}
        </span>
        CALIBRA CODE
      </span>
      <div className="v2-session">
        {progress && (
          <>
            <span className="v2-session-label">
              <strong>{progress.current ? `Task ${progress.current} of ${progress.total}` : progress.label}</strong>
              {progress.current ? ` · ${progress.done} done` : ''}
            </span>
            <span className="v2-segments" role="img" aria-label={`${progress.done} of ${progress.total} tasks done`}>
              {Array.from({ length: progress.total }, (_, i) => (
                <span key={i} className={i < progress.done ? 'done' : i + 1 === progress.current ? 'now' : ''} />
              ))}
            </span>
          </>
        )}
      </div>
      {status ? (
        <span className="v2-status">
          <span role="status">
            <span className={`v2-dot ${status.runner === 'ready' ? '' : status.runner === 'loading' ? 'warn' : 'bad'}`} />
            {status.runner === 'ready' ? 'Python ready' : status.runner === 'loading' ? 'Python loading…' : 'Python unavailable'}
          </span>
          <span aria-live="polite">{status.offline ? 'Offline' : status.saved ? 'Saved' : 'Saving…'}</span>
          <span>ID {status.pid}</span>
        </span>
      ) : (
        studyBadge && <span className="v2-study-pill">Study</span>
      )}
    </header>
  );
}

// V2 confirmation: a compact notice that does not push the workspace down and hides
// itself after a few seconds. role=status keeps it announced to screen readers.
function Toast({ text, onClose }: { text: string; onClose: () => void }) {
  useEffect(() => {
    const t = window.setTimeout(onClose, 8000);
    return () => window.clearTimeout(t);
  }, [text]);
  return (
    <div className="v2-flash toast" role="status">
      <span aria-hidden="true">✓</span> {text}
      <button className="v2-ghost" onClick={onClose} aria-label="Dismiss message">
        ×
      </button>
    </div>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <div className="centered">
      <div className="card">{children}</div>
    </div>
  );
}
