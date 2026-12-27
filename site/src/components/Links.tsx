import { GitHubLogo, NpmLogo } from '@/components/logos';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export const REPO = 'https://github.com/tomerlichtash/weight-sweep';
// A 404 until the package is on npm.
const NPM = 'https://www.npmjs.com/package/weight-sweep';

export const link = cn(buttonVariants({ variant: 'ghost', className: 'h-11 gap-2 text-base' }));

/** The package's places elsewhere. `label` styles their names. */
export const Links = ({ label }: { label?: string }) => (
  <>
    <a className={link} href={NPM}>
      <NpmLogo />
      <span className={label}>npm</span>
    </a>
    <a className={link} href={REPO}>
      <GitHubLogo />
      <span className={label}>GitHub</span>
    </a>
  </>
);
