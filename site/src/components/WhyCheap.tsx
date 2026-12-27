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
import { cn } from '@/lib/utils';

// `pnpm bench`. The README has the same numbers.
const COSTS = [
  { name: 'weight-sweep', ms: 78, mb: 36 },
  { name: 'JavaScript, every letter every frame', ms: 146, mb: 80 },
  { name: 'CSS, one animation per letter', ms: 245, mb: 88 },
];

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

// Each on its own scale: milliseconds and megabytes share no axis.
const MEASURES = [
  { key: 'ms', unit: 'ms', title: 'Time', about: 'main-thread work per second' },
  { key: 'mb', unit: 'MB', title: 'Memory', about: 'added to the page' },
] as const;

/** Lets the bars grow once the table is in view. */
const growInView = (table: HTMLTableElement) => {
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry!.isIntersecting) return;
      table.dataset.seen = '';
      observer.disconnect();
    },
    { threshold: 0.5 },
  );
  observer.observe(table);
  return () => observer.disconnect();
};

/** A row for each way of writing the wave, ours first, with a bar for each measure. Below
 *  desktop width the name stands above its bars; on one, the section's title is pulled into the
 *  table's empty corner. */
const Costs = () => (
  <table ref={growInView} className="costs mt-6 w-full max-lg:block lg:-mt-8">
    <thead className="max-lg:block">
      <tr className="max-lg:grid max-lg:grid-cols-2 max-lg:gap-x-4">
        <td className="max-lg:hidden" />
        {MEASURES.map(({ key, title, about }) => (
          <th
            key={key}
            scope="col"
            className="pb-3 text-left align-top font-normal text-muted-foreground"
          >
            <span className="block font-semibold text-foreground">{title}</span> {about}
          </th>
        ))}
      </tr>
    </thead>
    <tbody className="max-lg:block">
      {COSTS.map((cost, i) => (
        <tr
          key={cost.name}
          className={cn(
            'max-lg:grid max-lg:grid-cols-2 max-lg:gap-x-4 max-lg:pb-3',
            i === 0 && 'font-semibold',
          )}
        >
          <th
            scope="row"
            className={cn(
              'py-1 pr-8 text-left font-normal max-lg:col-span-2 max-lg:py-1 lg:w-px lg:whitespace-nowrap',
              i === 0 && 'font-semibold',
            )}
          >
            {cost.name}
          </th>
          {MEASURES.map(({ key, unit }) => {
            const share = cost[key] / Math.max(...COSTS.map((c) => c[key]));
            return (
              <td key={key} className="lg:w-1/2 lg:not-last:pr-8">
                <div className="flex items-center gap-3 pr-16">
                  <div
                    className={cn(
                      'bar h-4 rounded-r-sm bg-muted-foreground',
                      i === 0 && 'bg-heavy',
                    )}
                    // The cheaper, the sooner it is there.
                    style={{ width: `${share * 100}%`, animationDuration: `${share * 0.8}s` }}
                  />
                  <span className="-mr-16 whitespace-nowrap">
                    {cost[key]} {unit}
                  </span>
                </div>
              </td>
            );
          })}
        </tr>
      ))}
    </tbody>
  </table>
);

export const WhyCheap = () => (
  <section className="py-10">
    <Anchor as="h2" title="Why it’s cheap" className="text-2xl">
      <Feather aria-hidden className="size-6 text-heavy" />
    </Anchor>
    <Costs />
    <p className="mt-3 text-sm text-muted-foreground">
      The same wave over 330 letters, in headless Chrome on an Apple M1 Pro; memory after 20
      seconds.
    </p>
    <dl className="mt-8 grid gap-x-10 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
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
