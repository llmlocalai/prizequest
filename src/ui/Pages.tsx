import { VISITS } from '../lib/visits';
import { useMemo, useState } from 'preact/hooks';
import type { Contest, Data, Level, Profile, Stage } from '../types';
import { date, isLang, LANGS, num, t, title, when, type Lang } from '../i18n';
import type { Key } from '../i18n/en';
import { sorter, type Item } from '../lib/find';
import { askToNotify, copy, framed, google, phone, saveCalendar } from '../lib/native';
import { score } from '../lib/score';
import { backup, editTracked, erase, restore, set, track, useStore } from '../lib/store';
import { Chip, Chips, Pick, Row, Title, toast } from './bits';

export function You({ all, since }: { all: Item[]; since: string }) {
  const st = useStore(), can = useMemo(() => all.filter(x => x.s.entry !== 'no' && x.c.kind === 'contest' && !st.hidden[x.c.id]), [all, st.hidden]);
  if (!st.ready) return <section class="hello"><h1>{t('you_title')}</h1><p>{t('you_setup')}</p><a class="go" href="#profile">{t('you_start')}</a></section>;
  const best = [...can].sort(sorter('best', '')).slice(0, 8), ids = new Set(best.map(x => x.c.id)), soon = can.filter(x => x.s.days < 14 && !ids.has(x.c.id)).sort(sorter('best', '')).slice(0, 6);
  for (const x of soon) ids.add(x.c.id);
  const fresh = since ? can.filter(x => (x.c.added || '') > since.slice(0, 10) && !ids.has(x.c.id)).sort(sorter('best', '')).slice(0, 6) : [];
  return <section><h1>{t('you_title')}</h1><p class="dim">{t('you_note')}</p>{best.map(x => <Row key={x.c.id} {...x} hide />)}{soon.length ? <><h2>{t('you_soon')}</h2>{soon.map(x => <Row key={x.c.id} {...x} hide />)}</> : null}{fresh.length ? <><h2>{t('you_new')}</h2>{fresh.map(x => <Row key={x.c.id} {...x} hide />)}</> : null}</section>;
}

export function YouthPage({ data, now }: { data: Data; now: number }) {
  const st = useStore(), [lv, setLv] = useState<'' | 'm' | 'h'>(''), [ai, setAi] = useState(false);
  const show = (L: Contest[]) => L.filter(c => (!lv || !c.youth?.levels || c.youth.levels.includes(lv)) && (!ai || ['yes', 'limited'].includes(c.youth?.ai || ''))).map(c => ({ c, s: score(c, { ...st.profile, minor: 'no', student: 'yes' }, now) })).filter(x => x.s.days > 0);
  const youth = show(data.youth), team = show(data.team), minors = lv || ai ? [] : data.contests.filter(c => c.minors).map(c => ({ c, s: score(c, st.profile, now) })).filter(x => x.s.days > 0);
  return <section><h1>{t('youth_title')}</h1><p class="dim">{t('youth_note')}</p>
    <Chips label={t('filters')}><Chip on={lv === 'm'} click={() => setLv(lv === 'm' ? '' : 'm')}>{t('y_mid')}</Chip><Chip on={lv === 'h'} click={() => setLv(lv === 'h' ? '' : 'h')}>{t('y_high')}</Chip><Chip on={ai} click={() => setAi(!ai)}>{t('y_ai')}</Chip></Chips>
    {team.length ? <><h2>{t('team_title')}</h2><p class="dim">{t('team_note')}</p>{team.map(x => <Row key={x.c.id} {...x} />)}</> : null}
    <h2>{t('youth_title')}</h2>{youth.length ? youth.map(x => <Row key={x.c.id} {...x} />) : <p>{t('empty')}</p>}
    {minors.length ? <><h2>{t('minors_title')}</h2>{minors.map(x => <Row key={x.c.id} {...x} />)}</> : null}</section>;
}

