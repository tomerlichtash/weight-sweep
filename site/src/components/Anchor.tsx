import type { ReactNode } from 'react';
import { slug } from '@/lib/slug';
import { cn } from '@/lib/utils';

type Props = { as: 'h2' | 'h3' | 'dt'; title: string; className?: string; children?: ReactNode };

/** A title that links to itself, with a pilcrow under the pointer or the focus to say so.
 *  `children` stand before it. */
export const Anchor = ({ as: Tag, title, className, children }: Props) => (
  <Tag id={slug(title)} className={cn('scroll-mt-6 font-semibold', className)}>
    <a href={`#${slug(title)}`} className="group inline-flex items-center gap-2">
      {children}
      {title}
      <span
        aria-hidden
        className="font-normal text-heavy opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
      >
        ¶
      </span>
    </a>
  </Tag>
);
