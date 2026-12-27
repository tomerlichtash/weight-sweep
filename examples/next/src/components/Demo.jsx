'use client';

import { useState } from 'react';
import { WeightSweep } from 'weight-sweep/react';

// Your own motion and pointer shape: how far a letter is from rest (0) to peak (1).
const wave = ({ index }, ms) => 0.5 + 0.5 * Math.sin(ms / 400 - index / 3);
const lens = (distance, reach) => (distance < reach / 2 ? 1 : 0);

export const Demo = () => {
  const [name, setName] = useState('Ada');
  const [shown, setShown] = useState(true);
  return (
    <>
      <WeightSweep as="h1" id="default">
        The weight moves, <a href="#">the line</a> stays
      </WeightSweep>
      <WeightSweep as="h2" id="pass" wave="pass">
        There and back again
      </WeightSweep>
      <WeightSweep as="h2" id="aura" lens="aura">
        A ring around the pointer
      </WeightSweep>
      <WeightSweep as="h2" id="own" wave={wave} lens={lens}>
        A wave and a lens of your own
      </WeightSweep>
      <label>
        Name <input id="name" value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <button id="toggle" onClick={() => setShown(!shown)}>
        Toggle
      </button>
      {shown && (
        <WeightSweep as="h2" id="live">
          Hello {name}!
        </WeightSweep>
      )}
    </>
  );
};
