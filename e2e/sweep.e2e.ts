import { expect, test, type Page } from '@playwright/test';

import type {} from '../src/element/WeightSweepElement.js';

type Win = { s: import('../src/core/sweep.js').Sweep; writes: number };

/** The test page with its own texts gone and one of ours swept. */
const mount = async (page: Page, html: string, options = '{}') => {
  await page.goto('/e2e/page.html');
  await page.evaluate(
    async ([html, options]) => {
      const noto = new FontFace(
        'Noto',
        'url(/node_modules/@fontsource-variable/noto-sans-hebrew/files/noto-sans-hebrew-hebrew-wght-normal.woff2)',
        { weight: '100 900' },
      );
      document.fonts.add(noto);
      document.body.style.fontFamily = 'Inter, Noto, sans-serif';
      document.body.innerHTML = html;
      const { sweep } = await import('/dist/core/sweep.js' as string);
      const s = sweep(document.getElementById('t'), new Function(`return ${options}`)());
      (window as unknown as Win).s = s;
      if (document.getElementById('t')!.offsetWidth) await s.ready;
    },
    [html, options],
  );
};

const count = (page: Page) =>
  page.evaluate(() => {
    const w = window as unknown as Win;
    w.writes = 0;
    new MutationObserver((m) => (w.writes += m.length)).observe(document.body, {
      attributes: true,
      subtree: true,
      attributeFilter: ['style'],
    });
  });
const writes = (page: Page) => page.evaluate(() => (window as unknown as Win).writes);
const state = (page: Page) => page.locator('#t').getAttribute('data-sweep');

/** How far any letter strays, in px, between every letter at rest and every letter at the peak,
 *  the last letter's far edge included. */
const drift = (page: Page, html: string, more = '') =>
  mount(page, html, `{ lens: false, wave: () => window.u ?? 0, ${more} }`).then(() =>
    page.evaluate(async () => {
      const lit = () => document.querySelectorAll('.sweep-letter[style*="--sweep-w"]').length;
      const read = () =>
        [...document.querySelectorAll('.sweep-letter')].flatMap((l) => {
          const r = l.getBoundingClientRect();
          return [r.left, r.right, r.top];
        });
      const rest = read();
      (window as unknown as { u: number }).u = 1;
      for (let i = 0; i < 100 && !lit(); i++) await new Promise((r) => setTimeout(r, 30));
      const peak = read();
      return { lit: lit(), max: Math.max(...rest.map((v, i) => Math.abs(v - peak[i]))) };
    }),
  );

for (const [name, html, more] of [
  [
    'symbols',
    '<p id="t" style="font-size:40px">“Rock + roll”: 100% (or more), &lt;b&gt; & co.!</p>',
    'symbols: true',
  ],
  ['plain text', '<p id="t" style="font-size:40px">Every letter keeps its place in the line</p>'],
  ['Hebrew', '<p id="t" dir="rtl" style="font-size:40px">אות אחר אות, והשורה עומדת</p>'],
  [
    'another font, spacing and case inside',
    '<p id="t" style="font-size:40px">One <em style="font-family:Noto,Inter;font-size:.6em;letter-spacing:.1em;text-transform:uppercase">other face</em> inside</p>',
  ],
  ['a small optical size', '<p id="t" style="font-size:14px">Every letter keeps its place</p>'],
  [
    'a scaled ancestor',
    '<div style="transform:scale(.5)"><p id="t" style="font-size:40px">Every letter keeps</p></div>',
  ],
])
  test(`no letter moves between rest and peak: ${name}`, async ({ page }) => {
    const { lit, max } = await drift(page, html, more);
    expect(lit).toBeGreaterThan(10);
    expect(max).toBeLessThan(0.5);
  });

test('a mouse takes the lens and the wave comes back after it', async ({ page }) => {
  await mount(page, '<p id="t" style="font-size:40px">Some text to point at</p>');
  expect(await state(page)).toBe('wave');
  await page.locator('.sweep-letter').nth(5).hover();
  expect(await state(page)).toBe('lens');
  await expect
    .poll(() =>
      page
        .locator('.sweep-letter')
        .nth(5)
        .evaluate((l) => Number(getComputedStyle(l).fontWeight)),
    )
    .toBeGreaterThan(750);
  await page.mouse.move(5, 700);
  expect(await state(page)).toBe('wave');
});

