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
 *  its own. Below desktop width the name stands above its bars; on one, the section's title or
 *  text may be pulled into the table's empty corner. */
export const Bars = <Key extends string>({ rows, measures, className, lead }: Props<Key>) => (
  <table
    ref={growInView}
    className={cn('costs w-full max-lg:block', className)}
    style={{ '--measures': measures.length } as CSSProperties}
  >
    <thead className="max-lg:block">
      <tr className="max-lg:grid max-lg:grid-cols-[repeat(var(--measures),minmax(0,1fr))] max-lg:gap-x-4">
        <td className="max-lg:hidden" />
        {measures.map(({ key, title, about }) => (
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
      {rows.map((cost, i) => (
        <tr
          key={cost.name}
          className={cn(
            'max-lg:grid max-lg:grid-cols-[repeat(var(--measures),minmax(0,1fr))] max-lg:gap-x-4 max-lg:pb-3',
            i === 0 && 'font-semibold',
            i === 0 && lead && 'text-xl sm:text-2xl',
          )}
        >
          <th
            scope="row"
            className={cn(
              'pr-8 text-left font-normal max-lg:col-span-full lg:w-px lg:whitespace-nowrap',
              i === 0 && 'font-semibold',
              i === 0 && lead ? 'py-3' : 'py-1',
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
          {measures.map(({ key, unit }) => {
            const share = cost[key] / Math.max(...rows.map((c) => c[key]));
            return (
              <td key={key} className="lg:w-[calc(100%/var(--measures))] lg:not-last:pr-8">
                <div className="flex items-center gap-3 pr-16">
                  <div
                    className={cn(
                      'bar h-4 rounded-r-sm bg-muted-foreground',
                      i === 0 && 'bg-heavy',
                      i === 0 && lead && 'h-8',
                    )}
                    // The cheaper, the sooner it is there.
                    style={{ width: `${share * 100}%`, animationDuration: `${share * 0.8}s` }}
                  />
                  <span className="-mr-16 whitespace-nowrap">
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
