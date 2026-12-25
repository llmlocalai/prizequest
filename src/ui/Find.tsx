import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { num, t, title, unit, usd } from '../i18n';
import type { Key } from '../i18n/en';
import { search, type Item } from '../lib/find';
import { set, setView, SORTS, useStore, VIEW, type Sort, type View } from '../lib/store';
import { Chance, Chip, Chips, Left, Mark, Pick, Prize, Row, Title, TrackButton } from './bits';
import { can3d, ContestMap } from './Three';

const FRONT: Sort[] = ['best', 'win', 'few', 'fit', 'prize', 'soon', 'value', 'quick'];
const QUICK: [Key, Partial<View>][] = [
  ['q_easy', { sort: 'win', then: 'few', type: 'cash', few: '500', enter: true }], ['q_week', { sort: 'soon', due: '0-7', enter: true }], ['q_fast', { sort: 'win', type: 'cash', hours: '40', enter: true }], ['q_big', { sort: 'prize', prize: '50000' }],
  ['q_agents', { sort: 'fit', topic: 'ai', type: 'cash', enter: true }], ['q_gulf', { sort: 'best', region: 'mideast' }], ['q_bugs', { sort: 'prize', type: 'bounty' }],
];
const PAGE = 30;
const same = (v: View, q: Partial<View>) => { const want = { ...VIEW, ...q }; return (Object.keys(VIEW) as (keyof View)[]).every(k => k === 'q' || k === 'list' || want[k] === v[k]); };

