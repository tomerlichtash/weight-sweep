// The picture of a shared link, public/og.png: three moments of one wave, and every letter under
// itself. `pnpm site:og`, after a build of the package.
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';

const PORT = 4451;
const cwd = new URL('../', import.meta.url).pathname;
const server = spawn('python3', ['-m', 'http.server', `${PORT}`], { cwd, stdio: 'ignore' });
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await new Promise((r) => setTimeout(r, 700));
  await page.goto(`http://localhost:${PORT}/e2e/page.html`);
  await page.setContent(`<!doctype html><base href="http://localhost:${PORT}/e2e/">
    <style>
      @font-face {
        font-family: Inter;
        src: url(../node_modules/@fontsource-variable/inter/files/inter-latin-opsz-normal.woff2);
        font-weight: 100 900;
      }
      * { margin: 0 }
      body { position: relative; width: 1200px; height: 630px; background: #111114; color: #ececf1; font-family: Inter }
      div { position: absolute; left: 96px; top: 28px; font-size: 158px; line-height: 0.88; letter-spacing: -0.02em }
      p { white-space: nowrap }
      i { position: absolute; top: 36px; height: 380px; width: 1px; background: #ffc53d; opacity: 0.35 }
      h1 { position: absolute; left: 102px; bottom: 92px; font-size: 52px; font-weight: 650 }
      h2 { position: absolute; left: 102px; bottom: 46px; font-size: 27px; font-weight: 400; color: #a0a0ae }
      .sweep-letter { color: color-mix(in oklab, #ffc53d calc(var(--sweep-u) * 100%), currentColor) }
    </style>
    <div><p>weight-sweep</p><p>weight-sweep</p><p>weight-sweep</p></div>
    <h1>The weight moves. The text doesn’t.</h1>
    <h2>Variable font animation with no layout shift, in any framework</h2>`);
  await page.evaluate(async (from) => {
    const { sweep } = await import(from);
    const lines = [...document.querySelectorAll('p')];
    await Promise.all(
      lines.map(
        (p, line) =>
          sweep(p, {
            progress: true,
            wave: ({ index }) =>
              Math.max(0, Math.cos((index - 1.5 - line * 4) / 2.1)) ** 1.5 *
              (Math.abs(index - 1.5 - line * 4) < 3.3),
          }).ready,
      ),
    );
    await new Promise((r) => setTimeout(r, 300));
    for (const letter of lines[0].querySelectorAll('.sweep-letter'))
      document.body.append(
        Object.assign(document.createElement('i'), {
          style: `left: ${letter.getBoundingClientRect().left}px`,
        }),
      );
  }, `http://localhost:${PORT}/dist/core/sweep.js`);
  await page.screenshot({ path: new URL('public/og.png', import.meta.url).pathname });
} finally {
  await browser.close();
  server.kill();
}
