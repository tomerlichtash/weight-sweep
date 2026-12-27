import react from '@vitejs/plugin-react';
import { ssr } from '../ssr.js';

export default { plugins: [react(), ssr()] };
