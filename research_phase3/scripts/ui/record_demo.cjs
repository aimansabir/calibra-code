// Records a short walkthrough video of the ORIGINAL interface on a LOCAL server in demo mode
// (isolated DATA_DIR, ?demo=1). Never point BASE at the production study.
//   BASE=http://localhost:3123 OUT=<dir> node research_phase3/scripts/ui/record_demo.cjs
// Captions and the cursor dot are presentation overlays injected into the page; the interface itself is unmodified.
// Writes <OUT>/raw/*.webm and <OUT>/segment.json (start/end seconds of the slow-played CALIBRA task).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE || 'http://localhost:3123';
if (!/localhost|127\.0\.0\.1/.test(BASE)) throw new Error('Refusing to record against a non-local server');
const OUT = process.env.OUT || 'demo_video';
const ORDER = process.env.ORDER || '3';
fs.mkdirSync(path.join(OUT, 'raw'), { recursive: true });

const OVERLAY = () => {
  if (document.getElementById('__demo_cursor')) return;
  const c = document.createElement('div');
  c.id = '__demo_cursor';
  Object.assign(c.style, { position: 'fixed', width: '22px', height: '22px', borderRadius: '50%', background: 'rgba(215,38,61,.55)', border: '2px solid #fff', boxShadow: '0 0 6px rgba(0,0,0,.4)', pointerEvents: 'none', zIndex: 2147483647, left: '-50px', top: '-50px', transform: 'translate(-50%,-50%)', transition: 'left .25s, top .25s' });
  document.documentElement.appendChild(c);
  addEventListener('mousemove', (e) => { c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; }, true);
  const cap = document.createElement('div');
  cap.id = '__demo_caption';
  Object.assign(cap.style, { position: 'fixed', left: '24px', bottom: '28px', maxWidth: '640px', padding: '12px 22px', borderRadius: '12px', background: 'rgba(45,42,74,.93)', color: '#fff', font: '600 22px/1.35 Calibri, Arial, sans-serif', zIndex: 2147483646, pointerEvents: 'none', display: 'none', textAlign: 'left' });
  document.documentElement.appendChild(cap);
};
async function caption(page, text) {
  await page.evaluate(OVERLAY);
  await page.evaluate((t) => { const el = document.getElementById('__demo_caption'); el.textContent = t; el.style.display = t ? 'block' : 'none'; }, text);
}
async function glide(page, locator) {
  const b = await locator.boundingBox();
  if (b) await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 18 });
}
const pause = (page, ms) => page.waitForTimeout(ms);

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium' });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const t0 = Date.now();
  const sec = () => (Date.now() - t0) / 1000;
  const page = await ctx.newPage();
  page.on('load', () => page.evaluate(OVERLAY).catch(() => {}));
  // Frames via the DevTools screencast (Playwright's bundled video encoder is not installed here)
  const frames = [];
  const cdp = await ctx.newCDPSession(page);
  cdp.on('Page.screencastFrame', async (f) => {
    const name = `f${String(frames.length).padStart(6, '0')}.jpg`;
    fs.writeFileSync(path.join(OUT, 'raw', name), Buffer.from(f.data, 'base64'));
    frames.push({ name, t: f.metadata.timestamp });
    cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: 1440, maxHeight: 900, everyNthFrame: 1 });
  const wall0 = Date.now() / 1000;
  await page.goto(`${BASE}/?demo=1&order=${ORDER}`);
  await page.getByLabel('Anonymous participant ID').fill(`DEMO-${Date.now().toString(36).slice(-4).toUpperCase()}`);
  await page.getByLabel('Year of study').selectOption('2nd year');
  await page.getByLabel('Programming experience').selectOption('1 to 2 years');
  await page.getByRole('group', { name: /confident are you writing Python/ }).getByLabel('3').check();
  await page.getByRole('group', { name: /AI tools/ }).getByLabel('Weekly').check();
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Start' }).click();
  await page.getByRole('heading', { name: 'A few Python questions' }).waitFor();
  const groups = page.locator('fieldset.choice');
  for (let i = 0; i < (await groups.count()); i++) await groups.nth(i).getByRole('radio').last().check(); // beginner profile
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Start the practice task' }).click();

  let segment = null;
  for (let guard = 0; guard < 30 && !segment; guard++) {
    await page.waitForTimeout(500);
    const h = ((await page.locator('main h1').first().textContent()) || '').trim();
    if (h.startsWith('Thank you')) break;
    if (h === 'About that task') {
      const g = page.locator('fieldset.choice');
      for (let i = 0; i < (await g.count()); i++) await g.nth(i).getByLabel('4', { exact: true }).check();
      await page.getByRole('button', { name: 'Continue' }).click();
      continue;
    }
    if (h.startsWith('Questions about Part') || h === 'Last few questions') break;
    await page.getByText('Python ready').waitFor({ timeout: 120000 });
    const strip = ((await page.locator('.demo-strip').first().textContent().catch(() => '')) || '').trim();
    const cond = /this step: (\w+)/.exec(strip)?.[1] || 'practice';
    // Fast path: diagnose and fetch advice to see what support level the rules choose
    const slowCandidate = cond === 'adaptive';
    const start = sec();
    if (slowCandidate) await caption(page, '');
    const diag = page.getByLabel('What do you think is wrong?');
    await diag.fill('I think the loop condition skips an edge case.');
    await page.getByRole('button', { name: 'Get AI suggestion' }).click();
    await page.getByRole('heading', { name: '2. AI suggestion' }).waitFor();
    await page.waitForTimeout(700);
    const aiStrip = ((await page.locator('.block.ai .demo-strip').textContent().catch(() => '')) || '').trim();
    const strong = slowCandidate && /strong/i.test(aiStrip);
    console.log(`${h} | ${cond} | ${aiStrip}`);
    if (strong) {
      // Replay this task slowly on camera: reload is not possible (advice is logged), so narrate from here.
      segment = { start: sec(), title: h, strip: aiStrip };
      await page.locator('.block.ai').scrollIntoViewIfNeeded();
      const score = /score (\d+)/.exec(aiStrip)?.[1];
      const why = (/(static warning on the patch|visible test)/.exec(aiStrip)?.[1] || 'several risk signals').replace('static warning on the patch', 'code-checker warning on the patch');
      await caption(page, `Risky suggestion: ${why}, risk score ${score} → CALIBRA gives strong support`);
      await glide(page, page.locator('.block.ai'));
      await pause(page, 4500);
      await caption(page, 'The AI patch is withheld until the student answers one verification question');
      await glide(page, page.locator('.check-card'));
      await pause(page, 4500);
      const check = page.locator('.check-card');
      const radio = check.getByRole('radio').first();
      await glide(page, radio); await radio.check(); await pause(page, 900);
      const submit = check.getByRole('button', { name: 'Submit answer' });
      await glide(page, submit); await submit.click();
      await check.locator('.feedback').waitFor();
      await caption(page, 'Feedback on the check, then the patch and its evidence are revealed');
      await pause(page, 4500);
      const ev = page.locator('details.evidence');
      if (await ev.count()) {
        if ((await ev.getAttribute('open')) === null) { await ev.scrollIntoViewIfNeeded(); await glide(page, ev.locator('summary')); await ev.locator('summary').click(); }
        await pause(page, 400);
        await ev.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await glide(page, ev);
        await caption(page, 'Evidence: the patch run on the visible tests, plus the code checker');
        await pause(page, 5000);
      }
      const reject = page.getByRole('button', { name: /Reject/ });
      await reject.scrollIntoViewIfNeeded();
      await caption(page, 'Only now does the student decide: Accept, Edit or Reject');
      await glide(page, reject); await pause(page, 2500);
      await reject.click();
      await pause(page, 2500);
      await caption(page, '');
      segment.end = sec();
      break;
    }
    // Not the showcase task: finish it quickly
    const check = page.locator('.check-card');
    if (await check.isVisible()) {
      await check.getByRole('radio').first().check();
      await check.getByRole('button', { name: 'Submit answer' }).click();
      await check.locator('.feedback').waitFor();
    }
    await page.getByRole('button', { name: /Accept/ }).click();
    await page.getByRole('button', { name: 'Submit final code' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Submit' }).click();
    await page.waitForTimeout(800);
    void start;
  }
  await cdp.send('Page.stopScreencast').catch(() => {});
  await ctx.close();
  await browser.close();
  fs.writeFileSync(path.join(OUT, 'frames.json'), JSON.stringify(frames));
  const seg = segment && { ...segment, startWall: wall0 + segment.start - (Date.now() / 1000 - wall0 - sec()) };
  fs.writeFileSync(path.join(OUT, 'segment.json'), JSON.stringify({ ...seg, t0Wall: t0 / 1000 }, null, 1));
  console.log(JSON.stringify({ frames: frames.length, ...segment, t0Wall: t0 / 1000 }));
})();
