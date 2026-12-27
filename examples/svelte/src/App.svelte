<script>
  import { swept } from 'weight-sweep/svelte';

  let name = $state('Ada');
  let shown = $state(true);
  // Your own motion and pointer shape: how far a letter is from rest (0) to peak (1).
  const wave = ({ index }, ms) => 0.5 + 0.5 * Math.sin(ms / 400 - index / 3);
  const lens = (distance, reach) => (distance < reach / 2 ? 1 : 0);
</script>

<h1 id="default" {@attach swept()}>The weight moves, <a href="#top">the line</a> stays</h1>
<h2 id="pass" {@attach swept({ wave: 'pass' })}>There and back again</h2>
<h2 id="aura" {@attach swept({ lens: 'aura' })}>A ring around the pointer</h2>
<h2 id="own" {@attach swept({ wave, lens })}>A wave and a lens of your own</h2>
<label>Name <input id="name" bind:value={name} /></label>
<button id="toggle" onclick={() => (shown = !shown)}>Toggle</button>
{#if shown}
  <h2 id="live" {@attach swept()}>Hello {name}!</h2>
{/if}
