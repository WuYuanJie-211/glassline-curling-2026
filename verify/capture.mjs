import playwright from 'file:///C:/Users/Administrator/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.js';
const { chromium } = playwright;
import sharp from 'file:///C:/Users/Administrator/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp/dist/index.cjs';
import { mkdirSync, statSync } from 'node:fs';
mkdirSync('screenshots', { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
const errors = [], requests = [];
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
page.on('pageerror', error => errors.push(String(error)));
page.on('request', request => { if (!/^http:\/\/127\.0\.0\.1:4173/.test(request.url())) requests.push(request.url()); });
await page.goto('http://127.0.0.1:4173/index.html?view=match');
await page.waitForTimeout(200);
await page.screenshot({ path: 'screenshots/1-cover.png', type: 'png' });
await page.goto('http://127.0.0.1:4173/index.html?view=halls');
await page.waitForTimeout(100);
await page.screenshot({ path: 'screenshots/3-halls-cup.png', type: 'png' });
await page.goto('http://127.0.0.1:4173/index.html?view=puzzle&puzzle=4');
await page.waitForTimeout(100); await page.screenshot({ path: 'screenshots/4-puzzle-replay.png', type: 'png' });
await page.goto('http://127.0.0.1:4173/index.html?view=measure');
await page.mouse.move(410, 410); await page.mouse.down(); await page.waitForTimeout(80); await page.mouse.up(); await page.waitForTimeout(500);
await page.keyboard.press('KeyR'); await page.waitForTimeout(100);
await page.screenshot({ path: 'screenshots/2-measure.png', type: 'png' });
for (const file of ['1-cover.png', '2-measure.png', '3-halls-cup.png', '4-puzzle-replay.png']) {
  const compressed = await sharp(`screenshots/${file}`).png({ compressionLevel: 9, palette: true, quality: 85 }).toBuffer();
  await import('node:fs/promises').then(fs => fs.writeFile(`screenshots/${file}`, compressed));
}
console.log(JSON.stringify({
  errors, requests,
  sizes: Object.fromEntries(['1-cover.png', '2-measure.png', '3-halls-cup.png', '4-puzzle-replay.png'].map(file => [file, statSync(`screenshots/${file}`).size])),
}));
await browser.close();
