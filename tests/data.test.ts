import { readFileSync, existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
const d = new URL('../public/data/', import.meta.url), read = (n: string) => JSON.parse(readFileSync(new URL(n + '.json', d), 'utf8'));
describe.runIf(existsSync(new URL('meta.json', d)))('shipped data', () => {
  const all = ['contests', 'bounties', 'youth', 'team'].flatMap(k => read(k)), meta = read('meta');
  it('matches its own counts', () => { expect(read('contests')).toHaveLength(meta.contests); expect(read('bounties')).toHaveLength(meta.bounties); });
  it('has a link, a title and an address-safe id everywhere', () => { for (const c of all) { expect(c.url, c.id).toMatch(/^https?:\/\//); expect(c.title[0], c.id).toBeTruthy(); expect(c.id).toMatch(/^[\w.-]+$/); } });
  it('confirms only what carries proof', () => { for (const c of all.filter(x => x.status === 'proof')) { expect(c.readOn, c.id).toBeTruthy(); expect(c.src?.length, c.id).toBeGreaterThan(0); for (const k of ['due', 'prize', 'who', 'do']) { expect(c.facts[k]?.[0], `${c.id} ${k}`).toBeTruthy(); if (!c.live) expect(c.facts[k][2], `${c.id} ${k} quote`).toBeTruthy(); } } });
  it('holds nothing personal', async () => { const { PERSONAL, PRIVATE } = await import('../pipeline/export.mjs' as string); expect(JSON.stringify(all)).not.toMatch(PERSONAL); expect(JSON.stringify(all)).not.toMatch(PRIVATE); });
  it('has Chinese for every title or a title that needs none', () => { const miss = all.filter(c => c.sum && !c.sum[1] && /[a-z]{4}/i.test(c.sum[0])); expect(miss.map(c => c.id)).toEqual([]); });
});
it('keeps a reader\'s proof only while the fact is unchanged, and never invents a duration', async () => {
  const L: any[] = JSON.parse(readFileSync(new URL('../pipeline/evidence.json', import.meta.url), 'utf8')), have = new Map<string, any>(read('contests').map((c: any) => [c.id, c]));
  for (const r of L) { expect(Object.keys(r.quote)).toEqual(Object.keys(r.when)); const c = have.get(r.id); if (c && Object.entries(r.when).every(([k, t]) => c.facts[k]?.[0] === t)) for (const k of Object.keys(r.quote)) expect(c.facts[k][2], `${r.id} ${k}`).toBeTruthy(); }
  for (const c of have.values()) expect(c.sum?.join(' ') || '', c.id).not.toMatch(/\b0 hours|时长 0 小时/);
});
it('ends a cut description at its last whole sentence', async () => {
  const { whole } = await import('../pipeline/export.mjs' as string), full = 'Build an app. '.repeat(12).trim();
  expect(whole(full + ' Cash aw')).toBe(full); expect(whole(full)).toBe(full); expect(whole('Themes: Fintech')).toBe('Themes: Fintech');
});
it('translates patterned descriptions by rule in every language', async () => {
  const { made } = await import('../pipeline/shapes.mjs' as string), { wrong } = await import('../pipeline/text.mjs' as string);
  for (const l of ['es', 'fr', 'ar', 'hi']) for (const e of ['Themes: Low/No Code, Serverless.', 'Capture-the-flag security contest, jeopardy style, 24 hours.', 'Official Major League Hacking (2027 Season) hackathon · Pune, IN (In-Person).', 'Devfolio builder hackathon (Online) · tracks: AI, HealthTech.']) { expect(made(l, e), `${l} ${e}`).toBeTruthy(); expect(wrong(l, e, made(l, e))).toBe(''); }
  expect(made('es', 'Themes: Something New.')).toBeUndefined();
});
