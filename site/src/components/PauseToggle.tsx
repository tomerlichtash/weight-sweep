import { useEffect, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';

/** Stops every wave on the page. Motion that starts by itself and goes on needs a way to stop it.
 *  Not there when the system asks for less motion: no wave runs then. */
export const PauseToggle = () => {
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    document
      .querySelectorAll('weight-sweep:not([idle])')
      .forEach((text) => text.toggleAttribute('paused', paused));
  }, [paused]);
  const Icon = paused ? Play : Pause;
  return (
    <Button
      variant="ghost"
      className="size-11 motion-reduce:hidden"
      aria-label={paused ? 'Play the motion' : 'Pause the motion'}
      onClick={() => setPaused(!paused)}
    >
      <Icon className="size-6" />
    </Button>
  );
};
