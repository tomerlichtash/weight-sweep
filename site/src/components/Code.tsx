import { useState } from 'react';
import { snippets, WEIGHTS, type Framework, type Name } from 'virtual:snippets';
import { ChevronRight } from 'lucide-react';
import type { Range } from '@/components/Weights';
import { buttonVariants } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';

const FRAMEWORKS: Record<Framework, string> = {
  html: 'HTML',
  js: 'JavaScript',
  react: 'React',
  next: 'Next.js',
  vue: 'Vue',
  svelte: 'Svelte',
  angular: 'Angular',
  astro: 'Astro',
};

type Props = {
  name: Name;
  weights: Range;
  framework: Framework;
  onFramework: (framework: Framework) => void;
};

/** An example's code behind a toggle, with the frameworks beside it once it is open. */
export const Code = ({ name, weights, framework, onFramework }: Props) => {
  const [open, setOpen] = useState(false);
  return (
    <Tabs value={framework} onValueChange={onFramework}>
      <Collapsible open={open} onOpenChange={setOpen}>
        <div className="flex flex-wrap items-center gap-2">
          <CollapsibleTrigger className={cn(buttonVariants({ variant: 'outline' }), 'group')}>
            <ChevronRight className="transition-transform group-data-[panel-open]:rotate-90" />
            Code
          </CollapsibleTrigger>
          {open && (
            <TabsList className="max-w-full justify-start overflow-x-auto">
              {Object.entries(FRAMEWORKS).map(([value, label]) => (
                <TabsTrigger key={value} value={value} className="max-sm:px-1">
                  {label}
                </TabsTrigger>
              ))}
            </TabsList>
          )}
        </div>
        <CollapsibleContent className="pt-2">
          {(Object.keys(FRAMEWORKS) as Framework[]).map((value) => {
            const html = snippets[name][value]
              .replace(WEIGHTS[0], String(weights[0]))
              .replace(WEIGHTS[1], String(weights[1]));
            return (
              <TabsContent key={value} value={value}>
                <div className="code grid gap-2" dangerouslySetInnerHTML={{ __html: html }} />
              </TabsContent>
            );
          })}
        </CollapsibleContent>
      </Collapsible>
    </Tabs>
  );
};
