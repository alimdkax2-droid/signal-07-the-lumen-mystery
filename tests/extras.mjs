// Extra feature QA: log pickups, hints, scans, manual save, endings.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
mkdirSync('tmp/extras', { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});
const wait = (ms) => page.waitForTimeout(ms);
const key = async (k, n = 1, d = 150) => {
  for (let i = 0; i < n; i++) {
    await page.keyboard.press(k);
    await wait(d);
  }
};
const st = () => page.evaluate(() => window.SIGNAL07?.getState?.() || null);
async function clearDialogue(n = 20) {
  for (let i = 0; i < n; i++) {
    const t = await page.evaluate(() => window.SIGNAL07?.station?.ui?.modal?.type);
    if (t !== 'dialogue') break;
    await page.keyboard.press('e');
    await wait(200);
  }
}

try {
  await page.goto(process.env.BASE_URL || 'http://127.0.0.1:4173/');
  await page.waitForFunction(() => !!window.SIGNAL07?.game);
  await wait(1200);
  await page.keyboard.press('Enter');
  await wait(1700);
  await clearDialogue(30);
  await wait(500);

  // Field log pickup
  await page.evaluate(() => window.SIGNAL07.teleport('atrium', 16.8, 11.8));
  await wait(1300);
  await key('e');
  await wait(500);
  const logModal = await page.evaluate(() => window.SIGNAL07?.station?.ui?.modal?.type);
  if (logModal !== 'log') throw new Error(`Field log did not open (${logModal})`);
  await page.screenshot({ path: 'tmp/extras/log.png' });
  await key('e');
  await wait(400);
  let s = await st();
  if (!s.logs.includes('log01')) throw new Error('log01 was not recorded');

  // Hint and scan
  await key('h');
  await wait(500);
  if ((await page.evaluate(() => window.SIGNAL07?.station?.ui?.modal?.type)) !== 'dialogue') {
    throw new Error('Hint did not open');
  }
  await clearDialogue(6);
  await key('Space');
  await wait(500);
  if ((await page.evaluate(() => window.SIGNAL07?.station?.ui?.modal?.type)) !== 'dialogue') {
    throw new Error('Scan did not open');
  }
  await clearDialogue(6);

  // Manual save node
  await page.evaluate(() => window.SIGNAL07.teleport('atrium', 21.4, 11.9));
  await wait(1200);
  await key('e');
  await wait(600);
  const saved = await page.evaluate(() => {
    const raw = localStorage.getItem('signal07.save.v1');
    return raw ? JSON.parse(raw) : null;
  });
  if (!saved || !saved.savedAt) throw new Error('Manual save did not persist');
  if (!saved.logs.includes('log01')) throw new Error('Saved log missing from save');

  // Archive with a field record
  await key('Tab');
  await wait(700);
  await page.screenshot({ path: 'tmp/extras/archive.png' });
  await key('ArrowDown');
  await wait(300);
  await page.screenshot({ path: 'tmp/extras/archive_record.png' });
  await key('Escape');
  await wait(400);

  // Both endings, rendered in full
  for (const ending of ['respond', 'contain']) {
    await page.evaluate((e) => {
      const state = window.SIGNAL07.getState();
      state.ending = e;
      state.mission = 5;
      state.evidence = ['ev_pulse', 'ev_rhythm', 'ev_silence'];
      state.logs = ['log01', 'log02', 'log03', 'log04', 'log05'];
      window.SIGNAL07.station.scene.stop('UI');
      window.SIGNAL07.station.scene.start('Ending', { ending: e, state });
    }, ending);
    await wait(900);
    await page.evaluate(() => window.SIGNAL07.game.scene.getScene('Ending').finishTyping());
    await wait(500);
    await page.screenshot({ path: `tmp/extras/ending_${ending}.png` });
  }

  console.log('PASS — extras QA completed');
  console.log('logs:', (await page.evaluate(() => JSON.parse(localStorage.getItem('signal07.save.v1')).logs)).join(','));
  console.log('errors:', errors.length ? errors.slice(0, 6) : 'none');
} catch (err) {
  console.error('FAIL:', err.message);
  await page.screenshot({ path: 'tmp/extras/failure.png' });
  process.exitCode = 1;
} finally {
  await browser.close();
}
