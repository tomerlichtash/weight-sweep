import { Scale } from 'lucide-react';
import { Anchor } from '@/components/Anchor';
import { Bars } from '@/components/Bars';

// `pnpm bench:rivals`. The README has the same numbers.
const RIVALS = [
  { name: 'weight-sweep', px: 0.1, cpu: 32, mb: 31 },
  {
    name: 'FloodText',
    href: 'https://github.com/over-punch/FloodText',
    px: 59.8,
    cpu: 69,
    mb: 122,
  },
  {
    name: 'React Bits, VariableProximity',
    href: 'https://reactbits.dev/text-animations/variable-proximity',
    px: 57.6,
    cpu: 129,
    mb: 362,
  },
  {
    name: 'Fancy, BreathingText',
    href: 'https://www.fancycomponents.dev/docs/components/text/breathing-text',
    px: 174.4,
    cpu: 44,
    mb: 163,
  },
  { name: 'JavaScript, every letter every frame', px: 55, cpu: 52, mb: 51 },
  { name: 'CSS, one animation per letter', px: 55.6, cpu: 53, mb: 63 },
];
const MEASURES = [
  { key: 'px' as const, unit: 'px', title: 'Movement', about: 'the furthest a letter strays' },
  { key: 'cpu' as const, unit: '%', title: 'CPU', about: 'of one core' },
  { key: 'mb' as const, unit: 'MB', title: 'Memory', about: 'added to the page' },
];

export const Benchmark = () => (
  <section className="py-14">
    <Anchor as="h2" title="Benchmark" className="text-2xl">
      <Scale aria-hidden className="size-6 text-heavy" />
    </Anchor>
    <p className="mt-2 text-muted-foreground">
      Next to the other ways to sweep a weight through text: libraries, each as its author wrote it,
      and plain JavaScript and CSS.
    </p>
    <Bars rows={RIVALS} measures={MEASURES} className="mt-8" lead />
    <p className="mt-3 text-sm text-muted-foreground">
      330 letters going from 100 to 800 and back, all of them moving, in headless Chrome on an Apple
      M1 Pro. CPU of the whole browser; memory after 20 seconds. A full bar is the highest of the
      six.
    </p>
  </section>
);
