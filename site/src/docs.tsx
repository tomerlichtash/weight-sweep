import 'weight-sweep/element';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { html, titles } from 'virtual:docs';
import { Links } from '@/components/Links';
import { Page } from '@/components/Page';

const Menu = () => (
  <ul className="grid gap-1.5 text-sm">
    {/* Not the versions in the changelog: they only grow. */}
    {titles
      .filter(({ depth }) => depth < 4)
      .map(({ id, text, depth }) => (
        <li key={id} className={depth === 2 ? 'mt-3 font-semibold first:mt-0' : 'pl-3'}>
          <a
            href={`#${id}`}
            className={depth === 2 ? 'hover:text-heavy' : 'text-muted-foreground hover:text-heavy'}
          >
            {text}
          </a>
        </li>
      ))}
  </ul>
);

const Docs = () => (
  <Page
    home="../"
    top={
      <nav aria-label="Site" className="flex grow items-center gap-2">
        <a
          href="../"
          aria-label="weight-sweep, home"
          className="tint mr-auto text-2xl leading-[2.75rem]"
        >
          <weight-sweep progress>{'<weight-sweep>'}</weight-sweep>
        </a>
        <Links label="max-sm:sr-only" />
      </nav>
    }
  >
    <main className="grid grow grid-cols-[minmax(0,1fr)] gap-x-16 pt-10 pb-20 lg:grid-cols-[13rem_minmax(0,1fr)]">
      <h1 className="mb-8 text-4xl font-semibold lg:col-start-2">Documentation</h1>
      <nav
        aria-label="On this page"
        className="sticky top-6 row-span-2 row-start-1 max-h-[calc(100dvh-3rem)] self-start overflow-y-auto max-lg:hidden"
      >
        <Menu />
      </nav>
      <details className="mb-10 rounded-lg border bg-card px-4 py-3 lg:hidden">
        <summary className="font-semibold">On this page</summary>
        <div className="pt-3">
          <Menu />
        </div>
      </details>
      <article className="docs code max-w-3xl" dangerouslySetInnerHTML={{ __html: html }} />
    </main>
  </Page>
);

createRoot(document.getElementById('app')!).render(
  <StrictMode>
    <Docs />
  </StrictMode>,
);
