// End-to-end tests for the follow-up usability study (V1 original vs V2 redesign).
// Two demo participants cover both counterbalanced orders and, between them, every
// adaptive support level in both interfaces, correct and incorrect check answers,
// Accept / Edit / Reject, evidence details, reload and offline recovery, neutral
// preferences, and the exported records the analysis relies on.
import { expect, test, type Page } from '@playwright/test';
import { getTask } from '../src/study/tasks';
import { SUS_ITEMS } from '../src/study/surveyItems';
import { EVIDENCE_TRUTH, TEST_OWNERSHIP_TRUTH } from '../src/study/uxPlan';
import { likertAll, researchHeaders, uid } from './helpers';

type Decision = 'accept' | 'edit' | 'reject';
type Plan = { taskId: string; line: string; check: 'correct' | 'wrong' | null; expectLevel: 'low' | 'medium' | 'strong'; decision: Decision };

const CORRECT_QUIZ = ['3', '[1, 2, 3, 4]', '[2, 4, 6]', '1', '-1', '[1, 9]'];

async function setupUx(page: Page, query: string, id: string) {
  await page.goto(`/?study=ux&demo=1&${query}`);
  await expect(page.getByRole('heading', { name: 'Calibra Code' })).toBeVisible();
  await page.getByLabel('Anonymous participant ID').fill(id);
  await page.getByLabel('Year of study').selectOption('2nd year');
  await page.getByLabel('Programming experience').selectOption('1 to 2 years');
  await page.getByLabel('Prior use of AI coding tools').selectOption('Weekly');
  await page.getByRole('group', { name: /confident are you writing Python/ }).getByLabel('3').check();
  await page.getByRole('group', { name: /used CALIBRA CODE before/ }).getByLabel('No, first time').check();
  // Consent is required: the form refuses to start without it.
  await page.getByRole('button', { name: 'Continue →' }).click();
  await expect(page.getByRole('alert')).toContainText('consent');
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Continue →' }).click();
}

async function quiz(page: Page, experienced: boolean) {
  await expect(page.getByRole('heading', { name: 'A few Python questions' })).toBeVisible();
  const groups = page.locator('fieldset.choice');
  for (let i = 0; i < (await groups.count()); i++) {
    if (experienced) await groups.nth(i).getByLabel(CORRECT_QUIZ[i], { exact: true }).check();
    else await groups.nth(i).getByRole('radio').first().check();
  }
  await page.getByRole('button', { name: 'Continue' }).click();
}

// Medium support asks the generic evidence question; strong support asks the task's own check.
const EVIDENCE_OPTIONS = ['The evidence supports the suggestion', 'The evidence contradicts the suggestion', "The evidence is mixed or I can't tell"];
function checkAnswer(p: Plan) {
  const t = getTask(p.taskId);
  if (p.expectLevel === 'medium') {
    const right = EVIDENCE_OPTIONS[t.advice!.correctness === 'correct' ? 0 : 1];
    return p.check === 'correct' ? right : EVIDENCE_OPTIONS.find((o) => o !== right)!;
  }
  const ev = t.evidence;
  const c = ev.failingTestCheck ?? ev.suspiciousLineCheck ?? ev.prediction;
  if (!c) return null;
  return p.check === 'correct' ? c.answer : c.options.find((o) => o !== c.answer)!;
}

