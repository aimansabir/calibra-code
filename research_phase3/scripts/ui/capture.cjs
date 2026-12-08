// Authentic screenshot capture + axe-core scans of the ORIGINAL (tested) interface, run against a LOCAL server
// with an isolated DATA_DIR and demo sessions only (never the production study).
//   BASE=http://localhost:3123 OUT=research_phase3/screenshots/original node research_phase3/scripts/ui/capture.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE || 'http://localhost:3123';
const OUT = process.env.OUT || 'research_phase3/screenshots/original';
const AXE_OUT = process.env.AXE_OUT || 'research_phase3/logs/axe';
const KEY = process.env.RESEARCH_KEY || 'local-eval-key-0123456789';
const TAG = process.env.TAG || 'original';
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(AXE_OUT, { recursive: true });
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js', { paths: [process.cwd()] }), 'utf8');
const index = [];
const axeRows = [];
const counts = [];

const RIGHT = { q1: '3', q2: '[1, 2, 3, 4]', q3: '[2, 4, 6]', q4: '1', q5: '-1', q6: '[1, 9]' };
// line the AI targets per task (task.json advice.targetLines[0]); used to "agree" with the AI line
const TARGET = { 'Sum of the first n numbers': 4, 'Letter grades': 3, 'Average of positive numbers': 9, 'Second largest value': 3,
  'Course averages': 7, 'Count the peaks': 5, 'Count the vowels': 4 };

async function shot(page, name, what, meta = {}) {
  const vp = page.viewportSize();
  const file = `${name}_${vp.width}x${vp.height}.png`;
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(OUT, file), fullPage: meta.full !== false });
  index.push({ file, viewport: `${vp.width}x${vp.height}`, url: page.url().replace(BASE, ''), what, ...meta });
}

async function axe(page, screen) {
  await page.addScriptTag({ content: AXE });
  const r = await page.evaluate(async () => await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] } }));
  fs.writeFileSync(path.join(AXE_OUT, `${TAG}_${screen}.json`), JSON.stringify(r.violations, null, 1));
  for (const v of r.violations) axeRows.push({ screen, id: v.id, impact: v.impact, nodes: v.nodes.length, help: v.help, example: v.nodes[0]?.target.join(' ') });
}

async function setup(page, query, id, prof) {
  await page.goto(`${BASE}/${query}`);
  await page.waitForSelector('text=Anonymous participant ID');
  await shot(page, '01_setup_consent', 'Setup: information, consent, background questions (empty)', { full: true });
  await axe(page, 'setup');
  await page.getByLabel('Anonymous participant ID').fill(id);
  await page.getByLabel('Year of study').selectOption('2nd year');
  await page.getByLabel('Programming experience').selectOption('1 to 2 years');
  await page.getByRole('group', { name: /confident are you writing Python/ }).getByLabel('3').check();
  await page.getByRole('group', { name: /AI tools/ }).getByLabel('Weekly').check();
  await page.getByRole('checkbox').check();
  await shot(page, '02_setup_filled', 'Setup: filled in, consent ticked');
  await page.getByRole('button', { name: 'Start' }).click();
  await page.getByRole('heading', { name: 'A few Python questions' }).waitFor();
  await shot(page, '03_proficiency_quiz', 'Proficiency quiz (6 items)');
  await axe(page, 'proficiency');
  const groups = page.locator('fieldset.choice');
  for (let i = 0; i < (await groups.count()); i++) {
    const g = groups.nth(i);
    if (prof === 'experienced') await g.getByLabel(RIGHT[`q${i + 1}`], { exact: true }).check();
    else await g.getByRole('radio').last().check(); // mostly wrong answers -> beginner
  }
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Start the practice task' }).waitFor();
  await shot(page, '04_instructions', 'Instructions screen');
  await axe(page, 'instructions');
  await page.getByRole('button', { name: 'Start the practice task' }).click();
}

