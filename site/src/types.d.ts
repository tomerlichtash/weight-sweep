import type { ClassAttributes, HTMLAttributes } from 'react';
import type { WeightSweepElement } from 'weight-sweep/element';

type Options = Partial<
  Pick<
    WeightSweepElement,
    'weights' | 'wave' | 'lens' | 'touch' | 'symbols' | 'progress' | 'paused' | 'idle'
  >
>;

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'weight-sweep': HTMLAttributes<WeightSweepElement> &
        ClassAttributes<WeightSweepElement> &
        Options;
    }
  }
}
