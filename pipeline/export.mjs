// Turns the research files into the neutral data set the apps ship. It never edits its input.
// Usage: node pipeline/export.mjs <research site folder> <output folder> [--now ISO]
// It fails, and writes nothing, when the input looks broken or when personal wording is found.
import { LANGS, usable, wanted } from './text.mjs';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gate } from './gate.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const read = p => JSON.parse(readFileSync(p, 'utf8'));
// Wording that would point at one person. Fix the text at its source; never loosen this list.
// Names to keep out are never written here: PRIVATE_WORDS points to a file outside this repository, one word or pattern on each line.
const NAMES = process.env.PRIVATE_WORDS ? readFileSync(process.env.PRIVATE_WORDS, 'utf8').split('\n').map(x => x.trim()).filter(Boolean) : [];
export const PRIVATE = NAMES.length ? new RegExp(`\\b(${NAMES.join('|')})\\b`, 'i') : /$^/;
export const PERSONAL = /\b(my son|your son|my profile|your profile|your (?:laptop|ethics office|son|daughter)|\d+-year-old son)\b|你的(?:儿子|女儿|道德办公室|笔记本)/i;

const list = v => (Array.isArray(v) ? v : []);
const tidy = s => (typeof s === 'string' ? s.replace(/([:：]) ?[:：] ?/g, '$1 ') : s);
const pair = (en, zh) => ((en = tidy(en)), (zh = tidy(zh)), en ? (zh && zh !== en ? [en, zh] : [en]) : undefined);
// A feed without a duration says "0 hours".
const timed = s => whole(s?.replace(/, 0 hours(?=\.)|，时长 0 小时/, ''));
// Some feeds cut a long description in the middle of a word. Keep the whole sentences only.
export const whole = s => (!s || s.length < 130 || /[.!?。！？)）"”…]\s*$/.test(s) ? s : s.match(/^.*(?:[.!?](?=\s)|[。！？])/s)?.[0] || s);
const http = u => (/^https?:\/\//.test(u || '') ? u : '');
const clean = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== '' && v !== false && !(Array.isArray(v) && !v.length) && !(typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length)));

function facts(v) {
  const f = {};
  for (const [k, x] of Object.entries(v?.f || {})) if (Array.isArray(x) && x[0]) f[k] = [tidy(x[0]), tidy(x[1] || ''), x[2] || ''].filter((s, i, a) => i < 2 || s).slice(0, a3(x));
  return f;
}
const a3 = x => (x[2] ? 3 : x[1] ? 2 : 1);

export function convert(c, now) {
  const z = c.zh || {}, v = c.v || {}, f = facts(v), lim = c.lim || {};
  const o = {
    id: c.id.replace(/[^\w.-]/g, '_'), title: pair(c.title, z.title), org: pair(c.org, z.org), on: c.on, sum: pair(timed(v.is?.[0] || c.summary), timed(v.is?.[1] || z.summary)),
    url: http(c.url), kind: c.kind || 'contest', topics: list(c.topics), cat: c.cat, region: c.region, due: c.due || undefined,
    dueKind: c.dueKind, submit: c.submit && c.submit !== c.due ? c.submit : undefined, start: c.start, added: c.added, hours: c.hours || undefined, reg: c.reg ?? undefined,
    field: c.field || undefined, basis: c.fieldKind, usd: c.usd || undefined, slots: list(c.slots), split: c.splitGuess ? 1 : undefined, most: c.most || undefined,
    elig: c.elig || 'open', restrict: pair(c.restrict, z.restrict), local: c.regional ? 1 : undefined, fed: c.fed || undefined,
    learn: c.agentic || undefined, good: c.impact || undefined, prize: pair(c.prize, z.prize), who: pair(c.who, z.who), source: c.source,
    rules: clean({ sends: list(lim.s), team: lim.t, work: lim.w, ai: lim.a, key: lim.k?.en ? pair(lim.k.en, lim.k.zh) : undefined }),
    facts: f, src: list(v.src).filter(http), readOn: v.on, live: v.live ? 1 : undefined, raw: v.s, miss: list(v.miss), why: v.why,
    was: v.ch && Object.keys(v.ch).length ? v.ch : undefined, wasOn: v.chOn,
  };
  const g = gate(o, now);
  delete o.raw;
  return clean({ ...o, status: g.status, flags: g.flags });
}

function youth(c, now, extra) {
  const base = convert({ ...c, elig: 'open', on: c.on || "Host's own site", source: 'Found by this agent', dueKind: c.dueKind || (c.due ? 'Submit' : 'Expected') }, now), z = c.zh || {};
  const y = {};
  for (const k of ['ages', 'edge', 'consent', 'region', 'cost', 'paper', 'aiNote', 'rule', ...extra]) if (c[k]) y[k] = pair(c[k], z[k]);
  delete base.region; delete base.who; delete base.local;
  return clean({ ...base, youth: clean({ ...y, ai: c.ai, levels: c.lv, only: c.youthOnly ? 1 : undefined, mode: c.mode }) });
}

