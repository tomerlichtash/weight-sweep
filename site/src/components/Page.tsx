import { useEffect, type ReactNode } from 'react';
import { REPO } from '@/components/Links';
import { PauseToggle } from '@/components/PauseToggle';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Separator } from '@/components/ui/separator';

const link = 'underline underline-offset-4 hover:text-heavy';

type Props = {
  /** The way to the home page from this one. */
  home: string;
  /** What stands on top, before the buttons. */
  top?: ReactNode;
  children: ReactNode;
};

/** What every page has: the buttons for motion and theme on top, and the footer at the bottom. */
export const Page = ({ home, top, children }: Props) => {
  // The browser looks for the anchor of a shared link before there is anything on the page.
  useEffect(() => {
    // In braces: newer Chrome returns a promise here, and React would call it to clean up.
    document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, []);
  return (
    <div className="mx-auto flex min-h-dvh max-w-304 flex-col px-[clamp(1.25rem,5vw,4rem)]">
      <div className="flex items-center justify-end gap-2 pt-6">
        {top}
        <PauseToggle />
        <ThemeToggle />
      </div>
      {children}
      <Separator />
      <footer className="flex flex-wrap gap-x-8 gap-y-2 pt-8 pb-16 text-muted-foreground">
        <a className={link} href={`${home}docs/`}>
          Documentation
        </a>
        <a className={link} href={`${home}docs/#changelog`}>
          Changelog
        </a>
        <a className={link} href={`${REPO}/tree/main/examples`}>
          Framework examples
        </a>
        <span>MIT licence</span>
        <span className="sm:ml-auto">
          Made by{' '}
          <a className={link} href="https://tomerlichtash.com/en">
            Tomer Lichtash
          </a>
        </span>
      </footer>
    </div>
  );
};
