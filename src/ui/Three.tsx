import { useEffect, useRef, useState } from 'preact/hooks';
import type { Level, Profile } from '../types';
import { num, pct, rtl, t, unit, usd } from '../i18n';
import type { Key } from '../i18n/en';
import type { Item } from '../lib/find';
import type { MapView, Mark as Spot, TryView } from '../lib/scene';
import { score, skillOf } from '../lib/score';
import { set, useStore } from '../lib/store';
import { Chance, Mark, Prize, Title, toast, TrackButton } from './bits';

// Asked once. Without 3D on the device the same screens work as plain lists and numbers.
let able: boolean | undefined;
export const can3d = () => (able ??= (() => { try { const c = document.createElement('canvas'), g = c.getContext('webgl2'); g?.getExtension('WEBGL_lose_context')?.loseContext(); return !!g; } catch { return false; } })());
const LAST = 180, PLAY = 9000;

export function ContestMap({ list, head, onFail }: { list: Item[]; head: preact.ComponentChildren; onFail: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null), labels = useRef<HTMLDivElement>(null), map = useRef<MapView | undefined>(undefined), [ready, setReady] = useState(false), [picked, setPicked] = useState(''), [over, setOver] = useState(''), [day, setDay] = useState(0), [playing, setPlaying] = useState(false), flip = rtl();
  const shown = list.filter(x => x.c.kind !== 'bounty'), open = shown.filter(x => x.s.days >= day), one = shown.find(x => x.c.id === (over || picked)), latest = useRef({ list, picked, day }); latest.current = { list, picked, day };
  useEffect(() => {
    let dead = false;
    const place = (marks: Spot[]) => { const box = labels.current; if (!box) return; const w = box.clientWidth, h = box.clientHeight; for (const el of box.children as unknown as HTMLElement[]) { const m = marks.find(x => x.id === el.dataset.id), show = !!m?.ok && m.x > 4 && m.x < w - 4 && m.y > 8 && m.y < h - 8; el.style.visibility = show ? 'visible' : 'hidden'; if (show) el.style.transform = `translate(${m!.x}px,${m!.y}px) translate(-50%,-100%)`; } };
    import('../lib/scene').then(s => { if (dead || !canvas.current) return; map.current = s.contestMap(canvas.current, flip, { pick: id => { setPicked(id); setOver(''); }, hover: setOver, place }); const l = latest.current; map.current.show(l.list, l.picked, l.day); setReady(true); }).catch(e => { console.warn('3D map', e); if (!dead) onFail(); });
    return () => { dead = true; map.current?.end(); map.current = undefined; };
  }, [flip]);
  const key = shown.map(x => x.c.id).join();
  useEffect(() => { map.current?.show(list, picked, day); }, [key]);
  useEffect(() => { map.current?.pick(picked); }, [picked]);
  useEffect(() => { map.current?.day(day); }, [day]);
  useEffect(() => { if (!playing) return; const from = day >= LAST ? 0 : day, begin = performance.now(); const h = setInterval(() => { const d = Math.min(LAST, Math.round(from + ((performance.now() - begin) / PLAY) * LAST)); setDay(d); if (d >= LAST) setPlaying(false); }, 120); return () => clearInterval(h); }, [playing]);
  const step = (n: number) => { if (!open.length) return; const i = open.findIndex(x => x.c.id === picked); setOver(''); setPicked(open[(i < 0 ? (n > 0 ? 0 : open.length - 1) : i + n + open.length) % open.length].c.id); };
  const keys = (e: KeyboardEvent) => { const k = e.key; if (k === 'ArrowRight' || k === 'ArrowDown') step(k === 'ArrowRight' && flip ? -1 : 1); else if (k === 'ArrowLeft' || k === 'ArrowUp') step(k === 'ArrowLeft' && flip ? 1 : -1); else if (k === 'Enter' && picked) location.hash = 'c-' + picked; else if (k === 'Escape') setPicked(''); else return; e.preventDefault(); };
  return <section class="map" aria-label={t('map_title')}>
    <div class="map-top"><div>{head}</div><button type="button" onClick={() => set({ map: false })}>{t('map_hide')}</button></div>
    <div class="map-view">
      <canvas ref={canvas} tabIndex={0} role="application" aria-label={t('map_label')} onKeyDown={keys} class={ready ? 'live' : ''} />
      <div class="map-tags" ref={labels} aria-hidden="true"><span data-id="now" class="now">{day ? t('map_in', { x: unit(day, 'day') }) : t('map_now')}</span>{[7, 30, 90].map(d => <span key={d} data-id={'d' + d}>{unit(d, 'day')}</span>)}<span data-id="back">{t('map_unknown')}</span>{shown.slice(0, 5).map((_, i) => <b key={i} data-id={'r' + (i + 1)}>{num(i + 1)}</b>)}</div>
      {one ? <div class="map-card" aria-live="polite"><h2><a href={'#c-' + one.c.id}><Title c={one.c} /></a></h2><p><strong><Prize c={one.c} /></strong> <span>{one.s.days === Infinity ? t('no_date') : unit(Math.max(1, Math.floor(one.s.days)), 'day')}</span> <Chance s={one.s} /><Mark c={one.c} /></p>{picked === one.c.id ? <div class="acts"><a class="go" href={'#c-' + one.c.id}>{t('map_open_one')}</a><TrackButton c={one.c} /></div> : null}</div> : null}
    </div>
    <div class="map-time"><button type="button" onClick={() => setPlaying(!playing)}>{t(playing ? 'map_stop' : 'map_play')}</button><label for="map-day"><span>{day ? t('map_in', { x: unit(day, 'day') }) : t('map_now')}: {t('map_open', { n: num(open.length) })}</span><input id="map-day" type="range" min={0} max={LAST} value={day} onInput={e => { setPlaying(false); setDay(+e.currentTarget.value); }} /></label></div>
    <details class="map-how"><summary>{t('map_read')}</summary><p>{t('map_how')}</p></details>
  </section>;
}

