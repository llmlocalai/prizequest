import type { Contest } from '../types';
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/[,;]/g, m => '\\' + m).replace(/\r?\n/g, '\\n');
const at = (d: string | number) => new Date(d).toISOString().replace(/[-:]|\.\d{3}/g, '');
// Calendar lines may be at most 75 bytes, counted in UTF-8, and a character must not be cut in half.
function fold(l: string) { const out: string[] = []; let cur = '', n = 0; for (const ch of l) { const b = new TextEncoder().encode(ch).length; if (n + b > 73) { out.push(cur); cur = ' '; n = 1; } cur += ch; n += b; } return [...out, cur].join('\r\n'); }
export function calendar(items: { c: Pick<Contest, 'id' | 'url'>; title: string; due: string; text: string }[], now: number) {
  const ev = items.flatMap(({ c, title, due, text }) => ['BEGIN:VEVENT', `UID:${esc(c.id)}@prize-watch`, `DTSTAMP:${at(now)}`, `DTSTART:${at(Date.parse(due) - 36e5)}`, `DTEND:${at(due)}`, `SUMMARY:${esc(title)}`, `DESCRIPTION:${esc(text)}`, `URL:${c.url}`,
    ...[7, 2].flatMap(d => ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(title)}`, `TRIGGER:-P${d}D`, 'END:VALARM']), 'END:VEVENT']);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Prize watch//EN', 'CALSCALE:GREGORIAN', ...ev, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
