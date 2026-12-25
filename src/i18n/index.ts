import type { Contest, Pair } from '../types';
import { en, type Key, type Strings } from './en';

export const LANGS = { en: 'English', zh: '简体中文', es: 'Español', fr: 'Français', ar: 'العربية', hi: 'हिन्दी' } as const;
export type Lang = keyof typeof LANGS;
// Latin digits everywhere, so that amounts and dates match the official pages.
const LOCALE: Record<Lang, string> = { en: 'en-US', zh: 'zh-CN', es: 'es', fr: 'fr', ar: 'ar-u-nu-latn-ca-gregory', hi: 'hi-u-nu-latn' };
const packs: Partial<Record<Lang, Strings>> = { en };
let text: Record<string, string> = {};
let phrase: ((text: string) => string | undefined) | undefined, lang: Lang = 'en';

export const isLang = (x: unknown): x is Lang => typeof x === 'string' && x in LANGS;
export const detect = (list: readonly string[] = navigator.languages || [navigator.language]): Lang => { for (const l of list) { const k = l.slice(0, 2).toLowerCase(); if (isLang(k)) return k; } return 'en'; };
export const current = () => lang;
export const rtl = (l: Lang = lang) => l === 'ar';

export async function use(l: Lang) {
  if (!packs[l]) packs[l] = (await ({ zh: () => import('./zh'), es: () => import('./es'), fr: () => import('./fr'), ar: () => import('./ar'), hi: () => import('./hi') } as Record<string, () => Promise<{ default: Strings }>>)[l]()).default;
  if (l === 'en' || l === 'zh') phrase = undefined; else { const m = await import('./phrases'); phrase = x => m.phrase(x, l); }
  if (l !== lang) text = {};
  lang = l;
  document.documentElement.lang = l === 'zh' ? 'zh-CN' : l;
  document.documentElement.dir = rtl(l) ? 'rtl' : 'ltr';
}
export const setText = (l: Lang, x: Record<string, string>) => { if (l === lang) text = x; };
export function t(k: Key, v?: Record<string, string | number>): string { const s = packs[lang]?.[k] ?? en[k]; return v ? s.replace(/\{(\w+)\}/g, (m, x) => (x in v ? String(v[x]) : m)) : s; }

// Text that came from a contest. `own` is false when it stays in English inside another language.
export function say(p: readonly (string | undefined)[] | undefined): { text: string; own: boolean } {
  const e = p?.[0] || '';
  if (lang === 'en' || !e) return { text: e, own: true };
  if (lang === 'zh') return { text: p?.[1] || e, own: !!p?.[1] || !/[a-z]{4}/i.test(e) };
  const x = text[e] || phrase?.(e);
  return { text: x || e, own: !!x || !/[a-z]{4}/i.test(e) };
}
export const title = (c: { title: Pair }) => say(c.title).text;

const loc = () => LOCALE[lang];
export const num = (n: number) => n.toLocaleString(loc());
export const usd = (n: number, cents = false) => new Intl.NumberFormat(loc(), { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol', maximumFractionDigits: cents ? 2 : 0, minimumFractionDigits: cents ? 2 : 0 }).format(n);
export const pct = (n: number) => { const f = (x: number, d: number) => new Intl.NumberFormat(loc(), { style: 'percent', maximumFractionDigits: d }).format(x); return n > 0 && n < 0.001 ? `\u2066<\u2069${f(0.001, 1)}` : f(n, n < 0.1 ? 1 : 0); };
export const unit = (n: number, u: 'day' | 'hour') => new Intl.NumberFormat(loc(), { style: 'unit', unit: u, unitDisplay: 'long' }).format(n);
export const date = (d: string | number) => new Date(typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) ? d + 'T12:00' : d).toLocaleDateString(loc(), { year: 'numeric', month: 'short', day: 'numeric' });
export const when = (d: string | number) => new Date(d).toLocaleString(loc(), { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' });
export const listed = (a: string[]) => new Intl.ListFormat(loc(), { type: 'conjunction' }).format(a);
export const compare = (a: Contest, b: Contest) => title(a).localeCompare(title(b), loc());
