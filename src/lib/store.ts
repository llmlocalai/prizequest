import { useEffect, useState } from 'preact/hooks';
import type { Contest, Profile, Tracked } from '../types';
import type { Lang } from '../i18n';

export const SORTS = ['best', 'fit', 'win', 'few', 'prize', 'soon', 'value', 'quick', 'new', 'later', 'crowd', 'name'] as const;
export type Sort = (typeof SORTS)[number];
export interface View { q: string; sort: Sort; then: Sort | ''; list: 'cards' | 'table'; topic: string; region: string; on: string; status: string; type: string; prize: string; due: string; who: string; hours: string; few: string; enter: boolean }
export const VIEW: View = { q: '', sort: 'best', then: '', list: 'cards', topic: '', region: '', on: '', status: '', type: '', prize: '', due: '', who: '', hours: '', few: '', enter: false };
export const PROFILE: Profile = { apps: 1, ml: 1, video: 1, writing: 1, security: 1, hardware: 0, hours: 8, free: '', place: '', resident: 'unsure', student: 'no', fed: 'no', minor: 'no', money: 2, learn: 2, good: 2 };
export interface State { v: 1; lang: Lang | ''; theme: '' | 'light' | 'dark'; profile: Profile; ready: boolean; tracked: Record<string, Tracked>; hidden: Record<string, 1>; view: View; seen: string; remind: boolean; map: boolean }
const EMPTY: State = { v: 1, lang: '', theme: '', profile: PROFILE, ready: false, tracked: {}, hidden: {}, view: VIEW, seen: '', remind: false, map: true };
export const KEY = 'prize-watch-app';

const obj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const pick = <T extends object>(base: T, v: unknown): T => {
  const out = { ...base };
  if (obj(v)) for (const k of Object.keys(base) as (keyof T)[]) if (typeof v[k as string] === typeof base[k]) out[k] = v[k as string] as T[keyof T];
  return out;
};
const LEVELS = ['apps', 'ml', 'video', 'writing', 'security', 'hardware', 'money', 'learn', 'good'] as const;

// Everything read back, from this device or from a backup file, passes through here, so a damaged or hand-edited copy cannot break the app.
export function parse(raw: unknown): State {
  const s = pick(EMPTY, raw), p = pick(PROFILE, s.profile);
  for (const k of LEVELS) if (![0, 1, 2, 3].includes(p[k])) p[k] = PROFILE[k];
  p.hours = Math.min(80, Math.max(1, Math.round(p.hours) || 8));
  if (!/^\d{4}-\d\d-\d\d$/.test(p.free)) p.free = '';
  const tracked: State['tracked'] = {};
  for (const [id, t] of Object.entries(s.tracked)) if (obj(t) && Array.isArray(t.title) && typeof t.title[0] === 'string')
    tracked[id] = { stage: 'interested', since: '', ...(t as object), title: t.title as Tracked['title'], url: /^https?:/.test(String(t.url)) ? String(t.url) : '', note: String(t.note ?? '').slice(0, 4000), done: Array.isArray(t.done) ? t.done.map(String) : [] };
  const view = pick(VIEW, s.view);
  if (!SORTS.includes(view.sort)) view.sort = 'best';
  if (view.then && !SORTS.includes(view.then)) view.then = '';
  return { ...s, v: 1, profile: p, tracked, view };
}
function load(): State { try { return parse(JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { return EMPTY; } }

let state = load(), saved = true;
const subs = new Set<() => void>();
export const get = () => state;
export const isSaved = () => saved;
export function set(patch: Partial<State> | ((s: State) => Partial<State>)) {
  state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) };
  try { localStorage.setItem(KEY, JSON.stringify(state)); saved = true; } catch { saved = false; }
  subs.forEach(f => f());
}
export function useStore(): State { const [, tick] = useState(0); useEffect(() => { const f = () => tick(n => n + 1); subs.add(f); return () => { subs.delete(f); }; }, []); return state; }
// A second open tab must not overwrite the first with old data.
addEventListener?.('storage', e => { if (e.key === KEY) { state = load(); subs.forEach(f => f()); } });

export const setView = (v: Partial<View>) => set(s => ({ view: { ...s.view, ...v } }));
export function track(c: Contest, on: boolean) {
  set(s => { const t = { ...s.tracked }; if (on) t[c.id] ||= { stage: 'interested', note: '', since: new Date().toISOString(), title: c.title, url: c.url, due: c.due, done: [], seenDue: c.due }; else delete t[c.id]; return { tracked: t }; });
}
export const editTracked = (id: string, p: Partial<Tracked>) => set(s => (s.tracked[id] ? { tracked: { ...s.tracked, [id]: { ...s.tracked[id], ...p } } } : {}));
export const backup = () => JSON.stringify({ app: 'prize-watch', ...state }, null, 1);
export function restore(text: string): boolean { try { const o = JSON.parse(text); if (!obj(o) || o.app !== 'prize-watch') return false; set(parse(o)); return true; } catch { return false; } }
export const erase = () => { set({ ...EMPTY, lang: state.lang, theme: state.theme, map: state.map }); };
