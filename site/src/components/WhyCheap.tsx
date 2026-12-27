import { cn } from '@/lib/utils';

// `pnpm bench`. The README has the same numbers.
const COSTS = [
  { name: 'weight-sweep', ms: 78, mb: 36 },
  { name: 'JavaScript, every letter every frame', ms: 146, mb: 80 },
  { name: 'CSS, one animation per letter', ms: 245, mb: 88 },
];

// Three lines each on a desktop.
const REASONS = [
  [
    'Pinned Widths',
    'A bolder letter is wider, so its spacing shrinks to match. Lines never re-wrap and neighbours never move.',
  ],
  [
    'Rounded Weights',
    'Weights move in steps of 10, 71 in all. The browser prepares 71 versions of the font, not a new one every frame.',
  ],
  [
    'Minimal Writes',
    'A letter is written to the page only when its step changes. Letters at rest are skipped, and most are at rest.',
  ],
  [
    'Halved Frame Rate',
    'On a 60 Hz screen letters change 30 times a second. Style, layout and paint each run half as often.',
  ],
  [
    'Idle When Unseen',
    'All texts share one clock. It stops when none is on screen, and the browser pauses it in a hidden tab.',
  ],
  [
    'Cached Positions',
    'Letter positions are measured on resize, then kept. Following the pointer across a text forces no layout.',
  ],
  [
    'Shared Measurements',
    'Every “e” in the same style shares one measurement. Widths are kept in em, so a new font size reuses them.',
  ],
  [
    'Single Motion',
    'The wave stops while the pointer leads. However fast the pointer moves, letters update once a frame at most.',
  ],
  [
    'Reduced Motion',
    'When the system asks for less motion, the wave never starts. The text stays still until someone points at it.',
  ],
];

// Each on its own scale: milliseconds and megabytes share no axis.
const MEASURES = [
  { key: 'ms', unit: 'ms', title: 'Time', about: 'main-thread work per second' },
  { key: 'mb', unit: 'MB', title: 'Memory', about: 'added to the page' },
] as const;

/** A row for each way of writing the wave, ours first, with a bar for each measure. Below
 *  desktop width the name stands above its bars. */
const Costs = () => (
  <table className="mt-6 w-full max-lg:block">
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
              'py-1.5 pr-8 text-left font-normal max-lg:col-span-2 max-lg:py-1 lg:w-px lg:whitespace-nowrap',
              i === 0 && 'font-semibold',
            )}
          >
            {cost.name}
          </th>
          {MEASURES.map(({ key, unit }) => (
            <td key={key} className="lg:w-1/2 lg:not-last:pr-8">
              <div className="flex items-center gap-3 pr-16">
                <div
                  className={cn('h-4 rounded-r-sm bg-muted-foreground', i === 0 && 'bg-heavy')}
                  style={{ width: `${(cost[key] / Math.max(...COSTS.map((c) => c[key]))) * 100}%` }}
                />
                <span className="-mr-16 whitespace-nowrap">
                  {cost[key]} {unit}
                </span>
              </div>
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  </table>
);

export const WhyCheap = () => (
  <section className="py-14">
    <h2 className="text-2xl font-semibold">Why it’s cheap</h2>
    <Costs />
    <p className="mt-3 text-sm text-muted-foreground">
      The same wave over 330 letters, in headless Chrome on an Apple M1 Pro; memory after 20
      seconds.
    </p>
    <dl className="mt-10 grid gap-x-12 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
      {REASONS.map(([reason, how]) => (
        <div key={reason}>
          <dt className="font-semibold">{reason}</dt>
          <dd className="mt-1 text-muted-foreground">{how}</dd>
        </div>
      ))}
    </dl>
  </section>
);