function correct(items) {
  const byId = new Map(items.map(c => [c.id, c])), log = [];
  for (const r of read(join(here, 'corrections.json'))) {
    const c = byId.get(r.id), f = c?.v?.f;
    if (!c || !f || Object.entries(r.when).some(([k, t]) => f[k]?.[0] !== t)) { log.push(`${r.id}: no longer needed, remove it`); continue; }
    const s = r.set;
    if (s.elig) c.elig = s.elig;
    if (s.restrict) { c.restrict = s.restrict[0]; (c.zh ||= {}).restrict = s.restrict[1]; }
    if (s.dueISO) { c.due = s.dueISO; c.submit = s.submitISO || s.dueISO; if (s.dueKind) c.dueKind = s.dueKind; }
    for (const k of ['who', 'due', 'prize', 'do']) if (s[k]) f[k] = s[k];
    if ('usd' in s) { c.usd = s.usd; c.slots = s.slots; }
    if (s.prize) { c.prize = s.prize[0]; (c.zh ||= {}).prize = s.prize[1]; }
    if (s.who) { c.who = s.who[0]; (c.zh ||= {}).who = s.who[1]; }
    c.v.on = r.on;
    log.push(`${r.id}: applied`);
  }
  return log;
}

// Organiser wording that a reader found for a fact that had none. It counts only while the fact still says the same.
function evidence(items) {
  const byId = new Map(items.map(c => [c.id, c])), log = [];
  for (const r of read(join(here, 'evidence.json'))) {
    const v = byId.get(r.id)?.v, f = v?.f;
    if (!f || Object.entries(r.when).some(([k, t]) => f[k]?.[0] !== t)) { log.push(`${r.id}: the facts changed, read it again`); continue; }
    for (const [k, q] of Object.entries(r.quote)) if (!f[k][2]) f[k] = [f[k][0], f[k][1] || '', q];
    if (!v.on || v.on < r.on) v.on = r.on;
  }
  return log;
}

export function build(dir, now) {
  const d = read(join(dir, 'data.json')), y = read(join(dir, 'youth.json')), t = read(join(dir, 'teamup.json'));
  const log = [...correct(d.items), ...evidence(d.items)], open = c => !c.due || Date.parse(c.due) > now;
  const all = d.items.filter(open).map(c => convert(c, now));
  const contests = all.filter(c => c.kind !== 'bounty'), bounties = all.filter(c => c.kind === 'bounty');
  const minors = new Set(y.main);
  for (const c of contests) if (minors.has(c.id)) c.minors = 1;
  const out = {
    contests, bounties, youth: y.items.filter(open).map(c => youth(c, now, [])), team: t.items.filter(open).map(c => youth(c, now, ['adultRole', 'childRole', 'spark', 'firstStep'])),
  };
  const count = {};
  for (const c of contests) count[c.status] = (count[c.status] || 0) + 1;
  out.meta = { schema: 1, updated: d.updated, exported: new Date(now).toISOString(), contests: contests.length, bounties: bounties.length, youth: out.youth.length, team: out.team.length, status: count, removed: list(d.closed).length };
  return { out, log };
}

export function problems({ out }, now, previous) {
  const bad = [], ids = new Set();
  for (const [k, L] of Object.entries(out)) if (Array.isArray(L)) for (const c of L) {
    const at = `${k} ${c.id}`;
    if (!c.id || !c.title?.[0]) bad.push(`${at}: no id or title`);
    if (ids.has(k + c.id)) bad.push(`${at}: listed twice`); ids.add(k + c.id);
    if (!c.url) bad.push(`${at}: no usable link`);
    if (c.due && Number.isNaN(Date.parse(c.due))) bad.push(`${at}: unreadable date ${c.due}`);
    const m = JSON.stringify(c).match(PERSONAL) || JSON.stringify(c).match(PRIVATE);
    if (m) bad.push(`${at}: personal wording "${m[0]}"`);
  }
  if (out.contests.length < 300) bad.push(`only ${out.contests.length} contests`);
  if (now - Date.parse(out.meta.updated) > 72 * 36e5) bad.push(`research files are ${Math.round((now - Date.parse(out.meta.updated)) / 36e5)} hours old`);
  if (previous && out.contests.length < previous.contests * 0.8) bad.push(`contests fell from ${previous.contests} to ${out.contests.length}`);
  return bad;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [dir, dest] = process.argv.slice(2), i = process.argv.indexOf('--now'), now = i > 0 ? Date.parse(process.argv[i + 1]) : Date.now();
  const r = build(dir, now), prev = existsSync(join(dest, 'meta.json')) ? read(join(dest, 'meta.json')) : null, bad = problems(r, now, prev);
  for (const l of r.log) console.log('note', l);
  if (bad.length) { console.error('NOT WRITTEN\n' + bad.slice(0, 40).join('\n')); process.exit(1); }
  mkdirSync(dest, { recursive: true });
  // One record per line keeps daily changes readable in a diff.
  for (const [k, v] of Object.entries(r.out)) writeFileSync(join(dest, k + '.json'), Array.isArray(v) ? '[\n' + v.map(x => JSON.stringify(x)).join(',\n') + '\n]\n' : JSON.stringify(v, null, 1) + '\n');
  for (const l of LANGS) { const x = usable(l, r.out); writeFileSync(join(dest, `text-${l}.json`), JSON.stringify(x, null, 1) + '\n'); console.log(`${l}: ${Object.keys(x).length} of ${wanted(r.out).length} descriptions translated`); }
  console.log(r.out.meta);
  const n = {}; for (const c of r.out.contests) for (const f of c.flags || []) n[f] = (n[f] || 0) + 1; console.log('flags', n);
}
