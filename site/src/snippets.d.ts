declare module 'virtual:snippets' {
  type Framework = 'html' | 'react' | 'vue' | 'svelte' | 'angular';
  type Name = 'shuffled' | 'pass' | 'color' | 'ownWave' | 'peak' | 'aura' | 'touch' | 'ownLens';
  export const TEXT: string;
  export const snippets: Record<Name, Record<Framework, string>>;
}
