import type { Contest, FactKey, Profile } from '../types';
import { listed, num, say, t, title, when, type Lang, LANGS } from '../i18n';
import type { Key } from '../i18n/en';
import type { Score } from './score';

export interface Step { id: string; text: string; by?: number }
export interface Plan { decide: string[]; steps: Step[]; need: number; have: number }
const DAY = 864e5;
export const blockText = (s: Score): string => (s.entry === 'yes' || !s.block ? '' : s.entry === 'no' ? t(({ student: 'no_student', place: 'no_place', us: 'no_us', fed: 'no_fed', age: 'no_age' } as const)[s.block]) : t(s.block === 'us' ? 'ask_us' : s.block === 'age' ? 'ask_age' : 'ask_place'));
export const sends = (c: Contest) => (c.rules?.sends || []).filter(k => /^(repo|live|video|doc|slides|paper|results|notebook|model|post)$/.test(k)).map(k => t(('o_' + k) as Key));

// Everything here comes from the contest's stored facts and the person's own hours. Nothing is invented: a missing fact becomes a step to find it out.
export function makePlan(c: Contest, s: Score, p: Profile, now: number): Plan {
  const need = c.hours || 40, end = c.submit || c.due ? Date.parse(c.submit || c.due!) : 0, start = Math.max(now, Date.parse(p.free) || 0);
  const have = end ? Math.max(0, Math.round(((end - start) / (7 * DAY)) * p.hours)) : Infinity;
  const pool: [number, string][] = [], add = (w: number, x: string) => { if (x) pool.push([w, x]); };
  const why = blockText(s);
  if (s.entry === 'no') add(100, t('x_blocked', { why })); else if (s.entry === 'ask') add(80, t('x_blocked', { why }));
  if (['none', 'conflict', 'part'].includes(c.status)) add(c.status === 'part' ? 45 : 78, t('x_unsure'));
  if (c.rules?.key) add(75, say(c.rules.key).text);
  if (end) add(have < need ? 90 : 30, t(have < need ? 'x_time' : 'x_time_ok', { need: num(need), have: num(have) }));
  if (c.facts?.rule) add(72, say(c.facts.rule).text);
  if (c.dueKind === 'Register' && c.submit) add(60, t('x_register'));
  if (c.rules?.work === 'new') add(55, t('x_new'));
  if (c.rules?.ai === 'limit' || c.rules?.ai === 'no') add(65, t('x_ai'));
  if (p.fed === 'yes' && c.usd) add(70, t('x_federal'));
  if (c.facts?.judge) add(58, t('x_judge', { x: say(c.facts.judge).text }));
  if (c.field && c.field > 150 && s.solid) add(35, t('x_crowd', { n: num(c.field) }));
  if (c.usd) add(20, t('x_pay'));
  for (const k of ['who', 'do'] as FactKey[]) if (c.facts?.[k]) add(15, `${t(('fact_' + k) as Key)}: ${say(c.facts[k]).text}`);
  const decide = pool.sort((a, b) => b[0] - a[0]).slice(0, 3).map(x => x[1]);

  const missing = (['due', 'prize', 'who', 'do'] as FactKey[]).filter(k => !c.facts?.[k] || c.miss?.includes(k)), reg = c.dueKind === 'Register' && c.due ? Date.parse(c.due) : 0;
  const finish = end ? end - Math.min(DAY, Math.max(0, (end - now) / 5)) : 0, begin = Math.min(start, finish || start), mark = (f: number) => (finish ? begin + (finish - begin) * f : undefined), by = (d: number | undefined, cap?: number) => (d === undefined ? undefined : Math.max(now, cap ? Math.min(cap, d) : d));
  const check = (missing.length ? missing : (['due', 'prize', 'who', 'do'] as FactKey[])).map(k => t(('fact_' + k) as Key));
  const steps: Step[] = [{ id: 'verify', text: t('p_verify', { x: listed(check) }), by: by(now + DAY, reg || finish || undefined) }];
  if (missing.length || s.entry === 'ask') steps.push({ id: 'ask', text: t('p_ask'), by: by(now + 2 * DAY, reg || finish || undefined) });
  steps.push({ id: 'register', text: t('p_register'), by: reg ? by(reg - Math.min(DAY, (reg - now) / 4)) : by(now + 3 * DAY, finish || undefined) });
  steps.push({ id: 'idea', text: t('p_idea'), by: by(mark(0.15)) }, { id: 'build', text: t('p_build', { n: num(Math.round(need * 0.6)) }), by: by(mark(0.7)) }, { id: 'test', text: t('p_test'), by: by(mark(0.85)) });
  const out = sends(c), doing = c.facts?.do ? say(c.facts.do).text : out.length ? listed(out) : '';
  if (doing) steps.push({ id: 'pack', text: t('p_pack', { x: doing.replace(/[.。।]$/, '') }), by: by(mark(0.95)) });
  steps.push({ id: 'send', text: t('p_send'), by: finish || undefined });
  let last = 0;
  for (const x of steps) if (x.by) { x.by = Math.max(x.by, last); last = x.by; }
  return { decide, steps, need, have };
}

// The prompt carries the public facts and the language only, never the person's profile or notes.
export function prompt(c: Contest, lang: Lang): string {
  const f = Object.entries(c.facts || {}).map(([k, x]) => `- ${k}: ${x![0]}${x![2] ? ` (quote: "${x![2]}")` : ''}`).join('\n');
  return `Help me enter this contest. Reply in ${LANGS[lang]}.\n\nContest: ${c.title[0]}\nOrganizer: ${c.org?.[0] || 'not stated'}\nOfficial page: ${c.url}\n${c.due ? `Deadline (UTC): ${c.due}\n` : ''}Facts found so far (${c.status === 'proof' ? 'confirmed at the official source' : 'not fully confirmed'}):\n${f || '- none confirmed'}\n${c.rules?.key ? `Key rule: ${c.rules.key[0]}\n` : ''}\n1. Read the official page and full rules. Correct anything above that is wrong, with quotes.\n2. Tell me who can enter, how winners are paid, and the rules on earlier work and AI tools.\n3. Ask me about my skills and time, then propose two or three ideas judged against the criteria.\n4. Plan the work back from the deadline. Do not register, submit or accept terms for me.`;
}
export const facts = (c: Contest) => `${title(c)}\n${c.url}\n${c.due ? when(c.due) + '\n' : ''}` + Object.entries(c.facts || {}).map(([k, x]) => `${t(('fact_' + k) as Key)}: ${say(x).text}`).join('\n') + `\nID ${c.id}`;
