import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
mkdirSync('docs/screenshots', { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const wait = (ms) => page.waitForTimeout(ms);
await page.goto(process.env.BASE_URL || 'http://127.0.0.1:4173/');
await page.waitForFunction(() => !!window.SIGNAL07?.game);
await wait(1600);
await page.screenshot({ path: 'docs/screenshots/title.png' });
await page.keyboard.press('Enter');
await wait(2000);
for (let i = 0; i < 20; i++) {
  const t = await page.evaluate(() => window.SIGNAL07?.station?.ui?.modal?.type);
  if (t !== 'dialogue') break;
  await page.keyboard.press('e');
  await wait(190);
}
await wait(4200);
await page.screenshot({ path: 'docs/screenshots/atrium.png' });
await page.evaluate(() => window.SIGNAL07.teleport('signal', 34, 8.9));
await wait(3200);
await page.screenshot({ path: 'docs/screenshots/lab.png' });
await browser.close();
console.log('docs screenshots written');
