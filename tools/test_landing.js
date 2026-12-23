#!/usr/bin/env node
/* Send to The Landing, checked from end to end: the built app in a phone-sized Chrome, a pretend GitHub on this machine
   that answers a web page the way the real one does, and The Landing's own tools opening what was handed over. Nothing
   here reaches the real GitHub or The Landing.

     git clone https://github.com/Hectrvictorious/the-landing ../the-landing      once, and pull it before a run
     python3 tools/build.py && node tools/test_landing.js ../the-landing          every case: about fifteen seconds
     node tools/test_landing.js ../the-landing refused again                      only these

   Needs Playwright for Node (npm i -g playwright), Chrome or its own Chromium, openssl, and python3 with cryptography,
   which The Landing's tools use. */
'use strict';
const assert = require('assert'), crypto = require('crypto'), fs = require('fs'), http = require('http'), https = require('https'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');
const ROOT = path.dirname(__dirname), THERE = path.resolve(process.argv[2] || ''), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'plant-book-test-'));
const { chromium } = (() => { try { return require('playwright'); } catch (e) { return require(path.join(execFileSync('npm', ['root', '-g']).toString().trim(), 'playwright')); } })();
const wait = ms => new Promise(r => setTimeout(r, ms)), MIN = 6e4, HOUR = 36e5, DAY = 864e5;
async function until(fn, ms, what) {
  for (const t = Date.now(); ;) { const v = await fn(); if (v) return v; if (Date.now() - t > (ms || 8000)) throw new Error('waited too long for ' + (what || fn)); await wait(60); }
}
const day = ms => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date(Date.now() + (ms || 0)));

/* ----- The pretend GitHub: the one call the app makes, starting The Landing's workflow with sealed tasks -----
   One server for every case, told apart by the number in the key. Every other address leads here too and gets nothing. */
const WORLDS = new Map(), STRAYS = new Set(), BAD_HEADERS = new Set(), keyOf = (id, kind) => 'github_pat_TEST' + id + '_' + kind + '_' + 'x'.repeat(24);
const LETS = ['authorization', 'content-type', 'if-match', 'if-modified-since', 'if-none-match', 'if-unmodified-since', 'x-requested-with'];
function github(req, res) {
  let body = ''; req.on('data', d => { body += d; }); req.on('end', () => {
    if (!/^api\.github\.com(:|$)/.test(req.headers.host)) { res.writeHead(404); return res.end(); }
    const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Expose-Headers': 'ETag, Link, Retry-After, X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Reset' };
    const send = (code, o, more) => { res.writeHead(code, Object.assign({ 'Content-Type': 'application/json; charset=utf-8' }, cors, more || {})); res.end(o ? JSON.stringify(o) : ''); };
    if (req.method === 'OPTIONS') {   // Chrome asks first; GitHub lets only these headers through from a web page
      String(req.headers['access-control-request-headers'] || '').split(',').map(x => x.trim().toLowerCase()).filter(x => x && !LETS.includes(x)).forEach(x => BAD_HEADERS.add(x));
      return send(204, null, { 'Access-Control-Allow-Methods': 'GET, POST, PATCH, PUT, DELETE', 'Access-Control-Allow-Headers': LETS.join(', ') });
    }
    const m = /^Bearer github_pat_TEST(\d+)_([a-z]+)_/.exec(req.headers.authorization || ''), W = m && WORLDS.get(m[1]);
    if (!W) return send(401, { message: 'Bad credentials' });
    W.tries++; assert.strictEqual((req.headers.referer || '') + (req.headers.cookie || ''), '');
    if (W.fail === 'silent') return req.socket.destroy();
    if (W.fail) return send(...W.fail);
    if (m[2] === 'dead') return send(401, { message: 'Bad credentials' });
    if (m[2] === 'narrow') return send(403, { message: 'Resource not accessible by personal access token' });
    const o = JSON.parse(body), taps = o.inputs && o.inputs.taps;
    if (req.method !== 'POST' || req.url !== '/repos/Hectrvictorious/the-landing/actions/workflows/site.yml/dispatches' || o.ref !== 'main' || Object.keys(o.inputs).join() !== 'taps' || taps.length > 65535) return send(422, { message: 'Unexpected inputs provided' });
    W.handed.push(JSON.parse(taps)); if (W.works) W.copy.push(...JSON.parse(taps));
    send(204);
  });
}

