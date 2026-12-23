#!/usr/bin/env node
/* Notes to Claude, checked from end to end: the built app in a phone-sized Chrome, a pretend GitHub on this machine in
   place of the real one, and tools/notes.py at the other end. Nothing here reaches the real GitHub.

     python3 tools/build.py && node tools/test_notes.js     every case, a few side by side: about half a minute
     node tools/test_notes.js twice photos                  only these

   Needs Playwright for Node (npm i -g playwright), Chrome or its own Chromium, openssl and python3. */
'use strict';
const assert = require('assert'), fs = require('fs'), http = require('http'), https = require('https'), os = require('os'), path = require('path');
const { execFile, execFileSync } = require('child_process');
if (process.env.PRETEND_GH) { pretendGh(process.argv.slice(2)); return; }

const ROOT = path.dirname(__dirname), REPO = 'Hectrvictorious/plant-book-notes', TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'plant-book-test-'));
const { chromium } = (() => { try { return require('playwright'); } catch (e) { return require(path.join(execFileSync('npm', ['root', '-g']).toString().trim(), 'playwright')); } })();
const wait = ms => new Promise(r => setTimeout(r, ms));
async function until(fn, ms, what) {
  for (const t = Date.now(); ;) { const v = await fn(); if (v) return v; if (Date.now() - t > (ms || 8000)) throw new Error('waited too long for ' + (what || fn)); await wait(60); }
}
const mark = (body, tag) => { const i = body.lastIndexOf('<!-- ' + tag + ' '); return i < 0 ? null : JSON.parse(body.slice(i + tag.length + 6, body.indexOf(' -->', i))); };
const noteIn = issue => mark(issue.body, 'plant-book-note');
const clock = ms => new Date(Date.now() + (ms || 0)).toISOString().slice(0, 19) + 'Z';

/* ----- The pretend GitHub: the few calls the app and tools/notes.py make, answered the way GitHub's docs say -----
   One server for every case. Each case has its own repository, picked out by the number in its keys. A key's kind says
   what it may do: good, read (can't write), blind (can't see the repository); any other is unknown to GitHub. */
const WORLDS = new Map(), keyOf = (id, kind) => 'github_pat_TEST' + id + '_' + kind + '_' + 'x'.repeat(24);
const LETS = ['authorization', 'content-type', 'if-match', 'if-modified-since', 'if-none-match', 'if-unmodified-since', 'x-requested-with'];
const BAD_HEADERS = [];
function github(req, res) {
  let body = ''; req.on('data', d => { body += d; }); req.on('end', () => {
    const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Expose-Headers': 'ETag, Link, Retry-After, X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Reset' };
    const send = (code, o, more) => { res.writeHead(code, Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'X-RateLimit-Remaining': '4900' }, cors, more || {})); res.end(JSON.stringify(o)); };
    if (req.method === 'OPTIONS') {   // Chrome asks first; GitHub lets only these headers through from a web page
      BAD_HEADERS.push(...String(req.headers['access-control-request-headers'] || '').split(',').map(x => x.trim().toLowerCase()).filter(x => x && !LETS.includes(x)));
      res.writeHead(204, Object.assign({ 'Access-Control-Allow-Methods': 'GET, POST, PATCH, PUT, DELETE', 'Access-Control-Allow-Headers': LETS.join(', '), 'Access-Control-Max-Age': '86400' }, cors)); res.end(); return;
    }
    const url = new URL(req.url, 'https://api.github.com'), at = url.pathname.slice(1), q = url.searchParams;
    const m = /^Bearer github_pat_TEST(\d+)_([a-z]+)_/.exec(req.headers.authorization || ''), G = m && WORLDS.get(m[1]), kind = m && m[2];
    if (!G) return send(401, { message: 'Bad credentials' });
    G.log.push({ m: req.method, at, size: body.length, referer: req.headers.referer || '', cookie: req.headers.cookie || '' });
    const f = G.fail && G.fail(req.method, at);   // 'drop': no signal. 'lose': it arrives, the reply is lost. 'twice': Chrome sends it again by itself. [code, words, headers]: a no.
    if (f === 'drop') return req.socket.destroy();
    if (Array.isArray(f)) return send(...f);
    if (!['good', 'read', 'blind'].includes(kind)) return send(401, { message: 'Bad credentials' });
    if ((at !== 'repos/' + REPO && !at.startsWith('repos/' + REPO + '/')) || (kind === 'blind' && G.repo.private)) return send(404, { message: 'Not Found' });
    const rest = at.slice(('repos/' + REPO).length + 1), page = list => { const n = Math.min(100, +(q.get('per_page') || 30)), p = +(q.get('page') || 1); return list.slice((p - 1) * n, p * n); };
    if (!rest) return send(200, Object.assign({ full_name: REPO }, G.repo));
    if (!G.repo.has_issues) return send(410, { message: 'Issues are disabled for this repo' });
    if (req.method !== 'GET' && kind !== 'good') return send(403, { message: 'Resource not accessible by personal access token' });
    const o = body ? JSON.parse(body) : {}, made = (list, x) => {
      list.push(x); if (f === 'twice') return req.socket.destroy();
      if (f === 'lose') { res.writeHead(201, Object.assign({ 'Content-Type': 'application/json', 'Content-Length': 5000 }, cors)); res.write('{"number":'); setTimeout(() => req.socket.destroy(), 50); return; }
      send(201, x);
    };
    if (rest === 'issues' && req.method === 'POST') return !o.title || o.body.length > 65536 ? send(422, { message: 'Validation Failed' }) : made(G.issues, G.issue(o.title, o.body));
    if (rest === 'issues') {
      const key = q.get('sort') === 'updated' ? 'updated_at' : 'created_at', way = q.get('direction') === 'asc' ? 1 : -1, st = q.get('state') || 'open', since = q.get('since') || '';
      return send(200, page(G.issues.filter(i => (st === 'all' || i.state === st) && i.updated_at >= since).sort((a, b) => way * (a[key].localeCompare(b[key]) || a.number - b.number))));
    }
    const n = /^issues\/(\d+)(\/comments)?$/.exec(rest), i = n && G.issues.find(x => x.number === +n[1]); if (!i) return send(404, { message: 'Not Found' });
    if (!n[2]) { if (req.method === 'PATCH') { i.state = o.state; i.updated_at = clock(); } return send(200, i); }
    if (req.method === 'GET') return send(200, page(G.comments.filter(c => c.n === i.number && c.updated_at >= (q.get('since') || ''))));
    if (!o.body || o.body.length > 65536) return send(422, { message: 'Validation Failed' });
    i.updated_at = clock(); made(G.comments, G.comment(i.number, o.body));
  });
}
function newWorld(id) {
  const G = { repo: { private: true, has_issues: true, archived: false }, issues: [], comments: [], log: [], fail: null, cid: 5000 };
  G.issue = (title, body, who) => ({ number: G.issues.length + 1, title, body, state: 'open', created_at: clock(), updated_at: clock(), user: { login: who || REPO.split('/')[0] } });
  G.comment = (n, body, ms) => ({ id: G.cid++, n, body, created_at: clock(ms), updated_at: clock(ms) });
  G.answer = (n, text, open) => { const i = G.issues[n - 1]; G.comments.push(G.comment(n, text + '\n\n---\n_Generated by [Claude Code](https://claude.ai/code)_', 2000)); i.updated_at = clock(2000); if (!open) i.state = 'closed'; };
  G.posts = () => G.log.filter(x => x.m === 'POST');
  WORLDS.set(id, G); return G;
}
/* `gh api` for tools/notes.py, talking to the same pretend GitHub. */
function pretendGh(a) {
  let at = '', how = 'GET', input = false;
  for (let i = 1; i < a.length; i++) { if (a[i] === '-X') how = a[++i]; else if (a[i] === '--input') input = a[++i] === '-'; else at = a[i]; }
  const go = body => {
    const r = https.request({ host: '127.0.0.1', port: process.env.PRETEND_GH, path: '/' + at, method: how, rejectUnauthorized: false, headers: { Authorization: 'Bearer ' + process.env.PRETEND_KEY } }, x => {
      let s = ''; x.on('data', d => { s += d; }); x.on('end', () => { process.stdout.write(s); if (x.statusCode >= 300) { console.error('gh: ' + JSON.parse(s).message + ' (HTTP ' + x.statusCode + ')'); process.exitCode = 1; } });
    });
    r.on('error', e => { console.error(String(e)); process.exit(1); }); r.end(body);
  };
  if (!input) { go(); return; }
  let b = ''; process.stdin.on('data', d => { b += d; }); process.stdin.on('end', () => go(b));
}

