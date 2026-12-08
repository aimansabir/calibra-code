// Authentic screenshots of the running app (V1 baseline and V2 redesign) at identical
// viewports, plus automated accessibility scans (axe-core) of every participant screen.
// Only runs with CAPTURE=1:  $env:CAPTURE='1'; npx playwright test e2e/capture.spec.ts
// Output: docs/followup/screenshots/*.png and docs/followup/accessibility-scan.json
// Uses demo sessions only; the small "demo" strips are hidden for the pictures.
import AxeBuilder from '@axe-core/playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { getTask } from '../src/study/tasks';
import { likertAll, uid } from './helpers';

test.skip(process.env.CAPTURE !== '1', 'set CAPTURE=1 to capture screenshots');
test.setTimeout(600000);

const OUT = 'docs/followup/screenshots';
mkdirSync(OUT, { recursive: true });
const scans: Record<string, { violations: { id: string; impact: string | null; help: string; nodes: number }[]; passes: number }> = {};

const VIEWPORTS = {
  '1366x768': { width: 1366, height: 768 },
  '1440x900': { width: 1440, height: 900 },
  '1920x1080': { width: 1920, height: 1080 },
  '390x844': { width: 390, height: 844 },
} as const;

async function shot(page: Page, name: string, opts: { full?: boolean; viewports?: (keyof typeof VIEWPORTS)[]; scan?: boolean } = {}) {
  await page.addStyleTag({ content: '.demo-strip{display:none!important}' });
  await page.waitForTimeout(250);
  const original = page.viewportSize()!;
  for (const vp of opts.viewports ?? ['1440x900']) {
    await page.setViewportSize(VIEWPORTS[vp]);
    await page.waitForTimeout(200);
    await page.screenshot({ path: `${OUT}/${name}_${vp}.png`, fullPage: opts.full ?? false });
    if (vp === '390x844' || vp === '1366x768') {
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      scans[`${name}@${vp}`] = { ...(scans[`${name}@${vp}`] ?? { violations: [], passes: 0 }), horizontalOverflow: overflow } as never;
    }
  }
  await page.setViewportSize(original);
  if (opts.scan !== false) {
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    scans[name] = { violations: r.violations.map((v) => ({ id: v.id, impact: v.impact ?? null, help: v.help, nodes: v.nodes.length })), passes: r.passes.length };
  }
}

const ALL: (keyof typeof VIEWPORTS)[] = ['1366x768', '1440x900', '1920x1080', '390x844'];
const LAPTOP: (keyof typeof VIEWPORTS)[] = ['1366x768', '1440x900'];

async function setupUx(page: Page, order: number) {
  await page.goto(`/?study=ux&demo=1&order=${order}`);
  await expect(page.getByRole('heading', { name: 'Calibra Code' })).toBeVisible();
  if (order === 1) await shot(page, 'v2_00_welcome_setup', { viewports: ALL, full: true });
  await page.getByLabel('Anonymous participant ID').fill(`CAP-${uid()}`);
  await page.getByLabel('Year of study').selectOption('2nd year');
  await page.getByLabel('Programming experience').selectOption('1 to 2 years');
  await page.getByLabel('Prior use of AI coding tools').selectOption('Weekly');
  await page.getByRole('group', { name: /confident are you writing Python/ }).getByLabel('3').check();
  await page.getByRole('group', { name: /used CALIBRA CODE before/ }).getByLabel('No, first time').check();
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Continue →' }).click();
  await expect(page.getByRole('heading', { name: 'A few Python questions' })).toBeVisible();
  if (order === 1) await shot(page, 'shared_01_proficiency', { viewports: LAPTOP });
  const groups = page.locator('fieldset.choice');
  for (let i = 0; i < (await groups.count()); i++) await groups.nth(i).getByRole('radio').first().check(); // beginner
  await page.getByRole('button', { name: 'Continue' }).click();
}

