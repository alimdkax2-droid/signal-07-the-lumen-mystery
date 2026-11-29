import { chromium } from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const wait = (ms) => page.waitForTimeout(ms);
await page.goto(process.env.BASE_URL || 'http://127.0.0.1:4173/');
await page.waitForFunction(() => !!window.SIGNAL07?.game);
await wait(1400);
await page.keyboard.press('Enter');
await wait(1800);
for (let i = 0; i < 18; i++) {
  const t = await page.evaluate(() => window.SIGNAL07?.station?.ui?.modal?.type);
  if (t !== 'dialogue') break;
  await page.keyboard.press('e');
  await wait(160);
}
await wait(500);
await page.evaluate(() => window.SIGNAL07.station.completePuzzle('sequence'));
await wait(900);
await page.screenshot({ path: 'tmp/extras/discovery_silence.png' });
await wait(600);
await page.keyboard.press('e');
await wait(700);
await page.keyboard.press('e');
await wait(400);
await page.evaluate(() => window.SIGNAL07.station.ui.closeAll());
await page.evaluate(() => window.SIGNAL07.station.readLog('log05'));
await wait(700);
await page.screenshot({ path: 'tmp/extras/log_long.png' });
await browser.close();
