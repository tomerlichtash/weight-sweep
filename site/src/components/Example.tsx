import type { ReactNode } from 'react';
import { Anchor } from '@/components/Anchor';

type Props = {
  title: string;
  about: string;
  input?: ReactNode;
  code: ReactNode;
  children: ReactNode;
};

/** A label, the live text, what changes it if anything does, and its code. */
export const Example = ({ title, about, input, code, children }: Props) => (
  <section className="grid gap-x-12 gap-y-4 py-10 lg:grid-cols-[14rem_1fr]">
    <div>
      <Anchor as="h3" title={title} />
      <p className="mt-2 text-muted-foreground">{about}</p>
    </div>
    <div className="min-w-0">
      {/* A word is never broken: a very long one is cut off, not left to widen the page. */}
      <p className="mb-6 overflow-x-clip text-[clamp(1.75rem,5.5vw,4rem)] leading-tight">
        {children}
      </p>
      {input}
      {code}
    </div>
  </section>
);
