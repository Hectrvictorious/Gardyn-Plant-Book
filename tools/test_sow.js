#!/usr/bin/env node
/* The sowing planner, checked in the built app in a phone-sized Chrome with its clock set to a fixed day.

     python3 tools/build.py && node tools/test_sow.js     every case, side by side: under a minute
     node tools/test_sow.js moveup backup                 only these

   The dates it expects on December 23, 2026 come from src/sow.js and the maps in src/data.js. When either one changes,
   work the new dates out by hand before changing them here.
   Needs Playwright for Node (npm i -g playwright) and Chrome or its own Chromium. */
'use strict';
const assert = require('assert'), fs = require('fs'), http = require('http'), path = require('path');
const { execFileSync } = require('child_process');
const ROOT = path.dirname(__dirname);
const { chromium } = (() => { try { return require('playwright'); } catch (e) { return require(path.join(execFileSync('npm', ['root', '-g']).toString().trim(), 'playwright')); } })();
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png' };
const site = http.createServer((req, res) => {
  const f = path.join(ROOT, 'site', decodeURIComponent(req.url.split('?')[0]).replace(/^\/Gardyn-Plant-Book\/?/, '') || 'index.html');
  fs.readFile(f, (e, b) => { res.writeHead(e ? 404 : 200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(e ? '' : b); });
});
let BROWSER, SITE;

/* One phone. `has` is what's stored on it already, `day` the date it wakes up on. */
class Phone {
  static async on(day, hash, has) {
    const P = new Phone(); P.errs = [];
    P.ctx = await BROWSER.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, timezoneId: 'America/New_York', serviceWorkers: 'block' });
    P.ctx.setDefaultTimeout(12000); await P.ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await P.ctx.addInitScript(s => { if (navigator.serviceWorker) navigator.serviceWorker.register = () => new Promise(() => {}); if (localStorage.getItem('seeded')) return; localStorage.setItem('seeded', '1'); for (const k in s) localStorage.setItem('pb:' + k, JSON.stringify(s[k])); }, has || {});
    P.p = await P.open(day, hash); return P;
  }
  async open(day, hash) {
    const p = await this.ctx.newPage(); p.on('pageerror', e => this.errs.push(String(e)));
    await p.clock.install({ time: new Date(day + 'T10:00:00-05:00') }); await p.goto(SITE + (hash || '')); await p.waitForSelector('.tab[aria-selected="true"]'); await p.clock.runFor(300); return p;
  }
  /* Tap something by what it does: { act: 'swStart', pod: 'rtat-a' }. It has to be on the page, unless `make` says otherwise. */
  async tap(o, make) {
    const sel = Object.keys(o).map(k => '[data-' + k + '="' + o[k] + '"]').join('');
    if (make) await this.p.evaluate(a => { const b = document.createElement('button'); for (const k in a) b.dataset[k] = a[k]; document.body.appendChild(b); b.click(); b.remove(); }, o);
    else { const b = this.p.locator('#sheet:not([hidden]) ' + sel + ', #sow ' + sel + ', #mine ' + sel + ', #watchDue ' + sel).first(); await b.waitFor({ state: 'attached' }); await b.evaluate(x => x.click()); }
    await this.p.clock.runFor(300);
  }
  async to(day) { await this.p.clock.setSystemTime(new Date(day + 'T10:00:00-05:00')); }
  async care() { await this.tap({ go: 'care', anchor: 'sowSec' }, true); }
  stored(k) { return this.p.evaluate(x => JSON.parse(localStorage.getItem('pb:' + x) || 'null'), k || 'sow'); }
  text(sel) { return this.p.evaluate(s => document.querySelector(s).innerText.replace(/\s+/g, ' ').trim(), sel); }
  sheet() { return this.text('#sheetIn'); }
  toast() { return this.p.textContent('#toast'); }
  /* Every pod on both towers, as the Towers tab draws them. */
  async map() { const out = []; for (const k of ['F', 'S']) { await this.tap({ tower: k }, true); out.push(...await this.p.evaluate(() => [...document.querySelectorAll('#towerWrap .pod')].map(b => (b.dataset.slot || '') + ' ' + (b.dataset.pod || '')))); } return out; }
  /* The start list as [plant, where it's headed]. */
  list() { return this.p.evaluate(() => [...document.querySelectorAll('#sow > .chs-card')].filter(c => c.querySelector('[data-act="swStart"]')).map(c => [c.querySelector('b').textContent, c.querySelector('.sw-to').textContent])); }
}
const start = '2026-12-23', dome = (o) => Object.assign({ id: 'a1', p: 'red-tatsoi', d: '2026-12-02', how: 'cube', st: 'dome', for: 'rtat-a', at: 'S6R', sp: '2026-12-08' }, o), kept = (log, more) => ({ sow: Object.assign({ v: 1, log, pods: {}, pace: 4 }, more) });

