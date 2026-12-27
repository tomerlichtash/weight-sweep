import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const COMMANDS = {
  npm: 'npm install weight-sweep',
  pnpm: 'pnpm add weight-sweep',
  yarn: 'yarn add weight-sweep',
};
type Manager = keyof typeof COMMANDS;

export const Install = () => {
  const command = useRef<HTMLInputElement>(null);
  const [manager, setManager] = useState<Manager>('npm');
  const [label, setLabel] = useState('Copy');

  useEffect(() => {
    if (label === 'Copy') return;
    const back = setTimeout(() => setLabel('Copy'), 2000);
    return () => clearTimeout(back);
  }, [label]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(command.current!.value);
      setLabel('Copied');
    } catch {
      // No permission: leave it selected, ready for the keyboard.
      command.current!.select();
      setLabel('Selected');
    }
  };

  const choose = (next: Manager) => {
    setManager(next);
    setLabel('Copy');
  };

  return (
    <Tabs value={manager} onValueChange={choose} className="mx-auto mt-8 max-w-96">
      <TabsList aria-label="Package manager" className="mx-auto">
        {Object.keys(COMMANDS).map((name) => (
          <TabsTrigger key={name} value={name} className="px-3">
            {name}
          </TabsTrigger>
        ))}
      </TabsList>
      <TabsContent value={manager}>
        <InputGroup className="h-12 bg-card">
          <InputGroupInput
            ref={command}
            className="px-4 font-mono"
            value={COMMANDS[manager]}
            aria-label="Install command"
            readOnly
          />
          <InputGroupAddon align="inline-end">
            <InputGroupButton size="icon-sm" title="Copy" onClick={copy}>
              {label === 'Copied' ? <Check className="text-heavy" /> : <Copy />}
              <span className="sr-only" aria-live="polite">
                {label}
              </span>
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      </TabsContent>
    </Tabs>
  );
};