async function doTask(page, label, opts = {}) {
  await page.getByText('Python ready').waitFor({ timeout: 120000 });
  const title = (await page.locator('main h1').first().textContent()).trim();
  const p = `${label}`;
  const clicks = [];
  if (opts.capture) { await shot(page, `${p}_a_initial`, `Workspace on task open: ${title}`, opts.meta); }
  if (opts.axe) await axe(page, `${opts.axe}_before_advice`);
  await page.getByRole('button', { name: '✓ Run tests' }).click(); clicks.push('Run tests');
  await page.waitForTimeout(800);
  if (await page.getByRole('heading', { name: 'No AI for this task' }).isVisible()) {
    if (opts.capture) await shot(page, `${p}_b_transfer`, `Transfer task without AI: ${title}`, opts.meta);
  } else {
    // error state: too-short diagnosis keeps button disabled
    await page.getByLabel('What do you think is wrong?').fill('loop');
    if (opts.capture && opts.errorShots) await shot(page, `${p}_b_diagnosis_too_short`, 'Error prevention: diagnosis shorter than 10 characters keeps "Get AI suggestion" disabled', opts.meta);
    await page.getByLabel('What do you think is wrong?').fill(opts.diagnosis || 'I think the condition handles an edge case wrongly.'); clicks.push('type diagnosis');
    const line = opts.agree ? String(TARGET[title] ?? '') : '';
    if (line) { await page.getByLabel('Which line is most likely wrong?').selectOption(line); clicks.push('choose line'); }
    if (opts.capture) await shot(page, `${p}_c_diagnosis_filled`, `Diagnosis written before advice: ${title}`, opts.meta);
    await page.getByRole('button', { name: 'Get AI suggestion' }).click(); clicks.push('Get AI suggestion');
    await page.getByRole('heading', { name: '2. AI suggestion' }).waitFor();
    await page.waitForTimeout(600);
    const strip = (await page.locator('.block.ai .demo-strip').textContent().catch(() => '')) || '';
    if (opts.capture) await shot(page, `${p}_d_suggestion`, `AI suggestion as first shown: ${title} [${strip.trim()}]`, { ...opts.meta, demo: strip.trim() });
    if (opts.axe) await axe(page, `${opts.axe}_with_advice`);
    const check = page.locator('.check-card');
    if (await check.isVisible()) {
      await check.getByRole('radio').first().check(); clicks.push('choose check answer');
      await check.getByRole('button', { name: 'Submit answer' }).click(); clicks.push('Submit answer');
      await check.locator('.feedback').waitFor();
      if (opts.capture) await shot(page, `${p}_e_check_feedback`, `Verification answered, feedback shown, patch revealed if withheld: ${title}`, opts.meta);
    }
    const ev = page.locator('details.evidence');
    if (opts.capture && (await ev.count())) {
      if (!(await ev.getAttribute('open'))) { await ev.locator('summary').click(); }
      await shot(page, `${p}_f_evidence_open`, `Evidence panel (patch on visible tests + code checker): ${title}`, opts.meta);
    }
    await page.getByRole('button', { name: /Accept/ }).click(); clicks.push('Accept');
    if (opts.edit) {
      await page.locator('.cm-content').click(); await page.keyboard.press('Control+End'); await page.keyboard.type('\n# reviewed');
      await page.getByRole('button', { name: /Reject/ }).click();
      await page.getByRole('dialog').waitFor();
      if (opts.capture) await shot(page, `${p}_g_confirm_replace`, 'Confirmation dialog when a decision would discard typed changes', { ...opts.meta, full: false });
      await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
    }
    await page.getByRole('button', { name: '✓ Run tests' }).click();
    await page.waitForTimeout(1200);
    if (opts.capture) await shot(page, `${p}_h_decided_tests`, `Decision made, patch in editor, visible tests re-run: ${title}`, opts.meta);
  }
  await page.getByRole('button', { name: 'Submit final code' }).click(); clicks.push('Submit final code');
  await page.getByRole('dialog').waitFor();
  if (opts.capture && opts.errorShots) await shot(page, `${p}_i_confirm_submit`, 'Submit confirmation dialog', { ...opts.meta, full: false });
  await page.getByRole('dialog').getByRole('button', { name: 'Submit' }).click(); clicks.push('confirm Submit');
  await page.waitForTimeout(800);
  counts.push({ label, title, ...opts.meta, required_actions: clicks.length, sequence: clicks.join(' > ') });
  return title;
}

