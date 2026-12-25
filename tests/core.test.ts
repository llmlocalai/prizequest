import { beforeAll, describe, expect, it } from 'vitest';
import type { Contest } from '../src/types';
const mem: Record<string, string> = {};
Object.assign(globalThis, { localStorage: { getItem: (k: string) => mem[k] ?? null, setItem: (k: string, v: string) => { mem[k] = v; } }, addEventListener: () => {}, document: { documentElement: { dataset: {} }, baseURI: 'http://x/' } });
const now = Date.parse('2026-12-25T12:00:00Z'), day = 864e5, iso = (n: number) => new Date(now + n * day).toISOString();
const base: Contest = { id: 'X-1', title: ['Test contest', '测试比赛'], on: 'Devpost', url: 'https://example.com', kind: 'contest', topics: ['ai'], cat: 'apps', due: iso(20), dueKind: 'Submit', hours: 20, field: 100, basis: 'teams', usd: 3000, slots: [[1500, 1], [1000, 1], [500, 1]], elig: 'open', status: 'proof', facts: { due: ['Jan 14', '1 月 14 日', 'due Jan 14'], who: ['Anyone'], do: ['A video'], prize: ['$3,000'] } };
let S: typeof import('../src/lib/score'), F: typeof import('../src/lib/find'), T: typeof import('../src/lib/store'), P: typeof import('../src/lib/plan'), I: typeof import('../src/i18n'), C: typeof import('../src/lib/ics'), N: typeof import('../src/lib/native'), G: any;
beforeAll(async () => { [S, F, T, P, I, C, N] = await Promise.all([import('../src/lib/score'), import('../src/lib/find'), import('../src/lib/store'), import('../src/lib/plan'), import('../src/i18n'), import('../src/lib/ics'), import('../src/lib/native')]); G = await import('../pipeline/gate.mjs' as string); });

describe('accuracy gate, one case per mistake that was found before', () => {
  const q = (x: string, quote = 'q'): [string, string, string] => [x, '', quote];
  const ok = { kind: 'contest', raw: 'ok', readOn: '2026-12-25', src: ['https://org.example/rules'], elig: 'open', due: iso(20), facts: { due: q('Jan 14'), prize: q('$1'), who: q('Anyone'), do: q('A video') } };
  const run = (o: object) => G.gate({ ...ok, ...o }, now);
  it('confirms only complete, quoted, fresh facts', () => { expect(run({})).toEqual({ status: 'proof', flags: [] }); });
  it('does not confirm a fact without its quote', () => { expect(run({ facts: { ...ok.facts, prize: ['$1', ''] } })).toEqual({ status: 'read', flags: ['noquote'] }); });
  it('does not trust a platform setting as the entry rule', () => { expect(run({ live: 1, facts: { ...ok.facts, who: ['Anyone, students and professionals', ''] } })).toMatchObject({ status: 'read', flags: ['platform'] }); });
  it('spots a prize limited to residents', () => { expect(run({ facts: { ...ok.facts, prize: q('$1', 'Monetary prizes are limited to participants residing in Saudi Arabia') } }).flags).toContain('limits'); });
  it('spots student verification', () => { expect(run({ facts: { ...ok.facts, do: q('Site', 'Complete your student status verification') } }).flags).toContain('limits'); });
  it('does not count a listing site as a source', () => { expect(run({ src: ['https://www.hackathonradar.com/x'] })).toMatchObject({ status: 'read', flags: ['nosource'] }); });
  it('expires old reads', () => { expect(run({ readOn: '2026-09-28' })).toMatchObject({ status: 'read', flags: ['stale'] }); });
  it('asks for a recheck close to the deadline', () => { expect(run({ readOn: '2026-12-21', due: iso(3) }).flags).toEqual(['recheck']); });
  it('keeps unread and conflicting ones apart', () => { expect(run({ raw: 'no' }).status).toBe('none'); expect(run({ raw: 'conflict' }).status).toBe('conflict'); });
});

