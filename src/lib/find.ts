import type { Contest, Data, Profile } from '../types';
import { compare } from '../i18n';
import { score, type Score } from './score';
import type { Sort, View } from './store';

export interface Item { c: Contest; s: Score }
const inf = (n: number | undefined, d = Infinity) => (n == null ? d : n);
const sub = (a: number, b: number) => (a === b ? 0 : a - b);
export const ORDER: Record<Sort, (a: Item, b: Item) => number> = {
  best: (a, b) => b.s.rank - a.s.rank, fit: (a, b) => b.s.fit - a.s.fit, win: (a, b) => b.s.odds - a.s.odds, few: (a, b) => sub(inf(a.c.reg), inf(b.c.reg)) || sub(inf(a.c.field), inf(b.c.field)),
  prize: (a, b) => inf(b.c.usd, 0) - inf(a.c.usd, 0) || inf(b.c.most, 0) - inf(a.c.most, 0), soon: (a, b) => sub(a.s.days, b.s.days), value: (a, b) => b.s.value - a.s.value, quick: (a, b) => sub(inf(a.c.hours), inf(b.c.hours)),
  new: (a, b) => (b.c.added || '').localeCompare(a.c.added || ''), later: (a, b) => sub(b.s.days === Infinity ? -1 : b.s.days, a.s.days === Infinity ? -1 : a.s.days), crowd: (a, b) => inf(b.c.reg, 0) - inf(a.c.reg, 0), name: (a, b) => compare(a.c, b.c),
};
// With a second sort, near ties on the first one are grouped so that the second has something to order.
const log = (n: number) => (n > 0 ? Math.floor(Math.log10(n) * 2) : -9);
const STEP: Record<Sort, (x: Item) => number> = {
  best: x => -Math.floor(x.s.rank / 8), fit: x => -Math.floor(x.s.fit * 10), win: x => ({ good: 0, fair: 1, long: 2, none: 3 })[x.s.chance], few: x => { const n = inf(x.c.reg); return n < 10 ? 0 : n < 50 ? 1 : n < 200 ? 2 : n < 1000 ? 3 : n < Infinity ? 4 : 5; },
  prize: x => -log(x.c.usd || x.c.most || 0), soon: x => (x.s.days === Infinity ? 999 : Math.floor(x.s.days / 7)), value: x => -log(x.s.value), quick: x => Math.floor(inf(x.c.hours, 999) / 20), new: x => (x.c.added ? -Date.parse(x.c.added) : 0), later: x => (x.s.days === Infinity ? 0 : -Math.floor(x.s.days / 30)), crowd: x => -log(x.c.reg || 0), name: () => 0,
};
export const sorter = (one: Sort, two: Sort | '') => (a: Item, b: Item) => (two && two !== one ? STEP[one](a) - STEP[one](b) || ORDER[two](a, b) : 0) || ORDER[one](a, b) || b.s.rank - a.s.rank || (a.c.id < b.c.id ? -1 : 1);

export const norm = (s: string) => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
const texts = new WeakMap<Contest, string>();
export function text(c: Contest) { let x = texts.get(c); if (x === undefined) { x = norm([...c.title, ...(c.org || []), c.on, ...(c.sum || []), ...c.topics, c.region, ...(c.who || []), ...(c.restrict || []), c.facts?.do?.[0], c.prize?.[0]].filter(Boolean).join(' ')); texts.set(c, x); } return x; }

const range = (v: string, n: number) => { const [a, b] = v.split('-').map(Number); return n !== Infinity && n >= a && (!b || n < b); };
export function matches({ c, s }: Item, v: View): boolean {
  return (!v.topic || c.topics.includes(v.topic)) && (!v.region || (v.region === 'none' ? !c.region : c.region === v.region)) && (!v.on || c.on === v.on) && (!v.status || c.status === v.status)
    && (v.type === 'bounty' ? c.kind === 'bounty' : c.kind !== 'bounty' && (!v.type || (v.type === 'practice' ? c.kind === 'practice' : v.type === 'cash' ? !!c.usd && c.kind === 'contest' : !c.usd && c.kind === 'contest')))
    && (!v.prize || inf(c.usd, 0) >= +v.prize) && (!v.due || (v.due === 'none' ? s.days === Infinity : range(v.due, s.days))) && (!v.who || c.elig === v.who) && (!v.hours || inf(c.hours) <= +v.hours) && (!v.few || inf(c.reg) <= +v.few) && (!v.enter || s.entry !== 'no');
}
export function rate(d: Data, p: Profile, now: number): Item[] { return [...d.contests, ...d.bounties].map(c => ({ c, s: score(c, p, now) })).filter(x => x.s.days > 0); }
export function search(all: Item[], v: View, hidden: Record<string, 1>): Item[] {
  const words = norm(v.q).split(/\s+/).filter(Boolean);
  return all.filter(x => !hidden[x.c.id] && matches(x, v) && words.every(w => text(x.c).includes(w))).sort(sorter(v.sort, v.then));
}
