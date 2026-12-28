import type { Wave } from 'weight-sweep';
import { Anchor } from '@/components/Anchor';

const TEXT = 'The quick brown fox';

const CYCLE = 4400;
/** How much of the text is on its way at once. */
const EDGE = 0.4;
const smooth = (t: number) => {
  const c = Math.min(Math.max(t, 0), 1);
  return c * c * (3 - 2 * c);
};
/** Fills the text from its start to its end, then empties it the same way. */
const fill: Wave = ({ index, count }, ms) => {
  const passed = (from: number) =>
    smooth(((((ms % CYCLE) / CYCLE - from) / 0.5) * (1 + EDGE) - index / count) / EDGE);
  return passed(0) - passed(0.5);
};

/** The same sweep twice, one without what holds the letters. The name after each is pushed around
 *  by the first and stands still after the second. */
export const Steady = () => (
  <section className="grid items-center gap-x-12 gap-y-4 py-8 lg:grid-cols-[14rem_1fr]">
    <Anchor as="h2" title="No layout shift" className="text-2xl" />
    <div className="grid gap-1 text-[clamp(1rem,5.2vw,1.5rem)] whitespace-nowrap">
      {[
        { mark: '❌', name: 'font-weight', className: 'loose' },
        { mark: '✅', name: 'weight-sweep', className: undefined },
      ].map(({ mark, name, className }) => (
        <p key={name}>
          <span aria-hidden className="mr-3 text-base">
            {mark}
          </span>
          <weight-sweep wave={fill} className={className}>
            {TEXT}
          </weight-sweep>
          <span className="ml-3 font-mono text-[0.6em] text-muted-foreground">{name}</span>
        </p>
      ))}
    </div>
  </section>
);
