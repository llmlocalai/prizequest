import { Capacitor } from '@capacitor/core';
import type { Contest } from '../types';
import { t, title, when } from '../i18n';
import { calendar } from './ics';
import { get } from './store';

export const phone = Capacitor.isNativePlatform();
// Inside another site's frame the browser blocks downloads and sharing, so those buttons change to ones that work.
export const framed = (() => { try { return self !== top; } catch { return true; } })();

export async function copy(text: string): Promise<boolean> { try { await navigator.clipboard.writeText(text); return true; } catch { return false; } }
export const canShare = phone || (!framed && !!navigator.share);
export async function share(c: Contest) {
  const x = { title: title(c), text: c.due ? `${title(c)}, ${when(c.due)}` : title(c), url: c.url };
  try { if (phone) await (await import('@capacitor/share')).Share.share(x); else await navigator.share(x); } catch { /* the person closed the sheet */ }
}
const at = (d: number) => new Date(d).toISOString().replace(/[-:]|\.\d{3}/g, '');
export const google = (c: Contest) => `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title(c))}&dates=${at(Date.parse(c.due!) - 36e5)}/${at(Date.parse(c.due!))}&details=${encodeURIComponent(c.url)}`;
export async function saveCalendar(list: Contest[]) {
  const text = calendar(list.filter(c => c.due).map(c => ({ c, title: title(c), due: c.due!, text: `${t('open_page')}: ${c.url}` })), Date.now());
  if (phone) {
    const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')]);
    const f = await Filesystem.writeFile({ path: 'prize-watch.ics', data: text, directory: Directory.Cache, encoding: Encoding.UTF8 });
    try { await Share.share({ title: t('app'), files: [f.uri] }); } catch { /* closed */ }
    return;
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' })); a.download = 'prize-watch.ics'; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

const DAYS = [7, 3, 1];
export interface Note { id: number; title: string; body: string; at: Date; key: string }
// Phones allow 64 waiting notifications, so the soonest ones win.
export function reminders(items: { id: string; title: string; due?: string; stage: string }[], now: number, body: (due: string) => string): Note[] {
  return items.filter(x => x.due && ['interested', 'building'].includes(x.stage)).flatMap(x => DAYS.map(d => ({ d, x, at: Date.parse(x.due!) - d * 864e5 }))).filter(n => n.at > now).sort((a, b) => a.at - b.at).slice(0, 60)
    .map((n, i) => ({ id: i + 1, title: n.x.title, body: body(n.x.due!), at: new Date(n.at), key: n.x.id }));
}
export async function askToNotify(): Promise<boolean> { const { LocalNotifications } = await import('@capacitor/local-notifications'); return (await LocalNotifications.requestPermissions()).display === 'granted'; }
let queue: Promise<void> = Promise.resolve();
export function syncReminders(live: Map<string, Contest>) {
  if (!phone) return;
  queue = queue.then(async () => {
    const { LocalNotifications } = await import('@capacitor/local-notifications'), old = await LocalNotifications.getPending();
    if (old.notifications.length) await LocalNotifications.cancel({ notifications: old.notifications.map(n => ({ id: n.id })) });
    const s = get();
    if (!s.remind) return;
    const list = reminders(Object.entries(s.tracked).map(([id, x]) => { const c = live.get(id); return { id, title: title(c || x), due: c ? c.due : x.due, stage: x.stage }; }), Date.now(), d => t('remind_text', { date: when(d) }));
    if (list.length) await LocalNotifications.schedule({ notifications: list.map(n => ({ id: n.id, title: n.title, body: n.body, schedule: { at: n.at, allowWhileIdle: true }, extra: { id: n.key } })) });
  }).catch(e => console.warn('reminders', e));
}
export async function wire(open: (id: string) => void, back: () => boolean) {
  if (!phone) return;
  const [{ App }, { LocalNotifications }] = await Promise.all([import('@capacitor/app'), import('@capacitor/local-notifications')]);
  await App.addListener('backButton', () => { if (!back()) void App.exitApp(); });
  await LocalNotifications.addListener('localNotificationActionPerformed', e => { const id = e.notification.extra?.id; if (typeof id === 'string') open(id); });
}
