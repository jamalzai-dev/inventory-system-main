import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { authenticateContext } from './helpers/browser-auth.mjs';
import { readyInventory } from './helpers/browser-fixture.mjs';

// Launch a temporary app-mode profile without installing anything into the OS.
const base = process.env.TEST_BASE_URL;
if (!process.send || !base) throw Error('Use the disposable browser fixture');
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const context = await chromium.launchPersistentContext('', {
  channel: process.env.BROWSER_CHANNEL || 'msedge',
  headless: true,
  viewport: { width: 390, height: 844 },
  args: ['--app=' + base + '/index.html']
});
try {
  await authenticateContext(context, base);
  const page = context.pages()[0];
  await page.goto(base + '/index.html');
  await readyInventory(page);
  const standalone = () => page.evaluate(() => matchMedia('(display-mode: standalone)').matches);
  assert.equal(await standalone(), true);
  await page.click('.menu-button');
  await page.click('[data-page=materials]');
  await page.locator('#remove-materials').waitFor();
  await page.reload();
  await page.locator('#remove-materials').waitFor();
  assert.equal(await standalone(), true);
  console.log('PASS standalone start URL, mobile navigation and reload');
} finally {
  await context.close();
}
