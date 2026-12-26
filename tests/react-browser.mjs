// Use only via disposable-browser.mjs. No live URL or stored credentials.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { authenticateContext } from './helpers/browser-auth.mjs';
import { seedInventory, serverInventory, readyInventory, fixtureId } from './helpers/browser-fixture.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.TEST_BASE_URL;
const out = 'tests/artifacts/phase-3b-5/screens';
await mkdir(out, { recursive: true });
const fixture = {
  categories: [
    { id: 'a', name: 'Computers' },
    { id: 'b', name: 'Networking · د شبکې وسایل' },
    { id: 'c', name: 'Accessories' },
  ],
  suppliers: [
    {
      id: 's',
      name: 'Campus Technology',
      contact: 'احمد',
      phone: '+93 700 000 000',
      email: 'it@example.edu',
      address: 'Kandahar',
    },
  ],
  materials: [
    {
      id: '1',
      name: 'Teaching laptop',
      quantity: 12,
      categoryId: 'a',
      serial: 'KDRU-04',
      price: 24000,
      condition: 'Good',
      responsible: 'Ahmad',
      location: 'IT Lab',
    },
    {
      id: '2',
      name: 'Network cable · کیبل',
      quantity: '2.125',
      categoryId: 'b',
      unit: 'm',
      reorderLevel: 4,
      location: 'Store',
      price: '15.25',
    },
    { id: '3', name: 'USB-C dock', quantity: 0, categoryId: 'c', location: 'Library' },
    {
      id: '4',
      name: 'Workstation',
      quantity: 3,
      categoryId: 'a',
      location: 'Faculty office',
      serial: 'KDRU-34',
    },
  ].map((m) => ({ ...m, supplierId: 's' })),
};
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge', headless: true });
const checks = [],
  matrix = [],
  errors = [];
