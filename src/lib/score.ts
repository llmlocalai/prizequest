import type { Contest, Level, Profile } from '../types';

// How much stronger or weaker than a typical serious entrant each skill level is taken to be.
const EDGE: Record<Level, number> = { 0: 0.15, 1: 0.5, 2: 1.5, 3: 4 };
const SKILL: Record<string, keyof Profile> = { film: 'video', research: 'writing', startup: 'writing', game: 'apps', hardware: 'hardware', ml: 'ml', apps: 'apps', security: 'security' };
export const skillOf = (c: Contest) => (SKILL[c.cat || 'apps'] || 'apps') as 'apps' | 'ml' | 'video' | 'writing' | 'security' | 'hardware';
// How far AI tools can carry the work, by field and by what the rules allow.
const LEVER: Record<string, number> = { apps: 0.9, ml: 0.7, research: 0.75, startup: 0.75, film: 0.8, game: 0.8, security: 0.45, hardware: 0.3 };
const ALLOW: Record<string, number> = { core: 1, yes: 0.95, say: 0.85, limit: 0.35, no: 0.05 };
const DAY = 864e5;

export type Entry = 'yes' | 'no' | 'ask';
export type Chance = 'good' | 'fair' | 'long' | 'none';
export interface Score {
  days: number; entry: Entry; block?: 'student' | 'place' | 'us' | 'fed' | 'age'; skill: Level; prizes: number; typical: number; top: number;
  time: number; odds: number; chance: Chance; solid: boolean; value: number; perHour: number; fit: number; rank: number;
}

export const daysLeft = (iso: string | undefined, now: number) => (iso ? (Date.parse(iso) - now) / DAY : Infinity);
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export function entry(c: Contest, p: Profile): { entry: Entry; block?: Score['block'] } {
  if (c.elig === 'student' && p.student !== 'yes') return { entry: 'no', block: 'student' };
  if (c.elig === 'fed' && p.fed !== 'yes') return { entry: 'no', block: 'fed' };
  if (c.fed === 'no' && p.fed === 'yes') return { entry: 'no', block: 'fed' };
  if (c.elig === 'us') { if (p.resident === 'no') return { entry: 'no', block: 'us' }; if (p.resident !== 'yes') return { entry: 'ask', block: 'us' }; }
  if (p.minor === 'yes' && !c.minors && !c.youth) return { entry: 'ask', block: 'age' };
  // A country rule can only be ruled out when the contest's region is known and differs from the person's.
  if (c.elig === 'local' || c.elig === 'inperson' || c.local) return !p.place || !c.region ? { entry: 'ask', block: 'place' } : c.region === p.place ? { entry: c.elig === 'student' || c.elig === 'inperson' ? 'yes' : 'ask' } : { entry: 'no', block: 'place' };
  if (c.elig === 'check') return { entry: 'ask', block: 'place' };
  return { entry: 'yes' };
}

export function score(c: Contest, p: Profile, now: number): Score {
  const days = daysLeft(c.due, now), work = daysLeft(c.submit || c.due, now), e = entry(c, p), skill = (p[skillOf(c)] as Level) ?? 1;
  const slots = c.kind === 'bounty' ? [] : c.slots || [], prizes = slots.reduce((s, x) => s + x[1], 0), top = slots.reduce((m, x) => Math.max(m, x[0]), 0);
  const each = slots.flatMap(([a, n]) => Array<number>(Math.min(n, 100)).fill(a)).sort((a, b) => a - b), typical = each[Math.floor((each.length - 1) / 2)] || 0;
  const wait = Math.max(0, (Date.parse(p.free) - now) / DAY || 0), have = clamp((work - wait) / 7, 0, 26) * p.hours, need = c.hours || 40;
  const time = work === Infinity ? 1 : clamp(have / need);
  const odds = prizes && c.field ? Math.min(0.4, (1 - Math.exp((-EDGE[skill] * prizes) / c.field)) * time * time) : 0;
  const chance: Chance = !odds ? 'none' : odds >= 0.1 ? 'good' : odds >= 0.02 ? 'fair' : 'long';
  // Odds are only as good as the count behind them: a real entrant count or a reasoned estimate, and a published prize split.
  const solid = !!odds && !c.split && c.basis !== 'guess';
  const value = odds * typical, perHour = value / need;
  const comfort = skill / 3, ai = c.rules?.ai ? (ALLOW[c.rules.ai] ?? 0.6) : c.topics.includes('coding') ? 0.3 : (LEVER[c.cat || ''] ?? 0.6);
  const start = clamp(0.8 - 0.5 * clamp((need - 10) / 140) - (days < 4 ? 0.35 : 0) + (days >= 7 && days <= 42 ? 0.1 : 0), 0.05);
  const fit = clamp(0.45 * comfort + 0.3 * start + 0.25 * ai) * (e.entry === 'no' ? 0.2 : e.entry === 'ask' ? 0.8 : 1);
  const money = clamp(Math.log1p(perHour * Math.sqrt(odds)) / Math.log1p(12)), w = p.money + p.learn + p.good || 1;
  const goals = (p.money * money + (p.learn * (c.learn || 0)) / 2 + (p.good * (c.good || 0)) / 2) / w;
  const trust = { proof: 1, read: 0.95, part: 0.85, conflict: 0.5, none: 0.55, list: 0.4 }[c.status];
  const rank = 100 * (0.45 * goals + 0.35 * fit + 0.2 * clamp(odds / 0.1)) * (prizes ? 0.3 + 0.7 * time : 0.7) * trust * (e.entry === 'no' ? 0.1 : e.entry === 'ask' ? 0.8 : 1);
  return { days, ...e, skill, prizes, typical, top, time, odds, chance, solid, value, perHour, fit, rank };
}