const CASES = {
  /* What it says on the day it was made, against dates worked out by hand from the maps and Gardyn's figures. */
  async dates() {
    const A = await Phone.on(start, '#sow'), p = A.p;
    assert.strictEqual(await p.textContent('#sowCount'), '4 to start · 1 in the dome');
    assert.deepStrictEqual(await A.list(), [['Cucumber', 'To follow Cucumber #1, fruiting row 3 center'], ['Red Tatsoi', 'To follow Red Tatsoi A, salad row 6 right'], ["Bull's Blood Beets", "To follow Bull's Blood A, salad row 8 center"], ['Green Tatsoi', 'To follow Green Tatsoi A, salad row 4 center']]);
    assert.match(await A.text('#sow'), /COMING UP About Jan 6 Buttercrunch .*Butterhead .*Red Tatsoi .*Catnip To follow Borage, salad row 9 right/i);
    // Red Tatsoi A was up by September 8, so it sprouted by August 25: 45 to 55 days to its first full picking, then three or four weeks
    await A.tap({ act: 'swOpen', pod: 'rtat-a' }); let s = await A.sheet(); assert.match(s, /PAST ITS USUAL RUN/i); assert.match(s, /By about Oct 19/); assert.match(s, /By about Nov 16/); assert.match(s, /3–4 weeks of bok choy/);
    assert.match(s, /Sprouts about Dec 28–Jan 4/); assert.match(s, /About Jan 18/); assert.match(s, /About Feb 11–28/);
    // Pink celery counts from its sowing, 210 days, and starts six weeks ahead. A mint has no end.
    await A.tap({ act: 'swOpen', pod: 'mint' }, true); s = await A.sheet(); assert.match(s, /NO END DATE/i); assert.match(s, /Nothing is due/); assert.doesNotMatch(s, /Usually done/);
    await A.tap({ act: 'swOpen', bed: 'strawberry' }, true); assert.match(await A.sheet(), /Root one about Mar 2, then one every 4 weeks/);
    await A.tap({ act: 'swLand', bed: 'strawberry' }); assert.strictEqual(await p.inputValue('#lnT'), 'Root an Albion Strawberry');
    assert.strictEqual(await A.stored(), null, 'looking keeps nothing'); assert.strictEqual(await A.stored('mymap'), null); return A;
  },
  /* One tap logs it, the list makes room, and a new round comes two weeks later. Nothing on the map changes. */
  async starting() {
    const A = await Phone.on(start, '#sow'), p = A.p, map = await A.map(); assert(map.length >= 60, map.length + ' seats');
    await A.tap({ act: 'swStart', pod: 'rtat-a' }); let o = await A.stored(); const x = o.log[0];
    assert.deepStrictEqual([o.v, x.p, x.d, x.st, x.for, x.at, x.how], [1, 'red-tatsoi', start, 'dome', 'rtat-a', 'S6R', 'cube']); assert.match(await A.toast(), /Look for a sprout about Dec 28–Jan 4/);
    assert.strictEqual(await p.textContent('#sowCount'), '3 to start · 2 in the dome'); assert(!(await A.list()).some(y => /Tatsoi A/.test(y[1]) && /Red/.test(y[0])));
    for (const pod of ['cuke-1', 'bb-a', 'gtat-a']) await A.tap({ act: 'swStart', pod });
    assert.match(await A.text('#sow'), /Four started in the last two weeks\. The next round is about Jan 6\./); assert.strictEqual((await A.list()).length, 0);
    await A.tap({ act: 'swUndo', id: x.id }); assert.strictEqual((await A.stored()).log.length, 3); assert.strictEqual((await A.list()).length, 1);
    assert.strictEqual(await A.stored('mymap'), null, 'starting something never touches the map'); assert.deepStrictEqual(await A.map(), map);
    await A.to('2027-01-06'); await A.care(); assert.strictEqual((await A.list()).length + await p.locator('#sow .sw-many [data-act="swStart"]').count(), 4, 'a new round');
    await p.reload(); await p.clock.runFor(300); assert.strictEqual((await A.stored()).log.length, 3); return A;
  },
  /* From the dome into its seat by way of Change this pod, and back again when he undoes it. */
  async moveup() {
    const A = await Phone.on(start, '#sow', kept([dome(), dome({ id: 'a2', p: 'catnip', for: 'borage', at: 'S9R', d: '2026-11-20', sp: undefined })])), p = A.p;
    assert.match(await A.text('#watchDue'), /Ready to move up\? Red Tatsoi, sprouted Dec 8/); assert.match(await A.text('#sow'), /No sprout in 33 days/);
    await A.tap({ act: 'swUp', id: 'a1' }); assert.match(await A.sheet(), /Red Tatsoi A is there now, and comes out/); await A.tap({ act: 'chGo', slot: 'S6R' }); assert.match(await A.sheet(), /It’s the one you started on Dec 2/);
    await A.tap({ act: 'chDo', what: 'plant' }); const m = (await A.stored('mymap')).log, x = (await A.stored()).log[0];
    assert.deepStrictEqual(m.map(e => [e.k, e.how]), [['pull', undefined], ['plant', 'picked']]); assert.deepStrictEqual([x.st, x.end, x.pod, x.at], ['up', start, m[1].pod, 'S6R']);
    await A.tap({ act: 'swOpen', pod: x.pod }, true); let s = await A.sheet(); assert.match(s, /Dec 23, started Dec 2/); assert.match(s, /First full picking About Jan 22–Feb 1/); assert.match(s, /Usually done About Feb 12–Mar 1/);
    await A.tap({ act: 'chUndo', id: m[0].id }, true); assert.deepStrictEqual([(await A.stored()).log[0].st, (await A.stored()).log[0].pod, await A.stored('mymap')], ['dome', undefined, null]);
    // the same plant put in by way of the tower: the book asks if it's the one from the dome, and he can say no
    await A.tap({ act: 'chGo', step: 'plant', slot: 'S6R', ex: 'rtat-a', pid: 'red-tatsoi', at: 'S6R', how: 'picked' }, true); assert.match(await A.sheet(), /Is it one from the dome\? Started Dec 2 No, another one/);
    await A.tap({ act: 'swWhich', v: '' }); await A.tap({ act: 'chDo', what: 'plant' }); assert.strictEqual((await A.stored()).log[0].st, 'dome', 'he said it’s another one'); return A;
  },
  /* What he says beats the estimate, and two of a kind with real first days teach it how long his last. */
  async saying() {
    const A = await Phone.on(start, '#sow', { sow: { v: 1, log: [], pods: { 'bb-a': { p: 'bulls-blood', up: '2026-10-01', as: 'up' }, 'bb-b': { p: 'bulls-blood', up: '2026-10-10', as: 'up' } }, pace: 4 } }), p = A.p;
    await A.tap({ act: 'swSay', pod: 'rtat-a', v: 'ok' }); assert(!(await A.list()).some(y => /Red Tatsoi A/.test(y[1])), 'still giving, so not now'); assert.strictEqual((await A.stored()).pods['rtat-a'].ok, start);
    await A.tap({ act: 'swOpen', pod: 'gtat-b' }, true); await A.tap({ act: 'swSay', v: 'bolt' }); let o = (await A.stored()).pods['gtat-b']; assert.deepStrictEqual([o.s, o.sd, o.run], ['bolt', start, undefined], 'no run without a real first day');
    await A.care(); assert.strictEqual((await A.list())[0][1], 'To follow Green Tatsoi B, salad row 4 right', 'bolting goes to the top');
    for (const [pod, v] of [['bb-a', 'slow'], ['bb-b', 'bolt']]) { await A.tap({ act: 'swOpen', pod }, true); await A.tap({ act: 'swSay', v }); }
    o = (await A.stored()).pods; assert.deepStrictEqual([o['bb-a'].run, o['bb-b'].run], [97, 88]);   // up October 1 and 10, two weeks after the sprout
    await A.tap({ act: 'swOpen', pod: 'bb-a' }, true); assert.match(await A.sheet(), /Yours have lasted 13–14 weeks from the sprout \(2 plants\)/); await A.tap({ act: 'swSay', v: 'slow' }); assert.strictEqual((await A.stored()).pods['bb-a'].run, undefined, 'taken off again');
    // a day of his own, and a plant he's chosen to follow
    await A.tap({ act: 'swOpen', pod: 'lollo' }, true); await A.tap({ act: 'swDayOpen' }); await p.fill('#swDay', '2026-11-03'); await p.clock.runFor(200); assert.match(await A.sheet(), /Went in Nov 3 Change it/); assert.strictEqual((await A.stored()).pods.lollo.up, '2026-11-03');
    await A.tap({ act: 'swElse' }); await p.selectOption('#swNxAny', 'muir'); await p.clock.runFor(200); assert.match(await A.sheet(), /Muir Your choice for this seat/); await A.tap({ act: 'swSkip', v: '1' }); assert.match(await A.sheet(), /leaves this seat out/); return A;
  },
  /* A plant he pulled, one he logged lost, and the ones he said had fallen over. */
  async gone() {
    const A = await Phone.on(start, '#sow', { trouble: { v: 1, log: [{ id: 't1', p: 'dill', pod: 'dill', label: 'Dill', at: 'S10R', d: '2026-12-11', st: 'lost', end: '2026-12-13', sy: [], ph: [], looks: [] }], gnat: {} } }), p = A.p;
    assert.match(await A.text('#sow'), /Are these still growing\?.*Borage salad row 9 right Yes It’s gone Pink Celery A/); assert.deepStrictEqual((await A.list())[0], ['Dill', 'To follow the one at salad row 10 right'], 'lost comes first');
    await A.tap({ act: 'swSay', pod: 'celery-a', v: 'ok' }); assert.doesNotMatch(await A.text('.sw-ask'), /Celery/);
    await A.tap({ act: 'chGo', step: 'pull', slot: 'S9R' }); await A.tap({ act: 'chDo', what: 'pull' }); await A.care();
    assert.strictEqual(await p.locator('.sw-ask').count(), 0); assert((await A.list()).some(y => y[0] === 'Catnip' && y[1] === 'For salad row 9 right'), 'an emptied seat asks for its next plant'); await A.tap({ act: 'swStart', pod: 'borage' }); assert.deepStrictEqual([(await A.stored()).log[0].p, (await A.stored()).log[0].at], ['catnip', 'S9R']); return A;
  },
  /* The form, with a plant that isn't in the book. A name is only ever text. */
  async form() {
    const A = await Phone.on(start, '#sow'), p = A.p, name = '<img src=x onerror="window.PWNED=1">"Verbena\'';
    await A.tap({ act: 'swNew' }); await A.tap({ act: 'swSave' }); assert.match(await A.toast(), /which plant/); await p.selectOption('#swWho', '+'); await p.clock.runFor(200); await p.fill('#swNm', name); await A.tap({ act: 'swChip', k: 'g', v: 'herbs' });
    assert.strictEqual(await p.inputValue('#swNm'), name.slice(0, 40), 'a tap doesn’t eat what he typed'); await A.tap({ act: 'swChip', k: 'how', v: 'seed' }); await p.fill('#swStartDay', '2026-12-10'); await p.clock.runFor(200);
    await p.selectOption('#swFor', 'at:F5R'); await A.tap({ act: 'swChip', k: 'sp', v: start }); await A.tap({ act: 'swSave' }); const x = (await A.stored()).log[0];
    assert.deepStrictEqual([x.p, x.name, x.g, x.d, x.how, x.at, x.sp, x.st], [undefined, name.slice(0, 40), 'herbs', '2026-12-10', 'seed', 'F5R', start, 'dome']);
    await A.care(); for (const h of ['#seat-F5R', '#sow']) { await p.evaluate(v => { location.hash = v; }, h); await p.clock.runFor(400); } assert.strictEqual(await p.evaluate(() => window.PWNED), undefined); assert.strictEqual(await p.locator('#sow img[src="x"]').count(), 0);
    await A.tap({ act: 'swCase', id: x.id }); await A.tap({ act: 'swEdit' }); await p.fill('#swNm', 'Lemon verbena'); await A.tap({ act: 'swSave' }); assert.strictEqual((await A.stored()).log[0].name, 'Lemon verbena');
    await A.tap({ act: 'swDel' }); assert.strictEqual((await A.stored()).log.length, 1, 'the first tap only asks'); await A.tap({ act: 'swDel' }); assert.strictEqual(await A.stored(), null); return A;
  },
  /* The year's plan: a proposal until he says so, and nothing on the map either way. */
  async plan() {
    const A = await Phone.on('2027-01-02', '#sow'), p = A.p, few = () => p.locator('#sow .sw-many [data-act="swStart"]').count();
    assert.match(await A.text('.sw-plan'), /104 starts .* It’s a proposal/); await A.tap({ act: 'swPlan' }); await A.tap({ act: 'swPlanOn' }); await A.care(); assert.strictEqual(await few(), 12); assert.deepStrictEqual((await A.stored()).plan, { id: '2027', off: [] });
    await A.tap({ act: 'swStart', row: '2026-12-26-S10C' }); assert.deepStrictEqual([(await A.stored()).log[0].p, (await A.stored()).log[0].at, (await A.stored()).log[0].row], ['cucumber', 'S10C', '2026-12-26-S10C']); assert.strictEqual(await few(), 11);
    await A.tap({ act: 'swOpen', row: '2027-02-06-F4C' }, true); assert.match(await A.sheet(), /Only if the potato slice comes up clean.*A seat change, if you want it\. Fruiting row 4 center has Cucumber #2 now\./);
    await A.tap({ act: 'swOpen', row: '2026-12-26-S7R' }, true); assert.match(await A.sheet(), /in the seat you chose on December 23/); assert.doesNotMatch(await A.sheet(), /Only if|if you want it/, 'a seat he’s said yes to isn’t offered as a question'); await A.tap({ act: 'swRowOff' }); await A.care(); assert.strictEqual(await few(), 10);
    await A.tap({ act: 'swOpen', pod: 'butterhead' }, true); assert.match(await A.sheet(), /Start the next Now, by the 2027 plan/); assert.strictEqual(await A.stored('mymap'), null);
    await A.tap({ act: 'swPlan' }, true); await A.tap({ act: 'swPlanOff' }); await A.care(); assert.strictEqual((await A.stored()).plan, undefined); assert.match(await A.text('#sow'), /To follow Red Tatsoi A/); return A;
  },
  /* The January 23 move he said yes to. Before the day no step counts as ready; on it, each opens as its seat clears; and ticking all five draws what Next showed. */
  async january() {
    const A = await Phone.on(start), p = A.p, seats = async mode => { for (const o of [{ go: 'towers' }, { tower: 'S' }, { mode }]) await A.tap(o, true); return p.evaluate(() => [...document.querySelectorAll('#towerWrap .pod')].map(b => b.dataset.slot + ' ' + (b.dataset.pod || ''))); };
    const steps = async () => { await A.tap({ go: 'towers' }, true); const n = await p.textContent('#today [data-anchor="moves"] .big'); await A.tap({ go: 'care', anchor: 'moves' }, true); return [await p.evaluate(() => [...document.querySelectorAll('#moves .mv-item')].slice(0, 5).map(x => [x.querySelector('b').textContent, x.querySelector('.mv-meta .chip').textContent])), n + ' ready']; };
    const who = ['Dill', 'Golden Purslane', 'Borage', 'Dill', 'Cucumber #3'], all = t => who.map(w => [w, t]); assert.deepStrictEqual(await steps(), [all('On Jan 23'), '0 ready']);
    const now = await seats('now'), next = await seats('plan'), diff = next.filter(x => !now.includes(x)); assert.deepStrictEqual(diff, ['S7R dill-2', 'S9R ', 'S10C cuke-3', 'S10R purslane'], 'four seats change and no others');
    await A.to('2027-01-23'); await p.reload(); await p.clock.runFor(300);
    assert.deepStrictEqual(await steps(), [who.map((w, i) => [w, i === 1 || i === 4 ? 'Waiting' : 'Ready']), '3 ready']); assert.match(await A.text('#moves'), /Dill still sits in salad row 10 right.*Golden Purslane still sits in salad row 10 center/);
    for (const key of ['m:dill', 'm:purslane', 'm:borage', 'm:dill-2', 'm:cuke-3']) await A.tap({ act: 'toggleMoveKey', key }, true);
    assert.deepStrictEqual(await steps(), [all('Done Jan 23'), '0 ready']); assert.deepStrictEqual(await seats('now'), next);
    await A.tap({ act: 'toggleMoveKey', key: 'm:cuke-3' }, true); assert((await seats('now')).includes('S10C '), 'and a tick comes off again'); return A;
  },
  /* In a backup and out again; an older backup leaves the planner's record alone; a damaged record doesn't stop the app. */
  async backup() {
    const A = await Phone.on(start, '#care', kept([dome()], { plan: { id: '2027', off: [] } })), p = A.p; const [d] = await Promise.all([p.waitForEvent('download'), p.locator('#dataCard [data-act="bkNow"]').evaluate(b => b.click())]), file = fs.readFileSync(await d.path(), 'utf8');
    const put = async (B, text) => { await B.p.setInputFiles('input[data-restore]', { name: 'b.txt', mimeType: 'text/plain', buffer: Buffer.from(text) }); await B.p.locator('[data-act="bkRestoreGo"]').waitFor({ state: 'attached' }); const said = await B.text('#dataCard'); await B.p.locator('[data-act="bkRestoreGo"]').evaluate(b => b.click()); await B.p.clock.runFor(500); return said; };
    const B = await Phone.on(start, '#care'); assert.match(await put(B, file), /1 sowing/); assert.deepStrictEqual(await B.stored(), await A.stored()); assert.match(await B.text('#sow'), /Red Tatsoi READY\?/i);
    const old = JSON.parse(file.slice(file.indexOf('{'))); delete old.data.sow; old.version = '2026.12.23a'; await put(B, JSON.stringify(old)); assert.strictEqual((await B.stored()).log.length, 1, 'an older backup doesn’t know about it, so it stays');
    for (const sow of ['nonsense', 7, [], { log: 'x', pods: [], pace: 99 }, { v: 1, log: [null, {}, { id: 'z' }, { id: 'q', p: 'nope', d: '2026-12-20' }, dome({ d: 'soon' }), dome({ for: 'not-a-pod', at: 'Z9Z' })], pods: { 'rtat-a': null, ghost: { s: 'bolt' }, dill: { up: 'x' } }, plan: { id: '1999' } }]) {
      const C = await Phone.on(start, '#sow', { sow }); assert.match(await C.text('#sow'), /Start now/i, JSON.stringify(sow)); await C.tap({ lens: 'age' }, true); assert.deepStrictEqual(C.errs, [], JSON.stringify(sow)); await C.ctx.close();
    }
    A.errs.push(...B.errs); await B.ctx.close(); return A;
  },
  /* Left open overnight, open twice, and a phone that's full. */
  async holding() {
    const A = await Phone.on(start, '#sow', kept([dome({ sp: undefined, d: '2026-12-20' })])), p = A.p, q = await A.open(start, '#sow');
    await A.tap({ act: 'swStart', pod: 'bb-a' }); await q.waitForFunction(() => /3 in the dome/.test(document.getElementById('sowCount').textContent));
    await A.to('2027-01-06'); await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.clock.runFor(200); assert.match(await p.textContent('#mastDate'), /Jan 6/); assert.match(await A.text('#sow'), /a sprout was due/i);
    await p.evaluate(() => { const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'pb:sow') throw new Error('full'); return set.call(this, k, v); }; }); await A.tap({ act: 'swSprout', id: 'a1' }); assert.match(await A.toast(), /couldn’t keep that/); return A;
  },
  /* A year of doing what it says, a week at a time: the towers stay planted, the dome stays manageable, and every start
     finds its seat. Once by the estimates, once by the plan. */
  async year() { return year(false); },
  async planyear() { return year(true); }
};
async function year(byPlan) {
  const A = await Phone.on(start, '#sow', kept([], byPlan ? { plan: { id: '2027', off: [] } } : null)), went = []; let day = Date.UTC(2026, 11, 23, 15), most = 0;
  for (let w = 0; w < 54; w++, day += 7 * 864e5) {
    await A.p.clock.setSystemTime(new Date(day));
    const r = await A.p.evaluate(() => {
      const click = o => { const b = document.createElement('button'); for (const k in o) b.dataset[k] = o[k]; document.body.appendChild(b); b.click(); b.remove(); }, log = () => (JSON.parse(localStorage.getItem('pb:sow') || 'null') || { log: [] }).log, care = () => click({ go: 'care', anchor: 'sowSec' });
      const t = Date.parse(new Date().toLocaleDateString('en-CA')), age = d => (t - Date.parse(d)) / 864e5, out = { bad: [], start: 0 }; care();
      for (const { id } of log().filter(x => x.st === 'dome')) {
        const x = () => log().find(y => y.id === id), rooted = ['runner', 'cut'].includes(x().how); if (!rooted && !x().sp && age(x().d) >= 7) click({ act: 'swSprout', id });
        if (!(rooted ? age(x().d) >= 28 : x().sp && age(x().sp) >= 14)) continue;
        click({ act: 'swUp', id }); const seat = document.querySelector('#sheetIn [data-act="chGo"]'); if (seat) seat.click(); const go = document.querySelector('#sheetIn [data-act="chDo"][data-what="plant"]'); if (go) go.click(); if (x().st !== 'up') out.bad.push(x().p + ' found no seat');
      }
      care(); [...document.querySelectorAll('#sow [data-act="swStart"]')].map(b => Object.assign({}, b.dataset)).forEach(d => { const n = log().length; click(d); if (log().length !== n + 1) out.bad.push('nothing logged for ' + JSON.stringify(d)); else out.start++; });
      out.dome = log().filter(x => x.st === 'dome').length; click({ lens: 'age' }); out.due = 0; out.pods = 0; ['S', 'F'].forEach(k => { click({ tower: k }); out.pods += document.querySelectorAll('.pod[data-pod]').length; out.due += document.querySelectorAll('.pod.k-due').length; }); return out;
    });
    assert.deepStrictEqual(r.bad, []); most = Math.max(most, r.dome); went.push(r.start); if (w > 12) assert(r.due <= (byPlan ? 12 : 8), 'week ' + w + ': ' + r.due + ' past their run'); assert(r.pods >= 43, 'week ' + w + ': ' + r.pods + ' pods planted');
  }
  if (byPlan) assert.strictEqual(went.reduce((a, b) => a + b), 104, 'every start in the plan'); else for (let i = 1; i < went.length; i++) assert(went[i] + went[i - 1] <= 5, 'at most four starts in two weeks, and a runner');
  assert(most <= (byPlan ? 14 : 10), most + ' in the dome at once'); return A;
}

