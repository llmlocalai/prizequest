import { useState } from 'preact/hooks';
import type { FactKey, Youth } from '../types';
import { current, date, listed, num, pct, t, usd, when } from '../i18n';
import type { Key } from '../i18n/en';
import type { Item } from '../lib/find';
import { canShare, copy, framed, google, saveCalendar, share } from '../lib/native';
import { blockText, facts, makePlan, prompt, sends } from '../lib/plan';
import { editTracked, track, useStore } from '../lib/store';
import { Chance, Left, Mark, Prize, Say, Title, toast, TrackButton } from './bits';
import { TryOdds } from './Three';

const KEYS: FactKey[] = ['due', 'prize', 'who', 'do', 'judge', 'team', 'cost', 'rule'], CORE: FactKey[] = ['due', 'prize', 'who', 'do'];
const Y: (keyof Youth)[] = ['ages', 'aiNote', 'consent', 'cost', 'region', 'adultRole', 'childRole', 'firstStep', 'edge', 'spark', 'paper', 'rule'];
const LISTING = /hackathonradar|aibountyradar|hackhq/i;

export function Detail({ c, s }: Item) {
  const st = useStore(), tr = st.tracked[c.id], why = blockText(s), f = c.facts || {}, r = c.rules || {}, miss = c.miss || [];
  const say = (k: Key, v?: Record<string, string | number>) => t(k, v), on = c.readOn ? date(c.readOn) : '';
  const trust = c.status === 'proof' ? say('sx_proof', { date: on }) : c.status === 'read' ? say('sx_read', { date: on }) : c.status === 'part' ? (miss.length ? say('sx_part', { date: on, miss: listed(miss.map(k => t(('fact_' + k) as Key))) }) : say('sx_part0', { date: on })) : c.status === 'none' ? say('sx_none', { source: c.source || c.on }) : c.status === 'conflict' ? say('sx_conflict') : say('sx_list');
  const kind = (['Register', 'Submit', 'Ends', 'Expected', 'Event'].includes(c.dueKind || '') ? 'd_' + c.dueKind : 'd_Ends') as Key, unknown = [!r.work && t('u_work'), !r.ai && t('u_ai'), !r.sends?.length && !f.do && t('u_sends')].filter(Boolean) as string[];
  const done = async (text: string) => toast((await copy(text)) ? t('copied') : t('load_fail'));
  return <article class="detail">
    <header><Left c={c} s={s} /><div><h1 tabIndex={-1} id="top"><Title c={c} /></h1><p class="by"><bdi><Say p={c.org} /></bdi>{c.on !== "Host's own site" ? <> · <bdi>{c.on}</bdi></> : null}</p></div></header>
    {c.sum ? <p class="sum" dir="auto"><Say p={c.sum} /></p> : null}
    <div class="key"><div><span>{t('f_prize')}</span><b><Prize c={c} /></b></div><div><span>{c.due ? t(kind) : t('fact_due')}</span><b>{c.due ? <time dateTime={c.due}>{when(c.due)}</time> : <Left c={c} s={s} />}</b></div>{c.hours ? <div><span>{t('f_hours')}</span><b>{t('hours_need', { n: num(c.hours) })}</b></div> : null}{c.reg != null ? <div><span>{t('f_few')}</span><b>{t('participants', { n: num(c.reg) })}</b></div> : null}</div>
    <div class={'trust ' + c.status}><Mark c={c} /><p>{trust}</p>{c.why ? <p><Say p={c.why} /></p> : null}{c.flags?.length ? <ul>{c.flags.map(k => <li key={k}>{t(('fl_' + k) as Key)}</li>)}</ul> : null}</div>
    {why ? <p class={'note ' + (s.entry === 'no' ? 'stop' : '')}>{why}</p> : null}
    <div class="acts"><a class="go" href={c.url} target="_blank" rel="noopener noreferrer">{t(LISTING.test(c.url) ? 'open_listing' : 'open_page')}</a><TrackButton c={c} />{c.due ? (framed ? <a href={google(c)} target="_blank" rel="noopener noreferrer">{t('calendar')}</a> : <button type="button" onClick={() => void saveCalendar([c])}>{t('calendar')}</button>) : null}{canShare ? <button type="button" onClick={() => void share(c)}>{t('share')}</button> : null}</div>

    <dl class="facts">{KEYS.filter(k => f[k] || (CORE.includes(k) && c.status !== 'list')).map(k => { const x = f[k], was = c.was?.[k]; return <div key={k}><dt>{t(('fact_' + k) as Key)}</dt><dd>
      {k === 'due' && c.due && x ? <><time dateTime={c.due}>{when(c.due)}</time><small>{t('official')}: <Say p={x} /></small></> : x ? <Say p={x} /> : k === 'who' && c.who ? <Say p={c.who} /> : k === 'prize' && c.prize && c.status === 'none' ? <Say p={c.prize} /> : <span class="dim">{t('unknown')}</span>}
      {was ? <small class="stop">{t('changed', { date: date(c.wasOn || c.readOn!), old: '' })}<Say p={was} /></small> : null}
      {x?.[2] ? <q lang="en" dir="auto">{x[2]}</q> : null}</dd></div>; })}</dl>
    {c.src?.length ? <p class="src">{t('src')}: {c.src.map((u, i) => <>{i ? ', ' : ''}<a href={u} target="_blank" rel="noopener noreferrer" dir="ltr">{u.replace(/^https?:\/\/(www\.)?/, '').slice(0, 60)}</a></>)}. {on ? t('read_on', { date: on }) : ''}</p> : null}

    {c.youth ? <section><h2>{t(c.youth.mode ? 'team_title' : 'nav_youth')}</h2><dl class="facts">{Y.filter(k => c.youth![k]).map(k => <div key={k}><dt>{t(('y_' + k) as Key)}</dt><dd><Say p={c.youth![k] as [string]} /></dd></div>)}</dl></section> : null}

    {c.kind !== 'bounty' && !c.youth ? <section><h2>{t('rules')}</h2><ul class="plain">{r.key ? <li><b><Say p={r.key} /></b></li> : null}{r.work ? <li>{t(('w_' + r.work) as Key)}</li> : null}{r.ai ? <li>{t(('a_' + r.ai) as Key)}</li> : null}{sends(c).length ? <li>{t('fact_do')}: {listed(sends(c))}</li> : null}{r.team ? <li>{r.team === 1 ? t('team_solo') : t('team_max', { n: num(r.team) })}</li> : null}{unknown.length ? <li class="dim">{t('rules_unknown', { x: listed(unknown) })}</li> : null}</ul></section> : null}

    {s.odds ? <section class="odds"><h2>{t('odds_title')}</h2><p><Chance s={s} /></p><p>{t('odds_line', { odds: pct(s.odds), n: num(s.prizes), field: num(c.field!) })} {t(s.solid ? 'odds_solid' : 'odds_guess')}</p>{s.time < 1 ? <p>{t('odds_time', { pct: pct(s.time) })}</p> : null}<p>{t('odds_value', { ev: usd(s.value), hr: usd(s.perHour, true) })}</p>{!st.ready ? <p><a href="#profile">{t('odds_skill')}</a></p> : null}{s.entry === 'no' ? null : <TryOdds c={c} s={s} />}</section> : null}

    {c.kind !== 'bounty' ? tr?.planned ? <PlanView c={c} s={s} /> : <section><button type="button" class="go" onClick={() => { track(c, true); editTracked(c.id, { planned: true, stage: tr?.stage === undefined ? 'interested' : tr.stage }); }}>{t('plan')}</button></section> : null}
    <section class="foot"><button type="button" class="quiet" onClick={() => void done(facts(c))}>{t('report')}</button><small>{t('report_note')}</small></section>
  </article>;
}