const STAGES: Stage[] = ['interested', 'building', 'submitted', 'won', 'lost', 'dropped'];
export function Mine({ byId, now }: { byId: Map<string, Contest>; now: number }) {
  const st = useStore(), rows = Object.entries(st.tracked).map(([id, x]) => ({ id, x, c: byId.get(id) })).sort((a, b) => (Date.parse(a.c?.due || a.x.due || '') || Infinity) - (Date.parse(b.c?.due || b.x.due || '') || Infinity));
  if (!rows.length) return <section class="hello"><h1>{t('my_title')}</h1><p>{t('my_empty')}</p><a class="go" href="#find">{t('my_find')}</a></section>;
  const dated = rows.flatMap(r => (r.c?.due && Date.parse(r.c.due) > now ? [r.c] : []));
  return <section><h1>{t('my_title')}</h1>{dated.length && !framed ? <button type="button" onClick={() => void saveCalendar(dated)}>{t('my_all_ics')}</button> : null}
    {rows.map(({ id, x, c }) => { const s = c && score(c, st.profile, now), moved = c && x.seenDue && c.due && x.seenDue !== c.due; return <article class="mine" key={id}>
      {c && s ? <Row c={c} s={s} /> : <div class="gone"><h3>{x.url ? <a href={x.url} target="_blank" rel="noopener noreferrer"><Title c={x} /></a> : <Title c={x} />}</h3><p>{t('my_gone')}{x.due ? ` ${date(x.due)}` : ''}</p><button type="button" class="quiet" onClick={() => track({ id } as Contest, false)}>{t('untrack')}</button></div>}
      {moved ? <p class="note stop" role="status">{t('my_moved', { old: when(x.seenDue!) })} <button type="button" onClick={() => editTracked(id, { seenDue: c.due, due: c.due })}>{t('my_ok')}</button></p> : null}
      <div class="mine-edit"><Pick id={'g-' + id} label={t('stage')} value={x.stage} options={STAGES.map(k => [k, t(('g_' + k) as Key)])} on={stage => editTracked(id, { stage })} /><label for={'n-' + id}><span>{t('note')}</span><input id={'n-' + id} type="text" maxLength={4000} value={x.note} onInput={e => editTracked(id, { note: e.currentTarget.value })} /></label>{c && framed && c.due ? <a href={google(c)} target="_blank" rel="noopener noreferrer" aria-label={`${t('calendar')}: ${title(c)}`}>{t('calendar')}</a> : null}</div>
    </article>; })}</section>;
}

