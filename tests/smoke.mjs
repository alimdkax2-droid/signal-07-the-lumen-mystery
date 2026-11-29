import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

mkdirSync('tmp', { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('console', (msg) => {
  if (msg.type() === 'error' || msg.type() === 'warning') errors.push(`${msg.type()}: ${msg.text()}`);
});
page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
await page.goto(process.env.BASE_URL || 'http://127.0.0.1:4173/', { waitUntil: 'load' });
await page.waitForTimeout(2800);
await page.screenshot({ path: 'tmp/shot_title.png' });
console.log('canvas:', await page.evaluate(() => !!document.querySelector('canvas')));
console.log('boot:', await page.evaluate(() => document.getElementById('boot-screen')?.className));
await page.keyboard.press('Enter');
await page.waitForTimeout(1800);
await page.screenshot({ path: 'tmp/shot_intro.png' });
console.log('state:', JSON.stringify(await page.evaluate(() => window.SIGNAL07?.getState?.() || null)));
console.log('errors:', errors.slice(0, 15));
await browser.close();