describe('score', () => {
  const p = () => T.PROFILE;
  it('rises with skill and falls with crowd', () => { const a = S.score(base, { ...p(), apps: 1 }, now).odds, b = S.score(base, { ...p(), apps: 3 }, now).odds, c = S.score({ ...base, field: 1000 }, { ...p(), apps: 3 }, now).odds; expect(b).toBeGreaterThan(a); expect(c).toBeLessThan(b); });
  it('gives no odds without a published prize or for bounties', () => { expect(S.score({ ...base, slots: [] }, p(), now).odds).toBe(0); expect(S.score({ ...base, kind: 'bounty' }, p(), now).odds).toBe(0); });
  it('never exceeds 40% and never goes negative after the deadline', () => { expect(S.score({ ...base, field: 1, slots: [[1, 500]] }, { ...p(), apps: 3 }, now).odds).toBeLessThanOrEqual(0.4); expect(S.score({ ...base, due: iso(-1) }, p(), now).odds).toBe(0); });
  it('marks a guess as a guess', () => { expect(S.score({ ...base, basis: 'guess' }, p(), now).solid).toBe(false); expect(S.score({ ...base, split: 1 }, p(), now).solid).toBe(false); expect(S.score(base, p(), now).solid).toBe(true); });
  it.each([[{ elig: 'student' }, { student: 'no' }, 'no'], [{ elig: 'student' }, { student: 'yes' }, 'yes'], [{ elig: 'us' }, { resident: 'unsure' }, 'ask'], [{ elig: 'us' }, { resident: 'no' }, 'no'], [{ fed: 'no' }, { fed: 'yes' }, 'no'], [{ elig: 'local', region: 'india' }, { place: 'us' }, 'no'], [{ elig: 'local', region: 'india' }, { place: '' }, 'ask'], [{ elig: 'local', region: 'india' }, { place: 'india' }, 'ask'], [{}, { minor: 'yes' }, 'ask'], [{ minors: 1 }, { minor: 'yes' }, 'yes']])('entry %j for %j is %s', (c, q, want) => { expect(S.score({ ...base, ...c } as Contest, { ...p(), ...q } as never, now).entry).toBe(want); });
});

describe('find', () => {
  const mk = (id: string, o: Partial<Contest>) => ({ c: { ...base, id, ...o }, s: S.score({ ...base, id, ...o }, T.PROFILE, now) });
  it('orders and filters', () => { const L = [mk('a', { due: iso(9), usd: 10 }), mk('b', { due: iso(3), usd: 5e4 }), mk('c', { due: undefined, dueKind: 'Always open', kind: 'bounty' })]; expect(F.search(L, { ...T.VIEW, sort: 'soon' }, {}).map(x => x.c.id)).toEqual(['b', 'a']); expect(F.search(L, { ...T.VIEW, prize: '50000' }, {}).map(x => x.c.id)).toEqual(['b']); expect(F.search(L, { ...T.VIEW, type: 'bounty' }, {}).map(x => x.c.id)).toEqual(['c']); expect(F.search(L, T.VIEW, { a: 1 }).map(x => x.c.id)).toEqual(['b']); });
  it('searches both languages and ignores accents', () => { const L = [mk('a', { title: ['Café jam', '咖啡'] })]; expect(F.search(L, { ...T.VIEW, q: 'cafe' }, {})).toHaveLength(1); expect(F.search(L, { ...T.VIEW, q: '咖啡' }, {})).toHaveLength(1); expect(F.search(L, { ...T.VIEW, q: 'nothing' }, {})).toHaveLength(0); });
});

describe('saved data', () => {
  it('survives damage', () => { const s = T.parse({ profile: { apps: 99, hours: -4, free: 'x' }, tracked: { a: null, b: { title: 5 }, c: { title: ['ok'], url: 'javascript:alert(1)' } }, view: { sort: 'zzz' }, hidden: [] }); expect(s.profile.apps).toBe(1); expect(s.profile.hours).toBe(1); expect(s.profile.free).toBe(''); expect(Object.keys(s.tracked)).toEqual(['c']); expect(s.tracked.c.url).toBe(''); expect(s.view.sort).toBe('best'); for (const x of [null, 5, 'a', []]) expect(T.parse(x).v).toBe(1); });
  it('round-trips a backup and refuses anything else', () => { T.track(base, true); T.editTracked('X-1', { note: 'hello' }); const b = T.backup(); T.erase(); expect(T.get().tracked).toEqual({}); expect(T.restore('{"a":1}')).toBe(false); expect(T.restore('nope')).toBe(false); expect(T.restore(b)).toBe(true); expect(T.get().tracked['X-1'].note).toBe('hello'); });
});