// ---- V1 (original workspace, restored from main) ----
async function v1Task(page: Page, p: Plan) {
  await expect(page.getByText('Python ready')).toBeVisible({ timeout: 90000 });
  // Faithful baseline: none of the later Phase 3 refinements are present.
  await expect(page.locator('.decision-note, .evidence-summary, .why-check')).toHaveCount(0);
  await expect(page.getByRole('tab', { name: 'Visible tests' })).toBeVisible();
  await page.getByRole('button', { name: '✓ Run tests' }).click();
  await expect(page.locator('.tab-body .badge').first()).not.toHaveText('not run');

  const ask = page.getByRole('button', { name: 'Get AI suggestion' });
  await expect(ask).toBeDisabled(); // diagnosis first
  await page.getByLabel('What do you think is wrong?').fill('I think one of the conditions handles an edge case wrongly.');
  await page.getByLabel('Which line is most likely wrong?').selectOption(p.line);
  await ask.click();
  await expect(page.getByRole('heading', { name: '2. AI suggestion' })).toBeVisible();
  await expect(page.locator('.demo-strip.small')).toContainText(`support ${p.expectLevel}`);

  const card = page.locator('.check-card');
  if (p.check) {
    await expect(card).toBeVisible();
    await expect(page.getByRole('button', { name: /Accept/ })).toBeDisabled();
    if (p.expectLevel === 'strong') await expect(page.locator('.diff')).toHaveCount(0); // patch withheld
    const answer = checkAnswer(p);
    if (answer) await card.getByLabel(answer, { exact: true }).check();
    else await card.getByRole('radio').first().check();
    await card.getByRole('button', { name: 'Submit answer' }).click();
    await expect(card.locator('.feedback')).toBeVisible();
  } else {
    await expect(card).toHaveCount(0);
  }
  await expect(page.locator('.diff')).toBeVisible(); // unlocked
  await decide(page, p.decision);
  await page.getByRole('button', { name: 'Submit final code' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Submit' }).click();
}

async function decide(page: Page, d: Decision) {
  const label = d[0].toUpperCase() + d.slice(1);
  await page.getByRole('button', { name: new RegExp(`^(✓ |✎ |✕ )?${label}`) }).click();
  await expect(page.getByRole('button', { name: new RegExp(`^(✓ |✎ |✕ )?${label}`) })).toHaveAttribute('aria-pressed', 'true');
  if (d === 'edit') {
    await page.locator('.cm-content').click();
    await page.keyboard.press('Control+End');
    await page.keyboard.type('\n# reviewed');
  }
}

async function v1PostTask(page: Page) {
  await expect(page.getByRole('heading', { name: 'About that task' })).toBeVisible();
  await likertAll(page, '4');
  await page.getByRole('button', { name: 'Continue' }).click();
}

// ---- V2 (redesign) ----
async function v2Task(page: Page, p: Plan, n: number, extras: { evidenceModal?: boolean; reload?: boolean; offline?: boolean } = {}) {
  await expect(page.getByText('Python ready')).toBeVisible({ timeout: 90000 });
  await expect(page.locator('.v2-task-tag')).toHaveText(`Task ${n} of 4`);
  await expect(page.locator('.v2-stages [aria-current="step"]')).toHaveText('Diagnose');
  await page.getByRole('button', { name: '✓ Run tests' }).click();
  await expect(page.locator('.v2-out .v2-chip').first()).toContainText('visible tests pass');

  const next = page.locator('.v2-assist-foot .v2-primary');
  await expect(next).toHaveText('Get AI suggestion');
  await expect(next).toBeDisabled();
  await page.getByLabel('Your diagnosis').fill('I think one of the conditions handles an edge case wrongly.');
  await page.getByLabel('Most likely line').selectOption(p.line);
  await next.click();
  await expect(page.getByRole('heading', { name: 'AI suggestion' })).toBeVisible();
  await expect(page.locator('.v2-box .demo-strip')).toContainText(p.expectLevel);
  // Evidence summary is visible without opening anything.
  await expect(page.getByRole('region', { name: 'Evidence about the AI fix' })).toBeVisible();

  if (extras.reload) {
    await page.reload();
    await expect(page.getByRole('heading', { name: 'AI suggestion' })).toBeVisible();
    await expect(page.locator('.v2-compare, .v2-box').first()).toBeVisible();
    await expect(page.getByText('Draft restored from this browser')).toBeVisible();
  }

  if (extras.offline) {
    await page.context().setOffline(true);
    await expect(page.getByText("Can't reach the study server.")).toBeVisible();
    await page.context().setOffline(false);
    await expect(page.locator('.v2-status')).toContainText('Saved', { timeout: 20000 });
  }

  const decisions = page.getByRole('group', { name: 'Decision about the AI suggestion' }).getByRole('button');
  if (p.check) {
    await expect(page.locator('.v2-stages [aria-current="step"]')).toHaveText('Check');
    await expect(page.locator('.v2-why')).toBeVisible(); // says why the check is asked
    for (let i = 0; i < 3; i++) await expect(decisions.nth(i)).toBeDisabled();
    if (p.expectLevel === 'strong') await expect(page.locator('.v2-withheld')).toBeVisible();
    const answer = checkAnswer(p);
    const opts = page.locator('.v2-options');
    if (answer) await opts.getByLabel(answer, { exact: true }).check();
    else await opts.getByRole('radio').first().check();
    await next.click(); // Submit answer
    await expect(page.locator('.v2-feedback')).toBeVisible();
    await expect(page.locator('.v2-options')).toHaveCount(0); // collapsed, feedback kept
  }
  await expect(page.locator('.v2-diff')).toBeVisible();
  await expect(page.locator('.v2-stages [aria-current="step"]')).toHaveText('Decide');
  // All three decisions are equally available and none is preselected.
  for (let i = 0; i < 3; i++) {
    await expect(decisions.nth(i)).toBeEnabled();
    await expect(decisions.nth(i)).toHaveAttribute('aria-pressed', 'false');
  }

  if (extras.evidenceModal) {
    const trigger = page.getByRole('button', { name: 'Inspect details →' });
    await trigger.click();
    const dialog = page.getByRole('dialog', { name: 'Evidence for AI Suggestion' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Close evidence details' })).toBeFocused();
    // Focus stays trapped in the dialog: close button -> scrollable body -> back to close.
    await page.keyboard.press('Tab');
    await expect(dialog.locator('.v2-modal-body')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(dialog.getByRole('button', { name: 'Close evidence details' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused(); // focus restored
  }

  await decide(page, p.decision);
  await expect(next).toHaveText('Submit final code');
  await next.click();
  await page.getByRole('dialog').getByRole('button', { name: 'Submit' }).click();
  await expect(page.locator('.v2-flash')).toContainText(`Task ${n} of 4 complete`);
}

async function feedback(page: Page, which: 'first' | 'second', truth: { remaining: string; evidence: string }, reloadMidway = false) {
  await expect(page.getByRole('heading', { name: `About the ${which} version` })).toBeVisible();
  // SUS wording is shown exactly as the standard items (same as the original study).
  const legends = await page.locator('fieldset.v2-q legend').allInnerTexts();
  for (const [n, i] of SUS_ITEMS.entries()) expect(legends.some((l) => l.startsWith(`${n + 1}. ${i.text}`))).toBe(true);
  await expect(page.locator('fieldset.v2-q')).toHaveCount(3 + 5 + 10);

  const group = (name: RegExp) => page.getByRole('group', { name });
  await group(/how many coding tasks remain/).getByLabel(truth.remaining, { exact: true }).check();
  await group(/what did the visible evidence show/).getByLabel(truth.evidence, { exact: true }).check();
  if (reloadMidway) {
    await page.reload();
    await expect(group(/how many coding tasks remain/).getByLabel(truth.remaining, { exact: true })).toBeChecked();
  }
  await group(/which code did each set/).getByLabel(TEST_OWNERSHIP_TRUTH, { exact: true }).check();
  // Validation points at the gap instead of accepting a half-filled form.
  await page.getByRole('button', { name: 'Continue →' }).click();
  await expect(page.getByRole('alert')).toContainText('15 left');
  const scales = page.locator('fieldset.v2-q');
  for (let i = 3; i < (await scales.count()); i++) await scales.nth(i).getByLabel('4', { exact: true }).check();
  await page.getByLabel(/Anything that confused you/).fill('Nothing in particular.');
  await page.getByRole('button', { name: 'Continue →' }).click();
}

async function finalComparison(page: Page) {
  await expect(page.getByRole('heading', { name: 'Comparing the two versions' })).toBeVisible();
  const groups = page.locator('fieldset.v2-q');
  await expect(groups).toHaveCount(3);
  for (let i = 0; i < 3; i++) await expect(groups.nth(i).getByLabel('No preference / neutral')).toBeVisible();
  await groups.nth(0).getByLabel('No preference / neutral').check();
  await groups.nth(1).getByLabel('Second version').check();
  await groups.nth(2).getByLabel('First version').check();
  await page.getByRole('button', { name: 'Continue →' }).click();
  await expect(page.getByRole('heading', { name: "You're all set!" })).toBeVisible();
}

async function exported(page: Page, id: string) {
  // Interaction events are batched every 1.5 s; wait for the queue to drain before exporting.
  await page.waitForTimeout(3000);
  await expect(page.locator('.v2-status')).toContainText('Saved');
  const all = await (await page.request.get('/api/export/all.json?demo=1', { headers: researchHeaders })).json();
  const mine = (c: string) => (all[c] as any[]).filter((r) => r.participantId === id || r.id === id);
  return { participants: mine('participants'), attempts: mine('attempts'), surveys: mine('surveys'), events: mine('events') };
}

function checkRecords(d: Awaited<ReturnType<typeof exported>>, order: ('v1' | 'v2')[], plans: Plan[]) {
  const p = d.participants[0];
  expect(p).toMatchObject({ study: 'ux', isDemo: true, uiOrder: order, priorCalibraUse: 'No, first time' });
  expect(d.participants[0].completedAt).toBeTruthy();

  // Task allocation: set X in the first half, set Y in the second, each under the assigned interface.
  expect(d.attempts.map((a: any) => [a.taskId, a.ui])).toEqual(plans.map((pl, i) => [pl.taskId, order[i < 2 ? 0 : 1]]));
  for (const [i, a] of d.attempts.entries()) {
    expect(a.study).toBe('ux');
    expect(a.support.level).toBe(plans[i].expectLevel);
    expect(a.decision).toBe(plans[i].decision);
    expect(a.firstDecisionMs).toBeGreaterThanOrEqual(0);
    expect(a.finalDecisionMs).toBeGreaterThanOrEqual(a.firstDecisionMs);
    expect(a.finalDecisionMs).toBeLessThanOrEqual(a.completionMs);
    if (plans[i].check) expect(a.verificationCorrect).toBe(plans[i].check === 'correct');
    // No carryover of "recent uncritical acceptance" from the other interface.
    if (i === 2) expect(a.signals.recentUncritical).toBe(false);
  }

  // Questionnaires: V1 keeps its per-task questions, V2 has none; one comparative questionnaire per version.
  const post = d.surveys.filter((s: any) => s.kind === 'post_task');
  expect(post.map((s: any) => s.ui)).toEqual(['v1', 'v1']);
  const fb = d.surveys.filter((s: any) => s.kind === 'ux_feedback');
  expect(fb.map((s: any) => s.ui)).toEqual(order);
  for (const s of d.surveys) {
    expect(s.completionMs).toBeGreaterThanOrEqual(0);
    expect(Date.parse(s.startedAt)).toBeLessThanOrEqual(Date.parse(s.submittedAt));
  }
  expect(fb[0].scores).toMatchObject({ sus: 50, probeProgressCorrect: 1, probeEvidenceCorrect: 1, probeTestOwnershipCorrect: 1 });
  const fin = d.surveys.filter((s: any) => s.kind === 'ux_final');
  expect(fin).toHaveLength(1);
  expect(fin[0].responses).toMatchObject({ ux_prefer_overall_ui: 'neutral', ux_prefer_evidence_ui: order[1], ux_prefer_effort_ui: order[0] });

  // Server-clock step boundaries for workflow timing, one per step.
  const starts = d.events.filter((e: any) => e.type === 'step_start');
  expect(starts.map((e: any) => e.stepIndex)).toEqual([...Array(13).keys()]);
  // Interaction log: categorised, attributed to the right version, and never the typed text.
  const presses = d.events.filter((e: any) => e.type === 'ui_press');
  expect(presses.length).toBeGreaterThan(10);
  for (const e of presses) {
    expect(['control', 'disabled_attempt', 'non_interactive_click']).toContain(e.payload.category);
    expect(JSON.stringify(e.payload)).not.toContain('edge case wrongly');
    if (e.stepKind === 'task') expect(e.ui).toBe(d.attempts.find((a: any) => a.taskId === e.taskId).ui);
  }
}

test('follow-up order 1 (V1 → V2): experienced participant, low/strong in V1, low/medium in V2', async ({ page }) => {
  const id = `UXE-${uid()}`;
  const plans: Plan[] = [
    { taskId: 'average-positive', line: '9', check: null, expectLevel: 'low', decision: 'accept' },
    { taskId: 'letter-grade', line: '3', check: 'wrong', expectLevel: 'strong', decision: 'reject' },
    { taskId: 'sum-to-n', line: '4', check: null, expectLevel: 'low', decision: 'edit' },
    { taskId: 'second-largest', line: '3', check: 'correct', expectLevel: 'medium', decision: 'accept' },
  ];
  await setupUx(page, 'order=1', id);
  await quiz(page, true);
  await expect(page.locator('main h1')).toHaveText('How the tasks work');
  await page.getByRole('button', { name: 'Start the first task' }).click();
  await expect(page.getByText('Part 1 of 2 · Task 1 of 2')).toBeVisible(); // original V1 top bar
  await v1Task(page, plans[0]);
  await v1PostTask(page);
  await v1Task(page, plans[1]);
  await v1PostTask(page);
  await feedback(page, 'first', { remaining: '2', evidence: EVIDENCE_TRUTH['letter-grade'] }, true);
  await expect(page.getByRole('heading', { name: 'Four steps per task' })).toBeVisible();
  await page.getByRole('button', { name: 'Start the first task →' }).click();
  await v2Task(page, plans[2], 3, { reload: true });
  // No questionnaire between V2 tasks.
  await v2Task(page, plans[3], 4, { evidenceModal: true });
  await feedback(page, 'second', { remaining: '0', evidence: EVIDENCE_TRUTH['second-largest'] });
  await finalComparison(page);
  checkRecords(await exported(page, id), ['v1', 'v2'], plans);
});

test('follow-up order 2 (V2 → V1): beginner participant, medium/strong in both versions', async ({ page }) => {
  const id = `UXE-${uid()}`;
  const plans: Plan[] = [
    { taskId: 'average-positive', line: '', check: 'correct', expectLevel: 'medium', decision: 'accept' },
    { taskId: 'letter-grade', line: '', check: 'correct', expectLevel: 'strong', decision: 'reject' },
    { taskId: 'sum-to-n', line: '', check: 'wrong', expectLevel: 'medium', decision: 'accept' },
    { taskId: 'second-largest', line: '', check: 'correct', expectLevel: 'strong', decision: 'edit' },
  ];
  await setupUx(page, 'order=2', id);
  await quiz(page, false);
  await expect(page.getByRole('heading', { name: 'Four steps per task' })).toBeVisible();
  await page.getByRole('button', { name: 'Start the first task →' }).click();
  await v2Task(page, plans[0], 1, { offline: true });
  await v2Task(page, plans[1], 2, { evidenceModal: true });
  await feedback(page, 'first', { remaining: '2', evidence: EVIDENCE_TRUTH['letter-grade'] });
  await expect(page.locator('main h1')).toHaveText('How the tasks work');
  await page.getByRole('button', { name: 'Start the first task' }).click();
  await v1Task(page, plans[2]);
  await v1PostTask(page);
  await v1Task(page, plans[3]);
  await v1PostTask(page);
  await feedback(page, 'second', { remaining: '0', evidence: EVIDENCE_TRUTH['second-largest'] });
  await finalComparison(page);
  checkRecords(await exported(page, id), ['v2', 'v1'], plans);
});

test('follow-up IDs are unique, orders are balanced automatically, and follow-up data stays separate', async ({ request }) => {
  const reg = (id: string, extra: Record<string, unknown> = {}) =>
    request.post('/api/sessions', { data: { id, consent: true, study: 'ux', priorCalibraUse: 'Not sure', ...extra } });
  const counts = async () => {
    const rows = await (await request.get('/api/export/participants.json', { headers: researchHeaders })).json();
    const c = [0, 0];
    for (const p of rows) if (p.study === 'ux' && !p.isDemo) c[p.uxOrder]++;
    return { rows, c };
  };
  const a = `UXB-${uid()}`;
  const before = (await counts()).c;
  const first = await (await reg(a)).json();
  expect((await reg(a)).status()).toBe(409); // duplicate ID refused
  expect(first.demo).toBeUndefined(); // not demo: no internals sent to the browser
  const afterFirst = await counts();
  // Automatic allocation gives the least-used interface order (ties go to order 1).
  expect(afterFirst.rows.find((p: any) => p.id === a).uxOrder).toBe(before.indexOf(Math.min(...before)));
  const b = `UXB-${uid()}`;
  await reg(b);
  const after = await counts();
  expect(after.rows.find((p: any) => p.id === b).uxOrder).toBe(afterFirst.c.indexOf(Math.min(...afterFirst.c)));
  const all = after.rows;
  // Overview keeps follow-up participants out of the original study's balance tables.
  const ov = await (await request.get('/api/overview', { headers: researchHeaders })).json();
  expect(ov.ux.participants).toBeGreaterThanOrEqual(2);
  const mainStarted = ov.orders.reduce((n: number, o: any) => n + o.started, 0);
  const mainIds = all.filter((p: any) => p.study !== 'ux').length;
  expect(mainStarted).toBe(mainIds);
});
