// Translations of contest descriptions, kept by their English wording so that a changed description never shows an old translation.
//   node pipeline/text.mjs todo <language> [how many]   lists the descriptions that still need one, most useful first
//   node pipeline/text.mjs add <language> <file>        adds a JSON object of English to translation
//   node pipeline/text.mjs check                        checks every translation
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { made } from './shapes.mjs';

export const LANGS = ['es', 'fr', 'ar', 'hi'];
const HERE = fileURLToPath(new URL('./text/', import.meta.url)), file = l => `${HERE}${l}.json`;
export const read = l => (existsSync(file(l)) ? JSON.parse(readFileSync(file(l), 'utf8')) : {});
export const wanted = out => { const rank = { proof: 0, read: 1, part: 2 }, L = [...out.team, ...out.youth, ...[...out.contests].sort((a, b) => (rank[a.status] ?? 3) - (rank[b.status] ?? 3) || (b.usd || 0) - (a.usd || 0)), ...out.bounties]; return [...new Set(L.map(c => c.sum?.[0]).filter(Boolean))]; };

const SCRIPT = { ar: /[\u0600-\u06ff]/, hi: /[\u0900-\u097f]/ }, digits = s => (s.replace(/(\d)[,.\s\u00a0\u202f](?=\d{3}\b)/g, '$1').replace(/\b3D\b/g, '').match(/\d+/g) || []).map(Number).sort((a, b) => a - b).join();
// Numbers are facts: a translation must carry exactly the same ones.
export function wrong(lang, en, tr) {
  if (typeof tr !== 'string' || !tr.trim()) return 'empty';
  if (digits(en) !== digits(tr)) return `numbers differ: ${digits(en)} / ${digits(tr)}`;
  if (SCRIPT[lang] && !SCRIPT[lang].test(tr)) return 'wrong script';
  if (tr.length > en.length * 2.2 + 40) return 'much longer than the original';
  return '';
}
export const usable = (lang, out) => { const all = read(lang); return Object.fromEntries(wanted(out).map(e => [e, all[e] || made(lang, e)]).filter(([e, x]) => x && !wrong(lang, e, x))); };

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [cmd, lang, arg] = process.argv.slice(2), data = k => JSON.parse(readFileSync(new URL(`../public/data/${k}.json`, import.meta.url), 'utf8'));
  if (cmd !== 'check' && !LANGS.includes(lang)) { console.error('Languages: ' + LANGS.join(', ')); process.exit(1); }
  if (cmd === 'todo') { const have = read(lang); console.log(JSON.stringify(wanted({ team: data('team'), youth: data('youth'), contests: data('contests'), bounties: [] }).filter(e => !have[e] && !made(lang, e)).slice(0, +arg || 60), null, 1)); }
  if (cmd === 'add') writeFileSync(file(lang), JSON.stringify({ ...read(lang), ...JSON.parse(readFileSync(arg, 'utf8')) }, null, 1) + '\n');
  if (cmd === 'add' || cmd === 'check') { let n = 0; for (const l of LANGS) for (const [e, x] of Object.entries(read(l))) { const w = wrong(l, e, x); if (w) { n++; console.log(`${l}  ${w}\n    ${e}\n    ${x}`); } } console.log(n ? `${n} to fix` : 'all translations pass'); process.exitCode = n ? 1 : 0; }
}