const TRIES = 1000;
export function TryOdds({ c, s }: Item) {
  const st = useStore(), k = skillOf(c), [p, setP] = useState<Profile>(st.profile), [now] = useState(Date.now), canvas = useRef<HTMLCanvasElement>(null), board = useRef<TryView | undefined>(undefined), [flat, setFlat] = useState(!can3d()), r = score(c, p, now), wins = Math.round(r.odds * TRIES), changed = p.hours !== st.profile.hours || p[k] !== st.profile[k];
  const latest = useRef(wins); latest.current = wins;
  useEffect(() => {
    if (flat) return; let dead = false;
    const v = new IntersectionObserver(e => { if (!e[0].isIntersecting) return; v.disconnect(); import('../lib/scene').then(m => { if (dead || !canvas.current) return; board.current = m.tryBoard(canvas.current); board.current.set(latest.current); }).catch(() => { if (!dead) setFlat(true); }); }, { rootMargin: '200px' });
    if (canvas.current) v.observe(canvas.current);
    return () => { dead = true; v.disconnect(); board.current?.end(); board.current = undefined; };
  }, [flat]);
  useEffect(() => { board.current?.set(wins); }, [wins]);
  if (!s.prizes || !c.field) return null;
  return <div class="try"><h3>{t('try_title')}</h3>
    <div class="try-set"><label for="try-hours"><span>{t('hours_week')}: <b>{num(p.hours)}</b></span><input id="try-hours" type="range" min={1} max={60} value={Math.min(60, p.hours)} onInput={e => setP({ ...p, hours: +e.currentTarget.value })} /></label>
      <div class="chips" role="group" aria-label={t('try_skill')}><span>{t('try_skill')}</span>{([0, 1, 2, 3] as Level[]).map(n => <button key={n} type="button" aria-pressed={p[k] === n} onClick={() => setP({ ...p, [k]: n })}>{t(('lv' + n) as Key)}</button>)}</div></div>
    {flat ? null : <div class="try-view"><canvas ref={canvas} aria-hidden="true" /></div>}
    <p class="try-out" role="status"><strong>{r.odds ? pct(r.odds) : pct(0)}</strong> {wins ? t('try_win', { n: num(TRIES), k: num(wins) }) : t('try_win0', { n: num(TRIES) })} {t('odds_value', { ev: usd(r.value), hr: usd(r.perHour, true) })}</p>
    {changed ? <button type="button" onClick={() => { set({ profile: { ...st.profile, hours: p.hours, [k]: p[k] }, ready: true }); toast(t('try_saved')); }}>{t('try_save')}</button> : null}
  </div>;
}
