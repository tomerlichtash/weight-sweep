'use client';

import dynamic from 'next/dynamic';

/** The same, never rendered on the server. */
export const ClientOnly = dynamic(() => import('./Demo').then((m) => m.Demo), { ssr: false });
