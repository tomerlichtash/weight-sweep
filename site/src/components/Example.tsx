import type { ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

type Props = {
  title: string;
  about: string;
  input?: ReactNode;
  code: ReactNode;
  children: ReactNode;
};

/** A label, the live text, where to change it if this is the place, and its code behind a toggle. */
export const Example = ({ title, about, input, code, children }: Props) => (
  <section className="grid gap-x-12 gap-y-4 py-10 lg:grid-cols-[14rem_1fr]">
    <div>
      <h3 className="font-semibold">{title}</h3>
      <p className="mt-2 text-muted-foreground">{about}</p>
    </div>
    <div className="min-w-0">
      {/* A word is never broken: a very long one is cut off, not left to widen the page. */}
      <p className="mb-6 overflow-x-clip text-[clamp(1.75rem,5.5vw,4rem)] leading-tight">
        {children}
      </p>
      {input}
      <Collapsible>
        <CollapsibleTrigger
          className={cn(
            buttonVariants({
              variant: 'ghost',
              className: 'group -ml-2.5 text-muted-foreground',
            }),
          )}
        >
          <ChevronRight className="transition-transform group-data-[panel-open]:rotate-90" />
          Code
        </CollapsibleTrigger>
        <CollapsibleContent>{code}</CollapsibleContent>
      </Collapsible>
    </div>
  </section>
);
