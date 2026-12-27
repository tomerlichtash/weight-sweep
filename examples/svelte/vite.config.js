import { svelte } from '@sveltejs/vite-plugin-svelte';
import { ssr } from '../ssr.js';

export default { plugins: [svelte(), ssr()] };