/* ----- The site and the phone ----- */
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png' };
function site(req, res) {
  const f = path.join(ROOT, 'site', decodeURIComponent(req.url.split('?')[0]).replace(/^\/Gardyn-Plant-Book\/?/, '') || 'index.html');
  fs.readFile(f, (e, b) => { res.writeHead(e ? 404 : 200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(e ? '' : b); });
}
const listen = s => new Promise(ok => s.listen(0, '127.0.0.1', () => ok(s.address().port)));
let BROWSER, SITE, PORT;
class World {
  constructor(id) { this.id = id; this.G = newWorld(id); this.errs = []; this.key = keyOf(id, 'good'); this.open_ = []; }
  async phone(more) {
    const c = await BROWSER.newContext(Object.assign({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, ignoreHTTPSErrors: true, timezoneId: 'America/New_York', serviceWorkers: 'block' }, more || {}));
    c.setDefaultTimeout(12000); await c.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort()); this.open_.push(c); return c;
  }
  /* A page on the phone. `has` is what's on it already: with a good key, unless `has` brings its own or says null. */
  async page(hash, has, phone) {
    this.first = this.first || await this.phone(); const p = await (phone || this.first).newPage(); p.on('pageerror', e => this.errs.push(String(e)));
    const seed = Object.assign({ mailkey: { k: this.key, at: '2026-12-23' } }, has || {});
    await p.addInitScript(s => { if (!/^http/.test(location.protocol) || localStorage.getItem('seeded')) return; localStorage.setItem('seeded', '1'); for (const k in s) if (s[k] !== null) localStorage.setItem('pb:' + k, JSON.stringify(s[k])); }, seed);
    await p.goto(SITE + (hash || '')); await p.waitForFunction(() => document.querySelector('.mast-date').textContent && document.querySelector('.tab[aria-selected="true"]')); await wait(200); return p;
  }
  /* tools/notes.py, the way Claude runs it. */
  notes(args, input) {
    return new Promise(ok => {
      const env = Object.assign({}, process.env, { PATH: TMP + path.delimiter + process.env.PATH, PRETEND_GH: PORT, PRETEND_KEY: this.key });
      const c = execFile('python3', ['-B', path.join(ROOT, 'tools', 'notes.py'), ...args], { env, maxBuffer: 1e8 }, (e, out, err) => ok({ code: e ? e.code : 0, out, err })); c.stdin.end(input || '');
    });
  }
  file(text) { const f = path.join(TMP, 'answer-' + this.id + '-' + (this.n = (this.n || 0) + 1) + '.md'); fs.writeFileSync(f, text); return f; }
}
const stored = (p, k) => p.evaluate(x => JSON.parse(localStorage.getItem('pb:' + x) || 'null'), k), mail = p => stored(p, 'mail');
const go = async (p, hash) => { for (const h of await p.evaluate(() => location.hash) === hash ? ['#towers', hash] : [hash]) { await p.evaluate(x => { location.hash = x; }, h); await wait(400); } };
const online = p => p.evaluate(() => window.dispatchEvent(new Event('online')));
const said = p => p.textContent('#sheetIn .mu-st'), says = (p, rx, ms) => until(async () => rx.test(await said(p)), ms, String(rx));
const write = async (p, q, where) => { await p.click(where || '#sheetIn [data-act="mlOpen"]'); await p.fill('#mlQ', q); await p.click('[data-act="mlSend"]'); };
const lookAgain = async p => { await go(p, '#notes'); await until(() => p.locator('[data-act="mlCheck"]').isEnabled()); await p.click('[data-act="mlCheck"]'); };
const answered = (p, i, n) => until(async () => ((await mail(p)).notes[i].a || []).length === n, 8000, 'answer ' + n + ' to note ' + (i + 1));
const pull = async (p, s) => { await go(p, '#seat-' + s); await p.click('#sheetIn [data-act="chOpen"]'); await p.click('#sheetIn .fix[data-step="pull"]'); await p.click('#sheetIn [data-act="chDo"][data-what="pull"]'); await wait(100); };
/* A real JPEG with a place written in it, the way a phone's camera does. */
async function jpeg(p, w, h, grain) {
  const b64 = await p.evaluate(([w, h, grain]) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#2c6'); g.addColorStop(1, '#a35'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    if (grain) { const d = x.getImageData(0, 0, w, h); for (let i = 0; i < d.data.length; i += 4) { const n = (Math.random() - 0.5) * grain; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; } x.putImageData(d, 0, 0); }
    return c.toDataURL('image/jpeg', 0.95).split(',')[1];
  }, [w, h, grain]);
  const j = Buffer.from(b64, 'base64'), tag = Buffer.from('Exif\0\0GPSLatitude 44.17N GPSLongitude 68.45W', 'latin1');
  return Buffer.concat([j.subarray(0, 2), Buffer.from([0xff, 0xe1, (tag.length + 2) >> 8, (tag.length + 2) & 255]), tag, j.subarray(2)]);
}
const addPhoto = async (p, buffer, n) => { await p.setInputFiles('[data-mlpic]', { name: 'leaf.jpg', mimeType: 'image/jpeg', buffer }); await until(async () => await p.locator('#sheetIn .ph-t').count() === n, 20000, 'photo ' + n); };
/* A backup file made by version 2026.12.07g, the last one before notes. Restoring it has to keep working. */
const OLD_BACKUP = '{"app":"plant-book","v":2,"at":"2026-12-23T01:19:00.864Z","d":"2026-12-22","version":"2026.12.07g","data":{"done":null,"care":{"topoff":"2026-12-06","roots":"2026-12-01"},"camp":null,"notes":{"borage":[{"d":"2026-12-02","t":"First flowers."}]},"trail":null,"ui":{"tower":"S","mode":"now","filter":"tower","lens":"light"},"seenVersion":null,"installLater":null,"bowl":null,"bowls":null,"mgsel":null,"pick":{"borage":"2026-12-05"},"verdict":{"borage":{"v":"keep","d":"2026-12-01"}},"scout":null,"ate":null,"foot":null,"podseats":null,"prints":null,"printer":null,"fgame":null,"harv":[{"d":"2026-12-05","pod":"borage","p":"borage","k":"leaf","n":1}],"hamt":null,"flow":null,"hprice":null,"seeds":null,"asks":null,"mymap":{"v":1,"log":[{"id":"mxzg2mmc7i14","k":"pull","d":"2026-12-22","pod":"borage","from":"S9R","label":"Borage"}]},"landing":{"v":1,"sent":[{"id":"a","p":"inbox/b","ts":1,"d":{},"t":"Task","due":"2026-12-10","st":"kept"}]}},"photos":[]}';
const backUp = async p => { await go(p, '#care'); const [d] = await Promise.all([p.waitForEvent('download'), p.click('#dataCard [data-act="bkNow"]')]); return fs.readFileSync(await d.path(), 'utf8'); };
const restore = async (p, text) => { await go(p, '#care'); await p.setInputFiles('input[data-restore]', { name: 'b.txt', mimeType: 'text/plain', buffer: Buffer.from(text) }); await p.click('[data-act="bkRestoreGo"]'); await wait(400); };