describe('languages', () => {
  it('has every string with the same placeholders', async () => { const { en } = await import('../src/i18n/en'), slots = (s: string) => (s.match(/\{\w+\}/g) || []).sort().join(); for (const l of ['zh', 'es', 'fr', 'ar', 'hi']) { const p = (await import(`../src/i18n/${l}.ts`)).default; for (const [k, v] of Object.entries(en)) { expect(p[k], `${l}.${k}`).toBeTruthy(); expect(slots(p[k]), `${l}.${k}`).toBe(slots(v)); } expect(Object.keys(p)).toHaveLength(Object.keys(en).length); } });
  it('picks the device language', () => { expect(I.detect(['pt-BR', 'ar-AE'])).toBe('ar'); expect(I.detect(['zh-Hant-TW'])).toBe('zh'); expect(I.detect(['xx'])).toBe('en'); });
  it('translates common wording and leaves the rest marked as English', async () => { const { phrase } = await import('../src/i18n/phrases'); expect(phrase('Up to $1,500 per finding', 'es')).toBe('Hasta $1,500 por hallazgo'); expect(phrase('Themes: Beginner Friendly, Education.', 'fr')).toBe('Thèmes : pour débutants, éducation.'); expect(phrase('Themes: Beginner Friendly, Something New.', 'fr')).toBeUndefined(); expect(phrase('1 to 4', 'hi')).toBe('1 से 4'); expect(phrase('A brand new sentence', 'ar')).toBeUndefined(); });
});

describe('plan', () => {
  it('gives three points, steps in date order, all before the deadline', async () => { await I.use('en'); for (const n of [0.2, 1, 3, 20, 200]) { const c = { ...base, due: iso(n) }, r = P.makePlan(c, S.score(c, T.PROFILE, now), T.PROFILE, now), by = r.steps.map(x => x.by!).filter(Boolean); expect(r.decide).toHaveLength(3); expect(by).toEqual([...by].sort((a, b) => a - b)); expect(Math.max(...by)).toBeLessThanOrEqual(Date.parse(c.due)); expect(Math.min(...by)).toBeGreaterThanOrEqual(now); } });
  it('works when nothing is known', () => { const c: Contest = { ...base, due: undefined, submit: undefined, facts: undefined, slots: [], usd: undefined, status: 'none' }, r = P.makePlan(c, S.score(c, T.PROFILE, now), T.PROFILE, now); expect(r.steps.length).toBeGreaterThan(4); expect(r.decide.length).toBeGreaterThan(0); });
  it('keeps the person out of the prompt', () => { const x = P.prompt(base, 'fr'); expect(x).toContain('Français'); expect(x).toContain('https://example.com'); expect(x).not.toMatch(/hours a week|ethics|hello/i); });
});

describe('calendar and reminders', () => {
  it('writes valid folded lines', () => { const x = C.calendar([{ c: base, title: '很长的标题'.repeat(20) + ', a; b', due: base.due!, text: 'line\nbreak' }], now); for (const l of x.split('\r\n')) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75); expect(x).toContain('\\n'); expect(x.replace(/\r\n /g, '')).toContain('\\, a\\; b'); });
  it('reminds 7, 3 and 1 days before, for open work only, at most 60', () => { const r = N.reminders([{ id: 'a', title: 'A', due: iso(5), stage: 'building' }, { id: 'b', title: 'B', due: iso(50), stage: 'submitted' }], now, () => ''); expect(r.map(x => Math.round((x.at.getTime() - now) / day))).toEqual([2, 4]); expect(N.reminders(Array.from({ length: 50 }, (_, i) => ({ id: '' + i, title: '', due: iso(30 + i), stage: 'building' })), now, () => '')).toHaveLength(60); });
});

it('tiny odds are never shown as zero', async () => { const { pct } = await import('../src/i18n'); expect(pct(0.0002)).toContain('0.1%'); expect(pct(0.25)).toBe('25%'); });
