import type { Contest, Data, Meta } from '../types';

const PARTS = ['contests', 'bounties', 'youth', 'team'] as const;
// Phones carry a copy of the data and fetch a newer one from this address when it is set at build time.
const LIVE = (import.meta.env.VITE_DATA_URL || '').replace(/\/?$/, '/');
const LOCAL = new URL('./data/', document.baseURI).href;
const DB = 'prize-watch-data';

const idb = () => new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore('d'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
async function stored(): Promise<Data | null> {
  try { const db = await idb(); return await new Promise(ok => { const r = db.transaction('d').objectStore('d').get('latest'); r.onsuccess = () => ok(valid(r.result) ? r.result : null); r.onerror = () => ok(null); }); } catch { return null; }
}
async function keep(d: Data) { try { const db = await idb(); db.transaction('d', 'readwrite').objectStore('d').put(d, 'latest'); } catch { /* storage is a convenience here */ } }

export const good = (c: unknown): c is Contest => { const x = c as Contest; return !!x && typeof x.id === 'string' && Array.isArray(x.title) && typeof x.title[0] === 'string' && Array.isArray(x.topics) && typeof x.status === 'string' && /^https?:\/\//.test(x.url); };
export function valid(d: unknown): d is Data { const x = d as Data; return !!x?.meta && x.meta.schema === 1 && PARTS.every(k => Array.isArray(x[k])) && x.contests.length > 0; }

async function json(url: string, signal?: AbortSignal) { const r = await fetch(url, { signal }); if (!r.ok) throw new Error(`${r.status} ${url}`); return r.json(); }
async function pull(base: string): Promise<Data> {
  const signal = AbortSignal.timeout(30000), meta: Meta = await json(base + 'meta.json', signal);
  if (meta.schema !== 1) throw new Error('This copy of the app is too old for the data');
  const parts = await Promise.all(PARTS.map(k => json(`${base}${k}.json?v=${encodeURIComponent(meta.exported)}`, signal)));
  const d = Object.fromEntries(PARTS.map((k, i) => [k, (Array.isArray(parts[i]) ? parts[i] : []).filter(good)]));
  const out = { meta, ...d } as Data;
  // A half-finished publish must not replace a good copy.
  if (!valid(out) || out.contests.length < meta.contests * 0.95) throw new Error('Incomplete data');
  return out;
}
// Translated descriptions come as one file for each language. Without it the text stays in English.
export async function words(l: string): Promise<Record<string, string>> {
  if (l === 'en' || l === 'zh') return {};
  for (const base of LIVE === '/' ? [LOCAL] : [LIVE, LOCAL]) { try { const x = await json(`${base}text-${l}.json`, AbortSignal.timeout(15000)); if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).filter((e): e is [string, string] => typeof e[1] === 'string')); } catch { /* next */ } }
  return {};
}
const newer = (a: Data | null, b: Data | null) => (!a ? b : !b ? a : Date.parse(a.meta.exported) >= Date.parse(b.meta.exported) ? a : b);

// First the best copy already on the device, then the live one.
export async function load(show: (d: Data) => void): Promise<{ offline: boolean }> {
  let best = newer(await pull(LOCAL).catch(() => null), await stored());
  if (best) show(best);
  if (LIVE === '/') { if (!best) throw new Error('No data'); void keep(best); return { offline: !navigator.onLine }; }
  try { const live = await pull(LIVE); const n = newer(live, best)!; if (n !== best) { best = n; show(n); } void keep(n); return { offline: false }; }
  catch (e) { if (!best) throw e; return { offline: true }; }
}
