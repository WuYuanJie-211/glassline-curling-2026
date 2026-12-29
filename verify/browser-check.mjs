import playwright from 'file:///C:/Users/Administrator/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.js';
const { chromium } = playwright;
const browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [], external = [], failed = [];
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
page.on('pageerror', error => errors.push(String(error)));
page.on('request', request => { if (!request.url().startsWith('http://127.0.0.1:4173')) external.push(request.url()); });
page.on('requestfailed', request => failed.push(`${request.url()} ${request.failure()?.errorText}`));
await page.goto('http://127.0.0.1:4173/index.html?view=match');
await page.mouse.move(460, 460); await page.mouse.down(); await page.waitForTimeout(90); await page.mouse.up();
for (const key of ['KeyQ', 'KeyE', 'KeyA', 'KeyD', 'Space', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6']) {
  await page.keyboard.down(key); await page.waitForTimeout(30); await page.keyboard.up(key);
}
await page.keyboard.press('KeyH'); await page.waitForTimeout(80);
await page.keyboard.press('KeyM'); await page.waitForTimeout(80);
await page.goto('http://127.0.0.1:4173/index.html?view=puzzle&puzzle=4');
await page.waitForTimeout(120); await page.keyboard.press('KeyR'); await page.waitForTimeout(80);
console.log(JSON.stringify({ errors, external, failed, canvas: await page.locator('canvas').count(), title: await page.title() }));
await browser.close();
