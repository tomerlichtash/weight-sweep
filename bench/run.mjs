// Chrome's main-thread cost of the same shuffled wave, over the same text, written four ways.
// `pnpm bench`. Rows are medians of three runs. On a Mac, also the memory each adds to the page.
import { execFileSync, spawn } from 'node:child_process';
import { chromium } from '@playwright/test';

const SECONDS = 3;
/** The unrounded ones still grow after this; weight-sweep has all its weights by then. */
const MEMORY_SECONDS = 20;
const server = spawn('python3', ['-m', 'http.server', '4448'], { stdio: 'ignore' });
const TEXT = 'The weight of every letter rises and falls and the line never moves. '.repeat(6);

const variants = {
  'weight-sweep': async (el) => {
    const { sweep } = await import('/dist/core/sweep.js');
    await sweep(el, { lens: false }).ready;
  },
  'weight-sweep, font-variation-settings': async (el) => {
    const style = document.createElement('style');
    style.textContent = `.sweep-word, .sweep-letter { font-weight: 400; font-variation-settings: 'wght' var(--sweep-w) }`;
    document.head.append(style);
    const { sweep } = await import('/dist/core/sweep.js');
    await sweep(el, { lens: false }).ready;
  },
  'naive rAF, every letter every frame': async (el) => {
    const { shuffled } = await import('/dist/core/sweep.js');
    const letters = window.letters(el);
    const wave = shuffled();
    const tick = (now) => {
      letters.forEach((l) => (l.el.style.fontWeight = 100 + 700 * wave(l, now)));
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  },
  'CSS keyframes, one per letter': async (el) => {
    const letters = window.letters(el);
    const cycle = (letters.length - 1) * 140 + 3100;
    const style = document.createElement('style');
    const pc = (ms) => `${(ms / cycle) * 100}%`;
    style.textContent = `@keyframes w { 0%, ${pc(3100)}, 100% { font-weight: 100 } ${pc(900)} { font-weight: 800 } }`;
    document.head.append(style);
    letters.forEach((l) => {
      l.el.style.animation = `w ${cycle}ms ease-in-out ${l.order * 140 - cycle}ms infinite`;
    });
  },
};

const browser = await chromium.launch();
/** A page with the text in it, already moving. */
const open = async (browser, setup) => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto('http://localhost:4448/e2e/page.html');
  await page.evaluate((text) => {
    document.body.innerHTML = `<p id="t" style="font-size:40px;margin:0">${text}</p>`;
    window.letters = (el) => {
      const words = el.textContent.trim().split(' ');
      el.innerHTML = words
        .map(
          (w) =>
            `<span>${[...w].map((c) => `<i style="font-style:normal">${c}</i>`).join('')}</span>`,
        )
        .join(' ');
      const els = [...el.querySelectorAll('i')];
      const order = els.map((_, i) => i).sort(() => Math.random() - 0.5);
      return els.map((el, index) => ({
        el,
        index,
        count: els.length,
        order: order[index],
        x: 0,
        y: 0,
      }));
    };
  }, TEXT);
  await page.evaluate(`(${setup})(document.getElementById('t'))`);
  return page;
};

const median = (runs) => runs.sort((a, b) => a - b)[Math.floor(runs.length / 2)];

/** The footprint of the page's process, in MB. Not the JavaScript heap, which is under 1 MB in
 *  all of them: the rest is the browser's own, most likely what it keeps for each weight. */
const memory = async (setup) => {
  // Its own browser, so no other page shares the process.
  const alone = await chromium.launch();
  const page = await open(alone, setup);
  await page.waitForTimeout(MEMORY_SECONDS * 1000);
  await (await page.context().newCDPSession(page)).send('HeapProfiler.collectGarbage');
  const cdp = await alone.newBrowserCDPSession();
  const { processInfo } = await cdp.send('SystemInfo.getProcessInfo');
  const bytes = processInfo
    .filter(({ type }) => type === 'renderer')
    .map(({ id }) =>
      execFileSync('footprint', ['-f', 'bytes', '-p', `${id}`], { encoding: 'utf8' }),
    )
    .reduce((sum, text) => sum + Number(/Footprint: (\d+) B/.exec(text)[1]), 0);
  await alone.close();
  return bytes / 2 ** 20;
};

const run = async (setup) => {
  const page = await open(browser, setup);
  await page.waitForTimeout(2000);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  const read = async () =>
    Object.fromEntries(
      (await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]),
    );
  const a = await read();
  await page.waitForTimeout(SECONDS * 1000);
  const b = await read();
  await page.close();
  const per = (k) => ((b[k] - a[k]) / (b.Timestamp - a.Timestamp)) * 1000;
  return {
    'style ms/s': per('RecalcStyleDuration'),
    'layout ms/s': per('LayoutDuration'),
    'script ms/s': per('ScriptDuration'),
    'main thread ms/s': per('TaskDuration'),
  };
};

try {
  for (let i = 0; i < 50; i++) {
    if (
      await fetch('http://localhost:4448/e2e/page.html').then(
        (r) => r.ok,
        () => false,
      )
    )
      break;
    await new Promise((r) => setTimeout(r, 100));
  }
  const rows = {};
  for (const [name, setup] of Object.entries(variants)) {
    const runs = [];
    for (let i = 0; i < 3; i++) runs.push(await run(setup));
    rows[name] = Object.fromEntries(
      Object.keys(runs[0]).map((k) => [k, +median(runs.map((r) => r[k])).toFixed(1)]),
    );
  }
  if (process.platform === 'darwin') {
    const still = 'the text, still';
    const all = Object.entries({ [still]: () => {}, ...variants });
    const used = Object.fromEntries(all.map(([name]) => [name, []]));
    // Together, one browser each: memory does not depend on how busy the machine is.
    for (let i = 0; i < 3; i++)
      await Promise.all(all.map(async ([name, setup]) => used[name].push(await memory(setup))));
    for (const name of Object.keys(rows))
      rows[name]['added memory MB'] = +(median(used[name]) - median(used[still])).toFixed(1);
  }
  console.table(rows);
} finally {
  await browser.close();
  server.kill();
}
