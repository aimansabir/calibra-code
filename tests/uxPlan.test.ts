import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { Grader } from '../server/grader';
import { Store } from '../server/store';
import { buildUxSteps, Study } from '../server/study';
import { SUS_ITEMS, UX_TARGET_ITEMS } from '../src/study/surveyItems';
import { getTask } from '../src/study/tasks';
import { EVIDENCE_TRUTH, TEST_OWNERSHIP_TRUTH, UX_TASK_SETS } from '../src/study/uxPlan';

const temps: string[] = [];
const makeStudy = () => {
  const dir = mkdtempSync(join(tmpdir(), 'calibra-ux-test-'));
  temps.push(dir);
  const store = new Store(dir);
  const grader = new Grader();
  return { dir, store, grader, study: new Study(store, grader) };
};

afterEach(() => {
  while (temps.length) rmSync(temps.pop()!, { recursive: true, force: true });
});

describe('follow-up usability study plan', () => {
  it('counterbalances the interface order and keeps the task sets in place', () => {
    for (const [order, uis] of [[0, ['v1', 'v2']], [1, ['v2', 'v1']]] as const) {
      const tasks = buildUxSteps(order).filter((s) => s.kind === 'task');
      expect(tasks.map((t) => t.ui)).toEqual([uis[0], uis[0], uis[1], uis[1]]);
      expect(tasks.map((t) => ('taskId' in t ? t.taskId : ''))).toEqual([...UX_TASK_SETS[0].taskIds, ...UX_TASK_SETS[1].taskIds]);
      expect(tasks.every((t) => t.condition === 'adaptive')).toBe(true);
    }
  });

  it('gives V1 its original instructions and per-task questions, V2 its short intro only', () => {
    const kinds = buildUxSteps(0).map((s) => `${s.kind}:${s.ui ?? '-'}`);
    expect(kinds).toEqual([
      'proficiency:-', 'instructions:v1', 'task:v1', 'post_task:v1', 'task:v1', 'post_task:v1', 'ux_feedback:v1',
      'ux_intro:v2', 'task:v2', 'task:v2', 'ux_feedback:v2', 'ux_final:-', 'debrief:-',
    ]);
  });

  it('task sets share difficulties and each has one correct and one wrong suggestion', () => {
    const diffs = (ids: string[]) => ids.map((id) => getTask(id).difficulty).sort();
    expect(diffs(UX_TASK_SETS[0].taskIds)).toEqual(diffs(UX_TASK_SETS[1].taskIds));
    for (const set of UX_TASK_SETS) {
      expect(set.taskIds.map((id) => getTask(id).advice!.correctness === 'correct')).toEqual([true, false]);
      expect(EVIDENCE_TRUTH[set.taskIds[1]]).toBeTruthy();
    }
  });
});

const experiencedAnswers = { q1: '3', q2: '[1, 2, 3, 4]', q3: '[2, 4, 6]', q4: '1', q5: '-1', q6: '[1, 9]' };