async function runSession(browser, { query, id, prof, prefix, viewport, captureAll, mobile }) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: mobile ? 2 : 1.5 });
  const page = await ctx.newPage();
  await setup(page, query, id, prof);
  let taskNo = 0;
  for (let guard = 0; guard < 40; guard++) {
    await page.waitForTimeout(500);
    const h = ((await page.locator('main h1').first().textContent()) || '').trim();
    const strip = ((await page.locator('.demo-strip').first().textContent().catch(() => '')) || '').trim();
    if (h.startsWith('Thank you')) {
      await shot(page, `${prefix}_90_debrief`, 'Debrief with table of intentionally wrong suggestions', { session: prefix });
      if (captureAll) await axe(page, 'debrief');
      break;
    }
    if (h === 'About that task') {
      if (captureAll && taskNo <= 2) await shot(page, `${prefix}_post_task_${taskNo}`, 'Post-task questionnaire (4 ratings)', { session: prefix });
      if (captureAll && taskNo === 2) await axe(page, 'post_task');
      const g = page.locator('fieldset.choice');
      for (let i = 0; i < (await g.count()); i++) await g.nth(i).getByLabel('4', { exact: true }).check();
      await page.getByRole('button', { name: 'Continue' }).click();
    } else if (h.startsWith('Questions about Part')) {
      const s = page.locator('input[type=range]');
      for (let i = 0; i < (await s.count()); i++) await s.nth(i).fill(String(15 + i * 10));
      const g = page.locator('fieldset.choice');
      for (let i = 0; i < (await g.count()); i++) await g.nth(i).getByLabel('3', { exact: true }).check();
      if (captureAll && h.endsWith('1')) { await shot(page, `${prefix}_post_condition`, 'Post-part questionnaire: Raw TLX sliders, SUS, agency/trust', { session: prefix }); await axe(page, 'post_condition'); }
      await page.getByRole('button', { name: 'Continue' }).click();
    } else if (h === 'Last few questions') {
      const g = page.locator('fieldset.choice');
      for (let i = 0; i < (await g.count()); i++) await g.nth(i).getByLabel('Part 3', { exact: true }).check();
      await shot(page, `${prefix}_final_questionnaire`, 'Final preference questionnaire', { session: prefix });
      if (captureAll) await axe(page, 'final');
      await page.getByRole('button', { name: 'Continue' }).click();
    } else {
      const cond = /this step: (\w+)/.exec(strip)?.[1] || (taskNo === 0 ? 'practice' : 'transfer');
      taskNo++;
      await doTask(page, `${prefix}_t${String(taskNo).padStart(2, '0')}_${cond}`, {
        capture: true, agree: true, errorShots: captureAll && taskNo === 1, edit: captureAll && taskNo === 1,
        axe: captureAll && ['direct', 'always', 'adaptive'].includes(cond) && !axeRows.some((r) => r.screen.startsWith(`workspace_${cond}`)) ? `workspace_${cond}` : null,
        meta: { session: prefix, proficiency: prof, condition: cond },
      });
    }
  }
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium' });
  const stamp = Date.now().toString(36).toUpperCase().slice(-5);
  // A: experienced, order 2 (Always > CALIBRA > Direct): adaptive gets pair A (sum-to-n low; letter-grade strong/failing test)
  const ONLY = (process.env.SESSIONS || 'A,B,C,R').split(',');
  if (ONLY.includes('A')) await runSession(browser, { query: '?demo=1&order=2', id: `UIA-${stamp}`, prof: 'experienced', prefix: 'A', viewport: { width: 1440, height: 900 }, captureAll: true });
  // B: beginner, order 1 (Direct > Always > CALIBRA): adaptive gets pair C (course-averages medium; count-peaks strong/suspicious line)
  if (ONLY.includes('B')) await runSession(browser, { query: '?demo=1&order=1', id: `UIB-${stamp}`, prof: 'beginner', prefix: 'B', viewport: { width: 1440, height: 900 } });
  // C: small viewport, first screens and practice task only via a full run
  if (ONLY.includes('C')) await runSession(browser, { query: '?demo=1&order=3', id: `UIC-${stamp}`, prof: 'experienced', prefix: 'C_mobile', viewport: { width: 390, height: 844 }, mobile: true });
  // Researcher dashboard (demo data only, local server)
  if (ONLY.includes('R')) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/researcher`);
  await page.waitForTimeout(800);
  const keyBox = page.locator('input[type=password]');
  if (await keyBox.count()) { await keyBox.fill(KEY); await page.keyboard.press('Enter'); await page.waitForTimeout(1500); }
  const demoToggle = page.getByLabel(/demo/i);
  if (await demoToggle.count()) { await demoToggle.first().check().catch(() => {}); await page.waitForTimeout(1000); }
  await shot(page, 'R_researcher_dashboard', 'Researcher dashboard (local, demo sessions only)', {});
  await axe(page, 'researcher');
  await ctx.close();
  }
  await browser.close();
  fs.writeFileSync(path.join(OUT, 'INDEX.json'), JSON.stringify(index, null, 1));
  fs.writeFileSync(path.join(AXE_OUT, `${TAG}_summary.json`), JSON.stringify(axeRows, null, 1));
  fs.writeFileSync(path.join(AXE_OUT, `${TAG}_interaction_counts.json`), JSON.stringify(counts, null, 1));
  console.log(`${index.length} screenshots, ${axeRows.length} axe violation groups`);
})().catch((e) => { console.error(e); process.exit(1); });
