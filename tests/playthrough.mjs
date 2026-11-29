// End-to-end playthrough of SIGNAL 07 with real input events.
// Run with: npm test (requires `npm run dev` running on port 5173).
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

mkdirSync('tmp', { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
const logs = [];
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
});
page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));

const wait = (ms) => page.waitForTimeout(ms);
const shot = async (name) => {
  await page.screenshot({ path: `tmp/${name}.png` });
  logs.push(`shot ${name}`);
};
const key = async (k, times = 1, delay = 120) => {
  for (let i = 0; i < times; i++) {
    await page.keyboard.press(k);
    if (delay) await wait(delay);
  }
};
const hold = async (k, ms) => {
  await page.keyboard.down(k);
  await wait(ms);
  await page.keyboard.up(k);
  await wait(120);
};
const state = () => page.evaluate(() => window.SIGNAL07?.getState?.() || null);

async function advanceDialogue(maxPresses = 24) {
  // give a queued intro/outro dialogue a chance to appear
  const current = await page.evaluate(() => window.SIGNAL07?.station?.ui?.modal?.type || null);
  if (current !== 'dialogue') {
    await page
      .waitForFunction(() => window.SIGNAL07?.station?.ui?.modal?.type === 'dialogue', null, { timeout: 4000 })
      .catch(() => {});
  }
  for (let i = 0; i < maxPresses; i++) {
    const modal = await page.evaluate(() => window.SIGNAL07?.station?.ui?.modal?.type || null);
    if (modal !== 'dialogue') break;
    await page.keyboard.press('e');
    await wait(220);
  }
  await wait(200);
}