test('lens aura under a mouse: rest under it, lit around it', async ({ page }) => {
  await mount(
    page,
    '<p id="t" style="font-size:40px">Some text to point at</p>',
    "{ lens: 'aura' }",
  );
  await page.locator('.sweep-letter').nth(8).hover();
  // 80px out, half the reach, is the ring: about four letters away.
  await expect.poll(() => weight(page, 12)).toBeGreaterThan(500);
  expect(await weight(page, 8)).toBeLessThan(150);
});

test('lens peak under a finger: heaviest under it @phone', async ({ page }) => {
  await mount(page, tall, "{ lens: 'peak', touch: 'instant' }");
  const touch = await finger(page);
  const { x, y } = await middle(page);
  await touch('touchStart', x, y);
  await expect.poll(() => weight(page, 8)).toBeGreaterThan(750);
  await touch('touchEnd');
});

test('off screen nothing is written and no frame is asked for', async ({ page }) => {
  await mount(page, '<p id="t">Some text</p><div style="height:300vh"></div>');
  await count(page);
  await page.waitForTimeout(800);
  expect(await writes(page)).toBeGreaterThan(0);
  await page.evaluate(() => scrollTo(0, 9999));
  await page.waitForTimeout(200);
  const [w, frames] = await page.evaluate(async () => {
    const w = window as unknown as Win;
    w.writes = 0;
    let frames = 0;
    const raf = window.requestAnimationFrame;
    window.requestAnimationFrame = (f) => (frames++, raf(f));
    await new Promise((r) => setTimeout(r, 400));
    return [w.writes, frames];
  });
  expect([w, frames]).toEqual([0, 0]);
});

test('a hidden text is pinned once it shows', async ({ page }) => {
  await mount(page, '<div id="h" style="display:none"><p id="t">Some text</p></div>');
  await page.evaluate(() => (document.getElementById('h')!.style.display = ''));
  await page.evaluate(() => (window as unknown as Win).s.ready);
  await expect(page.locator('.sweep-letter').first()).toHaveAttribute('style', /letter-spacing/);
});

test('an inline element works', async ({ page }) => {
  await mount(page, '<p>Before <span id="t">inline text</span> after</p>');
  await count(page);
  await expect.poll(() => writes(page)).toBeGreaterThan(0);
});

test('reduced motion: no wave, the lens still works and lets go', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await mount(page, '<p id="t" style="font-size:40px">Some text</p>');
  await count(page);
  await page.waitForTimeout(500);
  expect(await writes(page)).toBe(0);
  expect(await state(page)).toBe('still');
  const lit = page.locator('.sweep-letter[style*="--sweep-w"]');
  await page.locator('.sweep-letter').nth(2).hover();
  await expect.poll(() => lit.count()).toBeGreaterThan(0);
  await page.mouse.move(5, 700);
  await expect.poll(() => lit.count()).toBe(0);
});

/** A finger on the screen, through the protocol: Playwright's touchscreen only taps. */
const finger = async (page: Page) => {
  const cdp = await page.context().newCDPSession(page);
  return (type: 'touchStart' | 'touchMove' | 'touchEnd', x = 0, y = 0) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
    });
};
const tall =
  '<p id="t" style="font-size:40px;margin-top:300px">Some text to touch and hold</p><div style="height:300vh"></div>';
const middle = async (page: Page) => {
  const b = (await page.locator('.sweep-letter').nth(8).boundingBox())!;
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};

test('a scroll over the text writes nothing until the finger lifts @phone', async ({ page }) => {
  await mount(page, tall);
  const touch = await finger(page);
  const { x, y } = await middle(page);
  await touch('touchStart', x, y);
  await count(page);
  for (let i = 1; i <= 20; i++) await touch('touchMove', x, y - i * 8);
  await page.waitForTimeout(300);
  expect(await writes(page)).toBe(0);
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(0);
  await touch('touchEnd');
  await expect.poll(() => state(page)).toBe('wave');
});

test('a held finger walks the aura without scrolling @phone', async ({ page }) => {
  await mount(page, tall);
  const touch = await finger(page);
  const { x, y } = await middle(page);
  await touch('touchStart', x, y);
  await page.waitForTimeout(400);
  for (let i = 1; i <= 8; i++) await touch('touchMove', x + i * 5, y + i * 10);
  expect(await state(page)).toBe('lens');
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await touch('touchEnd');
  await expect.poll(() => state(page)).toBe('wave');
});