const check = async (label, fn) => {
  await fn();
  checks.push(label);
  console.log('PASS', label);
};
const watch = (page) => page.on('pageerror', (e) => errors.push(e.message));
async function capture(page, screen, tag, save) {
  const name = screen + '-' + tag;
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true, name);
  assert.equal(
    await page.evaluate(() =>
      [...document.querySelectorAll('dialog[open],.sidebar.open')].every(
        (n) => n.scrollWidth <= n.clientWidth + 1,
      ),
    ),
    true,
    name,
  );
  if (save)
    await page.screenshot({
      path: out + '/' + name + '.png',
      fullPage: !['adjust', 'batch', 'history', 'edit', 'menu'].includes(screen),
    });
  matrix.push(name);
}
async function preferences(page, lang, dark) {
  await page.evaluate((value) => localStorage.setItem('university_it_preferences', JSON.stringify(value)), {
    lang,
    dark,
  });
  await page.reload();
  await page.locator('h1').waitFor();
  assert.equal(await page.locator('html').getAttribute('dir'), lang === 'ps' ? 'rtl' : 'ltr');
  assert.equal(await page.locator('html').getAttribute('data-theme'), dark ? 'dark' : 'light');
}
try {
  await seedInventory(fixture);
  const guest = await browser.newPage();
  watch(guest);
  const context = await browser.newContext();
  await authenticateContext(context, base);
  const page = await context.newPage();
  watch(page);
  await guest.goto(base + '/login');
  await page.goto(base + '/#dashboard');
  await readyInventory(page);
  await check('dashboard drill-down, Back, Forward and refresh use real routes', async () => {
    await page.locator('.stat-2 button').click();
    await page.locator('[data-page=materials][aria-current]').waitFor();
    assert.equal(await page.locator('tbody tr').count(), 1);
    assert.equal(await page.locator('tbody tr').getAttribute('data-record-id'), fixtureId('2'));
    await page.goBack();
    await page.locator('.stats').waitFor();
    await page.goForward();
    await page.locator('[data-page=materials][aria-current]').waitFor();
    await page.reload();
    await readyInventory(page);
    assert.equal(await page.locator('[aria-current=page]').getAttribute('data-page'), 'materials');
  });
  await check('Pashto metadata uses decimal strings and omits quantity from PATCH', async () => {
    await page
      .locator('[data-record-id="' + fixtureId('2') + '"] button')
      .first()
      .click();
    await page.fill('#field-price', '۱۵٫۲۵');
    await page.fill('#field-reorderLevel', '۴٫۰۰۰');
    const request = page.waitForRequest((req) => req.method() === 'PATCH');
    await page.click('form [type=submit]');
    assert.deepEqual((await request).postDataJSON(), { price: '15.25', reorderLevel: '4.000' });
    await page.locator('dialog').waitFor({ state: 'hidden' });
    assert.equal((await serverInventory()).materials.find((m) => m.id === fixtureId('2')).quantity, '2.125');
  });
  await check('single stock change and history are rendered from confirmed server data', async () => {
    await page.locator('[data-record-id="' + fixtureId('2') + '"] [data-i18n=adjustStock]').click();
    await page.fill('#adjust-quantity', '۰٫۱۲۵');
    await page.click('#adjust-form [type=submit]');
    await page.locator('dialog').waitFor({ state: 'hidden' });
    await page.click('#page-actions [data-i18n=movementHistory]');
    assert.equal(await page.locator('.history-dialog td[data-column=quantity]').innerText(), '-0.125');
    await page.keyboard.press('Escape');
  });
  await check(
    'bilingual light and dark login, shell, forms, history and printing fit all review sizes',
    async () => {
      for (const lang of ['en', 'ps'])
        for (const dark of [false, true]) {
          await preferences(guest, lang, dark);
          await preferences(page, lang, dark);
          await readyInventory(page);
          for (const width of [320, 375, 390, 428, 720, 768, 1024, 1440, 640, 1920]) {
            const tag = width + '-' + lang + '-' + (dark ? 'dark' : 'light');
            const viewport = {
              width,
              height: width === 320 ? 400 : width === 640 ? 450 : width < 700 ? 844 : 960,
            };
            const save = [390, 1440].includes(width);
            await guest.setViewportSize(viewport);
            await page.setViewportSize(viewport);
            await capture(guest, 'login', tag, save);
            for (const section of [
              'dashboard',
              'materials',
              'categories',
              'suppliers',
              'backup',
              'settings',
              'reports',
            ]) {
              await page.goto(base + '/#' + section);
              await page.locator('[data-page=' + section + '][aria-current]').waitFor({ state: 'attached' });
              await readyInventory(page);
              await capture(page, section, tag, save);
              if (section === 'dashboard' && width < 901) {
                await page.click('.menu-button');
                await capture(page, 'menu', tag, save);
                await page.keyboard.press('Escape');
              }
              if (section === 'materials') {
                await page.click('#page-actions .primary');
                await capture(page, 'edit', tag, save);
                await page.keyboard.press('Escape');
                await page.locator('tbody [data-i18n=adjustStock]').first().click();
                await page.click('[data-type=add]');
                await page.fill('#adjust-quantity', '۲٫۵');
                if (lang === 'ps') assert.match(await page.locator('#adjust-result').innerText(), /[۰-۹]/);
                await capture(page, 'adjust', tag, save);
                await page.keyboard.press('Escape');
                await page.click('#remove-materials');
                for (const id of ['1', '2']) {
                  await page.selectOption('#removal-material', fixtureId(id));
                  await page.click('#add-removal');
                  await page.fill('#removal-quantity-' + fixtureId(id), '۱');
                }
                await page.click('#removal-form [type=submit]');
                assert.equal(
                  await page.locator('.confirm-dialog td[data-column=resultingQuantity]').count(),
                  2,
                );
                await capture(page, 'batch', tag, save);
                await page.keyboard.press('Escape');
                await page.keyboard.press('Escape');
                await page.click('#page-actions [data-i18n=movementHistory]');
                await page.locator('.history-dialog td[data-column=quantity]').waitFor();
                await capture(page, 'history', tag, save);
                await page.keyboard.press('Escape');
              }
            }
            if (save) {
              await page.evaluate(() => {
                window.print = () => {};
              });
              await page.click('#page-actions .primary');
              await page.locator('#print-area img').waitFor({ state: 'attached' });
              await page.emulateMedia({ media: 'print' });
              assert.ok(
                await page
                  .locator('#print-area tbody td')
                  .first()
                  .evaluate((n) => n.clientWidth > 65),
              );
              await capture(page, 'print', tag, true);
              await page.emulateMedia({ media: 'screen' });
            }
          }
        }
    },
  );
  await check('large dataset, long Pashto labels and zero categories stay contained', async () => {
    const categories = Array.from({ length: 80 }, (_, i) => ({
      id: 'c' + i,
      name: 'د معلوماتي ټکنالوژۍ د څانګې وسایل '.repeat(3) + i,
    }));
    const materials = Array.from({ length: 500 }, (_, i) => ({
      id: 'm' + i,
      categoryId: 'c' + (i % 75),
      name: 'Material ' + i,
      quantity: i % 5,
    }));
    await seedInventory({ categories, materials });
    await page.goto(base + '/#dashboard');
    await page.reload();
    await readyInventory(page);
    for (const width of [320, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      assert.equal(await page.locator('.bar-column').count(), 80);
      assert.equal(
        await page.locator('.bar-fill').evaluateAll((ns) => ns.filter((n) => !n.offsetHeight).length),
        5,
      );
      await capture(page, 'large', width + '-ps-dark', true);
    }
    await page.goto(base + '/#materials');
    await page.locator('.filters input').fill('Material 499');
    assert.equal(await page.locator('tbody tr').count(), 1);
    assert.equal(await page.locator('tbody tr').getAttribute('data-record-id'), fixtureId('m499'));
  });
  assert.deepEqual(errors, []);
  console.log(checks.length + ' React checks passed, ' + matrix.length + ' layout executions');
} finally {
  await writeFile(
    out + '/results.json',
    JSON.stringify({ browser: browser.version(), checks, matrix, errors }, null, 2),
  );
  await browser.close();
}
