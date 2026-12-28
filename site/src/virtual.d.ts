declare module 'virtual:snippets' {
  type Framework = 'html' | 'js' | 'react' | 'next' | 'vue' | 'svelte' | 'angular' | 'astro';
  type Name =
    | 'shuffled'
    | 'pass'
    | 'ripple'
    | 'swell'
    | 'breathe'
    | 'color'
    | 'weights'
    | 'symbols'
    | 'ownWave'
    | 'peak'
    | 'aura'
    | 'touch'
    | 'ownLens';
  export const TEXT: string;
  export const SYMBOLS: string;
  export const WEIGHTS: [rest: string, peak: string];
  export const snippets: Record<Name, Record<Framework, string>>;
}

declare module 'virtual:docs' {
  export const html: string;
  export const titles: { id: string; text: string; depth: number }[];
}