function PlanView({ c, s }: Item) {
  const st = useStore(), tr = st.tracked[c.id], [now] = useState(Date.now), p = makePlan(c, s, st.profile, now), done = new Set(tr.done), ask = prompt(c, current());
  return <section class="plan" id="plan"><h2>{t('plan_title')}</h2><p class="dim">{t('plan_intro')}</p><h3>{t('plan_three')}</h3><ol class="three">{p.decide.map(x => <li key={x}>{x}</li>)}</ol>
    <h3>{t('plan_steps')}</h3><p role="status">{t('plan_done', { n: num(p.steps.filter(x => done.has(x.id)).length), all: num(p.steps.length) })}</p>
    <ul class="steps">{p.steps.map(x => <li key={x.id}><label for={'s-' + x.id}><input id={'s-' + x.id} type="checkbox" checked={done.has(x.id)} onChange={() => editTracked(c.id, { done: done.has(x.id) ? tr.done.filter(i => i !== x.id) : [...tr.done, x.id] })} /><span>{x.text}{x.by ? <small>{t('plan_by', { date: date(x.by) })}</small> : null}</span></label></li>)}</ul>
    <label class="note-box" for="note"><span>{t('note')}</span><textarea id="note" rows={3} maxLength={4000} value={tr.note} onInput={e => editTracked(c.id, { note: e.currentTarget.value })} /></label>
    <div class="acts"><a class="go" href={'https://claude.ai/new?q=' + encodeURIComponent(ask)} target="_blank" rel="noopener noreferrer">{t('plan_ask')}</a><button type="button" onClick={async () => toast((await copy(ask)) ? t('copied') : t('load_fail'))}>{t('plan_copy')}</button></div><small>{t('plan_ask_note')}</small></section>;
}