const SKILLS: [keyof Profile, Key][] = [['apps', 'k_apps'], ['ml', 'k_ml'], ['video', 'k_video'], ['writing', 'k_writing'], ['security', 'k_sec'], ['hardware', 'k_hw']], GOALS: [keyof Profile, Key][] = [['money', 'g_money'], ['learn', 'g_learn'], ['good', 'g_good']];
export function Settings({ data, setLang }: { data: Data; setLang: (l: Lang) => void }) {
  const st = useStore(), p = st.profile, [paste, setPaste] = useState(''), [sure, setSure] = useState(false), hidden = Object.keys(st.hidden).length, m = data.meta;
  const put = (v: Partial<Profile>) => set(s => ({ profile: { ...s.profile, ...v }, ready: true })), level = (L: [keyof Profile, Key][], pre: string) => L.map(([k, l]) => <Pick key={k} id={'p-' + k} label={t(l)} value={String(p[k])} options={['0', '1', '2', '3'].map(x => [x, t((pre + x) as Key)])} on={v => put({ [k]: +v as Level })} />);
  const yn = (k: 'student' | 'fed' | 'minor', l: Key) => <Pick id={'p-' + k} label={t(l)} value={p[k]} options={[['no', t('no')], ['yes', t('yes')]]} on={v => put({ [k]: v })} />;
  return <section class="settings"><h1>{t('set_title')}</h1>
    <div class="filters"><Pick id="p-lang" label={t('set_lang')} value={document.documentElement.lang.slice(0, 2)} options={Object.entries(LANGS)} on={v => isLang(v) && setLang(v)} /><Pick id="p-theme" label={t('set_theme')} value={st.theme} options={[['', t('th_auto')], ['light', t('th_light')], ['dark', t('th_dark')]]} on={theme => set({ theme })} /></div>
    <h2 id="you">{t('set_you')}</h2><p class="dim">{t('data_note')}</p>
    <h3>{t('set_skills')}</h3><div class="filters">{level(SKILLS, 'lv')}</div><h3>{t('set_goals')}</h3><div class="filters">{level(GOALS, 'im')}</div>
    <div class="filters line"><label for="p-hours"><span>{t('hours_week')}</span><input id="p-hours" type="number" inputMode="numeric" min={1} max={80} value={p.hours} onChange={e => put({ hours: Math.min(80, Math.max(1, Math.round(+e.currentTarget.value) || 1)) })} /></label><label for="p-free"><span>{t('free_from')}</span><input id="p-free" type="date" value={p.free} onChange={e => put({ free: e.currentTarget.value })} /></label>
      <Pick id="p-place" label={t('place')} value={p.place} options={[['', t('unsure')], ...(['us', 'mideast', 'india', 'china', 'asia', 'other'] as const).map((k): [Profile['place'], string] => [k, t(('r_' + k) as Key)])]} on={place => put({ place })} /><Pick id="p-resident" label={t('resident')} value={p.resident} options={[['unsure', t('unsure')], ['yes', t('yes')], ['no', t('no')]]} on={resident => put({ resident })} />{yn('student', 'student')}{yn('minor', 'minor')}{yn('fed', 'fed')}</div>
    {st.ready ? <p><a class="go" href="#you">{t('you_title')}</a></p> : null}
    <h2>{t('remind')}</h2>{phone ? <label class="tick" for="p-remind"><input id="p-remind" type="checkbox" checked={st.remind} onChange={async e => { const box = e.currentTarget, on = box.checked; if (on && !(await askToNotify().catch(() => false))) { box.checked = false; toast(t('remind_denied')); return; } set({ remind: on }); }} /><span>{t('remind_note')}</span></label> : <p>{t('remind_web')}</p>}
    <h2>{t('data_title')}</h2>{hidden ? <p><button type="button" onClick={() => set({ hidden: {} })}>{t('unhide', { n: num(hidden) })}</button></p> : null}
    <p><button type="button" onClick={async () => toast((await copy(backup())) ? t('copied') : t('load_fail'))}>{t('export')}</button></p>
    <form onSubmit={e => { e.preventDefault(); const ok = restore(paste); toast(t(ok ? 'import_ok' : 'import_bad')); if (ok) setPaste(''); }}><label for="p-import"><span>{t('import')}</span><textarea id="p-import" rows={2} placeholder={t('import_hint')} value={paste} onInput={e => setPaste(e.currentTarget.value)} /></label><button type="submit" disabled={!paste.trim()}>{t('import')}</button></form>
    {sure ? <div class="note stop" role="alertdialog" aria-label={t('erase')}><p>{t('erase_sure')}</p><div class="acts"><button type="button" onClick={() => { erase(); setSure(false); }}>{t('erase_yes')}</button><button type="button" onClick={() => setSure(false)}>{t('cancel')}</button></div></div> : <p><button type="button" class="quiet" onClick={() => setSure(true)}>{t('erase')}</button></p>}
    <h2>{t('about')}</h2>{(['about_1', 'about_2', 'about_3', 'about_4'] as Key[]).map(k => <p key={k}>{t(k)}</p>)}
    <h3>{t('about_status')}</h3><ul class="tally">{(['proof', 'read', 'part', 'none', 'conflict'] as const).filter(k => m.status[k]).map(k => <li key={k}><span class={'mark ' + k}><i aria-hidden="true" />{t(('st_' + k) as Key)}</span><b>{num(m.status[k]!)}</b><i class={'fill ' + k} style={{ inlineSize: (100 * m.status[k]!) / m.contests + '%' }} aria-hidden="true" /></li>)}</ul><p>{t('about_removed', { n: num(m.removed) })} {t('updated', { when: when(m.updated) })}</p><p>{t('credit')}</p>
    <h2>{t('privacy')}</h2><p>{t('privacy_1')}{VISITS ? ' ' + t('privacy_count') : ''}</p></section>;
}
