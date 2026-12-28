// weight-sweep next to the other ways to sweep a weight through text, letter by letter, each as
// its author wrote it. `pnpm bench:rivals`. Two tables: what moves by itself, and what follows a
// pointer. The same 330 letters, the same font, 100 to 800. Medians of three runs. On a Mac, also the memory each adds to the page.
import { execFileSync, spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { chromium } from '@playwright/test';
import { build } from 'esbuild';

const PORT = 4449;
const SECONDS = 2;
const MEMORY_SECONDS = 20;
const TEXT = 'The weight of every letter rises and falls and the line never moves. '
  .repeat(6)
  .trim();
/** The reach of our lens at this font size, given to all. */
const RADIUS = 160;

const here = (path) => new URL(path, import.meta.url);

// Components to copy, not packages: fetched as they were at one commit, and never kept in this
// repo, which React Bits' licence would not allow.
const FANCY =
  'https://raw.githubusercontent.com/danielpetho/fancy/adde0decb77b0e7e12886f9bbdab9eee1660fae5/src';
const BITS =
  'https://raw.githubusercontent.com/DavidHDev/react-bits/7b3b7c299dcb84a213443be19245cbdf9df617a4/src/ts-default/TextAnimations/VariableProximity';
const SOURCES = {
  'breathing-text.tsx': `${FANCY}/fancy/components/text/breathing-text.tsx`,
  'variable-font-cursor-proximity.tsx': `${FANCY}/fancy/components/text/variable-font-cursor-proximity.tsx`,
  'use-mouse-position-ref.ts': `${FANCY}/hooks/use-mouse-position-ref.ts`,
  'VariableProximity.tsx': `${BITS}/VariableProximity.tsx`,
};

const react = (imports, element) => `
  import { createElement as h, useRef } from 'react';
  import { createRoot } from 'react-dom/client';
  ${imports}
  const App = () => { const ref = useRef(null); return h('div', { ref }, ${element}); };
  export const start = (el, text) => createRoot(el).render(h(App));
  const text = ${JSON.stringify(TEXT)};`;
const ours = (options) => `
  import { sweep } from 'weight-sweep';
  export const start = (el, text) => {
    el.textContent = text;
    return sweep(el, ${options}).ready;
  };`;
const AXES = `fromFontVariationSettings: "'wght' 100", toFontVariationSettings: "'wght' 800"`;

/** Every letter in a span of its own, and every word held together, as anyone would write it. */
const byHand = (move) => `
  export const start = (el, text) => {
    el.innerHTML = text.split(' ').map((word) =>
      '<span style="white-space:nowrap">' + [...word].map((c) => '<span>' + c + '</span>').join('') + '</span>').join(' ');
    const letters = [...el.querySelectorAll('span span')];
    ${move}
  };`;

const WAVES = {
  'weight-sweep': ours(`{ lens: false }`),
  // Every letter moves at once, as in the ones below. In the default most are at rest.
  'weight-sweep, swell': ours(`{ lens: false, wave: 'swell' }`),
  FloodText: `
    import { applyFloodText, startFloodText } from '@overpunch/floodtext/core';
    export const start = (el, text) => {
      el.textContent = text;
      el.style.fontWeight = 450;
      startFloodText(applyFloodText(el, text), { effect: 'wght', amplitude: 350 });
    };`,
  'React Bits VariableProximity, idleWave': react(
    `import Text from './.sources/VariableProximity.tsx';`,
    // Its wave stops at 0.7 of the way: 1100 makes that 800.
    `h(Text, { label: text, idleWave: true, fromFontVariationSettings: "'wght' 100", toFontVariationSettings: "'wght' 1100" })`,
  ),
  'Fancy BreathingText': react(
    `import Text from './.sources/breathing-text.tsx';`,
    `h(Text, { ${AXES}, staggerDuration: 0.02 }, text)`,
  ),
  // The pace and the length of our swell.
  'JavaScript, every letter every frame': byHand(`
    const tick = (now) => {
      letters.forEach((el, i) => (el.style.fontWeight = 450 - 350 * Math.cos((now / 2400 - i / 14) * 2 * Math.PI)));
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);`),
  'CSS, one animation per letter': byHand(`
    document.head.append(Object.assign(document.createElement('style'), {
      textContent: '@keyframes w { from { font-weight: 100 } to { font-weight: 800 } }',
    }));
    letters.forEach((el, i) => (el.style.animation = 'w 1200ms ease-in-out ' + ((i % 14) / 14 - 1) * 2400 + 'ms infinite alternate'));`),
};
const LENSES = {
  'weight-sweep': ours(`{ lens: 'peak' }`),
  MagnetChar: react(
    `import { MagnetChar } from '@overpunch/magnettype';`,
    `h(MagnetChar, { spreadRadius: ${RADIUS}, minWeight: 100, maxWeight: 800 }, text)`,
  ),
  'React Bits VariableProximity': react(
    `import Text from './.sources/VariableProximity.tsx';`,
    `h(Text, { label: text, containerRef: ref, radius: ${RADIUS}, ${AXES} })`,
  ),
  'Fancy VariableFontCursorProximity': react(
    `import Text from './.sources/variable-font-cursor-proximity.tsx';`,
    `h(Text, { containerRef: ref, radius: ${RADIUS}, ${AXES} }, text)`,
  ),
};

/** `pnpm bench:rivals CSS` measures only the ones with that in their name. */
const ONLY = process.argv[2];

const STILL = 'the text, still';
const SOURCE_STILL = `export const start = (el, text) => void (el.textContent = text);`;

const fetchSources = async () => {
  await mkdir(here('.sources/'), { recursive: true });
  await Promise.all(
    Object.entries(SOURCES).map(async ([name, url]) => {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`${url}: ${response.status}`);
      await writeFile(here(`.sources/${name}`), await response.text());
    }),
  );
  // Its styles would load another font, Roboto Flex: all are measured in the same one.
  await writeFile(here('.sources/VariableProximity.css'), '');
  await writeFile(
    here('.sources/utils.ts'),
    `export const cn = (...names) => names.filter(Boolean).join(' ');`,
  );
};

