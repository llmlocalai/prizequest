// Decides how far a contest's facts may be trusted. Each rule answers a mistake that an independent check found.
export const CORE = ['due', 'prize', 'who', 'do'];
export const FRESH_DAYS = 14;
const DAY = 864e5;
const LISTING = /(^|\.)(hackathonradar|aibountyradar|hackhq|mlcontests)\./i;
const host = u => { try { return new URL(u).hostname; } catch { return ''; } };
const LIMIT = /\b(?:limited to|only (?:open|available) to|open only to|must (?:be|reside|live|hold)[^.]{0,40}(?:student|resident|citizen|enrolled|national)|residing in|students? (?:only|from all colleges)|student (?:status )?verification|eligible institutes)\b/i;
const OPEN = /anyone|any (?:country|nationality)|worldwide|individuals|everyone|open to all|\b1[89] or older|aged 1[89]/i;

export function gate(c, now) {
  if (c.kind === 'bounty') return { status: 'list', flags: [] };
  const flags = [], f = c.facts || {}, raw = c.raw;
  if (raw === 'conflict') return { status: 'conflict', flags };
  if (!raw || raw === 'no' || !c.readOn || !Object.keys(f).length) return { status: 'none', flags };
  const age = (now - Date.parse(c.readOn + 'T12:00:00Z')) / DAY, left = c.due ? (Date.parse(c.due) - now) / DAY : Infinity;
  if (age > FRESH_DAYS) flags.push('stale');
  else if (left <= 7 && age > 2) flags.push('recheck');
  // A listing site is a lead, never a source.
  if (!c.src?.length || c.src.every(u => LISTING.test(host(u)))) flags.push('nosource');
  // An "anyone" label that rests on a platform setting, with no sentence from the organiser.
  if (c.live && f.who && !f.who[2] && OPEN.test(f.who[0]) && c.elig === 'open') flags.push('platform');
  // The organiser's own words limit entry, but the summary says it is open.
  if (c.elig === 'open' && !c.restrict && f.who && OPEN.test(f.who[0]) && Object.values(f).some(x => x[2] && LIMIT.test(x[2]))) flags.push('limits');
  const got = CORE.filter(k => f[k]?.[0]), bare = c.live ? [] : got.filter(k => !f[k][2]);
  if (got.length < CORE.length || c.miss?.length || raw === 'part') return { status: 'part', flags: bare.length === got.length ? [...flags, 'noquote'] : flags };
  if (bare.length) flags.push('noquote');
  return { status: flags.some(x => x !== 'recheck') ? 'read' : 'proof', flags };
}