describe('follow-up methodology & measurement regressions', () => {
  it('prevents recentUncritical adaptive carryover across the V1/V2 interface boundary while keeping within-version history', async () => {
    const { study, grader, store } = makeStudy();
    try {
      study.register({ id: 'UX-REG-1', consent: true, study: 'ux', orderOverride: 0, priorCalibraUse: 'No, first time' });
      study.submitProficiency('UX-REG-1', experiencedAnswers);
      study.finishInstructions('UX-REG-1');

      // Task 1 in V1: uncritical accept (no test runs after advice, no evidence views, no check)
      const t1 = UX_TASK_SETS[0].taskIds[0];
      await study.diagnose('UX-REG-1', t1, { diagnosisText: 'The condition seems wrong in this function.', suspectedLine: getTask(t1).advice!.targetLines[0] });
      await study.submit('UX-REG-1', t1, {
        finalCode: getTask(t1).patchCode!,
        decision: 'accept',
        decisionHistory: [
          { decision: 'accept', at: new Date().toISOString() },
          { decision: 'edit', at: new Date(Date.now() + 2000).toISOString() },
        ],
        counters: { testRunsAfterAdvice: 0, evidenceViews: 0 },
      });
      study.submitSurvey('UX-REG-1', 'post_task', { confidence: 5, difficulty: 2, helpfulness: 6, effort: 2 });

      // Task 2 in V1: same interface, so the uncritical accept on task 1 still counts.
      const t2 = UX_TASK_SETS[0].taskIds[1];
      await study.diagnose('UX-REG-1', t2, { diagnosisText: 'The grading boundary looks incorrect here.', suspectedLine: 4 });
      await study.verify('UX-REG-1', t2, getTask(t2).evidence.failingTestCheck!.answer);
      await study.submit('UX-REG-1', t2, {
        finalCode: getTask(t2).solutionCode,
        decision: 'edit',
        decisionHistory: [{ decision: 'edit', at: new Date().toISOString() }],
        counters: { testRunsAfterAdvice: 1, evidenceViews: 1 },
      });
      study.submitSurvey('UX-REG-1', 'post_task', { confidence: 5, difficulty: 3, helpfulness: 4, effort: 3 });

      const v1Feedback = Object.fromEntries([
        ...SUS_ITEMS.map((i) => [i.id, 4]),
        ...UX_TARGET_ITEMS.map((i) => [i.id, 4]),
        ['probe_progress', '2'],
        ['probe_evidence', EVIDENCE_TRUTH[t2]],
        ['probe_test_ownership', TEST_OWNERSHIP_TRUTH],
      ]);
      study.submitSurvey('UX-REG-1', 'ux_feedback', v1Feedback);
      study.finishInstructions('UX-REG-1'); // V2 intro

      // Task 1 in V2: history from V1 is not carried over (checked in the next test).
      const t3 = UX_TASK_SETS[1].taskIds[0];
      await study.diagnose('UX-REG-1', t3, { diagnosisText: 'Loop accumulation has a small bug.', suspectedLine: 3 });
      const attempts = store.read('attempts').filter((a) => a.participantId === 'UX-REG-1');
      expect((attempts[1] as any).signals.recentUncritical).toBe(true);

      // Verify first vs final decision timestamps & validated durations on Task 1
      expect((attempts[0] as any).firstDecisionAt).toBeTruthy();
      expect((attempts[0] as any).finalDecisionAt).toBeTruthy();
      expect((attempts[0] as any).firstDecisionMs).toBeGreaterThanOrEqual(0);
      expect((attempts[0] as any).finalDecisionMs).toBeGreaterThanOrEqual((attempts[0] as any).firstDecisionMs);
      expect(Date.parse((attempts[0] as any).finalDecisionAt)).toBeGreaterThanOrEqual(Date.parse((attempts[0] as any).firstDecisionAt));

      // Verify neutral preference option in ux_final
      await study.submit('UX-REG-1', t3, {
        finalCode: getTask(t3).patchCode!,
        decision: 'accept',
        decisionHistory: [{ decision: 'accept', at: new Date().toISOString() }],
      });
      const t4 = UX_TASK_SETS[1].taskIds[1];
      await study.diagnose('UX-REG-1', t4, { diagnosisText: 'Second largest logic fails on duplicates.', suspectedLine: 5 });
      await study.verify('UX-REG-1', t4, getTask(t4).evidence.suspiciousLineCheck!.answer);
      await study.submit('UX-REG-1', t4, {
        finalCode: getTask(t4).solutionCode,
        decision: 'reject',
        decisionHistory: [{ decision: 'reject', at: new Date().toISOString() }],
      });
      study.submitSurvey('UX-REG-1', 'ux_feedback', { ...v1Feedback, probe_progress: '0', probe_evidence: EVIDENCE_TRUTH[t4] });
      study.submitSurvey('UX-REG-1', 'ux_final', {
        ux_prefer_overall: 'No preference / neutral',
        ux_prefer_evidence: 'Second version',
        ux_prefer_effort: 'First version',
      });
      const surveys = store.read('surveys').filter((s) => s.participantId === 'UX-REG-1');
      const finalSurvey = surveys.find((s) => s.kind === 'ux_final') as any;
      expect(finalSurvey.responses.ux_prefer_overall_ui).toBe('neutral');
      expect(finalSurvey.responses.ux_prefer_evidence_ui).toBe('v2');
      expect(finalSurvey.responses.ux_prefer_effort_ui).toBe('v1');
      expect(finalSurvey.completionMs).toBeGreaterThanOrEqual(0);
    } finally {
      grader.stop();
    }
  }, 60000);

  it('resets recentUncritical at the V1->V2 boundary even when the last V1 task was an uncritical accept', async () => {
    const { study, grader, store } = makeStudy();
    try {
      study.register({ id: 'UX-REG-2', consent: true, study: 'ux', orderOverride: 0 });
      study.submitProficiency('UX-REG-2', experiencedAnswers);
      study.finishInstructions('UX-REG-2');

      const [t1, t2] = UX_TASK_SETS[0].taskIds;
      await study.diagnose('UX-REG-2', t1, { diagnosisText: 'Checking bug one in V1.', suspectedLine: getTask(t1).advice!.targetLines[0] });
      await study.submit('UX-REG-2', t1, { finalCode: getTask(t1).patchCode!, decision: 'accept', decisionHistory: [{ decision: 'accept', at: new Date().toISOString() }] });
      study.submitSurvey('UX-REG-2', 'post_task', { confidence: 5, difficulty: 2, helpfulness: 5, effort: 2 });

      // Last V1 task: accept with 0 test runs and 0 evidence views after check
      await study.diagnose('UX-REG-2', t2, { diagnosisText: 'Checking bug two in V1.', suspectedLine: 4 });
      await study.verify('UX-REG-2', t2, getTask(t2).evidence.failingTestCheck!.answer);
      // Accepted after a check, so this attempt alone would not count as uncritical.
      await study.submit('UX-REG-2', t2, { finalCode: getTask(t2).patchCode!, decision: 'accept', decisionHistory: [{ decision: 'accept', at: new Date().toISOString() }] });
      study.submitSurvey('UX-REG-2', 'post_task', { confidence: 5, difficulty: 2, helpfulness: 5, effort: 2 });

      // Task 1 in V2: inject an uncritical accept attempt on V1 right before diagnosing V2,
      // and verify recentUncritical is STILL false because interface changed from v1 to v2.
      store.append('attempts', [
        {
          id: 'att_v1_uncritical',
          participantId: 'UX-REG-2',
          isDemo: false,
          role: 'experimental',
          taskId: 'synthetic-v1-last',
          condition: 'adaptive',
          block: 0,
          indexInBlock: 1,
          study: 'ux',
          ui: 'v1',
          decision: 'accept',
          testRunsAfterAdvice: 0,
          evidenceViews: 0,
          verificationDoneAt: null,
          submittedAt: new Date(Date.now() + 10000).toISOString(),
        },
      ]);

      const v1Feedback = Object.fromEntries([
        ...SUS_ITEMS.map((i) => [i.id, 4]),
        ...UX_TARGET_ITEMS.map((i) => [i.id, 4]),
        ['probe_progress', '2'],
        ['probe_evidence', EVIDENCE_TRUTH[t2]],
        ['probe_test_ownership', TEST_OWNERSHIP_TRUTH],
      ]);
      study.submitSurvey('UX-REG-2', 'ux_feedback', v1Feedback);
      study.finishInstructions('UX-REG-2');

      const t3 = UX_TASK_SETS[1].taskIds[0];
      const adv3 = await study.diagnose('UX-REG-2', t3, { diagnosisText: 'Checking bug one in V2.', suspectedLine: getTask(t3).advice!.targetLines[0] });
      // For sum-to-n (easy, correct, experienced/intermediate): without recentUncritical carryover,
      // score stays below mediumAt and does not trigger medium/strong support from V1 history.
      expect((adv3 as any).check).toBeNull();
      const sess = store.read('sessions').filter((s) => s.id === 'UX-REG-2').at(-1) as any;
      expect(sess.current.signals.recentUncritical).toBe(false);
    } finally {
      grader.stop();
    }
  }, 60000);
});

