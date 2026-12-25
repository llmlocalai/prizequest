// Drives the built app in Chrome: every screen, six languages, two sizes, offline, damaged storage, a failed download. Usage: node e2e/run.mjs [--shots folder]
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { extname, join } from 'node:path';
import { chromium } from 'playwright-core';
import { AxeBuilder } from '@axe-core/playwright';

const root = new URL('../dist/', import.meta.url).pathname, at = process.argv.indexOf('--shots'), shots = at > 0 ? process.argv[at + 1] : '';
if (shots) mkdirSync(shots, { recursive: true });
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const CSP = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8')).headers[0].headers[0].value; // the same policy as the live site
const server = createServer((q, r) => { if (q.url === '/host.html') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(`<!doctype html><title>host</title><iframe title="app" src="${url}" sandbox="allow-scripts allow-same-origin allow-popups allow-forms" style="width:100%;height:760px"></iframe>`); } const p = join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!p.startsWith(root) || !existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPE[extname(p)] || 'application/octet-stream', 'content-security-policy': q.headers['sec-fetch-dest'] === 'iframe' ? CSP.replace(/; frame-ancestors.*/, '') : CSP }); r.end(readFileSync(p)); }).listen(0);
await new Promise(ok => server.once('listening', ok));
const url = `http://127.0.0.1:${server.address().port}/`, fails = [], note = (ok, m) => { console.log((ok ? 'ok    ' : 'FAIL  ') + m); if (!ok) fails.push(m); };
const exe = process.env.CHROME || ['/opt/pw-browsers/chromium', '/usr/bin/google-chrome'].find(existsSync);
const browser = await chromium.launch({ executablePath: exe, args: ['--no-sandbox', '--no-proxy-server', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', ...(process.env.CHROME_ARGS || '').split(' ').filter(Boolean)] });
const data = JSON.parse(readFileSync(join(root, 'data/contests.json'), 'utf8')), rich = data.find(c => c.status === 'proof' && c.usd && c.rules?.sends && c.due > new Date(Date.now() + 9 * 864e5).toISOString()) || data[5];

async function open(size, opts = {}) {
  const ctx = await browser.newContext({ viewport: size, locale: 'en-US', timezoneId: 'America/New_York', permissions: ['clipboard-read', 'clipboard-write'], hasTouch: size.width < 600, ...opts }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(String(e))); page.on('console', m => m.type() === 'error' && !/404|ERR_FAILED/.test(m.text()) && errors.push(m.text()));
  return { ctx, page, errors };
}
const go = async (page, hash) => { await page.evaluate(h => { location.hash = h; }, hash); await page.waitForTimeout(120); };
const wide = page => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const axe = async (page, name) => { const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze(); note(!r.violations.length, `accessibility, ${name}` + r.violations.map(v => `\n      ${v.id} (${v.nodes.length}): ${v.nodes[0].html.slice(0, 140)} ${v.nodes[0].failureSummary?.split('\n')[1] || ''}`).join('')); };
const has3d = p => p.waitForSelector(".map canvas.live", { timeout: 15000 });
const SCREENS = ['find', 'you', 'youth', 'track', 'profile', 'c-' + rich.id];

async function journey() {
  const { ctx, page, errors } = await open({ width: 1280, height: 860 }), t0 = Date.now();
  await page.goto(url); await page.waitForSelector('.row'); note(Date.now() - t0 < 4000, `first list in ${Date.now() - t0} ms`);
  const count = () => page.locator('.count').innerText();
  const before = await count(); await page.fill('#q', 'kaggle'); await page.waitForFunction(b => document.querySelector('.count').innerText !== b, before); note(true, `search: ${await count()}`);
  await page.fill('#q', 'zzzzqq'); await page.waitForFunction(() => !document.querySelector('.row')); note((await count()).startsWith('No contest'), 'empty search explains itself');
  await page.getByRole('button', { name: 'Clear filters' }).click(); await page.waitForSelector('.row');
  await page.getByRole('button', { name: 'Closing soonest' }).click(); const n = await page.locator('.row .left b').allInnerTexts(), u = await page.locator('.row .left span').allInnerTexts(), days = n.map((x, i) => (u[i].includes('hour') ? 0 : +x)); note(days.every((x, i) => !i || x >= days[i - 1]), 'closing soonest is in order');
  await page.getByRole('button', { name: 'Filters', exact: true }).click(); await page.selectOption('#f-region', 'mideast'); await page.waitForTimeout(80); note(/^\d+ of/.test(await count()), `Middle East: ${await count()}`);
  await page.getByRole('button', { name: 'Clear filters' }).click(); await page.getByRole('button', { name: 'Table', exact: true }).click(); note(await page.locator('table tbody tr').count() === 30, 'table view'); await page.getByRole('button', { name: 'Board', exact: true }).click();
  await page.locator('.row').first().getByRole('button', { name: /^Hide/ }).click(); await page.getByRole('button', { name: 'Undo' }).click(); note(await page.evaluate(() => Object.keys(JSON.parse(localStorage['prize-watch-app']).hidden).length === 0), 'hide and undo');
  await go(page, 'c-' + rich.id); note((await page.locator('h1').innerText()) === rich.title[0], `contest page opens by address: ${rich.id}`); note(await page.evaluate(() => document.activeElement.id === 'top'), 'focus moves to the contest title');
  await page.getByRole('button', { name: 'Plan my entry' }).click(); note(await page.locator('.three li').count() === 3 && await page.locator('.steps li').count() >= 5, 'plan has three deciding points and steps');
  await page.locator('.steps input').first().check(); await page.fill('#note', 'my note'); await page.reload(); await page.waitForSelector('.steps'); note(await page.locator('.steps input').first().isChecked() && await page.inputValue('#note') === 'my note', 'plan and note survive a reload');
  const ask = await page.getByRole('link', { name: 'Work on it with Claude' }).getAttribute('href'); note(ask.startsWith('https://claude.ai/new?q=') && !decodeURIComponent(ask).includes('my note'), 'Claude link carries facts, not notes');
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Add to calendar' }).click()]); note(file.suggestedFilename() === 'prize-watch.ics', 'calendar file downloads');
  await go(page, 'you'); note(await page.getByRole('link', { name: 'Set up my profile' }).count() === 1, 'for you asks for a profile first');
  await go(page, 'profile'); await page.selectOption('#p-apps', '3'); await page.selectOption('#p-place', 'us'); await page.selectOption('#p-resident', 'yes'); await go(page, 'you'); note(await page.locator('.row').count() >= 8, 'for you ranks after the profile'); note(await page.locator('.row .tags .stop').count() === 0, 'for you leaves out contests that are closed to the person');
  await go(page, 'track'); note(await page.locator('.mine').count() === 1, 'tracked contest is listed');
  await go(page, 'profile'); await page.getByRole('button', { name: 'Copy a backup' }).click(); await page.waitForTimeout(80); const b = await page.evaluate(() => navigator.clipboard.readText()); await page.getByRole('button', { name: 'Delete everything' }).click(); await page.getByRole('button', { name: 'Delete', exact: true }).click(); await go(page, 'track'); note(await page.locator('.mine').count() === 0, 'delete everything'); await go(page, 'profile'); await page.fill('#p-import', b); await page.locator('form button').click(); await go(page, 'track'); note(await page.locator('.mine').count() === 1, 'backup restores');
  await go(page, 'c-not-there'); note(/No longer listed/.test(await page.locator('main').innerText()), 'unknown address explains itself');
  note(!errors.length, 'no script errors on the journey ' + errors.join(' | ')); await ctx.close();
}
async function languages(size, name) {
  const { ctx, page, errors } = await open(size); await page.goto(url); await page.waitForSelector('.row');
  for (const l of ['en', 'zh', 'es', 'fr', 'ar', 'hi']) {
    await page.evaluate(l => { const k = 'prize-watch-app', s = JSON.parse(localStorage[k]); s.lang = l; s.ready = true; localStorage[k] = JSON.stringify(s); history.replaceState(null, '', '#find'); }, l); await page.reload(); await page.waitForSelector('.row');
    const over = []; for (const s of SCREENS) { await go(page, s); const w = await wide(page); if (w > 0) over.push(`${s} by ${w}px`); if (shots && (l === 'en' || (l === 'ar' && s !== 'track') || (l === 'zh' && s === 'find'))) await page.screenshot({ path: `${shots}/${name}-${l}-${s.slice(0, 5)}.png` }); if (/\{\w+\}/.test(await page.locator('main').innerText())) over.push(s + ' shows a raw placeholder'); }
    note(!over.length && await page.evaluate(l => document.documentElement.dir === (l === 'ar' ? 'rtl' : 'ltr'), l), `${name} ${l}: every screen fits ${over.join(', ')}`);
  }
  note(!errors.length, `${name}: no script errors ` + errors.slice(0, 2).join(' | ')); await ctx.close();
}
async function access() {
  for (const [size, scheme] of [[{ width: 390, height: 844 }, 'dark'], [{ width: 1280, height: 860 }, 'light']]) { const { ctx, page } = await open(size, { colorScheme: scheme }); await page.goto(url); await page.waitForSelector('.row'); for (const s of SCREENS) { await go(page, s); await axe(page, `${scheme} ${size.width}px ${s.slice(0, 6)}`); }
    if (size.width < 600) { await go(page, 'find'); const small = await page.evaluate(() => [...document.querySelectorAll('button,select,input,.acts a,nav a')].filter(e => { const r = e.getBoundingClientRect(); return r.width && e.type !== 'checkbox' && (r.height < 44 || r.width < 40); }).map(e => e.outerHTML.slice(0, 90))); note(!small.length, 'touch targets are 44px ' + small.slice(0, 3)); } await ctx.close(); }
}
async function three() {
  const { ctx, page, errors } = await open({ width: 1100, height: 900 }), openNow = () => page.locator('.map-time label span').innerText();
  await page.goto(url); await has3d(page); await page.waitForTimeout(2500); const wide3d = await page.evaluate(() => document.querySelector('.map canvas').width); note(wide3d >= 1000, 'the 3D map draws at full size');
  await page.locator('.map canvas').focus(); await page.keyboard.press('ArrowRight'); const name = await page.locator('.map-card h2').innerText(); note(name === await page.locator('.row h3').first().innerText(), 'arrow keys pick the first contest of the list'); await page.keyboard.press('ArrowRight'); note(await page.locator('.map-card h2').innerText() !== name, 'arrow keys move on');
  await page.waitForTimeout(700); const tag = await page.locator('.map-tags b').first().boundingBox(); await page.keyboard.press('Escape'); await page.mouse.click(tag.x + tag.width / 2, tag.y + tag.height + 14); await page.waitForTimeout(300); note(await page.locator('.map-card .go').count() === 1, 'a click on a block picks it');
  const a = await openNow(); await page.locator('#map-day').fill('30'); const b = await openNow(); note(a !== b && b.startsWith('In 30 days'), `time slider: ${a} / ${b}`); await page.locator('#map-day').fill('0');
  await page.fill('#q', 'kaggle'); await page.waitForTimeout(700); note(/Today: \d\d still/.test(await openNow()), 'the map follows the search: ' + await openNow()); await page.fill('#q', '');
  const box = await page.locator('.map canvas').boundingBox(); await page.mouse.move(box.x + 300, box.y + 200); await page.mouse.down(); await page.mouse.move(box.x + 500, box.y + 240, { steps: 4 }); await page.mouse.up(); const y = await page.evaluate(() => scrollY); await page.mouse.wheel(0, 300); await page.waitForTimeout(300); note(await page.evaluate(() => scrollY) > y, 'the wheel still scrolls the page over the map'); await page.evaluate(() => scrollTo(0, 0));
  await page.getByRole('button', { name: 'Hide 3D map' }).click(); await page.reload(); await page.waitForSelector('.row'); note(await page.locator('.map').count() === 0, 'hiding the map is remembered'); await page.getByRole('button', { name: 'Show 3D map' }).click(); await has3d(page); note(true, 'the map comes back');
  await go(page, 'c-' + rich.id); const out = () => page.locator('.try-out').innerText(), before = await out(); await page.locator('#try-hours').fill('50'); await page.getByRole('button', { name: 'Expert' }).click(); note(before !== await out(), `odds change with hours and skill: ${(await out()).slice(0, 60)}`); if (shots) { await page.locator('.odds').scrollIntoViewIfNeeded(); await page.waitForTimeout(1500); await page.locator('.odds').screenshot({ path: `${shots}/try.png` }); }
  await page.getByRole('button', { name: 'Use this in my profile' }).click(); note(await page.evaluate(() => JSON.parse(localStorage['prize-watch-app']).profile.hours) === 50, 'the numbers can be kept in the profile'); note(!errors.length, '3D: no script errors ' + errors.join(' | ')); await ctx.close();
  const x = await open({ width: 390, height: 844 }); await x.page.addInitScript(() => { const f = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...r) { return /webgl/.test(k) ? null : f.call(this, k, ...r); }; }); await x.page.goto(url); await x.page.waitForSelector('.row'); note(await x.page.locator('.map').count() === 0 && await x.page.locator('h1').count() === 1, 'a device without 3D gets the plain list'); await go(x.page, 'c-' + rich.id); note(await x.page.locator('.try-out').count() === 1 && await x.page.locator('.try canvas').count() === 0, 'and the odds as numbers'); note(!x.errors.length, 'without 3D: no script errors ' + x.errors.join(' | ')); await x.ctx.close();
}
async function framed() {
  const { ctx, page, errors } = await open({ width: 1000, height: 800 }), host = url.replace('127.0.0.1', 'localhost');
  await page.goto(host + 'host.html'); const f = page.frameLocator('iframe'); await f.locator('.row h3 a').first().click(); await f.locator('.detail').waitFor();
  note(await f.getByRole('link', { name: 'Add to calendar' }).count() + await f.getByRole('link', { name: 'Open official page' }).count() >= 1 && await f.getByRole('button', { name: 'Add to calendar' }).count() === 0, 'inside another page, buttons that would be blocked become links'); note(!errors.length, 'inside another page: no script errors ' + errors.join(' | ')); await ctx.close();
}
async function trouble() {
  let x = await open({ width: 390, height: 844 }); await x.page.addInitScript(() => { localStorage['prize-watch-app'] = '{"view":5,"tracked":[1],"profile":"x","lang":7}'; }); await x.page.goto(url); await x.page.waitForSelector('.row'); note(!x.errors.length, 'damaged storage is repaired'); await x.ctx.close();
  x = await open({ width: 390, height: 844 }); await x.page.goto(url); await x.page.waitForSelector('.row'); await x.page.waitForTimeout(400); await x.ctx.route('**/data/**', r => r.abort()); await x.page.reload(); await x.page.waitForSelector('.row'); note(true, 'keeps the last list when the data cannot be downloaded'); await x.ctx.close();
  x = await open({ width: 390, height: 844 }); await x.ctx.route('**/data/**', r => r.abort()); await x.page.goto(url); await x.page.waitForSelector('[role=alert]'); await x.ctx.unroute('**/data/**'); await x.page.getByRole('button', { name: 'Try again' }).click(); await x.page.waitForSelector('.row'); note(true, 'first load failure offers a retry that works'); await x.ctx.close();
}
const only = process.env.ONLY;
const jobs = { journey, phone: () => languages({ width: 360, height: 740 }, 'phone'), desk: () => languages({ width: 1280, height: 860 }, 'desk'), access, three, framed, trouble };
await Promise.all(Object.entries(jobs).filter(([k]) => !only || only.split(',').includes(k)).map(([k, f]) => f().catch(e => note(false, `${k} stopped: ${String(e).slice(0, 500)}`))));
await browser.close(); server.close();
console.log(fails.length ? `\n${fails.length} failed` : '\nall passed'); process.exit(fails.length ? 1 : 0);