test('touch instant takes the aura at once: rest under the finger, lit around it @phone', async ({
  page,
}) => {
  await mount(page, tall, "{ touch: 'instant' }");
  const touch = await finger(page);
  const { x, y } = await middle(page);
  await touch('touchStart', x, y);
  await page.waitForTimeout(60);
  expect(await state(page)).toBe('lens');
  const under = await page
    .locator('.sweep-letter')
    .nth(8)
    .evaluate((l) => Number(getComputedStyle(l).fontWeight));
  expect(under).toBeLessThan(150);
  expect(await page.locator('.sweep-letter[style*="--sweep-w"]').count()).toBeGreaterThan(0);
  for (let i = 1; i <= 8; i++) await touch('touchMove', x, y - i * 10);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await touch('touchEnd');
});

test('split joins what no space separates, and restores the same nodes', async ({ page }) => {
  await page.goto('/e2e/page.html');
  const run = (html: string) =>
    page.evaluate(async (html) => {
      const { split } = await import('/dist/core/text.js' as string);
      const el = document.createElement('p');
      document.body.append(el);
      el.innerHTML = html;
      const before = [...el.childNodes];
      const { restore } = split(el);
      const joins = [...el.querySelectorAll('.sweep-join')].map((j) => j.textContent);
      restore();
      const same = el.innerHTML === html && [...el.childNodes].every((n, i) => n === before[i]);
      return { joins, same };
    }, html);
  expect(await run('a<!--x--><a>link</a><!--y-->, more  <b>text</b>')).toEqual({
    joins: ['alink,'],
    same: true,
  });
  // Neither a line break nor a block between two words may end up inside a join.
  expect(await run('one<br>two <span style="display:block">three</span>four')).toEqual({
    joins: [],
    same: true,
  });
});

const letterStyle = (page: Page, sel: string) =>
  page
    .locator(sel)
    .first()
    .evaluate((l) => (l as HTMLElement).style.letterSpacing);
const weight = (page: Page, i: number) =>
  page
    .locator('.sweep-letter')
    .nth(i)
    .evaluate((l) => Number(getComputedStyle(l).fontWeight));

test('a long link held to its comma still wraps, and the comma stays with it', async ({ page }) => {
  await mount(
    page,
    '<p id="t" style="font-size:20px;width:300px">See <a href="#">a rather long link made of quite a few words here</a>, and more.</p>',
  );
  expect(await page.locator('#t').evaluate((el) => el.scrollWidth)).toBe(300);
  // At any width, the comma is on the line of the link's last letter.
  const apart = await page.locator('#t').evaluate((el) => {
    let apart = 0;
    const last = [...el.querySelectorAll('a .sweep-letter')].at(-1)!;
    const comma = el.querySelector('a')!.nextElementSibling!;
    for (let w = 100; w < 500; w++) {
      el.style.width = `${w}px`;
      if (last.getBoundingClientRect().top !== comma.getBoundingClientRect().top) apart++;
    }
    return apart;
  });
  expect(apart).toBe(0);
});

test('refresh waits for the new font even if the text resizes meanwhile', async ({ page }) => {
  await mount(page, '<p id="t" style="font-size:40px;width:500px">Some text</p>');
  const early = await page.evaluate(async () => {
    const { s } = window as unknown as Win;
    const load = document.fonts.load.bind(document.fonts);
    let go!: () => void;
    const gate = new Promise<void>((r) => (go = r));
    document.fonts.load = (...a) => gate.then(() => load(...a));
    s.refresh();
    let done = false;
    const ready = s.ready.then(() => (done = true));
    document.getElementById('t')!.style.width = '400px';
    await new Promise((r) => setTimeout(r, 200));
    const early = done;
    go();
    await ready;
    return early;
  });
  expect(early).toBe(false);
});

test('a part hidden by CSS does not leave the shown part unpinned', async ({ page }) => {
  await mount(
    page,
    '<h1 id="t"><span style="display:none">Short</span><span id="d">Longer</span></h1>',
  );
  expect(await letterStyle(page, '#d .sweep-letter')).toMatch(/em$/);
  expect(await letterStyle(page, '.sweep-letter')).toMatch(/em$/);
});

test('a hidden inline element is pinned once it shows', async ({ page }) => {
  await mount(page, '<p>Before <span id="t" hidden>inline text</span> after</p>');
  await page.waitForTimeout(200);
  await page.evaluate(() => (document.getElementById('t')!.hidden = false));
  await expect.poll(() => letterStyle(page, '.sweep-letter')).toMatch(/em$/);
});