try {
  const BASE = process.env.BASE_URL || 'http://127.0.0.1:4173/' ;
  await page.goto(BASE, { waitUntil: 'load' });
  await page.waitForFunction(() => !!window.SIGNAL07?.game, null, { timeout: 15000 });
  await page.waitForFunction(
    () =>
      !document.getElementById('boot-screen') ||
      document.getElementById('boot-screen').classList.contains('hidden'),
    null,
    { timeout: 15000 },
  );
  await wait(1200);
  await shot('01_title');

  await page.keyboard.press('Enter');
  await wait(1400);
  await shot('02_arrival');
  const s0 = await state();
  if (!s0 || s0.room !== 'atrium') throw new Error('Station did not start in atrium');

  await advanceDialogue(30);
  await wait(500);
  await shot('03_atrium');
  const controls = await page.evaluate(() => window.SIGNAL07?.station?.controlsEnabled);
  if (!controls) throw new Error('Controls not enabled after intro');

  await hold('ArrowUp', 620);
  await hold('ArrowLeft', 3200);
  await key('e');
  await wait(1600);
  let s1 = await state();
  if (s1.room !== 'signal') {
    await shot('04_door_failure');
    throw new Error(`Door did not transition (room=${s1.room})`);
  }
  await advanceDialogue(4);
  await shot('05_signal_lab');

  await page.evaluate(() => window.SIGNAL07.teleport('signal', 34, 8.9));
  await wait(1300);
  await key('e');
  await wait(600);
  await advanceDialogue(8);
  await wait(900);
  await shot('06_restore_puzzle');

  const bands = [298, 530, 782];
  for (const x of bands) {
    await page.mouse.move(x, 290);
    await page.mouse.down();
    await wait(2150);
    await page.mouse.up();
    await wait(240);
  }
  await wait(500);
  await shot('07_restore_clean');
  await key('ArrowRight', 6, 90);
  await wait(200);
  await key('Space');
  await wait(1000);
  await shot('08_restore_success');
  await key('e');
  await wait(1100);
  await shot('09_discovery_pulse');
  await key('e');
  await wait(500);
  await advanceDialogue(24);
  await wait(800);
  s1 = await state();
  if (!s1.solved.restore) throw new Error('Restore puzzle did not register');
  if (!s1.flags.power) throw new Error('Power flag not set');
  if (!s1.evidence.includes('ev_pulse')) throw new Error('Pulse evidence missing');
  await shot('10_mission2');

  // --- Mission 2: compare signals -----------------------------------------
  await page.evaluate(() => window.SIGNAL07.teleport('bio', 32, 9.4));
  await wait(1300);
  await key('e');
  await wait(600);
  await advanceDialogue(8);
  await wait(900);
  await shot('11_compare_puzzle');
  await page.mouse.click(307, 197);
  await wait(250);
  await page.mouse.click(801, 377);
  await wait(400);
  await shot('12_compare_aligned');
  await key('Space');
  await wait(1000);
  await shot('13_compare_success');
  await key('e');
  await wait(1100);
  await key('e');
  await wait(400);
  await advanceDialogue(24);
  await wait(800);
  const s2 = await state();
  if (!s2.solved.compare) throw new Error('Compare puzzle did not register');
  if (!s2.flags.authKey) throw new Error('Archive key not granted');
  if (!s2.evidence.includes('ev_rhythm')) throw new Error('Rhythm evidence missing');

  // --- Mission 3: sequence ------------------------------------------------
  await page.evaluate(() => window.SIGNAL07.teleport('archive', 31.6, 9.8));
  await wait(1300);
  await key('e');
  await wait(600);
  await advanceDialogue(8);
  await wait(900);
  await shot('14_sequence_puzzle');
  await key('ArrowRight', 4, 100);
  await key('a', 4, 120);
  await key('ArrowRight', 3, 100);
  await key('a', 2, 120);
  await key('ArrowRight', 2, 100);
  await key('d', 1, 120);
  await wait(400);
  await shot('15_sequence_sorted');
  await key('Enter');
  await wait(1000);
  await shot('16_sequence_success');
  await key('e');
  await wait(1100);
  await key('e');
  await wait(400);
  await advanceDialogue(24);
  await wait(800);
  const s3 = await state();
  if (!s3.solved.sequence) throw new Error('Sequence puzzle did not register');
  if (!s3.flags.truth) throw new Error('Core seal not released');
  if (!s3.evidence.includes('ev_silence')) throw new Error('Silence evidence missing');

  // --- Finale -------------------------------------------------------------
  await page.evaluate(() => window.SIGNAL07.teleport('core', 15, 11.4));
  await wait(1400);
  await shot('17_core');
  await key('e');
  await wait(700);
  await advanceDialogue(24);
  await wait(700);
  await shot('18_choice');
  const choiceType = await page.evaluate(() => window.SIGNAL07?.station?.ui?.modal?.type);
  if (choiceType !== 'choice') throw new Error(`Final choice did not appear (${choiceType})`);
  await key('e');
  await wait(250);
  const stillChoice = await page.evaluate(() => window.SIGNAL07?.station?.ui?.modal?.type);
  if (stillChoice !== 'choice') throw new Error('E should not confirm the final choice');
  await key('Enter');
  await wait(2200);
  await shot('19_ending');
  const s4 = await state();
  if (s4.ending !== 'respond') throw new Error(`Ending not recorded (${s4.ending})`);

  // Return to title and continue from the saved ending.
  await page.evaluate(() => {
    const scene = window.SIGNAL07.game.scene.getScene('Ending');
    scene.finishTyping?.();
  });
  await key('e');
  await page.waitForFunction(
    () => window.SIGNAL07.game.scene.isActive('Title'),
    null,
    { timeout: 8000 },
  );
  await wait(700);
  await shot('20_back_to_title');
  const hasSave = await page.evaluate(() => {
    const raw = localStorage.getItem('signal07.save.v1');
    return raw ? JSON.parse(raw) : null;
  });
  if (!hasSave || !hasSave.ending) throw new Error('Save missing ending after finale');

  await key('ArrowDown');
  await key('Enter');
  await page.waitForFunction(() => window.SIGNAL07.game.scene.isActive('Station'), null, { timeout: 8000 });
  await wait(2200);
  const continued = await state();
  if (!continued || continued.mission !== 5) throw new Error('Continue did not restore completed archive');
  await shot('21_continue');

  // Archive + pause + settings smoke test.
  await key('Tab');
  await wait(700);
  await shot('22_archive');
  const archiveOpen = await page.evaluate(() => window.SIGNAL07?.station?.ui?.isModalOpen?.());
  if (!archiveOpen) throw new Error('Archive did not open');
  await key('Escape');
  await wait(400);
  const archiveClosed = await page.evaluate(() => !window.SIGNAL07?.station?.ui?.isModalOpen?.());
  if (!archiveClosed) throw new Error('Archive did not close');

  await key('Escape');
  await wait(500);
  await shot('23_pause');
  await key('ArrowDown', 3);
  await key('Enter');
  await wait(600);
  await shot('24_settings');
  await key('Escape');
  await wait(300);
  await key('Escape');
  await wait(400);

  console.log('PASS — full playthrough completed');
  console.log('state:', JSON.stringify(await state()));
  console.log('screenshots:', logs.length);
} catch (err) {
  console.error('FAIL:', err.message);
  await shot('99_failure');
  process.exitCode = 1;
} finally {
  if (errors.length) console.log('JS errors:', errors.slice(0, 10));
  else console.log('JS errors: none');
  await browser.close();
}

