import type { ComponentChildren } from 'preact';
import type { Contest, Pair } from '../types';
import { num, say, t, title, usd } from '../i18n';
import type { Key } from '../i18n/en';
import type { Item } from '../lib/find';
import type { Score } from '../lib/score';
import { blockText } from '../lib/plan';
import { set, track, useStore } from '../lib/store';

// Contest text. When it has no translation it is marked as English, so that screen readers pronounce it and right-to-left pages lay it out correctly.
export function Say({ p }: { p?: readonly (string | undefined)[] }) { const x = say(p); return x.own ? <>{x.text}</> : <span lang="en" dir="ltr" class="en">{x.text}</span>; }
export const Title = ({ c }: { c: { title: Pair } }) => <bdi>{title(c)}</bdi>;
export const Mark = ({ c }: { c: Contest }) => <span class={'mark ' + c.status}><i aria-hidden="true" />{t(('st_' + c.status) as Key)}</span>;

export function Left({ c, s }: { c: Contest; s: Pick<Score, 'days'> }) {
  if (s.days === Infinity) return <div class="left word">{t(c.dueKind === 'Expected' ? 'expected' : c.kind === 'bounty' || c.dueKind === 'Always open' ? 'always' : 'unstated')}</div>;
  if (s.days <= 0) return <div class="left word">{t('closed')}</div>;
  const hours = s.days < 1, n = Math.max(1, Math.floor(hours ? s.days * 24 : s.days));
  return <div class={'left' + (s.days < 7 ? ' hot' : '')}><b>{num(n)}</b><span>{t(hours ? (n === 1 ? 'hour_left' : 'hours_left') : n === 1 ? 'day_left' : 'days_left')}</span></div>;
}
export function prizeText(c: Contest): { p?: Pair; text?: string } {
  if (c.kind === 'bounty') return c.most ? { text: t('per_finding', { x: usd(c.most) }) } : { p: c.prize };
  if (c.usd) return { text: usd(c.usd) };
  if (c.kind === 'practice') return { text: t('k_practice') };
  const f = c.facts?.prize;
  if (f && /^no cash/i.test(f[0])) return { text: t('prize_none') };
  return f || (c.prize && c.prize[0] !== 'Not stated') ? { p: (f as Pair) || c.prize } : { text: t('prize_unknown') };
}
export const Prize = ({ c }: { c: Contest }) => { const x = prizeText(c); return <>{x.text ?? <Say p={x.p} />}</>; };
export const Chance = ({ s }: { s: Score }) => (s.chance === 'none' ? null : <span class={'chance ' + s.chance}>{t(('c_' + s.chance) as Key)}{s.solid ? '' : ` (${t('rough')})`}</span>);
export function TrackButton({ c }: { c: Contest }) { const on = !!useStore().tracked[c.id]; return <button type="button" class={on ? 'on' : ''} aria-pressed={on} aria-label={`${t(on ? 'tracked' : 'track')}: ${title(c)}`} onClick={() => track(c, !on)}>{t(on ? 'tracked' : 'track')}</button>; }

export function Row({ c, s, hide }: Item & { hide?: boolean }) {
  const why = blockText(s), who = c.youth?.ages || c.restrict;
  return <article class="row">
    <Left c={c} s={s} />
    <div class="main">
      <h3><a href={'#c-' + c.id}><Title c={c} /></a></h3>
      <p class="by">{c.org?.[0] ? <bdi>{say(c.org).text}</bdi> : null}{c.org?.[0] && c.on !== c.org[0] && c.on !== "Host's own site" ? ' · ' : ''}{c.on !== "Host's own site" && c.on !== c.org?.[0] ? <bdi>{c.on}</bdi> : null}</p>
      {c.sum ? <p class="sum" dir="auto"><Say p={c.sum} /></p> : null}
      <p class="tags"><Mark c={c} />{who ? <span><Say p={who} /></span> : c.elig !== 'open' ? <span>{t(('e_' + c.elig) as Key)}</span> : null}{why ? <span class={s.entry === 'no' ? 'stop' : ''}>{why}</span> : null}</p>
    </div>
    <div class="side"><strong class="prize"><Prize c={c} /></strong><Chance s={s} /><div class="acts"><TrackButton c={c} />{hide ? <button type="button" class="quiet" aria-label={`${t('hide')}: ${title(c)}`} onClick={() => { set(x => ({ hidden: { ...x.hidden, [c.id]: 1 } })); toast(t('hidden_msg'), { label: t('undo'), run: () => set(x => { const h = { ...x.hidden }; delete h[c.id]; return { hidden: h }; }) }); }}>{t('hide')}</button> : null}</div></div>
  </article>;
}

export interface ToastAct { label: string; run: () => void }
let show: ((m: string, a?: ToastAct) => void) | undefined;
export const onToast = (f: typeof show) => { show = f; };
export const toast = (m: string, a?: ToastAct) => show?.(m, a);

export function Pick<T extends string>({ id, label, value, options, on }: { id: string; label: string; value: T; options: [T, string][]; on: (v: T) => void }) {
  return <label for={id}><span>{label}</span><select id={id} value={value} onChange={e => on(e.currentTarget.value as T)}>{options.map(([v, x]) => <option key={v} value={v}>{x}</option>)}</select></label>;
}
export const Chips = ({ label, slide, children }: { label: string; slide?: boolean; children: ComponentChildren }) => <div class={slide ? "chips slide" : "chips"} role="group" aria-label={label}>{children}</div>;
export const Chip = ({ on, click, children }: { on: boolean; click: () => void; children: ComponentChildren }) => <button type="button" aria-pressed={on} onClick={click}>{children}</button>;