export function Find({ all, head }: { all: Item[]; head: ComponentChildren }) {
  const st = useStore(), v = st.view, [open, setOpen] = useState(false), [n, setN] = useState(PAGE), [q, setQ] = useState(v.q), [flat, setFlat] = useState(!can3d());
  useEffect(() => { const h = setTimeout(() => q !== v.q && setView({ q }), 180); return () => clearTimeout(h); }, [q]);
  const list = useMemo(() => search(all, v, st.hidden), [all, v, st.hidden]);
  useEffect(() => setN(PAGE), [v]);
  const sources = useMemo(() => { const m = new Map<string, number>(); for (const x of all) m.set(x.c.on, (m.get(x.c.on) || 0) + 1); return [...m].sort((a, b) => b[1] - a[1]); }, [all]);
  const active = (Object.keys(VIEW) as (keyof View)[]).filter(k => !['q', 'sort', 'then', 'list'].includes(k) && v[k] !== VIEW[k]).length, any: [string, string] = ['', t('any')];
  const pick = (k: keyof View, label: Key, options: [string, string][]) => <Pick id={'f-' + k} label={t(label)} value={String(v[k])} options={[any, ...options]} on={x => setView({ [k]: x })} />;
  return <>{!flat && st.map && v.type !== 'bounty' ? <ContestMap list={list} head={head} onFail={() => setFlat(true)} /> : <header class="hero">{head}{!flat && !st.map ? <button type="button" onClick={() => set({ map: true })}>{t('map_show')}</button> : null}</header>}
  <section>
    <form class="search" role="search" onSubmit={e => { e.preventDefault(); setView({ q }); }}><input id="q" type="search" enterkeyhint="search" value={q} onInput={e => setQ(e.currentTarget.value)} placeholder={t('search', { n: num(all.length) })} aria-label={t('search', { n: num(all.length) })} /></form>
    <h2 class="lead">{t('sort')}</h2>
    <Chips label={t('sort')} slide>{FRONT.map(k => <Chip key={k} on={v.sort === k} click={() => setView({ sort: k })}>{t(('s_' + k) as Key)}</Chip>)}</Chips>
    <div class="chips slide quick" role="group" aria-label={t('filters')}>{QUICK.map(([k, w]) => { const on = same(v, w); return <Chip key={k} on={on} click={() => setView(on ? { ...VIEW, q: v.q, list: v.list } : { ...VIEW, ...w, q: v.q, list: v.list })}>{t(k)}</Chip>; })}</div>
    <div class="bar">
      <button type="button" aria-expanded={open} aria-controls="filters" onClick={() => setOpen(!open)}>{t('filters')}{active ? ` (${num(active)})` : ''}</button>
      <Chips label={t('table')}><Chip on={v.list === 'cards'} click={() => setView({ list: 'cards' })}>{t('cards')}</Chip><Chip on={v.list === 'table'} click={() => setView({ list: 'table' })}>{t('table')}</Chip></Chips>
      {active || v.q ? <button type="button" class="quiet" onClick={() => { setQ(''); setView({ ...VIEW, sort: v.sort, list: v.list }); }}>{t('clear')}</button> : null}
      <p class="count" role="status">{list.length ? t('count', { n: num(list.length), all: num(all.length) }) : t('empty')}</p>
    </div>
    <div id="filters" class="filters" hidden={!open}>
      <Pick id="f-sort" label={t('sort')} value={v.sort} options={SORTS.map(k => [k, t(('s_' + k) as Key)])} on={sort => setView({ sort })} />
      <Pick id="f-then" label={t('then')} value={v.then} options={[['', t('none')], ...SORTS.map((k): [Sort | '', string] => [k, t(('s_' + k) as Key)])]} on={then => setView({ then })} />
      {pick('topic', 'f_topic', ['ai', 'data', 'security', 'devops', 'coding', 'web3', 'hardware', 'games', 'creative', 'gov', 'general'].map(k => [k, t(('t_' + k) as Key)]))}
      {pick('region', 'f_region', ['mideast', 'india', 'china', 'asia', 'us', 'none'].map(k => [k, t(('r_' + k) as Key)]))}
      {pick('on', 'f_on', sources.map(([k, c]) => [k, `${k === "Host's own site" ? t('src') : k} (${num(c)})`]))}
      {pick('status', 'f_status', ['proof', 'read', 'part', 'none', 'conflict'].map(k => [k, t(('st_' + k) as Key)]))}
      {pick('type', 'f_type', ['cash', 'other', 'practice', 'bounty'].map(k => [k, t(('k_' + k) as Key)]))}
      {pick('prize', 'f_prize', [1000, 5000, 10000, 50000, 250000, 1000000].map(k => [String(k), t('at_least', { x: usd(k) })]))}
      {pick('due', 'f_due', [...[7, 14, 30, 90].map((d): [string, string] => ['0-' + d, t('within', { x: unit(d, 'day') })]), ['90-', t('beyond', { x: unit(90, 'day') })], ['none', t('no_date')]])}
      {pick('who', 'f_who', ['open', 'student', 'us', 'local', 'inperson', 'check', 'fed'].map(k => [k, t(('e_' + k) as Key)]))}
      {pick('hours', 'f_hours', [10, 20, 40, 80, 160].map(k => [String(k), t('up_to', { x: unit(k, 'hour') })]))}
      {pick('few', 'f_few', [50, 200, 500, 2000].map(k => [String(k), t('up_to', { x: num(k) })]))}
      <label class="tick" for="f-enter"><input id="f-enter" type="checkbox" checked={v.enter} onChange={e => setView({ enter: e.currentTarget.checked })} /><span>{t('f_enter')}</span></label>
    </div>
    {v.list === 'table' ? <Table list={list.slice(0, n)} sort={v.sort} /> : list.slice(0, n).map(x => <Row key={x.c.id} {...x} hide />)}
    {list.length > n ? <button type="button" class="wide" onClick={() => setN(n + PAGE * 2)}>{t('more')}</button> : null}
  </section></>;
}

function Table({ list, sort }: { list: Item[]; sort: Sort }) {
  const cols: [Sort, Key][] = [['soon', 'fact_due'], ['name', 's_name'], ['prize', 'f_prize'], ['win', 'odds_title'], ['few', 'f_few'], ['quick', 'f_hours']], rise: Sort[] = ['soon', 'name', 'few', 'quick'];
  return <div class="scroll" tabIndex={0} role="region" aria-label={t('table')}><table><thead><tr>{cols.map(([k, l]) => <th key={k} aria-sort={sort === k ? (rise.includes(k) ? 'ascending' : 'descending') : undefined}><button type="button" onClick={() => setView({ sort: k })}>{t(l)}</button></th>)}<th>{t('f_status')}</th><th><span class="sr">{t('track')}</span></th></tr></thead>
    <tbody>{list.map(({ c, s }) => <tr key={c.id}><td><Left c={c} s={s} /></td><td class="name"><a href={'#c-' + c.id} title={title(c)}><Title c={c} /></a></td><td><Prize c={c} /></td><td><Chance s={s} /></td><td>{c.reg == null ? '' : num(c.reg)}</td><td>{c.hours ? num(c.hours) : ''}</td><td><Mark c={c} /></td><td><TrackButton c={c} /></td></tr>)}</tbody></table></div>;
}
