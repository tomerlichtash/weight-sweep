import type { Wave } from 'weight-sweep';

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

/** The same sweep twice, one without what holds the letters, each after its name. */
export const Steady = () => (
  <section className="grid items-center gap-x-12 gap-y-4 py-8 lg:grid-cols-[14rem_1fr]">
    <h2 className="text-2xl font-semibold">No layout shift</h2>
    <div className="grid gap-1 text-[clamp(1rem,5.2vw,1.5rem)] whitespace-nowrap">
      {[
        { mark: '❌', name: 'font-weight', className: 'loose' },
        { mark: '✅', name: 'weight-sweep', className: undefined },
      ].map(({ mark, name, className }) => (
        <p key={name}>
          <span className="mr-4 inline-block w-[9.5em] font-mono text-[0.6em] text-muted-foreground">
            <span aria-hidden className="mr-2">
              {mark}
            </span>
            {name}
          </span>
          <weight-sweep wave={fill} className={className}>
            {TEXT}
          </weight-sweep>
        </p>
      ))}
    </div>
  </section>
);