/* ----- The site and the phone ----- */
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png' };
function site(req, res) {
  const f = path.join(ROOT, 'site', decodeURIComponent(req.url.split('?')[0]).replace(/^\/Gardyn-Plant-Book\/?/, '') || 'index.html');
  fs.readFile(f, (e, b) => { res.writeHead(e ? 404 : 200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(e ? '' : b); });
}
const listen = s => new Promise(ok => s.listen(0, '127.0.0.1', () => ok(s.address().port)));
let BROWSER, SITE;
class World {
  constructor(id) { Object.assign(this, { id, raw: crypto.randomBytes(32).toString('base64url'), key: keyOf(id, 'good'), errs: [], tries: 0, handed: [], copy: [], works: true, fail: null }); WORLDS.set(id, this); }
  /* The app on a phone where The Landing is set up: its key, its GitHub key, and what was sent before. */
  async page(tasks, has, more) {
    const c = this.phone = await BROWSER.newContext(Object.assign({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, timezoneId: 'America/New_York', serviceWorkers: 'block', acceptDownloads: true }, more || {}));
    if (this.now) await c.clock.install({ time: this.now });
    c.setDefaultTimeout(8000); await c.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    c.on('request', r => { const h = new URL(r.url()).host; if (!/^localhost:|^api\.github\.com$|^fonts\.|^$/.test(h)) STRAYS.add(h); });
    await c.route(/^http:\/\/localhost:\d+\/the-landing\//, r => /sync\.json/.test(r.request().url()) ? r.fulfill({ json: { v: 1, events: this.copy } }) : r.fulfill({ contentType: 'text/html', body: '<title>The Landing</title>' }));
    const all = Object.assign({ 'tl.key': this.raw, 'tl.gh': { key: this.key, ok: 1 }, 'pb:landing': { v: 1, sent: tasks || [] }, 'pb:care': { topoff: day(-3 * DAY) } }, has || {});
    await c.addInitScript(s => { if (!/^http/.test(location.protocol) || localStorage.getItem('seeded')) return; localStorage.setItem('seeded', '1'); for (const k in s) if (s[k] !== null) localStorage.setItem(k, JSON.stringify(s[k])); }, all);
    return this.tab('#care');
  }
  async tab(hash) { const p = await this.phone.newPage(); p.on('pageerror', e => this.errs.push(String(e))); await p.goto(SITE + (hash || '')); await p.waitForSelector('.tab[aria-selected="true"]'); return p; }
  /* The Landing's own tools take what was handed over: its workflow's check, then its agent's. */
  take() {
    const out = execFileSync('python3', ['-B', '-c', 'import json, sys\nsys.path.insert(0, sys.argv[1])\nimport landing_sync as L, take_taps as T\nkey = L.Key(sys.argv[2]); envs = json.load(sys.stdin); good = [e for e in envs if T.valid(e, key.fp)]\nops = [json.loads(raw) for g, raw in L.open_groups(key, good, "o")]\nprint(json.dumps({"bad": len(envs) - len(good), "ops": ops, "why": [L.check_op(o, {}) for o in ops]}))',
      path.join(THERE, 'tools'), this.raw], { input: JSON.stringify(this.handed.flat()) });
    const r = JSON.parse(out); assert.deepStrictEqual([r.bad, r.why.filter(Boolean)], [0, []], 'The Landing takes every one'); return r.ops;
  }
}
/* A task as the app keeps it. `ago` is how long since it was written. */
function task(t, ago, st, more) {
  const at = Date.now() - ago, x = Object.assign({ id: crypto.randomBytes(12).toString('base64url'), ts: at, p: 'inbox/' + crypto.randomBytes(15).toString('base64url'), t, due: day(-ago), time: '', repeat: '', from: 'own', st }, more || {});
  x.d = { at: new Date(at).toISOString(), day: day(-ago), handled: false, kind: 'capture', text: 'Reminder: ' + t + '. From the Plant Book, for the Gardyn towers.', ref: 'add/reminder', value: JSON.stringify({ t, due: x.due, time: x.time, repeat: x.repeat }) };
  return x;
}
const get = (p, k) => p.evaluate(x => JSON.parse(localStorage.getItem(x) || 'null'), k), sent = async p => (await get(p, 'pb:landing')).sent, states = async p => (await sent(p)).map(x => x.st).join();
const card = async p => (await p.innerText('#landCard')).replace(/\s+/g, ' '), reads = (p, rx) => until(async () => rx.test(await card(p)), 8000, rx + ' in the card'), said = async p => (await p.innerText('#sheetIn .mu-st')).replace(/\s+/g, ' ');
const write = async (p, t) => { await p.click('#landCard [data-act="lnNew"]'); await p.fill('#lnT', t); await p.click('[data-act="lnSend"]'); }, done = p => p.click('[data-act="lnDone"]');
/* The Landing saving a GitHub key in another tab, the way it does when one is pasted in. */
const paste = async (W, key) => { const q = await W.phone.newPage(); await q.goto(SITE + 'manifest.json'); await q.evaluate(k => localStorage.setItem('tl.gh', JSON.stringify({ key: k })), key); await q.close(); };

const CASES = {
  /* What goes out is the note The Landing's own reminder form writes, and it's followed until it's there. */
  async sends(W) {
    W.works = false; const p = await W.page(); await p.locator('#rhythm [data-act="lnCare"]').first().click(); await p.fill('#lnT', 'Tank Refresh, “the” <big> one 🌱'); await p.click('[data-act="lnTime"][data-v="evening"]'); await p.click('[data-act="lnRep"][data-v="weekly"]'); await p.click('[data-act="lnSend"]');
    await until(async () => /Sent for/.test(await said(p))); const [o] = W.take(), x = (await sent(p))[0]; assert.strictEqual(W.handed.length, 1);
    assert.deepStrictEqual([o.id, o.ts, o.w, o.p, Object.keys(o.d).sort().join()], [x.id, x.ts, 'set', x.p, 'at,day,handled,kind,ref,text,value']); assert.match(o.p, /^inbox\/[\w-]{20}$/); assert.match(o.d.text, /^Reminder: Tank Refresh, “the” <big> one 🌱 \(/);
    assert.deepStrictEqual([o.d.handled, o.d.kind, o.d.ref, JSON.parse(o.d.value)], [false, 'capture', 'add/reminder', { t: 'Tank Refresh, “the” <big> one 🌱', due: day(), time: 'evening', repeat: 'weekly' }]);
    await done(p); assert.match(await p.innerText('#rhythm'), /Sent to The Landing, for /); W.copy.push(...W.handed[0]); await p.reload(); await reads(p, /Arrived/i); assert.strictEqual(await states(p), 'kept'); assert.match(await p.innerText('#rhythm'), /On The Landing for /); assert.strictEqual(W.handed.length, 1);
  },
  /* Before The Landing has its GitHub key nothing leaves and nothing is given up on. Then all of it goes, at once. */
  async waits(W) {
    const tasks = [task('Given up on by 2026.12.23a', 8 * DAY, 'stale'), task('Sent again after the relay lost it', 9 * DAY, 'wait', { at: Date.now() - 9 * DAY }), task('Every week', 3 * DAY, 'wait', { repeat: 'weekly' }), task('Nineteen days on', 19 * DAY, 'wait')];
    const p = await W.page(tasks, { 'tl.gh': null }); await reads(p, /4 tasks haven’t gone yet\. .*one step, once.*Open The Landing/); assert.strictEqual(((await card(p)).match(/Let it go/g) || []).length, 4); await write(p, 'A new one'); assert.match(await said(p), /Saved on this phone.*one step, once/); await done(p);
    await p.click('.tab[data-view="towers"]'); assert.match(await p.innerText('#watchDue'), /The Landing: 5 tasks haven’t gone yet/); await wait(1700); assert.strictEqual(W.tries, 0);
    await paste(W, W.key); await until(async () => await states(p) === 'sent,sent,sent,sent,sent'); assert.strictEqual(W.handed.length, 1); assert.doesNotMatch(await p.innerText('#watchDue'), /The Landing/);   // the Sowing line may still be there
    const ops = W.take(), at = id => ops.find(o => o.id === id); assert.strictEqual(ops.length, 5); tasks.forEach(x => assert.deepStrictEqual(at(x.id).d, x.d)); [0, 1, 3].forEach(i => assert(Date.now() - at(tasks[i].id).ts < MIN, 'a fresh stamp')); assert.strictEqual(at(tasks[2].id).ts, tasks[2].ts);
    // neither of The Landing's keys is ever the Plant Book's to keep or show
    await p.click('.tab[data-view="care"]'); const [d] = await Promise.all([p.waitForEvent('download'), p.click('#dataCard [data-act="bkNow"]')]), kept = await p.evaluate(() => Object.keys(localStorage).filter(k => !/^tl\./.test(k)).map(k => localStorage.getItem(k)).join());
    [kept, await p.content(), fs.readFileSync(await d.path(), 'utf8')].forEach(s => { assert(s.includes('Every week')); assert(!s.includes(W.raw) && !s.includes(W.key)); });
  },
  /* From December 12 to 16, 2026 the relay took tasks at an address The Landing had left. They go again; what went before
     that, or was seen to arrive, doesn't. */
  async moved(W) {
    W.now = Date.UTC(2026, 11, 23, 18); const from = (t, d, st) => { const at = Date.UTC(2026, 11, d, 20), x = task(t, 0, st, { ts: at, at }); x.d.at = new Date(at).toISOString(); x.d.day = x.due = '2026-12-' + d; return x; };
    const tasks = [from('Before the move', 11, 'sent'), from('After it', 14, 'sent'), from('After it, and there', 14, 'kept'), from('After it, and going again', 15, 'wait')], p = await W.page(tasks); await until(() => W.handed.length === 1);
    assert.deepStrictEqual(W.handed[0].map(e => e.g), [tasks[1].id, tasks[3].id]); await until(async () => await states(p) === 'sent,sent,kept,sent'); assert.strictEqual((await sent(p))[0].n, undefined); await p.reload(); await wait(1900); assert.strictEqual(W.handed.length, 1);
  },
  /* Every way GitHub can say no: the task stays, the reason shows, and it goes when it can. */
  async refused(W) {
    const p = await W.page(); let n = 0; const other = () => keyOf(W.id, 'good') + n;
    for (const [fail, rx] of [[[403, { message: 'You have exceeded a secondary rate limit.' }, { 'Retry-After': '120' }], /GitHub is busy/], [[500, { message: 'x' }], /answered with a 500/], [[422, { message: 'x' }], /answered with a 422/], ['silent', /GitHub isn’t answering/]]) {
      W.fail = fail; await write(p, 'Task ' + ++n); await until(async () => rx.test(await said(p)), 8000, rx); const tries = W.tries; await p.evaluate(() => window.dispatchEvent(new Event('online'))); await wait(200); assert.strictEqual(W.tries, tries, 'no knocking while told to wait');
      W.fail = null; await paste(W, other()); await until(async () => /Sent for/.test(await said(p))); await done(p);
    }
    for (const kind of ['dead', 'narrow']) { await paste(W, keyOf(W.id, kind)); await write(p, 'Task ' + ++n); await until(async () => /turned The Landing’s key away/.test(await said(p))); assert.strictEqual(await p.getAttribute('#sheetIn a.btn', 'href'), '/the-landing/'); await done(p); await reads(p, /1 task hasn’t gone yet\. GitHub turned/); await paste(W, other()); await until(async () => !/wait/.test(await states(p))); }
    await W.phone.setOffline(true); await write(p, 'Task ' + ++n); await until(async () => /There’s no signal/.test(await said(p))); await W.phone.setOffline(false); await until(async () => /Sent for/.test(await said(p)));
    assert.deepStrictEqual(W.take().map(o => JSON.parse(o.d.value).t), [1, 2, 3, 4, 5, 6, 7].map(i => 'Task ' + i));
  },
  /* GitHub took it, and it never showed up in The Landing's copy: the same task goes again, then it asks. */
  async again(W) {
    W.works = false; const soon = task('Too soon to tell', HOUR, 'sent', { at: Date.now() - 5 * MIN, n: 1 }), lost = task('Not there after 25 minutes', HOUR, 'sent', { at: Date.now() - 25 * MIN, n: 1 }), out = task('Four times now', 9 * HOUR, 'sent', { at: Date.now() - 4 * HOUR, n: 4 }), relay = task('From the relay’s days', 12 * DAY, 'sent', { at: Date.now() - 12 * DAY });
    const p = await W.page([soon, lost, out, relay]); await until(() => W.handed.length === 1); assert.deepStrictEqual(W.take().map(o => [o.id, o.ts]), [[lost.id, lost.ts]]); await reads(p, /1 waiting|never showed up on The Landing/); assert.strictEqual(await states(p), 'sent,sent,stale,sent'); assert.strictEqual((await sent(p))[1].n, 2);
    await p.reload(); await wait(1900); assert.strictEqual(W.handed.length, 1, 'opening the app again doesn’t start it over'); W.works = true; await p.click('[data-act="lnGo"]'); await until(() => W.handed.length === 2); assert.strictEqual(W.handed[1][0].g, out.id); W.copy.push(...W.handed[0]);
    await p.reload(); await until(async () => await states(p) === 'sent,kept,kept,sent');
  },
  /* An old backup can hold a task that went long ago. Past three weeks The Landing no longer knows it, so it waits for a yes. */
  async old(W) {
    const p = await W.page([task('Every week, long ago', 22 * DAY, 'wait', { repeat: 'weekly' }), task('Another', 40 * DAY, 'stale')]); await reads(p, /so it goes only if you say so/); await wait(1700); assert.strictEqual(W.tries, 0); await p.click('.tab[data-view="towers"]'); assert.match(await p.innerText('#watchDue'), /2 tasks haven’t gone yet/); await p.click('#watchDue [data-anchor="landSec"]');
    const let_ = p.locator('[data-act="lnLet"]'); await let_.nth(1).click(); assert.match(await let_.nth(1).innerText(), /Tap again/); assert.strictEqual((await sent(p)).length, 2); await let_.nth(1).click(); assert.strictEqual((await sent(p)).length, 1);
    await p.click('[data-act="lnGo"]'); await until(async () => await states(p) === 'sent'); const [o] = W.take(); assert.strictEqual(JSON.parse(o.d.value).t, 'Every week, long ago'); assert.strictEqual(o.d.day, day());
  },
  /* Two open copies of the app keep each other's tasks, and the list is never kept short by dropping one that waits. */
  async keeps(W) {
    const p = await W.page([task('Gone', DAY, 'kept')].concat(Array.from({ length: 41 }, (_, i) => task('Waiting ' + i, HOUR - i, 'wait'))), { 'tl.gh': null }), q = await W.tab('#care'); await write(p, 'From one copy'); await write(q, 'From the other'); await p.bringToFront(); await p.click('[data-act="lnAgain"]'); await p.fill('#lnT', 'And the first again'); await p.click('[data-act="lnSend"]');
    const l = await sent(p); assert.strictEqual(l.length, 44); assert(l.every(x => x.st === 'wait')); assert.deepStrictEqual(l.slice(-3).map(x => x.t), ['From one copy', 'From the other', 'And the first again']); await until(async () => /And the first again/.test(await q.innerText('#landCard')));
    await p.evaluate(() => { const s = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'pb:landing') throw new Error('full'); return s.call(this, k, v); }; }); await p.click('[data-act="lnAgain"]'); await p.fill('#lnT', 'No room'); await p.click('[data-act="lnSend"]'); assert.match(await p.innerText('#toast'), /isn’t keeping anything/); assert.strictEqual(await p.inputValue('#lnT'), 'No room');
  },
  /* Where The Landing isn't set up, the words can be copied instead. */
  async apart(W) {
    const p = await W.page([], { 'tl.key': null, 'tl.gh': null }); await reads(p, /isn’t set up in this browser yet/); await W.phone.grantPermissions(['clipboard-read', 'clipboard-write']); await p.click('#landCard [data-act="lnNew"]'); assert.strictEqual(await p.locator('[data-act="lnSend"]').count(), 0);
    await p.fill('#lnT', 'Prune the tomato'); await p.click('[data-act="lnCopy"]'); await until(async () => /^Don’t let me forget: Prune the tomato, /.test(await p.evaluate(() => navigator.clipboard.readText())));
  },
  /* With the service worker on, as on the phone: it all goes through, and nothing of it is kept in a cache. */
  async worker(W) {
    const p = await W.page([], null, { serviceWorkers: 'allow' }); await p.evaluate(() => navigator.serviceWorker.ready.then(() => 1)); await wait(900); await p.reload(); await wait(400); await write(p, 'Through the worker'); await until(async () => /Sent for/.test(await said(p)));
    W.fail = 'silent'; await p.click('[data-act="lnAgain"]'); await p.fill('#lnT', 'GitHub is down'); await p.click('[data-act="lnSend"]'); await until(async () => /GitHub isn’t answering/.test(await said(p)));
    const kept = await p.evaluate(async () => { const out = []; for (const n of await caches.keys()) for (const r of await (await caches.open(n)).keys()) out.push(r.url); return out; }); assert(kept.length > 5); assert(!kept.some(u => /api\.github\.com|the-landing/.test(u)));
  }
};

(async () => {
  if (!process.argv[2] || !fs.existsSync(path.join(THERE, 'tools', 'landing_sync.py'))) throw new Error('Say where a copy of The Landing is:\n  git clone https://github.com/Hectrvictorious/the-landing ../the-landing\n  node tools/test_landing.js ../the-landing');
  if (!fs.existsSync(path.join(ROOT, 'site', 'index.html'))) throw new Error('Build first: python3 tools/build.py');
  const names = process.argv.length > 3 ? process.argv.slice(3) : Object.keys(CASES), unknown = names.filter(n => !CASES[n]); if (unknown.length) throw new Error('No such case: ' + unknown.join(', ') + '. There are: ' + Object.keys(CASES).join(', '));
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', '/CN=api.github.com', '-keyout', path.join(TMP, 'key.pem'), '-out', path.join(TMP, 'cert.pem')], { stdio: 'ignore' });
  const gh = https.createServer({ key: fs.readFileSync(path.join(TMP, 'key.pem')), cert: fs.readFileSync(path.join(TMP, 'cert.pem')) }, github), web = http.createServer(site), port = await listen(gh); SITE = 'http://localhost:' + await listen(web) + '/Gardyn-Plant-Book/';
  const o = { args: ['--no-proxy-server', '--ignore-certificate-errors', '--host-resolver-rules=MAP * 127.0.0.1:' + port + ', EXCLUDE localhost'] }; BROWSER = await chromium.launch(Object.assign({ channel: 'chrome' }, o)).catch(() => chromium.launch(o));
  let bad = 0, next = 0; const one = async () => {
    for (let i; (i = next++) < names.length;) {
      const t = Date.now(), W = new World(String(2000 + i));
      try { await CASES[names[i]](W); assert.deepStrictEqual(W.errs, [], 'errors on the page'); console.log('ok    ' + names[i] + ', ' + ((Date.now() - t) / 1000).toFixed(1) + ' s'); } catch (e) { bad++; console.log('FAIL  ' + names[i] + '\n      ' + (e.stack || String(e)).split('\n').slice(0, 9).join('\n      ')); }
      if (W.phone) await W.phone.close().catch(() => {});
    }
  };
  await Promise.all(Array.from({ length: Math.max(2, Math.min(4, os.cpus().length)) }, one));
  if (BAD_HEADERS.size) { bad++; console.log('FAIL  the app sent headers GitHub won’t take from a web page: ' + [...BAD_HEADERS].join(', ')); }
  if (STRAYS.size) { bad++; console.log('FAIL  the app called somewhere it shouldn’t: ' + [...STRAYS].join(', ')); }
  await BROWSER.close(); [gh, web].forEach(s => { s.closeAllConnections(); s.close(); }); fs.rmSync(TMP, { recursive: true, force: true });
  console.log(bad ? bad + ' failed.' : names.length + (names.length === 1 ? ' case passes.' : ' cases pass.')); process.exitCode = bad ? 1 : 0;
})().catch(e => { console.error(e.message || e); process.exit(1); });
