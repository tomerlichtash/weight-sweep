import { useEffect, useRef, useState } from 'react';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group';

export const Install = () => {
  const command = useRef<HTMLInputElement>(null);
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

  return (
    <InputGroup className="mx-auto mt-8 h-12 max-w-96 bg-card">
      <InputGroupInput
        ref={command}
        className="px-4 font-mono"
        value="npm install weight-sweep"
        aria-label="Install command"
        readOnly
      />
      <InputGroupAddon align="inline-end">
        <InputGroupButton size="sm" className="min-w-20" onClick={copy} aria-live="polite">
          {label}
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  );
};
