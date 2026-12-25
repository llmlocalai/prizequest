import { inject } from '@vercel/analytics';

// Visits are counted only on the hosted site, never in the phone apps or in a page inside another one.
declare const __VISITS__: boolean;
export const VISITS = __VISITS__ && self === top;
export function countVisits() { if (VISITS) inject({ framework: 'preact', beforeSend: e => ({ ...e, url: e.url.replace(/[?#].*$/, '') }) }); }
