import { Fragment, useState, type ReactNode } from 'react';
import type { Framework, Name } from 'virtual:snippets';
import type { Lens, Wave } from 'weight-sweep';
import { Code } from '@/components/Code';
import { Example } from '@/components/Example';
import { Install } from '@/components/Install';
import { OwnText } from '@/components/OwnText';
import { GitHubLogo, NpmLogo } from '@/components/logos';
import { WhyCheap } from '@/components/WhyCheap';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';

const REPO = 'https://github.com/tomerlichtash/weight-sweep';
// A 404 until the package is on npm.
const NPM = 'https://www.npmjs.com/package/weight-sweep';

const wave: Wave = ({ index }, ms) => 0.5 + 0.5 * Math.sin(ms / 400 - index / 3);
const lens: Lens = (distance, reach) => (distance < reach / 2 ? 1 : 0);

const logo = cn(buttonVariants({ variant: 'ghost', className: 'h-11 gap-2 text-base' }));
const action = 'h-11 px-4 text-base font-semibold';
const link = 'underline underline-offset-4 hover:text-heavy';

const TEXT = 'The weight of every letter rises and falls, and the line never moves.';

type Shown = { name: Name; title: string; about: string; show: (text: string) => ReactNode };

const FEATURES: { title: string; about: string; examples: Shown[] }[] = [
  {
    title: 'Effects',
    about: 'What the text does on its own.',
    examples: [
      {
        name: 'shuffled',
        title: 'Shuffled wave',
        about: 'The default. Letters rise and fall in a random order.',
        show: (text) => <weight-sweep>{text}</weight-sweep>,
      },
      {
        name: 'pass',
        title: 'Pass wave',
        about: 'A crest that travels from side to side.',
        show: (text) => <weight-sweep wave="pass">{text}</weight-sweep>,
      },
      {
        name: 'color',
        title: 'Colour by weight',
        about: 'Each letter carries its weight in --sweep-w, for CSS to use.',
        show: (text) => <weight-sweep className="tint">{text}</weight-sweep>,
      },
      {
        name: 'ownWave',
        title: 'Your own wave',
        about: 'A function of the letter and the time.',
        show: (text) => <weight-sweep wave={wave}>{text}</weight-sweep>,
      },
    ],
  },
  {
    title: 'Lens',
    about: 'Point at any text here, or hold a finger on it, and the weight follows.',
    examples: [
      {
        name: 'peak',
        title: 'Peak lens',
        about: 'The default for a mouse. Heaviest right under the pointer.',
        show: (text) => <weight-sweep lens="peak">{text}</weight-sweep>,
      },
      {
        name: 'aura',
        title: 'Aura lens',
        about: 'The default for a finger. Thin under it, with a heavy ring around.',
        show: (text) => <weight-sweep lens="aura">{text}</weight-sweep>,
      },
      {
        name: 'touch',
        title: 'Instant touch',
        about:
          'On a touch screen the lens starts at once, with no hold. The page does not scroll from this text.',
        show: (text) => <weight-sweep touch="instant">{text}</weight-sweep>,
      },
      {
        name: 'ownLens',
        title: 'Your own lens',
        about: 'A function of the distance from the pointer.',
        show: (text) => <weight-sweep lens={lens}>{text}</weight-sweep>,
      },
    ],
  },
];

export const App = () => {
  const [typed, setTyped] = useState(TEXT);
  const [framework, setFramework] = useState<Framework>('html');
  // A line break in markup is a space. With nothing typed, the first text stands in.
  const text = typed.trim().replace(/\s+/g, ' ') || TEXT;
  return (
    <div
      id="top"
      className="mx-auto flex min-h-dvh max-w-304 flex-col px-[clamp(1.25rem,5vw,4rem)]"
    >
      <header className="pt-6 pb-[clamp(3rem,6vw,5rem)] text-center">
        <nav className="flex items-center gap-2">
          <a
            className={cn(buttonVariants({ variant: 'outline', className: action }))}
            href={`${REPO}#readme`}
          >
            Docs
          </a>
          <a className={cn(logo, 'ml-auto')} href={NPM}>
            <NpmLogo />
            <span className="max-sm:sr-only">npm</span>
          </a>
          <a className={cn(logo, 'sm:-mr-2.5')} href={REPO}>
            <GitHubLogo />
            <span className="max-sm:sr-only">GitHub</span>
          </a>
        </nav>
        <h1 className="tint mt-[clamp(2rem,7vw,5rem)] text-[clamp(1.75rem,10.5vw,8rem)] leading-[1.15]">
          <weight-sweep>{'<weight-sweep>'}</weight-sweep>
        </h1>
        <p className="mx-auto mt-6 max-w-152 text-[clamp(1.125rem,2vw,1.375rem)] leading-normal text-balance">
          A web component that sweeps a variable font’s weight through text, letter by letter, while
          the line stays put.
        </p>
        <Install />
      </header>

      <main className="grow">
        <Separator />
        <WhyCheap />
        {FEATURES.map((feature) => (
          <Fragment key={feature.title}>
            <Separator />
            <section className="pt-14 pb-4">
              <h2 className="text-2xl font-semibold">{feature.title}</h2>
              <p className="mt-2 text-muted-foreground">{feature.about}</p>
              {feature.examples.map(({ name, title, about, show }) => (
                <Example
                  key={name}
                  title={title}
                  about={about}
                  input={
                    name === 'shuffled' && (
                      <OwnText value={typed} placeholder={TEXT} onChange={setTyped} />
                    )
                  }
                  code={
                    <Code
                      name={name}
                      text={text}
                      framework={framework}
                      onFramework={setFramework}
                    />
                  }
                >
                  {show(text)}
                </Example>
              ))}
            </section>
          </Fragment>
        ))}
      </main>

      <Separator />
      <footer className="flex flex-wrap gap-x-8 gap-y-2 pt-8 pb-16 text-muted-foreground">
        <a className={link} href={`${REPO}#readme`}>
          Documentation
        </a>
        <a className={link} href={`${REPO}/tree/main/examples`}>
          Framework examples
        </a>
        <span>MIT licence</span>
        <span className="sm:ml-auto">
          Made by{' '}
          <a className={link} href="https://tomerlichtash.com">
            Tomer Lichtash
          </a>
        </span>
      </footer>
    </div>
  );
};
