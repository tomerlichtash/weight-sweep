import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';

const COMMANDS = { npm: 'install', pnpm: 'add', yarn: 'add' };
type Manager = keyof typeof COMMANDS;

/** The command to install with. Its first word is a menu of package managers. */
export const Install = () => {
  const whole = useRef<HTMLSpanElement>(null);
  const [manager, setManager] = useState<Manager>('npm');
  const [label, setLabel] = useState('Copy');
  const rest = `${COMMANDS[manager]} weight-sweep`;

  useEffect(() => {
    if (label === 'Copy') return;
    const back = setTimeout(() => setLabel('Copy'), 2000);
    return () => clearTimeout(back);
  }, [label]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${manager} ${rest}`);
      setLabel('Copied');
    } catch {
      // No permission: leave it selected, ready for the keyboard.
      getSelection()?.selectAllChildren(whole.current!);
      setLabel('Selected');
    }
  };

  return (
    <div className="relative flex h-11 items-center rounded-lg border bg-card pr-1 font-mono text-sm">
      <div className="relative h-full">
        <select
          aria-label="Package manager"
          value={manager}
          onChange={(e) => {
            setManager(e.target.value as Manager);
            setLabel('Copy');
          }}
          className="h-full cursor-pointer appearance-none rounded-l-lg bg-transparent pr-7 pl-4 font-semibold hover:text-heavy"
        >
          {Object.keys(COMMANDS).map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        <ChevronDown
          aria-hidden
          className="pointer-events-none absolute inset-y-0 right-2 my-auto size-4 text-muted-foreground"
        />
      </div>
      <span aria-hidden className="w-[21.5ch] text-left">
        {rest}
      </span>
      <span ref={whole} className="sr-only">
        {manager} {rest}
      </span>
      <Button variant="ghost" size="icon-sm" title="Copy" onClick={copy}>
        {label === 'Copied' ? <Check className="text-heavy" /> : <Copy />}
        <span className="sr-only" aria-live="polite">
          {label}
        </span>
      </Button>
    </div>
  );
};
