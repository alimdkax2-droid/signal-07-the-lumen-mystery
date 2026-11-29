import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
mkdirSync('tmp/rooms', { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
const wait = (ms) => page.waitForTimeout(ms);
await page.goto(process.env.BASE_URL || 'http://127.0.0.1:4173/');
await page.waitForFunction(() => !!window.SIGNAL07?.game);
await wait(1400);
await page.keyboard.press('Enter');
await wait(2000);
for (let i = 0; i < 16; i++) {
  await page.keyboard.press('e');
  await wait(160);
}
await wait(700);
await page.screenshot({ path: 'tmp/rooms/atrium.png' });
for (const room of ['signal', 'bio', 'archive', 'corridor', 'core']) {
  await page.evaluate((r) => window.SIGNAL07.teleport(r), room);
  await wait(1500);
  await page.screenshot({ path: `tmp/rooms/${room}.png` });
}
await page.evaluate(() => window.SIGNAL07.station.ui.openArchive());
await wait(600);
await page.screenshot({ path: 'tmp/rooms/archive_ui.png' });
await browser.close();
