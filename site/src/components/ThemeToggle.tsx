import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';

type Theme = 'light' | 'dark';

const page = document.documentElement;
const system = matchMedia('(prefers-color-scheme: dark)');

/** Light or dark. Follows the system until one is chosen, then keeps the choice. The script in
 *  index.html sets the first one, before anything is painted. */
export const ThemeToggle = () => {
  const [theme, setTheme] = useState(page.dataset.theme as Theme);
  const show = (next: Theme) => {
    page.dataset.theme = next;
    setTheme(next);
  };
  useEffect(() => {
    const follow = () => {
      if (!localStorage.getItem('theme')) show(system.matches ? 'dark' : 'light');
    };
    system.addEventListener('change', follow);
    return () => system.removeEventListener('change', follow);
  }, []);
  const other = theme === 'dark' ? 'light' : 'dark';
  const Icon = theme === 'dark' ? Sun : Moon;
  return (
    <Button
      variant="ghost"
      className="size-11 sm:-mr-2.5"
      aria-label={`Switch to ${other} theme`}
      onClick={() => {
        show(other);
        localStorage.setItem('theme', other);
      }}
    >
      <Icon className="size-6" />
    </Button>
  );
};