async function v1Task(page: Page, prefix: string, taskId: string) {
  await expect(page.getByText('Python ready')).toBeVisible({ timeout: 90000 });
  await page.getByRole('button', { name: '✓ Run tests' }).click();
  await expect(page.locator('.tab-body .badge').first()).not.toHaveText('not run');
  await shot(page, `${prefix}_a_diagnose`, { viewports: [...LAPTOP, '1920x1080', '390x844'] });
  await page.getByLabel('What do you think is wrong?').fill('The condition that decides the grade looks off at the boundary.');
  await page.getByRole('button', { name: 'Get AI suggestion' }).click();
  await expect(page.getByRole('heading', { name: '2. AI suggestion' })).toBeVisible();
  const card = page.locator('.check-card');
  if (await card.isVisible()) {
    await shot(page, `${prefix}_b_check`, { viewports: LAPTOP });
    const ev = getTask(taskId).evidence;
    const c = ev.failingTestCheck ?? ev.suspiciousLineCheck;
    if (c && (await card.getByLabel(c.answer, { exact: true }).count())) await card.getByLabel(c.answer, { exact: true }).check();
    else await card.getByRole('radio').first().check();
    await card.getByRole('button', { name: 'Submit answer' }).click();
    await expect(card.locator('.feedback')).toBeVisible();
  }
  await shot(page, `${prefix}_c_evidence_decision`, { viewports: LAPTOP });
  await page.getByRole('heading', { name: '3. Your decision' }).scrollIntoViewIfNeeded();
  await shot(page, `${prefix}_d_decision_scrolled`, { viewports: LAPTOP, scan: false });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByRole('button', { name: /Reject/ }).click();
  await page.getByRole('button', { name: 'Submit final code' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByRole('heading', { name: 'About that task' })).toBeVisible();
}

async function v2Task(page: Page, prefix: string, taskId: string, n: number) {
  await expect(page.getByText('Python ready')).toBeVisible({ timeout: 90000 });
  await page.getByRole('button', { name: '✓ Run tests' }).click();
  await page.getByLabel('Your diagnosis').fill('The condition that decides the grade looks off at the boundary.');
  await shot(page, `${prefix}_a_diagnose`, { viewports: [...LAPTOP, '1920x1080', '390x844'] });
  await page.locator('.v2-assist-foot .v2-primary').click();
  await expect(page.getByRole('heading', { name: 'AI suggestion' })).toBeVisible();
  if (await page.locator('.v2-options').isVisible()) {
    await shot(page, `${prefix}_b_check`, { viewports: LAPTOP });
    const ev = getTask(taskId).evidence;
    const c = ev.failingTestCheck ?? ev.suspiciousLineCheck;
    const opts = page.locator('.v2-options');
    if (c && (await opts.getByLabel(c.answer, { exact: true }).count())) await opts.getByLabel(c.answer, { exact: true }).check();
    else await opts.getByRole('radio').first().check();
    await page.locator('.v2-assist-foot .v2-primary').click();
    await expect(page.locator('.v2-feedback')).toBeVisible();
  }
  await shot(page, `${prefix}_c_evidence_decision`, { viewports: LAPTOP });
  await page.getByRole('button', { name: 'Inspect details →' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await shot(page, `${prefix}_d_evidence_details`, { viewports: LAPTOP });
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /^Reject/ }).click();
  await shot(page, `${prefix}_e_ready_to_submit`, { viewports: LAPTOP });
  await page.locator('.v2-assist-foot .v2-primary').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Submit' }).click();
  await expect(page.locator('.v2-flash')).toContainText(`Task ${n} of 4 complete`);
}

async function feedback(page: Page, name?: string) {
  await expect(page.getByRole('heading', { name: /About the (first|second) version/ })).toBeVisible();
  if (name) await shot(page, name, { viewports: ['1440x900', '390x844'], full: true });
  const g = page.locator('fieldset.v2-q');
  for (let i = 0; i < (await g.count()); i++) await g.nth(i).getByRole('radio').nth(i < 3 ? 0 : 3).check();
  await page.getByRole('button', { name: 'Continue →' }).click();
}

test('capture V1 → V2 (order 1) and V2 → V1 (order 2) screens with accessibility scans', async ({ page }) => {
  // Original study entry screen (the "before" landing page).
  await page.goto('/?demo=1');
  await expect(page.getByLabel('Anonymous participant ID')).toBeVisible();
  await shot(page, 'v1_00_original_setup', { viewports: LAPTOP, full: true });

  // Order 1: V1 first (tasks of set X), then V2 (set Y).
  await setupUx(page, 1);
  await expect(page.locator('main h1')).toHaveText('How the tasks work');
  await shot(page, 'v1_01_instructions', { viewports: LAPTOP });
  await page.getByRole('button', { name: 'Start the first task' }).click();
  await v1Task(page, 'v1_02_task1', 'average-positive');
  await shot(page, 'v1_03_post_task_questions', { viewports: LAPTOP, full: true });
  await likertAll(page, '4');
  await page.getByRole('button', { name: 'Continue' }).click();
  await v1Task(page, 'v1_04_task2', 'letter-grade');
  await likertAll(page, '4');
  await page.getByRole('button', { name: 'Continue' }).click();
  await feedback(page, 'shared_05_version_questionnaire');
  await expect(page.getByRole('heading', { name: 'Four steps per task' })).toBeVisible();
  await shot(page, 'v2_01_intro', { viewports: LAPTOP });
  await page.getByRole('button', { name: 'Start the first task →' }).click();
  await v2Task(page, 'v2_02_task3', 'sum-to-n', 3);
  await shot(page, 'v2_03_task_saved_confirmation', { viewports: ['1440x900'] });
  await v2Task(page, 'v2_04_task4', 'second-largest', 4);
  await feedback(page);
  await expect(page.getByRole('heading', { name: 'Comparing the two versions' })).toBeVisible();
  await shot(page, 'shared_06_final_comparison', { viewports: ['1440x900', '390x844'], full: true });
  for (const g of await page.locator('fieldset.v2-q').all()) await g.getByLabel('No preference / neutral').check();
  await page.getByRole('button', { name: 'Continue →' }).click();
  await expect(page.getByRole('heading', { name: "You're all set!" })).toBeVisible();
  await shot(page, 'shared_07_debrief', { viewports: ['1440x900', '390x844'], full: true });

  // Order 2: V2 on set X, so V1 and V2 can be compared on the SAME task at the same viewport.
  await page.getByRole('button', { name: /Finish and close session/ }).click();
  await setupUx(page, 2);
  await page.getByRole('button', { name: 'Start the first task →' }).click();
  await v2Task(page, 'v2_10_task1_same_as_v1', 'average-positive', 1);
  await v2Task(page, 'v2_11_task2_same_as_v1', 'letter-grade', 2);

  writeFileSync('docs/followup/accessibility-scan.json', JSON.stringify({ generatedAt: new Date().toISOString(), tool: 'axe-core via @axe-core/playwright, tags wcag2a/aa + wcag21a/aa', scans }, null, 2));
});