const CASES = {
  /* What goes out: his words, what the phone knows, and nothing he didn't mean to send. */
  async send(W, G) {
    const words = 'Why is it leaning?\nSecond line --> with <b>marks</b> & "quotes"';
    const p = await W.page('#seat-S9R', { pick: { borage: '2026-12-10' }, care: { topoff: '2026-12-20' }, verdict: { borage: { v: 'keep', d: '2026-12-01' } }, notes: { borage: [{ d: '2026-12-02', t: 'PRIVATE JOURNAL LINE' }] } });
    await write(p, words); await says(p, /^Sent\./);
    const i = G.issues[0], o = noteIn(i), facts = o.facts.join('\n');
    assert(i.title.startsWith('Borage, salad row 9 right: Why is it leaning?'), i.title); assert.strictEqual(o.q, words); assert.deepStrictEqual([o.seat, o.pid], ['S9R', 'borage']);
    assert.match(facts, /last picked Dec 10/); assert.match(facts, /Tank Top-off Dec 20/); assert.match(facts, /verdict on it: Keep/);
    assert(!/PRIVATE/.test(i.body), 'the journal stays home'); assert(!i.body.includes('github_pat'));
    G.log.forEach(x => { assert(x.at.startsWith('repos/' + REPO), x.at); assert.strictEqual(x.referer + x.cookie, ''); });
    const m = await mail(p); assert.deepStrictEqual([m.notes.length, m.notes[0].st, m.notes[0].n, m.notes[0].facts], [1, 'sent', 1, undefined]);
    // his journal goes only when he ticks the box
    await p.click('[data-act="mlAgain"]'); await p.fill('#mlQ', 'With the journal'); await p.click('.mu-msg summary'); await p.check('[data-mljournal]'); assert.strictEqual(await p.inputValue('#mlQ'), 'With the journal');
    await p.click('[data-act="mlSend"]'); await until(() => G.issues.length === 2); assert.match(G.issues[1].body, /PRIVATE JOURNAL LINE/);
  },
  async nosignal(W, G) {
    G.fail = () => 'drop'; const p = await W.page('#seat-S9R'); await write(p, 'Offline note'); await says(p, /no signal/); assert.strictEqual(await p.textContent('#mailCount'), '1 waiting');
    await p.reload(); await wait(300); assert.strictEqual((await mail(p)).notes[0].st, 'wait');
    G.fail = null; await online(p); await until(async () => (await mail(p)).notes[0].st === 'sent'); await online(p); await wait(400); assert.strictEqual(G.issues.length, 1);
  },
  /* It arrived, but the reply was lost: the app looks for it before sending again, and finds the answer that came meanwhile. */
  async lostreply(W, G) {
    let once = 0; G.fail = m => m === 'POST' && !once++ ? 'lose' : null; const p = await W.page('#seat-S9R'); await write(p, 'Did you get this?'); await says(p, /no signal/);
    assert((await mail(p)).notes[0].tried); assert.strictEqual(await p.locator('#sheetIn [data-act="mlTake"]').count(), 0, 'too late to take it back');
    G.answer(1, 'Yes, and here is the answer.'); await online(p); await until(async () => (await mail(p)).notes[0].st === 'sent', 25000); assert.strictEqual(G.posts().length, 1); assert.strictEqual((await mail(p)).notes[0].n, 1);
    await p.click('[data-act="mlDone"]'); await lookAgain(p); await answered(p, 0, 1);
  },
  /* Chrome repeats a request by itself when a kept-open connection dies: two issues, one note. Claude's side treats them as one. */
  async twice(W, G) {
    let once = 0; const p = await W.page('#seat-S9R'); await write(p, 'First'); await says(p, /^Sent/); G.fail = m => m === 'POST' && !once++ ? 'twice' : null;
    await p.click('[data-act="mlAgain"]'); await write(p, 'Filed twice', 'body'); await says(p, /^Sent/, 25000); assert.strictEqual(G.issues.length, 3); assert.strictEqual(noteIn(G.issues[1]).id, noteIn(G.issues[2]).id);
    let r = await W.notes([]); assert.match(r.out, /2 notes are waiting:/); assert.match(r.out, /filed again as #3/); r = await W.notes(['show', '3']); assert.match(r.out, /filed it 2 times: #2, #3/);
    r = await W.notes(['answer', '2', W.file('Once is enough.')]); assert.match(r.out, /#2, #3/, r.err); assert.deepStrictEqual(G.issues.map(i => i.state), ['open', 'closed', 'closed']); assert.strictEqual(G.comments.length, 2);
    await p.click('[data-act="mlDone"]'); await lookAgain(p); await answered(p, 1, 1); assert.strictEqual((await mail(p)).notes[1].a[0].t, 'Once is enough.');
  },
  async badkey(W, G) {
    const p = await W.page('#seat-S9R', { mailkey: { k: keyOf(W.id, 'gone'), at: '2026-12-01' } }); await write(p, 'Key is gone'); await says(p, /didn’t take this phone’s key/); assert.strictEqual(G.posts().length, 0);
    const n = G.log.length; for (let i = 0; i < 5; i++) await online(p); await wait(400); assert.strictEqual(G.log.length, n, 'no hammering on a refused key');
    await p.click('#sheetIn [data-act="mlKey"]'); const tell = async k => { await p.fill('#mlK', k); await p.click('[data-act="mlKeySave"]'); await until(async () => !/Checking/.test(await p.textContent('#mlKsay'))); return p.textContent('#mlKsay'); };
    assert.match(await tell(' '), /Paste the key first/); assert.match(await tell('ghp_FAKEFAKEFAKE'), /older kind of key/); assert.match(await tell('github_pat_short'), /whole key/);
    assert.match(await tell(keyOf(W.id, 'wrong')), /doesn’t know that key/); assert.match(await tell(keyOf(W.id, 'blind')), /can’t open plant-book-notes/); G.fail = () => 'drop'; assert.match(await tell(W.key), /Couldn’t reach GitHub/); G.fail = null;
    await p.fill('#mlK', '  ' + W.key.slice(0, 20) + '\n' + W.key.slice(20) + ' '); await p.click('[data-act="mlKeySave"]'); await until(() => G.issues.length === 1, 8000, 'the waiting note to go');
    assert.strictEqual((await stored(p, 'mailkey')).k, W.key); assert(!(await p.content()).includes(W.key), 'the key is never on the page');
  },
  async readonly(W, G) {
    const p = await W.page('#seat-S9R', { mailkey: { k: keyOf(W.id, 'read'), at: '2026-12-01' } }); await write(p, 'Cannot write'); await says(p, /isn’t allowed to write notes/); assert.strictEqual(G.issues.length, 0);
    await p.click('[data-act="mlDone"]'); await p.click('#sheetIn [data-act="mlTake"]'); const m = await mail(p); assert.strictEqual(m.notes.length, 0); assert.deepStrictEqual(Object.values(m.drafts), ['Cannot write']);
    assert.strictEqual(await p.textContent('#sheetIn .ml-row button'), 'Finish your note'); await p.click('#sheetIn .ml-row button'); assert.strictEqual(await p.inputValue('#mlQ'), 'Cannot write');
  },
  /* If the notes ever stop being private, nothing of his goes there. */
  async publicrepo(W, G) {
    G.repo.private = false; const p = await W.page('#seat-S9R'); await write(p, 'Private words'); await says(p, /aren’t private any more/); assert(!G.log.some(x => x.size || x.m !== 'GET'), 'nothing went out');
    assert.strictEqual(await p.getAttribute('#sheetIn .btnrow a', 'href'), 'https://github.com/' + REPO + '/settings');
    G.repo.private = true; G.repo.has_issues = false; await p.click('[data-act="mlAgain"]'); await write(p, 'Second', 'body'); await says(p, /Issues are switched off/); assert.strictEqual(G.posts().length, 0);
    G.repo.has_issues = true; await p.click('[data-act="mlAgain"]'); await write(p, 'Third', 'body'); await until(() => G.issues.length === 3); assert.deepStrictEqual(G.issues.map(i => noteIn(i).q), ['Private words', 'Second', 'Third']);
  },
  async ratelimit(W, G) {
    G.fail = m => m === 'POST' ? [403, { message: 'You have exceeded a secondary rate limit. Please wait a few minutes before you try again.' }, { 'Retry-After': '120' }] : null;
    const p = await W.page('#seat-S9R'); await write(p, 'Slow down'); await says(p, /asked the app to wait/); const n = G.log.length; G.fail = null; for (let i = 0; i < 4; i++) await online(p); await wait(400); assert.strictEqual(G.log.length, n, 'it waits as told');
    G.fail = () => [502, { message: 'Server Error' }]; await p.reload(); await wait(2200); assert.strictEqual((await mail(p)).notes[0].st, 'wait');
    G.fail = null; await p.reload(); await until(async () => (await mail(p)).notes[0].st === 'sent', 25000); assert.strictEqual(G.issues.length, 1);
    G.fail = m => m === 'POST' ? [422, { message: 'Validation Failed' }] : null; await go(p, '#seat-S9R'); await write(p, 'Refused'); await says(p, /wouldn’t take this one/); assert.strictEqual((await mail(p)).notes[1].st, 'no');
  },
  /* Photos go in pieces, pick up where they left off, carry no place, and come out whole at Claude's end. */
  async photos(W, G) {
    const p = await W.page('#seat-S9R'); await p.click('#sheetIn [data-act="mlOpen"]'); await p.fill('#mlQ', 'Spots on this leaf'); const big = await jpeg(p, 3000, 2250, 90); assert(big.includes('GPSLatitude'));
    await addPhoto(p, big, 1); assert.strictEqual(await p.inputValue('#mlQ'), 'Spots on this leaf'); await addPhoto(p, await jpeg(p, 900, 1200, 0), 2);
    let k = 0, cut = true; G.fail = (m, at) => m === 'POST' && /comments$/.test(at) && ++k > 2 && cut ? 'drop' : null; await p.click('[data-act="mlSend"]'); await says(p, /no signal/, 20000); assert.deepStrictEqual([G.issues.length, G.comments.length, (await mail(p)).notes[0].up], [1, 2, 2]);
    const out = path.join(TMP, 'photos-' + W.id); let r = await W.notes(['show', '1', '--out', out, '--wait', '1']); assert.match(r.out, /Photo 1 hasn’t all arrived: 2 of \d+ pieces/, r.err);
    const looking = W.notes(['show', '1', '--out', out, '--wait', '25']); await wait(700); cut = false; await p.reload(); await until(async () => (await mail(p)).notes[0].st === 'sent', 20000); r = await looking; assert.match(r.out, /photo-2\.jpg \(\d+ KB\)/, r.out + r.err);
    const o = noteIn(G.issues[0]), of = o.pics.reduce((a, b) => a + b); assert.strictEqual(o.pics.length, 2); assert.strictEqual(G.comments.length, of, 'each piece once');
    for (const n of [1, 2]) { const b = fs.readFileSync(path.join(out, 'note-1-photo-' + n + '.jpg')); assert.deepStrictEqual([b.subarray(0, 3).toString('hex'), b.subarray(-2).toString('hex')], ['ffd8ff', 'ffd9']); assert(!b.includes('GPS'), 'no place left in it'); assert(b.length <= 240000, b.length + ' bytes'); }
    await until(() => p.evaluate(() => new Promise(done => { const q = indexedDB.open('plantbook-mail', 1); q.onsuccess = () => { const t = q.result.transaction('pics').objectStore('pics').count(); t.onsuccess = () => done(t.result === 0); }; })), 5000, 'the photos to leave the phone’s outbox');
  },
  /* A comment is only ever text on his screen, whatever is in it. */
  async answers(W, G) {
    const p = await W.page('#seat-S9R'); await write(p, 'Pull it?'); await says(p, /^Sent/); await p.click('[data-act="mlDone"]');
    G.answer(1, '**Yes.** <img src=x onerror="window.PWNED=1"> <script>window.PWNED=2</script>\n\n- one [link](https://extension.umaine.edu/a_(b)) and https://help.mygardyn.com/x?y=1&z="2".\n- [no](javascript:window.PWNED=3) [seat](#seat-S1L) \u00010\u0002\n\n1. first\n2. second');
    await lookAgain(p); await until(async () => /1 answered/.test(await p.textContent('#mailCount'))); const h = await p.innerHTML('#mailCard .ml-a');
    [/<b>Yes\.<\/b>/, /&lt;img/, /href="https:\/\/extension\.umaine\.edu\/a_\(b\)"/, /href="https:\/\/help\.mygardyn\.com\/x\?y=1&amp;z="/, /<a href="#seat-S1L">seat<\/a>/, /<ol><li>first<\/li><li>second<\/li><\/ol>/].forEach(rx => assert.match(h, rx));
    [/<img|<script/i, /href="javascript/i, /Generated by/].forEach(rx => assert.doesNotMatch(h, rx)); assert.strictEqual(await p.evaluate(() => window.PWNED), undefined);
    await p.click('.tab[data-view="towers"]'); assert.strictEqual(await p.locator('#view-towers > .note:not([hidden])').first().getAttribute('id'), 'mailBox', 'answers come first');
    await p.click('#mailBox [data-act="mlGo"]'); await until(() => p.locator('#sheetIn .ml-n.new').isVisible()); await p.click('#sheetIn .ml-a a[href="#seat-S1L"]'); await until(async () => /row 1 left/i.test(await p.textContent('#sheetIn'))); await p.click('#sheetX'); await wait(350);
    await write(p, 'And then?', '#mailBox [data-act="mlOpen"]'); await until(() => G.issues.length === 2); assert.match(G.issues[1].body, /^Follows up on #1\./); assert.strictEqual(noteIn(G.issues[1]).re, 1); await p.click('[data-act="mlDone"]'); await wait(300);
    await p.click('#mailBox [data-act="mlGot"]'); await until(() => p.locator('#mailBox').isHidden()); await p.reload(); await wait(400); assert(await p.locator('#mailBox').isHidden(), 'read stays read');
    G.answer(1, 'One more thing.', true); await wait(1800); await lookAgain(p); await until(async () => /1 answered/.test(await p.textContent('#mailCount')), 8000, 'a second answer to show as new');
  },
  /* Tell Claude about pod changes: undone before it went, nothing goes; undone when it may have gone, the undo is told too. */
  async tellclaude(W, G) {
    const p = await W.page(''), log = async () => ((await stored(p, 'mymap')) || { log: [] }).log; G.fail = () => 'drop'; await pull(p, 'S9R'); await p.click('#sheetIn [data-act="chTell"]');
    await until(async () => /on its way to Claude.*no signal/s.test(await p.textContent('#sheetIn'))); assert.strictEqual(await p.locator('#sheetIn [data-act="chTell"]').count(), 0); assert(!(await log())[0].sent); await p.click('#sheetX'); await wait(300);
    await p.click('#mine [data-act="chUndo"]'); await wait(200); assert.deepStrictEqual([(await log()).length, (await mail(p)).notes.length], [0, 0]);
    await pull(p, 'S9R'); await p.click('#sheetIn [data-act="chTell"]'); await until(async () => /no signal/.test(await p.textContent('#sheetIn'))); await p.click('#sheetX'); await wait(300);
    let once = 0; G.fail = m => m === 'POST' && !once++ ? 'lose' : once ? 'drop' : null; await online(p); await until(async () => (await mail(p)).notes[0].tried); await wait(400); await p.click('#mine [data-act="chUndo"]'); await wait(200); assert.deepStrictEqual((await log()).map(e => e.k), ['undo']);
    G.fail = null; await until(async () => { await online(p); await wait(500); return (await mail(p)).notes[0].st === 'sent'; }, 25000); assert.strictEqual(G.issues.length, 1); await p.click('#mine [data-act="chTell"]'); await until(async () => (await log())[0].sent);
    const [a, b] = G.issues.map(noteIn); assert.deepStrictEqual([a.k, a.ev[0].k, a.ev[0].from, b.ev[0].k], ['change', 'pull', 'S9R', 'undo']); assert.match(G.issues[0].title, /^1 pod change: Pulled Borage \(pod borage\) from salad row 9 right \(S9R\)/); assert.match(a.q, /Each one is my yes for that change only/);
    const r = await W.notes(['show', '1']); assert.match(r.out, /The pod changes in it, as his phone logged them:\n {2}\{.*"pod": "borage"/, r.out + r.err);
  },
  /* Before there's a key everything goes by the share sheet, as it did before, and nothing goes to GitHub. */
  async nokey(W, G) {
    const p = await W.page('#seat-S9R', { mailkey: null }); await p.evaluate(() => { window.SHARED = []; navigator.canShare = o => !!(o.files && o.files.length); navigator.share = async o => { window.SHARED.push({ text: o.text, files: (o.files || []).map(f => f.name + ':' + f.type) }); }; }); const shared = () => p.evaluate(() => window.SHARED);
    await p.click('#sheetIn [data-act="mlOpen"]'); await p.fill('#mlQ', 'By hand'); await addPhoto(p, await jpeg(p, 640, 480, 0), 1); await p.click('[data-act="mlShare"]'); await says(p, /^Shared/);
    const s = (await shared())[0]; assert.match(s.text, /about Borage, salad row 9 right:\nBy hand/); assert.match(s.text, /What the app knows:\n• Salad tower, row 9 right/); assert.deepStrictEqual(s.files, ['photo-1.jpg:image/jpeg']); assert.strictEqual((await mail(p)).notes[0].st, 'shared');
    await p.click('[data-act="mlDone"]'); await pull(p, 'S9R'); await p.click('#sheetIn [data-act="chTell"]'); await until(async () => (await shared()).length === 2); assert.match((await shared())[1].text, /^Plant Book: changes I made to my towers/); assert.strictEqual(G.log.length, 0);
  },
  /* Ask Claude about it, on an entry in Plant trouble: its question and newest photos are in already, he can change both,
     and what goes says it's no map change. The answer is on the entry, on the plant's page, and in a backup. */
  async trouble(W, G) {
    const entry = { id: 'tr1', p: 'green-beans', pod: '', label: 'Green Bean 4', at: 'F5C', d: '2026-12-20', st: 'sick', look: '2026-12-22', stage: 'grow', sy: ['wilt', 'yellow'], rt: '', gn: 'y', ar: ['tom'], note: 'Drooped overnight', ph: [], looks: [{ d: '2026-12-21', v: 'worse' }] };
    const has = { trouble: { v: 1, log: [entry], gnat: {} } }, open = async q => { await go(q, '#trouble'); await q.click('#trouble [data-act="trOpen"][data-id="tr1"]'); }, ask = '#sheetIn .ml-row [data-act="mlOpen"]';
    const snap = async (q, n) => { await q.setInputFiles('#sheetIn [data-trphoto]', { name: 'bean.jpg', mimeType: 'image/jpeg', buffer: await jpeg(q, 320 + n, 240, 0) }); await until(async () => (await stored(q, 'trouble')).log[0].ph.length === n, 8000, 'photo ' + n); await wait(150); };
    const pics = (q, n) => until(async () => await q.locator('#sheetIn .ph-t').count() === n, 8000, n + ' photos in the note');
    const p = await W.page('#trouble', has); await open(p); for (const n of [1, 2, 3, 4]) await snap(p, n);
    assert.strictEqual(await p.textContent(ask), 'Ask Claude about it'); await p.click(ask); assert.strictEqual(await p.inputValue('#mlQ'), 'What should I look at next?'); await pics(p, 3); assert.match(await p.textContent('#sheetIn .mu-foot'), /The photos are the entry’s; the rest of your journal stays/);
    await p.click('[data-act="mlDone"]'); assert.strictEqual(await p.textContent(ask), 'Ask Claude about it', 'a question he hasn’t touched isn’t half a note'); assert.deepStrictEqual(((await mail(p)) || { drafts: {} }).drafts, {});
    await p.click(ask); await pics(p, 3); await p.click('#sheetIn [data-act="mlPicDel"][data-i="0"]'); await p.click('[data-act="mlSend"]'); await says(p, /^Sent\..*on this entry\./s);
    const o = noteIn(G.issues[0]), facts = o.facts.join('\n'); assert.deepStrictEqual([o.k, o.key, o.pid, o.seat, o.q, o.pics.length], ['trouble', 'trouble:tr1', 'green-beans', 'F5C', 'What should I look at next?', 2]);
    [/^Green Bean 4, fruiting row 5 center \(F5C\): struggling since Dec 20\./, /What you saw: Wilting, yellow leaves; Gnats seen; Below a tomato; How far along: growing\./, /looked again: worse on Dec 21\./, /Not checked: the roots\./, /Your words in the entry: Drooped overnight\./, /Others in the log: .*Green Bean, .*lost Oct 27, rotten roots, below a tomato/, /Fruiting tower, row 5 center \(F5C\)/, /a question, not a change to your maps\.$/].forEach(rx => assert.match(facts, rx));
    let r = await W.notes(['show', '1', '--out', path.join(TMP, 'trouble-' + W.id)]); assert.match(r.out, /About: Plant trouble: Green Bean 4 \(/, r.err); assert.match(r.out, /photo-2\.jpg/); await wait(1100);   // GitHub's clock counts in seconds, and no real answer comes within one
    r = await W.notes(['answer', '1', '-'], 'Look at the roots today, and send a photo of them. [Your log](#trouble) counts three before it.'); assert.match(r.out, /Answered and closed: #1\./, r.err);
    await p.click('[data-act="mlDone"]'); await lookAgain(p); await answered(p, 0, 1); await go(p, '#p-green-beans'); await until(() => p.locator('#sheetIn .ml-n.new').isVisible()); await p.click('#sheetIn .ml-n [data-act="mlGo"]');
    await until(async () => /^Plant trouble/.test(await p.textContent('#sheetIn')) && /Look at the roots today/.test(await p.textContent('#sheetIn .ml-n'))); await snap(p, 5); await p.click('#sheetIn .ml-n [data-act="mlOpen"][data-re]'); await pics(p, 1); assert.strictEqual(await p.inputValue('#mlQ'), '', 'the next words are his own');
    await p.fill('#mlQ', 'Here they are'); await p.click('[data-act="mlSend"]'); await says(p, /^Sent/); assert.deepStrictEqual([noteIn(G.issues[1]).re, noteIn(G.issues[1]).pics.length], [1, 1]); await p.click('#sheetX'); await wait(300);
    const file = await backUp(p), q = await W.page('#care', { mailkey: null }, await W.phone()); await restore(q, file); assert.match(await q.textContent('#trouble'), /Green Bean 4/); assert.strictEqual((await mail(q)).notes.length, 2); await open(q); assert.match(await q.textContent('#sheetIn'), /Look at the roots today/); await q.click('#sheetX'); await wait(300);
    // with no key it goes by the share sheet, photos too
    const s = await W.page('#trouble', Object.assign({ mailkey: null }, has), await W.phone()); await s.evaluate(() => { navigator.canShare = () => true; navigator.share = async o => { window.SHARED = { text: o.text, files: (o.files || []).length }; }; });
    await open(s); await snap(s, 1); await s.click(ask); await pics(s, 1); await s.click('[data-act="mlShare"]'); await says(s, /^Shared/); const sh = await s.evaluate(() => window.SHARED); assert.match(sh.text, /about Plant trouble: Green Bean 4:\nWhat should I look at next\?\n[^]*not a change to your maps/); assert.strictEqual(sh.files, 1); assert.strictEqual(G.issues.length, 2);
  },
  async drafts(W, G) {
    const p = await W.page('#seat-S9R'); await p.click('#sheetIn [data-act="mlOpen"]'); await p.type('#mlQ', 'Half a thou'); await p.click('#sheetX'); await wait(350); await go(p, '#seat-S9R'); assert.strictEqual(await p.textContent('#sheetIn .ml-row button'), 'Finish your note');
    await p.click('#sheetIn .ml-row button'); await p.type('#mlQ', 'ght'); await wait(700); await p.reload(); await wait(300); assert.deepStrictEqual(Object.values((await mail(p)).drafts), ['Half a thought']); assert.strictEqual(await stored(p, 'dirty'), null, 'a draft isn’t something to back up');
    await go(p, '#seat-S9R'); await p.click('#sheetIn .ml-row button'); await p.fill('#mlQ', ''); await p.click('[data-act="mlSend"]'); await wait(200); assert.strictEqual(G.issues.length, 0); await p.click('[data-act="mlDone"]'); assert.deepStrictEqual((await mail(p)).drafts, {});
  },
  /* The installed app and a tab, both open, both with something to send: each note goes once. */
  async twocopies(W, G) {
    G.fail = () => 'drop'; const p = await W.page('#seat-S9R'), q = await W.page('#care'); await write(p, 'From the tab'); await says(p, /no signal/); await until(async () => await q.textContent('#mailCount') === '1 waiting', 4000, 'the other copy to hear of it');
    await write(q, 'From the app', '#mailCard [data-act="mlOpen"]'); await says(q, /no signal/); assert.strictEqual((await mail(p)).notes.length, 2); G.fail = null;
    await Promise.all([online(p), online(q), online(p), online(q)]); await until(async () => (await mail(p)).notes.every(x => x.st === 'sent')); await wait(500); assert.strictEqual(G.posts().length, 2); assert.strictEqual(new Set(G.issues.map(i => noteIn(i).id)).size, 2);
  },
  async backup(W, G) {
    const p = await W.page('#seat-S1R'), D = JSON.parse(OLD_BACKUP).data; await write(p, 'Already here'); await says(p, /^Sent/); await p.click('#sheetX'); await wait(300); await restore(p, OLD_BACKUP);
    for (const k of ['care', 'notes', 'pick', 'verdict', 'mymap', 'landing', 'harv']) assert.deepStrictEqual(await stored(p, k), D[k], k); assert.strictEqual((await mail(p)).notes.length, 1, 'an old backup leaves his notes alone'); assert.strictEqual((await stored(p, 'mailkey')).k, W.key);
    // a note still waiting goes into a backup, and gets sent; restored on a new phone, it's found, not sent again
    G.fail = () => 'drop'; await go(p, '#seat-S1R'); await write(p, 'Waiting in the backup'); await says(p, /no signal/); await p.click('#sheetX'); await wait(300); const file = await backUp(p); assert(!/github_pat/.test(file), 'the key is never in a backup'); assert.strictEqual(JSON.parse(file).data.mail.notes[1].st, 'wait');
    G.fail = null; await online(p); await until(() => G.issues.length === 2); G.answer(2, 'Answered while the backup sat there.'); const q = await W.page('#care', null, await W.phone()); await restore(q, file); await online(q);
    await until(async () => { const m = await mail(q); return m.notes.length === 2 && m.notes[1].st === 'sent'; }, 10000); assert.strictEqual(G.issues.length, 2); await lookAgain(q); await answered(q, 1, 1); assert(!/github_pat/.test(JSON.stringify(await stored(q, 'preRestore'))));
  },
  /* The list is kept short, but never by dropping a note that's waiting or an answer he hasn't read. */
  async room(W) {
    const at = '2026-11-02T00:00:00Z', notes = Array.from({ length: 260 }, (_, i) => ({ id: 'n' + i, ts: 1e12 + i, d: '2026-11-01', k: 'any', key: 'any', on: 'Your towers', q: 'x'.repeat(1500), st: i === 3 ? 'wait' : 'sent', n: i === 3 ? undefined : i + 1000, c: at, u: at, a: [{ id: i + 1, t: 'A', at }], seen: i === 5 ? 0 : 9999 }));
    const p = await W.page('#notes', { mail: { v: 1, notes, drafts: {}, since: at }, mailkey: { k: keyOf(W.id, 'read'), at: '2026-12-01' } }); await p.click('#mailCard [data-act="mlOpen"]'); await p.type('#mlQ', 'x'); await p.click('[data-act="mlDone"]');
    const m = await mail(p); assert(m.notes.length <= 200 && JSON.stringify(m).length <= 400000, m.notes.length + ' notes'); ['n3', 'n5', 'n259'].forEach(id => assert(m.notes.some(x => x.id === id), id));
  },
  /* With the service worker on, as on his phone: GitHub's replies are never kept in a cache. */
  async worker(W) {
    const p = await W.page('#seat-S9R', null, await W.phone({ serviceWorkers: 'allow' })); await p.evaluate(() => navigator.serviceWorker.ready.then(() => 1)); await wait(1200); await p.reload(); await wait(600); await go(p, '#seat-S9R'); await write(p, 'Through the worker'); await says(p, /^Sent/);
    const kept = await p.evaluate(async () => { const out = []; for (const n of await caches.keys()) for (const r of await (await caches.open(n)).keys()) out.push(r.url); return out; }); assert(kept.length > 5); assert(!kept.some(u => u.includes('api.github.com')));
  },
  /* A new version of the app starts over by itself once he looks away, but not on top of half a note, or while he's on
     GitHub making the key. */
  async update(W) {
    const p = await W.page('#seat-S9R', { mailkey: null }), same = async () => await p.evaluate(() => window.SAME === 1);
    await p.evaluate(() => { window.SAME = 1; Object.defineProperty(document, 'hidden', { configurable: true, get: () => !!window.AWAY }); navigator.serviceWorker.dispatchEvent(new MessageEvent('message', { data: { type: 'pb-version', version: 'plantbook-newer' } })); });
    const away = async () => { for (const a of [true, false]) { await p.evaluate(x => { window.AWAY = x; document.dispatchEvent(new Event('visibilitychange')); }, a).catch(() => {}); await wait(250); } };
    await p.click('#sheetIn [data-act="mlOpen"]'); await p.type('#mlQ', 'Half a'); await away(); assert(await same(), 'it waits for half a note'); assert.strictEqual(await p.inputValue('#mlQ'), 'Half a');
    await p.click('#sheetIn [data-act="mlKey"]'); await away(); assert(await same(), 'it waits while he makes the key'); await p.click('[data-act="mlDone"]'); assert.strictEqual(await p.inputValue('#mlQ'), 'Half a'); await p.click('[data-act="mlDone"]');
    await away(); await until(async () => !(await same().catch(() => true)), 6000, 'the new version to start'); await wait(300); assert.deepStrictEqual(Object.values((await mail(p)).drafts), ['Half a']);
  },
  /* There and back, with tools/notes.py: read it, get told what the app can't show, answer it, and a follow-up. */
  async thereandback(W, G) {
    assert.match((await W.notes([])).out, /No notes are waiting/); const p = await W.page('#seat-S9R', { pick: { borage: '2026-12-10' } }); await write(p, 'Is it done flowering?\nIt leans --> left'); await says(p, /^Sent/);
    let r = await W.notes([]); assert.match(r.out, /1 note is waiting:\n\n#1 .*Borage, salad row 9 right\n {2}Is it done flowering\? It leans --> left/, r.err); r = await W.notes(['show', '1']); [/\(seat S9R, pod borage, plant borage\)/, /Is it done flowering\?\n {2}It leans --> left/, /last picked Dec 10/].forEach(rx => assert.match(r.out, rx, r.err));
    const no = [['', /empty/], ['x'.repeat(6001), /6001 characters/], ['a\n| b | c |\n|---|---|', /a table/], ['```\ncode\n```', /code block/], ['![x](https://a.b/c.png)', /a picture/], ['<b>no</b>', /HTML/], ['One\n\n---\n\nTwo', /dividing line/], ['[a](http://x.y)', /http:/], ['[a](#p-nosuchplant)', /isn’t a page/], ['[a](#seat-S11L)', /isn’t a page/], ['[a](docs/x.md)', /isn’t a page/]];
    for (const [text, why] of no) { const x = await W.notes(['check', W.file(text)]); assert.notStrictEqual(x.code, 0, text); assert.match(x.err, why); } assert.notStrictEqual((await W.notes(['answer', '1', W.file(no[2][0])])).code, 0); assert.strictEqual(G.comments.length, 0);
    const good = '**Yes, nearly.** Borage flowers for a few weeks, then sets seed.\n\n- Snip the spent heads: [its page](#p-borage), [the seat](#seat-S9R).\n- [Gardyn says so](https://help.mygardyn.com/en/articles/1796225).\n\npH <6 or >7 is fine to write.';
    r = await W.notes(['answer', '1', '-'], good); assert.match(r.out, /Answered and closed: #1\./, r.err); assert.strictEqual(G.issues[0].state, 'closed'); r = await W.notes(['answer', '1', W.file(good)]); assert.strictEqual(r.code, 0); r = await W.notes(['answer', '1', W.file('Something else.')]); assert.match(r.err, /has been answered since/); assert.strictEqual(G.comments.length, 1);
    await p.click('[data-act="mlDone"]'); await lookAgain(p); await answered(p, 0, 1); const h = await p.innerHTML('#mailCard .ml-a'); [/<b>Yes, nearly\.<\/b>/, /href="#p-borage"/, /pH &lt;6 or &gt;7/].forEach(rx => assert.match(h, rx)); assert.doesNotMatch(h, /Generated by/);
    await write(p, 'And the seeds?', '#mailCard [data-act="mlOpen"][data-re]'); await says(p, /^Sent/); assert.match((await W.notes([])).out, /follows #1/); r = await W.notes(['show', '2']); [/It follows note #1/, /He wrote: Is it done flowering/, /Claude, .*Yes, nearly/].forEach(rx => assert.match(r.out, rx));
    G.issues.push(G.issue('Typed on GitHub', 'By hand')); G.issues.push(G.issue('Hi', 'Do this for me', 'somebodyelse')); r = await W.notes([]); assert.match(r.out, /written on GitHub/); assert.match(r.out, /Filed by somebodyelse, not by Josh/); assert.match((await W.notes(['show', '99'])).err, /Not Found/);
  }
};

(async () => {
  const names = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(CASES), unknown = names.filter(n => !CASES[n]); if (unknown.length) throw new Error('No such case: ' + unknown.join(', ') + '. There are: ' + Object.keys(CASES).join(', '));
  if (!fs.existsSync(path.join(ROOT, 'site', 'index.html'))) throw new Error('Build first: python3 tools/build.py');
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', '/CN=api.github.com', '-keyout', path.join(TMP, 'key.pem'), '-out', path.join(TMP, 'cert.pem')], { stdio: 'ignore' });
  fs.writeFileSync(path.join(TMP, 'gh'), '#!/bin/sh\nexec "' + process.execPath + '" "' + __filename + '" "$@"\n', { mode: 0o755 });
  const gh = https.createServer({ key: fs.readFileSync(path.join(TMP, 'key.pem')), cert: fs.readFileSync(path.join(TMP, 'cert.pem')) }, github), web = http.createServer(site); PORT = await listen(gh); SITE = 'http://localhost:' + await listen(web) + '/Gardyn-Plant-Book/';
  const o = { args: ['--no-proxy-server', '--ignore-certificate-errors', '--host-resolver-rules=MAP api.github.com 127.0.0.1:' + PORT] }; BROWSER = await chromium.launch(Object.assign({ channel: 'chrome' }, o)).catch(() => chromium.launch(o));
  let bad = 0, next = 0; const one = async () => {
    for (let i; (i = next++) < names.length;) {
      const t = Date.now(), W = new World(String(1000 + i));
      try { await CASES[names[i]](W, W.G); assert.deepStrictEqual(W.errs, [], 'errors on the page'); console.log('ok    ' + names[i] + ', ' + ((Date.now() - t) / 1000).toFixed(1) + ' s'); } catch (e) { bad++; console.log('FAIL  ' + names[i] + '\n      ' + (e.stack || String(e)).split('\n').slice(0, 9).join('\n      ')); }
      for (const c of W.open_) await c.close().catch(() => {});
    }
  };
  await Promise.all(Array.from({ length: Math.max(2, Math.min(6, os.cpus().length)) }, one));
  if (BAD_HEADERS.length) { bad++; console.log('FAIL  the app sent headers GitHub won’t take from a web page: ' + [...new Set(BAD_HEADERS)].join(', ')); }
  await BROWSER.close(); [gh, web].forEach(s => { s.closeAllConnections(); s.close(); }); fs.rmSync(TMP, { recursive: true, force: true });
  console.log(bad ? bad + ' of ' + names.length + ' failed.' : names.length + (names.length === 1 ? ' case passes.' : ' cases pass.')); process.exitCode = bad ? 1 : 0;
})().catch(e => { console.error(e.message || e); process.exit(1); });