const bundle = async (contents, external = []) => {
  const { outputFiles } = await build({
    stdin: { contents, resolveDir: here('.').pathname, loader: 'tsx' },
    bundle: true,
    minify: true,
    write: false,
    format: 'esm',
    jsx: 'automatic',
    outdir: '/',
    define: { 'process.env.NODE_ENV': '"production"' },
    external: ['sentiment', ...external],
    alias: {
      '@/lib/utils': here('.sources/utils.ts').pathname,
      '@/hooks/use-mouse-position-ref': here('.sources/use-mouse-position-ref.ts').pathname,
    },
  });
  return outputFiles.find((f) => f.path.endsWith('.js')).text;
};

const median = (runs) => runs.sort((a, b) => a - b)[Math.floor(runs.length / 2)];

/** A pointer that goes back and forth along the second line for as long as `until` waits. */
const point = async (page, until) => {
  let going = true;
  until.finally(() => (going = false));
  for (let i = 0; going; i++) {
    await page.mouse.move(240 + Math.abs(((i * 8) % 1600) - 800), 100);
    await page.waitForTimeout(16);
  }
};

/** A page with the text in it, already moving. `during` waits, with the pointer moving if it has
 *  a lens. */
const open = async (browser, js, lens) => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  page.on('pageerror', (e) => {
    throw e;
  });
  await page.route('**/rival.js', (r) => r.fulfill({ contentType: 'text/javascript', body: js }));
  await page.goto(`http://localhost:${PORT}/e2e/page.html`);
  // The few Tailwind classes that Fancy's components need.
  await page.addStyleTag({
    content: `.inline-block { display: inline-block } .whitespace-nowrap { white-space: nowrap }
      .whitespace-pre { white-space: pre } .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden }
      #t p { margin: 0 }`,
  });
  await page.evaluate(async (text) => {
    document.body.innerHTML = '<div id="t" style="font-size:40px"></div>';
    await document.fonts.load('400 40px Inter');
    await (await import('/rival.js')).start(document.getElementById('t'), text);
  }, TEXT);
  const during = async (ms) => {
    const time = page.waitForTimeout(ms);
    await (lens ? point(page, time) : time);
  };
  await during(1000);
  return { page, during };
};

/** What the page's process holds, in MB, as in ../run.mjs. In a browser of its own. */
const memory = async (js, lens) => {
  const alone = await chromium.launch();
  const { page, during } = await open(alone, js, lens);
  await during(MEMORY_SECONDS * 1000);
  await (await page.context().newCDPSession(page)).send('HeapProfiler.collectGarbage');
  const { processInfo } = await (
    await alone.newBrowserCDPSession()
  ).send('SystemInfo.getProcessInfo');
  const bytes = processInfo
    .filter(({ type }) => type === 'renderer')
    .map(({ id }) =>
      execFileSync('footprint', ['-f', 'bytes', '-p', `${id}`], { encoding: 'utf8' }),
    )
    .reduce((sum, text) => sum + Number(/Footprint: (\d+) B/.exec(text)[1]), 0);
  await alone.close();
  return bytes / 2 ** 20;
};

