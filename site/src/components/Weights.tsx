import { useState } from 'react';
import { Slider } from '@/components/ui/slider';

export type Range = [rest: number, peak: number];

type Props = { value: Range; onChange: (weights: Range) => void };

const NAMES = ['At rest', 'At the peak'];

/** The two weights on one slider. The text follows when it is let go: new weights are measured
 *  first, and the wave starts over. */
export const Weights = ({ value, onChange }: Props) => {
  const [dragged, setDragged] = useState(value);
  return (
    <div className="mb-3 max-w-152">
      <p className="mb-3 flex justify-between tabular-nums">
        {NAMES.map((name, i) => (
          <span key={name}>
            {name} <strong className="font-semibold">{dragged[i]}</strong>
          </span>
        ))}
      </p>
      <Slider
        className="py-3"
        min={100}
        max={900}
        step={50}
        minStepsBetweenValues={1}
        value={dragged}
        onValueChange={(weights) => setDragged(weights as Range)}
        onValueCommitted={(weights) => onChange(weights as Range)}
        getAriaLabel={(i) => `Weight ${NAMES[i].toLowerCase()}`}
      />
    </div>
  );
};