(async () => {
  const names = process.argv.slice(2), run = names.length ? names : Object.keys(CASES); names.forEach(n => { if (!CASES[n]) { console.error('No case called ' + n + '. There are: ' + Object.keys(CASES).join(', ')); process.exit(2); } });
  await new Promise(ok => site.listen(0, '127.0.0.1', ok)); SITE = 'http://127.0.0.1:' + site.address().port + '/Gardyn-Plant-Book/'; BROWSER = await chromium.launch({ channel: undefined });
  let bad = 0; const queue = run.slice(), one = async () => {
    for (let n; (n = queue.shift());) {
      const t = Date.now();
      try { const A = await CASES[n](); assert.deepStrictEqual(A.errs, [], 'errors on the page'); await A.ctx.close(); console.log('ok    ' + n + ', ' + ((Date.now() - t) / 1000).toFixed(1) + ' s'); }
      catch (e) { bad++; console.log('FAIL  ' + n + '\n' + String(e && e.stack || e).split('\n').slice(0, 14).join('\n')); }
    }
  };
  await Promise.all([one(), one(), one()]); await BROWSER.close(); site.close();
  console.log(bad ? bad + ' of ' + run.length + ' failed.' : run.length === 1 ? '1 case passes.' : run.length + ' cases pass.'); process.exit(bad ? 1 : 0);
})();