test('the lens stays under the pointer when the page scrolls below a fixed text', async ({
  page,
}) => {
  await mount(
    page,
    '<p id="t" style="font-size:40px;position:fixed;top:0">Some text to point at</p><div style="height:300vh"></div>',
  );
  const b = (await page.locator('.sweep-letter').nth(5).boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await expect.poll(() => weight(page, 5)).toBeGreaterThan(700);
  await page.mouse.wheel(0, 600);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(600);
  await page.mouse.move(b.x + b.width / 2 + 1, b.y + b.height / 2);
  await page.waitForTimeout(100);
  expect(await weight(page, 5)).toBeGreaterThan(700);
});

test('a wave that throws stops only its own text', async ({ page }) => {
  await mount(
    page,
    '<p id="t">Some text</p><p id="u">Other text</p>',
    '{ wave: () => { throw 1 } }',
  );
  await page.evaluate(async () => {
    const { sweep } = await import('/dist/core/sweep.js' as string);
    await sweep(document.getElementById('u')).ready;
  });
  await count(page);
  await expect.poll(() => writes(page)).toBeGreaterThan(0);
});

test('refresh under a finger lets the wave go on @phone', async ({ page }) => {
  await mount(page, tall);
  const touch = await finger(page);
  const { x, y } = await middle(page);
  await touch('touchStart', x, y);
  await expect.poll(() => state(page)).toBe('lens');
  await page.evaluate(() => (window as unknown as Win).s.refresh());
  await touch('touchEnd');
  await expect.poll(() => state(page)).toBe('wave');
});

test('a finger scrolls though a mouse rests on the text @phone', async ({ page }) => {
  await mount(page, tall);
  const touch = await finger(page);
  const { x, y } = await middle(page);
  await page.locator('#t').dispatchEvent('pointerenter', { pointerType: 'mouse' });
  expect(await state(page)).toBe('lens');
  await touch('touchStart', x, y);
  for (let i = 1; i <= 20; i++) await touch('touchMove', x, y - i * 8);
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(0);
  await touch('touchEnd');
});

/** The test page with only this in it, and the tag defined. */
const tagged = async (page: Page, html: string) => {
  await page.goto('/e2e/page.html');
  await page.evaluate(async (html) => {
    document.body.innerHTML = html;
    await import('/dist/element/WeightSweepElement.js' as string);
    await document.querySelector('weight-sweep')?.sweep!.ready;
  }, html);
};

test('the tag needs no stylesheet, and pins a new text by itself, once', async ({ page }) => {
  await tagged(page, '<h1><weight-sweep id="t" lens="false">Some text</weight-sweep></h1>');
  expect(
    await page
      .locator('.sweep-word')
      .first()
      .evaluate((w) => getComputedStyle(w).whiteSpace),
  ).toBe('nowrap');
  await page.evaluate(() => (document.getElementById('t')!.textContent = 'Quite another'));
  await expect(page.locator('.sweep-letter')).toHaveCount(12);
  await expect.poll(() => letterStyle(page, '.sweep-letter')).toMatch(/em$/);
  // Measuring adds and removes a probe: that must not pass for a change of text.
  const stays = await page.evaluate(async () => {
    const first = document.querySelector('.sweep-letter');
    await new Promise((r) => setTimeout(r, 400));
    return first === document.querySelector('.sweep-letter');
  });
  expect(stays).toBe(true);
});

test('the tag works in a shadow root', async ({ page }) => {
  await tagged(page, '<div id="host"></div>');
  const wrap = await page.evaluate(async () => {
    const root = document.getElementById('host')!.attachShadow({ mode: 'open' });
    root.innerHTML = '<weight-sweep>Some text</weight-sweep>';
    await root.querySelector('weight-sweep')!.sweep!.ready;
    return getComputedStyle(root.querySelector('.sweep-word')!).whiteSpace;
  });
  expect(wrap).toBe('nowrap');
});

test('a lens of your own', async ({ page }) => {
  await mount(
    page,
    '<p id="t" style="font-size:40px">Some text to point at</p>',
    '{ lens: (d) => (d < 30 ? 0.5 : 0) }',
  );
  await page.locator('.sweep-letter').nth(5).hover();
  await expect.poll(() => weight(page, 5)).toBe(450);
  expect(await weight(page, 12)).toBe(100);
});

test('at rest a text looks as it would without the sweep', async ({ page }) => {
  await mount(page, '<p id="t" style="font-size:40px">Every letter keeps</p>', '{ paused: true }');
  const text = page.locator('#t');
  // Where letters are rounded to whole pixels, holding them takes other ones.
  const rounded = await text.evaluate((el) => {
    const probe = Object.assign(document.createElement('span'), { textContent: 'e' });
    probe.style.cssText = 'position: absolute; font-size: 37px';
    const widths = [100, 300, 550, 800].map((w) => {
      probe.style.fontWeight = String(w);
      el.after(probe);
      return probe.getBoundingClientRect().width;
    });
    probe.remove();
    return widths.every((w) => w === Math.round(w));
  });
  expect(await text.evaluate((el) => el.hasAttribute('data-sweep-exact'))).toBe(rounded);
  if (rounded) return;
  const swept = await text.screenshot();
  // The same letters with the same spacing, and nothing of ours on the root.
  await text.evaluate((el) => {
    const plain = el.cloneNode(true) as HTMLElement;
    for (const { name } of [...plain.attributes])
      if (name.startsWith('data-')) plain.removeAttribute(name);
    Object.assign(plain.style, { fontKerning: 'none', fontVariantLigatures: 'none' });
    el.replaceWith(plain);
  });
  expect(swept.equals(await text.screenshot())).toBe(true);
});

for (const [name, weights, half] of [
  ['heavier at the peak', [100, 800], 450],
  ['lighter at the peak', [800, 200], 500],
  ['the same', [400, 400], 400],
] as const)
  test(`--sweep-u goes from 0 to 1: ${name}`, async ({ page }) => {
    await mount(
      page,
      '<p id="t">Some text</p>',
      `{ lens: false, progress: true, weights: [${weights}], wave: () => window.u ?? 0 }`,
    );
    // Through a color, as it is used: 0 is black and 1 is white.
    await page.addStyleTag({
      content:
        '.sweep-letter { color: color-mix(in srgb, white calc(var(--sweep-u) * 100%), black) }',
    });
    const seen = () =>
      page
        .locator('.sweep-letter')
        .first()
        .evaluate((l) => {
          const { color, fontWeight } = getComputedStyle(l);
          const c = document.createElement('canvas').getContext('2d')!;
          c.fillStyle = color;
          c.fillRect(0, 0, 1, 1);
          return [Number(fontWeight), c.getImageData(0, 0, 1, 1).data[0] / 255];
        });
    const equal = weights[0] === (weights[1] as number);
    for (const [u, w] of [
      [0, weights[0]],
      [0.5, half],
      [1, weights[1]],
    ]) {
      await page.evaluate((u) => Object.assign(window, { u }), u);
      await expect.poll(async () => (await seen())[0]).toBeCloseTo(w, 0);
      expect((await seen())[1]).toBeCloseTo(equal ? 0 : u, 1);
    }
  });

test('the ready mark is there with the promise, and goes for a new text and at the end', async ({
  page,
}) => {
  await mount(page, '<p id="t">Some text</p>');
  const seen = await page.evaluate(async () => {
    const { s } = window as unknown as Win;
    const el = document.getElementById('t')!;
    const has = () => el.hasAttribute('data-sweep-ready');
    const seen = [has()];
    s.refresh();
    seen.push(has());
    await s.ready;
    seen.push(has());
    s.destroy();
    return [...seen, el.outerHTML];
  });
  expect(seen).toEqual([true, false, true, '<p id="t">Some text</p>']);
});

test('a text hidden until it is ready shows then, or in the end without us', async ({ page }) => {
  await page.goto('/e2e/page.html');
  // As in the README, with a shorter wait for the text that is never swept.
  await page.addStyleTag({
    content: `weight-sweep:not([data-sweep-ready]) { animation: wait 60s step-end }
      #never { animation-duration: 1s !important }
      @keyframes wait { from { visibility: hidden } }`,
  });
  await page.evaluate(() => {
    document.body.innerHTML =
      '<weight-sweep id="t">Some text</weight-sweep> <weight-sweep id="never">Other</weight-sweep>';
  });
  await expect(page.locator('#t')).toBeHidden();
  await expect(page.locator('#never')).toBeHidden();
  await expect(page.locator('#never')).toBeVisible();
  await page.evaluate(() => import('/dist/element/WeightSweepElement.js' as string));
  await expect(page.locator('#t')).toBeVisible();
});

test('rounding is seen through a small scale, and in a single letter', async ({ page }) => {
  const exact = () => page.locator('#t').evaluate((el) => el.hasAttribute('data-sweep-exact'));
  await mount(page, '<p id="t" style="font-size:40px">Every letter</p>');
  const plain = await exact();
  await mount(
    page,
    '<div style="transform:scale(.05)"><p id="t" style="font-size:40px">Every letter</p></div>',
  );
  expect(await exact()).toBe(plain);
  await mount(page, '<p id="t" style="font-size:40px">g</p>');
  expect(await exact()).toBe(plain);
});
