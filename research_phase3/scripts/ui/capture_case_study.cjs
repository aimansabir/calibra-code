// Element-level screenshots (and, with VIDEO=1, a screencast with per-phase focus rectangles) for the
// improved presentation. Runs ONE scripted beginner session in demo mode on a LOCAL server with an
// isolated DATA_DIR. The demo-only debug strip (never shown to participants) is hidden with CSS so the
// captures show what participants saw. Never point BASE at the production study.
//   BASE=http://localhost:3123 TAG=original OUT=<dir> VIDEO=1 node capture_case_study.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE || 'http://localhost:3123';
if (!/localhost|127\.0\.0\.1/.test(BASE)) throw new Error('Refusing to run against a non-local server');
const TAG = process.env.TAG || 'original';
const OUT = path.join(process.env.OUT || 'case_study', TAG);
const VIDEO = process.env.VIDEO === '1';
// Video mode: a 2880x1800 window with the page zoomed to 200% (the CSS has no width breakpoints, so the
// layout is the 1440x900 layout at twice the pixels). Still shots are skipped in this mode.
const Z = VIDEO ? 2 : 1;
fs.mkdirSync(path.join(OUT, 'frames'), { recursive: true });
const meta = { tag: TAG, shots: {}, boxes: {}, phases: [] };

const HIDE_DEMO = '.demo-strip{display:none !important}' + (VIDEO ? 'body{zoom:2}' : '');
const CURSOR = () => {
  if (document.getElementById('__demo_cursor')) return;
  const c = document.createElement('div');
  c.id = '__demo_cursor';
  Object.assign(c.style, { position: 'fixed', width: '40px', height: '40px', borderRadius: '50%', background: 'rgba(215,38,61,.55)', border: '2px solid #fff', boxShadow: '0 0 6px rgba(0,0,0,.4)', pointerEvents: 'none', zIndex: 2147483647, left: '-50px', top: '-50px', transform: 'translate(-50%,-50%)', transition: 'left .25s, top .25s' });
  document.documentElement.appendChild(c);
  addEventListener('mousemove', (e) => { c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; }, true);
};

