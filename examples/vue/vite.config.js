import vue from '@vitejs/plugin-vue';
import { ssr } from '../ssr.js';

export default { plugins: [vue(), ssr()] };
