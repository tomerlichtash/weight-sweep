import {
  Bold,
  CirclePause,
  Crosshair,
  EyeOff,
  Feather,
  Gauge,
  MousePointer2,
  PenLine,
  Pin,
  Ruler,
  type LucideIcon,
} from 'lucide-react';
import { Anchor } from '@/components/Anchor';

const REASONS: [LucideIcon, string, string][] = [
  [
    Pin,
    'Pinned Widths',
    'Spacing makes up for each change of width. Lines never re-wrap and neighbours never move.',
  ],
  [
    Bold,
    'Rounded Weights',
    'By default 100 to 800, in steps of 10: 71 fonts to prepare, not one for every frame.',
  ],
  [
    PenLine,
    'Minimal Writes',
    'A letter is written only when its step changes. Those at rest, which is most, are skipped.',
  ],
  [
    Gauge,
    'Halved Frame Rate',
    'On a 60 Hz screen letters change 30 times a second. Layout and paint run half as often.',
  ],
  [
    EyeOff,
    'Idle When Unseen',
    'All texts share one clock. It stops when none is on screen, and the browser pauses it in a hidden tab.',
  ],
  [
    Crosshair,
    'Cached Positions',
    'Positions are measured on resize, then kept. Following the pointer forces no layout.',
  ],
  [
    Ruler,
    'Shared Measurements',
    'Every “e” in one style shares one measurement, kept in em. A new font size reuses it.',
  ],
  [
    MousePointer2,
    'Single Motion',
    'The wave stops while the pointer leads. Letters update once a frame at most.',
  ],
  [
    CirclePause,
    'Reduced Motion',
    'If the system asks for less motion, the wave never starts. Text moves only when pointed at.',
  ],
];

export const WhyCheap = () => (
  <section className="py-14">
    <Anchor as="h2" title="Why it’s cheap" className="text-2xl">
      <Feather aria-hidden className="size-6 text-heavy" />
    </Anchor>
    <dl className="mt-6 grid gap-x-10 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
      {REASONS.map(([Icon, reason, how]) => (
        <div key={reason}>
          <Anchor as="dt" title={reason}>
            <Icon aria-hidden className="size-4 text-heavy" />
          </Anchor>
          <dd className="mt-1 text-sm text-pretty text-muted-foreground">{how}</dd>
        </div>
      ))}
    </dl>
  </section>
);
