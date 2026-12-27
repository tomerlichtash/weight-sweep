import { render as renderToString } from 'svelte/server';
import App from './App.svelte';

export const render = async () => (await renderToString(App)).body;