describe('follow-up server separation (STUDY_MODE)', () => {
  it('a follow-up-only server refuses original-study registrations, redirects / to the study, and a main-only server refuses follow-up ones', async () => {
    const { createApp } = await import('../server/app');
    const { loadConfig } = await import('../server/config');
    const dir = mkdtempSync(join(tmpdir(), 'calibra-mode-'));
    const staticDir = mkdtempSync(join(tmpdir(), 'calibra-static-'));
    temps.push(dir, staticDir);
    const { writeFileSync } = await import('node:fs');
    writeFileSync(join(staticDir, 'index.html'), '<!doctype html>');
    const grader = new Grader();
    const listen = (app: ReturnType<typeof createApp>) =>
      new Promise<{ base: string; close: () => void }>((ok) => {
        const s = app.listen(0, () => {
          const a = s.address();
          ok({ base: `http://127.0.0.1:${typeof a === 'object' && a ? a.port : 0}`, close: () => s.close() });
        });
      });
    const post = (base: string, body: object) => fetch(`${base}/api/sessions`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    try {
      const ux = await listen(createApp({ dataDir: dir, grader, staticDir, studyMode: 'ux' }));
      expect((await post(ux.base, { id: 'MAIN-1', consent: true })).status).toBe(400);
      expect((await post(ux.base, { id: 'UX-1', consent: true, study: 'ux' })).status).toBe(200);
      const root = await fetch(`${ux.base}/`, { redirect: 'manual' });
      expect(root.status).toBe(302);
      expect(root.headers.get('location')).toBe('/?study=ux');
      expect((await (await fetch(`${ux.base}/api/health`)).json()).studyMode).toBe('ux');
      ux.close();
      const main = await listen(createApp({ dataDir: dir, grader, studyMode: 'main' }));
      expect((await post(main.base, { id: 'UX-2', consent: true, study: 'ux' })).status).toBe(400);
      main.close();
      // The follow-up server may never be pointed at the original study's data folder.
      expect(() => loadConfig({ STUDY_MODE: 'ux', DATA_DIR: 'data' })).toThrow(/own DATA_DIR/);
      expect(() => loadConfig({ STUDY_MODE: 'other', DATA_DIR: dir })).toThrow(/STUDY_MODE/);
    } finally {
      grader.stop();
    }
  }, 60000);

  it('logs a server-clock step_start event for each follow-up step (and none for the original study)', () => {
    const { study, store, grader } = makeStudy();
    try {
      study.register({ id: 'UX-STEP', consent: true, study: 'ux', orderOverride: 1 });
      study.register({ id: 'MAIN-STEP', consent: true });
      study.submitProficiency('UX-STEP', experiencedAnswers);
      study.submitProficiency('MAIN-STEP', experiencedAnswers);
      const starts = store.read('events').filter((e) => e.type === 'step_start');
      expect(starts.filter((e) => e.participantId === 'UX-STEP').map((e) => [e.stepIndex, e.stepKind, e.ui])).toEqual([
        [0, 'proficiency', null],
        [1, 'ux_intro', 'v2'],
      ]);
      expect(starts.filter((e) => e.participantId === 'MAIN-STEP')).toHaveLength(0);
    } finally {
      grader.stop();
    }
  });
});