const run = async (browser, js, lens, look) => {
  const { page, during } = await open(browser, js, lens);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  const read = async () =>
    Object.fromEntries(
      (await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]),
    );
  const all = await browser.newBrowserCDPSession();
  /** Seconds of CPU so far, of every process of the browser: painting is not on the main thread. */
  const spent = async () =>
    (await all.send('SystemInfo.getProcessInfo')).processInfo.reduce((n, p) => n + p.cpuTime, 0);
  const before = await spent();
  const a = await read();
  await during(SECONDS * 1000);
  const b = await read();
  const cpu = (((await spent()) - before) / (b.Timestamp - a.Timestamp)) * 100;
  const ms = ((b.TaskDuration - a.TaskDuration) / (b.Timestamp - a.Timestamp)) * 1000;
  if (!look) {
    await page.close();
    return { ms, cpu };
  }

  // How far each letter goes from where it was, and whether to another line. Apart from the
  // time above: to look is a layout.
  const looked = page.evaluate(async (ms) => {
    const letters = [...document.querySelectorAll('#t span')].filter(
      (s) => !s.children.length && [...s.textContent.trim()].length === 1,
    );
    const seen = letters.map(() => ({
      left: Infinity,
      right: -Infinity,
      up: Infinity,
      down: -Infinity,
    }));
    const weights = new Set();
    for (const end = performance.now() + ms; performance.now() < end;) {
      await new Promise(requestAnimationFrame);
      letters.forEach((el, i) => {
        // The middle of the line and not the box: a heavier letter may have a taller one.
        const { left, top, bottom } = el.getBoundingClientRect();
        const s = seen[i];
        s.left = Math.min(s.left, left);
        s.right = Math.max(s.right, left);
        s.up = Math.min(s.up, (top + bottom) / 2);
        s.down = Math.max(s.down, (top + bottom) / 2);
      });
      const css = getComputedStyle(letters[Math.floor(Math.random() * letters.length)]);
      weights.add(+(/"wght" ([\d.]+)/.exec(css.fontVariationSettings)?.[1] ?? css.fontWeight));
    }
    const stayed = seen.filter((s) => s.down - s.up < 20);
    return {
      letters: letters.length,
      moved: Math.max(...stayed.map((s) => s.right - s.left)),
      wrapped: seen.length - stayed.length,
      weights: [Math.min(...weights), Math.max(...weights)],
    };
  }, SECONDS * 1000);
  await (lens ? point(page, looked) : looked);
  const shift = await looked;
  await page.close();
  return { ms, cpu, ...shift };
};

await fetchSources();
const server = spawn('python3', ['-m', 'http.server', `${PORT}`], {
  cwd: here('../../').pathname,
  stdio: 'ignore',
});
const browser = await chromium.launch();
try {
  for (let i = 0; i < 50; i++) {
    if (
      await fetch(`http://localhost:${PORT}/e2e/page.html`).then(
        (r) => r.ok,
        () => false,
      )
    )
      break;
    await new Promise((r) => setTimeout(r, 100));
  }
  for (const [title, variants, lens] of [
    ['It moves by itself', WAVES, false],
    ['It follows the pointer', LENSES, true],
  ]) {
    const rows = {};
    const code = { [STILL]: await bundle(SOURCE_STILL) };
    const chosen = Object.entries(variants).filter(([name]) => !ONLY || name.includes(ONLY));
    if (!chosen.length) continue;
    for (const [name, source] of chosen) {
      code[name] = await bundle(source);
      // Without React, which the page has already.
      const js = await bundle(source, [
        'react',
        'react-dom',
        'react/jsx-runtime',
        'react-dom/client',
      ]);
      const runs = [];
      for (let i = 0; i < 3; i++) runs.push(await run(browser, code[name], lens, i === 0));
      rows[name] = {
        'main thread ms/s': Math.round(median(runs.map((r) => r.ms))),
        'CPU %': Math.round(median(runs.map((r) => r.cpu))),
        'a letter moves, px': +runs[0].moved.toFixed(1),
        'letters that change line': runs[0].wrapped,
        'kB, gzipped': +(gzipSync(js).length / 1000).toFixed(1),
        letters: runs[0].letters,
        'weights seen': runs[0].weights.map(Math.round).join('-'),
      };
    }
    if (process.platform === 'darwin') {
      const used = Object.fromEntries(Object.keys(code).map((name) => [name, []]));
      // Together: memory does not depend on how busy the machine is.
      for (let i = 0; i < 3; i++)
        await Promise.all(
          Object.entries(code).map(async ([name, js]) => used[name].push(await memory(js, lens))),
        );
      for (const name of Object.keys(rows))
        rows[name]['added memory MB'] = Math.round(median(used[name]) - median(used[STILL]));
    }
    console.log(`\n${title}`);
    console.table(rows);
  }
} finally {
  await browser.close();
  server.kill();
}
