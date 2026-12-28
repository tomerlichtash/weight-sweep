import { expect, test as base, type Page } from '@playwright/test';

// The same page in every framework. Which one, and in which browser, is the project's business.
const test = base.extend<{ ssr: boolean }>({ ssr: [false, { option: true }] });

/** What the page complained of, but for Firefox's remarks on a framework's own scripts. */
const problems: string[] = [];
test.beforeEach(async ({ page }) => {
  problems.length = 0;
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => {
    if (!['error', 'warning'].includes(m.type()) || /^\[JavaScript Warning/.test(m.text())) return;
    problems.push(m.text());
  });
  await page.goto('', { waitUntil: 'networkidle' });
});

const letters = (page: Page, id: string) => page.locator(`#${id} .sweep-letter`);
const weights = (page: Page, id: string) =>
  letters(page, id).evaluateAll((all) => all.map((l) => Number(getComputedStyle(l).fontWeight)));
const heaviest = async (page: Page, id: string) => Math.max(0, ...(await weights(page, id)));
const text = async (page: Page, id: string) => (await letters(page, id).allTextContents()).join('');

test('the server sends the text, where there is one', async ({ request, ssr }) => {
  expect((await (await request.get('')).text()).includes('There and back again')).toBe(ssr);
});

test('nothing complains', () => {
  expect(problems).toEqual([]);
});

test('every text moves, and no letter leaves its place', async ({ page }) => {
  for (const id of ['default', 'pass', 'aura', 'own', 'live'])
    await expect.poll(() => heaviest(page, id), { message: id }).toBeGreaterThan(300);
  const drift = await page.evaluate(async () => {
    const all = [...document.querySelectorAll('.sweep-letter')];
    const read = () => all.map((l) => l.getBoundingClientRect().left);
    const first = read();
    let most = 0;
    for (let i = 0; i < 10; i++) {
      await new Promise((r) => setTimeout(r, 80));
      read().forEach((x, j) => (most = Math.max(most, Math.abs(x - first[j]))));
    }
    return most;
  });
  expect(drift).toBeLessThan(0.5);
});

test('a preset reaches the lens', async ({ page }) => {
  await letters(page, 'aura').nth(10).hover();
  await expect.poll(async () => (await weights(page, 'aura'))[10]).toBeLessThan(150);
  await expect.poll(() => heaviest(page, 'aura')).toBeGreaterThan(700);
});

test('functions reach the wave and the lens', async ({ page }) => {
  const mean = async () => {
    const all = await weights(page, 'own');
    return all.reduce((a, b) => a + b, 0) / all.length;
  };
  // A sine keeps the letters about half way up. The default wave leaves most at rest.
  await expect.poll(mean).toBeGreaterThan(380);
  await letters(page, 'own').nth(10).hover();
  // Flat to its edge, where the built-in lens falls off at once.
  await expect.poll(async () => (await weights(page, 'own')).slice(9, 12)).toEqual([800, 800, 800]);
});

test('a new text is swept', async ({ page }) => {
  for (const name of ['Grace', 'Joan']) {
    await page.locator('#name').fill(name);
    await expect.poll(() => text(page, 'live')).toBe(`Hello${name}`);
    await expect(page.locator('#live')).toHaveText(`Hello ${name}!`);
  }
  await expect.poll(() => heaviest(page, 'live')).toBeGreaterThan(300);
});

test('it goes and comes back', async ({ page }) => {
  await page.locator('#toggle').click();
  await expect(page.locator('#live')).toHaveCount(0);
  await page.locator('#toggle').click();
  await expect.poll(() => text(page, 'live')).toBe('HelloAda');
  await expect.poll(() => heaviest(page, 'live')).toBeGreaterThan(300);
});

test('it stops with its page, and starts again on the way back @router', async ({ page }) => {
  // Lost if the browser loads a page after all.
  await page.evaluate(() => Object.assign(window, { same: true }));
  const tag = await page.locator('#default').elementHandle();
  const called = await page.locator('#called').elementHandle();
  await page.getByRole('link', { name: 'Another page' }).click();
  await expect.poll(() => heaviest(page, 'other')).toBeGreaterThan(300);
  // As it was before it was swept.
  expect(await tag!.evaluate((el) => [el.isConnected, el.children.length])).toEqual([false, 1]);
  expect(await called!.evaluate((el) => el.children.length)).toBe(0);
  await page.getByRole('link', { name: 'Back' }).click();
  for (const id of ['default', 'own', 'called'])
    await expect.poll(() => heaviest(page, id), { message: id }).toBeGreaterThan(300);
  expect(await page.evaluate(() => 'same' in window)).toBe(true);
  expect(problems).toEqual([]);
});
