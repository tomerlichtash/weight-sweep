import { defineConfig, devices } from '@playwright/test';

// One spec, run on every target in every browser. `ssr`: the server sends the text. `router`: it changes pages without a load.
const targets = [
  { name: 'vanilla', port: 5101, ssr: true },
  { name: 'react', port: 5102, ssr: false },
  { name: 'react-ssr', port: 5102, path: '/ssr', ssr: true },
  { name: 'next-app', port: 5107, path: '/app/client', ssr: false },
  { name: 'next-app-ssr', port: 5107, path: '/app', ssr: true },
  { name: 'next-pages', port: 5107, path: '/pages/client', ssr: false },
  { name: 'next-pages-ssr', port: 5107, path: '/pages', ssr: true },
  { name: 'vue', port: 5103, ssr: false },
  { name: 'vue-ssr', port: 5103, path: '/ssr', ssr: true },
  { name: 'svelte', port: 5104, ssr: false },
  { name: 'svelte-ssr', port: 5104, path: '/ssr', ssr: true },
  { name: 'angular', port: 5105, ssr: false },
  { name: 'angular-ssr', port: 5106, ssr: true },
  { name: 'astro', port: 5108, ssr: true, router: true },
];
const browsers = { chrome: 'Desktop Chrome', safari: 'Desktop Safari', firefox: 'Desktop Firefox' };

const serve = (port: number, app: string, command: string, path = '/') => ({
  command: `pnpm --dir ${app} exec ${command} --port ${port}`,
  url: `http://localhost:${port}${path}`,
  timeout: 60_000,
});

export default defineConfig<{ ssr: boolean }>({
  testDir: '.',
  testMatch: 'examples.e2e.ts',
  outputDir: '../test-results/examples',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // That a text moves is tested, not how soon: a page starts late on a busy machine.
  expect: { timeout: 15_000 },
  projects: targets.flatMap(({ name, port, path = '/', ssr, router }) =>
    Object.entries(browsers).map(([browser, device]) => ({
      name: `${name}:${browser}`,
      grepInvert: router ? undefined : /@router/,
      use: { ...devices[device], baseURL: `http://localhost:${port}${path}`, ssr },
    })),
  ),
  webServer: [
    serve(5101, 'vanilla', 'vite --strictPort'),
    serve(5102, 'react', 'vite --strictPort'),
    serve(5103, 'vue', 'vite --strictPort'),
    serve(5104, 'svelte', 'vite --strictPort'),
    serve(5105, 'angular', 'ng serve --configuration client'),
    serve(5106, 'angular', 'ng serve --configuration ssr'),
    serve(5107, 'next', 'next dev', '/app'),
    // The flag keeps it in the foreground: run by an agent, Astro would leave it in the background.
    serve(5108, 'astro', 'astro dev --ignore-lock'),
  ],
});
