import { useRef } from 'react';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from '@/components/ui/input-group';

type Props = { value: string; placeholder: string; onChange: (text: string) => void };

export const OwnText = ({ value, placeholder, onChange }: Props) => {
  const input = useRef<HTMLTextAreaElement>(null);
  const clear = () => {
    onChange('');
    input.current!.focus();
  };
  return (
    <div className="mb-3 max-w-152">
      <label htmlFor="own-text" className="mb-2 block font-semibold">
        Your text, in every example
      </label>
      <InputGroup className="bg-card">
        <InputGroupTextarea
          ref={input}
          id="own-text"
          className="px-4 pt-3 text-base md:text-base"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          rows={2}
          maxLength={200}
        />
        {value && (
          <InputGroupAddon align="block-end" className="justify-end">
            <InputGroupButton size="sm" className="min-w-16" onClick={clear}>
              Clear
            </InputGroupButton>
          </InputGroupAddon>
        )}
      </InputGroup>
    </div>
  );
};
