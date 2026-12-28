import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils';

type Props<Key extends string> = {
  rows: ({ name: string; href?: string } & Record<Key, number>)[];
  measures: { key: Key; unit: string; title: string; about: string }[];
  className?: string;
  /** The first row larger than the others. */
  lead?: boolean;
};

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

/** A row for each way of writing the wave, ours first, with a bar for each measure on a scale of
 *  its own. Below desktop width the name stands above its bars, each on a line of its own. */
export const Bars = <Key extends string>({ rows, measures, className, lead }: Props<Key>) => (
  <table
    ref={growInView}
    className={cn('costs w-full max-lg:block', className)}
    style={{ '--measures': measures.length } as CSSProperties}
  >
    <thead className="max-lg:block">
      <tr className="max-lg:block max-lg:pb-3">
        <td className="max-lg:hidden" />
        {measures.map(({ key, title, about }) => (
          <th
            key={key}
            scope="col"
            className="text-left align-top font-normal text-muted-foreground max-lg:block lg:pb-3"
          >
            <span className="font-semibold text-foreground lg:block">{title}</span> {about}
          </th>
        ))}
      </tr>
    </thead>
    <tbody className="max-lg:block">
      {rows.map((cost, i) => (
        <tr
          key={cost.name}
          className={cn(
            'max-lg:block max-lg:py-2',
            i === 0 && 'font-semibold',
            i === 0 && lead && 'text-xl sm:text-2xl',
          )}
        >
          <th
            scope="row"
            className={cn(
              'pr-8 text-left font-normal max-lg:block lg:w-px lg:whitespace-nowrap',
              i === 0 && 'font-semibold',
              i === 0 && lead ? 'lg:py-3' : 'py-1',
            )}
          >
            {cost.href ? (
              <a href={cost.href} className="underline underline-offset-4 hover:text-heavy">
                {cost.name}
              </a>
            ) : (
              cost.name
            )}
          </th>
          {measures.map(({ key, unit, title }) => {
            const share = cost[key] / Math.max(...rows.map((c) => c[key]));
            return (
              <td
                key={key}
                className="max-lg:flex max-lg:items-center lg:w-[calc(100%/var(--measures))] lg:not-last:pr-8"
              >
                <span
                  aria-hidden
                  className="w-24 shrink-0 text-sm font-normal text-muted-foreground lg:hidden"
                >
                  {title}
                </span>
                <div className="flex grow items-center gap-3">
                  {/* The track ends where the longest bar of the measure does. */}
                  <div className={cn('h-2 grow rounded-r-sm bg-muted', i === 0 && lead && 'h-4')}>
                    <div
                      className={cn(
                        'bar h-full rounded-r-sm bg-muted-foreground',
                        i === 0 && 'bg-heavy',
                      )}
                      // The cheaper, the sooner it is there.
                      style={{ width: `${share * 100}%`, animationDuration: `${share * 0.8}s` }}
                    />
                  </div>
                  <span className="w-18 shrink-0 whitespace-nowrap">
                    {cost[key]}
                    {unit === '%' ? unit : ` ${unit}`}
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
