import { Fragment, useState, type ReactNode } from 'react';
import {
  Aperture,
  AudioWaveform,
  BookOpen,
  SlidersHorizontal,
  type LucideIcon,
} from 'lucide-react';
import { SYMBOLS, TEXT, type Framework, type Name } from 'virtual:snippets';
import type { Lens, Wave } from 'weight-sweep';
import { Anchor } from '@/components/Anchor';
import { Code } from '@/components/Code';
import { Benchmark } from '@/components/Benchmark';
import { Example } from '@/components/Example';
import { Install } from '@/components/Install';
import { Links, link } from '@/components/Links';
import { Page } from '@/components/Page';
import { Steady } from '@/components/Steady';
import { Weights, type Range } from '@/components/Weights';
import { WhyCheap } from '@/components/WhyCheap';
import { Separator } from '@/components/ui/separator';

const wave: Wave = ({ index }, ms) => 0.5 + 0.5 * Math.sin(ms / 500 + index * Math.PI);
const lens: Lens = (distance, reach) => (distance < reach / 2 ? 1 : 0);

type Show = (weights: Range) => ReactNode;
type Shown = { name: Name; title: string; about: string; show: Show };

const FEATURES: { Icon: LucideIcon; title: string; about: string; examples: Shown[] }[] = [
  {
    Icon: AudioWaveform,
    title: 'Effects',
    about: 'What the text does on its own.',
    examples: [
      {
        name: 'shuffled',
        title: 'Shuffled wave',
        about: 'The default. Letters rise and fall in a random order.',
        show: () => <weight-sweep>{TEXT}</weight-sweep>,
      },
      {
        name: 'pass',
        title: 'Pass wave',
        about: 'A crest that travels from side to side.',
        show: () => <weight-sweep wave="pass">{TEXT}</weight-sweep>,
      },
      {
        name: 'ripple',
        title: 'Ripple wave',
        about: 'A ring that spreads from the middle, like a drop in water.',
        show: () => <weight-sweep wave="ripple">{TEXT}</weight-sweep>,
      },
      {
        name: 'swell',
        title: 'Swell wave',
        about: 'Soft crests that roll on and never rest.',
        show: () => <weight-sweep wave="swell">{TEXT}</weight-sweep>,
      },
      {
        name: 'breathe',
        title: 'Breathe wave',
        about: 'The whole text at once, heavier and lighter.',
        show: () => <weight-sweep wave="breathe">{TEXT}</weight-sweep>,
      },
    ],
  },
  {
    Icon: Aperture,
    title: 'Lens',
    about: 'Point at any text here, or hold a finger on it, and the weight follows.',
    examples: [
      {
        name: 'peak',
        title: 'Peak lens',
        about: 'The default for a mouse. Heaviest right under the pointer.',
        show: () => <weight-sweep lens="peak">{TEXT}</weight-sweep>,
      },
      {
        name: 'aura',
        title: 'Aura lens',
        about: 'The default for a finger. Thin under it, with a heavy ring around.',
        show: () => <weight-sweep lens="aura">{TEXT}</weight-sweep>,
      },
      {
        name: 'touch',
        title: 'Instant touch',
        about:
          'On a touch screen the lens starts at once, with no hold. The page does not scroll from this text.',
        show: () => <weight-sweep touch="instant">{TEXT}</weight-sweep>,
      },
    ],
  },
  {
    Icon: SlidersHorizontal,
    title: 'Customization',
    about: 'Change what is there, or write your own.',
    examples: [
      {
        name: 'color',
        title: 'Color by weight',
        about:
          'With progress on, each letter says how far it is from rest to peak in --sweep-u, for CSS to use.',
        show: () => (
          <weight-sweep className="tint" progress>
            {TEXT}
          </weight-sweep>
        ),
      },
      {
        name: 'weights',
        title: 'Your own weights',
        about: 'From 100 to 800 unless you say so. As far as your font goes.',
        show: (weights) => <weight-sweep weights={weights}>{TEXT}</weight-sweep>,
      },
      {
        name: 'symbols',
        title: 'Symbols too',
        about: 'Punctuation and symbols move as well. By default only letters and digits do.',
        show: () => <weight-sweep symbols>{SYMBOLS}</weight-sweep>,
      },
      {
        name: 'ownWave',
        title: 'Your own wave',
        about: 'A function of the letter and the time.',
        show: () => <weight-sweep wave={wave}>{TEXT}</weight-sweep>,
      },
      {
        name: 'ownLens',
        title: 'Your own lens',
        about: 'A function of the distance from the pointer.',
        show: () => <weight-sweep lens={lens}>{TEXT}</weight-sweep>,
      },
    ],
  },
];

export const App = () => {
  const [weights, setWeights] = useState<Range>([100, 900]);
  const [framework, setFramework] = useState<Framework>('html');
  return (
    <Page home="./">
      <header className="pb-[clamp(3rem,6vw,5rem)] text-center">
        <h1 className="tint mt-[clamp(2rem,7vw,5rem)] text-[clamp(1.75rem,10.5vw,8rem)] leading-[1.15]">
          <weight-sweep progress>{'<weight-sweep>'}</weight-sweep>
        </h1>
        <p className="mt-6 text-[clamp(1.375rem,3vw,2rem)] leading-tight font-semibold text-balance">
          The weight moves. The text doesn’t.
        </p>
        <p className="mt-3 text-[clamp(1.125rem,2vw,1.375rem)] leading-normal text-balance text-muted-foreground">
          Animate font weight letter by letter, with no layout shift.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-4 gap-y-3">
          <Install />
          <nav aria-label="Site" className="flex">
            <a className={link} href="./docs/">
              <BookOpen aria-hidden className="size-6" />
              Docs
            </a>
            <Links />
          </nav>
        </div>
      </header>

      <main className="grow">
        <Separator />
        <Steady />
        <Separator />
        <WhyCheap />
        {FEATURES.map((feature) => (
          <Fragment key={feature.title}>
            <Separator />
            <section className="pt-14 pb-4">
              <Anchor as="h2" title={feature.title} className="text-2xl">
                <feature.Icon aria-hidden className="size-6 text-heavy" />
              </Anchor>
              <p className="mt-2 text-muted-foreground">{feature.about}</p>
              {feature.examples.map(({ name, title, about, show }) => (
                <Example
                  key={name}
                  title={title}
                  about={about}
                  input={name === 'weights' && <Weights value={weights} onChange={setWeights} />}
                  code={
                    <Code
                      name={name}
                      weights={weights}
                      framework={framework}
                      onFramework={setFramework}
                    />
                  }
                >
                  {show(weights)}
                </Example>
              ))}
            </section>
          </Fragment>
        ))}
        <Separator />
        <Benchmark />
      </main>
    </Page>
  );
};
