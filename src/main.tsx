import '@fontsource-variable/archivo/wdth.css';
import './styles.css';
import { Component, render, type ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Contest, Data } from './types';
import { current, detect, setText, t, title, use, when, type Lang } from './i18n';
import type { Key } from './i18n/en';
import { load, words } from './lib/data';
import { rate } from './lib/find';
import { phone, syncReminders, wire } from './lib/native';
import { countVisits } from './lib/visits';
import { score } from './lib/score';
import { get, isSaved, set, useStore } from './lib/store';
import { onToast, type ToastAct } from './ui/bits';
import { Detail } from './ui/Detail';
import { Find } from './ui/Find';
import { Mine, Settings, You, YouthPage } from './ui/Pages';

const TABS: [string, Key][] = [['find', 'nav_find'], ['you', 'nav_you'], ['youth', 'nav_youth'], ['track', 'nav_track'], ['profile', 'nav_more']];
const ICON: Record<string, string> = { find: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13Zm5 11.5L21 21', you: 'M4 20c1-5 4-7 8-7s7 2 8 7M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z', youth: 'M12 4 2.5 9 12 14l9.5-5L12 4ZM6 11v5c3 3 9 3 12 0v-5', track: 'M6 3h12v18l-6-5-6 5V3Z', profile: 'M4 7h9m5 0h2M4 17h2m5 0h9M13 4v6M9 14v6' };
const route = () => { try { return decodeURIComponent(location.hash.slice(1)) || 'find'; } catch { return 'find'; } };
const minute = () => Math.floor(Date.now() / 6e4) * 6e4;

class Guard extends Component<{ children: ComponentChildren; at: string }, { bad: boolean }> {
  state = { bad: false };
  componentDidCatch(e: unknown) { console.error(e); this.setState({ bad: true }); }
  componentDidUpdate(p: { at: string }) { if (p.at !== this.props.at && this.state.bad) this.setState({ bad: false }); }
  render() { return this.state.bad ? <section class="hello" role="alert"><p>{t('crash')}</p><button type="button" onClick={() => location.reload()}>{t('reload')}</button></section> : this.props.children; }
}

function App() {
  const st = useStore(), [at, setAt] = useState(route), [data, setData] = useState<Data | null>(null), [fail, setFail] = useState(false), [offline, setOffline] = useState(false), [now, setNow] = useState(minute), [note, setNote] = useState<{ m: string; a?: ToastAct } | null>(null), [tick, lang] = useState(0), [since] = useState(() => get().seen), places = useRef<Record<string, number>>({}), last = useRef(at);
  const start = () => { setFail(false); load(setData).then(r => setOffline(r.offline)).catch(() => setFail(true)); };
  useEffect(() => {
    start();
    const go = () => { places.current[last.current] = scrollY; const n = route(); last.current = n; setAt(n); setNow(minute()); };
    const wake = () => { if (document.visibilityState === 'visible') { setNow(minute()); const d = Date.parse(get().seen); if (Date.now() - d > 6 * 36e5) start(); } };
    addEventListener('hashchange', go); document.addEventListener('visibilitychange', wake); addEventListener('online', start);
    const tick = setInterval(() => setNow(minute()), 6e4);
    let hide = 0; onToast((m, a) => { clearTimeout(hide); setNote({ m, a }); hide = window.setTimeout(() => setNote(null), a ? 7000 : 3500); });
    void wire(id => { location.hash = 'c-' + id; }, () => { if (route() === 'find') return false; history.back(); return true; });
    return () => { removeEventListener('hashchange', go); document.removeEventListener('visibilitychange', wake); removeEventListener('online', start); clearInterval(tick); };
  }, []);
  useEffect(() => { if (data) set({ seen: new Date().toISOString() }); }, [data]);
  useEffect(() => { if (st.theme) document.documentElement.dataset.theme = st.theme; else if (get().theme === '' && document.documentElement.dataset.own) delete document.documentElement.dataset.theme; if (st.theme) document.documentElement.dataset.own = '1'; }, [st.theme]);
  const talk = current();
  useEffect(() => { if (data) void words(talk).then(x => { setText(talk, x); lang(n => n + 1); }); }, [data, talk]);
  const byId = useMemo(() => new Map<string, Contest>(data ? [...data.contests, ...data.bounties, ...data.youth, ...data.team].map(c => [c.id, c]) : []), [data]);
  const all = useMemo(() => (data ? rate(data, st.profile, now) : []), [data, st.profile, now, tick]);
  useEffect(() => { if (data) syncReminders(byId); }, [data, st.tracked, st.remind]);
  const one = at.startsWith('c-') ? byId.get(at.slice(2)) : undefined, tab = TABS.some(x => x[0] === at) ? at : at.startsWith('c-') ? '' : 'find';
  useEffect(() => { scrollTo(0, at.startsWith('c-') ? 0 : places.current[at] || 0); if (one) document.getElementById('top')?.focus({ preventScroll: true }); document.title = one ? `${title(one)} | ${t('app')}` : t('app'); }, [at, !!data]);
  const setLang = async (l: Lang) => { await use(l); set({ lang: l }); lang(n => n + 1); };
  const age = data ? (now - Date.parse(data.meta.updated)) / 36e5 : 0;
  return <>
    <a class="skip" href="#main" onClick={e => { e.preventDefault(); document.getElementById('main')?.focus(); }}>{t('skip')}</a>
    <div class="top"><div class="in"><a class="brand" href="#find">{t('app')}</a><nav aria-label={t('app')}>{TABS.map(([k, l]) => <a key={k} href={'#' + k} aria-current={tab === k ? 'page' : undefined}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICON[k]} /></svg><span>{t(l)}</span></a>)}</nav></div></div>
    <main id="main" tabIndex={-1}>
      {!isSaved() ? <p class="note stop" role="alert">{t('no_save')}</p> : null}
      {data && (offline || age > 48) ? <p class="note" role="status">{t(age > 48 ? 'old' : 'offline', { when: when(data.meta.updated) })}</p> : null}
      {!data ? fail ? <section class="hello" role="alert"><p>{t('load_fail')}</p><button type="button" class="go" onClick={start}>{t('retry')}</button></section> : <p class="boot" role="status">{t('loading')}</p>
        : <Guard at={at}>{tab === 'you' ? <You all={all} since={since} /> : tab === 'youth' ? <YouthPage data={data} now={now} /> : tab === 'track' ? <Mine byId={byId} now={now} /> : tab === 'profile' ? <Settings data={data} setLang={l => void setLang(l)} />
          : at.startsWith('c-') ? <><button type="button" class="quiet back" onClick={() => (history.length > 1 ? history.back() : (location.hash = 'find'))}>{t('back')}</button>{one ? <Detail c={one} s={score(one, one.youth ? { ...st.profile, minor: 'no', student: 'yes' } : st.profile, now)} /> : <p>{t('my_gone')}</p>}</>
          : <Find all={all} head={<><h1>{t('tagline')}</h1><p>{t('updated', { when: when(data.meta.updated) })}</p></>} />}</Guard>}
    </main>
    <div class="toast" role="status" aria-live="polite">{note ? <p>{note.m}{note.a ? <button type="button" onClick={() => { note.a!.run(); setNote(null); }}>{note.a.label}</button> : null}</p> : null}</div>
  </>;
}
void use(get().lang || detect()).catch(() => use('en')).then(() => { const el = document.getElementById('app')!; el.textContent = ''; render(<App />, el); countVisits(); if ('serviceWorker' in navigator && !phone && self === top && import.meta.env.PROD && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').catch(() => undefined); });
