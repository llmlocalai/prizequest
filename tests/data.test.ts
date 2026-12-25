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