const cursorVisible = (page, on) => page.evaluate((v) => { const c = document.getElementById('__demo_cursor'); if (c) c.style.visibility = v ? 'visible' : 'hidden'; }, on).catch(() => {});
async function el(page, name, locator, pad = 8) {
  if (VIDEO) return;
  await locator.scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  const b = await locator.boundingBox();
  if (!b) return;
  const sc = await page.evaluate(() => ({ x: scrollX, y: scrollY }));
  const file = `${name}.png`;
  await cursorVisible(page, false);
  await page.screenshot({ path: path.join(OUT, file), fullPage: true, clip: { x: Math.max(0, b.x + sc.x - pad), y: Math.max(0, b.y + sc.y - pad), width: b.width + 2 * pad, height: b.height + 2 * pad } });
  await cursorVisible(page, true);
  meta.shots[name] = file;
}
async function viewport(page, name) {
  if (VIDEO) return;
  await page.waitForTimeout(300);
  await cursorVisible(page, false);
  await page.screenshot({ path: path.join(OUT, `${name}.png`) });
  await cursorVisible(page, true);
  meta.shots[name] = `${name}.png`;
}
async function fullpage(page, name, boxes) {
  if (VIDEO) return;
  await page.waitForTimeout(300);
  await cursorVisible(page, false);
  await page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: true });
  await cursorVisible(page, true);
  meta.shots[name] = `${name}.png`;
  const scroll = await page.evaluate(() => ({ x: scrollX, y: scrollY }));
  meta.boxes[name] = {};
  for (const [k, loc] of Object.entries(boxes)) {
    const b = await loc.first().boundingBox().catch(() => null);
    if (b) meta.boxes[name][k] = { x: b.x + scroll.x, y: b.y + scroll.y, w: b.width, h: b.height };
  }
}
async function glide(page, locator) {
  const b = await locator.boundingBox();
  if (b) await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 18 });
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium' });
  const ctx = await browser.newContext(VIDEO ? { viewport: { width: 2880, height: 1800 }, deviceScaleFactor: 1 } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  await ctx.addInitScript((css) => {
    document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s); });
  }, HIDE_DEMO);
  const page = await ctx.newPage();

  const frames = [];
  let cdp;
  const t0 = Date.now() / 1000;
  async function startVideo() {
    cdp = await ctx.newCDPSession(page);
    cdp.on('Page.screencastFrame', async (f) => {
      const name = `f${String(frames.length).padStart(6, '0')}.jpg`;
      fs.writeFileSync(path.join(OUT, 'frames', name), Buffer.from(f.data, 'base64'));
      frames.push({ name, t: f.metadata.timestamp });
      cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
    });
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, maxWidth: 2880, maxHeight: 1800, everyNthFrame: 1 });
  }
  async function phase(name, locator, caption) {
    let rect = null;
    if (locator) { await locator.scrollIntoViewIfNeeded().catch(() => {}); await page.waitForTimeout(350); rect = await locator.boundingBox(); }
    meta.phases.push({ name, t: Date.now() / 1000, rect, caption });
  }

  await page.goto(`${BASE}/?demo=1&order=3`);
  await page.getByLabel('Anonymous participant ID').fill(`CS-${TAG.slice(0, 3).toUpperCase()}-${Date.now().toString(36).slice(-3).toUpperCase()}`);
  await page.getByLabel('Year of study').selectOption('2nd year');
  await page.getByLabel('Programming experience').selectOption('1 to 2 years');
  await page.getByRole('group', { name: /confident are you writing Python/ }).getByLabel('3').check();
  await page.getByRole('group', { name: /AI tools/ }).getByLabel('Weekly').check();
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Start' }).click();
  await page.getByRole('heading', { name: 'A few Python questions' }).waitFor();
  const q = page.locator('fieldset.choice');
  for (let i = 0; i < (await q.count()); i++) await q.nth(i).getByRole('radio').last().check();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Start the practice task' }).click();

  const seen = { adaptive: 0, direct: 0, always: 0 };
  for (let guard = 0; guard < 40; guard++) {
    await page.waitForTimeout(500);
    const h = ((await page.locator('main h1').first().textContent()) || '').trim();
    if (h.startsWith('Thank you') || h === 'Last few questions') break;
    if (h === 'About that task') {
      const g = page.locator('fieldset.choice');
      for (let i = 0; i < (await g.count()); i++) await g.nth(i).getByLabel('4', { exact: true }).check();
      await page.getByRole('button', { name: 'Continue' }).click();
      continue;
    }
    if (h.startsWith('Questions about Part')) {
      if (seen.direct && seen.always) break;
      const s = page.locator('input[type=range]');
      for (let i = 0; i < (await s.count()); i++) await s.nth(i).fill(String(15 + i * 10));
      const g = page.locator('fieldset.choice');
      for (let i = 0; i < (await g.count()); i++) await g.nth(i).getByLabel('3', { exact: true }).check();
      await page.getByRole('button', { name: 'Continue' }).click();
      continue;
    }
    await page.getByText('Python ready').waitFor({ timeout: 120000 });
    // condition from the (hidden) demo strip text, read before advice via the progress label
    const stripText = ((await page.locator('.demo-strip').first().textContent().catch(() => '')) || '').trim();
    const cond = /this step: (\w+)/.exec(stripText)?.[1] || (guard === 0 ? 'practice' : 'other');
    const showcase = cond === 'adaptive' && h === 'Second largest value';
    if (showcase) {
      await viewport(page, 'ws_initial');
      await page.getByLabel('What do you think is wrong?').fill('lo');
      await el(page, 'diag_too_short', page.locator('form').filter({ has: page.getByLabel('What do you think is wrong?') }));
    }
    await page.getByLabel('What do you think is wrong?').fill('I think the loop condition skips an edge case.');
    if (showcase) await el(page, 'diag_filled', page.locator('form').filter({ has: page.getByLabel('What do you think is wrong?') }));
    if (showcase && VIDEO) { await startVideo(); page.on('load', () => page.evaluate(CURSOR).catch(() => {})); await page.evaluate(CURSOR); await page.waitForTimeout(600); await phase('diagnosis', page.locator('form').filter({ has: page.getByLabel('What do you think is wrong?') }), 'The student writes their own diagnosis first'); await glide(page, page.getByRole('button', { name: 'Get AI suggestion' })); await page.waitForTimeout(1600); }
    await page.getByRole('button', { name: 'Get AI suggestion' }).click();
    await page.getByRole('heading', { name: '2. AI suggestion' }).waitFor();
    await page.waitForTimeout(800);
    const ai = page.locator('.block.ai');
    if (cond === 'adaptive') seen.adaptive++;
    if (cond === 'direct' && !seen.direct) { seen.direct++; await el(page, 'cond_direct_ai', ai); await viewport(page, 'cond_direct_viewport'); }
    if (cond === 'always' && !seen.always) { seen.always++; await el(page, 'cond_always_ai', ai); await viewport(page, 'cond_always_viewport'); }
    if (cond === 'adaptive' && !showcase) await el(page, 'adaptive_medium_ai', ai);
    if (showcase) {
      await el(page, 'cond_adaptive_ai', ai);
      await page.evaluate(() => scrollTo(0, 0));
      await viewport(page, 'ws_strong_viewport');
      await fullpage(page, 'ws_strong_full', {
        status: page.locator('header').first(), diagnosis: page.locator('.own-diagnosis, form').first(), compare: page.locator('.compare'),
        withheld: page.locator('.withheld'), check: page.locator('.check-card'), decisions: page.locator('.decisions'), run: page.getByRole('button', { name: /Run tests/ }),
        tabs: page.locator('.tabs'), editor: page.locator('.editor'), task: page.locator('.task-panel'), why: page.locator('.why-check'),
      });
      if (VIDEO) {
        await phase('withheld', page.locator('.withheld').or(ai).first(), 'Risky suggestion → strong support: the AI patch is withheld');
        await glide(page, page.locator('.withheld').first()); await page.waitForTimeout(4200);
        await phase('check', page.locator('.check-card'), 'One quick check before the student can decide');
        await glide(page, page.locator('.check-card')); await page.waitForTimeout(3500);
      }
      const check = page.locator('.check-card');
      await el(page, 'check_before', check);
      const right = check.getByRole('radio', { name: /appears twice/ });
      const radio = (await right.count()) ? right : check.getByRole('radio').first();
      if (VIDEO) { await glide(page, radio); await page.waitForTimeout(500); }
      await radio.check();
      if (VIDEO) { await page.waitForTimeout(900); await glide(page, check.getByRole('button', { name: 'Submit answer' })); }
      await check.getByRole('button', { name: 'Submit answer' }).click();
      await check.locator('.feedback').waitFor();
      await page.waitForTimeout(400);
      if (VIDEO) { await phase('feedback', check, 'Immediate feedback, then the patch is revealed'); await page.waitForTimeout(4200); }
      await el(page, 'check_feedback', check);
      const ev = page.locator('details.evidence');
      await el(page, 'evidence_closed', ev);
      if ((await ev.getAttribute('open')) === null) { if (VIDEO) { await ev.scrollIntoViewIfNeeded(); await glide(page, ev.locator('summary')); await page.waitForTimeout(400); } await ev.locator('summary').click(); }
      await page.waitForTimeout(500);
      if (VIDEO) { await phase('evidence', ev, 'Evidence: the patch passes all 3 visible tests, but the code checker flags line 6'); await glide(page, ev); await page.waitForTimeout(5200); }
      await el(page, 'evidence_open', ev);
      const decBlock = page.locator('.block').filter({ has: page.locator('.decisions') }).last();
      await el(page, 'decision_panel', decBlock);
      await el(page, 'tests_tab', page.locator('.code-panel .tabs').locator('xpath=..'));
      const reject = page.getByRole('button', { name: /Reject/ });
      if (VIDEO) { await phase('decide', decBlock, 'Only then does the student decide: Accept, Edit or Reject'); await glide(page, reject); await page.waitForTimeout(2200); }
      await reject.click();
      if (VIDEO) { await page.waitForTimeout(2500); meta.phases.push({ name: 'end', t: Date.now() / 1000 }); await cdp.send('Page.stopScreencast').catch(() => {}); }
      await el(page, 'decision_panel_after', decBlock);
      await page.evaluate(() => scrollTo(0, 0));
      await fullpage(page, 'ws_after_full', { tabs: page.locator('.tabs'), decisions: page.locator('.decisions') });
    }
    const check = page.locator('.check-card');
    if (!showcase && (await check.isVisible())) {
      await check.getByRole('radio').first().check();
      await check.getByRole('button', { name: 'Submit answer' }).click();
      await check.locator('.feedback').waitFor();
    }
    if (!showcase) await page.getByRole('button', { name: /Accept/ }).click();
    await page.getByRole('button', { name: 'Submit final code' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Submit' }).click();
    await page.waitForTimeout(900);
    if (VIDEO && showcase) break;
  }
  await ctx.close();
  await browser.close();
  meta.frames = frames;
  meta.t0 = t0;
  fs.writeFileSync(path.join(OUT, 'meta.json'), JSON.stringify(meta, null, 1));
  console.log(TAG, 'shots:', Object.keys(meta.shots).join(', '), '| frames:', frames.length, '| phases:', meta.phases.map((p) => p.name).join(','));
})();
