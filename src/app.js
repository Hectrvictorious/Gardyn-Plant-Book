/* Swan's Island Plant Book: the app. Reads window.PB (data.js). No libraries. */
(function () {
  'use strict';
  const P = window.PB;
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const APP_VERSION = P.version;
  const NEWS = 'January 23: the move you said yes to is on the salad tower’s map. Tap Next there to see the next cucumber at row 10 center, the new dill at row 7 right and the purslane at row 10 right, with the old dill and the borage out. <button class="linkish" data-go="care" data-anchor="moves">Next steps, in Care</button>, has the five steps, and they turn ready that day. Sowing counts back from it: start the dill as soon as you can, and the cucumber by December 26. Nothing has moved yet.<br><br>Sowing: the book now says what to start, and when, so a young plant is ready as an old one finishes. <button class="linkish" data-go="care" data-anchor="sowSec">Sowing, in Care</button>, lists what to start now, what’s in the dome and when it can move up, and what comes next. The dates come from your maps, what you log, and Gardyn’s own growing times, and “about” marks an estimate. If you know the day a plant went in, set it on that plant and its dates get closer. On the towers, Age colors each pod by how far along it is. There’s a plan for all of 2027 to look over too. It’s only a proposal, and nothing on your maps moved.<br><br>Send to The Landing goes by way of GitHub now. The service that carried your tasks stopped taking them on December 16, so any you sent since then are still on this phone. They all go once you’ve done one step at the top of Today in The Landing, and after that everything goes by itself. <button class="linkish" data-go="care" data-anchor="landSec">The Landing, in Care</button>, lists what’s waiting and says why.<br><br>Note to Claude: ask about a plant, a seat, a care job or the app itself, or just say what you see, with a photo if it helps. The answer comes back to the same spot by the next day, and to the top of this tab. Look for it on every plant and seat, under each job in Care, in the Plant Doctor and under tonight’s bowl. Tell Claude, under Your changes, and Ask Claude about it, on an entry in Plant trouble, go the same way now. It takes a few minutes to set up, once: <button class="linkish" data-go="care" data-anchor="mailSec">Notes to Claude, in Care</button>.<br><br>Plant trouble: when a plant struggles or dies, tap its pod and choose Struggling or lost? Log what you see, the roots, gnats, the day and a photo. The book says what to look at next, asks again in three days, and counts what repeats. October’s three bean losses are already in, so add the one that’s failing now, and any others you remember, from Plant trouble on the Care tab. It counts and never guesses at a cause, and nothing on your maps moved.<br><br>Care also has a fungus gnat guide, with a date for every round and what to watch for with the cat.<br><br>Still new from the last updates: Send to The Landing, Change this pod, thirteen plants on the Ideas tab, and Parts and supplies under Care. Two things there are worth doing soon: in Kelby, Settings, then Advanced, check that each tower’s firmware reads 627 or later, and ask Gardyn support for two water-level sensors, which it has sent free to owners out of warranty.'; // shown once to returning users

  /* ----- Storage (this phone only) ----- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem('pb:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('pb:' + k, JSON.stringify(v)); } catch (e) { /* storage off: the page still works */ } if (TRACKED.has(k)) touched(); },
    raw(k, v) { try { if (v == null) localStorage.removeItem('pb:' + k); else localStorage.setItem('pb:' + k, JSON.stringify(v)); } catch (e) {} }
  };
  const KEYS = ['done', 'care', 'camp', 'trouble', 'notes', 'trail', 'ui', 'seenVersion', 'installLater', 'bowl', 'bowls', 'mgsel', 'pick', 'verdict', 'scout', 'ate', 'foot', 'podseats', 'prints', 'printer', 'fgame', 'harv', 'hamt', 'flow', 'hprice', 'seeds', 'asks', 'mymap', 'landing', 'mail', 'sow'];
  /* What counts as something worth backing up: everything but view settings and the game score. */
  const TRACKED = new Set(KEYS.filter(k => !['ui', 'seenVersion', 'installLater', 'bowl', 'mgsel', 'fgame'].includes(k)));
  function touched() { const d = store.get('dirty', null) || { n: 0, since: todayISO() }; d.n++; store.raw('dirty', d); }
  let DONE = store.get('done', {});
  let CARE = store.get('care', {});
  let CAMP = store.get('camp', {});
  let NOTES = store.get('notes', {});
  let TRAIL = store.get('trail', {});
  const UI = Object.assign({ tower: 'S', mode: 'now', filter: 'tower', lens: 'light' }, store.get('ui', {}));
  const saveUI = () => store.set('ui', UI);

  /* ----- Dates (Maine time) ----- */
  function todayISO() { const d = new Date(); const y = d.getFullYear(), m = d.getMonth() + 1, day = d.getDate(); return y + '-' + String(m).padStart(2, '0') + '-' + String(day).padStart(2, '0'); }
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  function fmtDate(iso) { if (!iso) return ''; const [y, m, d] = iso.split('-').map(Number); return MONTHS[m - 1] + ' ' + d; }
  function dayNum(iso) { const [y, m, d] = iso.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 86400000); }
  function addDays(iso, n) { const t = new Date((dayNum(iso) + n) * 86400000); return t.getUTCFullYear() + '-' + String(t.getUTCMonth() + 1).padStart(2, '0') + '-' + String(t.getUTCDate()).padStart(2, '0'); }

  /* ----- Seats ----- */
  const COL = { L: 'left', C: 'center', R: 'right' };
  const ZONE = { high: 'High light', medium: 'Medium light', low: 'Low light' };
  const ZRANK = { low: 0, medium: 1, high: 2 };
  function parse(s) { const m = /^([SF])(\d+)([LCR])$/.exec(s || ''); return m ? { t: m[1], r: +m[2], c: m[3] } : null; }
  function zoneOf(s) { const p = parse(s); if (!p) return null; const { r, c } = p; if (r === 1 || r === 10) return 'low'; if (r === 2 || r === 9) return 'medium'; if (c === 'C') return 'high'; if (c === 'L') return r % 2 ? 'high' : 'medium'; return r % 2 ? 'medium' : 'high'; }
  function facing(s) { return parse(s).r % 2 ? 'right' : 'left'; }
  function seatName(s, tower) { const p = parse(s); if (!p) return s === 'dome' ? 'the dome' : s === 'sow' ? 'not sown yet' : s === 'out' ? 'comes out' : s === 'tbd' ? 'a seat you’ll choose' : s; const base = 'row ' + p.r + ' ' + COL[p.c]; return tower ? (p.t === 'S' ? 'salad ' : 'fruiting ') + base : base; }
  function seatTitle(s) { const p = parse(s); return (p.t === 'S' ? 'Salad tower' : 'Fruiting tower') + ', row ' + p.r + ' ' + COL[p.c]; }
  function leanText(s) {
    const { r, c } = parse(s); const out = r % 2 ? 'R' : 'L';
    if (c === out) return 'Leans off the tower into open air.';
    if (c === 'C') return 'Leans toward the ' + (r % 2 ? 'right' : 'left') + ' pod.';
    return 'Leans across, toward the center pod.';
  }

  /* ----- Moves ----- */
  const POD = {}; P.pods.forEach(p => { POD[p.id] = p; });
  const MOVE_BY_POD = {}; P.moves.forEach(m => { if (m.pod) MOVE_BY_POD[m.pod] = m; });
  const mkey = m => m.pod ? 'm:' + m.pod : m.at ? 'c:' + m.at : 't:' + m.id;
  const isDone = m => !!DONE[mkey(m)] || !!doneBy(m);
  const doneDate = m => DONE[mkey(m)] || (doneBy(m) || {}).d || '';
  /* A pod's seat today: Josh's own changes first (see "Your changes" below), then the code's map and the steps he's ticked. */
  function cur(pod) { return pod.id in MINE.seat ? MINE.seat[pod.id] : baseCur(pod); }
  function baseCur(pod) { const m = BASE_MOVE[pod.id]; return (m && DONE[mkey(m)]) ? pod.plan : pod.now; }
  function planOf(pod) { return pod.id in MINE.seat ? MINE.seat[pod.id] : pod.plan; }
  function onTowerNow(pod) { return !!parse(cur(pod)); }
  function occupants(slot, except) { return P.pods.filter(p => p.id !== except && cur(p) === slot); }
  function capOnNow(slot) {
    if (slot in MINE.cap) { if (MINE.cap[slot]) return { cap: true, mine: true, note: 'Cap: you put it on ' + fmtDate(MINE.cap[slot]) }; const b = baseCap(slot); return b && !b.cap ? b : null; }
    return baseCap(slot);
  }
  function baseCap(slot) {
    const capMove = P.moves.find(m => m.kind === 'cap' && m.at === slot);
    if (capMove && DONE[mkey(capMove)]) return (P.holds.plan || P.holds.now)[slot] || { cap: true, note: 'Cap' };
    const h = P.holds.now[slot]; return h || null;
  }
  function readiness(m) {
    if (m.kind === 'task' || m.kind === 'out') return { ready: true };
    const slot = m.kind === 'cap' ? m.at : POD[m.pod].plan;
    const occ = occupants(slot, m.pod);
    if (occ.length) return { ready: false, why: occ.map(o => o.label).join(' and ') + ' still ' + (occ.length > 1 ? 'sit' : 'sits') + ' in ' + seatName(slot, true) };
    return { ready: true };
  }
  /* What a step is waiting for besides its seat: the day it's for while that's still to come, or what its phase needs first. */
  const waitsFor = m => m.day ? (todayISO() < m.day ? 'On ' + fmtDate(m.day) : '') : (P.phases[m.phase] || {}).gate ? 'At ' + P.phases[m.phase].gate : '';
  function setDone(m, on) { const k = mkey(m); if (on) DONE[k] = todayISO(); else delete DONE[k]; store.set('done', DONE); swSync(); }

  function layout(t, mode) {
    const L = {};
    for (let r = 1; r <= 10; r++) for (const c of ['L', 'C', 'R']) L[t + r + c] = { pods: [], hold: null, next: [] };
    if (mode === 'plan') {
      P.pods.forEach(p => { const s = planOf(p); if (L[s]) L[s].pods.push(p); });
      const H = P.holds.plan || P.holds.now; Object.keys(H).forEach(s => { if (L[s]) L[s].hold = H[s]; });
      Object.keys(MINE.cap).forEach(s => { if (L[s]) L[s].hold = capOnNow(s); });
    } else {
      P.pods.forEach(p => { const s = cur(p); if (L[s]) L[s].pods.push(p); });
      Object.keys(L).forEach(s => { L[s].hold = capOnNow(s); });
      P.pods.forEach(p => { const m = MOVE_BY_POD[p.id]; if (m && !isDone(m) && L[p.plan] && m.kind === 'move') L[p.plan].next.push(p); });
      P.moves.forEach(m => { if (m.kind === 'cap' && !isDone(m) && L[m.at]) L[m.at].capNext = true; });
    }
    return L;
  }

  /* ----- Your changes (Dec 7, 2026): Josh changes the towers himself -----
     Pull a pod, plant something, move a plant, put a Cap on or take one off. Each change is kept on this phone, in
     order (pb:mymap), and replayed over the code's map, each one checked against the seat it started from. When
     Claude brings the code's map up to date, a change finds its pod already in place and stops applying by itself;
     if the code has moved that pod on since, the code wins. Nothing is ever applied twice. A pod he plants gets an
     id ('u-…'), and the code keeps that id when it catches up, so the pod's pickings stay with it. */
  const BASE_PODS = P.pods.slice(), BASE_POD = Object.assign({}, POD), BASE_MOVE = Object.assign({}, MOVE_BY_POD);
  const BASE_PLANT = {}; Object.keys(P.plants).forEach(id => { BASE_PLANT[id] = { status: P.plants[id].status, gone: P.plants[id].gone }; });
  const MINE = { log: [], seat: {}, cap: {}, st: {}, last: {}, diff: new Set(), added: [] };
  function loadMine() { const m = store.get('mymap', null); MINE.log = m && Array.isArray(m.log) ? m.log.filter(e => e && e.id && e.k) : []; }
  function saveMine() { if (MINE.log.length) store.set('mymap', { v: 1, log: MINE.log }); else { store.raw('mymap', null); touched(); } }
  /* st per change: live (on the map now), inmap (the code's map already shows it), stale (the code moved on), note. */
  function replayMine(log) {
    const seat = {}, cap = {}, st = {}, last = {}, added = [];
    const known = id => id in seat || !!BASE_POD[id];
    const seatOf = id => id in seat ? seat[id] : BASE_POD[id] ? baseCur(BASE_POD[id]) : null;
    const capAt = sl => sl in cap ? !!cap[sl] : !!(baseCap(sl) || {}).cap;
    const holder = (sl, except) => { for (const p of BASE_PODS) if (p.id !== except && seatOf(p.id) === sl) return p.id; for (const a of added) if (a.pod !== except && seatOf(a.pod) === sl) return a.pod; return null; };
    log.forEach(e => {
      let s = 'stale';
      if (e.k === 'plant') {
        if (BASE_POD[e.pod]) s = 'inmap';
        else { const h = holder(e.at); if (!h) { added.push(e); seat[e.pod] = e.at; if (capAt(e.at)) cap[e.at] = false; s = 'live'; } else if (BASE_POD[h] && BASE_POD[h].p === (e.p || myPid(e.name))) s = 'inmap'; }
      } else if (e.k === 'pull' || e.k === 'move') {
        const to = e.k === 'pull' ? 'out' : e.to, base = BASE_POD[e.pod] ? baseCur(BASE_POD[e.pod]) : null;
        if (!known(e.pod)) s = e.k === 'pull' && !/^u-/.test(e.pod) ? 'inmap' : 'stale';
        else if (seatOf(e.pod) === e.from && (to === 'out' || !holder(to, e.pod))) { seat[e.pod] = to; if (parse(to) && capAt(to)) cap[to] = false; s = 'live'; }
        else if (base === to) s = 'inmap';
      } else if (e.k === 'cap') {
        if (e.on && holder(e.at)) s = 'stale';
        else if (capAt(e.at) === !!e.on) s = 'inmap';
        else { cap[e.at] = e.on ? e.d : false; s = 'live'; }
      } else s = 'note';
      st[e.id] = s;
      if (s === 'live') { if (e.pod) last[e.pod] = e; [e.at, e.from, e.to].forEach(x => { if (parse(x)) last[x] = e; }); }
    });
    Object.keys(seat).forEach(id => { if (BASE_POD[id] && baseCur(BASE_POD[id]) === seat[id]) delete seat[id]; });
    Object.keys(cap).forEach(sl => { if (!!(baseCap(sl) || {}).cap === !!cap[sl]) delete cap[sl]; });
    const diff = new Set(Object.keys(cap));
    Object.keys(seat).forEach(id => { if (parse(seat[id])) diff.add(seat[id]); const b = BASE_POD[id] ? baseCur(BASE_POD[id]) : null; if (parse(b)) diff.add(b); });
    return { seat, cap, st, last, added, diff };
  }
  const GLY = { greens: 'leaf', herbs: 'sprig', flowers: 'star', fruit: 'round' };
  /* A plant he types in is filed under an id made from its name ('Lemon Verbena' → 'lemon-verbena'). When Claude writes
     its page under that same id, the pod, his notes, photos and seeds all land on the real page. */
  const myPid = name => String(name || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'my-plant';
  const podPlant = e => e.p && P.plants[e.p] ? e.p : myPid(e.name || e.label);
  function applyMine() {
    const r = replayMine(MINE.log);
    Object.assign(MINE, r);
    P.pods.length = 0; BASE_PODS.forEach(p => P.pods.push(p));
    Object.keys(POD).forEach(k => { if (!BASE_POD[k]) delete POD[k]; });
    Object.keys(P.plants).forEach(id => { if (P.plants[id].mine) delete P.plants[id]; });
    r.added.forEach(e => {
      let pid = e.p;
      if (!pid || !P.plants[pid]) {   // typed in by name: a page of its own until Claude writes the real one
        pid = myPid(e.name || e.label);
        if (!P.plants[pid]) P.plants[pid] = { name: e.name, latin: '', group: e.g || 'greens', glyph: GLY[e.g] || 'leaf', tint: 'leaf', status: 'tower', tags: [], mine: true, gb: {}, about: 'You planted it on ' + fmtDate(e.d) + '. It isn’t in the book yet: tell Claude, and its page gets written.', src: [] };
      }
      const pod = { id: e.pod, p: pid, label: e.label || e.name, now: e.at, plan: e.at, mine: e.id };
      P.pods.push(pod); POD[pod.id] = pod;
    });
    // A pod he moved or pulled stops following any step the code still had planned for it.
    Object.keys(MOVE_BY_POD).forEach(k => { delete MOVE_BY_POD[k]; });
    Object.keys(BASE_MOVE).forEach(k => { if (!(k in r.seat)) MOVE_BY_POD[k] = BASE_MOVE[k]; });
    // A plant he planted from the Ideas (or the dome, or the retired list) is on the towers now; one whose last pod he pulled is retired.
    Object.keys(BASE_PLANT).forEach(id => { const pl = P.plants[id]; if (pl) { pl.status = BASE_PLANT[id].status; pl.gone = BASE_PLANT[id].gone; } });
    const on = {}, wait = {}, outBy = {};
    P.pods.forEach(p => { const s = cur(p); if (parse(s)) on[p.p] = 1; else if (s === 'out') { if (p.id in r.seat) outBy[p.p] = r.last[p.id] || { d: '' }; } else wait[p.p] = 1; });
    Object.keys(P.plants).forEach(id => {
      const pl = P.plants[id];
      if (on[id]) { if (pl.status !== 'tower' && pl.status !== 'micro') { pl.status = 'tower'; pl.gone = undefined; } }
      else if (outBy[id] && !wait[id] && (pl.status === 'tower' || pl.mine)) { pl.status = 'retired'; pl.gone = 'You pulled it' + (outBy[id].d ? ' on ' + fmtDate(outBy[id].d) : '') + '.'; }
    });
  }
  /* A step in the code's list that his own change settled: a pod he moved or pulled, a Cap he set, or a seat he chose. */
  function doneBy(m) {
    if (!m) return null;
    if (m.pod) return m.pod in MINE.seat ? MINE.last[m.pod] || { d: '' } : null;
    if (m.kind === 'cap') return m.at in MINE.cap ? MINE.last[m.at] || { d: '' } : null;
    if (m.kind === 'task' && /-seat$/.test(m.id)) { const p = BASE_PODS.find(x => x.plan === 'tbd' && x.id in MINE.seat && (parse(MINE.seat[x.id]) || MINE.seat[x.id] === 'out')); return p ? MINE.last[p.id] || { d: '' } : null; }
    return null;
  }
  loadMine(); applyMine();

  /* ----- Plant glyphs (32 x 32, drawn for this app) ----- */
  const petals = [0, 45, 90, 135, 180, 225, 270, 315].map(a => '<ellipse cx="16" cy="5.6" rx="2.5" ry="4.1" transform="rotate(' + a + ' 16 13)"/>').join('');
  const G = {
    leaf: '<path class="f" d="M6.5 25.5C7 15 13.5 7.5 25.5 6.5 25 18 17.5 25 6.5 25.5Z"/><path class="v" d="M4.5 27.5 9 23M8.6 23.4 21.5 10.5"/>',
    celery: '<path class="k" d="M12 29 13 13M16 29V11M20 29 19 13"/><circle class="f2" cx="12.5" cy="10" r="3.6"/><circle class="f2" cx="16" cy="7.4" r="3.9"/><circle class="f2" cx="19.5" cy="10" r="3.6"/>',
    spoon: '<path class="k2" d="M16 28 9.6 13.6M16 28V9M16 28l6.4-14.4"/><ellipse class="f" cx="8.6" cy="11" rx="4.2" ry="5.2" transform="rotate(-28 8.6 11)"/><ellipse class="f" cx="16" cy="7" rx="4.2" ry="5.2"/><ellipse class="f" cx="23.4" cy="11" rx="4.2" ry="5.2" transform="rotate(28 23.4 11)"/>',
    beet: '<path class="f" d="M16 19C10.5 15.5 9 9.5 11.5 4.5 15.5 7.5 17 13 16 19Z"/><path class="f" d="M16 19C21.5 15.5 23 9.5 20.5 4.5 16.5 7.5 15 13 16 19Z"/><circle class="f" cx="16" cy="23.5" r="5"/><path class="s" d="M16 28.5V31"/>',
    head: '<path class="f" d="M4.5 20.5C4.5 12.5 9.5 7 16 7s11.5 5.5 11.5 13.5c0 4.5-5 7-11.5 7S4.5 25 4.5 20.5Z"/><path class="s" d="M16 27.5c-2.5-4-2.5-10 0-15M16 27.5c2.5-4 2.5-10 0-15M9.5 25.5c-1-4 0-7.5 3-10M22.5 25.5c1-4 0-7.5-3-10"/>',
    frill: '<path class="f" d="M5 20c-1.5-2 0-4.5 2-5-.5-2.5 1.5-4.5 4-4.5.5-2.5 3-3.5 5-2.5 2-1 4.5 0 5 2.5 2.5 0 4.5 2 4 4.5 2 .5 3.5 3 2 5 1 2-.5 4.5-3 4.5-1 2-3.5 3-6 2.5-2.5.5-5-.5-6-2.5-2.5 0-4-2.5-3-4.5Z"/><path class="s" d="M16 26V13M11 24l3-6M21 24l-3-6"/>',
    cos: '<path class="f" d="M13.5 28.5C8.5 26 6 18.5 8 10.5c3.5 3.5 5.5 10 5.5 18Z"/><path class="f" d="M18.5 28.5C23.5 26 26 18.5 24 10.5c-3.5 3.5-5.5 10-5.5 18Z"/><path class="f" d="M16 28.5C11 24 11 12 16 3.5c5 8.5 5 20.5 0 25Z"/><path class="s" d="M16 27V8"/>',
    burnet: '<path class="s" d="M16 30V4"/><g class="f"><ellipse cx="11.5" cy="8.5" rx="3.2" ry="2.3"/><ellipse cx="20.5" cy="8.5" rx="3.2" ry="2.3"/><ellipse cx="11" cy="14.5" rx="3.4" ry="2.4"/><ellipse cx="21" cy="14.5" rx="3.4" ry="2.4"/><ellipse cx="10.5" cy="20.5" rx="3.6" ry="2.5"/><ellipse cx="21.5" cy="20.5" rx="3.6" ry="2.5"/><ellipse cx="16" cy="4" rx="2.4" ry="2.2"/></g>',
    shield: '<circle class="f2" cx="12.5" cy="19" r="8.5"/><path class="s" d="M12.5 19V10.5M12.5 19 5 15M12.5 19l-6 5.5M12.5 19l3 8M12.5 19l8-2.5"/><circle class="f" cx="24" cy="9" r="4.6"/><circle class="s0" cx="24" cy="9" r="1.3"/>',
    star: '<path class="s" d="M16 19v10.5M16 25.5l-4.5-2"/><path class="f" d="M16 3.5l2.6 7.4 7.8.2-6.2 4.8 2.3 7.5L16 19l-6.5 4.4 2.3-7.5-6.2-4.8 7.8-.2Z"/><circle class="s0" cx="16" cy="13" r="1.9"/>',
    feather: '<path class="kf" d="M16 30c-.5-8 .5-17 2.5-26M16.2 23 10 18M16.3 22.5 22.5 18.5M16.6 16.5 11 12M16.8 16 23 12.5M17.4 10.5 13 6.5M17.6 10 22 6.5"/>',
    mint: '<path class="s" d="M16 30V5"/><ellipse class="f" cx="10.5" cy="22" rx="5" ry="3.2" transform="rotate(-25 10.5 22)"/><ellipse class="f" cx="21.5" cy="22" rx="5" ry="3.2" transform="rotate(25 21.5 22)"/><ellipse class="f" cx="11" cy="13.5" rx="4.6" ry="3" transform="rotate(-25 11 13.5)"/><ellipse class="f" cx="21" cy="13.5" rx="4.6" ry="3" transform="rotate(25 21 13.5)"/><ellipse class="f" cx="16" cy="5.5" rx="2.6" ry="3.4"/>',
    succulent: '<path class="kr" d="M16 30c0-6-3-10-7-14M16 24c1.5-4 4.5-7 8-10M16 30V17"/><ellipse class="f" cx="8" cy="13.5" rx="2.6" ry="3.8" transform="rotate(-40 8 13.5)"/><ellipse class="f" cx="11.5" cy="20" rx="2.4" ry="3.4" transform="rotate(60 11.5 20)"/><ellipse class="f" cx="24.5" cy="12" rx="2.6" ry="3.8" transform="rotate(40 24.5 12)"/><ellipse class="f" cx="21" cy="19" rx="2.4" ry="3.4" transform="rotate(-60 21 19)"/><ellipse class="f" cx="16" cy="13.5" rx="2.6" ry="3.8"/>',
    pepper: '<path class="s" d="M16 9c0-2.5 1.2-4.5 3.5-5.5"/><path class="f" d="M12.5 10c-2.5 6-1.5 13.5 2.5 18.5 2 2 4.5 1 4.3-2.5-.2-5.5 1.2-10.5.7-16Z"/><path class="f2" d="M11.5 10.5c1.5-2.5 6.5-2.5 8.5-.5-2.5 1-5.5 1.2-8.5.5Z"/>',
    berry: '<path class="s" d="M16 9.5V4.5"/><path class="f" d="M16 28.5C9 24.5 6 17 9 11.5c2-2.5 12-2.5 14 0 3 5.5 0 13-7 17Z"/><path class="f2" d="M9.5 11.5 12 6.5l4 3.5 4-3.5 2.5 5c-2 1.5-10.5 1.5-13 0Z"/><g class="seed"><circle cx="13" cy="16" r=".85"/><circle cx="19" cy="16" r=".85"/><circle cx="16" cy="19.5" r=".85"/><circle cx="12.5" cy="21.5" r=".85"/><circle cx="19.5" cy="21.5" r=".85"/><circle cx="16" cy="24.5" r=".85"/></g>',
    tomato: '<path class="s" d="M5.5 6c4 0 8 2 11 6M16.5 12c1.5-2 4-3 7-3"/><circle class="f" cx="12" cy="20" r="6.3"/><circle class="f" cx="22" cy="17.5" r="5.3"/><path class="s" d="M12 13.7v2M10 14.5l2 1.2 2-1.2M22 12.2v1.8"/>',
    cuke: '<path class="s" d="M25.5 9 28.5 5"/><path class="f" d="M6.5 25.5c-2.5-3 3.5-13 12-18 4.5-2.7 8.5-1.5 7.5 2.5-1 3.5-7 11-13 15-2.5 1.7-5 2-6.5.5Z"/><g class="s0"><circle cx="13" cy="17" r=".8"/><circle cx="17.5" cy="13" r=".8"/><circle cx="21.5" cy="10" r=".8"/><circle cx="11.5" cy="21.5" r=".8"/><circle cx="16.5" cy="18" r=".8"/></g>',
    pod: '<path class="s" d="M6 8 4.5 4"/><path class="f" d="M6 8c4 0 7 4 9.5 9s6 8.5 11 9c.5 2.5-4.5 3.5-9 .5S8.5 17.5 6 8Z"/><path class="s" d="M10 12.5c.8 1 1.5 2 2 3M14.5 19c.8.9 1.6 1.8 2.5 2.5M19.5 24c1 .5 2 .9 3 1.1"/>',
    lantern: '<path class="s" d="M16 6V2.5"/><path class="f" d="M16 6c6 3.5 9 10.5 6.5 17C20.5 27.5 11.5 27.5 9.5 23 7 16.5 10 9.5 16 6Z"/><path class="s" d="M16 6c-3 5.5-3 14.5 0 21.5M16 6c3 5.5 3 14.5 0 21.5"/>',
    melon: '<path class="s" d="M16 8.5 17 4"/><ellipse class="f" cx="16" cy="18" rx="7.5" ry="9.5"/><path class="s" d="M16 8.5c-2.5 5-2.5 14 0 19M11 10.5c-2 4.5-2 11 0 15M21 10.5c2 4.5 2 11 0 15"/>',
    round: '<path class="s" d="M16 30V20M16 22 10 17M16 21l6-5M16 20v-6"/><circle class="f" cx="9.5" cy="15.5" r="3.8"/><circle class="f" cx="22.5" cy="14.5" r="3.8"/><circle class="f" cx="16" cy="10.5" r="4"/><circle class="f" cx="11" cy="23" r="3.2"/><circle class="f" cx="21.5" cy="22.5" r="3.2"/>',
    broccoli: '<path class="k" d="M13.5 21 12.5 29M18.5 21l1 8"/><circle class="f" cx="10.5" cy="13" r="5"/><circle class="f" cx="19" cy="10" r="5.2"/><circle class="f" cx="22.5" cy="17" r="4.5"/><circle class="f" cx="14" cy="18.5" r="5"/>',
    sunflower: '<path class="s" d="M16 21v9M16 26l4-2"/><g class="f">' + petals + '</g><circle class="s0b" cx="16" cy="13" r="4.2"/>',
    blades: '<path class="k" d="M16 29 10 6M16 29 14 4M16 29l3-24M16 29l7-21"/><path class="fw" d="M19 1.5l.9 1.9 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.3Z"/>',
    sprig: '<path class="s" d="M7 29C11 21 17 12 25 5"/><g class="f"><ellipse cx="8.2" cy="23.5" rx="2" ry="1.2" transform="rotate(-30 8.2 23.5)"/><ellipse cx="12.4" cy="24" rx="2" ry="1.2" transform="rotate(30 12.4 24)"/><ellipse cx="11.6" cy="18" rx="2" ry="1.2" transform="rotate(-30 11.6 18)"/><ellipse cx="15.8" cy="18.6" rx="2" ry="1.2" transform="rotate(30 15.8 18.6)"/><ellipse cx="15.3" cy="12.6" rx="2" ry="1.2" transform="rotate(-30 15.3 12.6)"/><ellipse cx="19.6" cy="13.2" rx="2" ry="1.2" transform="rotate(30 19.6 13.2)"/><ellipse cx="19.4" cy="7.6" rx="2" ry="1.2" transform="rotate(-30 19.4 7.6)"/><ellipse cx="23.4" cy="8.6" rx="2" ry="1.2" transform="rotate(30 23.4 8.6)"/></g>',
    micro: '<path class="s" d="M4.5 28.5h23"/><path class="s" d="M8.5 28.5V19.6M16 28.5V13.4M23.5 28.5V19.6"/><g class="f"><ellipse cx="5.9" cy="18.3" rx="3" ry="1.65" transform="rotate(32 5.9 18.3)"/><ellipse cx="11.1" cy="18.3" rx="3" ry="1.65" transform="rotate(-32 11.1 18.3)"/><ellipse cx="13.4" cy="12.1" rx="3" ry="1.65" transform="rotate(32 13.4 12.1)"/><ellipse cx="18.6" cy="12.1" rx="3" ry="1.65" transform="rotate(-32 18.6 12.1)"/><ellipse cx="20.9" cy="18.3" rx="3" ry="1.65" transform="rotate(32 20.9 18.3)"/><ellipse cx="26.1" cy="18.3" rx="3" ry="1.65" transform="rotate(-32 26.1 18.3)"/></g>',
    umbel: '<path class="s" d="M16 30V15M16 15 7 9.4M16 15l-4.4-7.6M16 15V6.6M16 15l4.4-7.6M16 15l9-5.6"/><g class="f"><circle cx="6.6" cy="8.8" r="2.3"/><circle cx="11.2" cy="6.4" r="2.3"/><circle cx="16" cy="5.4" r="2.3"/><circle cx="20.8" cy="6.4" r="2.3"/><circle cx="25.4" cy="8.8" r="2.3"/></g><path class="f2" d="M16 25.5c-3.8.4-6.8-1.2-8.2-4.2 3.8-.5 6.8 1.1 8.2 4.2Z"/>',
    bell: '<path class="s" d="M13 30V3.5"/><g class="f"><ellipse cx="17.6" cy="8.2" rx="4.2" ry="2.6" transform="rotate(28 17.6 8.2)"/><ellipse cx="18.4" cy="14.4" rx="4.7" ry="2.9" transform="rotate(28 18.4 14.4)"/><ellipse cx="19.2" cy="20.8" rx="5.1" ry="3.1" transform="rotate(28 19.2 20.8)"/></g><g class="s0"><circle cx="19.6" cy="9.4" r=".75"/><circle cx="20.7" cy="15.8" r=".75"/><circle cx="21.7" cy="22.4" r=".75"/></g><path class="f2" d="M13 27.5c-3.6-.1-6.2-1.9-7.3-4.9 3.6 0 6.2 1.8 7.3 4.9Z"/>',
    nberry: '<path class="s" d="M16 10.5c0-3 1.4-5.2 4.2-6.6"/><path class="f2" d="M16 9.6 17.9 12.4 21.3 11.9 19.2 14.6 21.3 17.3 17.9 16.8 16 19.6 14.1 16.8 10.7 17.3 12.8 14.6 10.7 11.9 14.1 12.4Z"/><circle class="f" cx="16" cy="19" r="7.2"/><circle class="fw" cx="13.4" cy="16.6" r="1.5"/>',
    palmate: '<path class="s" d="M16 19v11"/><path class="f" d="M15.6 19.2 9.8 27.3 10.1 20.7 3.8 18.8 9 14.7 6.5 8.6 13 10.1 16 4.2 19 10.1 25.5 8.6 23 14.7 28.2 18.8 21.9 20.7 22.2 27.3 16.4 19.2Z"/><path class="s" stroke-opacity=".5" d="M16 16.6 11.8 23.9M16 16.6 7.7 18.1M16 16.6 9.6 11.2M16 16.6V8.2M16 16.6l6.4-5.4M16 16.6l8.3 1.5M16 16.6l4.2 7.3"/>',
    glory: '<path class="s" d="M5.5 30c2.5-2.6 4.8-6.2 6.7-11.2"/><circle class="f" cx="18.5" cy="12.5" r="9"/><path class="s" stroke-opacity=".45" d="M18.5 12.5V3.5M18.5 12.5l8.6-2.8M18.5 12.5l5.3 7.3M18.5 12.5l-5.3 7.3M18.5 12.5 9.9 9.7"/><circle class="fw" cx="18.5" cy="12.5" r="2.4"/><path class="f2" d="M8.8 26c-2.8.3-4.9-1.1-5.4-3.4 1.3-1 3.2-.9 4.1.4.2-1.6 1.9-2.6 3.4-2 .2 2.5-.6 4.4-2.1 5Z"/>',
    lily: '<g class="f"><ellipse cx="16" cy="7.6" rx="2.7" ry="6.2" transform="rotate(0 16 14)"/><ellipse cx="16" cy="7.6" rx="2.7" ry="6.2" transform="rotate(60 16 14)"/><ellipse cx="16" cy="7.6" rx="2.7" ry="6.2" transform="rotate(120 16 14)"/><ellipse cx="16" cy="7.6" rx="2.7" ry="6.2" transform="rotate(180 16 14)"/><ellipse cx="16" cy="7.6" rx="2.7" ry="6.2" transform="rotate(240 16 14)"/><ellipse cx="16" cy="7.6" rx="2.7" ry="6.2" transform="rotate(300 16 14)"/></g><path class="s" d="M16 14 12.6 9.8M16 14l3.4-4.2M16 14v-5.6"/><g class="s0"><circle cx="12.4" cy="9.5" r="1"/><circle cx="19.6" cy="9.5" r="1"/><circle cx="16" cy="8.2" r="1"/></g><circle class="s0b" cx="16" cy="14" r="1.7"/>',
    lotus: '<g class="f"><path d="M16 23c-4.8-1-8.6-3.8-10.8-7.8 4.6.3 8.4 3 10.8 7.8Z"/><path d="M16 23c4.8-1 8.6-3.8 10.8-7.8-4.6.3-8.4 3-10.8 7.8Z"/><path d="M16 23c-3.6-2.6-6-7-6.6-11.6 3.6 2.2 6 6.6 6.6 11.6Z"/><path d="M16 23c3.6-2.6 6-7 6.6-11.6-3.6 2.2-6 6.6-6.6 11.6Z"/><path d="M16 23c-2.2-5-2-11.5 0-17 2 5.5 2.2 12 0 17Z"/></g><path class="s" d="M3.5 27c4-1.6 8.3-1.6 12.5 0s8.5 1.6 12.5 0"/>',
    cactus: '<path class="f" d="M12.8 21H9.6A2.6 2.6 0 0 1 7 18.4v-4.6a1.8 1.8 0 0 1 3.6 0v3.6h2.2Z"/><path class="f" d="M19.2 18h2.6a1.8 1.8 0 0 0 1.8-1.8v-4.4a1.8 1.8 0 0 1 3.6 0v5.2a4.6 4.6 0 0 1-4.6 4.6h-3.4Z"/><path class="f" d="M12.8 29V8.4a3.2 3.2 0 0 1 6.4 0V29Z"/><path class="s" d="M16 9.5V28M5 29.2h22"/>',
    cap: '<circle class="cap1" cx="16" cy="16" r="9.5"/><path class="cap2" d="M10.5 13.5a6.5 6.5 0 0 1 6.5-5"/>'
  };
  const SPECKLE = '<g class="dots"><circle cx="14.2" cy="13" r=".95"/><circle cx="17.6" cy="17" r=".95"/><circle cx="14.6" cy="21.2" r=".95"/><circle cx="10" cy="18.4" r=".85"/><circle cx="22" cy="19.4" r=".85"/><circle cx="17" cy="9.5" r=".8"/></g>';
  function glyph(kind, tint) { return '<svg class="gl t-' + (tint || 'leaf') + '" viewBox="0 0 32 32" aria-hidden="true" focusable="false">' + (G[kind] || G.leaf) + (tint === 'speckle' ? SPECKLE : '') + '</svg>'; }
  const plantGlyph = pl => glyph(pl.glyph, pl.tint);
  const TAGS = { fav: '★', giant: '▲', bloom: '✿' };
  const tagStr = pl => (pl.tags || []).map(t => TAGS[t] || '').join('');

  /* ----- Masthead ----- */
  function renderDate() { const d = new Date(); $('mastDate').textContent = DAYS[d.getDay()] + ', ' + MONTHS[d.getMonth()] + ' ' + d.getDate(); }

  /* ----- Towers ----- */
  let FMC = {};
  const fmCached = pid => pid in FMC ? FMC[pid] : (FMC[pid] = P.plants[pid] && P.plants[pid].group === 'fruit' ? fruitModel(pid) : null);
  let WATCHED = new Set();   // pods with an open entry in Plant trouble
  function renderTower() {
    const t = UI.tower; FMC = {}; WATCHED = new Set(trOpenLog().filter(c => c.pod && !trOld(c)).map(c => c.pod));
    const pending = P.pods.some(p => { const m = MOVE_BY_POD[p.id]; return m && !isDone(m) && [p.now, p.plan].some(x => parse(x) && parse(x).t === t); });
    if (!pending && UI.mode === 'plan') UI.mode = 'now';
    const mode = UI.mode;
    document.querySelector('[data-mode]').parentElement.hidden = !pending;
    document.querySelectorAll('[data-tower]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tower === t ? 'true' : 'false'));
    document.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === mode ? 'true' : 'false'));
    const L = layout(t, mode);
    const planted = Object.values(L).filter(c => c.pods.length).length;
    const caps = Object.values(L).filter(c => !c.pods.length && c.hold && c.hold.cap).length;
    $('towerName').textContent = P.towers[t].name;
    $('towerCount').textContent = planted + ' planted' + (caps ? ' · ' + caps + (caps === 1 ? ' Cap' : ' Caps') : '') + ' · ' + (30 - planted - caps) + ' open';
    const mineHere = [...MINE.diff].some(s => s[0] === t), ticked = P.moves.some(m => m.pod && DONE[mkey(m)] && [POD[m.pod].now, POD[m.pod].plan].some(x => parse(x) && parse(x).t === t));
    const since = [ticked && 'the steps you’ve ticked', mineHere && 'your changes since (a green dot marks each)'].filter(Boolean).join(' and ');
    $('towerSub').textContent = mode === 'plan'
      ? 'After the steps still to come, with each plant in the seat it moves to.'
      : 'The tower as it stands: the Nov 2 map, in place as of Nov 5' + (since ? ', with ' + since : '') + '. ' + (pending ? 'A pink mark means a step is still to come.' : 'Tap any pod to see it or change it.');
    if (UI.lens === 'pick') $('towerSub').textContent = mode === 'plan' ? 'Picking shows on the Now map.' : 'Colored by picking: about once a week keeps leafy plants from bolting. Fruit shows when the flowers you’ve logged should ripen. Tap a pod to log it, or open the picking round from the Today strip.';
    else if (UI.lens === 'flavor') $('towerSub').textContent = 'Colored by what each plant brings to a salad. The word on each pod is its taste, or a heads-up marked ! before you eat it. Tap a pod for texture and pairings.';
    else if (UI.lens === 'pods') { const n = Object.keys(PODS.seats).filter(x => x[0] === t).length; $('towerSub').textContent = mode === 'plan' ? 'Printed pods show on the Now map.' : n + ' of 30 seats on this tower ' + (n === 1 ? 'is' : 'are') + ' in a printed pod. Tap a pod to mark one, or to count a replanting.'; }
    else if (UI.lens === 'age') $('towerSub').textContent = mode === 'plan' ? 'Age shows on the Now map.' : 'Colored by age: about when each plant is usually done, so you can see what to replace next. Tap a pod for its dates.';
    let pods = '';
    for (let r = 1; r <= 10; r++) for (const c of ['L', 'C', 'R']) pods += podHTML(t + r + c, L[t + r + c], mode);
    let bars = ''; for (let r = 1; r <= 10; r++) bars += '<span>' + r + '</span>';
    let barsR = ''; for (let r = 1; r <= 10; r++) barsR += '<span aria-hidden="true">' + (r % 2 ? '►' : '◄') + '</span>';
    $('towerWrap').innerHTML =
      '<div class="colhead" aria-hidden="true"><span></span><span>Left</span><span>Center</span><span>Right</span><span></span></div>' +
      '<div class="tower"><div class="bar" aria-hidden="true">' + bars + '</div><div class="cols">' + pods + '</div><div class="bar r" aria-hidden="true">' + barsR + '</div>' +
      '<div class="tank"><b>Tank</b><span>' + (t === 'S' ? 'Salad Tank · Refresh monthly' : 'Fruiting Tank · Refresh every two weeks') + '</span></div></div>';
    document.querySelectorAll('[data-lens]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lens === (UI.lens || 'light') ? 'true' : 'false'));
    const lensNow = UI.lens || 'light';
    $('legendLight').hidden = lensNow !== 'light'; $('legendFlavor').hidden = lensNow !== 'flavor'; $('legendPick').hidden = lensNow !== 'pick'; $('legendPods').hidden = lensNow !== 'pods'; $('legendAge').hidden = lensNow !== 'age';
    if (lensNow === 'age') $('legendAge').innerHTML = '<span><i class="sw k-none"></i>growing, or no date</span><span><i class="sw k-fresh"></i>giving</span><span><i class="sw k-near"></i>nearing its end: start the next</span><span><i class="sw k-due"></i>past its usual run, or flagged</span><span><b class="agek">✓</b>&nbsp;the next one is started</span>';
    if (lensNow === 'pods') $('legendPods').innerHTML = '<span><i class="sw k-printed"></i>printed pod (× plantings)</span><span><i class="sw k-rock"></i>yCube</span><span><i class="sw k-none" style="border-style:dashed"></i>open</span>';
    if (lensNow === 'pick') $('legendPick').innerHTML = '<span><i class="sw k-fresh"></i>picked this week</span><span><i class="sw k-due"></i>due a picking</span><span><i class="sw k-none"></i>not logged</span><span><i class="sw k-ripe"></i>ripe? some of this plant’s fruit should be</span><span><i class="sw k-fruit"></i>fruit: ~ when its logged flowers ripen</span>';
    if (UI.lens === 'flavor') $('legendFlavor').innerHTML = P.roleOrder.filter(r => r !== 'topper').map(r => '<span><i class="sw ax-' + r + '"></i>' + esc(P.roles[r].name) + '</span>').join('') + '<span><b class="flagk" aria-hidden="true">!</b>a heads-up before you eat it</span>';
    const pendKind = k => P.pods.some(p => { const m = MOVE_BY_POD[p.id]; return m && m.kind === k && !isDone(m) && parse(cur(p)) && parse(cur(p)).t === t; });
    const outs = pendKind('out'), mvs = pendKind('move');
    $('legendMove').innerHTML = (!pending ? '' : mode === 'plan' ? '<span><i class="chip" style="background:var(--band);color:var(--band-ink)">new</i>&nbsp;planted next</span>' : (mvs ? '<span><i class="chip acc">→</i>&nbsp;moves next</span>' : '') + (outs ? '<span><i class="chip" style="background:var(--ink-2);color:var(--surface)">✕</i>&nbsp;comes out</span>' : '')) +
      (mineHere && mode === 'now' ? '<span><i class="mine-dot" aria-hidden="true"></i>your change</span>' : '') +
      (mode === 'now' && Object.values(L).some(c => c.pods.some(p => WATCHED.has(p.id))) ? '<span><i class="ill-dot" aria-hidden="true"></i>in Plant trouble</span>' : '');
    renderDome(); renderMine();
  }

  function podHTML(slot, cell, mode) {
    const z = zoneOf(slot), f = facing(slot), p = parse(slot);
    const cls = ['pod', 'z-' + z, 'f-' + f];
    const yours = mode === 'now' && MINE.diff.has(slot); if (yours) cls.push('mine');
    const where = 'Row ' + p.r + ' ' + COL[p.c] + ', ' + ZONE[z].toLowerCase() + ', faces ' + f;
    let inner = '', label = '';
    if (cell.pods.length) {
      const pod = cell.pods[0], pl = P.plants[pod.p];
      const m = MOVE_BY_POD[pod.id];
      let badge = '';
      if (mode === 'now' && m && !isDone(m)) { badge = m.kind === 'out' ? '<span class="mv out" aria-hidden="true">✕</span>' : '<span class="mv" aria-hidden="true">→</span>'; cls.push('moving'); }
      if (mode === 'plan' && pod.now !== pod.plan && !(pod.id in MINE.seat)) badge = '<span class="mv from" aria-hidden="true">' + (parse(pod.now) ? '↥' : 'new') + '</span>';
      if (badge) cls.push(/>new</.test(badge) ? 'hasnew' : 'hasmv');
      if (cell.pods.length > 1) cls.push('clash');
      const ill = mode === 'now' && cell.pods.some(x => WATCHED.has(x.id)); if (ill) cls.push('ill');
      const lens = UI.lens === 'flavor' && pl.flav;
      if (lens) cls.push('r-' + pl.flav.roles[0]);
      const pk = UI.lens === 'pick' && mode === 'now';
      const pz = UI.lens === 'pods' && mode === 'now';
      const pa = UI.lens === 'age' && mode === 'now';
      let pkTag = '';
      if (pa) { const [k, tag] = swLens(pod); cls.push(k); pkTag = tag; }
      if (pz) { const ps = PODS.seats[slot]; cls.push(ps ? 'k-printed' : 'k-rock'); pkTag = ps ? (ps.n ? 'printed ×' + ps.n : 'printed') : ''; }
      if (pk) { if (!pickable(pod)) { const fm = fmCached(pod.p); if (fm && fm.now.length) { cls.push('k-ripe'); pkTag = 'ripe?'; } else { cls.push('k-fruit'); pkTag = fm && fm.next ? '~' + fmtDate(fm.next) : fm && fm.open.length ? 'in flower' : 'fruit'; } } else { const last = PICK[pod.id], d = last ? dayNum(todayISO()) - dayNum(last) : null; cls.push(d === null ? 'k-none' : d >= PICK_EVERY ? 'k-due' : 'k-fresh'); pkTag = d === null ? 'not logged' : d === 0 ? 'today' : d >= PICK_EVERY ? d + 'd · due' : d + 'd ago'; } }
      const tg = (pk || pz || pa) ? esc(pkTag) : lens ? esc(pl.flav.flag || (pl.flav.flavor.find(x => x !== 'mild' && x.length <= 9) || pl.flav.flavor.find(x => x !== 'mild') || pl.flav.flavor[0]).replace(/ \(.*\)/, '')) : tagStr(pl);
      const vd = lens && VERD[pod.p] ? VERD[pod.p].v : '';
      inner = '<span class="top">' + plantGlyph(pl) + '<span class="t' + ((pk || pz || pa) ? ' fwt' : lens ? ' fwt' + (pl.flav.flag ? ' flagged' : '') : '') + '">' + tg + (cell.pods.length > 1 ? ' +' + (cell.pods.length - 1) : '') + '</span></span><span class="n">' + esc(pod.label) + (vd ? ' <span class="vb vd-' + vd + '" title="Your verdict: ' + VNAME[vd] + '">' + ({ keep: '✓', retry: '↻', retire: '✕' })[vd] + '</span>' : '') + '</span>' + badge;
      label = where + ': ' + cell.pods.map(x => x.label).join(' and ') + (pa ? ', ' + pkTag : '') + (badge ? (mode === 'now' ? ', move waiting' : ', moved here') : '') + (ill ? ', in Plant trouble' : '') + (yours ? ', your change' : '');
      return '<button class="' + cls.join(' ') + '" data-slot="' + slot + '" data-pod="' + pod.id + '" aria-label="' + esc(label) + '">' + inner + '</button>';
    }
    if (cell.hold && cell.hold.cap) {
      cls.push('cap');
      inner = '<span class="top">' + glyph('cap', 'leaf') + '</span><span class="n">Cap</span>';
      label = where + ': Cap' + (yours ? ', your change' : '');
    } else {
      cls.push('open');
      let txt = 'open';
      if (cell.next && cell.next.length) txt = 'next: <i>' + esc(cell.next[0].label) + '</i>';
      else if (cell.capNext) txt = 'open · <i>Cap next</i>';
      else if (cell.hold && (cell.hold.tag || cell.hold.note)) { txt = esc(cell.hold.tag || cell.hold.note.split(':')[0].toLowerCase()); if (cell.hold.free) cls.push('free'); }
      if (UI.lens === 'pods' && mode === 'now' && PODS.seats[slot]) { cls.push('k-printed'); txt = 'printed pod'; }
      inner = '<span class="n">' + txt + '</span>';
      label = where + ': ' + txt.replace(/<[^>]+>/g, '') + (yours ? ', your change' : '');
    }
    return '<button class="' + cls.join(' ') + '" data-slot="' + slot + '" aria-label="' + esc(label) + '">' + inner + '</button>';
  }

  function renderDome() {
    const t = UI.tower;
    const list = P.pods.filter(p => (p.now === 'dome' || p.now === 'sow') && !(p.id in MINE.seat) && parse(p.plan) && parse(p.plan).t === t && !(MOVE_BY_POD[p.id] && isDone(MOVE_BY_POD[p.id])) && !swSown(p));
    const sown = swDome().filter(x => (parse(x.at) ? x.at[0] : x.g === 'fruit' ? 'F' : homeOf(swPid(x))) === t);
    $('domeSec').hidden = !list.length && !sown.length;
    $('domeTitle').textContent = sown.length || list.some(p => p.now === 'dome') ? 'In the dome, headed here' : 'Still to sow';
    $('dome').innerHTML = sown.map(x => '<button data-act="swCase" data-id="' + esc(x.id) + '">' + (P.plants[swPid(x)] ? plantGlyph(P.plants[swPid(x)]) : glyph('leaf')) + esc(swName(x)) + ' <small>' + esc(swState(x).chip[0].toLowerCase()) + (parse(x.at) ? ' → ' + esc(seatName(x.at)) : '') + '</small></button>').join('') + list.map(p => { const pl = P.plants[p.p]; return '<button data-pod="' + p.id + '" data-open="plant">' + plantGlyph(pl) + esc(p.label) + ' <small>' + (p.now === 'sow' ? 'to sow · ' : '') + '→ ' + esc(seatName(p.plan)) + '</small></button>'; }).join('');
  }

  /* ----- Today strip ----- */
  function careStatus(task) {
    const last = CARE[task.id];
    if (!last) return { state: 'none', text: 'Not logged yet', due: null };
    const next = addDays(last, task.every); const d = dayNum(next) - dayNum(todayISO());
    if (d < 0) return { state: 'over', text: (-d) + (d === -1 ? ' day' : ' days') + ' overdue', due: next };
    if (d === 0) return { state: 'due', text: 'Due today', due: next };
    return { state: 'ok', text: 'Due ' + (d === 1 ? 'tomorrow' : 'in ' + d + ' days'), due: next };
  }
  function renderToday() {
    const due = P.care.filter(c => { const s = careStatus(c).state; return s === 'over' || s === 'due'; });
    const unlogged = P.care.filter(c => careStatus(c).state === 'none').length;
    const ready = P.moves.filter(m => !isDone(m) && readiness(m).ready && !waitsFor(m)).length;
    const done = P.moves.filter(isDone).length;
    $('today').innerHTML =
      '<button data-go="care" data-anchor="rhythm" class="' + (due.length ? 'hot' : '') + '"><span class="big">' + due.length + '</span><span class="lbl">' + (due.length === 1 ? 'care job due' : 'care jobs due') + '</span><span class="sub">' + (due.length ? esc(due.slice(0, 2).map(c => c.title).join(', ')) : unlogged ? unlogged + ' not logged' : 'All caught up') + '</span></button>' +
      '<button data-go="care" data-anchor="moves"><span class="big">' + ready + '</span><span class="lbl">' + (ready === 1 ? 'step ready now' : 'steps ready now') + '</span><span class="sub">' + done + ' of ' + P.moves.length + ' done</span></button>' +
      (() => { const pk = pickList(), n = pk.filter(x => x.due).length, rp = ripeNow(); const fr = rp.length ? rp.map(m => fw(m.pid, 2)).join(', ') + ' ripe' : ''; return '<button data-act="pickRound" class="' + ((n && pk.some(x => x.last)) || rp.length ? 'hot' : '') + '"><span class="big">' + (n + rp.length) + '</span><span class="lbl">to pick</span><span class="sub">' + esc(fr || (!pk.length ? 'nothing leafy' : pk.some(x => x.last) ? (n ? 'a week or more' : 'all picked') : 'start a round')) + '</span></button>'; })();
    renderWatch(); renderBackupNote();
  }

  function renderTip() {
    const n = P.tips.length, i = ((dayNum(todayISO()) + (UI.tipShift || 0)) % n + n) % n, tp = P.tips[i];
    $('tipBox').innerHTML = '<div class="tip-t"><span class="eyebrow">Tip</span><p>' + esc(tp.t) + '</p></div><div class="tip-b">' + (tp.go ? '<button class="btn small ghost" data-act="tipGo" data-i="' + i + '">More</button>' : '') + '<button class="btn small ghost" data-act="tipNext" aria-label="Another tip">Another</button></div>';
  }

  /* ----- Plant sheet ----- */
  function statTiles(pl) {
    const g = pl.gb || {};
    if (g.micro) {
      const mt = [['Sprouts in', g.sprout + ' <small>days</small>'], ['Harvest at', g.mature + ' <small>days</small>'], ['Grown in', 'Sprout Nursery'], ['Grows on', 'Seed pad'], ['Care level', 'Beginner'], ['Plant Food', 'None']];
      return '<div class="stats">' + mt.map(([k, v]) => '<div><span class="k">' + k + '</span><span class="v">' + v + '</span></div>').join('') + '</div>';
    }
    const tiles = [
      ['Sprouts in', g.sprout && /\d/.test(g.sprout) ? g.sprout + ' <small>days</small>' : esc(g.sprout || '—')],
      ['Matures in', g.mature && /^[\d≈–]+$/.test(g.mature) ? g.mature + ' <small>days</small>' : esc(g.mature || '—')],
      ['Light zone', g.zone ? '<span class="chip z-' + g.zone + '">' + ZONE[g.zone] + '</span>' : '—'],
      ['Plant size', esc(g.size || '—')],
      ['Care level', esc(g.care || '—')],
      ['Thin to', esc(g.thin || '—')]
    ];
    if (g.temp) tiles.push(['Likes', esc(g.temp)]);
    if (g.humidity) tiles.push(['Humidity', esc(g.humidity)]);
    if (g.sprout && /\d/.test(g.sprout) && !pl.notGardyn) tiles.push(['Standard dose', '<small>at true leaves or ½-in roots</small>']);
    while (tiles.length % 3) tiles.push(['', '']);
    return '<div class="stats">' + tiles.map(([k, v]) => '<div>' + (k ? '<span class="k">' + k + '</span><span class="v">' + v + '</span>' : '') + '</div>').join('') + '</div>';
  }
  function seatCheck(pl, slot) {
    const seat = zoneOf(slot), want = pl.gb && pl.gb.zone; if (!want) return '';
    const d = ZRANK[seat] - ZRANK[want];
    if (pl.notGardyn) return d === 0 ? 'The zone its page lists.' : (d > 0 ? (d === 1 ? 'One zone brighter' : 'Two zones brighter') : (d === -1 ? 'One zone dimmer' : 'Two zones dimmer')) + ' than its page lists.';
    if (d === 0) return 'Gardyn’s own zone for it.';
    if (d === 1) return 'One zone brighter than Gardyn lists; its kit layouts do the same.';
    if (d === -1) return 'One zone dimmer than Gardyn lists, which its fallback rule allows.';
    if (d >= 2) return 'Two zones brighter than Gardyn lists.';
    return 'Two zones dimmer than Gardyn lists.';
  }
  function twoUp(slot, mode) {
    const p = parse(slot); if (p.r <= 2) return 'Two rows up: the top of the tower, open air.';
    const up = p.t + (p.r - 2) + p.c; const L = layout(p.t, mode); const c = L[up];
    if (c.pods.length) return 'Two rows up on its side: ' + c.pods.map(x => x.label).join(' and ') + '.';
    if (c.hold && c.hold.cap) return 'Two rows up on its side: a Cap, kept clear for its headroom.';
    return 'Two rows up on its side: an open pod.';
  }
  function partnerOf(pod) {
    const m = / ([AB])$/.exec(pod.label); if (!m) return null;
    const want = pod.label.slice(0, -1) + (m[1] === 'A' ? 'B' : 'A');
    return P.pods.find(x => x.label === want) || null;
  }
  function seatCard(pod) {
    const pl = P.plants[pod.p]; const m = MOVE_BY_POD[pod.id];
    const here = UI.mode === 'plan' ? planOf(pod) : cur(pod);
    const onTower = parse(here);
    const mine = pod.id in MINE.seat ? MINE.last[pod.id] : null;   // his own change put it where it is
    let h = '<div class="seat' + (m && !isDone(m) ? ' acc' : '') + '">';
    h += '<div class="eyebrow">' + esc(pod.label) + (UI.mode === 'plan' ? ' · next' : ' · now') + '</div>';
    if (onTower) {
      const z = zoneOf(here);
      h += '<h3>' + esc(seatTitle(here)) + '</h3><div class="btnrow"><span class="chip z-' + z + '">' + ZONE[z] + '</span><span class="chip">Faces ' + facing(here) + ' ' + (facing(here) === 'right' ? '►' : '◄') + '</span></div>';
      const lines = [climbs(pod.p, here) ? '' : seatCheck(pl, here), leanText(here), twoUp(here, UI.mode)];
      const partner = partnerOf(pod); if (partner) { const ps = UI.mode === 'plan' ? planOf(partner) : cur(partner); lines.push('Its pair, ' + partner.label + ', is ' + (parse(ps) ? 'at ' + seatName(ps, parse(ps).t !== parse(here).t) : ps === 'out' ? 'pulled' : 'in ' + seatName(ps)) + '.'); }
      if (mine) lines.push(mine.k === 'plant' ? 'You planted it here on ' + fmtDate(mine.d) + '.' : 'You moved it here from ' + (parse(mine.from) ? seatName(mine.from, parse(mine.from).t !== parse(here).t) : mine.from === 'out' ? 'the pulled pods' : seatName(mine.from)) + ' on ' + fmtDate(mine.d) + '.');
      else if (pod.mine) lines.push('You planted it here.');
      else {
        if (pod.seat) lines.push(pod.seat);
        if (pod.was && UI.mode === 'now') lines.push(pod.was === 'dome' ? 'Planted from the dome in the Nov 2 re-seating.' : 'Moved here from ' + seatName(pod.was, parse(pod.was).t !== parse(here).t) + ' in the Nov 2 re-seating.');
      }
      h += '<ul>' + lines.filter(Boolean).map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>';
    } else {
      h += '<h3>' + (here === 'dome' ? 'In the dome' : here === 'sow' ? (swSown(pod) ? 'In the dome or Nursery' : 'Not sown yet') : here === 'tbd' ? 'Seat to choose' : mine ? 'Pulled ' + fmtDate(mine.d) : 'Out') + '</h3>';
      if (mine && mine.from && parse(mine.from)) h += '<p class="small" style="margin:0">It was at ' + esc(seatName(mine.from, true)) + '.</p>';
    }
    if (pod.unsure) h += '<p class="small" style="margin:0"><b>To confirm:</b> ' + esc(pod.unsure) + '</p>';
    if (pod.note) h += '<p class="small" style="margin:0">' + esc(pod.note) + '</p>';
    if (swWaits(pod) && UI.mode !== 'plan') h += swSeatRow(pod);
    if (onTower && UI.mode !== 'plan') { const pk = pickable(pod), last = PICK[pod.id], td = last === todayISO(); h += '<div class="pickrow">' + (pk ? '<span class="small">' + (td ? 'Picked today' : last ? 'Last picked ' + fmtDate(last) : 'No picking logged yet') + '</span>' : '<span></span>') + '<span class="btnrow">' + (pk ? '<button class="btn small' + (td ? ' ghost' : '') + '" data-act="pickToggle" data-pod="' + pod.id + '">' + (td ? 'Undo' : 'Picked today') + '</button>' : '') + '<button class="btn small ghost" data-act="copyLink" data-slot="' + here + '">Copy link</button></span></div>' + podRow(here) + swSeatRow(pod); }
    if (UI.mode !== 'plan') h += '<div class="btnrow">' + (onTower ? '<button class="btn small" data-act="chOpen" data-slot="' + here + '">Change this pod</button>' : '<button class="btn small" data-act="chAway" data-pod="' + pod.id + '">' + (here === 'out' ? 'Put it back in a seat' : 'Choose its seat') + '</button>') + trSeatBtn(pod) + '</div>';
    if (m) {
      const done = isDone(m);
      const dest = m.kind === 'out' ? 'Comes out' : 'Moves to ' + seatName(pod.plan, true);
      const ph = P.phases[m.phase];
      const rd = m.day && waitsFor(m) ? { ready: true } : readiness(m);   // what's in the seat matters once its day has come
      h += '<div class="callout"><b>' + esc(done ? (m.kind === 'out' ? 'Out since ' : 'Moved on ') + fmtDate(doneDate(m)) : dest) + '</b>' +
        (done ? '' : '<div class="small">' + esc(ph ? ph.title : '') + (m.when ? ' · ' + esc(m.when) : '') + '</div>' + (rd.ready ? '' : '<div class="small" style="color:var(--warn)">Waiting: ' + esc(rd.why) + '.</div>')) +
        '<div class="btnrow" style="margin-top:8px"><button class="btn small ' + (done ? 'ghost' : 'primary') + '" data-act="toggleMove" data-pod="' + pod.id + '">' + (done ? 'Undo' : (m.kind === 'out' ? 'Mark it out' : 'Mark it moved')) + '</button></div></div>';
    }
    return h + '</div>';
  }
  function plantSheet(pid, podId) {
    const pl = P.plants[pid]; if (!pl) return;
    const pods = P.pods.filter(p => p.p === pid);
    let h = '<div class="ph"><div class="gwrap">' + plantGlyph(pl) + '</div><div><div class="eyebrow">' + esc(P.groups[pl.group]) + (pl.mine ? ' · added by you' : pl.notGardyn ? ' · not in Gardyn’s catalog' : ' · Gardyn Plant Book') + statusWord(pl) + '</div><h2 id="sheetTitle">' + esc(pl.name) + (tagStr(pl) ? ' <span class="muted" style="font-size:18px">' + tagStr(pl) + '</span>' : '') + '</h2><div class="latin">' + esc(pl.latin) + '</div>' + (pl.flav ? '<div class="tnote">' + esc(pl.flav.flavor.join(', ').replace(/^./, c => c.toUpperCase())) + (pl.flav.texture && pl.flav.texture[0] ? ' · ' + esc(pl.flav.texture[0]) : '') + '</div>' : '') + '</div></div>';
    h += readyBlock(pid, pl);
    const fv = pl.flav;
    if (fv && fv.warn && fv.warn.length) h += '<div class="warn"><b>Before you eat it</b><ul>' + fv.warn.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div>';
    const pet = P.pets[pid]; if (pet && pet.toxic) h += '<div class="petnote"><b>For the cat.</b> ' + esc(pet.text) + ' <a href="' + esc(pet.src) + '" target="_blank" rel="noopener">Source</a></div>';
    if (podId && POD[podId]) h += seatCard(POD[podId]);
    if (pl.group === 'fruit' && fruitPlants().includes(pid)) h += fruitBlock(pid);
    h += podId && POD[podId] ? mailSpot('pod', podId) : mailSpot('plant', pid);
    h += givesBlock(pid);
    if (pl.why) h += '<div class="callout"><b>Why it’s on the list.</b> ' + esc(pl.why) + (pl.status === 'idea' ? '<div class="btnrow" style="margin-top:8px"><button class="btn small' + (SCOUT[pid] ? ' ghost' : ' primary') + '" data-act="scoutStar" data-pid="' + pid + '">' + (SCOUT[pid] ? '★ On your shortlist · remove' : '☆ Add to your shortlist') + '</button></div>' : '') + '</div>';
    if (P.audition[pid] && P.plants[P.audition[pid]]) h += '<div class="callout"><b>Taste it first.</b> Gardyn’s ' + esc(P.plants[P.audition[pid]].name) + ' pad is the same plant, ready in ' + esc(P.plants[P.audition[pid]].gb.mature) + ' days in the Sprout Nursery. If you love it, it earns a yPod. <button class="btn small" style="margin-top:6px" data-open="plant" data-pid="' + P.audition[pid] + '">Open the pad</button></div>';
    const aud = Object.keys(P.audition).find(k => P.audition[k] === pid); if (aud && P.plants[aud]) h += '<div class="callout"><b>An audition.</b> ' + esc(P.plants[aud].name) + ' is on your Ideas list for a yPod. This pad lets you taste it first, in under two weeks.</div>';
    if (pl.gone) h += '<div class="callout"><b>Why it’s retired.</b> ' + esc(pl.gone) + '</div>';
    if (fv) h += tasteBlock(pid, pl);
    const fb = P.forbidden.items.filter(x => (x.plants || []).includes(pid));
    if (fb.length) h += '<div class="forblinks">' + fb.map(x => '<button class="forblink" data-act="forbItem" data-id="' + x.id + '"><span class="eyebrow">Forbidden Shelf</span><b>' + esc(x.name) + '</b><span aria-hidden="true">›</span></button>').join('') + '</div>';
    h += '<div class="block"><h3>Growing basics</h3>' + statTiles(pl) + (pl.gb && pl.gb.zoneNote ? '<p class="small">' + esc(pl.gb.zoneNote) + '</p>' : '') + (pl.gb && pl.gb.note ? '<p class="small">' + esc(pl.gb.note) + '</p>' : '') + '</div>';
    if (pods.length) {
      h += '<div class="block"><h3>On your towers</h3><ul>' + pods.map(p => { const c = cur(p), m = MOVE_BY_POD[p.id]; const now = parse(c) ? seatName(c, true) : c === 'out' && MINE.last[p.id] ? 'pulled ' + fmtDate(MINE.last[p.id].d) : c === 'sow' && swSown(p) ? 'in the dome or Nursery' : seatName(c); const plan = p.plan === 'out' ? 'comes out' : seatName(p.plan, true); return '<li><button class="btn small ghost" data-open="pod" data-pod="' + p.id + '">' + esc(p.label) + '</button> ' + esc(now) + (m && !isDone(m) ? ' → ' + esc(plan) : '') + '</li>'; }).join('') + '</ul></div>';
    }
    if (pl.yours && pl.yours.length) h += '<div class="block"><h3>Your notes</h3><ul>' + pl.yours.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div>';
    h += troubleBlock(pid);
    if (pl.harvest) h += '<div class="block"><h3>Harvest</h3><ul>' + pl.harvest.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' + (pods.some(onTowerNow) ? landBtn('lnPlant', ' data-pid="' + pid + '"' + (podId && POD[podId] && onTowerNow(POD[podId]) && pl.group !== 'fruit' ? ' data-pod="' + podId + '"' : ''), 'plant:' + (podId && POD[podId] && onTowerNow(POD[podId]) && pl.group !== 'fruit' ? podId : pid)) : '') + '</div>';
    if (pl.care || pl.pests) h += '<div class="block"><h3>Care</h3><ul>' + (pl.care || []).map(x => '<li>' + esc(x) + '</li>').join('') + (pl.pests ? '<li><b>Common pests:</b> ' + esc(pl.pests) + '</li>' : '') + '</ul></div>';
    if (pl.taste && typeof pl.taste === 'string') h += '<div class="block"><h3>Taste and use</h3><p>' + esc(pl.taste) + '</p></div>';
    if (pl.about || pl.origin) h += '<div class="block"><h3>Qualities and origin</h3>' + (pl.about ? '<p>' + esc(pl.about) + '</p>' : '') + (pl.origin ? '<p class="small" style="margin-top:6px">' + esc(pl.origin) + '</p>' : '') + '</div>';
    h += swPlantBlock(pid);
    h += seedBlock(pid);
    h += journalHTML(pid);
    if (pl.src && pl.src.length) h += '<p class="src">Sources: ' + pl.src.map(s => '<a href="' + esc(s[1]) + '" target="_blank" rel="noopener">' + esc(s[0]) + '</a>').join(' · ') + '</p>';
    else if (pl.mine) h += '<p class="src">No sources yet: Claude looks it up when writing its page.</p>';
    showSheet(h, { kind: 'plant', pid, podId });
    paintPhotos(pid);
  }
  function statusWord(pl) { return { dome: ' · in the dome', planned: ' · planned', idea: ' · an idea', retired: ' · retired', micro: ' · Microgreens Kit' }[pl.status] || ''; }
  function tasteBlock(pid, pl) {
    const fv = pl.flav, pet = P.pets[pid];
    let h = '<div class="block"><h3>Taste and texture</h3><div class="tchips">' + fv.flavor.map(x => '<span class="fl">' + esc(x) + '</span>').join('') + (fv.texture || []).map(x => '<span class="tx' + (/bristly|downy|stringy|tough/.test(x) ? ' bad' : '') + '">' + esc(x) + '</span>').join('') + '</div>';
    h += '<p class="small" style="margin:6px 0 0"><b>In a bowl:</b> ' + esc(fv.roles.map(r => P.roles[r].name.toLowerCase()).join(', ')) + '. <b>Best eaten:</b> ' + esc(fv.eat) + '</p>';
    const pairs = (fv.pairs || []).filter(x => P.plants[x]);
    if (pairs.length) h += '<p class="small" style="margin:6px 0 0"><b>Pairs with, on your towers:</b></p><div class="dome" style="margin-top:4px">' + pairs.map(x => '<button data-open="plant" data-pid="' + x + '">' + plantGlyph(P.plants[x]) + esc(P.plants[x].name) + '</button>').join('') + '</div>';
    if (fv.kitchen) h += '<p class="small" style="margin:6px 0 0"><b>From the kitchen:</b> ' + esc(fv.kitchen) + '</p>';
    if (bowlable(pid)) { const inB = BOWL.includes(pid); h += '<div class="btnrow" style="margin-top:8px"><button class="btn small ' + (inB ? 'ghost' : 'primary') + '" data-act="bowlToggle" data-pid="' + pid + '">' + (inB ? 'In tonight\u2019s bowl · remove' : 'Add to tonight\u2019s bowl') + '</button></div>'; }
    if (pet && !pet.toxic) h += '<p class="small" style="margin:6px 0 0">' + esc(pet.text) + '</p>';
    if (pl.status === 'tower' || pl.status === 'micro') h += '<div class="verdict"><span class="small"><b>Your verdict</b></span>' + verdictSeg(pid) + '</div>';
    return h + '</div>';
  }
  /* ----- Photos: kept in this phone's IndexedDB, not in the backup ----- */
  const PH = { db: null, ok: (() => { try { return typeof indexedDB !== 'undefined' && !!indexedDB; } catch (e) { return false; } })(), urls: [] };
  function phDB() {
    if (PH.db) return Promise.resolve(PH.db);
    return new Promise((res, rej) => {
      try {
        const r = indexedDB.open('plantbook', 1);
        r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('photos')) d.createObjectStore('photos', { keyPath: 'id', autoIncrement: true }).createIndex('pid', 'pid'); };
        r.onsuccess = () => { PH.db = r.result; res(PH.db); };
        r.onerror = () => rej(r.error);
      } catch (e) { rej(e); }
    });
  }
  const phList = pid => phDB().then(d => new Promise((res, rej) => { const out = [], rq = d.transaction('photos').objectStore('photos').index('pid').openCursor(IDBKeyRange.only(pid)); rq.onsuccess = () => { const c = rq.result; if (c) { out.push(c.value); c.continue(); } else res(out); }; rq.onerror = () => rej(rq.error); }));
  const phWrite = (fn) => phDB().then(d => new Promise((res, rej) => { const tx = d.transaction('photos', 'readwrite'); fn(tx.objectStore('photos')); tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); }));
  const phAdd = (pid, blob, d, t) => phWrite(st => st.add({ pid, d: d || todayISO(), t: t || Date.now(), blob })).then(() => { touched(); BK.photos = null; });
  const phDel = id => phWrite(st => st.delete(id)).then(() => { touched(); BK.photos = null; });
  const phAll = () => phDB().then(d => new Promise((res, rej) => { const rq = d.transaction('photos').objectStore('photos').getAll(); rq.onsuccess = () => res(rq.result || []); rq.onerror = () => rej(rq.error); }));
  function shrink(file) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => { const sc = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * sc); c.height = Math.round(img.naturalHeight * sc); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); c.toBlob(b => b ? res(b) : rej(new Error('no image')), 'image/jpeg', 0.82); };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('bad image')); };
      img.src = url;
    });
  }
  function phFree() { PH.urls.forEach(u => { try { URL.revokeObjectURL(u); } catch (e) {} }); PH.urls = []; }
  function paintPhotos(pid) {
    if (!PH.ok || !$('photos')) return;
    phList(pid).then(list => {
      const el = $('photos'); if (!el || !SHEET || SHEET.pid !== pid) return;
      if (SHEET.only) list = list.filter(x => SHEET.only.includes(x.t));   // an entry in Plant trouble shows only its own
      phFree(); list.sort((a, b) => b.t - a.t);
      el.innerHTML = list.map(x => { const u = URL.createObjectURL(x.blob); PH.urls.push(u); return '<button class="ph-t" data-act="photoOpen" data-id="' + x.id + '" data-src="' + u + '" data-d="' + x.d + '"><img src="' + u + '" alt="Photo from ' + esc(fmtDate(x.d)) + '"><span>' + esc(fmtDate(x.d)) + '</span></button>'; }).join('');
    }).catch(() => {});
  }
  function openLight(id, src, d) {
    const L = $('lightbox');
    L.innerHTML = '<div class="lb-in" role="dialog" aria-label="Photo"><img src="' + src + '" alt="Photo from ' + esc(fmtDate(d)) + '"><div class="lb-bar"><b>' + esc(fmtDate(d)) + '</b><span class="btnrow"><button class="btn small ghost" data-act="photoDel" data-id="' + id + '">Delete</button><button class="btn small primary" data-act="lightClose">Close</button></span></div></div>';
    L.hidden = false;
  }
  function journalHTML(pid) {
    const list = NOTES[pid] || [];
    return '<div class="block journal"><h3>Your journal</h3><textarea id="jText" placeholder="First harvest, a root trim, a pest sighting…" aria-label="Add a note"></textarea><div class="btnrow"><button class="btn small primary" data-act="addNote" data-pid="' + pid + '">Add note</button>' + (PH.ok ? '<label class="btn small">Add a photo<input type="file" accept="image/*" data-photo="' + pid + '" hidden></label>' : '') + '</div><div class="photos" id="photos"></div>' +
      (list.length ? '<ul class="jlist">' + list.slice().reverse().map((n, i) => '<li><div><div class="d">' + esc(fmtDate(n.d)) + '</div>' + esc(n.t) + '</div><button data-act="delNote" data-pid="' + pid + '" data-i="' + (list.length - 1 - i) + '" aria-label="Delete note">Delete</button></li>').join('') + '</ul>' : '') + '</div>';
  }
  /* ----- Reference photos and the cut-size guide (photos.js, cut.js) -----
     Every plant gets a freely licensed photo at harvest size, credited under it, and a ruler marked with
     the size Gardyn says to cut or pick at, with an everyday thing drawn to the same scale. */
  const IMGBASE = window.__IMG_BASE__ || '';
  const PHOTO = P.photos || {};
  const picURL = (id, small) => IMGBASE + 'img/' + (small ? 't/' : '') + id + '.webp' + (IMGBASE ? '' : '?v=' + PHOTO[id].v);
  function plantPic(id) {
    const pl = P.plants[id];
    if (!PHOTO[id]) return plantGlyph(pl);
    return '<img class="pt" src="' + picURL(id, true) + '" alt="" loading="lazy" decoding="async" data-g="' + esc(pl.glyph || '') + '" data-t="' + esc(pl.tint || '') + '">';
  }
  const FRAC = { 0.25: '¼', 0.5: '½', 0.75: '¾' };
  function inch(n) { const w = Math.floor(n), f = Math.round((n - w) * 100) / 100; return (w || !FRAC[f] ? String(w) : '') + (FRAC[f] || ''); }
  const inches = n => inch(n) + (n === 1 ? ' inch' : ' inches');
  const pickVerb = pl => (pl.group === 'fruit' || pl.group === 'flowers') ? 'Pick' : 'Cut';
  function cutHead(pl, c) {
    if (c.head) return c.head;
    const v = pickVerb(pl);
    if (c.r) return v + ' at ' + inch(c.r[0]) + '–' + inch(c.r[1]) + ' inches';
    if (c.from) return v + ' from ' + inches(c.from);
    if (c.about) return v + ' at about ' + inches(c.about);
    return 'When it’s ready';
  }
  function cutSay(c) {
    if (c.say) return c.say;
    if (!c.of) return '';
    const d = c.dim ? ' ' + c.dim : '';
    if (c.r) return c.of + ', ' + inch(c.r[0]) + '–' + inch(c.r[1]) + ' inches' + d + '.';
    if (c.from) return c.of + ', ' + inches(c.from) + d + ' or more.';
    if (c.about) return c.of + ', about ' + inches(c.about) + d + '.';
    return '';
  }
  function rulerSVG(c) {
    const o = c.obj && P.objs[c.obj];
    const hi = c.r ? c.r[1] * 1.12 : c.from ? c.from * 1.5 : c.about * 1.25;
    const R = [2, 3, 4, 5, 6, 8, 10, 12].find(x => x >= Math.max(hi, o ? o.len * 1.1 : 0)) || 12;
    const W = 320, L = 12, Rx = W - 12, sc = (Rx - L) / R, X = n => +(L + n * sc).toFixed(1);
    const step = R <= 6 ? 0.25 : 0.5, every = R >= 10 ? 2 : 1;
    const oname = o ? o.name.replace(/^an? /, '') : '';
    const what = c.r ? inch(c.r[0]) + ' to ' + inch(c.r[1]) + ' inches' : c.from ? inch(c.from) + ' inches and up' : 'about ' + inches(c.about);
    let s = '<svg class="ruler" viewBox="0 0 ' + W + ' ' + (o ? 66 : 46) + '" role="img" aria-label="Ruler marked at ' + esc(what) + (o ? ', with ' + esc(o.name) + ' drawn to the same scale' : '') + '">';
    if (c.from) s += '<defs><linearGradient id="rlFade" x1="0" x2="1" y1="0" y2="0"><stop offset="0" class="rl-s0"/><stop offset="1" class="rl-s1"/></linearGradient></defs>';
    s += '<rect class="rl-body" x="' + (L - 7) + '" y="16" width="' + (Rx - L + 14) + '" height="24" rx="4"/>';
    if (c.r) s += '<rect class="rl-band" x="' + X(c.r[0]) + '" y="16" width="' + (X(c.r[1]) - X(c.r[0])).toFixed(1) + '" height="24"/>';
    if (c.from) s += '<rect x="' + X(c.from) + '" y="16" width="' + (X(R) - X(c.from)).toFixed(1) + '" height="24" fill="url(#rlFade)"/>';
    for (let t = 0; t <= R + 1e-9; t += step) {
      const whole = Math.abs(t - Math.round(t)) < 1e-9, half = Math.abs(t * 2 - Math.round(t * 2)) < 1e-9;
      s += '<line class="rl-tk" x1="' + X(t) + '" x2="' + X(t) + '" y1="16" y2="' + (16 + (whole ? 10 : half ? 6.5 : 4)) + '"/>';
      if (whole && Math.round(t) % every === 0) s += '<text class="rl-n" x="' + X(t) + '" y="36.5" text-anchor="middle">' + Math.round(t) + '</text>';
    }
    const lab = c.r ? inch(c.r[0]) + '–' + inch(c.r[1]) + ' in' : c.from ? inch(c.from) + ' in and up' : 'about ' + inch(c.about) + ' in';
    const ends = c.r ? [c.r[0], c.r[1]] : [c.from || c.about];
    ends.forEach(e => { s += '<line class="rl-edge" x1="' + X(e) + '" x2="' + X(e) + '" y1="13" y2="28.5"/>'; });
    if (c.about) s += '<circle class="rl-dot" cx="' + X(c.about) + '" cy="13" r="2.6"/>';
    const mid = c.r ? (X(c.r[0]) + X(c.r[1])) / 2 : X(ends[0]);
    const anchor = c.from ? 'start' : 'middle';
    const lx = c.from ? Math.min(X(c.from) + 3, W - 70) : Math.max(28, Math.min(W - 28, mid));
    s += '<text class="rl-lab" x="' + lx + '" y="10" text-anchor="' + anchor + '">' + esc(lab) + '</text>';
    if (o) {
      const ow = X(o.len) - X(0);
      s += '<rect class="rl-obj" x="' + X(0) + '" y="48" width="' + ow.toFixed(1) + '" height="14" rx="3.5"/>';
      s += '<text class="rl-ot" x="' + (X(0) + ow / 2).toFixed(1) + '" y="58.3" text-anchor="middle">' + esc(oname) + '</text>';
    }
    return s + '</svg>';
  }
  function cutGuide(pl, c) {
    const sized = !!(c.r || c.from || c.about), say = cutSay(c);
    const sw = c.sw ? '<i class="cut-sw" style="background:' + esc(c.sw) + '" aria-hidden="true"></i>' : '';
    let h = '<div class="cutg"><div class="cutg-h">' + esc(cutHead(pl, c)) + '</div>';
    if (sized) h += '<p>' + esc(say) + (c.like ? ' ' + esc(c.like) : '') + '</p>' + rulerSVG(c);
    if (c.cue) h += '<p class="cut-cue">' + sw + '<span>' + esc(c.cue) + '</span></p>';
    if (c.tip) h += '<p class="small">' + esc(c.tip) + '</p>';
    return h + '</div>';
  }
  function credit(ph) {
    return 'Photo: <a href="' + esc(ph.page) + '" target="_blank" rel="noopener">' + esc(ph.by || 'unknown') + ', ' + esc(ph.at) + '</a> · ' + (ph.licurl ? '<a href="' + esc(ph.licurl) + '" target="_blank" rel="noopener">' + esc(ph.lic) + '</a>' : esc(ph.lic)) + ' · cropped';
  }
  function readyBlock(id, pl) {
    const ph = PHOTO[id], c = P.cut && P.cut[id];
    if (!ph && !c) return '';
    let h = '<div class="ready">';
    if (ph) h += '<figure class="pp"><div class="pp-img"><img src="' + picURL(id) + '" alt="' + esc(pl.name + (ph.alt ? ': ' + ph.alt : '')) + '" width="1024" height="768" decoding="async"><span class="pp-tag">' + esc(ph.tag || ('Ready to ' + pickVerb(pl).toLowerCase())) + '</span></div><figcaption class="pp-cr">' + (ph.stand ? '<b>Shown:</b> ' + esc(ph.stand) + '<br>' : '') + credit(ph) + '</figcaption></figure>';
    if (c) h += cutGuide(pl, c);
    return h + '</div>';
  }
  function creditsSheet() {
    const ids = Object.keys(PHOTO).filter(id => P.plants[id]).sort((a, b) => P.plants[a].name.localeCompare(P.plants[b].name));
    const h = '<div><div class="eyebrow">About this app</div><h2 id="sheetTitle">Photo credits</h2><div class="small">Every plant photo is freely licensed, from Wikimedia Commons or Flickr, and cropped and resized for this book. Tap a name for its plant page, or a photographer for the original.</div></div>' +
      '<div class="card"><ul class="credits">' + ids.map(id => { const ph = PHOTO[id]; return '<li><button class="linkish" data-open="plant" data-pid="' + id + '">' + esc(P.plants[id].name) + '</button><span class="small">' + (ph.title ? '“' + esc(ph.title) + '” · ' : '') + credit(ph).replace(/^Photo: /, '') + '</span></li>'; }).join('') + '</ul></div>';
    showSheet(h, { kind: 'credits' });
  }
  document.addEventListener('error', e => {
    const t = e.target; if (!t || t.tagName !== 'IMG') return;
    if (t.classList.contains('pt')) { const g = document.createElement('span'); g.innerHTML = glyph(t.dataset.g, t.dataset.t); t.replaceWith(g.firstChild); }
    else if (t.closest && t.closest('.pp')) t.closest('.pp').hidden = true;
  }, true);
  function seatSheet(slot) {
    const mode = UI.mode, L = layout(parse(slot).t, mode), cell = L[slot], z = zoneOf(slot);
    let h = '<div><div class="eyebrow">' + (mode === 'plan' ? 'Next' : 'Now') + '</div><h2 id="sheetTitle">' + esc(seatTitle(slot)) + '</h2></div>';
    h += '<div class="seat"><div class="btnrow"><span class="chip z-' + z + '">' + ZONE[z] + '</span><span class="chip">Faces ' + facing(slot) + '</span></div><ul>';
    if (cell.hold && cell.hold.note) h += '<li>' + esc(cell.hold.note.replace(/\.$/, '')) + '.</li>';
    else if (cell.hold && cell.hold.cap) h += '<li>A Cap keeps this pod clear.</li>';
    else h += '<li>Open.</li>';
    if (cell.next && cell.next.length) h += '<li>Next in: ' + esc(cell.next.map(p => p.label).join(', ')) + ' (' + (cell.next[0].now === 'sow' ? (swSown(cell.next[0]) ? 'in the dome or Nursery' : 'still to sow') : 'from ' + esc(seatName(cell.next[0].now, true))) + ').</li>';
    if (cell.capNext) h += '<li>A Cap goes on here next.</li>';
    const said = mode !== 'plan' && MINE.last[slot] ? mineSaid(MINE.last[slot], slot) : '';
    h += '<li>' + esc(leanText(slot)) + '</li><li>' + esc(twoUp(slot, mode)) + '</li>' + (said ? '<li>' + esc(said) + '</li>' : '') + '</ul></div>';
    if (mode !== 'plan') h += '<div class="block"><h3>Change this pod</h3><div class="stack">' + chOptions(slot, null, !!(cell.hold && cell.hold.cap)) + '</div></div>' + swSeatOpen(slot);
    h += mailSpot('seat', slot);
    const fits = Object.entries(P.plants).filter(([id, pl]) => pl.status === 'idea' && pl.gb && pl.gb.zone && (pl.group === 'fruit') === (parse(slot).t === 'F') && Math.abs(ZRANK[pl.gb.zone] - ZRANK[z]) <= (z === 'low' ? 0 : 1)).slice(0, 4);
    if (fits.length && !cell.hold?.cap && !cell.next.length) h += '<div class="block"><h3>Ideas that suit this light</h3><div class="dome">' + fits.map(([id, pl]) => '<button data-open="plant" data-pid="' + id + '">' + plantGlyph(pl) + esc(pl.name) + '</button>').join('') + '</div></div>';
    if (mode !== 'plan' && !(cell.hold && cell.hold.cap)) h += '<div class="seat">' + podRow(slot) + '</div>';
    h += mode !== 'plan' ? trSeatBlock(slot) : '<div class="btnrow"><button class="btn small ghost" data-act="copyLink" data-slot="' + slot + '">Copy a link to this seat</button></div>';
    showSheet(h, { kind: 'seat', slot });
  }

  /* ----- Change this pod (Dec 7, 2026) -----
     Josh changes a seat himself: pull a plant, swap it, plant one the book suggests or one he picks, move one, or put
     a Cap on or take it off. The suggestions are worked out here, offline, from the book: Gardyn's light zone for the
     seat, headroom two rows up and down, the pod it leans toward, pairs, the salt rule under the tomatoes, how the
     plant gives, his verdicts and shortlist, the seed box and the cat check. Each change goes on the map at once and
     into "Your changes" (above), where he can undo it or send it to Claude. A change he logs is his yes for exactly
     that change, so Claude brings the maps in the code up to match. */
  // Salt-sensitive ("S" in FAO's crop salt tolerance table): beans and strawberries; the cucamelon by the map's own rule.
  // Peas are only moderately sensitive there, like tomatoes and cucumbers.
  const SALTY = /^(Phaseolus|Fragaria|Melothria)\b/, BEANY = /^Phaseolus\b/;
  const FRAC_N = { '½': 0.5, '¼': 0.25, '¾': 0.75 };
  const GROUP_SHORT = { greens: 'Greens', herbs: 'Herb', flowers: 'Flower', fruit: 'Fruit' };
  const STATUS_SHORT = { tower: 'on the towers', planned: 'planned', dome: 'in the dome', idea: 'an idea', retired: 'retired' };
  /* Gardyn's plant size as inches: 'Under 1 ft' 10, '1½–3 ft' 36, '12–15 in' 15; vines count as 48. */
  function heightIn(pl) {
    const s = String((pl && pl.gb && pl.gb.size) || ''); if (/vine/i.test(s)) return 48;
    // Each number takes the unit that follows it ('4 in to 3 ft' is 36); in a range like '2–3 ft' the top end carries it.
    const t = s.replace(/(\d?)([½¼¾])/g, (x, d, f) => String((+d || 0) + FRAC_N[f])), re = /\d+(?:\.\d+)?/g;
    let m, n = null;
    while ((m = re.exec(t))) { const u = /^[^\d]*?\b(ft|feet|foot|in|inch|inches)\b/i.exec(t.slice(m.index + m[0].length)); const v = +m[0] * (u && /^f/i.test(u[1]) ? 12 : 1); n = n == null ? v : Math.max(n, v); }
    if (n == null) return null;
    if (/^under/i.test(s)) n -= 2;
    if (/\+/.test(s)) n += 2;
    return n;
  }
  function isBig(pid) { const pl = P.plants[pid]; if (!pl) return false; const h = heightIn(pl); return (pl.tags || []).includes('giant') || (h != null && h >= 21) || /vine|trail/i.test((pl.gb || {}).size || ''); }
  const salty = pid => { const pl = P.plants[pid]; return !!pl && (SALTY.test(pl.latin || '') || ['green-beans', 'strawberry', 'cucamelon'].includes(pid)); };
  const beany = pid => { const pl = P.plants[pid]; return !!pl && (BEANY.test(pl.latin || '') || pid === 'green-beans'); };
  const isTomato = pid => pid === 'yellow-cherry-tomato' || /^Solanum lycopersicum\b/.test((P.plants[pid] || {}).latin || '');
  function tomatoAbove(slot) { const s = parse(slot); return P.pods.some(p => { const q = parse(cur(p)); return isTomato(p.p) && q && q.t === s.t && q.c === s.c && q.r < s.r; }); }
  /* Gardyn's seat for a climber: low on the middle Column, where it climbs the Trellis into the light. A vine's is row 9 or 10
     of the fruiting tower. A cucumber's is the bottom one, on either tower: Josh chose the salad tower's for his next (Dec 23, 2026). */
  const climbs = (pid, slot) => { const s = parse(slot); return !!s && s.c === 'C' && (pid === 'cucumber' ? s.r === 10 : s.t === 'F' && s.r >= 9 && /vine/i.test(((P.plants[pid] || {}).gb || {}).size || '')); };
  const leanTo = sl => { const s = parse(sl), out = s.r % 2 ? 'R' : 'L'; return s.c === out ? null : s.t + s.r + (s.c === 'C' ? out : 'C'); };
  const waitingPods = () => P.pods.filter(p => { const c = cur(p); return !parse(c) && c !== 'out'; });
  const pulledPods = () => P.pods.filter(p => cur(p) === 'out' && p.id in MINE.seat);

  /* How well a plant suits a seat: a score to rank by, and the reasons in plain words.
     ex: a pod that is leaving (the one swapped out, or the one being moved), counted as gone. */
  function seatFit(pid, slot, ex, L) {
    const pl = P.plants[pid], s = parse(slot), good = [], warn = [];
    let sc = 0;
    L = L || layout(s.t, 'now');
    const podAt = sl => { const c = L[sl]; return c ? c.pods.find(p => p.id !== ex) || null : null; };
    const hold = L[slot] && L[slot].hold;
    // Light: Gardyn's zones. A vine in Gardyn's vine seat starts low and climbs the Trellis into the light.
    const want = pl.gb && pl.gb.zone, z = zoneOf(slot), size = (pl.gb || {}).size || '', vine = /vine/i.test(size);
    const vineSeat = climbs(pid, slot);
    if (vineSeat) { sc += 3; good.push('Gardyn’s ' + (vine ? 'vine' : 'cucumber') + ' seat: it starts low and climbs the Trellis toward the high light.'); }
    else if (want) {
      // A plant outside Gardyn's catalog has its zone from the seller or an extension service, named on its page.
      const d = ZRANK[z] - ZRANK[want], gd = !pl.notGardyn;
      if (d === 0) { sc += 3; good.push(ZONE[z] + (gd ? ', Gardyn’s own zone for it.' : ', the zone its page lists.')); }
      else if (d === 1) { sc += 2; good.push(ZONE[z] + (gd ? ', one zone brighter than Gardyn lists; its kit layouts do the same.' : ', one zone brighter than its page lists.')); }
      else if (d === -1) { sc += 0.5; warn.push(ZONE[z] + (gd ? ', one zone dimmer than Gardyn lists, which its fallback rule allows.' : ', one zone dimmer than its page lists.')); }
      else { sc -= 4; warn.push(ZONE[z] + ', two zones ' + (d > 0 ? 'brighter' : 'dimmer') + (gd ? ' than Gardyn lists for it.' : ' than its page lists.')); }
    } else warn.push(pl.mine ? 'It isn’t in the book yet, so the light here is a guess.' : pl.notGardyn ? 'Its page lists no light zone, so the light here is a guess.' : 'Gardyn lists no light zone for it, so the light here is a guess.');
    // The right tower
    if ((pl.group === 'fruit') !== (s.t === 'F') && !vineSeat) { sc -= 3; warn.push(pl.group === 'fruit' ? 'A fruiting plant, and fruit goes on the fruiting tower.' : 'The fruiting tower is kept for fruit.'); }
    // What the map holds this seat for
    if (hold && hold.tag === 'canopy' && tomatoAbove(slot)) { sc -= 3; warn.push('Kept open for the tomato canopy and root zone.'); }
    if (hold && /bean/.test(hold.tag || '') && P.pods.some(p => beany(p.p) && !parse(cur(p)) && cur(p) !== 'out')) {
      if (beany(pid)) { sc += 2; good.push('The bean seat, in the center Column the salt rule asks for.'); }
      else { sc -= 1; warn.push('Held for the bean that’s still in the dome.'); }
    }
    if (hold && hold.free) { sc += 1; good.push('Kept free on the map: nothing else needs it.'); }
    const coming = L[slot] ? L[slot].next : [], mapped = coming.find(p => p.p === pid);
    if (mapped) { sc += 2; good.push('Your map has it down for this seat.'); }
    else if (coming.length) { sc -= 3; warn.push('Your map has this seat down for ' + coming[0].label + '.'); }
    // Headroom: the pod two rows up on its own side, and a big plant two rows down that needs this seat
    const big = isBig(pid);
    if (big) {
      if (s.r <= 2) { sc += 2; good.push('Top of the tower: open air above it, room for a big plant.'); }
      else if (!vine && !vineSeat) {
        const upS = s.t + (s.r - 2) + s.c, up = podAt(upS);
        if (up) { sc -= 3; warn.push('A big plant: it would grow into ' + up.label + ', two rows up.'); }
        else if (L[upS].hold && L[upS].hold.cap) { sc += 1.5; good.push('A Cap two rows up keeps its headroom clear.'); }
        else { sc += 0.5; good.push('Open two rows up; a Cap there would keep its headroom.'); }
      }
    }
    // The salad tower's Trellis, the Moria gate, hangs behind the Columns, so a climber on it leaves the pods above it their room.
    if (s.r <= 8) { const dnS = s.t + (s.r + 2) + s.c, dn = podAt(dnS); if (dn && isBig(dn.p) && !(s.t === 'S' && climbs(dn.p, dnS))) { sc -= big ? 3 : 2; warn.push('This is the headroom for ' + dn.label + ', two rows down.'); } }
    // Leaning: the pod at the arrow end leans into open air
    const lt = leanTo(slot);
    if (big && !vineSeat) { if (!lt) { sc += 1; good.push('Leans off the tower into open air.'); } else { const nb = podAt(lt); if (nb && isBig(nb.p)) { sc -= 1; warn.push('Leans into ' + nb.label + ' beside it.'); } } }
    ['L', 'C', 'R'].forEach(c => { const sl = s.t + s.r + c; if (sl === slot) return; const nb = podAt(sl); if (nb && isBig(nb.p) && leanTo(sl) === slot && !climbs(nb.p, sl)) { sc -= 0.5; warn.push(nb.label + ', beside it, leans this way.'); } });
    // Pairs: favorites run as pairs, never two rows apart in one Column
    const mates = P.pods.filter(p => p.p === pid && p.id !== ex && parse(cur(p)) && !(mapped && (mapped.after || []).includes(p.id)));
    if (mates.length === 1) {
      const m = mates[0], q = parse(cur(m));
      if (q.t === s.t && q.c === s.c && Math.abs(q.r - s.r) === 2) { sc -= 2.5; warn.push('Two rows from ' + m.label + ' in the same Column: one would grow into the other.'); }
      else { sc += 1.5; good.push('A partner for ' + m.label + ' at ' + seatName(cur(m), q.t !== s.t) + ': you run favorites as pairs.'); }
    } else if (mates.length > 1) { sc -= 0.5 * (mates.length - 1); warn.push('You grow ' + mates.length + ' already.'); }
    // The salt rule (fruiting tower)
    if (s.t === 'F' && s.c !== 'C' && s.r >= 3 && s.r <= 6 && salty(pid) && tomatoAbove(slot)) { sc -= 6; warn.push('The salt rule: nothing salt-sensitive in an outer pod of rows 3–6 while the tomato above it stands.'); }
    // Shape and the window
    if (/trail/i.test(size)) { if (s.c === 'C') { sc -= 1; warn.push('It trails, and trails best from an outer pod.'); } else { sc += 1; good.push('Trails off the outer edge.'); } }
    if (s.t === 'S' && s.c === 'R' && want === 'high') { sc += 0.5; good.push('Gets the window’s morning sun.'); }
    // The trouble log: a seat that has already lost this kind of plant, or lost two of anything
    const lostSame = trLostAt(slot, pid), lostAny = trLostAt(slot);
    if (lostSame.length) { sc -= 2; warn.unshift('You lost ' + (lostSame.length > 1 ? kinName(lostSame) + ' in this seat ' + times(lostSame.length) + ', last on ' : trName(lostSame[0]) + ' in this seat on ') + dayYear(trEnd(lostSame[lostSame.length - 1])) + '.'); }
    else if (lostAny.length > 1) { sc -= 1; warn.push('This seat has lost ' + lostAny.length + ' plants.'); }
    if (hold && hold.cap) warn.push('Planting here takes the Cap off.');
    return { sc, good, warn };
  }
  /* What the plant brings wherever it goes: how it gives, your verdicts, the shortlist, the seed box, the cat. */
  function plantMerit(pid) {
    const pl = P.plants[pid], good = [], warn = [], info = [];
    let sc = 0;
    const gv = givesOf(pid);
    if (gv && gv.k === 'keeps') { sc += 2; good.push('Keeps giving.'); }
    else if (gv && gv.k === 'while') { sc += 0.5; info.push('Gives for a while.' + (gv.note ? ' ' + String(gv.note).replace(/\.\s.*$/, '.') : '')); }
    else if (gv && gv.k === 'once') { sc -= 2; warn.push('One harvest, and your rule is to grow what keeps giving.'); }
    const vd = (VERD[pid] || {}).v;
    if (vd === 'keep') { sc += 2; good.push('Your verdict: keep.'); }
    else if (vd === 'retry') { sc += 1; good.push('Your verdict: worth a retry.'); }
    else if (vd === 'retire') { sc -= 8; warn.push('Your verdict: retire.'); }
    if ((pl.tags || []).includes('fav')) { sc += 1; good.push('One of your favorites.'); }
    if (SCOUT[pid]) { sc += 1.5; good.push('On your shortlist.'); }
    if (seedsOf(pid).some(x => !seedOut(x))) { sc += 1.5; good.push('In your seed box.'); }
    else if (pl.status === 'idea' || pl.status === 'retired') info.push('Nothing in the seed box for it yet.');
    if (pl.status === 'retired' && pl.gone) warn.push('Retired: ' + pl.gone);
    const lost = trKin(pid).filter(c => c.st === 'lost');
    if (lost.length > 1) warn.push(cap1(kinLead(pid, lost) + 'lost ' + times(lost.length)) + ' so far. Its page has what they shared.');
    const pet = P.pets[pid];   // the cat check: a chip on the cards, the whole line when he looks closer
    return { sc, good, warn, info, pet: pet ? { w: !!pet.toxic, t: 'For the cat: ' + pet.text } : null };
  }
  function suggestFor(slot, ex) {
    const s = parse(slot), L = layout(s.t, 'now'), out = [], mapped = pid => L[slot].next.some(p => p.p === pid);
    Object.keys(P.plants).forEach(pid => {
      const pl = P.plants[pid];
      if (!['tower', 'planned', 'dome', 'idea'].includes(pl.status) || pl.mine || !(pl.gb && pl.gb.zone) || ((pl.group === 'fruit') !== (s.t === 'F') && !mapped(pid)) || (VERD[pid] || {}).v === 'retire') return;
      const f = seatFit(pid, slot, ex, L), m = plantMerit(pid);
      out.push({ pid, sc: f.sc + m.sc, f, m });
    });
    return out.sort((a, b) => b.sc - a.sc || P.plants[a.pid].name.localeCompare(P.plants[b.pid].name));
  }
  function openSeats(t, ex) { const L = layout(t, 'now'); return Object.keys(L).filter(sl => !L[sl].pods.some(p => p.id !== ex) && !(L[sl].hold && L[sl].hold.cap)); }
  /* The open seats (no plant, no Cap) ranked for a plant: on its own tower (fruit on the fruiting tower, the rest on the
     salad tower) and on the tower it's on now, if that's the other one. skip: a seat to leave out. */
  const homeOf = pid => P.plants[pid] && P.plants[pid].group === 'fruit' ? 'F' : 'S';
  function rankSeats(pid, ex, skip, now) {
    const out = [];
    [...new Set([homeOf(pid), now && parse(now) ? now[0] : homeOf(pid)])].forEach(t => { const L = layout(t, 'now'); openSeats(t, ex).forEach(sl => { if (sl !== skip) out.push({ slot: sl, f: seatFit(pid, sl, ex, L) }); }); });
    return out.sort((a, b) => b.f.sc - a.f.sc || a.slot.localeCompare(b.slot));
  }
  function betterSeat(pid, slot, ex) {
    const pl = P.plants[pid]; if (!pl || pl.mine || !(pl.gb && pl.gb.zone)) return null;
    const here = seatFit(pid, slot, ex).sc, best = rankSeats(pid, ex, slot, slot)[0];
    return best && best.f.sc >= here + 1.5 ? best : null;
  }
  const forTower = (p, t) => !!P.plants[p.p] && (!parse(cur(p)) && parse(p.plan) ? p.plan[0] === t : (P.plants[p.p].group === 'fruit') === (t === 'F'));   // a pod still waiting goes by the seat the map has for it
  function hereList(slot) {
    const L = layout(slot[0], 'now'), t = slot[0];
    const fit = p => seatFit(p.p, slot, p.id, L);
    const moved = P.pods.filter(p => parse(cur(p)) && cur(p) !== slot && forTower(p, t)).map(p => { const f = fit(p); return { p, f, gain: f.sc - seatFit(p.p, cur(p), p.id).sc }; })
      .filter(x => x.gain >= 1).sort((a, b) => b.gain - a.gain).slice(0, 6);
    return { wait: waitingPods().filter(p => forTower(p, t)).map(p => ({ p, f: fit(p) })).sort((a, b) => b.f.sc - a.f.sc), pulled: pulledPods().filter(p => forTower(p, t)).map(p => ({ p, f: fit(p) })), moved };
  }
  /* A new pod's name: the next number or letter after its kin (Tomato #3, Bull's Blood C), or B after a lone one. */
  function newLabel(pid, name) {
    const labs = P.pods.filter(p => p.p === pid).map(p => p.label);
    if (!labs.length) return name;
    const num = labs.map(l => /^(.*?)(\s#?)(\d+)$/.exec(l)).filter(Boolean);
    if (num.length) return num[0][1] + num[0][2] + (Math.max(...num.map(m => +m[3])) + 1);
    const abc = labs.map(l => /^(.*) ([A-Z])$/.exec(l)).filter(Boolean);
    if (abc.length) return abc[0][1] + ' ' + String.fromCharCode(Math.min(90, Math.max(...abc.map(m => m[2].charCodeAt(0))) + 1));
    return labs.length === 1 ? labs[0] + ' B' : labs[0];
  }

  /* ----- Change this pod: the changes themselves ----- */
  const chId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  function seatWords(s, codes) { const t = parse(s) ? seatName(s, true) : s === 'dome' ? 'the dome' : s === 'sow' ? 'the nursery' : s === 'out' ? 'the pulled pods' : seatName(s); return codes && parse(s) ? t + ' (' + s + ')' : t; }
  function chWords(e, codes) {
    const at = s => seatWords(s, codes), who = (label, pod) => label + (codes && pod ? ' (pod ' + pod + ')' : ''), capOff = e.cap ? ', taking the Cap off' : '';
    if (e.k === 'plant') { const pid = podPlant(e), pl = P.plants[pid]; return 'Planted ' + who(e.name || e.label, e.pod) + ' at ' + at(e.at) + capOff + (codes && pl && pl.mine ? '. It isn’t in the book yet: id ' + pid : '') + (codes && e.how === 'suggested' ? '. One of the app’s suggestions' : ''); }
    if (e.k === 'pull') return 'Pulled ' + who(e.label, e.pod) + ' from ' + at(e.from);
    if (e.k === 'move') {
      if (e.from === 'out') return 'Put ' + who(e.label, e.pod) + ' back in, at ' + at(e.to) + capOff;
      if (!parse(e.from)) return 'Planted ' + who(e.label, e.pod) + ' from ' + at(e.from) + ' at ' + at(e.to) + capOff;
      return 'Moved ' + who(e.label, e.pod) + ' from ' + at(e.from) + ' to ' + at(e.to) + capOff;
    }
    if (e.k === 'cap') return (e.on ? 'Put a Cap on ' : 'Took the Cap off ') + at(e.at);
    return e.t || '';
  }
  function groupWords(evs, codes) {
    const pull = evs.find(e => e.k === 'pull'), plant = evs.find(e => e.k === 'plant' || e.k === 'move');
    if (evs.length === 2 && pull && plant && pull.from === (plant.at || plant.to)) return 'Swapped ' + pull.label + (codes ? ' (pod ' + pull.pod + ')' : '') + ' for ' + chWords(plant, codes).replace(/^Planted /, '');
    return evs.map((e, i) => { const w = chWords(e, codes); return i ? w.replace(/^./, c => c.toLowerCase()) : w; }).join(', then ');
  }
  /* Changes as he sees them: a swap is one line. Newest first. */
  function mineRows() {
    const rows = [], seen = new Set();
    MINE.log.forEach(e => {
      if (seen.has(e.id)) return;
      const st = MINE.st[e.id];
      if (st === 'inmap' || (e.k === 'undo' && e.sent)) return;
      const grp = e.grp ? MINE.log.filter(x => x.grp === e.grp) : [e];
      grp.forEach(x => seen.add(x.id));
      const live = grp.filter(x => MINE.st[x.id] === 'live');
      if (live.length === grp.length) rows.push({ evs: grp, st: 'live' });
      else grp.forEach(x => { const s2 = MINE.st[x.id]; if (s2 === 'live' || s2 === 'stale' || s2 === 'note') rows.push({ evs: [x], st: s2 }); });
    });
    return rows.reverse();
  }
  const unsentMine = () => { const going = mailPending(); return MINE.log.filter(e => !e.sent && !going.has(e.id) && (MINE.st[e.id] === 'live' || MINE.st[e.id] === 'note')); };
  function mineChanged() { applyMine(); swSync(); renderAll(); if (!$('view-ideas').hidden) renderIdeas(); if (!$('view-salad').hidden) renderSalad(); }
  /* Adds the changes only if every one of them lands on the map as he meant it. */
  function addChanges(evs) {
    const log = MINE.log.concat(evs), st = replayMine(log).st;
    if (evs.some(e => st[e.id] !== 'live')) { toast('That seat changed in the meantime, so nothing was saved.', 3000); return false; }
    MINE.log = log; saveMine(); mineChanged(); return true;
  }
  function undoChange(id) {
    const e = MINE.log.find(x => x.id === id); if (!e) return false;
    const drop = new Set(e.grp ? MINE.log.filter(x => x.grp === e.grp).map(x => x.id) : [id]);
    const rest = MINE.log.filter(x => !drop.has(x.id)), before = replayMine(MINE.log).st, after = replayMine(rest).st;
    const blocked = rest.find(x => before[x.id] === 'live' && after[x.id] !== 'live');
    if (blocked) { toast('Undo the later change first: ' + chWords(blocked) + '.', 3500); return false; }
    const going = mailRecall(drop);   // in a note that may be on its way already
    const told = MINE.log.filter(x => drop.has(x.id) && (x.sent || going.has(x.id)) && x.k !== 'undo'), sown = MINE.log.filter(x => drop.has(x.id) && x.k === 'plant').map(x => x.pod);
    MINE.log = rest;
    swBack(sown);
    const lc = w => w.replace(/^./, c => c.toLowerCase());
    if (told.length) MINE.log.push({ id: chId(), k: 'undo', d: todayISO(), t: 'Undo a change I sent on ' + fmtDate(told[0].sent || todayISO()) + ', so the map goes back to how it was: ' + lc(groupWords(told, true)), say: 'Undone: ' + lc(groupWords(told)) });
    saveMine(); mineChanged(); return true;
  }
  function removeChange(id) { MINE.log = MINE.log.filter(x => x.id !== id); saveMine(); mineChanged(); }
  function doPlant(S) {
    const at = S.at || S.slot, d = todayISO(), grp = S.ex ? 'g' + chId() : undefined, evs = [];
    const pid = S.pid && P.plants[S.pid] ? S.pid : '', name = pid ? P.plants[pid].name : String(S.name || '').trim();
    if (!name) return null;
    const own = swMine(S, pid, at); if (own) return doMove(own.id, at, S.ex);   // the map has this one already, still to sow: it moves in, and its step is done
    if (S.ex && POD[S.ex]) { const x = POD[S.ex]; evs.push({ id: chId(), k: 'pull', d, pod: x.id, from: cur(x), label: x.label, grp }); }
    const cell = layout(at[0], 'now')[at], e = { id: chId(), k: 'plant', d, pod: 'u-' + chId(), at, name, label: newLabel(pid || myPid(name), name), how: S.how || 'picked', grp };
    if (pid) e.p = pid; else e.g = S.g || (at[0] === 'F' ? 'fruit' : 'greens');
    if (cell && !cell.pods.length && cell.hold && cell.hold.cap) e.cap = true;
    evs.push(e);
    return addChanges(evs) ? evs.map(x => x.id) : null;
  }
  function doPull(podId) {
    const x = POD[podId]; if (!x || cur(x) === 'out') return null;
    const e = { id: chId(), k: 'pull', d: todayISO(), pod: x.id, from: cur(x), label: x.label };
    return addChanges([e]) ? [e.id] : null;
  }
  function doMove(podId, to, ex) {
    const x = POD[podId]; if (!x || !parse(to)) return null;
    const d = todayISO(), grp = ex ? 'g' + chId() : undefined, evs = [];
    if (ex && POD[ex]) { const y = POD[ex]; evs.push({ id: chId(), k: 'pull', d, pod: y.id, from: cur(y), label: y.label, grp }); }
    const cell = layout(to[0], 'now')[to], e = { id: chId(), k: 'move', d, pod: x.id, from: cur(x), to, label: x.label, grp };
    if (cell && !cell.pods.length && cell.hold && cell.hold.cap) e.cap = true;
    evs.push(e);
    return addChanges(evs) ? evs.map(y => y.id) : null;
  }
  function doCap(slot, on) { const e = { id: chId(), k: 'cap', d: todayISO(), at: slot, on: !!on }; return addChanges([e]) ? [e.id] : null; }

  /* ----- Telling Claude: straight from the app once notes are set up (see "Notes to Claude"), by the share sheet until then ----- */
  const evGroups = evs => { const seen = new Set(), out = []; evs.forEach(e => { if (seen.has(e.id)) return; const grp = e.grp ? evs.filter(x => x.grp === e.grp) : [e]; grp.forEach(x => seen.add(x.id)); out.push(grp); }); return out; };
  function claudeNote(evs) {
    const rows = evGroups(evs).map(g => '• ' + fmtDate(g[0].d) + ': ' + (g[0].k === 'undo' ? g[0].t : groupWords(g, true)) + '.');
    const typed = [...new Set(evs.filter(e => e.k === 'plant' && P.plants[podPlant(e)] && P.plants[podPlant(e)].mine).map(e => e.name))];
    return ['Plant Book: changes I made to my towers (app ' + APP_VERSION + ').'].concat(rows, ['Each one is my yes for that change only. Please bring the maps in the Plant Book up to date to match, keeping the pod ids' + (typed.length ? ', and write a page for ' + listWords(typed) + ' under the id the app gave ' + (typed.length === 1 ? 'it' : 'them') : '') + '.']).join('\n');
  }
  function tellClaude() {
    const evs = unsentMine();
    if (!evs.length) { toast(mailPending().size ? 'They’re on their way to Claude.' : 'Claude has all of these already.'); return; }
    if (isSite() && MK) { mailTell(evs); return; }
    const text = claudeNote(evs);
    const mark = how => { const d = todayISO(); evs.forEach(e => { e.sent = d; }); saveMine(); renderMine(); refreshSheet(); toast(how === 'copy' ? 'Copied. Paste it to Claude.' : 'Sent. Claude brings the maps in the book up to date.', 2600); };
    const copy = () => copyText(text, () => mark('copy'), () => toast('Couldn’t share or copy it here.'));
    if (isSite() && navigator.share) navigator.share({ title: 'Plant Book: pod changes', text }).then(() => mark('share')).catch(err => { if (!err || err.name !== 'AbortError') copy(); });
    else copy();
  }
  function renderMine() {
    const sec = $('mineSec'); if (!sec) return;
    const rows = mineRows(), unsent = unsentMine().length, going = mailPending(), gone = x => x.sent || going.has(x.id);
    sec.hidden = !rows.length;
    if (!rows.length) { $('mine').innerHTML = ''; return; }
    $('mineCount').textContent = rows.length === 1 ? '1 change' : rows.length + ' changes';
    const seatOf = evs => { const e = evs[evs.length - 1]; const s = e.at || e.to || e.from; return parse(s) ? s : ''; };
    $('mine').innerHTML = '<div class="list chs-list">' + rows.map(r => {
      const e = r.evs[0], sl = seatOf(r.evs);
      const meta = r.st === 'stale' ? 'The map in the book has moved on, so this one no longer applies.' : r.st === 'note' ? (r.evs.every(gone) ? 'On its way to Claude' : 'To tell Claude') : fmtDate(e.d) + ' · ' + (r.evs.every(x => x.sent) ? 'Claude has it' : r.evs.every(gone) ? 'on its way to Claude' : 'not sent yet');
      const words = r.st === 'note' ? e.say || e.t : groupWords(r.evs);
      const act = r.st === 'live' ? '<button class="btn small ghost" data-act="chUndo" data-id="' + esc(e.id) + '">Undo</button>' : '<button class="btn small ghost" data-act="chRemove" data-id="' + esc(e.id) + '">Remove</button>';
      return '<div class="' + r.st + '"><div><b class="what">' + (sl && r.st === 'live' ? '<button class="linkish" data-act="chSee" data-slot="' + sl + '">' + esc(words) + '</button>' : esc(words)) + '</b><span class="meta">' + esc(meta) + '</span></div>' + act + '</div>';
    }).join('') + '</div>' +
      '<div class="btnrow">' + (unsent ? '<button class="btn small primary" data-act="chTell">Tell Claude (' + unsent + ' new)</button>' : going.size ? (MB.busy || !MB.why ? '<span class="small muted">On their way to Claude.</span>' : '<span class="small nudge">Waiting to go to Claude. ' + ML_WHY[MB.why] + '</span>' + mailFix(MB.why)) : '<span class="small muted">Claude has every one of these.</span>') + '</div>' +
      '<p class="small muted" style="margin:0">Your changes show on the map at once, with a green dot, and live on this phone and in your backups. Each one you send is your yes for that change only; Claude brings the maps in the book up to match, and the dot goes away.</p>';
  }

  /* ----- Change this pod: the sheet ----- */
  const chAttrs = o => Object.keys(o).map(k => ' data-' + k + '="' + esc(o[k] == null ? '' : o[k]) + '"').join('');
  function whyList(f, m, full) {
    const g = f.good.concat(m ? m.good : []), w = f.warn.concat(m ? m.warn : []), i = full && m ? m.info : [], pet = full && m && m.pet;
    const li = (c, t) => '<li' + (c ? ' class="' + c + '"' : '') + '>' + esc(t) + '</li>';
    return '<ul class="chs-why">' + (full ? g : g.slice(0, 2)).map(t => li('', t)).join('') + (full ? w : w.slice(0, 1)).map(t => li('w', t)).join('') + i.map(t => li('i', t)).join('') + (pet ? li(pet.w ? 'w' : 'i', pet.t) : '') + '</ul>';
  }
  function chOptions(slot, occ, capped) {
    const o = (patch, title, sub, act) => '<button class="fix" data-act="' + (act || 'chGo') + '"' + chAttrs(patch) + '><span><h4>' + esc(title) + '</h4><span class="small">' + esc(sub) + '</span></span><span class="go" aria-hidden="true">›</span></button>';
    if (occ) return o({ step: 'suggest', slot, ex: occ.id }, 'Swap it for another plant', 'Pull ' + occ.label + ' and plant something new here. The book suggests what suits this seat.') +
      o({ step: 'pull', slot }, 'Pull it', 'Take ' + occ.label + ' out. The pod shows open until you plant it.') +
      o({ step: 'away', pod: occ.id }, 'Move it to another seat', 'The open seats, ranked for ' + occ.label + '.');
    return o({ step: 'suggest', slot, ex: '' }, 'Suggest a plant for this seat', 'Ranked by light, headroom, pairs and how each plant gives.' + (capped ? ' Planting takes the Cap off.' : '')) +
      o({ step: 'pick', slot, ex: '' }, 'I’m putting in…', 'Pick it from the book or type its name. The book checks this seat and says if another one suits it better.') +
      o({ step: 'here', slot }, 'Move a plant here', 'From the dome, the pulled pods, or a seat that suits it less.') +
      (capped ? o({ what: 'capOff', slot }, 'Take the Cap off', 'The pod shows open.', 'chDo') : o({ what: 'capOn', slot }, 'Put a Cap on', 'Keeps the pod empty, as headroom for the plant below.', 'chDo'));
  }
  function plantCard(x, patch, top, act) {
    const pl = P.plants[x.pid], gv = givesOf(x.pid), pet = P.pets[x.pid];
    const chips = (gv ? '<span class="chip gv-' + gv.k + '">' + HV.givesWord[gv.k] + '</span>' : '') + (STATUS_SHORT[pl.status] ? '<span class="chip">' + STATUS_SHORT[pl.status] + '</span>' : '') + (pet ? '<span class="chip' + (pet.toxic ? ' wait' : pet.unlisted ? '' : ' ok') + '">' + (pet.toxic ? 'cat: careful' : pet.unlisted ? 'cat: not listed' : 'cat-safe') + '</span>' : '');
    return '<button class="chs-card' + (top ? ' top' : '') + '" data-act="' + (act || 'chGo') + '"' + chAttrs(patch) + '><span class="gwrap">' + plantPic(x.pid) + '</span><span class="chs-t"><b>' + esc(pl.name) + '</b><span class="chips">' + chips + '</span>' + whyList(x.f, x.m) + '</span><span class="go" aria-hidden="true">›</span></button>';
  }
  function podCard(y, patch, cta) {
    const p = y.p, c = cur(p);
    const where = parse(c) ? 'Now at ' + seatName(c, true) : c === 'out' ? 'Pulled ' + fmtDate((MINE.last[p.id] || {}).d) : c === 'sow' ? (swSown(p) ? 'In the dome or Nursery, started ' + fmtDate(swSown(p).d) : 'Not sown yet') : 'In ' + seatWords(c);
    return '<div class="chs-card"><span class="gwrap">' + plantPic(p.p) + '</span><span class="chs-t"><b>' + esc(p.label) + '</b><span class="small">' + esc(where) + '</span>' + whyList(y.f, null) + '</span><div class="btnrow"><button class="btn small primary" data-act="chDo"' + chAttrs(patch) + '>' + esc(cta) + '</button></div></div>';
  }
  function seatOpt(x, patch, cta, top, act) {
    const z = zoneOf(x.slot);
    return '<div class="chs-card noimg' + (top ? ' top' : '') + '"><span class="chs-t"><b>' + esc(seatTitle(x.slot)) + '</b><span class="chips"><span class="chip z-' + z + '">' + ZONE[z] + '</span><span class="chip">Faces ' + facing(x.slot) + '</span></span>' + whyList(x.f, null) + '</span><div class="btnrow"><button class="btn small' + (top ? ' primary' : '') + '" data-act="' + (act || 'chDo') + '"' + chAttrs(patch) + '>' + esc(cta) + '</button></div></div>';
  }
  /* Who's still in the seat the map has for a plant: that step comes first, or he moves them himself. */
  function inTheWay(slot, p) {
    const m = MOVE_BY_POD[p.id], step = m && !isDone(m);
    return '<div class="chs-card noimg top"><span class="chs-t"><b>' + esc(seatTitle(slot)) + '</b><span class="small">' + esc(p.label + ' is still there. ' + (step ? 'Do that step on your map first.' : 'Move it or pull it first.')) + '</span></span><div class="btnrow">' + (step ? '<button class="btn small" data-go="care" data-anchor="moves">See the steps</button>' : '<button class="btn small" data-act="chSee" data-slot="' + slot + '">See ' + esc(p.label) + '</button>') + '</div></div>';
  }
  function pickRows(S) {
    const q = String(S.q || '').trim().toLowerCase(), t = (S.slot || 'S')[0];
    const rank = { tower: 0, dome: 1, planned: 1, idea: 2, retired: 3 };
    const ids = Object.keys(P.plants).filter(id => {
      const pl = P.plants[id]; if (pl.status === 'micro') return false;
      if (!q) return (pl.group === 'fruit') === (t === 'F') && (['tower', 'planned', 'dome'].includes(pl.status) || !!SCOUT[id]);
      return (pl.name + ' ' + (pl.latin || '')).toLowerCase().includes(q);
    }).sort((a, b) => (q ? (P.plants[a].name.toLowerCase().startsWith(q) ? 0 : 1) - (P.plants[b].name.toLowerCase().startsWith(q) ? 0 : 1) : 0) || ((rank[P.plants[a].status] ?? 4) - (rank[P.plants[b].status] ?? 4)) || P.plants[a].name.localeCompare(P.plants[b].name));
    if (!ids.length) return '<p class="small" style="margin:0">Nothing in the book by that name. Type it below, and Claude writes its page.</p>';
    return (q ? '' : '<p class="small muted" style="margin:0">On the towers, planned, and on your shortlist. Search for the rest of the book.</p>') + ids.slice(0, 30).map(id => {
      const pl = P.plants[id], z = (pl.gb || {}).zone;
      return '<button class="prow" data-act="chGo"' + chAttrs({ step: 'plant', pid: id, at: S.slot, how: 'picked' }) + '><span class="gwrap">' + plantPic(id) + '</span><span style="min-width:0"><span class="nm">' + esc(pl.name) + '</span><span class="wh" style="display:block">' + esc([STATUS_SHORT[pl.status] || '', z ? ZONE[z].toLowerCase() : ''].filter(Boolean).join(' · ')) + '</span></span><span class="go" aria-hidden="true">›</span></button>';
    }).join('');
  }
  function changeSheet(st) {
    const S = Object.assign({}, st, { kind: 'change' });
    const head = (eyebrow, title, sub) => '<div><div class="eyebrow">' + esc(eyebrow) + '</div><h2 id="sheetTitle">' + esc(title) + '</h2>' + (sub ? '<p class="small chs-sub">' + esc(sub) + '</p>' : '') + '</div>';
    const back = (patch, label) => '<button class="btn small ghost" data-act="chGo"' + chAttrs(patch) + '>‹ ' + esc(label || 'Back') + '</button>';
    const slot = S.slot && parse(S.slot) ? S.slot : null, cell = slot ? layout(slot[0], 'now')[slot] : null;
    const occ = cell && cell.pods[0] ? cell.pods[0] : null, capped = !!(cell && !occ && cell.hold && cell.hold.cap);
    const seatLine = sl => ZONE[zoneOf(sl)] + ', faces ' + facing(sl) + '. ' + leanText(sl);
    let h = '';
    if (S.step === 'menu' && slot) {
      h += head(seatTitle(slot), 'Change this pod', occ ? occ.label + ' is here now.' : capped ? 'A Cap is on this pod.' : 'This pod is open.');
      h += '<div class="btnrow"><span class="chip z-' + zoneOf(slot) + '">' + ZONE[zoneOf(slot)] + '</span><span class="chip">Faces ' + facing(slot) + ' ' + (facing(slot) === 'right' ? '►' : '◄') + '</span></div>';
      h += '<div class="stack">' + chOptions(slot, occ, capped) + '</div>';
    } else if (S.step === 'suggest' && slot) {
      const ex = S.ex && POD[S.ex] && cur(POD[S.ex]) === slot ? POD[S.ex] : null; if (!ex) S.ex = '';
      if (occ && !ex) return changeSheet({ step: 'menu', slot });
      const L = layout(slot[0], 'now'), all = suggestFor(slot, S.ex), best = all[0];
      const grown = all.filter(x => P.plants[x.pid].status !== 'idea').slice(0, 4), fresh = all.filter(x => P.plants[x.pid].status === 'idea').slice(0, 3);
      const wait = waitingPods().filter(p => forTower(p, slot[0])).map(p => ({ p, f: seatFit(p.p, slot, S.ex || p.id, L) })).sort((a, b) => b.f.sc - a.f.sc);
      h += head(seatTitle(slot), ex ? 'Swap ' + ex.label + ' for…' : 'What to plant here', seatLine(slot) + (capped ? ' Planting takes the Cap off.' : '') + (ex ? ' ' + ex.label + ' comes out when you choose.' : ''));
      if (wait.length) h += '<div class="block"><h3>Waiting for a seat</h3><div class="stack">' + wait.map(x => podCard(x, { what: 'move', pod: x.p.id, to: slot, ex: S.ex || '' }, ex ? 'Swap it in' : 'Plant it here')).join('') + '</div></div>';
      const block = (title, arr) => arr.length ? '<div class="block"><h3>' + title + '</h3><div class="stack">' + arr.map(x => plantCard(x, { step: 'plant', pid: x.pid, at: slot, how: 'suggested' }, x === best)).join('') + '</div></div>' : '';
      h += block('More of what you grow', grown) + block('New to your towers', fresh);
      h += '<div class="btnrow">' + back({ step: 'menu', ex: '' }) + '<button class="btn small" data-act="chGo"' + chAttrs({ step: 'pick' }) + '>Choose it yourself</button><button class="btn small" data-act="mlOpen" data-k="seat" data-ref="' + slot + '">Ask Claude</button></div>';
    } else if (S.step === 'pick' && slot) {
      if (S.ex && !(POD[S.ex] && cur(POD[S.ex]) === slot)) S.ex = '';
      const g = S.g || (slot[0] === 'F' ? 'fruit' : 'greens');
      h += head(seatTitle(slot), 'I’m putting in…', 'Pick it from the book, or type its name.' + (capped ? ' Planting takes the Cap off.' : '') + (S.ex ? ' ' + POD[S.ex].label + ' comes out when you choose.' : ''));
      h += '<input class="search" id="chQ" type="search" placeholder="Search the book: catnip, basil, lettuce…" autocomplete="off" aria-label="Search the book" value="' + esc(S.q || '') + '">';
      h += '<div class="stack" id="chList">' + pickRows(S) + '</div>';
      h += '<div class="card chs-typed"><h4>Not in the book?</h4><p class="small">Type its name. It goes on the map now, and Claude writes its page once you tell Claude.</p><input id="chName" class="search" type="text" maxlength="40" autocomplete="off" placeholder="Lemon verbena" aria-label="The plant’s name" value="' + esc(S.name || '') + '">' +
        '<div class="seg sm" role="group" aria-label="What kind of plant">' + Object.keys(GROUP_SHORT).map(k => '<button data-act="chGroup" data-g="' + k + '" aria-pressed="' + (g === k) + '">' + GROUP_SHORT[k] + '</button>').join('') + '</div><div class="btnrow"><button class="btn small primary" data-act="chTyped">Use this name</button></div></div>';
      h += '<div class="btnrow">' + back({ step: S.ex ? 'suggest' : 'menu' }) + '</div>';
    } else if (S.step === 'plant' && slot) {
      if (S.ex && !(POD[S.ex] && cur(POD[S.ex]) === slot)) S.ex = '';
      const at = S.at && parse(S.at) ? S.at : slot, ex = S.ex ? POD[S.ex] : null;
      const pid = S.pid && P.plants[S.pid] ? S.pid : '', pl = pid ? P.plants[pid] : null, name = pl ? pl.name : String(S.name || '').trim();
      if (!name) return changeSheet({ step: 'pick', slot, ex: S.ex });
      S.at = at;
      const atCell = layout(at[0], 'now')[at], atBusy = atCell.pods.some(p => p.id !== S.ex);
      h += head(seatTitle(at), (ex ? 'Swap in ' : 'Plant ') + name, at !== slot ? 'Instead of ' + seatName(slot, true) + '.' : '');
      if (atBusy) h += '<div class="warn"><b>This seat isn’t open now.</b> ' + esc(atCell.pods.map(p => p.label).join(' and ')) + ' is there. Go back and choose another.</div>';
      else if (pl && !pl.mine) {
        const f = seatFit(pid, at, S.ex), m = plantMerit(pid), b = betterSeat(pid, at, S.ex);
        h += '<div class="card chs-fit">' + whyList(f, m, true) + '</div>';
        if (b) h += '<div class="callout"><b>' + esc(seatTitle(b.slot)) + ' suits it better.</b>' + whyList(b.f, null) + '<div class="btnrow" style="margin-top:8px"><button class="btn small" data-act="chGo"' + chAttrs({ at: b.slot }) + '>Plant it there instead</button></div></div>';
      } else h += '<div class="card chs-fit"><ul class="chs-why"><li class="i">' + esc(pl ? 'You planted it before, and it still isn’t in the book, so the light, size and headroom are guesses.' : 'It isn’t in the book yet, so the light, size and headroom can’t be checked. Claude writes its page once you tell Claude.') + '</li><li class="i">' + esc(seatLine(at) + ' ' + twoUp(at, 'now')) + '</li></ul></div>';
      if (at !== slot) h += '<div class="btnrow">' + back({ at: slot }, 'Back to ' + seatName(slot, true)) + '</div>';
      if (ex) h += '<p class="small chs-sub">' + esc(ex.label + ' comes out of ' + seatName(slot, true) + (at !== slot ? ' either way, and that pod shows open.' : ' first.')) + '</p>';
      if (!atBusy) h += swMatch(S, pid, name) + '<div class="btnrow"><button class="btn primary" data-act="chDo" data-what="plant">' + esc(ex ? 'Pull ' + ex.label + ' and plant ' + name : 'Plant ' + name + ' here') + '</button>' + (S.from === 'dome' && S.sow ? '<button class="btn small ghost" data-act="swUp" data-id="' + esc(S.sow) + '">‹ Back</button>' : back({ step: S.how === 'suggested' ? 'suggest' : 'pick', at: '' })) + '</div>';
      else h += '<div class="btnrow">' + back({ step: 'menu', at: '' }) + '</div>';
    } else if (S.step === 'pull' && slot) {
      if (!occ) return changeSheet({ step: 'menu', slot });
      const pl = P.plants[occ.p], also = P.pods.filter(p => p.p === occ.p && p.id !== occ.id && cur(p) !== 'out'), kin = also.filter(p => cur(p) !== 'sow');
      h += head(seatTitle(slot), 'Pull ' + occ.label + '?', '');
      const lines = ['The pod shows open on the map, with a green dot, until the maps in the book catch up.', kin.length ? 'Your other ' + pl.name + (kin.length > 1 ? ' pods stay where they are.' : ' stays where it is.') : also.length ? 'The next one is still to come, for ' + seatName(also[0].plan, true) + '.' : pl.name + ' moves to Retired. Its page, your notes and your photos stay in the book.', 'Its pickings stay counted.'];
      h += '<div class="card"><ul class="chs-why">' + lines.map(x => '<li class="i">' + esc(x) + '</li>').join('') + '</ul></div>';
      h += '<div class="btnrow"><button class="btn primary" data-act="chDo"' + chAttrs({ what: 'pull', pod: occ.id }) + '>Pull it</button><button class="btn small" data-act="chGo"' + chAttrs({ step: 'suggest', ex: occ.id }) + '>Swap it instead</button>' + back({ step: 'menu' }) + '</div>';
    } else if (S.step === 'away' && S.pod && POD[S.pod]) {
      const pod = POD[S.pod], from = cur(pod), onT = !!parse(from), pl = P.plants[pod.p], set = !onT && from !== 'out' && parse(pod.plan) ? pod.plan : '', at = set || from;   // set: the seat the map has for one still to go in
      const list = rankSeats(pod.p, pod.id, at, at).slice(0, set ? 4 : 6), there = set ? occupants(set, pod.id)[0] : null;
      S.slot = onT ? from : S.slot;
      h += head(onT ? seatTitle(from) : pod.label, onT ? 'Move ' + pod.label + ' to…' : from === 'out' ? 'Put ' + pod.label + ' back' : 'Choose a seat for ' + pod.label, (set ? 'The seat your map has for it comes first, then the other open seats that suit ' : 'The open seats that suit ') + pl.name + ' best' + (parse(at) && at[0] !== homeOf(pod.p) ? ', on both towers' : ', on the ' + (homeOf(pod.p) === 'F' ? 'fruiting' : 'salad') + ' tower') + (set ? '. Other seats' : '. Seats') + ' with a Cap aren’t listed.');
      if (set) h += '<div class="block"><h3>The seat it’s for</h3>' + (there ? inTheWay(set, there) : seatOpt({ slot: set, f: seatFit(pod.p, set, pod.id) }, { what: 'move', pod: pod.id, to: set }, 'Plant it here', true)) + '</div>';
      const opts = '<div class="stack">' + list.map((x, i) => seatOpt(x, { what: 'move', pod: pod.id, to: x.slot }, onT ? 'Move it here' : 'Plant it here', !set && i === 0)).join('') + '</div>';
      h += !list.length ? (set ? '' : '<div class="card small">No open seat without a Cap. Pull a plant or take a Cap off first.</div>') : set ? '<div class="block"><h3>Other open seats</h3>' + opts + '</div>' : opts;
      if (onT) h += '<div class="btnrow">' + back({ step: 'menu', slot: from }) + '</div>';
      else if (from !== 'out') h += '<div class="btnrow">' + (swLive(pod) ? swGoneBtn(swLive(pod)) : '<button class="btn small ghost" data-act="chDo"' + chAttrs({ what: 'pull', pod: pod.id }) + '>' + (unsown(pod) ? 'Take it off the list' : 'It didn’t make it: take it off the list') + '</button>') + '</div>';
    } else if (S.step === 'here' && slot) {
      if (occ) return changeSheet({ step: 'menu', slot });
      const x = hereList(slot);
      const sec = (title, arr, cta, sub) => arr.length ? '<div class="block"><h3>' + esc(title) + '</h3>' + (sub ? '<p class="small">' + esc(sub) + '</p>' : '') + '<div class="stack">' + arr.map(y => podCard(y, { what: 'move', pod: y.p.id, to: slot }, cta)).join('') + '</div></div>' : '';
      h += head(seatTitle(slot), 'Move a plant here', seatLine(slot) + (capped ? ' Moving a plant here takes the Cap off.' : ''));
      h += sec('Waiting for a seat', x.wait, 'Plant it here') + sec('Pulled', x.pulled, 'Plant it here') + sec('Better here than where it is', x.moved, 'Move it here', 'Plants this seat suits better than their own.');
      if (!x.wait.length && !x.pulled.length && !x.moved.length) h += '<div class="card small">Nothing is waiting for a seat, and no plant on the towers would do better here than where it is.</div>';
      h += '<div class="btnrow">' + back({ step: 'menu' }) + '</div>';
    } else if (S.step === 'done') {
      const evs = (S.did || []).map(id => MINE.log.find(e => e.id === id)).filter(Boolean);
      if (!evs.length) { if (slot) return changeSheet({ step: 'menu', slot }); hideSheet(); return; }
      const sent = evs.every(e => e.sent), way = mailPending(), going = !sent && evs.every(e => e.sent || way.has(e.id)), cellNow = slot ? layout(slot[0], 'now')[slot] : null;
      h += head(slot ? seatTitle(slot) : 'Your changes', 'Done', 'The map shows it now, with a green dot.');
      h += '<div class="card"><p style="margin:0">' + esc(groupWords(evs)) + '.</p><p class="small muted" style="margin:6px 0 0">Kept on this phone and in your backups. ' + (sent ? 'Claude has it, and brings the maps in the book up to match.' : going ? 'It’s on its way to Claude.' + (MB.why && !MB.busy ? ' ' + ML_WHY[MB.why] : '') : 'Tell Claude when you’re ready, and the maps in the book catch up.') + '</p></div>';
      h += '<div class="btnrow">' + (sent || going ? '' : '<button class="btn primary" data-act="chTell">Tell Claude</button>') + '<button class="btn small ghost" data-act="chUndo"' + chAttrs({ id: evs[0].id, back: '1' }) + '>Undo</button></div>';
      const next = [], open = [...new Set(evs.map(e => e.k === 'pull' || e.k === 'move' ? e.from : e.k === 'cap' && !e.on ? e.at : '').filter(x => parse(x) && !layout(x[0], 'now')[x].pods.length))];
      open.slice(0, 1).forEach(x => next.push(['chGo', { step: 'suggest', slot: x, ex: '' }, x === slot ? 'Suggest a plant for this seat' : 'Suggest a plant for ' + seatName(x, x[0] !== (slot || '')[0])]));
      const outE = evs.find(e => e.k === 'pull'), logged = outE && TR.log.some(c => c.pod === outE.pod && ago(trEnd(c)) <= 14 && c.st !== 'ok');
      if (outE && !logged) next.push(['trNew', { pod: outE.pod, st: 'lost', at: parse(outE.from) ? outE.from : 'dome' }, 'Did it die? Log it']);
      if (cellNow && cellNow.pods.length) next.push(['chSee', { slot }, 'See ' + cellNow.pods[0].label]);
      if (next.length) h += '<div class="btnrow">' + next.map(([act, o, l]) => '<button class="btn small" data-act="' + act + '"' + chAttrs(o) + '>' + esc(l) + '</button>').join('') + '</div>';
    } else { hideSheet(); return; }
    showSheet(h, S);
  }
  function chGo(patch, fresh) {
    const S = Object.assign({}, !fresh && SHEET && SHEET.kind === 'change' ? SHEET : {}, patch);
    changeSheet(S);
    if (!SHEET || SHEET.kind !== 'change') return;
    $('sheet').scrollTop = 0;
    const t = $('sheetTitle'); if (t) { t.setAttribute('tabindex', '-1'); try { t.focus({ preventScroll: true }); } catch (e) {} }
  }
  function chDo(a) {
    const S = SHEET && SHEET.kind === 'change' ? SHEET : {}, w = a.dataset.what;
    let did = null, slot = S.slot;
    if (w === 'plant') { did = doPlant(S); slot = S.at || S.slot; if (did && S.sow) swUpped(S.sow, did); }
    else if (w === 'pull') { did = doPull(a.dataset.pod); slot = did ? MINE.log.find(e => e.id === did[0]).from : slot; }
    else if (w === 'move') { did = doMove(a.dataset.pod, a.dataset.to, a.dataset.ex || ''); slot = a.dataset.to; }
    else if (w === 'capOn' || w === 'capOff') { slot = a.dataset.slot; did = doCap(slot, w === 'capOn'); }
    if (did) chGo({ step: 'done', did, slot }, true);
  }
  /* Open a seat from Your changes without leaving the place on the page. */
  function seeSeat(slot) {
    if ($('view-towers').hidden) return openSeat(slot);
    if (UI.tower !== slot[0] || UI.mode !== 'now') { UI.tower = slot[0]; UI.mode = 'now'; saveUI(); renderTower(); }
    const cell = layout(slot[0], 'now')[slot]; if (!cell) return;
    if (cell.pods.length) openPod(cell.pods[0].id); else seatSheet(slot);
  }
  function mineSaid(e, slot) {
    if (e.k === 'pull' && e.from === slot) return 'You pulled ' + e.label + ' from here on ' + fmtDate(e.d) + '.';
    if (e.k === 'move' && e.from === slot) return 'You moved ' + e.label + ' from here to ' + seatName(e.to, e.to[0] !== slot[0]) + ' on ' + fmtDate(e.d) + '.';
    if (e.k === 'cap' && !e.on) return 'You took the Cap off on ' + fmtDate(e.d) + '.';
    return '';
  }

  /* ----- Plant list ----- */
  const FILTERS = [['tower', 'On the towers'], ['micro', 'Microgreens'], ['dome', 'Planned'], ['idea', 'Ideas'], ['retired', 'Retired'], ['all', 'All']];
  const inFilter = (pl, f) => f === 'all' || (f === 'dome' ? (pl.status === 'dome' || pl.status === 'planned') : pl.status === f);
  function plantWhere(pid) {
    const pods = P.pods.filter(p => p.p === pid); if (!pods.length) return '';
    const onS = pods.filter(p => parse(cur(p)) && parse(cur(p)).t === 'S').length, onF = pods.filter(p => parse(cur(p)) && parse(cur(p)).t === 'F').length;
    const waiting = pods.filter(p => !parse(cur(p)) && cur(p) !== 'out').length;
    const pulled = pods.filter(p => cur(p) === 'out' && MINE.last[p.id]);
    const pend = pods.filter(p => { const m = MOVE_BY_POD[p.id]; return m && !isDone(m) && parse(cur(p)); });
    const outN = pend.filter(p => MOVE_BY_POD[p.id].kind === 'out').length, moving = pend.length - outN;
    const bits = [];
    if (onS) bits.push(onS + ' on the salad tower');
    if (onF) bits.push(onF + ' on the fruiting tower');
    if (waiting) bits.push(pods.length === 1 ? (pods[0].now === 'sow' ? 'to sow' : 'in the dome') + ' → ' + seatName(pods[0].plan, true) : waiting + ' to sow or in the dome');
    if (moving) bits.push(moving + ' moving');
    if (outN) bits.push(outN + ' coming out');
    if (pulled.length && !bits.length) bits.push('pulled ' + fmtDate(pulled[pulled.length - 1] && MINE.last[pulled[pulled.length - 1].id].d));
    return bits.join(' · ');
  }
  function renderPlants() {
    const q = ($('q').value || '').trim().toLowerCase();
    const ids = Object.keys(P.plants);
    const counts = {}; FILTERS.forEach(([f]) => { counts[f] = ids.filter(id => inFilter(P.plants[id], f)).length; });
    $('filters').innerHTML = FILTERS.map(([f, l]) => '<button data-filter="' + f + '" aria-pressed="' + (UI.filter === f) + '">' + l + '<span class="n">' + counts[f] + '</span></button>').join('');
    const match = id => { if (!q) return true; const pl = P.plants[id]; const fv = pl.flav || {}; const hay = [pl.name, pl.latin, pl.pests, pl.about, typeof pl.taste === 'string' ? pl.taste : '', (pl.gb && pl.gb.zone) + ' light', P.groups[pl.group], (pl.yours || []).join(' '), pl.why, pl.gone, (fv.flavor || []).join(' '), (fv.texture || []).join(' '), (fv.roles || []).map(r => P.roles[r].name).join(' '), fv.kitchen, (fv.warn || []).join(' '), fv.flag, /bristly|downy/.test(fv.flag || '') ? 'fuzzy hairy prickly' : '', P.pets[id] && P.pets[id].toxic ? 'cat pet toxic' : '', (VERD[id] || {}).v].join(' ').toLowerCase(); return q.split(/\s+/).every(w => hay.includes(w)); };
    const list = ids.filter(id => (q ? true : inFilter(P.plants[id], UI.filter)) && match(id));
    const order = { tower: 0, micro: 1, dome: 2, planned: 2, idea: 3, retired: 4 };
    list.sort((a, b) => (order[P.plants[a].status] - order[P.plants[b].status]) || P.plants[a].name.localeCompare(P.plants[b].name));
    $('plist').innerHTML = list.length ? list.map(id => { const pl = P.plants[id]; const g = pl.gb || {}; const where = plantWhere(id); return '<button class="prow" data-open="plant" data-pid="' + id + '"><span class="gwrap">' + plantPic(id) + '</span><span style="min-width:0"><span class="nm">' + esc(pl.name) + (tagStr(pl) ? ' <span class="muted" style="font-size:13px">' + tagStr(pl) + '</span>' : '') + (() => { const gv = pl.status === 'micro' ? null : givesOf(id); return gv && gv.k !== 'keeps' ? ' ' + givesPill(gv) : ''; })() + '</span>' + (pl.flav ? '<span class="fw" style="display:block">' + esc(pl.flav.flavor.join(', ')) + (pl.flav.texture && pl.flav.texture[0] ? ' · ' + esc(pl.flav.texture[0]) : '') + '</span>' : '<span class="lt" style="display:block">' + esc(pl.latin) + '</span>') + (where ? '<span class="wh" style="display:block">' + esc(where) + '</span>' : pl.status === 'micro' ? '<span class="wh" style="display:block">Microgreens Kit · Sprout Nursery</span>' : pl.why ? '<span class="wh" style="display:block">An idea to try</span>' : pl.gone ? '<span class="wh" style="display:block">Retired</span>' : '') + '</span><span class="rt">' + (g.zone ? '<span class="chip z-' + g.zone + '">' + g.zone + '</span>' : '') + (/\d/.test(g.mature || '') ? '<span class="days">' + esc(g.mature) + ' days</span>' : '') + (pl.flav && pl.flav.flag ? '<span class="flag">' + esc(pl.flav.flag) + '</span>' : '') + (VERD[id] ? '<span class="vd vd-' + VERD[id].v + '">' + VNAME[VERD[id].v] + '</span>' : '') + '</span></button>'; }).join('') : '<div class="card small">No plant matches “' + esc(q) + '”. Try a pest, a light zone, or part of a name.</div>';
  }

  /* ----- Care ----- */
  function renderCare() {
    const rows = P.care.map(c => ({ c, s: careStatus(c) }));
    const rank = { over: 0, due: 1, none: 2, ok: 3 };
    rows.sort((a, b) => (rank[a.s.state] - rank[b.s.state]) || (a.c.every - b.c.every));
    const dueN = rows.filter(r => r.s.state === 'over' || r.s.state === 'due').length;
    $('dueCount').textContent = dueN ? dueN + ' due' : '';
    const unN = rows.filter(r => r.s.state === 'none').length;
    $('rhythm').innerHTML = (unN ? '<div class="card catch"><div class="rowtop"><b>' + unN + (unN === 1 ? ' job has' : ' jobs have') + ' no date yet</b><button class="btn small primary" data-act="catchUp">Catch up</button></div><p class="small">Say roughly when you last did each one, a tap apiece, and the app works out what’s due.</p></div>' : '') + rows.map(({ c, s }) => {
      const chip = s.state === 'over' ? 'due' : s.state === 'due' ? 'due' : s.state === 'ok' ? 'ok' : '';
      const doneToday = CARE[c.id] === todayISO();
      return '<div class="task" id="care-' + c.id + '"><div><h4>' + esc(c.title) + '</h4><div class="where">' + esc(c.where) + ' · every ' + everyText(c.every) + '</div></div><div class="st"><span class="chip ' + chip + '">' + esc(s.text) + '</span>' +
        (doneToday ? '<button class="btn small ghost" data-act="careUndo" data-id="' + c.id + '">Undo</button>' : '<button class="btn small' + (s.state === 'over' || s.state === 'due' ? ' primary' : '') + '" data-act="careDone" data-id="' + c.id + '">Done today</button>') + '</div><div class="txt">' + esc(c.text) + (c.id === 'pollinate' ? ' <button class="linkish" data-act="fruitRound">Count the flowers while you’re there</button>' : '') + '<label class="last">Last done <input type="date" data-care-date="' + c.id + '" value="' + (CARE[c.id] || '') + '" max="' + todayISO() + '" aria-label="Last done: ' + esc(c.title) + ', ' + esc(c.where) + '"></label>' + '<div class="task-links">' + landBtn('lnCare', ' data-id="' + c.id + '" aria-label="Send ' + esc(c.title) + ', ' + esc(c.where) + ', to The Landing"', 'care:' + c.id, true) + mailSpot('care', c.id, true) + '</div></div></div>';
    }).join('');
    renderSow(); renderLand(); renderMail(); renderTrouble(); renderCamps(); renderMoves(); renderFixes(); renderDoctor(); renderData();
  }
  function everyText(n) { return n === 7 ? 'week' : n === 14 ? '2 weeks' : n === 30 ? 'month' : n === 90 ? '3 months' : n + ' days'; }
  function renderCamps() {
    $('camps').innerHTML = P.campaigns.map(c => {
      if (c.id === 'gnats') return gnatCard(c);
      const st = CAMP[c.id] || [], start = st[0];
      let body = '';
      if (start) { const back = addDays(start, c.weeks * 7); const d = dayNum(back) - dayNum(todayISO()); body = '<p class="small" style="margin:6px 0 0">Off since ' + fmtDate(start) + '. ' + (d > 0 ? 'Reassess on ' + fmtDate(back) + ' (' + d + ' days).' : 'Three weeks are up: check the hygrometer before turning it back on.') + '</p><div class="btnrow" style="margin-top:6px"><button class="btn small ghost" data-act="camp" data-id="humidifier" data-i="clear">Clear</button></div>'; }
      else body = '<div class="btnrow" style="margin-top:8px"><button class="btn small primary" data-act="camp" data-id="humidifier" data-i="0">I turned it off today</button></div>';
      return '<div class="card"><h4>' + esc(c.title) + '</h4><p class="small">' + esc(c.text) + '</p>' + body + '</div>';
    }).join('');
  }
  function moveLine(m) {
    if (m.kind === 'task' || m.kind === 'cap') return '<span class="mv-t">' + esc(m.text) + '</span>';
    const pod = POD[m.pod];
    if (m.kind === 'out') return '<span class="mv-t"><b>' + esc(pod.label) + '</b> comes out of ' + esc(seatName(pod.now, true)) + '</span>';
    const from = pod.now === 'dome' ? 'dome' : pod.now === 'sow' ? 'Nursery' : seatName(pod.now, true);
    return '<span class="mv-t"><b>' + esc(pod.label) + '</b> ' + esc(from) + ' → ' + esc(seatName(pod.plan, true)) + (m.when ? '<span class="when">' + esc(m.when) + '</span>' : '') + '</span>';
  }
  function renderMoves() {
    const total = P.moves.length, done = P.moves.filter(isDone).length;
    $('moveCount').textContent = done + ' of ' + total + ' done';
    $('moveBar').style.width = Math.round(done / total * 100) + '%';
    $('moves').innerHTML = (P.done ? '<div class="card small" style="padding:10px 14px"><b style="font-family:var(--font-display)">Done ' + esc(P.done.date) + ':</b> ' + esc(P.done.text) + '</div>' : '') + P.phaseOrder.map(ph => {
      const items = P.moves.filter(m => m.phase === ph); if (!items.length) return '';
      const meta = P.phases[ph];
      return '<div class="phase"><h4>' + esc(meta.title) + '</h4><p>' + esc(meta.sub) + '</p>' + items.map(m => {
        const wait = waitsFor(m), early = !!m.day && !!wait, d = isDone(m), rd = early ? { ready: true } : readiness(m);
        const by = d && !DONE[mkey(m)] ? doneBy(m) : null, gone = by && by.k === 'pull';
        const status = d ? '<span class="chip ok">' + (gone ? 'Closed ' : 'Done ') + fmtDate(doneDate(m)) + '</span>' + (by ? '<span class="small muted">' + (gone ? 'the plant came out, by your change on the map' : 'by your change on the map') + '</span>' : '') : !rd.ready ? '<span class="chip wait">Waiting</span>' : wait ? (!early && (m.kind === 'move' || m.kind === 'cap') ? '<span class="chip ok">Seat is free</span><span class="small muted">' + esc(wait) + '</span>' : '<span class="chip">' + esc(wait) + '</span>') : '<span class="chip ok">Ready</span>';
        const pod = m.pod ? POD[m.pod] : null;
        return '<div class="mv-item' + (d ? ' done' : '') + '"><button class="tick" aria-pressed="' + d + '" data-act="toggleMoveKey" data-key="' + esc(mkey(m)) + '" aria-label="' + (d ? 'Mark not done' : 'Mark done') + '"><svg viewBox="0 0 16 16"><path d="M3 8.5l3 3 7-7"/></svg></button><div>' + moveLine(m) +
          '<div class="mv-meta">' + status + (!d && !rd.ready ? '<span class="small" style="color:var(--warn)">' + esc(rd.why) + '</span>' : '') + (pod ? '<button class="btn small ghost" data-open="pod" data-pod="' + pod.id + '">Open</button>' : '') + '</div></div></div>';
      }).join('') + '</div>';
    }).join('');
  }
  function renderFixes() {
    $('fixes').innerHTML = P.fixes.map(f => '<button class="fix" data-open="fix" data-id="' + f.id + '"><span><h4>' + esc(f.title) + '</h4><span class="small">' + esc(f.sub) + '</span></span><span class="go" aria-hidden="true">›</span></button>').join('');
  }

  function renderDoctor() {
    $('doctorChips').innerHTML = P.doctor.map(d => '<button data-act="doctor" data-id="' + d.id + '">' + esc(d.label) + '</button>').join('');
  }
  function doctorSheet(id) {
    const d = P.doctor.find(x => x.id === id); if (!d) return;
    const li = x => '<li>' + esc(x) + '</li>', back = backTo(), sign = P.trouble.signs.find(x => x.doc === id);
    let h = '<div><div class="eyebrow">Plant Doctor</div><h2 id="sheetTitle">' + esc(d.title) + '</h2></div>' + backBtn(back);
    h += '<div class="block"><h3>Most likely</h3><ul>' + d.likely.map(li).join('') + '</ul></div>';
    h += '<div class="block"><h3>What to do</h3><ul>' + d.todo.map(li).join('') + '</ul></div>';
    if (d.note) h += '<p class="small" style="margin:0">' + esc(d.note) + '</p>';
    const fx = d.fix && P.fixes.find(x => x.id === d.fix);
    if (fx) h += '<div class="btnrow"><button class="btn small" data-open="fix" data-id="' + fx.id + '">Your notes: ' + esc(fx.title) + ' ›</button></div>';
    const btns = (d.guide === 'gnats' ? '<button class="btn small primary" data-act="gnGuide">Open the fungus gnat guide</button>' : '') + (!back && (sign || id === 'gnats' || id === 'rot') ? '<button class="btn small" data-act="trNew"' + chAttrs(sign ? { sy: sign.id } : id === 'rot' ? { rt: 'bad' } : { gn: 'y' }) + '>Log it on a plant</button>' : '');
    if (btns) h += '<div class="btnrow">' + btns + '</div>';
    h += mailSpot('doctor', id);
    h += '<div class="block"><h3>Something else?</h3><div class="dchips">' + P.doctor.filter(x => x.id !== id).map(x => '<button data-act="doctor" data-id="' + x.id + '">' + esc(x.label) + '</button>').join('') + '</div></div>';
    if (d.src && d.src.length) h += '<p class="src">Sources: ' + d.src.map(x => '<a href="' + esc(x[1]) + '" target="_blank" rel="noopener">' + esc(x[0]) + '</a>').join(' · ') + '</p>';
    showSheet(h, { kind: 'doctor', id, back });
  }
  /* ----- Plant trouble (Dec 22, 2026) -----
     A log of plants that struggle or die, kept from the seat: what was seen, the roots, gnats, the date, photos. The
     app asks again in a few days, lists what to look at next (src/trouble.js has the words and the sources) and
     counts what repeats: the same plant, the same seat, below a tomato, gnats seen. It counts and never names a cause,
     and it never touches the map; a lost plant only gets an offer to pull it, through Change this pod.
     Kept as pb:trouble, { v: 1, log, gnat }, and in backups. Its photos are ordinary journal photos, filed under the
     plant in the photo database; an entry lists their time stamps (ph), which survive a restore when their ids don't. */
  const TB = P.trouble, GN = TB.gnat;
  const TR = { log: [], gnat: {}, all: [], draft: null };
  const isoDay = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const ago = iso => dayNum(todayISO()) - dayNum(iso);
  const agoWords = iso => { const n = ago(iso); return n <= 0 ? 'today' : n === 1 ? 'yesterday' : n + ' days ago'; };
  const dayYear = iso => fmtDate(iso) + (iso.slice(0, 4) === todayISO().slice(0, 4) ? '' : ', ' + iso.slice(0, 4));   // the log runs for years
  const cap1 = s => s.replace(/^./, c => c.toUpperCase());
  const TR_ST = { sick: ['Struggling', 'wait'], lost: ['Lost', 'due'], ok: ['Recovered', 'ok'] };
  const TR_LOOK = { better: ['Better', 7], same: ['The same', 3], worse: ['Worse', 3] };   // how it is now, and the days until the next look
  function loadTrouble() {
    const o = store.get('trouble', null) || {}, arr = x => Array.isArray(x) ? x : [];
    TR.log = arr(o.log).filter(c => c && c.id && c.p && /^\d{4}-\d\d-\d\d$/.test(c.d || '')).map(c => Object.assign(c, { st: TR_ST[c.st] ? c.st : 'sick', sy: arr(c.sy), ar: arr(c.ar), ph: arr(c.ph), looks: arr(c.looks) }));
    TR.gnat = o.gnat && typeof o.gnat === 'object' ? o.gnat : {};
    trCount();
  }
  function saveTrouble() {
    if (TR.log.length || Object.keys(TR.gnat).length) store.set('trouble', { v: 1, log: TR.log, gnat: TR.gnat }); else { store.raw('trouble', null); touched(); }
    trCount();
  }
  /* The same plant means the same species, so a Mascotte bean counts with the Green Beans. */
  function kinOf(pid) { const pl = P.plants[pid], l = pl && pl.status !== 'micro' ? String(pl.latin || '').split(/\s+/).slice(0, 2).join(' ') : ''; return l || pid; }
  /* Everything that counts: the log, plus the losses the book already had on record, unless the log has the same one. */
  const trEnd = c => c.end || c.d;
  function trCount() {
    const twin = r => TR.log.some(c => kinOf(c.p) === kinOf(r.p) && c.at === r.at && [c.d, trEnd(c)].some(d => Math.abs(dayNum(d) - dayNum(r.d)) <= 7));
    TR.all = TB.record.filter(r => P.plants[r.p] && !twin(r)).concat(TR.log).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
  }
  loadTrouble();
  const trById = id => TR.all.find(c => c.id === id) || null;
  const trName = c => c.label || (P.plants[c.p] || {}).name || 'A plant';
  const trWhere = c => parse(c.at) ? seatName(c.at, true) : c.at === 'dome' ? 'the dome or Nursery' : '';
  const trOpenLog = () => TR.log.filter(c => c.st === 'sick');
  /* An entry about a seedling he has given up since: the map's own pod was started again, and the entry isn't about the new one. */
  const trOld = c => { const pod = POD[c.pod], x = pod && swWas(pod, c.d); return !!x && x.st === 'gone'; };
  const trOfPod = podId => TR.log.find(c => c.st === 'sick' && c.pod && c.pod === podId && !trOld(c)) || null;
  const trDue = c => c.st === 'sick' && !!c.look && c.look <= todayISO();
  const trKin = pid => TR.all.filter(c => kinOf(c.p) === kinOf(pid));
  const trLostAt = (slot, pid) => TR.all.filter(c => c.st === 'lost' && c.at === slot && (!pid || kinOf(c.p) === kinOf(pid)));
  const signWord = id => (TB.signs.find(s => s.id === id) || { label: '' }).label;
  const trSrc = keys => (keys || []).map(k => Array.isArray(k) ? k : TB.src[k]).filter(Boolean).map(s => '<a href="' + esc(s[1]) + '" target="_blank" rel="noopener">' + esc(s[0]) + '</a>').join(' · ');
  const srcLine = keys => { const s = trSrc(keys); return s ? '<p class="src">Source: ' + s + '</p>' : ''; };

  /* ----- What repeats: counts, with what they're out of ----- */
  const share = (k, n) => k === n ? (n === 1 ? 'The one' : n === 2 ? 'Both' : 'All ' + n) : k + ' of ' + n;
  function trStats(cs) {
    const inn = k => cs.filter(c => (c.ar || []).includes(k)).length, seats = {}, signs = {};
    cs.forEach(c => { if (parse(c.at)) seats[c.at] = (seats[c.at] || 0) + 1; (c.sy || []).forEach(s => { signs[s] = (signs[s] || 0) + 1; }); });
    const st = k => cs.filter(c => c.st === k).length;
    return { n: cs.length, lost: st('lost'), sick: st('sick'), ok: st('ok'), seated: cs.filter(c => parse(c.at)).length, seats, signs, said: cs.filter(c => (c.sy || []).length).length,
      tom: cs.filter(c => parse(c.at) && (c.ar || []).includes('tom')).length, mist: inn('mist'), pp: inn('pp'), fresh: inn('new'),
      rt: cs.filter(c => c.rt).length, bad: cs.filter(c => c.rt === 'bad').length, gn: cs.filter(c => c.gn).length, gy: cs.filter(c => c.gn === 'y').length };
  }
  /* The other side of the count: plants that sit below a tomato today and have no trouble logged. */
  const fineBelow = () => P.pods.filter(p => { const c = cur(p); return parse(c) && !isTomato(p.p) && tomatoAbove(c) && !trOfPod(p.id); }).length;
  const tally3 = s => { const l = [[s.lost, 'lost'], [s.sick, 'struggling'], [s.ok, 'recovered']].filter(x => x[0]); return l.length === 1 ? (s.n === 1 ? '' : s.n === 2 ? 'both ' : 'all ') + l[0][1] : listWords(l.map(x => x.join(' '))); };
  function trGroups(cs, key) { const m = new Map(); cs.forEach(c => { const k = key(c); if (k) { if (!m.has(k)) m.set(k, []); m.get(k).push(c); } }); return [...m.values()].filter(g => g.length > 1).sort((a, b) => b.length - a.length); }
  const kinNames = cs => [...new Set(cs.map(c => (P.plants[c.p] || {}).name || trName(c)))], kinName = cs => listWords(kinNames(cs));
  const kinSay = cs => kinName(cs) + (kinNames(cs).length > 1 ? ' (one species)' : ''), times = n => n === 2 ? 'twice' : n + ' times';
  /* Before a count on one plant's page: which other plants of its species are in it. */
  function kinLead(pid, cs) { const o = cs.filter(c => c.p !== pid); return !o.length ? '' : (o.length < cs.length ? 'with ' : '') + kinName(o) + ', the same species: '; }
  /* What a group of entries has in common, in plain lines. Only what was looked at counts. */
  function trLines(cs, oneSeat) {
    const s = trStats(cs), out = [];
    if (s.seated > 1 && s.tom) { const f = fineBelow(); out.push(share(s.tom, s.seated) + ' sat below a tomato.' + (f ? ' ' + plural(f, 'other plant sits', 'other plants sit') + ' below one today with no trouble logged.' : '')); }
    if (s.rt) out.push((s.rt === 1 ? 'You saw the roots on one, and ' + (s.bad ? 'they were rotting.' : 'they looked healthy.') : s.bad ? share(s.bad, s.rt) + (s.rt < s.n ? ' whose roots you saw had rot.' : ' had rotten roots.') : 'The roots looked healthy on ' + (s.rt === 2 ? 'both' : 'all ' + s.rt) + ' you checked.') + (s.rt < s.n ? ' Not seen on the other ' + (s.n - s.rt === 1 ? 'one' : s.n - s.rt) + '.' : ''));
    if (s.gn) out.push((s.gn === 1 ? 'You checked one for gnats, and ' + (s.gy ? 'they were there.' : 'there were none.') : s.gy ? share(s.gy, s.gn) + ' you checked had gnats.' : 'No gnats on the ' + s.gn + ' you checked.') + (s.gn < s.n ? ' Not checked on the other ' + (s.n - s.gn === 1 ? 'one' : s.n - s.gn) + '.' : ''));
    Object.keys(s.signs).filter(k => s.signs[k] > 1).sort((a, b) => s.signs[b] - s.signs[a]).slice(0, 3).forEach(k => out.push(signWord(k) + ': ' + s.signs[k] + ' of ' + s.said + '.'));
    if (s.mist > 1) out.push(share(s.mist, s.n) + ' hung in the humidifier’s mist.');
    if (s.pp > 1) out.push(share(s.pp, s.n) + ' were in printed pods.');
    if (s.fresh > 1) out.push(share(s.fresh, s.n) + ' had been moved or planted that week.');
    if (!oneSeat) Object.keys(s.seats).filter(k => s.seats[k] > 1).forEach(k => out.push(cap1(seatName(k, true)) + ': ' + times(s.seats[k]) + '.'));
    return out;
  }
  /* What the counts can't say yet, and the look that would settle it. */
  function trTell(cs) {
    const s = trStats(cs), out = [];
    if (s.seated > 1 && s.tom === s.seated) out.push('Every one sat below a tomato. One that doesn’t would help show whether the tomato matters.');
    else if (s.tom && s.tom < s.seated) out.push('Not every one sat below a tomato, so a tomato overhead can’t explain them all.');
    if (s.rt < s.n) out.push('Look at the next one’s roots every week, before it wilts. Healthy roots on a plant that’s failing would rule out a lot.');
    if (s.gn < s.n) out.push('Put a potato slice on the next one’s wool in its first weeks. A day or two later you’ll know whether gnat larvae are there.');
    if (!cs.some(c => (c.ph || []).length)) out.push('Take a photo of the leaves and one of the roots, so the next one can be compared with it.');
    return out;
  }
  function trRow(c) {
    const pl = P.plants[c.p] || {}, st = TR_ST[c.st] || TR_ST.sick, due = trDue(c);
    const sub = [trWhere(c), c.st === 'sick' ? 'since ' + dayYear(c.d) : dayYear(trEnd(c))].filter(Boolean).join(' · ');
    return '<button class="prow tr-row" data-act="trOpen" data-id="' + esc(c.id) + '"><span class="gwrap">' + (P.plants[c.p] ? plantPic(c.p) : glyph(pl.glyph)) + '</span><span style="min-width:0"><span class="nm">' + esc(trName(c)) + '</span><span class="wh" style="display:block">' + esc(sub) + '</span></span><span class="rt"><span class="chip ' + st[1] + '">' + st[0] + '</span>' + (due ? '<span class="days">look again</span>' : '') + '</span></button>';
  }
  /* The overview on the Care tab: four counts over the whole log. */
  function trOverview() {
    const cs = TR.all, s = trStats(cs), rows = [];
    const plants = trGroups(cs, c => kinOf(c.p)), seats = trGroups(cs, c => parse(c.at) ? c.at : '');
    rows.push(['The same plant', plants.length ? plants.map(g => '<button class="linkish" data-act="trKin" data-pid="' + esc(g[0].p) + '">' + esc(kinName(g)) + '</button> <span>' + (kinNames(g).length > 1 ? '(one species) ' : '') + times(g.length) + ', ' + esc(tally3(trStats(g))) + '</span>').join('<br>') : 'None twice so far.']);
    rows.push(['The same seat', seats.length ? seats.map(g => '<button class="linkish" data-act="trSeat" data-slot="' + g[0].at + '">' + esc(cap1(seatName(g[0].at, true))) + '</button> <span>' + times(g.length) + '</span>').join('<br>') : 'None twice so far.']);
    const val = (v, sub) => esc(v) + (sub ? '<small>' + esc(sub) + '</small>' : ''), f = fineBelow();
    if (s.seated) rows.push(['Below a tomato', val(s.tom + ' of ' + s.seated, f ? plural(f, 'other plant sits', 'other plants sit') + ' below one today with no trouble logged.' : '')]);
    rows.push(['Gnats seen', s.gn ? val(s.gy + ' of ' + s.gn + ' you checked', s.gn < s.n ? 'Not checked on ' + (s.n - s.gn === 1 ? 'one' : 'the other ' + (s.n - s.gn)) + '.' : '') : 'Not checked on any of them yet.']);
    rows.push(['Rotten roots', s.rt ? val(s.bad + ' of ' + s.rt + ' you saw', s.rt < s.n ? 'Not seen on ' + (s.n - s.rt === 1 ? 'one' : 'the other ' + (s.n - s.rt)) + '.' : '') : 'Not seen on any of them yet.']);
    return '<div class="card tr-rep"><h4>What repeats</h4><dl>' + rows.map(([k, v]) => '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>').join('') + '</dl><p class="small muted">' + esc(TB.note) + '</p></div>';
  }
  function renderTrouble() {
    const el = $('trouble'); if (!el) return;
    const open = trOpenLog().sort((a, b) => (a.look || '9') < (b.look || '9') ? -1 : 1), past = TR.all.filter(c => c.st !== 'sick').reverse();
    $('troubleCount').textContent = open.length ? open.length + ' being watched' : '';
    let h = '<div class="card"><p class="small" style="margin:0">' + esc(TB.intro) + '</p><div class="btnrow" style="margin-top:10px"><button class="btn small primary" data-act="trNew">Log a plant</button><button class="btn small" data-act="gnGuide">Fungus gnat guide</button></div></div>';
    if (open.length) h += open.map(trRow).join('');
    if (TR.all.length) h += trOverview();
    if (past.length) h += '<details class="rules"><summary>Lost and recovered (' + past.length + ')</summary><div class="stack" style="margin-top:10px">' + past.map(trRow).join('') + '</div></details>';
    el.innerHTML = h;
  }

  /* ----- What to look at next: the checks in src/trouble.js that fit this entry, the most telling first ----- */
  function trChecks(c) {
    const K = TB.checks, pl = P.plants[c.p] || {}, gb = pl.gb || {}, sy = c.sy || [], ar = c.ar || [], out = [];
    const add = (id, x) => { if (K[id] && !out.some(y => y.id === id)) out.push(Object.assign({ id }, K[id], x || {})); };
    const s = parse(c.at), lost = c.st === 'lost', fresh = !lost || ago(trEnd(c)) <= 3, is = (...a) => a.some(x => sy.includes(x)), nm = pl.name || trName(c);
    if (c.st === 'ok' || c.rec) return out;
    if (lost && ago(trEnd(c)) <= 14) add('clear');
    if (!c.rt && fresh) add('roots', lost ? { t: 'Look at the roots before you throw it out', ask: 'rt' } : { ask: 'rt' });
    if (c.rt === 'bad' && !lost) add('rot');
    if (c.stage === 'sprout' && is('stem', 'shrivel', 'wilt')) add('damp');
    const gv = givesOf(c.p), fin = TB.finished[c.p];
    if (c.stage === 'fruit' && gv && (gv.k === 'while' || gv.k === 'once')) add('finished', fin ? { s: fin[0], src: [fin[1]] } : { s: gv.note + ' One that fades after its crop may be done, and that isn’t a loss.', src: (pl.src || []).slice(0, 1) });
    if (is('bugs')) add('bugs');
    if (c.gn === 'y') { const g = gnatPlan(); add('gnatplan', Object.assign({ guide: true, say: g.r.length && !g.stale ? gnatSay(g) : '' }, lost ? { t: 'Clear the gnats before the next one goes in' } : c.rt ? { t: 'Start on the gnats' } : {})); }
    else if (!c.gn && fresh) add('gnatlook', { ask: 'gn', guide: true });
    if (ar.includes('tom')) add('tomato');
    if (s) { const same = TR.all.filter(x => x.id !== c.id && x.at === c.at); if (same.length) add('seat', { s: 'Also here: ' + listWords(same.map(x => trName(x) + ', ' + TR_ST[x.st][0].toLowerCase() + ' ' + dayYear(trEnd(x)))) + '. ' + K.seat.s }); }
    if (is('yellow', 'crisp') && s) { const last = CARE[s.t === 'F' ? 'refresh-fruit' : 'refresh-salad']; add('tank', { s: (last ? 'The last one you logged for this tower was ' + dayYear(last) + ', ' + agoWords(last) + '. ' : 'None is logged for this tower yet. ') + K.tank.s, doc: is('yellow') ? 'yellow' : 'tips' }); }
    if (s && s.t === 'F' && beany(c.p) && P.pods.some(p => p.p === 'strawberry' && (parse(cur(p)) || {}).t === 'F')) add('salt');
    if (is('wilt') && c.rt !== 'bad' && !lost) add('wilt');
    if (s && gb.zone && !(/vine/i.test(gb.size || '') && s.t === 'F' && s.c === 'C' && s.r >= 9)) {
      const d = ZRANK[zoneOf(c.at)] - ZRANK[gb.zone];
      if (d < 0) add('light', { s: ZONE[zoneOf(c.at)] + ' in this seat, and ' + (pl.notGardyn ? 'its page lists ' : 'Gardyn lists ') + gb.zone + ' light for ' + nm + '. ' + (d === -1 ? K.light.s : 'That’s two zones down.'), src: pl.notGardyn ? [] : K.light.src });
    }
    const lo = /(\d+)/.exec(gb.temp || ''), mo = +todayISO().slice(5, 7);
    if (lo && +lo[1] >= 70 && (mo >= 11 || mo <= 4)) { const w = TB.coldWhy[c.p]; add('cold', { s: (pl.notGardyn ? 'Its page lists ' : 'Gardyn lists ') + gb.temp + ' for ' + nm + '. ' + (w ? w[0] + ' ' : '') + 'Read it at the plant, not across the room.', src: (pl.src || []).slice(0, 1).concat(w ? [w[1]] : []) }); }
    if (is('fuzz')) add('fuzz');
    return out;
  }
  function trCheckHTML(k, c) {
    const seg = (f, opts) => '<div class="dchips" role="group" aria-label="' + esc(k.t) + '">' + opts.map(([v, l]) => '<button data-act="trSet" data-id="' + esc(c.id) + '" data-k="' + f + '" data-v="' + v + '">' + l + '</button>').join('') + '</div>';
    const doc = k.doc && P.doctor.find(d => d.id === k.doc), fx = k.fix && P.fixes.find(f => f.id === k.fix);
    const go = [k.guide ? '<button class="linkish" data-act="gnGuide">The fungus gnat guide</button>' : '', doc ? '<button class="linkish" data-act="doctor" data-id="' + doc.id + '">Plant Doctor: ' + esc(doc.label.toLowerCase()) + '</button>' : '', fx ? '<button class="linkish" data-open="fix" data-id="' + fx.id + '">Your notes: ' + esc(fx.title.toLowerCase()) + '</button>' : ''].filter(Boolean).join(' · ');
    return '<div class="card tr-ck"><h4>' + esc(k.t) + '</h4><p class="small">' + esc(k.s) + (k.say ? ' <b>' + esc(k.say) + '</b>' : '') + '</p>' + (k.ask === 'rt' ? seg('rt', TR_ROOTS) : k.ask === 'gn' ? seg('gn', TR_GNATS) : '') + (go || (k.src && k.src.length) ? '<p class="src">' + [go, k.src && k.src.length ? 'Source: ' + trSrc(k.src) : ''].filter(Boolean).join('<br>') + '</p>' : '') + '</div>';
  }
  const TR_ROOTS = [['ok', 'White and firm'], ['bad', 'Brown or slimy']], TR_GNATS = [['y', 'Seen'], ['n', 'None']];

  /* ----- The sheets: the form, an entry, and a group of entries ----- */
  const trHead = (pid, eyebrow, title, sub) => '<div class="ph"><div class="gwrap">' + (P.plants[pid] ? plantGlyph(P.plants[pid]) : glyph('leaf')) + '</div><div><div class="eyebrow">' + esc(eyebrow) + '</div><h2 id="sheetTitle">' + esc(title) + '</h2>' + (sub ? '<div class="small">' + esc(sub) + '</div>' : '') + '</div></div>';
  function troubleSheet(S) { if (S.step === 'form') trFormSheet(S); else if (S.step === 'case') trCaseSheet(S); else trGroupSheet(S); }
  function trGo(S) { S.kind = 'trouble'; troubleSheet(S); $('sheet').scrollTop = 0; const t = $('sheetTitle'); if (t) { t.setAttribute('tabindex', '-1'); try { t.focus({ preventScroll: true }); } catch (e) {} } }
  function trChanged() { renderToday(); renderTower(); if (!$('view-care').hidden) renderCare(); }
  /* Sheets opened from an entry (the Plant Doctor, a fix, the gnat guide) lead back to it. */
  const backTo = () => !SHEET ? null : SHEET.kind === 'trouble' && SHEET.step !== 'form' ? Object.assign({}, SHEET, { top: $('sheet').scrollTop }) : SHEET.back && SHEET.back.kind === 'trouble' ? SHEET.back : null;
  const backBtn = b => b ? '<div class="btnrow"><button class="btn small ghost" data-act="trBack">‹ Back to ' + esc(b.step === 'case' && trById(b.id) ? trName(trById(b.id)) : 'Plant trouble') + '</button></div>' : '';
  function trBack() { const b = SHEET && SHEET.back; if (!b) { hideSheet(); return; } troubleSheet(b); $('sheet').scrollTop = b.top || 0; }

  /* What the map already knows about a seat on a day: a tomato above, a printed pod, just moved or planted. */
  function trAround(S) {
    const out = [], s = parse(S.at), m = S.pod && MINE.last[S.pod], d = S.st === 'sick' ? S.d : S.end;
    if (s && tomatoAbove(S.at)) out.push('tom');
    if (s && PODS.seats[S.at] && PODS.seats[S.at].since <= d) out.push('pp');
    if (m && (m.k === 'plant' || m.k === 'move') && Math.abs(dayNum(d) - dayNum(m.d)) <= 7) out.push('new');
    return out;
  }
  function trPodSeat(pod) { const c = cur(pod); return parse(c) ? c : c === 'out' ? (parse((MINE.last[pod.id] || {}).from) ? MINE.last[pod.id].from : '') : 'dome'; }
  /* A new entry, or one to edit. A form closed by accident keeps its answers until it's saved or canceled. */
  function trForm(pre) {
    const key = pre.id ? 'edit:' + pre.id : ['pod', 'at', 'p', 'sy', 'rt', 'gn', 'st'].map(k => pre[k] || '').join('|');
    if (!pre.id && TR.draft && TR.draft.key === key) { trGo(TR.draft); return; }
    trDrop();
    const t = todayISO(), c = pre.id ? TR.log.find(x => x.id === pre.id) : null;
    let pod = pre.pod ? POD[pre.pod] : null, S;
    if (!pod && pre.at) { const m = MINE.last[pre.at]; if (m && m.k === 'pull' && m.from === pre.at) pod = POD[m.pod]; }   // the plant just pulled from here
    if (!pod && pre.p) { const ps = P.pods.filter(x => x.p === pre.p && cur(x) !== 'out' && !unsown(x)); if (ps.length === 1) pod = ps[0]; }
    if (c) S = { id: c.id, p: c.p, pod: c.pod || '', label: c.label, at: c.at || '', d: c.d, end: trEnd(c), st: c.st, stage: c.stage || '', sy: (c.sy || []).slice(), rt: c.rt || '', gn: c.gn || '', ar: (c.ar || []).slice(), arSet: true, note: c.note || '' };
    else S = { id: '', p: pod ? pod.p : pre.p || '', pod: pod ? pod.id : '', label: pod ? pod.label : pre.p ? P.plants[pre.p].name : '', at: pre.at || (pod ? trPodSeat(pod) : ''), d: t, end: t, st: pre.st || 'sick', stage: '', sy: pre.sy ? [pre.sy] : [], rt: pre.rt || '', gn: pre.gn || '', arSet: false, note: '' };
    Object.assign(S, { step: 'form', key, shots: [], pick: !c && !pre.pod });
    if (!c) S.ar = trAround(S);
    TR.draft = S; trGo(S);
  }
  /* On the map and still to sow, with none of its kind started: there's nothing yet that could be struggling. */
  const unsown = p => cur(p) === 'sow' && !swDome().some(x => swPid(x) === p.p);
  function trDrop() { if (TR.draft) TR.draft.shots.forEach(x => { try { URL.revokeObjectURL(x.url); } catch (e) {} }); TR.draft = null; }
  function trWhoOpts(S) {
    const opt = (v, l, on) => '<option value="' + esc(v) + '"' + (on ? ' selected' : '') + '>' + esc(l) + '</option>';
    const pods = P.pods.filter(p => p.id === S.pod || (cur(p) === 'out' ? p.id in MINE.seat : !unsown(p))).sort((a, b) => a.label.localeCompare(b.label, 'en', { numeric: true }));
    const rest = Object.keys(P.plants).filter(id => P.plants[id].status !== 'micro').sort((a, b) => P.plants[a].name.localeCompare(P.plants[b].name));
    return '<option value="">Choose…</option><optgroup label="Your pods">' + pods.map(p => opt('pod:' + p.id, p.label + ' · ' + (cur(p) === 'out' ? 'pulled' + (MINE.last[p.id] ? ' ' + fmtDate(MINE.last[p.id].d) : '') : seatWords(cur(p))), S.pod === p.id)).join('') + '</optgroup><optgroup label="Any plant in the book">' + rest.map(id => opt('pid:' + id, P.plants[id].name, !S.pod && S.p === id)).join('') + '</optgroup>';
  }
  function trSeatOpts(S) {
    const opt = (v, l) => '<option value="' + v + '"' + (S.at === v ? ' selected' : '') + '>' + esc(l) + '</option>';
    return opt('', 'Not sure') + opt('dome', 'The dome or Nursery') + ['S', 'F'].map(t => { let o = ''; for (let r = 1; r <= 10; r++) for (const c of ['L', 'C', 'R']) o += opt(t + r + c, cap1(seatName(t + r + c, true))); return '<optgroup label="' + esc(P.towers[t].name) + '">' + o + '</optgroup>'; }).join('');
  }
  function trFormSheet(S) {
    const t = todayISO(), y = addDays(t, -1), lost = S.st === 'lost', dk = S.st === 'sick' ? 'd' : 'end', nm = S.label || (P.plants[S.p] || {}).name || '', wh = trWhere(S);
    const chips = (k, opts, many) => opts.map(([v, l]) => '<button data-act="trChip" data-k="' + k + '" data-v="' + v + '" aria-pressed="' + (many ? S[k].includes(v) : S[k] === v) + '">' + esc(l) + '</button>').join('');
    const q = (label, k, opts, many, hint) => '<div class="ln-q"><span>' + esc(label) + (hint ? ' <i>' + esc(hint) + '</i>' : '') + '</span><div class="dchips" role="group" aria-label="' + esc(label) + '">' + chips(k, opts, many) + '</div></div>';
    let h = trHead(S.p, 'Plant trouble', S.id ? 'Edit the entry' : nm ? nm : 'Log a plant', nm ? (S.id ? nm + (wh ? ' · ' + wh : '') : wh ? cap1(wh) : '') : 'One that’s struggling, or one you’ve lost.');
    h += '<div class="land tr-form">';
    if (S.pick) h += '<label class="mu-note" for="trWho"><span>Which plant?</span><select id="trWho">' + trWhoOpts(S) + '</select></label><label class="mu-note" for="trAt"><span>Where is it, or where was it?</span><select id="trAt">' + trSeatOpts(S) + '</select></label>';
    else h += '<p class="small" style="margin:0"><button class="linkish" data-act="trPickOther">Another plant, or another seat</button></p>';
    h += q('How is it?', 'st', [['sick', 'Struggling'], ['lost', 'Lost']].concat(S.id ? [['ok', 'Recovered']] : []));
    h += '<div class="ln-q"><span>' + (lost ? 'When did you lose it?' : S.st === 'ok' ? 'When did it come back?' : 'When did you notice?') + ' <i>About is fine.</i></span><div class="tr-day"><input id="trDay" type="date" max="' + t + '" value="' + esc(S[dk]) + '" aria-label="The day"><div class="dchips"><button data-act="trChip" data-k="' + dk + '" data-v="' + t + '" aria-pressed="' + (S[dk] === t) + '">Today</button><button data-act="trChip" data-k="' + dk + '" data-v="' + y + '" aria-pressed="' + (S[dk] === y) + '">Yesterday</button></div></div></div>';
    h += q(lost ? 'What did you see?' : 'What do you see?', 'sy', TB.signs.map(x => [x.id, x.label]), true, 'Tap all that fit.');
    h += q('The roots', 'rt', TR_ROOTS, false, 'Leave it blank if you didn’t look.');
    h += q('Gnats', 'gn', TR_GNATS, false, 'Leave it blank if you didn’t look.');
    h += q('What was around it?', 'ar', TB.around, true, parse(S.at) ? 'The map filled in what it knows.' : '');
    h += q('How far along was it?', 'stage', TB.stages);
    if (!S.id && PH.ok) h += '<div class="ln-q"><span>Photos <i>The leaves, and the roots if you can.</i></span>' + (S.shots.length ? '<div class="photos tr-shots">' + S.shots.map((x, i) => '<span class="ph-t"><img src="' + x.url + '" alt="Photo ' + (i + 1) + '"><button class="linkish" data-act="trShotDel" data-i="' + i + '">Remove</button></span>').join('') + '</div>' : '') + '<div class="btnrow"><label class="btn small">Add a photo<input type="file" accept="image/*" data-trshot hidden></label></div></div>';
    h += '<label class="mu-note" for="trNote"><span>Anything else? <span class="muted">(optional)</span></span><textarea id="trNote" rows="3" maxlength="600" placeholder="Leaves drooped overnight, the wool looked green…">' + esc(S.note) + '</textarea></label>';
    h += '<div class="btnrow"><button class="btn primary" data-act="trSave"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? 'Saving…' : S.id ? 'Save the changes' : 'Save it') + '</button><button class="btn small ghost" data-act="trCancel">Cancel</button></div><p class="small muted mu-foot">Nothing on the map changes. It’s kept on this phone and in your backups.</p></div>';
    showSheet(h, S);
  }
  function trChip(a) {
    const S = SHEET, k = a.dataset.k, v = a.dataset.v; if (!S || S.kind !== 'trouble' || S.step !== 'form') return;
    if (k === 'sy' || k === 'ar') { const i = S[k].indexOf(v); if (i < 0) S[k].push(v); else S[k].splice(i, 1); if (k === 'ar') S.arSet = true; a.setAttribute('aria-pressed', i < 0 ? 'true' : 'false'); return; }
    if (k === 'st' || k === 'd' || k === 'end') { S[k] = v; trReseat(); return; }
    S[k] = S[k] === v ? '' : v;   // a second tap takes an answer back
    a.parentElement.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === S[k] ? 'true' : 'false'));
  }
  function trReseat() { const S = SHEET; if (!S.arSet) S.ar = trAround(S); refreshSheet(); }   // what the map knows, until a tap here says otherwise
  /* A typed date changes one part at a time, so the form isn't drawn again under the keyboard. */
  function trDay(v) {
    const S = SHEET; if (!S || S.kind !== 'trouble' || S.step !== 'form' || !v || v > todayISO()) return;
    S[S.st === 'sick' ? 'd' : 'end'] = v; if (!S.arSet) S.ar = trAround(S);
    const press = (sel, on) => $('sheetIn').querySelectorAll(sel).forEach(b => b.setAttribute('aria-pressed', on(b.dataset.v) ? 'true' : 'false'));
    press('.tr-day button', x => x === v); press('[data-k="ar"]', x => S.ar.includes(x));
  }
  function trWho(v) {
    const S = SHEET; if (!S || S.kind !== 'trouble' || S.step !== 'form') return;
    const pod = /^pod:/.test(v) ? POD[v.slice(4)] : null, pid = /^pid:/.test(v) ? v.slice(4) : '';
    if (pod) Object.assign(S, { p: pod.p, pod: pod.id, label: pod.label, at: trPodSeat(pod) });
    else Object.assign(S, { p: P.plants[pid] ? pid : '', pod: '', label: P.plants[pid] ? P.plants[pid].name : '' });
    trReseat();
  }
  const shotDay = f => { const t = f.lastModified || 0; return t > Date.UTC(2024, 0, 1) && t <= Date.now() ? isoDay(t) : todayISO(); };   // an older photo keeps its own day
  async function trShot(file) {
    const S = SHEET; if (!S || S.kind !== 'trouble' || S.step !== 'form') return;
    toast('Adding the photo…');
    try { const blob = await shrink(file); S.shots.push({ blob, url: URL.createObjectURL(blob), d: shotDay(file) }); toast('Added. It’s saved with the entry.'); if (SHEET === S) refreshSheet(); }
    catch (e) { toast('That photo couldn’t be read.'); }
  }
  async function trSave() {
    const S = SHEET; if (!S || S.kind !== 'trouble' || S.step !== 'form' || S.busy) return;
    const pl = P.plants[S.p], t = todayISO(), day = S.st === 'sick' ? S.d : S.end;
    if (!pl) { S.pick = true; refreshSheet(); toast('Say which plant it is first.'); const w = $('trWho'); if (w) w.focus(); return; }
    if (!day || day > t) { toast('Pick today or an earlier day.'); return; }
    const c = S.id ? TR.log.find(x => x.id === S.id) : { id: chId(), ph: [], looks: [] };
    if (!c) { trDrop(); hideSheet(); return; }
    S.busy = true; refreshSheet();
    Object.assign(c, { p: S.p, pod: S.pod || '', label: S.label || pl.name, at: S.at || '', st: S.st, stage: S.stage, sy: S.sy.slice(), rt: S.rt, gn: S.gn, ar: S.ar.slice(), note: String(S.note || '').trim().slice(0, 600) });
    if (S.st === 'sick') { c.d = day; delete c.end; if (!c.look) c.look = addDays(t, TR_LOOK.same[1]); }
    else { c.d = c.d && c.d < day ? c.d : day; c.end = day; delete c.look; }
    let missed = 0;
    for (const [i, x] of S.shots.entries()) { const ts = Date.now() + i; try { await phAdd(c.p, x.blob, x.d, ts); c.ph.push(ts); } catch (e) { missed++; } }
    if (!S.id) TR.log.push(c);
    saveTrouble(); trDrop(); trChanged();
    trGo({ step: 'case', id: c.id });
    toast(missed ? 'Saved, but ' + plural(missed, 'photo', 'photos') + ' couldn’t be kept.' : S.id ? 'Saved.' : 'Logged. Here’s what to look at next.', missed ? 3500 : 2400);
  }
  async function trAddPhoto(id, file) {
    const c = TR.log.find(x => x.id === id); if (!c) return;
    toast('Saving the photo…');
    try { const blob = await shrink(file), ts = Date.now(); await phAdd(c.p, blob, shotDay(file), ts); c.ph = (c.ph || []).concat([ts]); saveTrouble(); if (SHEET && SHEET.kind === 'trouble' && SHEET.id === id) refreshSheet(); toast('Photo saved with the entry.'); }
    catch (e) { toast('That photo couldn’t be saved.'); }
  }
  /* The phone can close the app while the camera is open. What the form holds (all but its photos) is set aside when
     the app leaves the screen, and the form opens again if the app has to start over within half an hour. */
  function trKeepDraft() {
    const S = SHEET && SHEET.kind === 'trouble' && SHEET.step === 'form' ? SHEET : null;
    if (document.hidden && S && !S.busy) store.raw('trdraft', { at: Date.now(), ph: S.shots.length > 0 || Date.now() - PICKING < 180000, S: Object.assign({}, S, { shots: [] }) }); else store.raw('trdraft', null);
  }
  function trResume() {
    const x = store.get('trdraft', null); if (!x) return;
    store.raw('trdraft', null);
    const S = x.S; if (!S || !(Date.now() - x.at < 1800000) || !Array.isArray(S.sy) || !Array.isArray(S.ar) || (S.id && !TR.log.some(c => c.id === S.id))) return;
    S.shots = []; TR.draft = S; trGo(S); toast('The app had to start over. Your answers are still here' + (x.ph ? '; add the photo again.' : '.'), 3800);
  }
  function trSaw(c) {
    const out = [];
    if ((c.sy || []).length) out.push(cap1(c.sy.map(signWord).filter(Boolean).join(', ').toLowerCase()));
    if (c.rt) out.push(c.rt === 'bad' ? 'Roots brown or slimy' : 'Roots white and firm');
    if (c.gn) out.push(c.gn === 'y' ? 'Gnats seen' : 'No gnats seen');
    if ((c.ar || []).length) out.push(cap1(TB.around.filter(x => c.ar.includes(x[0])).map(x => x[1].toLowerCase()).join(', ')));
    const sg = TB.stages.find(x => x[0] === c.stage); if (sg) out.push('How far along: ' + sg[1].toLowerCase());
    return out;
  }
  function trCaseSheet(S) {
    const c = trById(S.id); if (!c) { hideSheet(); return; }
    const st = TR_ST[c.st] || TR_ST.sick, pod = c.pod && POD[c.pod], kin = trKin(c.p), here = parse(c.at) ? TR.all.filter(x => x.at === c.at && x.id !== c.id) : [], ck = trChecks(c);
    const Z = Object.assign({}, S, { pid: c.p, only: c.ph || [] });
    let h = trHead(c.p, 'Plant trouble', trName(c), [cap1(trWhere(c)), c.st === 'sick' ? 'since ' + dayYear(c.d) : TR_ST[c.st][0].toLowerCase() + ' ' + dayYear(trEnd(c))].filter(Boolean).join(' · '));
    h += '<div class="card tr-sum"><div class="btnrow"><span class="chip ' + st[1] + '">' + st[0] + '</span>' + (c.st === 'sick' && c.look ? '<span class="chip' + (trDue(c) ? ' due' : '') + '">' + (trDue(c) ? 'Look again now' : 'Look again ' + fmtDate(c.look)) + '</span>' : '') + (c.rec ? '<span class="chip">From the book’s notes</span>' : '') + '</div>';
    const saw = trSaw(c); h += saw.length ? '<ul>' + saw.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '<p class="small">No signs noted.</p>';
    if (c.note) h += '<p>' + esc(c.note) + '</p>';
    const hist = [['noticed', c.d]].concat((c.looks || []).filter(l => TR_LOOK[l.v]).map(l => [TR_LOOK[l.v][0].toLowerCase(), l.d]), c.st === 'sick' ? [] : [[TR_ST[c.st][0].toLowerCase(), trEnd(c)]]);
    if (hist.some(x => x[1] !== c.d)) h += '<p class="small muted">' + esc(cap1(hist.map(x => x[0] + ' ' + dayYear(x[1])).join(', ')) + '.') + '</p>';
    h += '</div>';
    if (c.rec) h += '<p class="small" style="margin:0">' + esc(TB.recordNote) + '</p>';
    else {
      h += '<div class="photos" id="photos"></div><div class="btnrow">' + (PH.ok && P.plants[c.p] ? '<label class="btn small">Add a photo<input type="file" accept="image/*" data-trphoto="' + esc(c.id) + '" hidden></label>' : '') + '<button class="btn small ghost" data-act="trEdit" data-id="' + esc(c.id) + '">Edit</button><button class="btn small ghost" data-act="trDel" data-id="' + esc(c.id) + '">Delete</button></div>';
      if (c.st === 'sick') h += '<div class="block"><h3>How is it now?</h3><div class="dchips">' + Object.keys(TR_LOOK).map(k => '<button data-act="trLook" data-id="' + esc(c.id) + '" data-v="' + k + '">' + TR_LOOK[k][0] + '</button>').join('') + '<button data-act="trLook" data-id="' + esc(c.id) + '" data-v="ok">Recovered</button><button data-act="trLook" data-id="' + esc(c.id) + '" data-v="lost">Lost it</button></div>' + (c.look ? landBtn('trLand', ' data-id="' + esc(c.id) + '"', 'trouble:' + c.id, true) : '') + '</div>';
      const sown = c.st === 'lost' && pod ? swWas(pod, c.d) : null;
      if (sown && sown.st !== 'up') {
        if (sown.st === 'dome') h += '<div class="callout"><b>The planner still has it in the dome.</b> ' + esc('Tell the planner it didn’t make it, and it asks you to start another for ' + seatName(pod.plan, true) + '.') + '<div class="btnrow" style="margin-top:8px">' + swGoneBtn(sown) + '</div></div>';
      } else if (c.st === 'lost' && pod && cur(pod) !== 'out') {
        const on = parse(cur(pod));
        h += '<div class="callout"><b>' + (on ? 'It’s still on the map.' : 'The book still has it waiting for a seat.') + '</b> ' + esc(on ? cap1(seatName(cur(pod), true)) + ' keeps showing ' + pod.label + ' until you pull it.' : 'It stays on that list until you take it off.') + '<div class="btnrow" style="margin-top:8px">' + (on ? '<button class="btn small" data-act="chGo"' + chAttrs({ step: 'pull', slot: cur(pod) }) + '>Take it off the map</button>' : '<button class="btn small" data-act="chDo"' + chAttrs({ what: 'pull', pod: pod.id }) + '>Take it off the list</button>') + '</div></div>';
      }
      if (ck.length) h += '<div class="block"><h3>' + (c.st === 'lost' ? 'Before the next one' : 'What to look at next') + '</h3><div class="stack">' + ck.slice(0, 4).map(k => trCheckHTML(k, c)).join('') + '</div>' + (ck.length > 4 ? '<details class="rules"' + (S.more ? ' open' : '') + '><summary data-act="trMore">' + (ck.length - 4 === 1 ? 'One more thing to look at' : (ck.length - 4) + ' more things to look at') + '</summary><div class="stack" style="margin-top:10px">' + ck.slice(4).map(k => trCheckHTML(k, c)).join('') + '</div></details>' : '') + '</div>';
    }
    if (kin.length > 1 || here.length) {
      const lines = kin.length > 1 ? trLines(kin) : [];
      h += '<div class="block"><h3>What repeats</h3><div class="card"><p style="margin:0">' + esc(kin.length > 1 ? kinSay(kin) + ': ' + times(kin.length) + ' so far, ' + tally3(trStats(kin)) + '.' : 'The first ' + trName(c) + ' in the log.') + '</p>' + (lines.length ? '<ul class="tr-lines">' + lines.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') + (kin.length > 1 ? '<div class="btnrow" style="margin-top:8px"><button class="btn small" data-act="trKin" data-pid="' + esc(c.p) + '">See all ' + kin.length + '</button></div>' : '') + (here.length ? '<p class="small">' + esc('In this seat before: ' + listWords(here.map(x => trName(x) + ' (' + TR_ST[x.st][0].toLowerCase() + ' ' + dayYear(trEnd(x)) + ')')) + '.') + '</p>' : '') + '<p class="small muted">' + esc(TB.note) + '</p></div></div>';
    }
    if (!c.rec) h += mailSpot('trouble', c.id) + (P.plants[c.p] ? '<div class="btnrow"><button class="btn small ghost" data-open="plant" data-pid="' + esc(c.p) + '">Its page</button></div>' : '');
    showSheet(h, Z); if (!c.rec) paintPhotos(c.p);
  }
  function trGroupSheet(S) {
    const seat = S.slot && parse(S.slot) ? S.slot : '', cs = seat ? TR.all.filter(c => c.at === seat) : trKin(S.key);
    if (!cs.length) { hideSheet(); return; }
    const s = trStats(cs), lines = trLines(cs, !!seat), tell = seat ? [] : trTell(cs);
    let h = trHead(cs[cs.length - 1].p, 'What repeats', seat ? seatTitle(seat) : kinName(cs), (!seat && kinNames(cs).length > 1 ? 'One species: ' : '') + plural(s.n, 'entry', 'entries') + ', ' + tally3(s) + '.');
    if (lines.length) h += '<div class="card"><ul class="tr-lines">' + lines.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul><p class="small muted">' + esc(TB.note) + '</p></div>';
    if (tell.length) h += '<div class="block"><h3>What would tell you more</h3><ul>' + tell.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div>';
    h += '<div class="block"><h3>The entries</h3><div class="stack">' + cs.slice().reverse().map(trRow).join('') + '</div>' + (cs.some(c => c.rec) ? '<p class="small muted">' + esc(TB.recordNote) + '</p>' : '') + '</div>';
    h += '<div class="btnrow"><button class="btn small primary" data-act="trNew"' + (seat ? ' data-slot="' + seat + '"' : ' data-pid="' + esc(S.key) + '"') + '>' + (seat ? 'Log another here' : 'Log another') + '</button>' + (seat ? '' : '<button class="btn small ghost" data-open="plant" data-pid="' + esc(S.key) + '">Its page</button>') + '</div>';
    showSheet(h, S);
  }
  function trLook(id, v) {
    const c = TR.log.find(x => x.id === id); if (!c || c.st !== 'sick') return;
    const t = todayISO(); c.looks = (c.looks || []).filter(l => l.d !== t).concat([{ d: t, v }]);
    if (v === 'lost' || v === 'ok') { c.st = v; c.end = t; delete c.look; } else c.look = addDays(t, TR_LOOK[v][1]);
    saveTrouble(); trChanged(); if (v === 'lost' || v === 'ok') trGo({ step: 'case', id }); else refreshSheet();
    toast(v === 'ok' ? 'Good. It stays in the log as recovered.' : v === 'lost' ? 'Logged as lost.' : 'Noted. The book asks again on ' + fmtDate(c.look) + '.', 2600);
  }
  function trSet(id, k, v) { const c = TR.log.find(x => x.id === id); if (!c || !['rt', 'gn'].includes(k)) return; c[k] = v; saveTrouble(); trChanged(); refreshSheet(); toast('Added to the entry.'); }
  function trDelete(a) {
    if (!a.dataset.armed) { a.dataset.armed = '1'; a.textContent = 'Tap again to delete'; return; }
    TR.log = TR.log.filter(x => x.id !== a.dataset.id); saveTrouble(); trChanged(); hideSheet(); toast('Deleted. Its photos stay in the plant’s journal.', 3000);
  }
  /* Ask Claude about it is a note to Claude (see "Notes to Claude"). This is what goes along: the entry, the others like
     it, and any gnat treatment. The question he starts from is one he can change, and it never asks for a map change. */
  const trQuestion = c => c.st === 'sick' ? 'What should I look at next?' : c.st === 'lost' ? 'What do you make of it, and what should I do before the next one?' : 'What do you make of it?';
  function trFacts(c) {
    const kin = trKin(c.p).filter(x => x.id !== c.id), looks = (c.looks || []).filter(l => TR_LOOK[l.v]), saw = trSaw(c), out = [];
    out.push(trName(c) + (c.pod ? ' (pod ' + c.pod + ')' : '') + (parse(c.at) ? ', ' + trWhere(c) + ' (' + c.at + ')' : trWhere(c) ? ', in ' + trWhere(c) : '') + ': ' + (c.st === 'sick' ? 'struggling since ' + dayYear(c.d) : (c.st === 'lost' ? 'lost ' : 'recovered by ') + dayYear(trEnd(c)) + (c.d < trEnd(c) ? ', after trouble that started ' + dayYear(c.d) : '')) + '.');
    if (saw.length) out.push('What you saw: ' + saw.join('; ') + '.');
    if (looks.length) out.push('When you looked again: ' + looks.map(l => TR_LOOK[l.v][0].toLowerCase() + ' on ' + dayYear(l.d)).join(', ') + '.');
    if (!c.rt || !c.gn) out.push('Not checked: ' + listWords([c.rt ? '' : 'the roots', c.gn ? '' : 'gnats'].filter(Boolean)) + '.');
    if (c.note) out.push('Your words in the entry: ' + c.note.replace(/([^.!?])$/, '$1.'));
    if (kin.length) out.push('Others in the log: ' + kin.map(x => trName(x) + ', ' + [trWhere(x), TR_ST[x.st][0].toLowerCase() + ' ' + dayYear(x.st === 'sick' ? x.d : trEnd(x)), x.rt === 'bad' ? 'rotten roots' : x.rt ? 'healthy roots' : '', x.gn === 'y' ? 'gnats' : '', (x.ar || []).includes('tom') ? 'below a tomato' : ''].filter(Boolean).join(', ')).join('; ') + '.');
    const g = gnatPlan(); if (g.r.length && !g.stale) out.push('Gnat treatment: ' + gnatSay(g));
    return out;
  }
  /* The entry's newest photos, the ones that haven't gone with a note about it yet. */
  async function trPhotos(c, since) {
    if (!PH.ok || !(c.ph || []).length) return [];
    try { return (await phList(c.p)).filter(x => c.ph.includes(x.t) && x.t > since).sort((a, b) => a.t - b.t).slice(-ML.pics).map(x => x.blob); } catch (e) { return []; }
  }
  function trLand(id) { const c = TR.log.find(x => x.id === id); if (c) landOpen({ t: 'Look again at ' + (/(\d|\b[A-Z])$/.test(trName(c)) ? '' : 'the ') + trName(c) + (parse(c.at) ? ' (' + seatName(c.at, true) + ')' : ''), due: c.look, why: 'the day to look again', from: 'trouble:' + c.id }); }
  /* On a plant's page: every entry for its species, and what they share. */
  function troubleBlock(pid) {
    const kin = trKin(pid); if (!kin.length) return '';
    const s = trStats(kin), lines = trLines(kin);
    return '<div class="block"><h3>Trouble so far</h3><div class="card"><p style="margin:0">' + esc(cap1(kinLead(pid, kin)) + plural(s.n, 'entry', 'entries') + ', ' + tally3(s) + '.') + '</p>' + (kin.length > 1 && lines.length ? '<ul class="tr-lines">' + lines.slice(0, 3).map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') + '<div class="btnrow" style="margin-top:8px"><button class="btn small" data-act="trKin" data-pid="' + esc(pid) + '">' + (kin.length > 1 ? 'What they have in common' : 'See it') + '</button><button class="btn small ghost" data-act="trNew" data-pid="' + esc(pid) + '">Log another</button></div></div></div>';
  }
  /* On the seat: the button beside Change this pod, or the entry that's open. */
  function trSeatBtn(pod) { const c = trOfPod(pod.id); return c ? '<button class="btn small" data-act="trOpen" data-id="' + esc(c.id) + '">' + (trDue(c) ? 'Look again now' : 'In the log' + (c.look ? ' · look again ' + fmtDate(c.look) : '')) + '</button>' : unsown(pod) ? '' : '<button class="btn small" data-act="trNew" data-pod="' + esc(pod.id) + '">Struggling or lost?</button>'; }
  function trSeatBlock(slot) {
    const cs = TR.all.filter(c => c.at === slot).reverse();
    return (cs.length ? '<div class="block"><h3>Trouble in this seat</h3><div class="stack">' + cs.map(trRow).join('') + '</div></div>' : '') + '<div class="btnrow"><button class="btn small ghost" data-act="trNew" data-slot="' + slot + '">Log a plant lost here</button><button class="btn small ghost" data-act="copyLink" data-slot="' + slot + '">Copy a link to this seat</button></div>';
  }

  /* ----- The fungus gnat guide, and the gnat campaign it runs -----
     The rounds stay where they always were, pb:camp's gnats: a list of dates, one per round. What the guide adds
     (which treatment, the card counts, the potato looks, earlier runs) is pb:trouble's gnat. */
  function gnatPlan() {
    const r = (Array.isArray(CAMP.gnats) ? CAMP.gnats : []).filter(Boolean), how = GN.how[TR.gnat.how] ? TR.gnat.how : 'bti', G = GN.how[how], t = todayISO();
    const last = r[r.length - 1] || '', done = r.length >= G.rounds, next = !last || done ? '' : addDays(last, G.every), check = done ? addDays(last, 7) : '';
    const stale = !!last && dayNum(t) - dayNum(done ? check : next) > 14;   // set aside: an old run never nags
    return { r, how, G, last, done, next, check, stale, due: !stale && !!next && next <= t, checkDue: !stale && !!check && check <= t && !(TR.gnat.cards || []).some(x => x.d >= check) };
  }
  function gnatSay(g) {
    if (!g.r.length) return 'Not started.';
    if (g.stale) return 'The last round was ' + dayYear(g.last) + ', ' + ago(g.last) + ' days ago.';
    if (g.done) return plural(g.r.length, 'round', 'rounds') + ' of ' + g.G.name + ' done, the last ' + dayYear(g.last) + '. ' + (g.check > todayISO() ? 'Count the card on ' + fmtDate(g.check) + '.' : 'Time to count the card.');
    return 'Round ' + (g.r.length + 1) + ' of ' + g.G.rounds + ' with ' + g.G.name + (g.next < todayISO() ? ' was due ' : g.next === todayISO() ? ' is due today, ' : ' is due ') + fmtDate(g.next) + '.';
  }
  const cardsOf = () => (TR.gnat.cards || []).slice().sort((a, b) => a.d < b.d ? -1 : 1);
  function cardTrend(cs) {
    if (cs.length < 2) return cs.length ? 'One count so far. Next week’s will say more.' : '';
    const a = cs[cs.length - 2].n, b = cs[cs.length - 1].n;
    return b === 0 ? 'None on the last card. Keep a card up another week or two to be sure.' : b < a ? 'Falling, from ' + a + ' to ' + b + '. Keep to the dates.' : 'Not falling yet (' + a + ', then ' + b + '). Keep to the dates, and look for wet uncovered wool, green algae and dead leaves.';
  }
  function gnatCard(c) {
    const g = gnatPlan(), cs = cardsOf();
    const b = !g.r.length || g.stale ? '' : g.done ? '' : '<button class="btn small' + (g.due ? ' primary' : '') + '" data-act="gnRound">Round ' + (g.r.length + 1) + ' done today</button>';
    return '<div class="card"><h4>' + esc(c.title) + '</h4><p class="small">' + esc(c.text) + '</p>' + (g.r.length ? '<p class="small"><b>' + esc(gnatSay(g)) + '</b>' + (cs.length > 1 ? ' ' + esc(cardTrend(cs)) : '') + '</p>' : '') + '<div class="btnrow" style="margin-top:8px">' + b + '<button class="btn small' + (b ? '' : ' primary') + '" data-act="gnGuide">' + (!g.r.length ? 'Open the guide' : g.stale ? 'Start again' : 'Open the guide') + '</button></div></div>';
  }
  /* Every dated step of a run. Rounds take their real dates once done, and later ones move with them. */
  function gnatSteps(g) {
    const on = g.r.length && !g.stale, base = on ? g.r[0] : todayISO(), out = [], N = Math.max(g.G.rounds, on ? g.r.length : 0);
    let d = base;
    for (let i = 0; i < N; i++) { const did = on && g.r[i]; d = did ? g.r[i] : i ? addDays(d, g.G.every) : base; out.push({ k: 'round', i, d, did: !!did, now: on ? i === g.r.length : i === 0, t: 'Round ' + (i + 1) + (i ? '' : ': ' + g.G.act.replace(/^./, c => c.toLowerCase())), s: i ? '' : GN.setup[0] }); }
    const end = d, S = GN.steps, cards = cardsOf(), pots = TR.gnat.pot || [];
    const hit = (list, day, span) => on && list.find(x => x.d >= addDays(day, -1) && x.d <= addDays(day, span));
    const p = hit(pots, addDays(base, 1), 4); out.push({ k: 'potato', d: addDays(base, 1), to: addDays(base, 2), did: !!p, t: S.potato[0], s: S.potato[1] });
    [7, 14, 21].forEach(n => { const day = addDays(base, n), x = hit(cards, day, 5); out.push({ k: 'card', d: day, did: !!x, t: S.card[0] + (x ? ': ' + x.n : ''), s: n === 7 ? S.card[1] : '' }); });
    const fin = addDays(base, 28) > addDays(end, 7) ? addDays(base, 28) : addDays(end, 7), z = hit(cards, fin, 30); out.push({ k: 'last', d: fin, did: !!z, t: S.last[0], s: S.last[1] });
    const ord = { round: 0, potato: 1, card: 2, last: 3 };
    return out.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : ord[a.k] - ord[b.k]);
  }
  function gnatSheet(fresh) {
    const back = fresh ? backTo() : SHEET && SHEET.kind === 'gnat' ? SHEET.back : null, g = gnatPlan(), on = g.r.length && !g.stale, t = todayISO();
    const block = (title, body) => '<div class="block"><h3>' + title + '</h3>' + body + '</div>', src = keys => '<p class="src">Sources: ' + trSrc([...new Set(keys)]) + '</p>';
    const head = '<div><div class="eyebrow">Care · guide</div><h2 id="sheetTitle">Fungus gnats</h2><p class="small" style="margin:4px 0 0">' + esc(on ? gnatSay(g) : GN.intro) + '</p></div>' + backBtn(back);
    const know = block('Is it gnats?', '<ul>' + GN.know.map(([a, b]) => '<li><b>' + esc(a) + '.</b> ' + esc(b) + '</li>').join('') + '</ul>' + src(GN.introSrc.concat(GN.know.flatMap(x => x[2]))));
    const how = '<div class="card tr-plan"><div class="ln-q"><span>What will you use?</span><div class="dchips" role="group" aria-label="What will you use?">' + Object.keys(GN.how).map(k => '<button data-act="gnHow" data-v="' + k + '" aria-pressed="' + (g.how === k) + '">' + esc(GN.how[k].short) + '</button>').join('') + '</div></div><p class="small">' + esc(g.G.say) + '</p><p class="small">' + esc(g.G.care) + '</p>' + src(g.G.src) + '</div>';
    const old = g.stale ? '<div class="callout"><b>An earlier run is still here.</b> ' + esc(gnatSay(g)) + ' Start fresh, and it’s kept as an earlier run.<div class="btnrow" style="margin-top:8px"><button class="btn small primary" data-act="gnNew">Start a new run</button></div></div>' : '';
    const steps = gnatStepsHTML(g, on, t) + (on && g.done ? '<div class="btnrow"><button class="btn small primary" data-act="gnNew">They’re gone: finish this run</button><button class="btn small" data-act="gnRound">Still catching: another round today</button></div>' : on ? landBtn('gnLand', '', 'gnat:' + g.next) : '');
    const why = '<p class="small">' + esc(GN.cycle[0]) + '</p>' + src(GN.cycle[1].concat(GN.setup[1]));
    const past = TR.gnat.past || [];
    // While a run is on, its dates come first; before one, how to tell and what to use.
    let h = head + (on ? block('The plan', steps) + gnatScore(t) + block('How to do a round', how + why) + know : know + block('The plan', how + old + steps + why) + gnatScore(t));
    h += block('Gnats and a sick plant', '<p class="small">' + esc(GN.blame) + '</p>' + src(GN.blameSrc));
    h += block('Keep them from coming back', '<ul>' + GN.keep.map(x => '<li>' + esc(x[0]) + '</li>').join('') + '</ul>' + src(GN.keep.flatMap(x => x[1])));
    h += '<div class="petnote"><b>For the cat.</b> ' + GN.cat.map(x => esc(x[0])).join(' ') + ' <span class="src">Sources: ' + trSrc([...new Set(GN.cat.flatMap(x => x[1]))]) + '</span></div>';
    if (past.length) h += block('Earlier runs', '<ul>' + past.slice(-4).reverse().map(x => '<li class="small">' + esc(dayYear(x.r[0]) + (x.r.length > 1 ? ' to ' + dayYear(x.r[x.r.length - 1]) : '') + ': ' + plural(x.r.length, 'round', 'rounds') + ' of ' + (GN.how[x.how] || GN.how.bti).name + (x.cards && x.cards.length ? '. On the card: ' + x.cards.map(y => y.n).join(', ') : '') + '.') + '</li>').join('') + '</ul>');
    showSheet(h, { kind: 'gnat', back }); if (fresh) $('sheet').scrollTop = 0;
  }
  function gnatStepsHTML(g, on, t) {
    const base = on ? g.r[0] : t, nth = d => dayNum(d) - dayNum(base) + 1;
    const when = x => on ? fmtDate(x.d) + (x.to && !x.did ? ' or ' + (x.to.slice(5, 7) === x.d.slice(5, 7) ? +x.to.slice(8) : fmtDate(x.to)) : '') : 'Day ' + nth(x.d) + (x.to ? ' or ' + nth(x.to) : '');
    return '<ol class="tr-steps">' + gnatSteps(g).map(x => {
      const late = on && !x.did && x.k === 'round' && x.d < t, last = x.k === 'round' && x.did && x.i === g.r.length - 1;
      const act = !g.stale && x.k === 'round' && x.now && !x.did ? '<button class="btn small' + (!on || x.d <= t ? ' primary' : ' ghost') + '" data-act="gnRound">Done today</button>' : '';
      const fix = last ? '<div class="tr-fix"><label class="last">Done on <input type="date" data-gndate="' + x.i + '" value="' + x.d + '" max="' + t + '"' + (x.i ? ' min="' + g.r[x.i - 1] + '"' : '') + ' aria-label="The day of round ' + (x.i + 1) + '"></label><button class="linkish" data-act="gnUndo">Undo</button></div>' : act && x.s ? '<div class="tr-fix">' + act + '</div>' : '';
      return '<li class="' + (x.did ? 'did' : late ? 'late' : '') + '"><span class="tr-when">' + esc(when(x)) + '</span><span class="tr-what"><b>' + esc(x.t) + '</b>' + (x.s ? '<span class="small">' + esc(x.s) + '</span>' : '') + '</span>' + (x.s ? '' : act) + fix + '</li>';
    }).join('') + '</ol>';
  }
  function gnatScore(t) {
    const cs = cardsOf(), pots = (TR.gnat.pot || []).slice().sort((a, b) => a.d < b.d ? -1 : 1), p = pots[pots.length - 1];
    return '<div class="block"><h3>The score</h3><div class="card tr-plan">' + (cs.length ? '<p style="margin:0"><b>On the card:</b> ' + esc(cs.slice(-6).map(x => x.n + ' on ' + fmtDate(x.d)).join(', ') + '.') + '</p><p class="small">' + esc(cardTrend(cs)) + '</p>' : '<p class="small" style="margin:0">Count the gnats on the sticky card once a week and put up a fresh one. The number says whether the rounds are working.</p>') +
      '<div class="tr-add"><label class="mu-note" for="gnN"><span>On the card today</span><input id="gnN" type="number" min="0" max="999" step="1" inputmode="numeric" value="' + ((cs.find(x => x.d === t) || {}).n ?? '') + '"></label><button class="btn small" data-act="gnCard">Save the count</button></div>' +
      '<div class="ln-q"><span>Under the potato slice <i>' + (p ? esc(cap1(agoWords(p.d)) + ': ' + (GN_POT[p.v] || '').toLowerCase()) : 'Leave it a day or two first.') + '</i></span><div class="dchips" role="group" aria-label="Under the potato slice">' + Object.keys(GN_POT).map(k => '<button data-act="gnPot" data-v="' + k + '" aria-pressed="' + (!!p && p.d === t && p.v === k) + '">' + GN_POT[k] + '</button>').join('') + '</div></div></div></div>';
  }
  const GN_POT = { none: 'No larvae', few: 'One or two', many: 'Three or more' };
  function gnatDid(fn) { fn(); saveTrouble(); renderToday(); if (!$('view-care').hidden) { renderCamps(); renderTrouble(); } refreshSheet(); }
  function gnatAct(act, a) {
    const g = gnatPlan(), t = todayISO(), set = r => { CAMP.gnats = r; store.set('camp', CAMP); };
    if (act === 'gnRound') {
      if (g.stale || g.last === t) { toast(g.stale ? 'Start a new run first.' : 'Today’s round is already logged.'); return; }
      gnatDid(() => { set(g.r.concat([t])); if (!TR.gnat.how) TR.gnat.how = g.how; });
      const n = gnatPlan(); toast(n.done ? 'That’s the last round. Count the card on ' + fmtDate(n.check) + '.' : 'Logged. Round ' + (n.r.length + 1) + ' is due ' + fmtDate(n.next) + '.', 3000);
    } else if (act === 'gnUndo') gnatDid(() => set(g.r.slice(0, -1)));
    else if (act === 'gnHow') gnatDid(() => { TR.gnat.how = a.dataset.v; });
    else if (act === 'gnCard') { const el = $('gnN'), n = parseInt(el && el.value, 10); if (!(n >= 0)) { if (el) el.focus(); return; } gnatDid(() => { TR.gnat.cards = (TR.gnat.cards || []).filter(x => x.d !== t).concat([{ d: t, n: Math.min(999, n) }]); }); toast('Counted.'); }
    else if (act === 'gnPot') gnatDid(() => { const had = (TR.gnat.pot || []).some(x => x.d === t && x.v === a.dataset.v); TR.gnat.pot = (TR.gnat.pot || []).filter(x => x.d !== t).concat(had ? [] : [{ d: t, v: a.dataset.v }]); });
    else if (act === 'gnNew') { gnatDid(() => { if (g.r.length) TR.gnat.past = (TR.gnat.past || []).concat([{ how: g.how, r: g.r, cards: cardsOf() }]); delete TR.gnat.cards; delete TR.gnat.pot; set([]); }); $('sheet').scrollTop = 0; toast(g.stale ? 'Ready for a new run.' : 'Finished. It’s kept under Earlier runs.', 2600); }
    else if (act === 'gnLand') { const n = g.next; landOpen({ t: 'Gnats, round ' + (g.r.length + 1) + ': ' + g.G.act.replace(/^./, c => c.toLowerCase()), due: n, why: 'when it’s due', from: 'gnat:' + n }); }
  }
  function gnatDate(i, v) { const g = gnatPlan(); if (!v || v > todayISO() || i !== g.r.length - 1 || (i && v < g.r[i - 1])) { refreshSheet(); toast('Pick a day after the round before it.'); return; } gnatDid(() => { const r = g.r.slice(); r[i] = v; CAMP.gnats = r; store.set('camp', CAMP); }); }

  /* A line under the Today strip, only when something is due or stuck: a plant to look at again, a gnat round, or a task
     that hasn't gone to The Landing. */
  function renderWatch() {
    const el = $('watchDue'); if (!el) return;
    const t = todayISO(), out = trOpenLog().filter(c => trDue(c) && ago(c.look) <= 14).map(c => '<button data-act="trOpen" data-id="' + esc(c.id) + '"><b>Look again:</b> ' + esc(trName(c)) + (parse(c.at) ? ', ' + esc(seatName(c.at, true)) : '') + '</button>');
    const g = gnatPlan();
    if (g.due) out.push('<button data-act="gnGuide"><b>Gnats:</b> round ' + (g.r.length + 1) + (g.next < t ? ' was due ' + fmtDate(g.next) : ' is due today') + '</button>');
    else if (g.checkDue) out.push('<button data-act="gnGuide"><b>Gnats:</b> time to count the card</button>');
    const ln = landStuck(); if (ln) out.push('<button data-go="care" data-anchor="landSec"><b>The Landing:</b> ' + plural(ln, 'task hasn’t', 'tasks haven’t') + ' gone yet</button>');
    out.push(...swWatch());   // something to sow, or to move up
    el.hidden = !out.length; el.innerHTML = out.join('');
  }

  /* ----- The sowing planner (Dec 23, 2026) -----
     What to start now, so a young plant is ready when an old one is done. Each pod's dates are counted from the day it
     went in: the day he set, the sowing it came from, his own change to the map, or what his dated maps can say, in that
     order. The growing times and their sources are src/sow.js. A date worked out here says "about"; one he logged doesn't.
     Many plants can come due at once, so the starts are spread out: a few every two weeks, one of a pair at a time, the
     most pressing first.
     It never touches the map. Starting something only notes what's in the dome, and moving it up goes through Change this
     pod, like any other planting. Kept as pb:sow, { v: 1, log, pods, pace, plan }, and in backups:
       log    what he started: { id, p (or name and g), d, for (a pod), at (a seat), how, sp (the day it sprouted), st, end,
              pod, cube (one came off the seed box's count), row (the plan's row), is (the map's own pod, when the map had
              it still to sow, or '' when he said it's another one) }. st is dome, up (end is the day, pod what it
              became) or gone (pod only when he took the map's own pod off the list with it).
       pods   what he said about a pod: { p, up (the day) and as (up or sow), s (slow or bolt) and sd (that day), run (the
              days it had given by then, from the sprout), ok (still giving, on this day), nx (the plant he chose to follow
              it), skip (nothing follows it) }. A bed renewed a plant at a time is kept under 'bed:' and its plant.
       pace   how many starts every two weeks.
       plan   the year's plan he's following, if any: { id, off (the starts he skipped) }. */
  const SW = P.sow, SW_EVERY = 14, SW_OK = 28, SW_PACE = [2, 4, 6, 8];
  const SOW = { log: [], pods: {}, pace: 4, plan: null };
  const SW_HOW = [['cube', 'yCube'], ['seed', 'Own seed'], ['runner', 'Runner'], ['cut', 'Cutting'], ['live', 'Live plant']];
  /* How far along a plant is: the words, their chip, and the color on the map. */
  const SW_ST = {
    grow: ['Growing', '', 'k-none'], give: ['Giving', 'ok', 'k-fresh'], near: ['Nearing its end', 'wait', 'k-near'], past: ['Past its usual run', 'due', 'k-due'],
    slow: ['Slowing down', 'due', 'k-due'], bolt: ['Bolting', 'due', 'k-due'], sick: ['Struggling', 'due', 'k-due'], lost: ['Lost', 'due', 'k-due'], ever: ['No end date', 'ok', 'k-fresh'], none: ['No date yet', '', 'k-none']
  };
  const swDay = v => /^\d{4}-\d\d-\d\d$/.test(v || '');
  function loadSow() {
    const o = store.get('sow', null) || {}, obj = x => !!x && typeof x === 'object' && !Array.isArray(x);
    SOW.log = (Array.isArray(o.log) ? o.log : []).filter(x => x && x.id && (x.p || x.name) && swDay(x.d)).map(x => Object.assign(x, { st: ['up', 'gone'].includes(x.st) && swDay(x.end) ? x.st : 'dome' }));
    SOW.pods = {}; if (obj(o.pods)) Object.keys(o.pods).forEach(k => { if (obj(o.pods[k])) SOW.pods[k] = o.pods[k]; });
    SOW.pace = SW_PACE.includes(o.pace) ? o.pace : 4;
    SOW.plan = obj(o.plan) && o.plan.id ? { id: o.plan.id, off: Array.isArray(o.plan.off) ? o.plan.off : [] } : null;
  }
  /* Says so when the phone couldn't keep it, instead of losing it quietly. */
  function saveSow() {
    const o = { v: 1, log: SOW.log, pods: SOW.pods, pace: SOW.pace }; if (SOW.plan) o.plan = SOW.plan;
    if (!SOW.log.length && !Object.keys(SOW.pods).length && SOW.pace === 4 && !SOW.plan) { store.raw('sow', null); touched(); return true; }
    store.set('sow', o); return JSON.stringify(store.get('sow', null)) === JSON.stringify(o);
  }
  loadSow();
  function swSaved(msg, ms) {
    const ok = saveSow(); renderToday(); renderTower(); if (!$('view-care').hidden) renderCare();
    if (!ok) toast('This phone couldn’t keep that. Its storage may be full: make a backup under Care, Your data, then clear some space.', 6000); else if (msg) toast(msg, ms || 2600);
  }
  /* What he said about a pod. An empty answer is taken off, and a pod with none left isn't kept. */
  function swSet(key, patch) {
    const x = Object.assign({}, SOW.pods[key], POD[key] ? { p: POD[key].p } : null, patch);
    Object.keys(x).forEach(k => { if (x[k] == null || x[k] === '') delete x[k]; });
    if (Object.keys(x).some(k => k !== 'p')) SOW.pods[key] = x; else delete SOW.pods[key];
  }

  const swToday = () => dayNum(todayISO());
  const swISO = n => addDays(todayISO(), n - swToday());
  const swDate = n => { const iso = swISO(n); return fmtDate(iso) + (Math.abs(n - swToday()) > 300 ? ', ' + iso.slice(0, 4) : ''); };   // the year only when it's most of a year away
  const swSpan = ([a, b]) => a === b ? swDate(a) : swISO(a).slice(0, 7) === swISO(b).slice(0, 7) ? swDate(a).replace(/, \d+$/, '') + '–' + swDate(b).replace(/^\w+ /, '') : swDate(a) + '–' + swDate(b);
  const swWeeks = r => (r[0] === r[1] ? r[0] : r[0] + '–' + r[1]) + ' weeks';
  const swPid = x => x.p && P.plants[x.p] ? x.p : myPid(x.name || x.p);
  const swName = x => (P.plants[swPid(x)] || {}).name || x.name || 'A plant';
  const swGap = pid => SW.gap[pid] || SW.gap.any;
  const swPic = pid => P.plants[pid] ? plantPic(pid) : glyph('leaf', 'leaf');
  const swOf = id => SOW.log.find(x => x.id === id) || null;
  const swDome = () => SOW.log.filter(x => x.st === 'dome');
  const swNext = podId => swDome().find(x => x.for === podId) || null;
  const swSrc = keys => trSrc([...new Set(keys)].map(k => SW.src[k]).filter(Boolean));
  const swSrcLine = keys => { const s = swSrc(keys); return s ? '<p class="src">' + (new Set(keys).size > 1 ? 'Sources: ' : 'Source: ') + s + '</p>' : ''; };
  /* What the map has coming. A step in src/data.js with a day (day) sets its own dates: a pod still to sow (now: 'sow') is
     started in time for its seat, before anything else, and a pod that comes out then is done that day. after, on a pod,
     names the ones it takes over from, so nothing more is started for them. What he starts for a pod that's to sow is that
     pod itself (x.is): it moves up when its step is ticked or he picks its seat, and it's back in the dome when he undoes
     that. One he had started already, to follow a pod it takes over from or for that seat, becomes it too. */
  const swStep = pod => { const m = MOVE_BY_POD[pod.id]; return m && swDay(m.day) && !isDone(m) ? m : null; };
  const swWaits = pod => !!pod && cur(pod) === 'sow' && !!parse(pod.plan);
  const swSown = pod => swDome().find(x => x.is === pod.id) || null;
  const swToSow = () => P.pods.filter(p => swWaits(p) && swStep(p) && !swSown(p));
  /* A seedling he started for one the map has a day for. If it dies, only the sowing is over: the map still wants one there. */
  const swLive = pod => (swStep(pod) && swSown(pod)) || null;
  const swGoneBtn = x => '<button class="btn small ghost" data-act="swGone" data-id="' + esc(x.id) + '">It didn’t make it</button>';
  /* The seedling he had for that pod on a day. Of two, the later one, unless he only started it that day. */
  const swWas = (pod, day) => { const xs = SOW.log.filter(x => x.is === pod.id && x.d <= day); return xs.filter(x => x.d < day).pop() || xs.pop() || null; };
  const swHeir = pod => (SOW.pods[pod.id] || {}).nx ? null : P.pods.find(p => (p.after || []).includes(pod.id) && cur(p) !== 'out') || null;
  /* The map's own pod that a planting stands for: the one he started for it, or one still to sow for this seat. */
  const swMine = (S, pid, at) => { const x = S.sow ? swOf(S.sow) : null, p = (x && POD[x.is]) || P.pods.find(y => swWaits(y) && y.p === pid && y.plan === at && !swSown(y)); return swWaits(p) ? p : null; };
  function swSync() {
    let n = 0;
    swToSow().forEach(p => { const x = swDome().find(y => y.is === undefined && swPid(y) === p.p && (y.at === p.plan || (POD[y.for] && swHeir(POD[y.for]) === p))); if (x) { x.is = p.id; x.at = p.plan; delete x.for; n++; } });
    SOW.log.forEach(x => {
      const p = x.is && POD[x.is], at = p && cur(p), m = p && MINE.last[p.id]; if (!p) return;
      if (x.st === 'dome' && parse(at)) { const b = SW.born[p.id] || [], d = (m || {}).d || DONE['m:' + p.id] || (b[0] === 'on' ? b[1] : '') || todayISO(); Object.assign(x, { st: 'up', end: d < x.d ? x.d : d, pod: p.id, at }); n++; }
      else if (x.st === 'dome' && at === 'out' && m && m.k === 'pull') { Object.assign(x, { st: 'gone', end: m.d < x.d ? x.d : m.d, pod: p.id }); n++; }   // he took it off the list, from its card or from Plant trouble
      else if (x.st !== 'dome' && x.pod === p.id && at === 'sow') { x.st = 'dome'; x.at = p.plan; delete x.end; delete x.pod; n++; }
    });
    if (n) saveSow();
  }
  swSync();
  /* The seat a pod is in, was in before he pulled it, or is waiting for. */
  const swSeat = pod => { const c = cur(pod), m = MINE.last[pod.id]; return parse(c) ? c : swWaits(pod) ? pod.plan : c === 'out' && m && parse(m.from) ? m.from : ''; };
  /* The seat for the one after it: the same one, unless the map has a day to move it. */
  const swThen = pod => { const m = swStep(pod); return m && m.kind === 'move' && parse(pod.plan) ? pod.plan : swSeat(pod); };
  /* Which plant a new one follows: 'Red Tatsoi A, salad row 6 right', or only the seat when its name says no more. */
  const swAfter = (pod, at, name) => { const s = parse(at) ? seatName(at, true) : ''; return pod.label === name && s ? 'the one at ' + s : pod.label + (s ? ', ' + s : ''); };
  /* Where one is headed: to follow a pod in its seat, or for a seat of its own. */
  const swGoes = (pod, at, name) => { const s = pod ? swSeat(pod) : ''; return swWaits(pod) ? 'for ' + seatName(s, true) : pod && (!parse(at) || at === s) ? 'to follow ' + swAfter(pod, s, name) : parse(at) ? 'for ' + seatName(at, true) + (pod ? ', after ' + pod.label : '') : ''; };
  const swHeads = x => { const p = POD[x.is], m = swWaits(p) && swStep(p); return swGoes(x.for && POD[x.for], x.at, swName(x)) + (m && m.day >= todayISO() ? ' on ' + fmtDate(m.day) : ''); };

  /* ----- The dates ----- */
  function swTimes(pid, g) {
    const pl = P.plants[pid] || {}, gb = pl.gb || {}, gv = givesOf(pid), how = SW.how[pid] || '';
    const num = s => { const m = /(\d+)(?:–(\d+))?/.exec(String(s || '')); return m ? [+m[1], +(m[2] || m[1])] : null; };
    const own = how ? null : num(gb.sprout), sp = how ? null : own || SW.sprout[pid] || SW.sprout[pl.group || g] || SW.sprout.greens;
    const k = SW.run[pid] || SW.kin[pid] || '', run = SW.runs[k] || null, ever = SW.ever[pid] || null;
    return {
      how, sp, guess: !!sp && !own && !SW.sprout[pid], mat: num(gb.mature), k, run, kin: !!SW.kin[pid], ever, fromUp: SW.fromUp.includes(pid), once: !!gv && gv.k === 'once',
      life: SW.life[pid] || (!run && !ever && gv && gv.k === 'keeps' ? SW.life.six : null),
      lead: SW.ahead[pid] || (how === 'runner' ? SW.runnerDays : how ? null : sp[1] + SW.up.mid)   // days from the start to a plant that's ready for the tower
    };
  }
  /* When a pod went in, as day bounds: sow, sp or up, whichever is known. x: exact, so it can teach the planner his own
     run lengths. early: it was there already on the first map that shows it, so its dates are the latest they can be. */
  function swBorn(pod) {
    const his = SOW.pods[pod.id] || {}, at = iso => [dayNum(iso), dayNum(iso)], s = SOW.log.find(x => x.pod === pod.id && x.st === 'up');
    if (swDay(his.up)) return his.as === 'sow' ? { sow: at(his.up), x: true, say: 'Sown ' + dayYear(his.up) } : { up: at(his.up), x: true, say: dayYear(his.up) };
    if (s) return { sow: at(s.d), sp: s.sp ? at(s.sp) : null, up: at(s.end), x: true, say: dayYear(s.end) + ', started ' + dayYear(s.d) };
    const e = MINE.log.find(y => y.pod === pod.id && (y.k === 'plant' || (y.k === 'move' && !parse(y.from) && y.from !== 'out')));
    if (e) return { up: at(e.d), x: true, say: dayYear(e.d) };
    const m = BASE_MOVE[pod.id], did = m && m.kind === 'move' && !parse(pod.now) ? DONE[mkey(m)] : ''; if (swDay(did)) return { up: at(did), x: true, say: dayYear(did) };   // from the dome, by a step he ticked
    const b = SW.born[pod.id]; if (!b) return null;
    const map = iso => iso === '2026-07-31' ? 'July' : dayYear(iso), up = [dayNum(b[1]), dayNum(b[2] || b[1])];
    return { up, x: b[0] === 'on', early: b[0] === 'by', say: b[0] === 'on' ? map(b[1]) : b[0] === 'by' ? 'By your ' + map(b[1]) + ' map' : b[0] === 'dome' ? 'About ' + swSpan(up) + ', from the dome' : 'Between your ' + (b[1] === '2026-07-31' ? 'July' : fmtDate(b[1])) + ' and ' + map(b[2]) + ' maps' };
  }
  /* His own numbers, once he's marked two of a kind done that have a real first day: days from the sprout. */
  function swOwn(pid) {
    const a = Object.values(SOW.pods).filter(x => x.p === pid && x.run > 0).map(x => x.run).sort((x, y) => x - y);
    return a.length > 1 ? { n: a.length, d: [a[0], a[a.length - 1]] } : null;
  }
  /* One pod's run: when it sprouted, its first full picking, when a plant like it is usually done (all as day bounds), and
     the day to start the next one by, which aims for the middle of that window. out: the day the map takes it out. */
  function swRun(pod) {
    const T = swTimes(pod.p), B = swBorn(pod), t = swToday(), his = SOW.pods[pod.id] || {}, own = T.ever ? null : swOwn(pod.p), sick = trOfPod(pod.id);
    const lost = sick ? null : TR.log.find(c => c.st === 'lost' && c.pod === pod.id && !trOld(c)) || null, still = !!his.ok && t - dayNum(his.ok) < SW_OK;
    const step = onTowerNow(pod) ? swStep(pod) : null, out = step && step.kind === 'out' ? dayNum(step.day) : null, lead = swTimes(swPick(pod) || pod.p).lead;
    const o = { pod, T, B, his, own, sick, lost, still, out }, add = (r, d) => [r[0] + d[0], r[1] + d[1]], two = [SW.up.mid, SW.up.mid];
    if (B) {
      o.sp = B.sp || (B.sow ? (T.sp ? add(B.sow, T.sp) : B.sow) : T.sp ? add(B.up, [-two[0], -two[1]]) : B.up);
      const from = { sprout: o.sp, up: B.up || (T.sp ? add(o.sp, two) : o.sp), sow: B.sow || (T.sp ? add(o.sp, [-T.sp[1], -T.sp[0]]) : o.sp) };
      if (T.mat) o.first = add(T.fromUp ? from.up : o.sp, T.mat);
      if (own) o.end = add(o.sp, own.d);
      else if (T.life) o.end = add(from[T.life.from], T.life.d);
      else if (T.run && o.first) o.end = add(o.first, [T.run[0] * 7, T.run[1] * 7]);
      else if (T.once && o.first) o.end = o.first;
    }
    if (out != null) o.end = [out, out];
    if (o.end) { o.aim = Math.round((o.end[0] + o.end[1]) / 2); if (T.lead != null || lead != null) o.by = o.aim - (lead != null ? lead : T.lead); }
    o.st = lost ? 'lost' : his.s === 'bolt' ? 'bolt' : his.s === 'slow' || (pod.fading && !still) ? 'slow' : sick ? 'sick' : out != null ? (t >= Math.min(out, o.by != null ? o.by : out) ? 'near' : o.first && t < o.first[0] ? 'grow' : 'give') : T.ever ? 'ever' : !o.end ? 'none' : t > o.end[1] ? 'past' : o.by != null && t >= o.by ? 'near' : o.first && t < o.first[0] ? 'grow' : 'give';
    o.word = o.st === 'slow' && !his.s ? 'Fading' : SW_ST[o.st][0]; o.chip = SW_ST[o.st][1];
    if (still && (o.st === 'past' || o.st === 'near')) { o.st = 'give'; o.word = 'Still giving'; o.chip = 'ok'; }
    o.loud = ['lost', 'bolt', 'slow', 'sick'].includes(o.st);
    return o;
  }
  const swDone = r => !r.end ? '' : r.out != null ? 'on ' + swDate(r.out) : r.B.early ? 'by about ' + swDate(r.end[1]) : 'about ' + swSpan(r.end);
  const swEnds = r => (r.out != null ? 'comes out ' : 'usually done ') + swDone(r);
  /* Why a pod is on the list, in a sentence. */
  function swWhy(r) {
    if (r.st === 'lost') return 'You logged it lost on ' + fmtDate(trEnd(r.lost)) + '.';
    if (r.st === 'bolt') return 'You marked it bolting on ' + fmtDate(r.his.sd) + '.';
    if (r.st === 'slow') return r.his.s ? 'You marked it slowing down on ' + fmtDate(r.his.sd) + '.' : 'It’s fading, by the book’s notes.';
    if (r.st === 'sick') return 'It’s in Plant trouble, struggling since ' + fmtDate(r.sick.d) + '.';
    return !r.end ? '' : r.out != null ? 'Your map has it coming out on ' + swDate(r.out) + '.' : r.st === 'past' ? 'Usually done by about ' + swDate(r.end[1]) + '.' : 'Usually done ' + swDone(r) + '.';
  }
  /* How long this plant gives, whose number that is, and where it's from. */
  function swLasts(pid) {
    const T = swTimes(pid), own = T.ever ? null : swOwn(pid), wk = d => Math.round(d / 7);
    if (own) return { t: 'Yours have lasted ' + swWeeks([wk(own.d[0]), wk(own.d[1])]) + ' from the sprout (' + own.n + ' plants), so the planner goes by that.', src: [] };
    if (T.ever) return { t: T.ever[0], src: T.ever[1] ? [T.ever[1]] : [] };
    if (T.life) return { t: T.life.say, src: T.life.src };
    if (T.k === 'borage') return { t: 'Maryland’s extension sows borage every four weeks, to keep the flowers coming.', src: ['borage'] };
    if (T.run) return { t: T.kin ? 'Gardyn gives no figure for this one, so this is its nearest relative’s: ' + swWeeks(T.run) + ' of ' + T.run[2] + ' once it’s grown.' : 'Gardyn says to count on ' + swWeeks(T.run) + ' of ' + T.run[2] + ' once it’s grown.', src: [T.k] };
    if (T.once) return { t: 'It gives one harvest, once it’s grown.', src: [] };
    return { t: 'No source gives a figure for how long this one lasts, so it has no end date.', src: [] };
  }

  /* ----- What to start, and when ----- */
  /* The plant to follow a pod: his choice, a plan he's mentioned, or the same again unless he's retired it. */
  function swPick(pod) {
    const nx = (SOW.pods[pod.id] || {}).nx, say = SW.say[pod.id];
    return nx && P.plants[nx] ? nx : say && say.p ? say.p : (VERD[pod.p] || {}).v === 'retire' || !P.plants[pod.p] ? '' : pod.p;
  }
  function swQueue() {
    const t = swToday(), q = [], beds = {};
    P.pods.filter(onTowerNow).forEach(pod => {
      const r = swRun(pod);
      if (r.his.skip || swNext(pod.id) || swHeir(pod) || (r.still && !r.loud && r.out == null)) return;
      if (SW.bed[pod.p] && !r.loud) { if (r.end) beds[pod.p] = Math.min(beds[pod.p] || Infinity, r.end[0] - r.T.lead); return; }   // a bed takes months to renew, so it starts when the first of it could be done
      if (r.loud || r.by != null) q.push({ pod, r, at: swThen(pod), p: swPick(pod), rank: ['lost', 'bolt'].includes(r.st) ? 0 : r.loud || r.out != null ? 1 : r.st === 'past' ? 2 : 3, by: r.loud ? t : r.by, aim: r.aim != null ? r.aim : t, why: swWhy(r) });
    });
    Object.keys(beds).forEach(p => { const h = SOW.pods['bed:' + p] || {}; if (!h.skip && !(h.ok && t - dayNum(h.ok) < SW_OK)) q.push({ bed: p, p, at: '', rank: 3, by: beds[p], aim: beds[p], why: 'Renewed one at a time, for ' + SW.bed[p][1] + '.' }); });
    // A pod the map has a seat and a day for, still to sow
    swToSow().forEach(pod => { const day = swStep(pod).day; q.push({ pod, set: true, at: pod.plan, p: pod.p, rank: 0, by: dayNum(day) - (swTimes(pod.p).lead || 0), aim: dayNum(day), why: 'Your map has it down for ' + fmtDate(day) + '.' }); });
    // A seat he emptied, by his own change or a step he ticked, and left open, unless the map has a use for it or something is already on its way there
    ['S', 'F'].forEach(tw => { const L = layout(tw, 'now'); Object.keys(L).forEach(at => {
      const e = MINE.last[at], m = e ? null : P.moves.find(y => y.kind === 'out' && POD[y.pod] && POD[y.pod].now === at && swDay(DONE[mkey(y)])), pod = m ? POD[m.pod] : e && e.k === 'pull' && e.from === at ? POD[e.pod] : null;
      if (!pod || L[at].pods.length || L[at].hold || L[at].next.length || SW.bed[pod.p] || (SOW.pods[pod.id] || {}).skip || swDome().some(x => x.at === at || x.for === pod.id)) return;
      const d = m ? DONE[mkey(m)] : e.d, h = swHeir(pod), to = h && (onTowerNow(h) ? cur(h) : h.plan);
      q.push({ pod, at, open: true, p: h ? '' : swPick(pod), heir: h, rank: 1, by: t, aim: dayNum(d), why: (m ? pod.label + ' came out on ' : 'You pulled ' + pod.label + ' on ') + fmtDate(d) + ', and the seat is open.' + (h ? ' ' + h.label + ' takes over at ' + seatName(to, true) + ', so something else can go here.' : '') });
    }); });
    // The same plant in several seats is started one at a time, so the first of them has to go in early enough
    const kinds = {}; q.filter(c => c.rank > 1 && !c.bed).forEach(c => { (kinds[c.p] = kinds[c.p] || []).push(c); });
    Object.values(kinds).forEach(a => { a.sort((x, y) => x.by - y.by); for (let i = a.length - 2; i >= 0; i--) { const g = swGap(a[i].p); a[i].by = Math.min(a[i].by, a[i + 1].by - g); a[i].aim = Math.min(a[i].aim, a[i + 1].aim - g); } });
    return q;
  }
  /* The queue spread over the next months: at most SOW.pace starts every two weeks, counting what he started lately. */
  function swPlan() {
    if (plOn()) return plPlan();
    const t = swToday(), q = swQueue(), last = {}, out = [];
    const fresh = SOW.log.filter(x => x.st !== 'gone' && !SW.how[swPid(x)] && dayNum(x.d) <= t && t - dayNum(x.d) < SW_EVERY);
    SOW.log.forEach(x => { if (x.st !== 'gone') last[swPid(x)] = Math.max(last[swPid(x)] || 0, dayNum(x.d)); });
    // What the map has a day for goes on its own day, however many others there are, and counts as one of the few for that round
    const set = q.filter(c => c.set), room = n => SOW.pace - set.filter(c => c.when >= n && c.when < n + SW_EVERY).length;
    set.forEach(c => { c.when = Math.max(t, c.by); last[c.p] = Math.max(last[c.p] || 0, c.when); out.push(c); q.splice(q.indexOf(c), 1); });
    let left = SOW.pace - fresh.length, d = t; const full = left <= 0;
    if (full) { d = Math.min(...fresh.map(x => dayNum(x.d))) + SW_EVERY; left = room(d); } else left -= SOW.pace - room(d);
    const free = d;
    for (let i = 0; i < 12 && q.length; i++, d += SW_EVERY, left = room(d)) {
      const till = d + SW_EVERY - 1, again = c => last[c.p] != null && d - last[c.p] < 60, from = c => c.p && last[c.p] != null ? last[c.p] + swGap(c.p) : 0;
      const key = c => (again(c) && c.rank === 2 ? 3 : c.rank) * 1000 + c.aim - t + (again(c) ? 28 : 0);   // while one of a pair is being renewed, its partner can wait
      for (;;) {
        const c = q.filter(y => (left > 0 || y.bed) && y.by <= till && from(y) <= till).sort((a, b) => key(a) - key(b))[0]; if (!c) break;
        c.when = Math.max(d, c.by, from(c)); if (c.p) last[c.p] = c.when;
        if (!c.bed) left--;
        out.push(c); q.splice(q.indexOf(c), 1);
      }
    }
    out.sort((a, b) => a.when - b.when);
    return { now: out.filter(c => c.when <= t), soon: out.filter(c => c.when > t), later: q.sort((a, b) => a.by - b.by), full, free, fresh: fresh.length };
  }
  const swTurn = (plan, ref) => plan.now.concat(plan.soon, plan.later).find(c => ref.row ? c.row === ref.row : ref.bed ? c.bed === ref.bed : c.pod && c.pod.id === ref.pod) || null;

  /* ----- A plan for the year (src/plan-2027.js) -----
     A proposal until he taps "Use this plan". Then the starts come from its dates instead of the estimates above, and only
     what he's marked himself is added to them. A seat change in it is still his to make. */
  const PL = SW.plan || null, PL_ROW = {}, PL_LATE = 42;   // a start he's six weeks late for is let go
  const plKey = r => r.d + '-' + r.at;
  if (PL) PL.rows.forEach(r => { PL_ROW[plKey(r)] = r; });
  const plOn = () => !!PL && !!SOW.plan && SOW.plan.id === PL.id;
  const plOff = r => !!SOW.plan && SOW.plan.off.includes(plKey(r));
  /* The sowing that stands for a row: started from it, or the same plant logged for the same seat around that day. */
  const plDid = r => SOW.log.find(x => x.st !== 'gone' && (x.row ? x.row === plKey(r) : swPid(x) === r.p && (SW.bed[r.p] || x.at === r.at) && Math.abs(dayNum(x.d) - dayNum(r.d)) <= 21)) || null;
  /* The rows still to start, each with the pod it takes over from: the one the plan names, or one he's planted there since. */
  function plTurns() {
    const t = swToday(), seen = new Set();
    return PL.rows.filter(r => t - dayNum(r.d) <= PL_LATE && !plOff(r) && !plDid(r)).map(r => {
      const bed = SW.bed[r.p] ? r.p : '', first = !bed && !seen.has(r.at), named = (first && P.pods.find(p => swWaits(p) && p.plan === r.at && p.p === r.p)) || (r.for && POD[r.for] && onTowerNow(POD[r.for]) ? POD[r.for] : null), inn = first ? layout(r.at[0], 'now')[r.at].pods[0] : null; if (!bed) seen.add(r.at);
      return { row: plKey(r), p: r.p, at: bed ? '' : r.at, bed, pod: bed ? null : named || (inn && (/^u-/.test(inn.id) || inn.p === r.p) ? inn : null), when: Math.max(t, dayNum(r.d)), by: dayNum(r.d), rank: 3, why: r.why, r: null };
    });
  }
  function plPlan() {
    const t = swToday(), turns = plTurns();
    const his = swQueue().filter(c => !c.bed && (c.open || c.set || (c.r.loud && !(c.r.st === 'slow' && !c.r.his.s))) && !turns.some(x => (x.at === c.at || (x.pod && x.pod === c.pod)) && x.when - t <= PL_LATE)).map(c => Object.assign(c, { when: c.set ? Math.max(t, c.by) : t }));
    const all = his.concat(turns).sort((a, b) => a.when - b.when), next = all.find(c => c.when > t);
    return { now: all.filter(c => c.when <= t), soon: all.filter(c => c.when > t), later: [], full: false, free: next ? next.when : null, fresh: 0 };
  }
  /* What to know about a row before starting it: its condition, and a seat change he hasn't said yes to. */
  const plNotes = r => (r.if ? '<p class="small"><b>Only if</b> ' + esc(r.if.replace(/\.$/, '')) + '.</p>' : '') + (r.seat === 'proposal' ? '<p class="small"><b>A seat change, if you want it.</b> ' + esc(cap1(seatName(r.at, true)) + plNow(r.at)) + '</p>' : '');
  const plNow = at => { const c = layout(at[0], 'now')[at], p = c.pods[0]; return p ? ' has ' + p.label + ' now.' : c.hold && c.hold.cap ? ' has a Cap on it now.' : ' is open now.'; };

  /* What a sowing is doing: a word, a sentence, and the next day to look at it. */
  function swState(x) { const s = swLook(x), m = swWaits(POD[x.is]) && swStep(POD[x.is]); return m && ['grow', 'ready', 'root'].includes(s.k) ? Object.assign(s, { at: Math.max(s.at || 0, dayNum(m.day)) }) : s; }
  function swLook(x) {
    const t = swToday(), T = swTimes(swPid(x), x.g), d = dayNum(x.d), how = ['cube', 'seed'].includes(x.how) ? '' : x.how || T.how, sp = T.sp || SW.sprout.greens;
    if (how === 'live') return { k: 'ready', chip: ['Ready', 'ok'], say: 'A live plant, so it can move up any time.', at: d };
    if (how) { const r = how === 'runner' ? d + SW.runnerDays : null, on = r != null && t >= r; return { k: on ? 'ready' : 'root', chip: on ? ['Ready?', 'due'] : ['Rooting', ''], say: on ? 'Four weeks in. It can move up once its roots are half an inch long.' : r ? 'Rooted well enough to move up about ' + swDate(r) + '.' : 'It can move up once its roots are half an inch long.', at: r }; }
    if (!x.sp) {
      const lo = d + sp[0], hi = d + sp[1], cut = d + Math.max(SW.cutoff, sp[1] + 1);
      if (t >= cut) return { k: 'late', chip: ['No sprout', 'due'], say: 'No sprout in ' + (t - d) + ' days. Gardyn gives credit for a yCube that hasn’t grown in ' + SW.cutoff + ', so start another.', at: cut };
      if (t > hi) return { k: 'slow', chip: ['Sprout due', 'wait'], say: 'A sprout was due by about ' + swDate(hi) + '. Soak it again if the wool is light green and dry.', at: hi + 1 };
      return { k: 'wait', chip: t >= lo ? ['Sprout due', 'wait'] : ['Started', ''], say: 'Look for a sprout ' + (t >= lo ? 'by about ' + swDate(hi) : 'about ' + swSpan([lo, hi])) + '.', at: hi + 1 };
    }
    const s = dayNum(x.sp), lo = s + SW.up.lo, hi = s + SW.up.hi;
    if (t < lo) return { k: 'grow', chip: ['Sprouted', 'ok'], say: 'True leaves about ' + swSpan([lo, hi]) + '. Then it can move up.', at: s + SW.up.mid };
    return { k: 'ready', chip: ['Ready?', 'due'], say: t > hi ? 'It should have true leaves by now. With them, it can wait about two weeks more.' : 'Look for true leaves, by about ' + swDate(hi) + '. With them, it can move up.', at: s + SW.up.mid };
  }
  /* Started on a day (today unless x says), when it can move up and give its first full picking. */
  function swAhead(pid, x) {
    const T = swTimes(pid, x && x.g), d = x ? dayNum(x.d) : swToday(); if (T.lead == null) return null;
    const sp = x && x.sp ? [dayNum(x.sp), dayNum(x.sp)] : T.sp ? [d + T.sp[0], d + T.sp[1]] : null, up = x && x.sp ? dayNum(x.sp) + SW.up.mid : d + T.lead;
    return { sp, up, first: !T.mat ? null : T.fromUp || !sp ? [up + T.mat[0], up + T.mat[1]] : [sp[0] + T.mat[0], sp[1] + T.mat[1]] };
  }

  /* ----- On the Care tab ----- */
  const swVerb = pid => SW.how[pid] === 'runner' || SW.how[pid] === 'cut' ? 'I rooted one' : 'I started it';
  const swRef = c => c.row ? { row: c.row } : c.bed ? { bed: c.bed } : { pod: c.pod.id };
  const swTo = c => c.bed ? 'for ' + SW.bed[c.bed][1] : c.open || c.set ? 'for ' + seatName(c.at, true) : swGoes(c.pod, c.at, (P.plants[c.p] || {}).name);
  /* For a plant the map has a day for: started today, would a slow one miss it? Its step can wait, so say so. */
  const swSlow = (a, day) => a && swToday() < day && a.up > day ? ' A slow one is ready about ' + swDate(a.up) + ', and its step can wait.' : '';
  function swCard(c) {
    const a = c.p ? swAhead(c.p) : null, row = c.row && PL_ROW[c.row], say = !row && c.pod && SW.say[c.pod.id], b = (act, cls, label, o) => '<button class="btn small ' + cls + '" data-act="' + act + '"' + chAttrs(Object.assign({}, swRef(c), o)) + '>' + label + '</button>';
    return '<div class="chs-card"><span class="gwrap">' + swPic(c.p || c.pod.p) + '</span><span class="chs-t"><b>' + esc(c.p ? P.plants[c.p].name : 'Something new') + '</b><span class="sw-to">' + esc(cap1(swTo(c))) + '</span><span class="small">' + esc(c.why + (!c.p ? (c.heir ? '' : ' You retired this plant, so choose another.') : row && c.when <= dayNum(row.d) + 3 ? ' The plan moves it up on ' + fmtDate(row.up) + '.' : c.set && swSlow(a, c.aim) ? ' Start it today.' + swSlow(a, c.aim) : a ? ' Start it today and it can move up about ' + swDate(a.up) + '.' : '')) + '</span>' + (say ? '<span class="small muted">' + esc(say.t) + '</span>' : '') + (row ? plNotes(row) : '') + '</span><div class="btnrow">' +
      (c.p ? b('swStart', 'primary', swVerb(c.p)) + b('swOpen', '', 'Details') + (row ? (swWaits(c.pod) ? '' : b('swRowOff', 'ghost', 'Skip it')) : c.r && c.r.st === 'past' ? b('swSay', 'ghost', 'Still giving', { v: 'ok' }) : '') : b('swElse', 'primary', 'Choose what to start') + b('swOpen', '', 'Details')) + '</div></div>';
  }
  /* A big day's list: one line each, with the details a tap away. */
  const swQuick = c => { const row = c.row && PL_ROW[c.row], flag = !row ? '' : [row.seat === 'proposal' ? 'needs a seat change' : '', row.if ? 'has a condition' : ''].filter(Boolean).join(', '); return '<div class="sw-q"><button class="sw-n" data-act="swOpen"' + chAttrs(swRef(c)) + '><b>' + esc(c.p ? P.plants[c.p].name : 'Something new') + '</b><span class="small">' + esc(cap1(swTo(c))) + '</span>' + (flag ? '<span class="small sw-flag">' + esc(cap1(flag)) + '</span>' : '') + '</button><button class="btn small" data-act="' + (c.p ? 'swStart' : 'swOpen') + '"' + chAttrs(swRef(c)) + '>' + (c.p ? swVerb(c.p) : 'Choose') + '</button></div>'; };
  const swLine = c => '<button class="prow" data-act="swOpen"' + chAttrs(swRef(c)) + '><span class="gwrap">' + swPic(c.p || c.pod.p) + '</span><span style="min-width:0"><span class="nm">' + esc(c.p ? P.plants[c.p].name : 'Something new') + '</span><span class="wh" style="display:block">' + esc(cap1(swTo(c))) + '</span></span><span class="go" aria-hidden="true">›</span></button>';
  function swDomeCard(x, full) {
    const s = swState(x), id = ' data-id="' + esc(x.id) + '"';
    const main = s.k === 'ready' ? '<button class="btn small primary" data-act="swUp"' + id + '>Move it up</button>' : s.k === 'late' ? '<button class="btn small primary" data-act="swGone"' + id + '>It didn’t make it</button>' : x.sp || s.k === 'root' ? '' : '<button class="btn small primary" data-act="swSprout"' + id + '>It sprouted</button>';
    return '<div class="chs-card"><span class="gwrap">' + swPic(swPid(x)) + '</span><span class="chs-t"><b>' + esc(swName(x)) + '</b><span class="chips"><span class="chip ' + s.chip[1] + '">' + s.chip[0] + '</span></span><span class="small">' + esc((x.sp ? 'Sprouted ' + fmtDate(x.sp) : 'Started ' + fmtDate(x.d)) + (full || !swHeads(x) ? '' : ', ' + swHeads(x)) + '. ' + s.say) + '</span></span><div class="btnrow">' + main + '<button class="btn small" data-act="swCase"' + id + '>Details</button>' + (x.d === todayISO() && !x.sp ? '<button class="btn small ghost" data-act="swUndo"' + id + '>Undo</button>' : '') + '</div></div>';
  }
  /* The dome pods the map had before the planner. */
  const swMapDome = () => waitingPods().filter(p => cur(p) === 'dome');
  function swMapDomeCard(p) {
    const x = SW.dome[p.id];
    return '<div class="chs-card"><span class="gwrap">' + swPic(p.p) + '</span><span class="chs-t"><b>' + esc(p.label) + '</b><span class="small">' + esc('In the dome' + (x ? ' on your ' + dayYear(x[0]) + ' map, with no day for the sowing. ' + (x[1] ? x[1] + ' ' : '') : '. ') + 'With true leaves, it can move up.') + '</span></span><div class="btnrow"><button class="btn small" data-act="chAway" data-pod="' + p.id + '">Choose its seat, or say it didn’t make it</button></div></div>';
  }
  /* Plants he said had fallen over or were failing, and hasn't said more about: the planner asks before it plans on them. */
  function swAsk() {
    return SW.check.map(c => ({ c, pods: c.pods.map(id => POD[id]).filter(p => {
      if (!p || !onTowerNow(p)) return false;
      const h = SOW.pods[p.id] || {}, m = MINE.last[p.id];
      return !(h.ok >= c.d) && !(h.sd >= c.d) && !(m && m.d > c.d) && !TR.log.some(y => y.pod === p.id && trEnd(y) >= c.d);
    }) })).filter(x => x.pods.length);
  }
  const swAskCard = ({ c, pods }) => '<div class="card sw-ask"><h4>' + (pods.length === 1 ? 'Is it still growing?' : 'Are these still growing?') + '</h4><p class="small">' + esc(c.t) + '</p>' + pods.map(p => '<div class="sw-q"><span><b>' + esc(p.label) + '</b><span class="small">' + esc(seatName(cur(p), true)) + '</span></span><span class="btnrow"><button class="btn small" data-act="swSay" data-pod="' + p.id + '" data-v="ok" aria-label="' + esc(p.label) + ' is still growing">Yes</button><button class="btn small ghost" data-act="chGo"' + chAttrs({ step: 'pull', slot: cur(p) }) + ' aria-label="' + esc(p.label) + ' is gone">It’s gone</button></span></div>').join('') + '</div>';
  /* Every seat, by when its plant is usually done. */
  function swEvery() {
    const rs = P.pods.filter(onTowerNow).map(swRun), beds = {}, rows = [], now = todayISO().slice(0, 7);
    rs.forEach(r => { if (SW.bed[r.pod.p] && !r.loud) (beds[r.pod.p] = beds[r.pod.p] || []).push(r); else rows.push({ r, aim: r.aim, name: r.pod.label, sub: seatName(cur(r.pod), true), ref: { pod: r.pod.id } }); });
    Object.keys(beds).forEach(p => { const a = beds[p], ends = a.filter(r => r.end); rows.push({ r: a[0], aim: ends.length ? Math.min(...ends.map(r => r.aim)) : undefined, name: SW.bed[p][0], sub: plural(a.length, 'plant', 'plants') + ', renewed one at a time', ref: { bed: p } }); });
    const head = x => x.r.loud ? 'Flagged' : x.r.st === 'past' ? 'Past the usual run' : x.r.st === 'ever' ? 'No end date' : x.aim == null ? 'No date yet' : swISO(x.aim).slice(0, 7) <= now ? 'Usually done this month or sooner' : MONTHS_LONG[+swISO(x.aim).slice(5, 7) - 1] + ' ' + swISO(x.aim).slice(0, 4);
    const rank = x => x.r.loud ? -3e6 : x.r.st === 'past' ? -2e6 : x.r.st === 'ever' ? 3e6 : x.aim == null ? 2e6 : x.aim;
    rows.sort((a, b) => rank(a) - rank(b) || (a.aim || 0) - (b.aim || 0) || a.name.localeCompare(b.name, 'en', { numeric: true }));
    let h = '', was = '';
    rows.forEach(x => {
      const g = head(x), hr = x.ref.pod ? swHeir(POD[x.ref.pod]) : null, nx = x.ref.pod && (swNext(x.ref.pod) || (hr && (onTowerNow(hr) || swSown(hr))));
      if (g !== was) { h += '<h4>' + esc(g) + '</h4>'; was = g; }
      h += '<button class="sw-it" data-act="swOpen"' + chAttrs(x.ref) + '><span><b>' + esc(x.name) + '</b><span class="small">' + esc(x.sub) + '</span></span><span class="small sw-r">' + esc(nx ? 'next one started' : x.r.out != null && !x.r.loud ? 'out ' + swDate(x.r.out) : x.r.loud || x.r.st === 'ever' || x.aim == null ? x.r.word.toLowerCase() : x.r.st !== 'past' && x.aim <= swToday() ? 'about now' : 'about ' + swDate(x.aim)) + '</span></button>';
    });
    return h;
  }
  function renderSow() {
    const el = $('sow'); if (!el) return;
    const open = [...el.querySelectorAll('details[open]')].map(d => d.id), t = swToday(), W = swPlan(), dome = swDome().sort((a, b) => a.d < b.d ? -1 : 1), map = swMapDome(), past = SOW.log.filter(x => x.st !== 'dome').reverse();
    const n = dome.length + map.length, num = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'];
    $('sowCount').textContent = [W.now.length ? W.now.length + ' to start' : '', n ? n + ' in the dome' : ''].filter(Boolean).join(' · ');
    const list = cs => [...new Set(cs.map(c => c.when))].map(d => '<div class="sw-day"><h5>' + (on ? '' : 'About ') + swDate(d) + '</h5><div class="stack">' + cs.filter(c => c.when === d).map(swLine).join('') + '</div></div>').join('');
    const fold = (id, title, body) => '<details class="rules" id="' + id + '"><summary>' + title + '</summary>' + body + '</details>';
    const near = W.soon.filter(c => c.when - t <= 28), far = W.soon.filter(c => c.when - t > 28);
    const on = plOn();
    let h = '<div class="card"><p class="small" style="margin:0">' + esc(SW.intro + ' ' + SW.about) + '</p><div class="btnrow" style="margin-top:10px"><button class="btn small" data-act="swNew">Log something you started</button>' + (on ? '<button class="btn small ghost" data-act="swPlan">' + esc('Going by ' + PL.name) + '</button>' : '') + '</div></div>';
    const year = PL && !on && todayISO() <= PL.rows[PL.rows.length - 1].d ? '<div class="card sw-plan"><h4>A plan for ' + esc(PL.id) + '</h4><p class="small">' + PL.rows.length + ' starts for the whole year, worked out ahead for both towers. It’s a proposal: look it over, and use its dates here instead of the estimates if you like it. Your maps don’t change either way.</p><div class="btnrow"><button class="btn small" data-act="swPlan">Look it over</button></div></div>' : '';
    h += '<h4 class="sw-h">Start now</h4>';
    if (W.now.length > 5) h += '<div class="card sw-many"><p class="small" style="margin:0">A big day. Tap a name for its dates and what to know first.</p>' + W.now.map(swQuick).join('') + '</div>';
    else if (W.now.length) h += W.now.map(swCard).join('');
    else h += '<p class="small sw-p">' + (W.full ? (num[W.fresh] || W.fresh) + ' started in the last two weeks. The next round is about ' + swDate(W.free) + '.' : 'Nothing to start today.' + (on && W.free ? ' ' + cap1(PL.name) + ' starts its next on ' + swDate(W.free) + '.' : '')) + '</p>';
    if (n) h += '<h4 class="sw-h">In the dome or Nursery</h4>' + dome.map(x => swDomeCard(x)).join('') + map.map(swMapDomeCard).join('');
    h += swAsk().map(swAskCard).join('');
    if (near.length) h += '<h4 class="sw-h">Coming up</h4>' + list(near);
    if (far.length && !on) h += fold('swFar', 'Later on (' + far.length + ')', '<div class="stack" style="margin-top:10px">' + list(far) + '</div>');
    else if (far.length) h += '<div class="btnrow"><button class="btn small ghost" data-act="swPlan">The rest of the year</button></div>';
    h += year + fold('swEvery', 'When each plant is usually done', '<div class="sw-list">' + swEvery() + '</div>');
    if (past.length) h += fold('swPast', 'Moved up and lost (' + past.length + ')', '<div class="sw-list" style="margin-top:8px">' + past.slice(0, 60).map(x => '<button class="sw-it" data-act="swCase" data-id="' + esc(x.id) + '"><span><b>' + esc(swName(x)) + '</b><span class="small">started ' + esc(dayYear(x.d)) + '</span></span><span class="small sw-r">' + (x.st === 'up' ? 'up ' : 'lost ') + esc(dayYear(x.end)) + '</span></button>').join('') + '</div>');
    h += fold('swHow', 'How the dates are worked out', '<ul>' + SW.rules.map(([b, s]) => '<li><b>' + esc(b) + ':</b> ' + esc(s) + '</li>').join('') + '</ul>' + (on ? '' : '<div class="ln-q" style="margin-top:12px"><span>Starts every two weeks</span><div class="dchips" role="group" aria-label="Starts every two weeks">' + SW_PACE.map(v => '<button data-act="swPace" data-v="' + v + '" aria-pressed="' + (SOW.pace === v) + '">' + v + '</button>').join('') + '</div></div>') + swSrcLine(['calendar', 'leaves', 'early', 'six', 'romaine', 'count']));
    el.innerHTML = h;
    open.forEach(id => { const d = $(id); if (d) d.open = true; });
  }

  /* ----- The sheets: a seat's plan, one sowing, the form, what goes in next, and moving it up ----- */
  function sowSheet(S) { ({ case: swCaseSheet, form: swFormSheet, else: swElseSheet, up: swUpSheet, plan: plSheet, row: plRowSheet }[S.step] || swSeatSheet)(S); }
  function swGo(S) { S.kind = 'sow'; sowSheet(S); if (!SHEET || SHEET.kind !== 'sow') return; $('sheet').scrollTop = 0; const t = $('sheetTitle'); if (t) { t.setAttribute('tabindex', '-1'); try { t.focus({ preventScroll: true }); } catch (e) {} } }
  const swShow = (h, S) => showSheet('<div class="swz">' + h + '</div>', S);
  const swChips = (act, k, v, opts, label) => '<div class="dchips" role="group" aria-label="' + esc(label) + '">' + opts.map(([id, l]) => '<button data-act="' + act + '" data-k="' + k + '" data-v="' + esc(id) + '" aria-pressed="' + (v === id) + '">' + esc(l) + '</button>').join('') + '</div>';
  const swRows = rows => '<dl class="sw-dl">' + rows.filter(Boolean).map(([k, v, b]) => '<div><dt>' + esc(k) + '</dt><dd>' + esc(v) + (b || '') + '</dd></div>').join('') + '</dl>';
  /* The run as a bar: growing, giving, and the weeks a plant like it is usually done, with today marked on it. */
  function swBar(r) {
    if (!r.end || !r.sp) return '';
    const t = swToday(), a = r.sp[0], f = Math.min(r.first ? r.first[0] : a, r.end[0]), z = Math.max(r.end[1], t) + 4, w = z - a;
    const seg = (cls, x, y) => y > x ? '<i class="' + cls + '" style="flex:' + (y - x) + '"></i>' : '', at = Math.max(0, Math.min(100, (t - a) / w * 100));
    return '<div class="sw-bar" role="img" aria-label="' + esc('Its run so far: ' + r.word.toLowerCase() + ', ' + swEnds(r)) + '"><div class="sw-seg">' + seg('g', a, f) + seg('v', f, r.end[0]) + seg('e', r.end[0], Math.max(r.end[1], r.end[0] + 3)) + seg('o', Math.max(r.end[1], r.end[0] + 3), z) + '</div><b style="left:' + at.toFixed(1) + '%"></b></div>' +
      '<div class="sw-key"><span><i class="g"></i>growing</span><span><i class="v"></i>giving</span><span><i class="e"></i>' + (r.out != null ? 'comes out' : 'usually done') + '</span><span><i class="t"></i>today</span></div>';
  }
  /* The day to start the one that follows a pod: its turn on the list, which is spread out, or else its own date. */
  function swWhen(pod, r) { if (r.his.skip || swNext(pod.id) || (r.still && !r.loud && r.out == null)) return null; const c = swTurn(swPlan(), { pod: pod.id }); return c ? (c.when != null ? c.when : c.by) : null; }
  function swSeatSheet(S) {
    if (S.bed && SW.bed[S.bed]) return swBedSheet(S);
    const pod = POD[S.pod]; if (!pod) { hideSheet(); return; }
    const on = onTowerNow(pod), r = swRun(pod), at = swSeat(pod), L = swLasts(pod.p), ref = { pod: pod.id }, m = MINE.last[pod.id], row = plOn() && !swNext(pod.id) ? plTurns().find(c => c.pod === pod) : null, n = row ? row.when : swWhen(pod, r);
    const wait = swWaits(pod), step = wait && swStep(pod);
    let h = trHead(pod.p, 'Sowing', pod.label, wait ? 'For ' + seatName(at, true) + (step ? ', on ' + fmtDate(step.day) + ' by your map' : '') : at ? seatTitle(at) + (on ? '' : ', pulled' + (m ? ' ' + fmtDate(m.d) : '')) : cap1(seatName(cur(pod))));
    if (on) {
      const say = swWhy(r), day = !!r.his.up;
      h += '<div class="card"><div class="btnrow"><span class="chip ' + r.chip + '">' + r.word + '</span></div>' + swBar(r) + swRows([
        ['Went in', r.B ? r.B.say : 'No day yet', ' <button class="linkish" data-act="swDayOpen">' + (day ? 'Change it' : 'Set the day') + '</button>'],
        r.first && ['First full picking', (r.B.early ? 'By about ' + swDate(r.first[1]) : 'About ' + swSpan(r.first))],
        r.end && (r.out != null ? ['Comes out', swDate(r.out) + ', by your map'] : ['Usually done', cap1(swDone(r))]),
        n != null && !SW.bed[pod.p] && ['Start the next', (n <= swToday() ? 'Now' : (row ? '' : 'About ') + swDate(n)) + (row ? ', by ' + PL.name : '')]
      ]);
      if (S.day) h += '<div class="ln-q sw-set"><span>' + (S.as === 'sow' ? 'The day you sowed it' : 'The day it went into the tower') + ' <i>About is fine.</i></span>' + swChips('swAs', 'as', S.as || 'up', [['up', 'Into the tower'], ['sow', 'Sown']], 'Which day') + '<div class="tr-day"><input id="swDay" type="date" max="' + todayISO() + '" value="' + esc(r.his.up || '') + '" aria-label="The day">' + (day ? '<button class="linkish" data-act="swDayClear">Take it off</button>' : '') + '</div></div>';
      h += '<p class="small">' + esc(L.t) + (r.loud && say ? ' <b>' + esc(say) + '</b>' : '') + '</p>' + swSrcLine(L.src) + '</div>';
      h += '<div class="block"><h3>How is it doing?</h3>' + swChips('swSay', 's', r.his.s || (r.still ? 'ok' : ''), [['ok', 'Still giving'], ['slow', 'Slowing down'], ['bolt', 'Bolting']], 'How is it doing').replace(/data-act="swSay"/g, 'data-act="swSay" data-pod="' + pod.id + '"') + '<p class="small muted">' + esc(r.still && !r.his.s ? 'You said so ' + agoWords(r.his.ok) + '. The planner asks again about ' + swDate(dayNum(r.his.ok) + SW_OK) + '.' : SW.done) + '</p>' + (r.sick ? '<div class="btnrow"><button class="btn small" data-act="trOpen" data-id="' + esc(r.sick.id) + '">Its entry in Plant trouble</button></div>' : '') + '</div>';
    }
    h += '<div class="block"><h3>' + (!wait ? 'What goes in next' : swSown(pod) ? 'In the dome or Nursery' : 'When to start it') + '</h3>' + (row ? plRowCard(PL_ROW[row.row]) : swNextHTML(pod, r, ref)) + '</div>';
    h += '<div class="btnrow">' + (on ? '<button class="btn small ghost" data-act="chSee" data-slot="' + at + '">See the plant</button><button class="btn small ghost" data-act="chGo"' + chAttrs({ step: 'pull', slot: at }) + '>It’s gone already</button>' : '') + '</div>' + mailSpot('pod', pod.id);
    swShow(h, S);
  }
  /* The next plant for a seat: the one in the dome, or the one to start, with what it needs. */
  function swNextHTML(pod, r, ref) {
    const wait = swWaits(pod), nx = wait ? swSown(pod) : swNext(pod.id), pid = wait ? pod.p : swPick(pod), say = SW.say[pod.id], t = swToday(), n = swWhen(pod, r), heir = swHeir(pod);
    if (nx) return swDomeCard(nx, true);
    const b = (act, cls, label, o) => '<button class="btn small ' + cls + '" data-act="' + act + '"' + chAttrs(Object.assign({}, ref, o)) + '>' + label + '</button>';
    if (heir) {   // the map's own plant takes over from this one, here or in another seat
      const up = onTowerNow(heir), x = swSown(heir), m = swStep(heir), here = swSeat(pod), nextIn = here && layout(here[0], 'now')[here].next[0];
      return '<div class="card sw-next"><div class="ph"><span class="gwrap">' + swPic(heir.p) + '</span><div><b>' + esc(heir.label) + '</b><div class="small">' + esc((up ? 'It took over, at ' + seatName(cur(heir), true) : 'It takes over at ' + seatName(heir.plan, true) + (m ? ' on ' + fmtDate(m.day) : '') + ', by your map') + '.' + (x ? ' It’s in the dome, started ' + fmtDate(x.d) + '.' : '') + (nextIn && nextIn !== heir ? ' ' + nextIn.label + ' takes this seat.' : '')) + '</div></div></div><div class="btnrow">' +
        (up ? '<button class="btn small" data-act="chSee" data-slot="' + cur(heir) + '">See it</button>' : '<button class="btn small" data-act="' + (x ? 'swCase" data-id="' + esc(x.id) : 'swOpen" data-pod="' + heir.id) + '">' + (x ? 'How it’s doing' : 'When to start it') + '</button>') + (nextIn ? '' : b('swElse', 'ghost', 'Something else for this seat')) + '</div></div>';
    }
    if (r.his.skip) return '<div class="card"><p class="small" style="margin:0">Nothing, you said. The planner leaves this seat out.</p><div class="btnrow" style="margin-top:8px">' + b('swSkip', '', 'Plan for it again', { v: '' }) + '</div></div>';
    if (!pid) return '<div class="card"><p class="small" style="margin:0">You retired ' + esc((P.plants[pod.p] || {}).name || pod.label) + ', so this seat wants something else.</p><div class="btnrow" style="margin-top:8px">' + b('swElse', 'primary', 'Choose what to start') + b('swSkip', 'ghost', 'Leave it open', { v: '1' }) + '</div></div>';
    const his = r.his.nx === pid, when = r.st === 'ever' ? 'Nothing is due: this one comes back after a cut.' : n == null ? '' : n <= t ? 'Start it now.' : 'Start it about ' + swDate(n) + (r.by <= t ? ', after the ones that can’t wait.' : '.');
    return '<div class="card sw-next"><div class="ph"><span class="gwrap">' + swPic(pid) + '</span><div><b>' + esc(P.plants[pid].name) + '</b><div class="small">' + esc(wait ? 'Your map has it down for this seat' + (swStep(pod) ? ' on ' + fmtDate(swStep(pod).day) : '') + '.' : his ? 'Your choice for this seat.' : pid === pod.p ? 'The same again.' : 'Going by what you said.') + ' ' + esc(when) + '</div></div></div>' + swStartFacts(pid) + (say && (!say.p || say.p === pid || !his) ? '<p class="small">' + esc(say.t) + '</p>' : '') +
      '<div class="btnrow">' + b('swStart', 'primary', swVerb(pid)) + (wait ? '' : b('swElse', '', 'Something else') + b('swSkip', 'ghost', 'Leave it open', { v: '1' })) + '</div>' + landBtn('swLand', chAttrs(ref), 'sow:' + pod.id, true) + '</div>';
  }
  /* What starting it today would mean, how to start it, and the seed on hand. */
  function swStartFacts(pid) {
    const a = swAhead(pid), T = swTimes(pid), tip = SW.tip[pid], s = seedsOf(pid);
    return (a ? swRows([a.sp && ['If you start today', 'Sprouts about ' + swSpan(a.sp)], [a.sp ? 'Into the tower' : 'If you root one today', (a.sp ? 'About ' : 'Ready about ') + swDate(a.up)], a.first && ['First full picking', 'About ' + swSpan(a.first)]]) : '') +
      '<ul class="chs-why">' + [tip, T.how ? '' : SW.apart].filter(Boolean).map(x => '<li class="i">' + esc(x) + '</li>').join('') + (s.length ? '<li' + (s.every(seedOut) ? ' class="w"' : '') + '>In the seed box: ' + s.map(seedLine).join(' · ') + '</li>' : T.how ? '' : '<li class="i">Nothing in the seed box for it yet.</li>') + '</ul>';
  }
  function swBedSheet(S) {
    const p = S.bed, rs = P.pods.filter(x => x.p === p && onTowerNow(x)).map(swRun).sort((a, b) => (a.aim || 9e9) - (b.aim || 9e9) || a.pod.label.localeCompare(b.pod.label, 'en', { numeric: true })), c = swTurn(swPlan(), { bed: p }), L = swLasts(p), n = c && c.when;
    let h = trHead(p, 'Sowing', SW.bed[p][0], plural(rs.length, 'plant', 'plants') + ', renewed one at a time');
    h += '<div class="card"><p class="small" style="margin:0">' + esc(L.t) + '</p>' + swSrcLine(L.src.concat(SW.how[p] === 'runner' ? ['runner'] : [])) + '</div>';
    h += '<div class="block"><h3>What goes in next</h3><div class="card sw-next"><p style="margin:0"><b>' + esc(P.plants[p].name) + '</b><span class="small"> ' + esc(n == null ? '' : n <= swToday() ? 'Root one now.' : 'Root one about ' + swDate(n) + ', then one every ' + swGap(p) / 7 + ' weeks.') + '</span></p>' + swStartFacts(p) + '<div class="btnrow"><button class="btn small primary" data-act="swStart" data-bed="' + p + '">' + swVerb(p) + '</button></div>' + landBtn('swLand', ' data-bed="' + p + '"', 'sow:bed:' + p, true) + '</div></div>';
    h += '<div class="block"><h3>The oldest first</h3><div class="sw-list card">' + rs.map(r => '<button class="sw-it" data-act="swOpen" data-pod="' + r.pod.id + '"><span><b>' + esc(r.pod.label) + '</b><span class="small">' + esc(seatName(cur(r.pod), true)) + '</span></span><span class="small sw-r">' + esc(r.loud ? r.word.toLowerCase() : r.end ? swDone(r) : 'no date yet') + '</span></button>').join('') + '</div></div>';
    swShow(h, S);
  }
  /* One start in the year's plan. */
  const plDay = iso => DAYS[(dayNum(iso) + 4) % 7] + ', ' + fmtDate(iso);
  function plRowCard(r, bare) {
    const id = ' data-row="' + plKey(r) + '"', did = plDid(r), tip = SW.tip[r.p], own = swWaits((plTurns().find(c => c.row === plKey(r)) || {}).pod);
    return '<div class="card sw-next">' + (bare ? '' : '<div class="ph"><span class="gwrap">' + swPic(r.p) + '</span><div><b>' + esc(P.plants[r.p].name) + '</b><div class="small">' + esc('From ' + PL.name + '.') + '</div></div></div>') +
      swRows([[SW.how[r.p] ? 'Root one' : 'Start it', plDay(r.d)], ['Into the tower', plDay(r.up)], r.pick && ['First picking', 'By about ' + fmtDate(r.pick) + (r.pick.slice(0, 4) === r.d.slice(0, 4) ? '' : ', ' + r.pick.slice(0, 4))]]) + '<p class="small">' + esc(r.why) + '</p>' + plNotes(r) + (tip ? '<ul class="chs-why"><li class="i">' + esc(tip) + '</li></ul>' : '') +
      (did ? '<div class="btnrow"><button class="btn small" data-act="swCase" data-id="' + esc(did.id) + '">Started ' + fmtDate(did.d) + '</button></div>' : plOff(r) ? '<div class="btnrow"><button class="btn small" data-act="swRowOff"' + id + '>Put it back in the plan</button></div>' :
        '<div class="btnrow"><button class="btn small primary" data-act="swStart"' + id + '>' + swVerb(r.p) + '</button>' + (SW.bed[r.p] || own ? '' : '<button class="btn small" data-act="swElse"' + id + ' data-at="' + r.at + '">Something else</button>') + (plOn() && !own ? '<button class="btn small ghost" data-act="swRowOff"' + id + '>Skip it</button>' : '') + '</div>' + landBtn('swLand', id, 'sow:' + plKey(r), true)) + '</div>';
  }
  function plRowSheet(S) {
    const r = PL_ROW[S.row]; if (!r) { hideSheet(); return; }
    const bed = SW.bed[r.p], inn = bed ? null : layout(r.at[0], 'now')[r.at].pods[0];
    let h = trHead(r.p, cap1(PL.name), P.plants[r.p].name, 'For ' + (bed ? bed[1] : seatName(r.at, true)) + (plOn() ? '' : '. A proposal.')) + plRowCard(r, true);
    if (inn) { const x = swRun(inn), im = swStep(inn); h += '<div class="block"><h3>In that seat now</h3><button class="prow" data-act="swOpen" data-pod="' + inn.id + '"><span class="gwrap">' + swPic(inn.p) + '</span><span style="min-width:0"><span class="nm">' + esc(inn.label) + '</span><span class="wh" style="display:block">' + esc(x.word + (x.end ? ', ' + swEnds(x) : '')) + '</span></span><span class="go" aria-hidden="true">›</span></button><p class="small muted">' + esc(im && im.kind === 'move' ? 'Your map has it moving to ' + seatName(inn.plan, true) + ' on ' + fmtDate(im.day) + '.' : im ? 'Your map has it coming out on ' + fmtDate(im.day) + '.' : 'If it’s still giving when the new one is ready, the new one can wait about two weeks more.') + '</p></div>'; }
    h += '<div class="btnrow"><button class="btn small ghost" data-act="swPlan">‹ The whole plan</button></div>';
    swShow(h, S);
  }
  function plSheet(S) {
    if (!PL) { hideSheet(); return; }
    const on = plOn(), t = todayISO(), days = [...new Set(PL.rows.map(r => r.d))], asks = PL.rows.filter(r => r.seat === 'proposal').length, next = days.find(d => d >= t);
    let h = trHead('', 'Sowing', 'A plan for ' + PL.id, on ? 'You’re using it: the planner goes by these dates.' : 'A proposal. Nothing goes by it until you say so.');
    h += '<div class="card"><p class="small" style="margin:0">' + esc(PL.rows.length + ' starts, nearly all on the first Saturday of the month, so the Nursery has one busy day. Runners and cuttings are in it too. ' + asks + ' of them need a seat change you haven’t said yes to, and each says so. Using the plan changes what the planner tells you to start, never your maps.') + '</p><div class="btnrow" style="margin-top:10px">' + (on ? '<button class="btn small" data-act="swPlanOff">Stop using it</button>' : '<button class="btn primary" data-act="swPlanOn">Use this plan</button>') + '</div></div>';
    h += days.map(d => { const rs = PL.rows.filter(r => r.d === d), left = rs.filter(r => !plDid(r) && !plOff(r)).length; return '<details class="rules"' + (d === next ? ' open' : '') + '><summary>' + esc(plDay(d)) + ' <span class="count">· ' + (d < t && !left ? 'done' : rs.length + ' to start') + '</span></summary><div class="sw-list">' + rs.map(r => { const did = plDid(r); return '<button class="sw-it" data-act="swOpen" data-row="' + plKey(r) + '"><span><b>' + esc(P.plants[r.p].name) + '</b><span class="small">' + esc(SW.bed[r.p] ? SW.bed[r.p][1] : seatName(r.at, true)) + '</span></span><span class="small sw-r">' + (did ? 'started ' + fmtDate(did.d) : plOff(r) ? 'skipped' : r.seat === 'proposal' ? 'seat change' : r.if ? 'has a condition' : '') + '</span></button>'; }).join('') + '</div></details>'; }).join('');
    swShow(h, S);
  }
  function swCaseSheet(S) {
    const x = swOf(S.id); if (!x) { hideSheet(); return; }
    const pid = swPid(x), pl = P.plants[pid], s = swState(x), a = swAhead(pid, x), up = x.st === 'up', gone = x.st === 'gone', live = !up && !gone, id = ' data-id="' + esc(x.id) + '"';
    const rooted = ['runner', 'cut', 'live'].includes(x.how), c = pl && cubeOf(pid), how = (SW_HOW.find(y => y[0] === x.how) || ['', ''])[1];
    let h = trHead(pid, live ? 'In the dome or Nursery' : 'Sowing', swName(x), cap1(swHeads(x)) || 'No seat chosen yet');
    h += '<div class="card"><div class="btnrow"><span class="chip ' + (up ? 'ok' : gone ? '' : s.chip[1]) + '">' + (up ? 'Moved up' : gone ? 'Didn’t make it' : s.chip[0]) + '</span></div>' + swRows([
      [rooted ? 'Rooted' : 'Started', dayYear(x.d) + (how ? ', ' + how.replace(/^[A-Z]/, y => y.toLowerCase()) : '')],
      !rooted && (x.sp || live) && ['Sprouted', x.sp ? dayYear(x.sp) : 'Not yet. ' + (a && a.sp ? 'About ' + swSpan(a.sp) + '.' : '')],
      up ? ['Into the tower', dayYear(x.end)] : gone ? ['Given up', dayYear(x.end)] : a && ['Can move up', 'About ' + swDate(a.up)],
      !gone && a && a.first && ['First full picking', 'About ' + swSpan(a.first)]
    ]) + (live ? '<p>' + esc(s.say) + '</p>' : '') + '</div>';
    if (live) {
      h += '<div class="btnrow">' + (rooted || x.sp ? '' : '<button class="btn small primary" data-act="swSprout"' + id + '>It sprouted</button>') + '<button class="btn small' + (s.k === 'ready' ? ' primary' : '') + '" data-act="swUp"' + id + '>Move it up</button><button class="btn small" data-act="swGone"' + id + '>It didn’t make it</button></div>';
      if (c && x.how === 'cube' && !x.cube && c.n > 0) h += '<p class="small" style="margin:0">Your seed box says ' + plural(c.n, 'yCube', 'yCubes') + '. <button class="linkish" data-act="swCube"' + id + '>Take this one off the count</button></p>';
      const T = swTimes(pid, x.g), care = [SW.tip[pid], rooted ? '' : SW.soak, rooted || x.sp ? '' : SW.apart, x.how === 'live' ? '' : rooted ? SW.rooted : SW.ready].filter(Boolean);
      if (care.length) h += '<div class="block"><h3>While it waits</h3><ul>' + care.map(y => '<li>' + esc(y) + '</li>').join('') + '</ul>' + swSrcLine(rooted ? ['ready'].concat(T.how === 'runner' ? ['runner'] : []) : ['soak', 'food', 'leaves', 'ready']) + '</div>';
      h += landBtn('swLand', id, 'sow:' + x.id, true);
    } else if (up && POD[x.pod] && onTowerNow(POD[x.pod])) h += '<div class="btnrow"><button class="btn small" data-act="chSee" data-slot="' + cur(POD[x.pod]) + '">See ' + esc(POD[x.pod].label) + '</button></div>';
    h += '<div class="btnrow">' + (up ? '' : '<button class="btn small ghost" data-act="swEdit"' + id + '>Edit</button>') + '<button class="btn small ghost" data-act="swDel"' + id + '>Delete</button>' + (pl ? '<button class="btn small ghost" data-open="plant" data-pid="' + pid + '">Its page</button>' : '') + '</div>';
    swShow(h, S);
  }
  /* A new entry, or one to edit. A plant that isn't in the book goes in by name. */
  function swForm(pre) {
    const x = pre.id ? swOf(pre.id) : null, pod = pre.pod && POD[pre.pod], p = x ? (P.plants[x.p] ? x.p : '') : pre.p || '', at = x ? x.at || '' : pod ? swSeat(pod) : pre.at || '';
    swGo({ step: 'form', id: x ? x.id : '', row: pre.row || '', p, other: !!x && !p, name: x && !p ? swName(x) : '', g: x && x.g || 'greens', d: x ? x.d : todayISO(), how: x ? x.how || 'cube' : p ? swHow(p) : 'cube', to: x ? (swWaits(POD[x.is]) ? 'is:' + x.is : x.for && POD[x.for] ? 'pod:' + x.for : at ? 'at:' + at : '') : pod ? 'pod:' + pod.id : at ? 'at:' + at : swFor(p), sp: x && x.sp || '' });
  }
  /* The one pod the map has to sow of this plant, if there is one: most likely what it's for. */
  const swFor = p => { const l = swToSow().filter(y => y.p === p); return l.length === 1 ? 'is:' + l[0].id : ''; };
  /* How he'd most likely start it: a cutting or runner, a yCube he has, or his own seed. */
  const swHow = pid => { const c = cubeOf(pid); return SW.how[pid] || (c && c.n > 0 ? 'cube' : !hasCubes(pid) || seedsOf(pid).some(s => s.kind === 'pack' && !seedOut(s)) ? 'seed' : 'cube'); };
  function swFormSheet(S) {
    const t = todayISO(), y = addDays(t, -1), opt = (v, l, on) => '<option value="' + esc(v) + '"' + (on ? ' selected' : '') + '>' + esc(l) + '</option>', by = (a, b) => a.localeCompare(b, 'en', { numeric: true });
    const ids = Object.keys(P.plants).filter(id => P.plants[id].status !== 'micro' && !P.plants[id].mine).sort((a, b) => by(P.plants[a].name, P.plants[b].name));
    const pods = P.pods.filter(onTowerNow).sort((a, b) => by(a.label, b.label)), free = ['S', 'F'].reduce((l, tw) => l.concat(openSeats(tw)), []), q = (label, body, hint) => '<div class="ln-q"><span>' + label + (hint ? ' <i>' + hint + '</i>' : '') + '</span>' + body + '</div>';
    if (/^at:/.test(S.to) && !free.includes(S.to.slice(3))) free.push(S.to.slice(3));
    const sow = swToSow(), was = /^is:/.test(S.to) && POD[S.to.slice(3)]; if (was && !sow.includes(was)) sow.push(was);
    let h = trHead(S.p, 'Sowing', S.id ? 'Edit the entry' : 'Log something you started', 'Seeds, yCubes, runners and cuttings. Nothing on the map changes.') + '<div class="land tr-form">';
    h += '<label class="mu-note" for="swWho"><span>Which plant?</span><select id="swWho"><option value="">Choose…</option>' + ids.map(id => opt(id, P.plants[id].name, !S.other && S.p === id)).join('') + opt('+', 'One that isn’t in the book', S.other) + '</select></label>';
    if (S.other) h += '<label class="mu-note" for="swNm"><span>Its name</span><input id="swNm" type="text" maxlength="40" autocomplete="off" placeholder="Lemon verbena" value="' + esc(S.name) + '"></label>' + swChips('swChip', 'g', S.g, Object.keys(GROUP_SHORT).map(k => [k, GROUP_SHORT[k]]), 'What kind of plant');
    h += q('What did you start?', swChips('swChip', 'how', S.how, SW_HOW, 'What did you start'));
    h += q('Which day?', '<div class="tr-day"><input id="swStartDay" type="date" max="' + t + '" value="' + esc(S.d) + '" aria-label="The day"><div class="dchips"><button data-act="swChip" data-k="d" data-v="' + t + '" aria-pressed="' + (S.d === t) + '">Today</button><button data-act="swChip" data-k="d" data-v="' + y + '" aria-pressed="' + (S.d === y) + '">Yesterday</button></div></div>', 'About is fine.');
    h += '<label class="mu-note" for="swFor"><span>What is it for?</span><select id="swFor">' + opt('', 'Not decided yet', !S.to) + (sow.length ? '<optgroup label="Your map has it to sow">' + sow.map(p => opt('is:' + p.id, p.label + ' · ' + seatName(p.plan, true), S.to === 'is:' + p.id)).join('') + '</optgroup>' : '') + '<optgroup label="To follow a plant">' + pods.map(p => opt('pod:' + p.id, p.label + ' · ' + seatName(cur(p), true), S.to === 'pod:' + p.id)).join('') + '</optgroup><optgroup label="An open seat">' + free.map(s => opt('at:' + s, cap1(seatName(s, true)), S.to === 'at:' + s)).join('') + '</optgroup></select></label>';
    if (S.how === 'cube' || S.how === 'seed') h += q('Has it sprouted?', '<div class="tr-day"><div class="dchips"><button data-act="swChip" data-k="sp" data-v="" aria-pressed="' + !S.sp + '">Not yet</button><button data-act="swChip" data-k="sp" data-v="' + (S.sp || t) + '" aria-pressed="' + !!S.sp + '">Yes</button></div>' + (S.sp ? '<input id="swSpDay" type="date" min="' + esc(S.d) + '" max="' + t + '" value="' + esc(S.sp) + '" aria-label="The day it sprouted">' : '') + '</div>');
    h += '<div class="btnrow"><button class="btn primary" data-act="swSave">' + (S.id ? 'Save the changes' : 'Save it') + '</button><button class="btn ghost" data-act="swCancel">Cancel</button></div><p class="small muted mu-foot">It’s kept on this phone and in your backups.</p></div>';
    swShow(h, S);
  }
  function swSave() {
    const S = SHEET, t = todayISO(); if (!S || S.kind !== 'sow' || S.step !== 'form') return;
    const typed = String(S.name || '').replace(/\s+/g, ' ').trim().slice(0, 40), hit = S.other && typed ? Object.keys(P.plants).find(id => P.plants[id].status !== 'micro' && !P.plants[id].mine && P.plants[id].name.toLowerCase() === typed.toLowerCase()) : '', p = S.other ? hit || '' : S.p;
    if (!p && !(S.other && typed)) { toast('Say which plant it is first.'); const w = $(S.other ? 'swNm' : 'swWho'); if (w) w.focus(); return; }
    if (!swDay(S.d) || S.d > t) { toast('Pick today or an earlier day.'); return; }
    const x = S.id ? swOf(S.id) : { id: chId(), st: 'dome' }; if (!x) { hideSheet(); return; }
    ['p', 'name', 'g', 'for', 'at', 'is', 'sp'].forEach(k => { delete x[k]; });
    if (p) x.p = p; else Object.assign(x, { name: typed, g: S.g });
    x.d = S.d; x.how = S.how;
    const pod = /^pod:/.test(S.to) ? POD[S.to.slice(4)] : null, own = /^is:/.test(S.to) ? POD[S.to.slice(3)] : null; if (own) x.at = own.plan; else if (pod) { x.for = pod.id; x.at = swThen(pod); } else if (/^at:/.test(S.to)) x.at = S.to.slice(3);
    if (own && own.p === p) x.is = own.id; else if (P.pods.some(y => swWaits(y) && y.p === p)) x.is = '';
    if ((S.how === 'cube' || S.how === 'seed') && swDay(S.sp)) x.sp = S.sp < S.d ? S.d : S.sp > t ? t : S.sp;
    if (!S.id) { if (S.row) x.row = S.row; SOW.log.push(x); }
    swSaved(S.id ? 'Saved.' : 'Logged.'); swGo({ step: 'case', id: x.id });
  }
  /* What could go in a seat next: the book's own suggestions for it, the same ones Change this pod gives. */
  function swElseSheet(S) {
    const pod = POD[S.pod], at = pod ? swThen(pod) : parse(S.at) ? S.at : ''; if (!at) { hideSheet(); return; }
    const ref = S.row ? { at, row: S.row } : pod ? { pod: pod.id } : { at }, all = suggestFor(at, pod && onTowerNow(pod) ? pod.id : ''), best = all[0], idea = x => P.plants[x.pid].status === 'idea', ids = Object.keys(P.plants).filter(id => P.plants[id].status !== 'micro' && !P.plants[id].mine).sort((a, b) => P.plants[a].name.localeCompare(P.plants[b].name));
    const block = (title, arr) => arr.length ? '<div class="block"><h3>' + title + '</h3><div class="stack">' + arr.map(x => plantCard(x, Object.assign({ pid: x.pid }, ref), x === best, 'swNx')).join('') + '</div></div>' : '';
    let h = trHead(pod ? pod.p : '', 'Sowing', 'What goes in next?', seatTitle(at) + '. ' + ZONE[zoneOf(at)] + ', faces ' + facing(at) + '.');
    h += block('More of what you grow', all.filter(x => !idea(x)).slice(0, 5)) + block('New to your towers', all.filter(idea).slice(0, 3));
    h += '<label class="mu-note" for="swNxAny"><span>Or choose it yourself</span><select id="swNxAny"><option value="">Any plant in the book…</option>' + ids.map(id => '<option value="' + id + '">' + esc(P.plants[id].name) + '</option>').join('') + '</select></label>';
    h += '<div class="btnrow">' + (pod ? '<button class="btn small ghost" data-act="swOpen" data-pod="' + pod.id + '">‹ Back</button>' : '') + '</div>';
    swShow(h, S);
  }
  function swChose(pid) {
    const S = SHEET; if (!S || S.kind !== 'sow' || !P.plants[pid]) return;
    if (!POD[S.pod]) { swForm({ p: pid, at: S.at, row: S.row }); return; }
    swSet(S.pod, { nx: pid, skip: '' }); swSaved(P.plants[pid].name + ' is next for this seat. Tap ' + swVerb(pid) + ' the day you do.', 3200); swGo({ step: 'seat', pod: S.pod });
  }
  /* Moving it up: the seat it was started for, or another. Change this pod does the planting. */
  function swUpSheet(S) {
    const x = swOf(S.id); if (!x) { hideSheet(); return; }
    if (x.st !== 'dome') { swCaseSheet(Object.assign({}, S, { step: 'case' })); return; }   // its step was just ticked
    const pid = swPid(x), pl = P.plants[pid] && !P.plants[pid].mine ? P.plants[pid] : null, home = x.g === 'fruit' || (pl && pl.group === 'fruit') ? 'F' : 'S', seen = new Set();
    const go = (slot, ex) => Object.assign({ step: 'plant', slot, ex: ex || '', at: slot, how: 'picked', sow: x.id, from: 'dome' }, x.p && P.plants[x.p] ? { pid } : { pid: '', name: x.name, g: x.g || 'greens' });
    const row = (slot, sub, ex, first) => { seen.add(slot); return '<div class="chs-card noimg' + (first ? ' top' : '') + '"><span class="chs-t"><b>' + esc(seatTitle(slot)) + '</b><span class="small">' + esc(sub) + '</span></span><div class="btnrow"><button class="btn small' + (first ? ' primary' : '') + '" data-act="chGo"' + chAttrs(go(slot, ex)) + '>' + (ex ? 'Swap it in' : 'Plant it here') + '</button></div></div>'; };
    const inn = s => layout(s[0], 'now')[s].pods[0] || null, pod = x.for && POD[x.for], own = swWaits(POD[x.is]) ? POD[x.is] : null, m = own && MOVE_BY_POD[own.id], first = own ? '' : !x.row && pod && onTowerNow(pod) ? cur(pod) : parse(x.at) ? x.at : '', capped = s => { const c = layout(s[0], 'now')[s]; return !!(c.hold && c.hold.cap); };
    let h = trHead(pid, 'Sowing', 'Move up the ' + swName(x), x.how === 'live' ? 'A live plant can go in any time.' : ['runner', 'cut'].includes(x.how) ? SW.rooted : SW.ready);
    if (own) {   // its step on the map does it, once the seat is free
      const p = inn(own.plan), put = m ? '<button class="btn small primary" data-act="toggleMove" data-pod="' + own.id + '">' : '<button class="btn small primary" data-act="chDo"' + chAttrs({ what: 'move', pod: own.id, to: own.plan }) + '>';
      h += '<div class="block"><h3>The seat it’s for</h3>' + (p ? inTheWay(own.plan, p) : '<div class="chs-card noimg top"><span class="chs-t"><b>' + esc(seatTitle(own.plan)) + '</b><span class="small">' + esc('Your map has it down for this one.' + (capped(own.plan) ? ' The Cap comes off.' : '')) + '</span></span><div class="btnrow">' + put + 'Plant it here</button></div></div>') + '</div>';
    }
    if (first) { const p = inn(first); h += '<div class="block"><h3>The seat it’s for</h3>' + row(first, p ? p.label + ' is there now, and comes out.' : capped(first) ? 'A Cap is on it, and comes off.' : 'Open.', p ? p.id : '', true) + '</div>'; }
    if (SW.bed[pid]) h += '<div class="block"><h3>Swap it for the weakest</h3><p class="small">The oldest are first.</p><div class="stack">' + P.pods.filter(p => p.p === pid && onTowerNow(p)).map(swRun).sort((a, b) => (a.aim || 9e9) - (b.aim || 9e9)).map(r => row(cur(r.pod), r.pod.label + (r.end ? ', usually done ' + swDone(r) : '') + '.', r.pod.id)).join('') + '</div></div>';
    const open = own ? [] : pl ? rankSeats(pid).filter(y => !seen.has(y.slot)).slice(0, 4) : openSeats(home).filter(s => !seen.has(s)).slice(0, 4).map(slot => ({ slot, f: null }));
    if (open.length) h += '<div class="block"><h3>Open seats' + (pl ? ', best first' : '') + '</h3><div class="stack">' + open.map(y => y.f ? seatOpt(y, go(y.slot), 'Plant it here', false, 'chGo') : row(y.slot, 'Open.', '')).join('') + '</div></div>';
    else if (!first && !own && !SW.bed[pid]) h += '<div class="card small">No seat is open on the ' + (home === 'F' ? 'fruiting' : 'salad') + ' tower without taking a Cap off or pulling a plant.</div>';
    h += '<p class="small" style="margin:0">For any other seat, tap it on the tower and choose Change this pod. The book asks whether it’s this one.</p><div class="btnrow"><button class="btn small ghost" data-act="swCase" data-id="' + esc(x.id) + '">‹ Back</button></div>';
    swShow(h, S);
  }
  /* In Change this pod: which sowing a planting is, when one of that plant is in the dome. */
  function swMatch(S, pid, name) {
    const c = swDome().filter(x => swPid(x) === (pid || myPid(name))).sort((a, b) => (b.at === S.at ? 1 : 0) - (a.at === S.at ? 1 : 0) || (a.d < b.d ? -1 : 1));
    if (S.sow == null || (S.sow && !c.some(x => x.id === S.sow))) S.sow = c.length ? c[0].id : '';
    const from = S.from === 'dome' && swOf(S.sow); if (from) return '<p class="small chs-sub">' + esc('It’s the one you started on ' + fmtDate(from.d) + '.') + '</p>';
    return !c.length ? '' : '<div class="ln-q"><span>Is it one from the dome?</span>' + swChips('swWhich', 'sow', S.sow, c.map(x => [x.id, 'Started ' + fmtDate(x.d)]).concat([['', 'No, another one']]), 'Is it one from the dome') + '</div>';
  }
  function swUpped(id, did) {
    const x = swOf(id), e = did.map(i => MINE.log.find(y => y.id === i)).find(y => y && (y.k === 'plant' || (y.k === 'move' && y.from === 'sow'))); if (!x || !e) return;
    Object.assign(x, { st: 'up', end: e.d, pod: e.pod, at: e.at || e.to }, e.k === 'move' ? { is: e.pod } : {}); swSaved();
  }
  /* A planting he undid: what he'd moved up is back in the dome. */
  function swBack(pods) { const xs = SOW.log.filter(x => x.st === 'up' && pods.includes(x.pod)); if (!xs.length) return; xs.forEach(x => { x.st = 'dome'; delete x.end; delete x.pod; }); saveSow(); }

  function swBegin(ref) {
    const r = ref.row && PL_ROW[ref.row], bed = r ? !!SW.bed[r.p] : !!ref.bed, pod = r ? (bed ? null : (plTurns().find(c => c.row === ref.row) || {}).pod) : ref.pod && POD[ref.pod], pid = r ? r.p : ref.bed || (swWaits(pod) ? pod.p : pod ? swPick(pod) : ''); if (!P.plants[pid]) return null;
    const x = { id: chId(), p: pid, d: todayISO(), how: swHow(pid), st: 'dome' }, at = r && !bed ? r.at : pod ? swThen(pod) : ''; if (r) x.row = ref.row; if (pod) x[swWaits(pod) ? 'is' : 'for'] = pod.id; if (at) x.at = at;
    SOW.log.push(x); swSaved('Logged. ' + swState(x).say, 3200); return x;
  }
  function sowAct(act, a) {
    const d = a.dataset, t = todayISO(), x = d.id ? swOf(d.id) : null, S = SHEET && SHEET.kind === 'sow' ? SHEET : null, form = S && S.step === 'form' ? S : null, armed = w => { if (a.dataset.armed) return true; a.dataset.armed = '1'; a.textContent = w; return false; };
    const again = refreshSheet;   // whichever page is open: a plant's page has these buttons too
    if (act === 'swSee') { store.raw('sowseen', t); renderWatch(); if (sheetOpen()) hideSheet(true); showView('care', 'sowSec'); }
    else if (act === 'swNew') swForm(d.pid ? { p: d.pid } : {});
    else if (act === 'swStart') { const y = swBegin(d); if (y && S) swGo({ step: 'case', id: y.id }); else again(); }
    else if (act === 'swPlan') swGo({ step: 'plan' });
    else if (act === 'swPlanOn') { SOW.plan = { id: PL.id, off: [] }; swSaved('The planner goes by ' + PL.name + ' now. Your maps are as they were.', 3400); again(); }
    else if (act === 'swPlanOff') { SOW.plan = null; swSaved('Back to the estimates.'); again(); }
    else if (act === 'swRowOff') { if (!SOW.plan) return; const o = SOW.plan.off, on = o.includes(d.row); SOW.plan.off = on ? o.filter(y => y !== d.row) : o.concat([d.row]); swSaved(on ? 'Back in the plan.' : 'Skipped. It’s still listed in the plan, if you change your mind.', 3000); again(); }
    else if (act === 'swOpen') swGo(d.row ? { step: 'row', row: d.row } : d.bed ? { step: 'seat', bed: d.bed } : { step: 'seat', pod: d.pod });
    else if (act === 'swCase') swGo({ step: 'case', id: d.id });
    else if (act === 'swElse') swGo({ step: 'else', pod: d.pod || '', at: d.at || '', row: d.row || '' });
    else if (act === 'swNx') swChose(d.pid);
    else if (act === 'swSkip') { swSet(d.pod, { skip: d.v }); swSaved(d.v ? 'This seat is left out of the planner.' : 'Back in the planner.'); again(); }
    else if (act === 'swSay') {
      const pod = POD[d.pod], h = SOW.pods[d.pod] || {}; if (!pod) return;
      if (d.v === 'ok') { const off = !!S && !h.s && h.ok && ago(h.ok) < SW_OK; swSet(d.pod, { ok: off ? '' : t, s: '', sd: '', run: '' }); swSaved(off ? 'Taken off.' : 'Noted. The planner asks again in four weeks.'); }
      else { const off = h.s === d.v, B = swBorn(pod), r = swRun(pod); swSet(d.pod, off ? { s: '', sd: '', run: '' } : { s: d.v, sd: t, ok: '', run: B && B.x ? Math.max(1, swToday() - r.sp[1]) : '' }); swSaved(off ? 'Taken off.' : 'Noted. Its next plant is on the list to start now.'); }
      again();
    }
    else if (act === 'swDayOpen') { S.day = !S.day; S.as = (SOW.pods[S.pod] || {}).as || 'up'; again(); }
    else if (act === 'swAs') { S.as = d.v; if ((SOW.pods[S.pod] || {}).up) { swSet(S.pod, { as: d.v }); swSaved(); } again(); }
    else if (act === 'swDayClear') { swSet(S.pod, { up: '', as: '' }); S.day = false; swSaved('Back to what your maps say.'); again(); }
    else if (act === 'swSprout' && x) { x.sp = t; swSaved('Sprouted today. ' + swState(x).say, 3200); again(); }
    else if (act === 'swUp') swGo({ step: 'up', id: d.id });
    else if (act === 'swGone' && x) { if (!armed('Tap again: it didn’t make it')) return; Object.assign(x, { st: 'gone', end: t }); swSaved('Off the list. The planner says when to start another.', 3000); if (!S && !['change', 'trouble'].includes((SHEET || {}).kind)) again(); else if (POD[x.is || x.for]) swGo({ step: 'seat', pod: x.is || x.for }); else hideSheet(); }
    else if (act === 'swUndo' && x) { SOW.log = SOW.log.filter(y => y !== x); swSaved('Taken back.'); if (!S) again(); else if (POD[x.is || x.for]) swGo({ step: 'seat', pod: x.is || x.for }); else hideSheet(); }
    else if (act === 'swDel' && x) { if (!armed('Tap again to delete it')) return; SOW.log = SOW.log.filter(y => y !== x); swSaved('Deleted.'); if (S) hideSheet(); }
    else if (act === 'swEdit' && x) swForm({ id: x.id });
    else if (act === 'swCube' && x) { const c = cubeOf(swPid(x)); if (c && c.n > 0) { c.n--; saveSeeds(); x.cube = 1; swSaved(plural(c.n, 'yCube', 'yCubes') + ' left in the seed box.'); } again(); }
    else if (act === 'swChip' && form) { if (d.k === 'how') { form.how = d.v; if (d.v !== 'cube' && d.v !== 'seed') form.sp = ''; } else if (d.k === 'sp') form.sp = d.v && d.v < form.d ? form.d : d.v; else form[d.k] = d.v; again(); }
    else if (act === 'swSave') swSave();
    else if (act === 'swCancel') { if (form && form.id) swGo({ step: 'case', id: form.id }); else hideSheet(); }
    else if (act === 'swPace') { SOW.pace = +d.v; swSaved(plural(SOW.pace, 'start', 'starts') + ' every two weeks.'); }
    else if (act === 'swWhich') { if (SHEET && SHEET.kind === 'change') { SHEET.sow = d.v; refreshSheet(); } }
    else if (act === 'swLand') swLand(d);
  }
  /* The date boxes and lists in these sheets. */
  function sowPick(el) {
    const S = SHEET && SHEET.kind === 'sow' ? SHEET : null, v = el.value, t = todayISO(); if (!S) return false;
    if (el.id === 'swDay') { if (v && v <= t) { swSet(S.pod, { up: v, as: S.as || 'up' }); S.day = false; swSaved('Set. Its dates count from that day.'); } else if (v) toast('Pick today or an earlier day.'); refreshSheet(); }
    else if (el.id === 'swWho') { S.other = v === '+'; S.p = S.other ? '' : v; if (S.p) S.how = swHow(S.p); if (!S.id && (!S.to || /^is:/.test(S.to))) S.to = swFor(S.p); refreshSheet(); if (S.other) { const n = $('swNm'); if (n) n.focus(); } }
    else if (el.id === 'swStartDay') { if (v && v <= t) { S.d = v; if (S.sp && S.sp < v) S.sp = v; } refreshSheet(); }
    else if (el.id === 'swSpDay') { if (v && v >= S.d && v <= t) S.sp = v; refreshSheet(); }
    else if (el.id === 'swFor') S.to = v;
    else if (el.id === 'swNxAny') { if (v) swChose(v); }
    else return false;
    return true;
  }
  const swTask = pid => { const n = P.plants[pid].name; return SW.how[pid] ? (/^[aeiou]/i.test(n) ? 'Root an ' : 'Root a ') + n : 'Start the ' + n; };
  function swLand(d) {
    if (d.id) { const x = swOf(d.id), s = x && swState(x); if (x) landOpen({ t: 'Look at the ' + swName(x) + ' in the dome', due: s.at ? swISO(s.at) : '', why: 'the day to look', from: 'sow:' + x.id }); return; }
    const row = d.row && PL_ROW[d.row]; if (row) { landOpen({ t: swTask(row.p) + (SW.bed[row.p] ? '' : ' (for ' + seatName(row.at, true) + ')'), due: row.d > todayISO() ? row.d : '', why: 'the day in the plan', from: 'sow:' + d.row }); return; }
    const pod = POD[d.pod], pid = d.bed || (swWaits(pod) ? pod.p : pod ? swPick(pod) : ''), c = swTurn(swPlan(), d.bed ? { bed: d.bed } : { pod: d.pod }), n = c ? (c.when != null ? c.when : c.by) : null; if (!P.plants[pid]) return;
    landOpen({ t: swTask(pid) + (pod && swThen(pod) ? ' (for ' + seatName(swThen(pod), true) + ')' : ''), due: n != null && n > swToday() ? swISO(n) : '', why: 'the day to start it', from: 'sow:' + (d.bed ? 'bed:' + d.bed : pod.id) });
  }

  /* ----- On the seat, the plant's page, the map and the Today strip ----- */
  function swSeatRow(pod) {
    if (swWaits(pod)) {
      const x = swSown(pod), m = swStep(pod), n = x ? null : swWhen(pod, swRun(pod)), a = swAhead(pod.p), late = m && a && n != null && n <= swToday() && a.up > dayNum(m.day);
      return '<button class="sw-seat" data-act="' + (x ? 'swCase" data-id="' + esc(x.id) : 'swOpen" data-pod="' + pod.id) + '"><span><b>' + (x ? swState(x).chip[0] : 'Still to sow') + '</b><span class="small">' + esc(x ? 'Started ' + fmtDate(x.d) + '. ' + swState(x).say : n == null ? 'See when to start it.' : (n <= swToday() ? 'Start it now' : 'Start it about ' + swDate(n)) + (late ? '.' + (swSlow(a, dayNum(m.day)) || ' It can move up about ' + swDate(a.up) + '.') : (m ? ', to be ready for ' + fmtDate(m.day) : '') + '.')) + '</span></span><span class="go" aria-hidden="true">›</span></button>';
    }
    const h = swHeir(pod), heir = h ? ' ' + (h.label === pod.label ? 'A new one' : h.label) + (onTowerNow(h) ? ' took over, at ' + seatName(cur(h), true) : ' takes over at ' + seatName(h.plan, true)) + '.' : '';
    const r = swRun(pod), nx = swNext(pod.id), t = swToday(), row = plOn() && !nx ? plTurns().find(c => c.pod === pod) : null, n = SW.bed[pod.p] ? null : row ? row.when : swWhen(pod, r), say = nx ? 'The next one is in the dome: ' + swName(nx) + ', ' + (nx.sp ? 'sprouted ' + fmtDate(nx.sp) : 'started ' + fmtDate(nx.d)) + '.' : r.st === 'ever' ? 'It comes back after a cut.' : swWhy(r) + (h ? heir : n == null ? '' : n <= t ? ' Time to start the next one.' : ' Start the next one ' + (row ? 'on ' : 'about ') + swDate(n) + '.');
    return '<button class="sw-seat" data-act="swOpen" data-pod="' + pod.id + '"><span><b>' + esc(r.word) + '</b><span class="small">' + esc(say || 'Set the day it went in, and the book works out the rest.') + '</span></span><span class="go" aria-hidden="true">›</span></button>';
  }
  function swSeatOpen(slot) { const xs = swDome().filter(x => x.at === slot), own = xs.length ? null : swToSow().find(p => p.plan === slot); if (!xs.length && !own && layout(slot[0], 'now')[slot].next.length) return ''; if (own) return '<div class="block swb"><h3>Sowing</h3><p class="small">' + esc('Your map has ' + own.label + ' going here on ' + fmtDate(swStep(own).day) + '.') + '</p>' + swSeatRow(own) + '</div>'; return '<div class="block swb"><h3>' + (xs.length ? 'On its way here' : 'Sowing') + '</h3>' + (xs.length ? '<div class="stack">' + xs.map(x => swDomeCard(x, true)).join('') + '</div>' : '<div class="btnrow"><button class="btn small" data-act="swElse" data-at="' + slot + '">Start something for this seat</button></div>') + '</div>'; }
  function swPlantBlock(pid) {
    const pl = P.plants[pid]; if (!pl || pl.status === 'micro' || pl.mine) return '';
    const xs = swDome().filter(x => swPid(x) === pid), a = swAhead(pid), L = swLasts(pid);
    return '<div class="block swb"><h3>Sowing</h3>' + (xs.length ? '<div class="stack">' + xs.map(x => swDomeCard(x)).join('') + '</div>' : '') + '<div class="card">' + (a ? swRows([a.sp && ['If you start today', 'Sprouts about ' + swSpan(a.sp)], [a.sp ? 'Into the tower' : 'If you root one today', (a.sp ? 'About ' : 'Ready about ') + swDate(a.up)], a.first && ['First full picking', 'About ' + swSpan(a.first)]]) : '') + '<p class="small">' + esc((SW.tip[pid] ? SW.tip[pid] + ' ' : '') + L.t) + '</p>' + swSrcLine(L.src) + '<div class="btnrow" style="margin-top:10px"><button class="btn small" data-act="swNew" data-pid="' + pid + '">' + (SW.how[pid] ? 'I rooted one' : 'I started one') + '</button></div></div></div>';
  }
  /* The Age colors: a class and a word for a pod. */
  function swLens(pod) {
    const r = swRun(pod), nx = swNext(pod.id);
    return [SW_ST[r.st][2], nx ? 'next ✓' : r.out != null && !r.loud ? fmtDate(swISO(r.out)) : r.loud ? r.word.toLowerCase() : r.st === 'past' ? 'past' : r.st === 'ever' ? 'no end' : !r.end ? 'no date' : r.aim <= swToday() ? '~now' : '~' + fmtDate(swISO(r.aim))];
  }
  function swWatch() {
    const W = swPlan(), seen = store.get('sowseen', ''), out = [], n = swToday();
    if (W.now.length && !(swDay(seen) && ago(seen) < 7)) out.push('<button data-act="swSee"><b>Sowing:</b> ' + W.now.length + ' to start now, so the next plants are ready in time</button>');
    swDome().map(x => [x, swState(x)]).filter(([, s]) => ['ready', 'late', 'slow'].includes(s.k) && s.at != null && n >= s.at && n - s.at <= 21).slice(0, 3).forEach(([x, s]) => out.push('<button data-act="swCase" data-id="' + esc(x.id) + '"><b>' + (s.k === 'ready' ? 'Ready to move up?' : 'Sprouted yet?') + '</b> ' + esc(swName(x) + ', ' + (x.sp ? 'sprouted ' + fmtDate(x.sp) : 'started ' + fmtDate(x.d))) + '</button>'));
    return out;
  }
  /* What a note to Claude carries about a pod's dates. */
  const swFact = pod => { const r = swRun(pod), nx = swNext(pod.id), own = swWaits(pod) && swSown(pod); if (swWaits(pod)) return 'Sowing planner: ' + (own ? 'started ' + fmtDate(own.d) + (own.sp ? ', sprouted ' + fmtDate(own.sp) : '') : 'still to sow') + ', for ' + seatName(pod.plan, true) + (swStep(pod) ? ' on ' + fmtDate(swStep(pod).day) : '') + ', by the map.'; return 'Sowing planner: ' + (r.B ? 'went in ' + r.B.say.replace(/^(By|Between|About|Sown)/, y => y.toLowerCase()) : 'no day for when it went in') + '; ' + r.word.toLowerCase() + (r.end ? ', ' + swEnds(r) : '') + (swHeir(pod) ? '; ' + swHeir(pod).label + ' takes over' + (onTowerNow(swHeir(pod)) ? '' : ' at ' + seatName(swHeir(pod).plan, true) + ', by the map') : nx ? '; next one, ' + swName(nx) + ', started ' + fmtDate(nx.d) : '; nothing started to follow it') + '.'; };
  /* The link #sow, another open copy of the app, and an app left open overnight. */
  function swListen(start) {
    let day = todayISO(); const link = h => { if (h !== 'sow') return; if (sheetOpen()) hideSheet(true); showView('care', 'sowSec'); }, again = () => { if (SHEET && SHEET.kind === 'sow' && !midForm(SHEET)) refreshSheet(); };
    link(start); window.addEventListener('hashchange', () => link(location.hash.slice(1)));
    window.addEventListener('storage', e => { if (e.key !== 'pb:sow') return; loadSow(); renderToday(); renderTower(); if (!$('view-care').hidden) renderSow(); again(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden || day === todayISO()) return; day = todayISO(); renderDate(); renderAll(); again(); });
  }

  /* ----- The Forbidden Shelf: its own page, a sheet per plant, and a game ----- */
  const FB = P.forbidden;
  const FBI = {}; FB.items.forEach(x => { FBI[x.id] = x; });
  function frow(x) {
    return '<button class="frow" data-act="forbItem" data-id="' + x.id + '"><span class="gwrap">' + glyph(x.glyph, x.tint) + '</span><span class="ft"><b>' + esc(x.name) + '</b><span class="latin">' + esc(x.latin) + '</span><span class="chip ' + x.tone + '">' + esc(x.status) + '</span></span><span class="go" aria-hidden="true">›</span></button>';
  }
  function renderForbidden() {
    $('forbIntro').textContent = FB.intro;
    $('forbJumps').innerHTML = FB.shelves.map(sh => '<button data-jump="shelf-' + sh.id + '">' + esc(sh.name) + '</button>').join('');
    $('forbShelves').innerHTML = FB.shelves.map(sh => { const items = FB.items.filter(x => x.shelf === sh.id); return '<div class="sec" id="shelf-' + sh.id + '"><h3>' + esc(sh.name) + ' <span class="count">' + items.length + '</span></h3><p class="small" style="margin:-2px 0 0">' + esc(sh.blurb) + '</p><div class="flist">' + items.map(frow).join('') + '</div></div>'; }).join('');
    $('forbNote').textContent = FB.note;
    renderGame();
  }
  const WHY_LABEL = { towers: 'What’s going on', history: 'The story', poison: 'Why it’s on the shelf', maine: 'Why', glass: 'Why it’s on the shelf', reputation: 'Why it’s on the shelf' };
  function forbSheet(id) {
    const x = FBI[id]; if (!x) return;
    const sh = FB.shelves.find(v => v.id === x.shelf);
    const blk = (k, v) => v ? '<div class="block"><h3>' + k + '</h3><p>' + esc(v) + '</p></div>' : '';
    let h = '<div class="ph"><div class="gwrap">' + glyph(x.glyph, x.tint) + '</div><div><div class="eyebrow">Forbidden Shelf · ' + esc(sh.name) + '</div><h2 id="sheetTitle">' + esc(x.name) + '</h2><div class="latin">' + esc(x.latin) + '</div></div></div>';
    h += '<div><span class="chip fchip ' + x.tone + '">' + esc(x.status) + '</span></div>';
    h += blk('The law', x.law) + blk(WHY_LABEL[x.shelf], x.why) + blk('In a Gardyn?', x.gardyn);
    if (x.cat) h += '<div class="petnote"><b>For the cat.</b> ' + esc(x.cat) + '</div>';
    if (x.fun) h += '<p class="small fun">' + esc(x.fun) + '</p>';
    const pl = (x.plants || []).filter(q => P.plants[q]);
    if (pl.length) h += '<div class="block"><h3>' + (pl.some(q => P.plants[q].status === 'tower') ? 'On your towers' : 'In the Plant Book') + '</h3><div class="dome">' + pl.map(q => '<button data-open="plant" data-pid="' + q + '">' + plantGlyph(P.plants[q]) + esc(P.plants[q].name) + '</button>').join('') + '</div></div>';
    const list = FB.items.filter(i => i.shelf === x.shelf), k = list.indexOf(x);
    h += '<div class="btnrow fnav">' + (k > 0 ? '<button class="btn small ghost" data-act="forbItem" data-id="' + list[k - 1].id + '">‹ ' + esc(list[k - 1].name) + '</button>' : '<span></span>') + (k < list.length - 1 ? '<button class="btn small ghost" data-act="forbItem" data-id="' + list[k + 1].id + '">' + esc(list[k + 1].name) + ' ›</button>' : '') + '</div>';
    h += '<p class="src">' + esc(FB.note) + (x.src && x.src.length ? ' Sources: ' + x.src.map(v => '<a href="' + esc(v[1]) + '" target="_blank" rel="noopener">' + esc(v[0]) + '</a>').join(' · ') : '') + '</p>';
    showSheet(h, { kind: 'forb', id });
  }
  /* Legal in Maine? Ten cards a round, four answers, the best score kept on this phone. */
  const FGS = Object.assign({ best: null, plays: 0 }, store.get('fgame', {}));
  let FG = null;
  function fgRound() { const idx = FB.game.map((_, i) => i); for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; } FG = { q: idx.slice(0, 10), i: 0, score: 0, pick: null }; }
  const fgRight = (c, k) => k === c.a || (c.also || []).includes(k);
  function renderGame() {
    if (!FG) fgRound();
    const el = $('fgame'), A = FB.answers, L = {}; A.forEach(([k, l]) => { L[k] = l; });
    const best = FGS.best != null ? 'best ' + FGS.best + ' of 10' : 'ten cards a round';
    if (FG.i >= FG.q.length) {
      const v = FB.verdicts.find(([n]) => FG.score >= n);
      el.innerHTML = '<div class="fg-top"><span class="eyebrow">Legal in Maine?</span><span class="small fg-meta">' + esc(best) + '</span></div><p class="fg-q">' + FG.score + ' of ' + FG.q.length + ' right.</p><p class="fg-r">' + esc(v ? v[1] : '') + '</p><div class="btnrow"><button class="btn primary" data-act="fgNew">Deal ten more</button></div>';
      return;
    }
    const c = FB.game[FG.q[FG.i]];
    let h = '<div class="fg-top"><span class="eyebrow">Legal in Maine? · ' + (FG.i + 1) + ' of ' + FG.q.length + '</span><span class="small fg-meta">' + FG.score + ' right · ' + esc(best) + '</span></div>';
    h += '<p class="fg-q">' + esc(c.q) + '</p><div class="fg-a" role="group" aria-label="Your answer">' + A.map(([k, l]) => { let cls = 'fg-b'; if (FG.pick) { if (fgRight(c, k)) cls += ' right'; else if (k === FG.pick) cls += ' wrong'; } return '<button class="' + cls + '" data-act="fgPick" data-k="' + k + '"' + (FG.pick ? ' disabled' : '') + '>' + esc(l) + '</button>'; }).join('') + '</div>';
    if (FG.pick) {
      const ok = fgRight(c, FG.pick);
      h += '<p class="fg-r ' + (ok ? 'ok' : 'no') + '"><b>' + (ok ? (FG.pick === c.a ? 'Right.' : 'Close enough: ' + esc(L[c.a].toLowerCase()) + '.') : 'Not quite: ' + esc(L[c.a].toLowerCase()) + '.') + '</b> ' + esc(c.why) + '</p><div class="btnrow"><button class="btn small primary" data-act="fgNext">' + (FG.i === FG.q.length - 1 ? 'See your score' : 'Next card') + '</button><button class="btn small ghost" data-act="forbItem" data-id="' + c.item + '">Read the shelf entry</button></div>';
    }
    el.innerHTML = h;
  }

  /* ----- Parts and supplies (Care → Parts and supplies): Gardyn's catalog for a Home 3.0, read Dec 7, 2026 (src/supplies.js).
     Facts only, nothing stored: each product is a <details> card, so it opens without any state. ----- */
  function renderSupplies() {
    const SP = P.supplies, box = $('spSections'); if (!SP || box.dataset.done) return;
    const srcs = a => a && a.length ? '<p class="src">Sources: ' + a.map(v => '<a href="' + esc(v[1]) + '" target="_blank" rel="noopener">' + esc(v[0]) + '</a>').join(' · ') + '</p>' : '';
    const card = x => '<details class="sp-item" id="sp-' + x.id + '"><summary><span class="sp-s"><span class="sp-top"><b>' + esc(x.name) + '</b>' + (x.price ? '<span class="sp-price">' + esc(x.price) + '</span>' : '') + '</span>' +
      (x.tag ? '<span class="chip ' + esc(x.tag[1]) + '">' + esc(x.tag[0]) + '</span>' : '') + '<span class="sp-gist">' + esc(x.gist) + '</span></span><span class="sp-chev" aria-hidden="true">›</span></summary>' +
      '<div class="sp-body prose">' + x.body + srcs(x.src) + '</div></details>';
    $('spIntro').textContent = SP.intro;
    $('spShort').innerHTML = '<h4>Worth doing</h4><ul>' + SP.short.map(([a, b]) => '<li><b>' + esc(a) + '</b> ' + esc(b) + '</li>').join('') + '</ul>';
    $('spJumps').innerHTML = SP.sections.map(sc => '<button data-jump="sp-sec-' + sc.id + '">' + esc(sc.name) + '</button>').join('');
    box.innerHTML = SP.sections.map(sc => {
      const items = SP.items.filter(x => x.sec === sc.id);
      let h = '<div class="sec" id="sp-sec-' + sc.id + '"><h3>' + esc(sc.name) + (items.length ? ' <span class="count">' + items.length + '</span>' : '') + '</h3><p class="small" style="margin:-2px 0 0">' + esc(sc.blurb) + '</p>';
      if (sc.id === 'parts') h += '<div class="tbl-wrap"><table class="sp-parts"><thead><tr><th>Part</th><th>Gardyn’s price</th></tr></thead><tbody>' + SP.parts.map(([n, pr]) => '<tr><td>' + esc(n) + '</td><td class="pr">' + esc(pr) + '</td></tr>').join('') + '</tbody></table></div><p class="small" style="margin:0">' + esc(SP.notSold) + '</p>' + srcs(SP.partsSrc);
      if (items.length) h += '<div class="sp-list">' + items.map(card).join('') + '</div>';
      return h + '</div>';
    }).join('');
    $('spNote').textContent = SP.note;
    box.dataset.done = '1';
  }

  /* ----- Ideas ----- */
  let SCOUT = store.get('scout', {});
  const inScout = (id, pl, f) => f === 'all' ? true : f === 'short' ? !!SCOUT[id] : f === 'outside' ? !!pl.notGardyn : f === 'keeps' ? (givesOf(id) || {}).k === 'keeps' : (pl.fit || []).includes(f);
  function ideaCard(id, pl) {
    const g = pl.gb || {}, on = !!SCOUT[id], pet = P.pets[id], fv = pl.flav;
    return '<div class="idea' + (on ? ' starred' : '') + '"><button class="idea-main" data-open="plant" data-pid="' + id + '"><span class="gwrap">' + plantPic(id) + '</span><span style="min-width:0"><h4>' + esc(pl.name) + (pl.notGardyn ? ' <span class="og">outside Gardyn</span>' : '') + '</h4>' +
      (fv ? '<span class="fw">' + esc(fv.flavor.join(', ')) + (fv.texture && fv.texture[0] ? ' · ' + esc(fv.texture[0]) : '') + '</span>' : '') + '<p>' + esc(pl.why || '') + '</p><span class="chips">' +
      (() => { const gv = givesOf(id); return gv ? '<span class="chip gv-' + gv.k + '">' + HV.givesWord[gv.k] + '</span>' : ''; })() + (g.zone ? '<span class="chip z-' + g.zone + '">' + ZONE[g.zone] + '</span>' : '') + (/\d/.test(g.mature || '') ? '<span class="chip">' + esc(g.mature) + ' days</span>' : '') + (g.size && g.size !== '—' ? '<span class="chip">' + esc(g.size) + '</span>' : '') +
      (pet ? '<span class="chip' + (pet.toxic ? ' wait' : pet.unlisted ? '' : ' ok') + '">' + (pet.toxic ? 'cat: careful' : pet.unlisted ? 'cat: not listed' : 'cat-safe') + '</span>' : '') + '</span></span></button>' +
      '<button class="star" data-act="scoutStar" data-pid="' + id + '" aria-pressed="' + on + '" aria-label="' + (on ? 'Take ' + esc(pl.name) + ' off the shortlist' : 'Add ' + esc(pl.name) + ' to the shortlist') + '">' + (on ? '★' : '☆') + '</button></div>';
  }
  function renderIdeas() {
    const ideas = Object.entries(P.plants).filter(([, pl]) => pl.status === 'idea');
    const f = P.scoutFilters.some(([k]) => k === UI.scout) ? UI.scout : 'all';
    const starred = ideas.filter(([id]) => SCOUT[id]).length;
    $('scoutFilters').innerHTML = P.scoutFilters.map(([k, l]) => { const n = ideas.filter(([id, pl]) => inScout(id, pl, k)).length; return (k === 'short' && !n && f !== 'short') ? '' : '<button data-scout="' + k + '" aria-pressed="' + (f === k) + '">' + l + '<span class="n">' + n + '</span></button>'; }).join('');
    $('scoutCount').textContent = starred ? starred + ' starred' : ideas.length + ' ideas';
    const list = ideas.filter(([id, pl]) => inScout(id, pl, f)).sort((a, b) => ((SCOUT[b[0]] ? 1 : 0) - (SCOUT[a[0]] ? 1 : 0)) || a[1].name.localeCompare(b[1].name));
    $('ideaPlants').innerHTML = list.length ? list.map(([id, pl]) => ideaCard(id, pl)).join('') : '<div class="card small">Nothing starred yet. Tap ☆ on any idea to shortlist it.</div>';
    $('shelfCard').innerHTML = '<button class="fshelf" data-go="forbidden"><span class="fs-glyphs" aria-hidden="true">' + ['cannabis', 'foxglove', 'currants', 'lettuce', 'blue-lotus'].map(id => { const x = FBI[id]; return glyph(x.glyph, x.tint); }).join('') + '</span><span class="fs-t"><b>The Forbidden Shelf</b><span>' + FB.items.length + ' plants on six shelves: the controlled ones, the poison cabinet, what Maine bans, and what’s hiding on your own towers. Plus a game: Legal in Maine?</span></span><span class="go" aria-hidden="true">›</span></button>';
    $('gear').innerHTML = P.gear.map(g => '<div><b>' + esc(g.title) + '</b><p>' + esc(g.why) + '</p></div>').join('');
    $('questions').innerHTML = P.questions.map(q => '<div><b>' + esc(q.q) + '</b><p>' + esc(q.a) + '</p></div>').join('');
    $('watch').innerHTML = P.watch.map(w => '<div><b>' + esc(w.title) + '</b><p>' + esc(w.text) + '</p></div>').join('');
    $('aboutVersion').textContent = 'Version ' + APP_VERSION + (window.__BUILD__ ? ' · build ' + window.__BUILD__ : '');
    renderSeedBox(); renderGiveRule();
  }

  /* ----- DIY ----- */
  function trailState(id) { return TRAIL[id] || 'todo'; }
  function renderTrail() {
    const stops = P.trail; const firstOpen = stops.findIndex(s => trailState(s.id) !== 'done');
    const W = Math.max(200, Math.round(($('trail').clientWidth || 320) - 8));
    let h = '';
    stops.forEach((s, i) => {
      const st = trailState(s.id); const alt = i % 2 === 1;
      if (i > 0) { const prevDone = trailState(stops[i - 1].id) === 'done'; const x0 = 26, x1 = W - 26; const a = alt ? 'M' + x0 + ' 0 C ' + x0 + ' 24, ' + x1 + ' 16, ' + x1 + ' 40' : 'M' + x1 + ' 0 C ' + x1 + ' 24, ' + x0 + ' 16, ' + x0 + ' 40'; h += '<svg class="link' + (prevDone ? ' done' : '') + '" viewBox="0 0 ' + W + ' 40" preserveAspectRatio="none" aria-hidden="true"><path d="' + a + '"/></svg>'; }
      h += '<button class="stn ' + st + (alt ? ' alt' : '') + '" data-open="stop" data-id="' + s.id + '"><span class="node">' + (st === 'done' ? '✓' : i) + '</span><span style="min-width:0"><h4>' + esc(s.title) + '</h4><span class="when">' + esc(s.when) + (st === 'doing' ? ' · underway' : '') + '</span>' + (i === firstOpen ? '<br><span class="chip acc here">You are here</span>' : '') + '</span></button>';
    });
    $('trail').innerHTML = h;
  }
  const FOOT = Object.assign({ towers: 2, kwh: P.greener.kwh, rate: P.greener.rate }, store.get('foot', {}));
  let ATE = store.get('ate', []);
  const bowlsThisMonth = () => ATE.filter(a => a.d.slice(0, 7) === todayISO().slice(0, 7)).length;
  function paintFoot() {
    const kwh = FOOT.towers * FOOT.kwh, m = kwh * FOOT.rate, n = bowlsThisMonth();
    $('footOut').innerHTML = '<div class="stats"><div><span class="k">Electricity</span><span class="v">' + Math.round(kwh) + ' <small>kWh a month</small></span></div><div><span class="k">Costs</span><span class="v">$' + m.toFixed(2) + ' <small>a month</small></span></div><div><span class="k">A year</span><span class="v">$' + Math.round(m * 12) + '</span></div></div>' +
      '<p class="small" style="margin:0">' + esc(P.greener.heat) + '</p>' +
      (PRINTS.length ? (() => { const t = printTotals(); return '<p class="small" style="margin:0"><b>The printer so far:</b> ' + t.kwh.toFixed(2) + ' kWh, ' + usd(t.pow) + '. Switched off between runs, it stays that small.</p>'; })() : '') +
      '<p class="small" style="margin:0"><b>' + n + (n === 1 ? ' bowl' : ' bowls') + ' from the towers this month</b>' + (n ? ', each one a clamshell of greens that didn’t have to ride the ferry.' : '. Tap “We ate this” on the Salad tab and they’ll count here.') + '</p>';
    paintHarvest();
  }

  /* ----- The scoreboard: the month's harvest at store prices, against the month's power ----- */
  function renderHarvest() {
    const el = $('harvest'); if (!el) return;
    if (!el.dataset.ready) {
      el.dataset.ready = '1';
      el.innerHTML = '<div id="hvOut" class="stack"></div><details class="pset" id="hvSet"><summary>Store prices, and how it’s counted</summary>' +
        '<div class="fields">' + HV.prices.map(x => '<label for="hp-' + x.id + '">' + esc(x.label) + '<input id="hp-' + x.id + '" data-hprice="' + x.id + '" type="number" min="0" max="100" step="0.01" inputmode="decimal"></label>').join('') + '</div>' +
        '<p class="small" style="margin:0">These are the USDA’s national average advertised prices for Oct 23, 2026: sale prices, mostly, and a ferry ride cheaper than the island. Put in what you actually pay and the tally follows.</p>' +
        '<div class="list hv-notes">' + HV.prices.map(x => '<div><b>' + esc(x.label.split(',')[0]) + '</b><p>' + esc(x.note) + '</p></div>').join('') + '<div><b>Leafy pickings</b><p id="hvCal"></p></div><div><b>Not priced</b><p>' + esc(HV.unpriced) + '</p></div></div>' +
        '<div class="btnrow"><button class="btn small ghost" data-act="hpReset">Back to the USDA prices</button></div>' +
        '<p class="src" style="margin:0">Sources: ' + HV.src.map(s => '<a href="' + esc(s[1]) + '" target="_blank" rel="noopener">' + esc(s[0]) + '</a>').join(' · ') + '</p></details>';
      fillPrices();
      el.querySelectorAll('[data-hprice]').forEach(inp => inp.addEventListener('input', () => { const v = parseFloat(inp.value); if (isFinite(v) && v >= 0) PRICE[inp.dataset.hprice] = Math.min(100, v); store.set('hprice', PRICE); paintHarvest(); }));
    }
    paintHarvest();
  }
  function fillPrices() { HV.prices.forEach(x => { const i = $('hp-' + x.id); if (i) i.value = PRICE[x.id]; }); }
  function paintHarvest() {
    const el = $('hvOut'); if (!el) return;
    const today = todayISO(), ym = today.slice(0, 7), y = +ym.slice(0, 4), m = +ym.slice(5), t = tally(ym + '-01', today), pow = powerMonth();
    const dim = new Date(Date.UTC(y, m, 0)).getUTCDate(), dom = +today.slice(8);
    let run = 0, paid = null; Object.keys(t.byDay).sort().forEach(d => { run += t.byDay[d]; if (!paid && pow > 0 && run >= pow) paid = d; });
    const pct = pow > 0 ? Math.min(100, t.total / pow * 100) : 100, pace = dom >= 5 && t.total > 0 ? t.total / dom * dim : 0;
    let h = '<div class="hv-head"><span class="eyebrow">' + MONTHS_LONG[m - 1] + ' so far</span><span class="hv-big num">' + usd(t.total) + '</span><span class="small">of groceries from the towers, at store prices, against <b>' + usd(pow) + '</b> of power for the whole month</span></div>';
    h += '<div class="hv-bar" role="img" aria-label="' + Math.round(pct) + ' percent of the month’s power covered"><i style="width:' + pct.toFixed(1) + '%"></i></div>';
    h += '<p class="small" style="margin:0">' + (paid ? '<b>The towers paid for the month’s power on ' + fmtDate(paid) + '.</b> Everything since is ahead.' : t.total > 0 ? usd(Math.max(0, pow - t.total)) + ' to go to cover it.' + (pace ? ' On pace for about ' + usd(pace) + ' by the end of ' + MONTHS_LONG[m - 1] + '.' : '') : 'Nothing logged yet this month. Tick pods on the picking round and count fruit as you pick it.') + '</p>';
    const rows = [];
    if (t.leafOz > 0) rows.push(['Greens and herbs', ozStr(t.leafOz) + ', about ' + boxWord(t.leafOz / HV.boxOz) + ' · ' + plural(t.picks, 'picking', 'pickings'), usd(t.leafV)]);
    Object.keys(t.fruit).forEach(pid => { const x = t.fruit[pid]; rows.push([P.plants[pid] ? P.plants[pid].name : pid, x.n + ' ' + fw(pid, x.n), eachPrice(pid) > 0 ? usd(x.v) : 'not priced']); });
    if (rows.length) h += '<div class="hv-rows">' + rows.map(r => '<div><span>' + esc(r[0]) + '<small>' + esc(r[1]) + '</small></span><b class="num">' + esc(r[2]) + '</b></div>').join('') + '</div>';
    const past = [];
    for (let i = 1; i <= 6; i++) { const dt = new Date(Date.UTC(y, m - 1 - i, 1)), k = dt.getUTCFullYear() + '-' + String(dt.getUTCMonth() + 1).padStart(2, '0'), tt = tally(k + '-01', monthEnd(k)); if (tt.total > 0) past.push([dt.getUTCMonth(), tt.total]); }
    if (past.length) h += '<div class="hv-months"><span class="eyebrow">Earlier months, against ' + usd(pow) + ' of power</span>' + past.map(([mi, v]) => '<div><span>' + MONTHS_LONG[mi] + '</span><span class="num">' + usd(v) + '</span><span class="num ' + (v >= pow ? 'up' : 'down') + '">' + (v >= pow ? '+' : '−') + usd(Math.abs(v - pow)) + '</span></div>').join('') + '</div>';
    el.innerHTML = h;
    const cal = leafCal(), c = $('hvCal');
    if (c) c.textContent = 'Until you size a round, a leafy picking counts as about ' + ozStr(HV.leafOz.greens) + ' of greens, or ' + ozStr(HV.leafOz.herbs) + ' of an herb: a starting guess, not a measurement. ' + (cal.n >= 2 ? 'From the ' + cal.n + ' rounds you’ve sized, yours run about ' + (Math.round(cal.f * 10) / 10) + ' times that, so that’s what the unsized days use.' : 'Size two rounds on the picking round, by eye or on a kitchen scale, and the app goes by yours.');
  }
  function renderGreener() {
    const el = $('footprint');
    if (!el.dataset.ready) {
      el.dataset.ready = '1';
      el.innerHTML = '<div class="fields"><label for="fTow">Towers<input id="fTow" type="number" min="1" max="6" step="1" inputmode="numeric"></label><label for="fKwh">kWh per tower, per month<input id="fKwh" type="number" min="5" max="200" step="1" inputmode="numeric"></label><label for="fRate">Your rate, $ per kWh<input id="fRate" type="number" min="0.05" max="1" step="0.0001" inputmode="decimal"></label></div><div id="footOut" class="stack"></div><p class="small" style="margin:0">' + esc(P.greener.kwhNote) + '</p><p class="small" style="margin:0">' + esc(P.greener.rateNote) + '</p>';
      $('fTow').value = FOOT.towers; $('fKwh').value = FOOT.kwh; $('fRate').value = FOOT.rate;
      ['fTow', 'fKwh', 'fRate'].forEach(i => $(i).addEventListener('input', () => { FOOT.towers = Math.max(0, +$('fTow').value || 0); FOOT.kwh = Math.max(0, +$('fKwh').value || 0); FOOT.rate = Math.max(0, +$('fRate').value || 0); store.set('foot', FOOT); paintFoot(); }));
    }
    paintFoot(); renderHarvest();
    const ref = P.care.filter(c => /^refresh-/.test(c.id)), tank = P.greener.tank;
    const gal = ref.reduce((g, c) => g + tank * 30 / c.every, 0);
    $('waterCard').innerHTML = '<p style="margin:0"><b>About ' + Math.round(gal) + ' gallons a month</b> leave the towers at Tank Refresh time: ' + tank + ' gallons per Tank, ' + ref.map(c => esc(c.where.toLowerCase()) + ' every ' + everyText(c.every)).join(', ') + '.</p><p>' + esc(P.greener.water) + '</p>';
    const rows = a => a.map(([k, v]) => '<div><b>' + esc(k) + '</b><p>' + esc(v) + '</p></div>').join('');
    $('wasteList').innerHTML = rows(P.greener.waste); $('seedList').innerHTML = rows(P.greener.seeds); $('regrowList').innerHTML = rows(P.greener.regrow);
    $('greenSrc').innerHTML = 'Sources: ' + P.greener.src.map(x => '<a href="' + esc(x[1]) + '" target="_blank" rel="noopener">' + esc(x[0]) + '</a>').join(' · ');
  }
  function renderDIY() {
    renderGreener();
    renderPrinter();
    renderTrail();
    $('why').innerHTML = P.why.map(([t, x]) => '<div class="card"><h4>' + esc(t) + '</h4><p>' + esc(x) + '</p></div>').join('');
    $('fillList').innerHTML = P.fill.map(f => '<div><div class="rowtop"><b>' + esc(f.crop) + '</b><span class="chip">' + esc(f.cost) + ' each</span></div><p><span class="fillname">' + esc(f.fill) + '.</span> ' + esc(f.note) + '</p></div>').join('');
    $('briefTbl').innerHTML = '<tbody>' + P.brief.map(([k, v]) => '<tr><td class="k">' + esc(k) + '</td><td>' + esc(v) + '</td></tr>').join('') + '</tbody>';
    $('cleanPods').innerHTML = P.cleanPods;
    $('mediaList').innerHTML = P.media.map(m => '<div><div class="rowtop"><b>' + esc(m.name) + '</b><span class="chip' + (/Dries|Drier/.test(m.top) ? ' ok' : '') + '">' + esc(m.top) + '</span></div><p>' + esc(m.note) + '</p><div class="facts"><span>Water held <b class="num">' + esc(m.water) + '</b></span><span>Each <b class="num">' + esc(m.cost) + '</b></span></div></div>').join('');
    $('models').innerHTML = P.models.map(([t, u, n]) => '<div><b><a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(t) + '</a></b><p>' + esc(n) + '</p></div>').join('') + P.shop.map(([t, u, n]) => '<div><b><a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(t) + '</a></b><p>' + esc(n) + '</p></div>').join('');
    $('bench').innerHTML = P.bench.map(b => '<div><b>' + esc(b.title) + '</b><p>' + esc(b.text) + '</p>' + (/QR tags/.test(b.title) ? '<p><a class="btn small" href="' + SITE + 'tags.html" target="_blank" rel="noopener">Open the printable tags</a></p>' : '') + '</div>').join('');
    renderCalc();
  }
  const CALC = { slots: 60, rot: 2, ycube: 5.99, plug: 0.21, berries: 11 };
  function renderCalc() {
    const el = $('calc');
    if (!el.dataset.ready) {
      el.innerHTML = '<div class="fields">' +
        '<label for="cYc">yCube price<select id="cYc"><option value="5.99">$5.99, non-member with shipping</option><option value="4.99">$4.99, non-member, 11 or more ship free</option><option value="3.40">$3.40, member credit ($408 a year ÷ 120)</option><option value="1.99">$1.99, member extra yCube</option></select></label>' +
        '<label for="cPlug">Plug in the printed pod<select id="cPlug"><option value="0.21">Rapid Rooter, $0.21</option><option value="0.06">Jiffy-7C coir, $0.06</option><option value="0.16">Grodan A-OK rockwool, $0.16</option><option value="0.23">Root Riot, $0.23</option></select></label>' +
        '<label for="cRot">Plantings per pod per year<input id="cRot" type="number" min="1" max="6" step="1" value="2" inputmode="numeric"></label>' +
        '<label for="cBer">Strawberry pods on pebbles<input id="cBer" type="number" min="0" max="30" step="1" value="11" inputmode="numeric"></label>' +
        '</div><div class="bars" id="cBars"></div><div class="save" id="cSave"></div><p class="small" style="margin:0" id="cNote"></p>';
      el.dataset.ready = '1';
      ['cYc', 'cPlug', 'cRot', 'cBer'].forEach(id => $(id).addEventListener('input', renderCalc));
    }
    const yc = +$('cYc').value, plug = +$('cPlug').value; const rot = Math.max(1, Math.min(6, +$('cRot').value || 2)); const ber = Math.max(0, Math.min(30, +$('cBer').value || 0));
    const plantings = CALC.slots * rot;
    const ycYear = plantings * yc;
    const pods = 21, reprint = 5, leca = ber > 0 ? 12.05 : 0;
    const plugsYear = (CALC.slots - ber) * rot * plug;
    const ppYear1 = pods + leca + plugsYear, pp5 = pods + leca + plugsYear * 5 + reprint, yc5 = ycYear * 5;
    const max = Math.max(yc5, 1);
    const bar = (lbl, a, b) => '<div class="barrow"><span class="lbl">' + lbl + '</span><span class="track"><span class="b yc" style="width:' + (a / max * 100).toFixed(1) + '%"></span><span class="v">yCubes $' + Math.round(a).toLocaleString() + '</span><span class="b pp" style="width:' + Math.max(0.6, b / max * 100).toFixed(1) + '%"></span><span class="v">Printed pods $' + Math.round(b).toLocaleString() + '</span></span></div>';
    $('cBars').innerHTML = bar('First year', ycYear, ppYear1) + bar('Five years', yc5, pp5);
    $('cSave').innerHTML = 'Saves about <span>$' + Math.round(ycYear - ppYear1).toLocaleString() + '</span> the first year and <span>$' + Math.round(ycYear - plugsYear).toLocaleString() + '</span> a year after';
    $('cNote').textContent = 'Two towers, 60 pods, ' + plantings + ' plantings a year. Printed pods: 70 pods at 15 g of $20/kg PETG ($21 once, $5 of reprints over five years), ' + (ber ? 'one $12 bag of clay pebbles for the strawberries, ' : '') + 'and plugs for the other ' + (CALC.slots - ber) + ' pods. Seeds not counted on either side; the membership also buys Smart Watering.';
  }
  /* ----- The printer: a ledger where every print has to earn its plastic back ----- */
  const PR = P.printer;
  const PSET = Object.assign({ w: 75, kg: 20, yc: 5.99, plug: 0.21, casing: 4, wool: 4 }, store.get('printer', {}));
  let PRINTS = store.get('prints', []);
  const PODS = { seats: {}, past: 0 }; { const pz = store.get('podseats', {}); PODS.seats = pz.seats || {}; PODS.past = pz.past || 0; }
  const savePods = () => store.set('podseats', { seats: PODS.seats, past: PODS.past });
  const usd = n => (n < -0.005 ? '−$' : '$') + Math.abs(n).toFixed(Math.abs(n) >= 100 ? 0 : 2);
  const carbon = k => k < 1 ? Math.round(k * 1000) + ' g' : k.toFixed(k < 10 ? 2 : 1) + ' kg';
  const partCost = p => p.g / 1000 * PSET.kg + p.min / 60 * PSET.w / 1000 * FOOT.rate;
  const partCarbon = (p, ef) => p.g / 1000 * ef + p.min / 60 * PSET.w / 1000 * PR.grid;
  function printTotals() {
    const t = { g: 0, gBad: 0, kwh: 0, co2: 0, parts: 0, failed: 0, covers: 0, unknown: 0 };
    PRINTS.forEach(e => {
      const gg = e.n * e.g; t.g += gg; t.kwh += e.n * e.min / 60 * PSET.w / 1000;
      if (e.ok) { t.parts += e.n; if (e.part === 'cover') t.covers += e.n; } else { t.gBad += gg; t.failed += e.n; }
      const ef = PR.ef[e.mat]; if (ef == null) t.unknown += gg; else t.co2 += gg / 1000 * ef;
    });
    t.co2 += t.kwh * PR.grid; t.fil = t.g / 1000 * PSET.kg; t.pow = t.kwh * FOOT.rate; t.cost = t.fil + t.pow;
    return t;
  }
  function podTotals() { const s = Object.keys(PODS.seats); return { seats: s.length, S: s.filter(x => x[0] === 'S').length, F: s.filter(x => x[0] === 'F').length, plantings: PODS.past + s.reduce((a, x) => a + (PODS.seats[x].n || 0), 0) }; }
  function partPayback(p) {
    const cost = partCost(p);
    if (p.kind === 'ycube') {
      const save = PSET.yc - PSET.plug, m = save > 0 ? Math.max(1, Math.ceil(cost / save)) : '—', tr = Math.max(1, Math.ceil(p.g / Math.max(0.5, PSET.casing + PSET.wool)));
      return 'About ' + usd(cost) + ' to print. Money back at planting ' + m + ', trash by planting ' + tr + ', carbon at about planting ' + Math.ceil(partCarbon(p, PR.ef.petg) / PR.netPerPlanting) + ' (' + Math.ceil(partCarbon(p, PR.ef.rpetg) / PR.netPerPlanting) + ' in recycled PETG).';
    }
    if (p.kind === 'cap') return 'About ' + usd(cost) + ' to print, against ' + usd(PR.capEach) + ' for a Gardyn Cap ($29.99 for five): it pays back the day it goes in.';
    if (p.kind === 'repair') return 'About ' + usd(cost) + ' to print. It pays back by keeping a tower running: no overfilled Tank, no pump run dry.';
    return 'About ' + usd(cost) + ' to print, with nothing to replace.';
  }
  function podRow(slot) {
    const ps = PODS.seats[slot];
    if (!ps) return '<div class="podrow"><span class="small">In a yCube.</span><button class="btn small ghost" data-act="podMark" data-slot="' + slot + '">It’s in a printed pod</button></div>';
    return '<div class="podrow on"><span class="small"><b>Printed pod</b> since ' + esc(fmtDate(ps.since)) + ' · ' + ps.n + (ps.n === 1 ? ' planting' : ' plantings') + '</span><span class="btnrow"><button class="btn small" data-act="podReplant" data-slot="' + slot + '">Replanted +1</button>' + (ps.n > 0 ? '<button class="btn small ghost" data-act="podUndo" data-slot="' + slot + '" aria-label="Take one planting off">−1</button>' : '') + '<button class="btn small ghost" data-act="podOut" data-slot="' + slot + '">Take it out</button></span></div>';
  }
  function podChanged() { if (!$('view-towers').hidden) renderTower(); if (!$('view-diy').hidden) paintOff(); refreshSheet(); }
  function renderPrinter() {
    $('printRules').innerHTML = PR.rules.map(([t, x]) => '<div class="card"><h4>' + esc(t) + '</h4><p>' + esc(x) + '</p></div>').join('');
    $('printSkip').textContent = PR.skip;
    buildLog(); paintOff(); paintParts(); paintLogSum();
    const rows = a => a.map(([k, v]) => '<div><b>' + esc(k) + '</b><p>' + esc(v) + '</p></div>').join('');
    const sb = PR.standbyW * 24 * 30 / 1000 * FOOT.rate;
    $('printHabits').innerHTML = rows(PR.habits.map(([k, v]) => [k, v.replace('STANDBY', usd(sb))]));
    $('printScrap').innerHTML = rows(PR.scrap);
    $('printNot').textContent = PR.notCounted;
    $('printSrc').innerHTML = 'Sources: ' + PR.src.map(x => '<a href="' + esc(x[1]) + '" target="_blank" rel="noopener">' + esc(x[0]) + '</a>').join(' · ');
  }
  function paintOff() {
    const pt = podTotals(), t = printTotals();
    const net = pt.plantings * (PSET.yc - PSET.plug) + t.covers * PR.capEach - t.cost;
    const saved = pt.plantings * PR.netPerPlanting, pct = Math.round(pt.seats / 60 * 100);
    let h = '<div class="or-head"><div class="or-bar" role="img" aria-label="' + pt.seats + ' of 60 seats in printed pods"><i style="width:' + pct + '%"></i></div><p class="small" style="margin:0"><b class="num">' + pt.seats + '</b> of 60 seats in printed pods' + (pt.seats ? ' (salad ' + pt.S + ', fruiting ' + pt.F + ')' : ': every plant is still in a yCube') + '</p></div>';
    h += '<div class="stats"><div><span class="k">Plantings</span><span class="v">' + pt.plantings + ' <small>yCubes not bought</small></span></div><div><span class="k">Money</span><span class="v">' + usd(net) + ' <small>after printing</small></span></div><div><span class="k">Trash</span><span class="v">' + Math.round(pt.plantings * (PSET.casing + PSET.wool)) + ' g <small>kept out</small></span></div></div>';
    if (!PRINTS.length && pt.plantings) {
      h += '<p class="small" style="margin:0"><b>Carbon:</b> these plantings have saved about ' + carbon(saved) + '. Log the prints that made the pods, and this weighs their carbon against it.</p>';
    } else if (!t.co2 && !pt.plantings) {
      const pod = PR.parts[0];
      h += '<p class="small" style="margin:0"><b>Carbon:</b> a virgin-PETG pod starts about ' + carbon(partCarbon(pod, PR.ef.petg)) + ' of carbon in debt, plastic plus print power, and pays back about ' + carbon(PR.netPerPlanting) + ' each time it replaces a yCube. Recycled PETG halves the debt.</p>';
    } else {
      const left = Math.max(0, Math.ceil((t.co2 - saved) / PR.netPerPlanting)), cp = t.co2 ? Math.min(100, Math.round(saved / t.co2 * 100)) : 100;
      h += '<div class="cbal"><div class="or-bar c" role="img" aria-label="Carbon paid back: ' + cp + ' percent"><i style="width:' + cp + '%"></i></div><p class="small" style="margin:0"><b>Carbon:</b> printing so far ≈ ' + carbon(t.co2) + '; plantings have saved ≈ ' + carbon(saved) + '. ' + (left ? 'Paid back after about ' + left + ' more ' + (left === 1 ? 'planting' : 'plantings') + ' in printed pods.' : 'Paid back.') + (t.unknown ? ' Prints in “something else” aren’t counted.' : '') + '</p></div>';
    }
    h += '<p class="small muted" style="margin:0">Mark a seat when a printed pod goes in, from the Pods view on the map or any pod’s page, and tap Replanted each time it takes a new plant.</p>';
    $('offRock').innerHTML = h;
  }
  function paintParts() {
    $('printParts').innerHTML = PR.parts.map(p => '<div class="part"><div class="rowtop"><b>' + esc(p.name) + '</b><span class="chip ' + p.verdict[0] + '">' + esc(p.verdict[1]) + '</span></div><p>' + esc(p.what) + '</p><p class="pay">' + esc(partPayback(p)) + '</p><div class="facts"><span>About <b class="num">' + p.g + ' g</b></span><span><b class="num">' + p.min + ' min</b></span>' + (p.model ? '<span><a href="' + esc(p.model[1]) + '" target="_blank" rel="noopener">' + esc(p.model[0]) + '</a></span>' : '<span>' + (p.id === 'dipstick' ? 'No model needed' : 'No free model: the pod brief below') + '</span>') + '</div><p class="small how">' + esc(p.how) + '</p><div class="btnrow"><button class="btn small ghost" data-act="plogFor" data-part="' + p.id + '">Log a print of this</button></div></div>').join('');
  }
  function buildLog() {
    const el = $('printLog'); if (el.dataset.ready) return; el.dataset.ready = '1';
    const opt = (v, l) => '<option value="' + v + '">' + esc(l) + '</option>';
    el.innerHTML = '<div id="logSum" class="stack"></div><div class="btnrow"><button class="btn small primary" data-act="plogOpen">Log a print</button></div>' +
      '<div class="plform" id="plForm" hidden><div class="fields">' +
      '<label for="plPart">What<select id="plPart">' + PR.parts.map(p => opt(p.id, p.name)).join('') + opt('custom', 'Something else') + '</select></label>' +
      '<label for="plName" id="plNameL" hidden>Name it<input id="plName" type="text" maxlength="60" autocomplete="off"></label>' +
      '<label for="plN">How many<input id="plN" type="number" min="1" max="200" step="1" inputmode="numeric" value="1"></label>' +
      '<label for="plG">Grams each<input id="plG" type="number" min="0.1" max="2000" step="0.1" inputmode="decimal"></label>' +
      '<label for="plMin">Minutes each<input id="plMin" type="number" min="1" max="6000" step="1" inputmode="numeric"></label>' +
      '<label for="plMat">Filament<select id="plMat">' + PR.mats.map(([k, l]) => opt(k, l)).join('') + '</select></label>' +
      '<label for="plOk">How it went<select id="plOk">' + opt('1', 'Printed fine') + opt('0', 'Failed: into the scrap jar') + '</select></label>' +
      '</div><p class="small" style="margin:0">Use the grams and minutes your slicer shows before you print.</p><div class="btnrow"><button class="btn small primary" data-act="plogAdd">Add to the log</button><button class="btn small ghost" data-act="plogCancel">Cancel</button></div></div>' +
      '<div class="list plist" id="plList"></div>' +
      '<details class="pset"><summary>Your numbers</summary><div class="fields">' +
      '<label for="psW">Printer watts, printing<input id="psW" type="number" min="5" max="2000" step="1" inputmode="numeric"></label>' +
      '<label for="psKg">Filament, $ per kg<input id="psKg" type="number" min="1" max="200" step="0.01" inputmode="decimal"></label>' +
      '<label for="psYc">yCube price<select id="psYc">' + PR.ycOptions.map(([v, l]) => opt(v, l)).join('') + '</select></label>' +
      '<label for="psPlug">Plug in the pod<select id="psPlug">' + PR.plugOptions.map(([v, l]) => opt(v, l)).join('') + '</select></label>' +
      '<label for="psCas">yCube casing, grams<input id="psCas" type="number" min="0" max="50" step="0.1" inputmode="decimal"></label>' +
      '<label for="psWool">Rockwool plug, grams<input id="psWool" type="number" min="0" max="50" step="0.1" inputmode="decimal"></label>' +
      '</div><p class="small" style="margin:0">75 W is Bambu’s own measurement for the A1 mini printing PETG, and $20 a kilogram is PETG on sale. Gardyn doesn’t publish what a yCube weighs, so 4 grams each is a guess: weigh a dry, used casing and its wool on a kitchen scale and put your numbers in. Power uses your rate from the footprint above.</p></details>';
    $('plPart').addEventListener('change', plPrefill);
    ['psW', 'psKg', 'psYc', 'psPlug', 'psCas', 'psWool'].forEach(i => $(i).addEventListener('input', readSet));
    fillSet();
  }
  function fillSet() { $('psW').value = PSET.w; $('psKg').value = PSET.kg; $('psYc').value = String(PSET.yc); $('psPlug').value = String(PSET.plug); $('psCas').value = PSET.casing; $('psWool').value = PSET.wool; }
  function readSet() {
    const num = (id, d, lo, hi) => { const v = parseFloat($(id).value); return isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };
    PSET.w = num('psW', 75, 5, 2000); PSET.kg = num('psKg', 20, 1, 200); PSET.yc = num('psYc', 5.99, 0, 50); PSET.plug = num('psPlug', 0.21, 0, 5); PSET.casing = num('psCas', 4, 0, 50); PSET.wool = num('psWool', 4, 0, 50);
    store.set('printer', PSET); paintOff(); paintParts(); paintLogSum(); paintFoot();
  }
  const MAT = {}; PR.mats.forEach(([k, l]) => { MAT[k] = l; });
  const mins = m => m < 60 ? Math.round(m) + ' min' : (m / 60).toFixed(m < 600 ? 1 : 0).replace(/\.0$/, '') + ' h';
  function paintLogSum() {
    if (!$('logSum')) return;
    const t = printTotals();
    $('logCount').textContent = PRINTS.length ? PRINTS.length + (PRINTS.length === 1 ? ' entry' : ' entries') : '';
    $('logSum').innerHTML = !PRINTS.length ? '<p class="small" style="margin:0">Nothing logged yet. Log each batch as it comes off the plate: the app adds up the plastic, the power and the scrap, and the Off rockwool card weighs them against what the pods replace.</p>' :
      '<div class="stats"><div><span class="k">Printed</span><span class="v">' + t.parts + ' <small>' + (t.parts === 1 ? 'part' : 'parts') + (t.failed ? ', ' + t.failed + ' failed' : '') + '</small></span></div><div><span class="k">Filament</span><span class="v">' + Math.round(t.g) + ' g <small>' + usd(t.fil) + '</small></span></div><div><span class="k">Power</span><span class="v">' + t.kwh.toFixed(2) + ' <small>kWh, ' + usd(t.pow) + '</small></span></div></div>' +
      (t.gBad ? '<p class="small" style="margin:0"><b>Scrap jar:</b> ' + Math.round(t.gBad) + ' g of failed prints, ' + Math.round(t.gBad / t.g * 100) + '% of the filament so far.</p>' : '');
    $('plList').innerHTML = PRINTS.slice().reverse().map(e => '<div class="plrow' + (e.ok ? '' : ' bad') + '"><span><b>' + esc(e.name) + (e.n > 1 ? ' ×' + e.n : '') + '</b><span class="small">' + esc(fmtDate(e.d)) + ' · ' + Math.round(e.n * e.g * 10) / 10 + ' g ' + esc(MAT[e.mat] || '') + ' · ' + mins(e.n * e.min) + (e.ok ? '' : ' · failed') + '</span></span><button class="btn small ghost" data-act="plogDel" data-id="' + esc(e.id) + '">Delete</button></div>').join('');
  }
  function plPrefill() { const p = PR.parts.find(x => x.id === $('plPart').value); $('plNameL').hidden = !!p; if (p) { $('plG').value = p.g; $('plMin').value = p.min; } }
  function plOpen(part) {
    buildLog(); const f = $('plForm'); f.hidden = false;
    if (part) $('plPart').value = part;
    $('plN').value = 1; $('plOk').value = '1'; plPrefill();
    const top = f.getBoundingClientRect().top + window.scrollY - 90; window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }
  function plAdd() {
    const part = $('plPart').value, p = PR.parts.find(x => x.id === part);
    const n = Math.round(parseFloat($('plN').value)), g = parseFloat($('plG').value), m = parseFloat($('plMin').value);
    const name = p ? p.name : ($('plName').value || '').trim();
    if (!p && !name) { $('plName').focus(); toast('Give it a name.'); return; }
    if (!(n >= 1 && n <= 200)) { $('plN').focus(); toast('How many: 1 to 200.'); return; }
    if (!(g > 0 && g <= 2000)) { $('plG').focus(); toast('Grams each, from the slicer.'); return; }
    if (!(m > 0 && m <= 6000)) { $('plMin').focus(); toast('Minutes each, from the slicer.'); return; }
    PRINTS.push({ id: Date.now().toString(36), d: todayISO(), part, name: name.slice(0, 60), n, g: Math.round(g * 10) / 10, min: Math.round(m), mat: $('plMat').value, ok: $('plOk').value === '1' });
    PRINTS = PRINTS.slice(-500); store.set('prints', PRINTS);
    $('plForm').hidden = true; paintLogSum(); paintOff(); paintFoot(); toast($('plOk').value === '1' ? 'Logged.' : 'Logged, into the scrap jar.');
  }
  function stopSheet(id) {
    const s = P.trail.find(x => x.id === id); const i = P.trail.indexOf(s); const st = trailState(id);
    const h = '<div><div class="eyebrow">Beyond the yCube · stop ' + i + ' of ' + (P.trail.length - 1) + '</div><h2 id="sheetTitle">' + esc(s.title) + '</h2><div class="small">' + esc(s.when) + '</div></div><div class="card prose">' + s.body + '</div>' +
      '<div class="seg" role="group" aria-label="Status">' + [['todo', 'To do'], ['doing', 'Underway'], ['done', 'Done']].map(([k, l]) => '<button data-act="stop" data-id="' + id + '" data-st="' + k + '" aria-pressed="' + (st === k) + '">' + l + '</button>').join('') + '</div>';
    showSheet(h, { kind: 'stop', id });
  }
  function fixSheet(id) { const f = P.fixes.find(x => x.id === id), back = backTo(); showSheet('<div><div class="eyebrow">Fixes</div><h2 id="sheetTitle">' + esc(f.title) + '</h2><div class="small">' + esc(f.sub) + '</div></div>' + backBtn(back) + '<div class="card prose">' + f.body + '</div>', { kind: 'fix', id, back }); }

  /* ----- Salad: build a bowl ----- */
  const BOWL = store.get('bowl', []).filter(id => P.plants[id]);
  const SAVED = store.get('bowls', []);
  const MGSEL = store.get('mgsel', ['mg-spicy', 'mg-sango', 'mg-lemonbasil']);
  const saveBowl = () => store.set('bowl', BOWL);
  const bowlable = id => { const pl = P.plants[id]; return !!(pl && pl.flav && (pl.status === 'tower' || pl.status === 'micro')); };
  const AX = () => P.axes;
  function bowlTotals() { const t = {}; P.axes.forEach(([k]) => { t[k] = 0; }); BOWL.forEach(id => { const w = P.plants[id].flav.w || {}; Object.keys(w).forEach(k => { t[k] += w[k]; }); }); return t; }
  function dressingFor(t) {
    const has = id => BOWL.includes(id), D = P.dressings;
    const sourGreen = BOWL.some(id => (P.plants[id].flav.w.tang || 0) >= 2);
    if (t.sweet >= 4 && (has('ground-cherry') || has('yellow-cherry-tomato')) && t.pepper >= 1) return D.lime;
    if (t.tang >= 3 && sourGreen) return D.oil;
    if (t.sweet >= 4) return D.balsamic;
    if (t.earthy >= 3) return D.sherry;
    if ((has('green-tatsoi') || has('red-tatsoi')) && t.pepper + t.earthy >= 3) return D.sesame;
    if (t.pepper >= 3) return D.honeyLemon;
    if (t.cool >= 3 && (has('cucumber') || has('cucamelon') || has('dill'))) return D.yogurt;
    if (t.herbal >= 1 && (has('butterhead') || has('buttercrunch'))) return D.buttermilk;
    return D.dijon;
  }
  const TEXC = [['soft', /soft|tender|buttery|smooth|delicate|glossy/], ['crunch', /crunch|crisp|snappy|firm/], ['juicy', /juic|watery|succulent/], ['airy', /lacy|feather|frill/]];
  function textureLine() {
    const by = { soft: [], crunch: [], juicy: [], airy: [] };
    BOWL.forEach(id => { const pl = P.plants[id]; (pl.flav.texture || []).filter(x => !/bristly|stringy|tough|downy|sticky/.test(x)).forEach(x => TEXC.forEach(([k, re]) => { if (re.test(x) && !by[k].includes(pl.name)) by[k].push(pl.name); })); });
    const nm = a => a.length > 3 ? a.slice(0, 2).join(', ') + ' and ' + (a.length - 2) + ' more' : a.length === 3 ? a[0] + ', ' + a[1] + ' and ' + a[2] : a.join(' and ');
    const parts = [];
    if (by.soft.length) parts.push('soft from ' + nm(by.soft));
    if (by.crunch.length) parts.push('crunch from ' + nm(by.crunch));
    if (by.juicy.length) parts.push('juicy from ' + nm(by.juicy));
    if (by.airy.length) parts.push('airy from ' + nm(by.airy));
    return { text: parts.join('; '), crunch: by.crunch.length > 0 };
  }
  const ROLE_FILL = { base: ['butterhead', 'buttercrunch', 'green-salanova', 'romaine', 'perpetual-spinach'], crunch: ['romaine', 'purslane', 'green-salanova', 'cucumber', 'cucamelon'], pepper: ['nasturtium', 'red-tatsoi', 'green-tatsoi', 'mg-sango', 'mg-spicy'], tang: ['red-sorrel', 'purslane', 'cucamelon'], herb: ['dill', 'salad-burnet', 'mint', 'chocolate-mint'], color: ['lollo-rossa', 'bulls-blood', 'borage', 'nasturtium', 'red-tatsoi'] };
  function suggestions() {
    if (!BOWL.length) return [];
    const have = new Set(); BOWL.forEach(id => P.plants[id].flav.roles.forEach(r => have.add(r)));
    const out = [];
    ['base', 'crunch', 'tang', 'pepper', 'herb', 'color'].forEach(r => {
      if (have.has(r) || out.length >= 3) return;
      const cands = (ROLE_FILL[r] || []).filter(id => bowlable(id) && !BOWL.includes(id));
      if (!cands.length) return;
      const score = id => BOWL.reduce((n, b) => n + ((P.plants[b].flav.pairs || []).includes(id) ? 2 : 0) + ((P.plants[id].flav.pairs || []).includes(b) ? 2 : 0), 0);
      cands.sort((a, b) => score(b) - score(a));
      out.push([r, cands[0]]);
    });
    return out;
  }
  function pairHits() {
    const hits = [];
    for (let i = 0; i < BOWL.length; i++) for (let j = i + 1; j < BOWL.length; j++) {
      const a = P.plants[BOWL[i]], b = P.plants[BOWL[j]];
      if ((a.flav.pairs || []).includes(BOWL[j]) || (b.flav.pairs || []).includes(BOWL[i])) hits.push(a.name + ' + ' + b.name);
    }
    return hits;
  }
  const amount = v => v <= 0 ? 'none' : v < 1.5 ? 'a hint' : v < 3 ? 'some' : v < 5 ? 'plenty' : 'a lot';
  function renderBowl() {
    const t = bowlTotals();
    let h = '<div class="bowl-head"><div><div class="eyebrow">Tonight’s bowl</div><h4>' + (BOWL.length ? BOWL.length + (BOWL.length === 1 ? ' plant' : ' plants') : 'Empty') + '</h4></div>' + (BOWL.length ? '<button class="btn small ghost" data-act="bowlClear">Clear</button>' : '') + '</div>';
    if (!BOWL.length) h += '<p class="small" style="margin:0">Tap plants below, or make one of the house salads. The bowl shows its balance, its texture, any heads-ups and a dressing to match.</p>';
    else {
      h += '<div class="dome">' + BOWL.map(id => '<button data-act="bowlToggle" data-pid="' + id + '" aria-label="Remove ' + esc(P.plants[id].name) + '">' + plantGlyph(P.plants[id]) + esc(P.plants[id].name) + ' <small>✕</small></button>').join('') + '</div>';
      h += '<div class="balance">' + P.axes.map(([k, l]) => '<div class="ax"><span class="axl">' + l + '</span><span class="axt"><i class="ax-' + k + '" style="width:' + Math.min(100, t[k] / 6 * 100).toFixed(0) + '%"></i></span><span class="axv">' + amount(t[k]) + '</span></div>').join('') + '</div>';
      const tx = textureLine();
      h += '<p class="small" style="margin:8px 0 0"><b>Texture:</b> ' + esc(tx.text ? tx.text.replace(/^./, c => c.toUpperCase()) : 'Mixed') + '.' + (tx.crunch ? '' : ' <span class="nudge">Nothing crunchy yet.</span>') + '</p>';
      const hits = pairHits(); if (hits.length) h += '<p class="small" style="margin:4px 0 0"><b>Good together:</b> ' + esc(hits.slice(0, 3).join(' · ')) + (hits.length > 3 ? ' · and ' + (hits.length - 3) + ' more' : '') + '</p>';
      const flagged = BOWL.filter(id => P.plants[id].flav.flag);
      if (flagged.length) h += '<div class="warn" style="margin-top:8px"><b>Before you eat it</b><ul>' + flagged.map(id => { const fv = P.plants[id].flav; return '<li><b>' + esc(P.plants[id].name) + ', ' + esc(fv.flag) + ':</b> ' + esc((fv.warn || [''])[0]) + '</li>'; }).join('') + '</ul></div>';
      const d = dressingFor(t);
      h += '<div class="callout" style="margin-top:8px"><b>' + esc(d.name) + '.</b> ' + esc(d.how) + ' <span class="muted">' + esc(d.why) + '</span></div>';
      const sug = suggestions(); if (sug.length) h += '<div class="sug"><span class="small"><b>It could use:</b></span>' + sug.map(([r, id]) => '<button class="btn small" data-act="bowlToggle" data-pid="' + id + '">' + plantGlyph(P.plants[id]) + '+ ' + esc(P.plants[id].name) + ' <span class="muted">(' + esc(P.roles[r].name.toLowerCase()) + ')</span></button>').join('') + '</div>';
      h += '<div class="btnrow" style="margin-top:2px"><button class="btn small" data-act="bowlAte">We ate this</button><button class="btn small ghost" data-act="bowlShare">Share</button></div>';
      const nb = bowlsThisMonth(); if (nb) h += '<p class="small muted" style="margin:0">' + nb + (nb === 1 ? ' bowl' : ' bowls') + ' from the towers this month.</p>';
      h += '<div class="saverow"><input id="bowlName" class="search" placeholder="Name it to save it" aria-label="Bowl name" maxlength="60"><button class="btn small primary" data-act="bowlSave">Save</button></div>';
      h += mailSpot('bowl', '');
    }
    $('bowl').innerHTML = h;
    renderPickers();
  }
  function renderPickers() {
    const ids = Object.keys(P.plants).filter(bowlable);
    $('pickers').innerHTML = P.roleOrder.map(r => {
      const list = ids.filter(id => P.plants[id].flav.roles[0] === r);
      if (!list.length) return '';
      return '<div class="pick"><div class="pick-h"><span class="sw2 ax-' + r + '"></span><b>' + esc(P.roles[r].name) + '</b> <span class="muted small">' + esc(P.roles[r].hint) + '</span></div><div class="dome">' + list.map(id => '<button data-act="bowlToggle" data-pid="' + id + '" aria-pressed="' + BOWL.includes(id) + '">' + plantGlyph(P.plants[id]) + esc(P.plants[id].name) + '</button>').join('') + '</div></div>';
    }).join('');
  }
  function renderSaved() {
    $('saved').hidden = !SAVED.length;
    $('savedList').innerHTML = SAVED.map((b, i) => '<div><div class="rowtop"><b>' + esc(b.name) + '</b><span class="btnrow"><button class="btn small" data-act="bowlLoad" data-i="' + i + '">Load</button><button class="btn small ghost" data-act="bowlDel" data-i="' + i + '" aria-label="Delete ' + esc(b.name) + '">Delete</button></span></div><p>' + esc(b.plants.filter(id => P.plants[id]).map(id => P.plants[id].name).join(', ')) + '</p></div>').join('');
  }
  function renderHouse() {
    $('house').innerHTML = P.house.map(hs => '<div class="card house"><div class="rowtop"><h4>' + esc(hs.name) + '</h4><button class="btn small primary" data-act="bowlLoad" data-house="' + hs.id + '">Make this</button></div><div class="glyphs">' + hs.plants.map(id => P.plants[id] ? '<button data-open="plant" data-pid="' + id + '" title="' + esc(P.plants[id].name) + '" aria-label="' + esc(P.plants[id].name) + '">' + plantGlyph(P.plants[id]) + '</button>' : '').join('') + '</div><p class="small">' + esc(hs.plants.filter(id => P.plants[id]).map(id => P.plants[id].name).join(', ')) + '</p><p class="small"><b>Dressing:</b> ' + esc(hs.dressing) + '</p><p class="small muted">' + esc(hs.note) + '</p></div>').join('');
  }
  const VNAME = { keep: 'Keep', retry: 'Retry', retire: 'Retire' };
  function verdictSeg(pid) { const vd = (VERD[pid] || {}).v; return '<div class="seg sm" role="group" aria-label="Verdict on ' + esc(P.plants[pid].name) + '">' + Object.keys(VNAME).map(k => '<button data-act="verdict" data-pid="' + pid + '" data-v="' + k + '" aria-pressed="' + (vd === k) + '">' + VNAME[k] + '</button>').join('') + '</div>'; }
  function renderFlights() {
    $('flights').innerHTML = P.flights.map(f => {
      const ids = f.plants.filter(id => P.plants[id] && P.plants[id].status === 'tower'); if (ids.length < 2) return '';
      const rated = ids.filter(id => VERD[id]).length;
      return '<div class="card flight"><div class="rowtop"><h4>' + esc(f.name) + '</h4><span class="small muted">' + rated + ' of ' + ids.length + ' rated</span></div><p class="small">' + esc(f.note) + '</p><div class="list">' + ids.map(id => '<div class="fl-row"><button class="fl-name" data-open="plant" data-pid="' + id + '">' + plantGlyph(P.plants[id]) + '<span><b>' + esc(P.plants[id].name) + '</b><span class="small">' + esc(P.plants[id].flav.flavor.join(', ')) + '</span></span></button>' + verdictSeg(id) + '</div>').join('') + '</div></div>';
    }).join('');
  }
  function renderIsland() {
    $('islandSrc').innerHTML = 'Sources: ' + (P.islandSources || []).map(x => '<a href="' + esc(x[1]) + '" target="_blank" rel="noopener">' + esc(x[0]) + '</a>').join(' · ');
    $('island').innerHTML = P.island.map(x => '<div><div class="rowtop"><b>' + esc(x.name) + '</b><span class="glyphs sm">' + x.plants.filter(id => P.plants[id]).map(id => '<button data-open="plant" data-pid="' + id + '" title="' + esc(P.plants[id].name) + '" aria-label="' + esc(P.plants[id].name) + '">' + plantGlyph(P.plants[id]) + '</button>').join('') + '</span></div><p>' + esc(x.how) + '</p></div>').join('');
  }
  function nurseryNote() {
    const sow = P.moves.find(m => m.id === 'sow-beans'), b1 = P.moves.find(m => m.pod === 'bean-1');
    if (!sow || !b1 || isDone(b1)) return '';
    return (isDone(sow) ? 'The beans are sprouting in the Nursery now' : 'The beans are next in the Nursery') + ', by the Soak Method, which drains the base and leaves microgreen wicks dry. Pick a date after they move up to the tower, or use a second Nursery.';
  }
  function midDays(range) { const m = String(range).match(/(\d+)\D+(\d+)/); return m ? Math.round((+m[1] + +m[2]) / 2) : +range; }
  function renderPlanner() {
    const mgs = Object.keys(P.plants).filter(id => P.plants[id].status === 'micro');
    const el = $('mgPlan');
    if (!el.dataset.ready) { el.dataset.ready = '1'; $('mgDate').value = addDays(todayISO(), Math.max(14, ...MGSEL.filter(id => P.plants[id]).map(id => midDays(P.plants[id].gb.mature)))); $('mgDate').min = todayISO(); $('mgDate').addEventListener('change', renderPlanner); }
    $('mgChips').innerHTML = mgs.map(id => '<button data-act="mgPick" data-pid="' + id + '" aria-pressed="' + MGSEL.includes(id) + '">' + plantGlyph(P.plants[id]) + esc(P.plants[id].name.replace(' Microgreens', '')) + '</button>').join('');
    const target = $('mgDate').value || addDays(todayISO(), 14);
    const rows = MGSEL.filter(id => P.plants[id]).map(id => { const d = midDays(P.plants[id].gb.mature); return { id, d, start: addDays(target, -d) }; }).sort((a, b) => a.start < b.start ? -1 : 1);
    const today = todayISO();
    const nn = nurseryNote();
    el.innerHTML = (nn ? '<p class="small nudge" style="margin:0 0 8px">' + esc(nn) + '</p>' : '') + (rows.length ? '<div class="list">' + rows.map(r => '<div><div class="rowtop"><b>' + esc(P.plants[r.id].name) + '</b><span class="chip' + (r.start < today ? ' wait' : r.start === today ? ' due' : '') + '">' + (r.start < today ? 'Too late for this date' : r.start === today ? 'Start today' : 'Start ' + fmtDate(r.start)) + '</span></div><p>Harvests ' + esc(P.plants[r.id].gb.mature) + ' days after starting; planned at day ' + r.d + '.</p></div>').join('') + '</div><p class="small" style="margin:6px 0 0">' + rows.length + ' of the Nursery’s 10 squares.</p>' : '<p class="small">Pick a variety or two.</p>');
  }
  function renderMicroHow() {
    $('mgHow').innerHTML = P.microHow.map(([k, v]) => '<div><b>' + esc(k) + '</b><p>' + esc(v) + '</p></div>').join('');
    const mgs = Object.keys(P.plants).filter(id => P.plants[id].status === 'micro');
    const heat = id => { const w = P.plants[id].flav.w || {}; return (w.pepper || 0) >= 2 ? 'hot' : (w.herbal || 0) >= 1 && !w.pepper ? 'aroma' : 'mild'; };
    const auditionOf = id => Object.keys(P.audition).find(k => P.audition[k] === id);
    const row = id => { const pl = P.plants[id], au = auditionOf(id); return '<button class="prow" data-open="plant" data-pid="' + id + '"><span class="gwrap">' + plantPic(id) + '</span><span style="min-width:0"><span class="nm">' + esc(pl.name) + '</span><span class="fw" style="display:block">' + esc(pl.flav.flavor.join(', ')) + '</span><span class="wh" style="display:block">' + esc(pl.flav.kitchen) + (au && P.plants[au] ? ' <b class="aud">Audition for ' + esc(P.plants[au].name) + '</b>' : '') + '</span></span><span class="rt"><span class="days">' + esc(pl.gb.mature) + ' days</span></span></button>'; };
    $('mgList').innerHTML = [['hot', 'Hot and peppery'], ['mild', 'Mild'], ['aroma', 'Aromatic']].map(([g, l]) => { const ids = mgs.filter(id => heat(id) === g); return ids.length ? '<h4 class="mg-h">' + l + '</h4>' + ids.map(row).join('') : ''; }).join('');
  }
  function renderCautions() {
    $('cautions').innerHTML = P.cautions.map(([k, v]) => '<div><b>' + esc(k) + '</b><p>' + esc(v) + '</p></div>').join('') + '<div><p class="src" style="margin:0">Sources: ' + P.cautionSources.map(s => '<a href="' + esc(s[1]) + '" target="_blank" rel="noopener">' + esc(s[0]) + '</a>').join(' · ') + '</p></div>';
  }
  let saladReady = false;
  function renderSalad() {
    renderBowl(); renderSaved(); renderPlanner();
    renderFlights();
    if (!saladReady) { saladReady = true; renderHouse(); renderIsland(); renderMicroHow(); renderCautions(); }
  }

  /* ----- Picking round ----- */
  let PICK = store.get('pick', {});
  let VERD = store.get('verdict', {});
  const PICK_EVERY = 7;
  const pickable = p => { if (!parse(cur(p))) return false; const pl = P.plants[p.p]; return !!pl && ['greens', 'herbs', 'flowers'].includes(pl.group); };
  function pickList() { const today = dayNum(todayISO()); return P.pods.filter(pickable).map(p => { const last = PICK[p.id] || null; const days = last ? today - dayNum(last) : null; return { p, last, days, due: days === null || days >= PICK_EVERY }; }); }
  function setPicked(ids, on) {
    const today = todayISO();
    ids.forEach(id => {
      if (on) { PICK[id] = today; if (!HARV.some(h => h.k === 'leaf' && h.pod === id && h.d === today)) HARV.push({ d: today, pod: id, p: POD[id].p, k: 'leaf', n: 1 }); }
      else {
        HARV = HARV.filter(h => !(h.k === 'leaf' && h.pod === id && h.d === today));
        const prev = HARV.filter(h => h.k === 'leaf' && h.pod === id).map(h => h.d).sort().pop();
        if (prev) PICK[id] = prev; else delete PICK[id];
      }
    });
    store.set('pick', PICK); saveHarv();
  }

  /* ----- The harvest log: leafy pickings, fruit and flowers, and what they'd cost at the store ----- */
  const HV = P.harvest;
  const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  let HARV = store.get('harv', null);
  if (!Array.isArray(HARV)) {   // first run: one picking for each pod's last logged pick, so this month isn't blank
    HARV = []; Object.keys(PICK).forEach(id => { if (POD[id] && PICK[id]) HARV.push({ d: PICK[id], pod: id, p: POD[id].p, k: 'leaf', n: 1 }); });
    if (HARV.length) store.raw('harv', HARV);
  }
  let HAMT = store.get('hamt', {});
  let FLOW = store.get('flow', []);
  const PRICE = {};
  const priceDefaults = () => { HV.prices.forEach(x => { PRICE[x.id] = x.v; }); };
  priceDefaults(); Object.assign(PRICE, store.get('hprice', {}));
  const saveHarv = () => { HARV = HARV.slice(-6000); store.set('harv', HARV); };
  const saveFlow = () => { FLOW = FLOW.slice(-3000); store.set('flow', FLOW); };
  const saveHamt = () => store.set('hamt', HAMT);
  function harvestChanged() { renderToday(); refreshSheet(); paintHarvest(); if (!$('view-towers').hidden && UI.lens === 'pick') renderTower(); }
  const byD = (a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0;
  const plural = (n, a, b) => n + ' ' + (n === 1 ? a : b);
  const fw = (pid, n) => { const w = HV.fruitWord[pid] || ['fruit', 'fruit']; return n === 1 ? w[0] : w[1]; };
  const ozStr = oz => (oz < 10 ? Math.round(oz * 4) / 4 : Math.round(oz)).toString().replace(/\.25$/, '¼').replace(/\.5$/, '½').replace(/\.75$/, '¾').replace(/^0(?=[¼½¾])/, '') + ' oz';
  const boxWord = b => { const r = Math.round(b * 2) / 2; if (!r) return 'under half a box'; return (r === 0.5 ? '½' : String(r).replace(/\.5$/, '½')) + (r <= 1 ? ' box' : ' boxes'); };

  /* Leafy pickings: a starting guess per pod, scaled to your own sizing once you've sized two rounds. */
  const leafEst = h => (HV.leafOz[(P.plants[h.p] || {}).group] || HV.leafOz.greens) * (h.n || 1);
  const dayEst = d => HARV.reduce((s, h) => s + (h.k === 'leaf' && h.d === d ? leafEst(h) : 0), 0);
  function leafCal() {
    let a = 0, b = 0, n = 0;
    Object.keys(HAMT).forEach(d => { const est = dayEst(d); if (est > 0 && HAMT[d] > 0) { a += HAMT[d]; b += est; n++; } });
    return { f: n >= 2 ? Math.min(4, Math.max(0.25, a / b)) : 1, n };
  }
  const leafDay = (d, f) => HAMT[d] != null ? HAMT[d] : dayEst(d) * f;
  const ozPrice = () => (PRICE.greens || 0) / HV.boxOz;
  function eachPrice(pid) { const c = HV.prices.find(x => x.id === pid), v = PRICE[pid]; if (!c || !(v > 0)) return 0; return c.count ? v / c.count : c.pkgG ? v / c.pkgG * c.g : 0; }
  function monthEnd(ym) { const [y, m] = ym.split('-').map(Number); return ym + '-' + String(new Date(Date.UTC(y, m, 0)).getUTCDate()).padStart(2, '0'); }
  const powerMonth = () => FOOT.towers * FOOT.kwh * FOOT.rate;
  function tally(from, to) {
    const f = leafCal().f, days = new Set(), byDay = {};
    HARV.forEach(h => { if (h.k === 'leaf' && h.d >= from && h.d <= to) days.add(h.d); });
    Object.keys(HAMT).forEach(d => { if (d >= from && d <= to) days.add(d); });
    let leafOz = 0; days.forEach(d => { const oz = leafDay(d, f); leafOz += oz; byDay[d] = (byDay[d] || 0) + oz * ozPrice(); });
    const fruit = {}; let fruitV = 0;
    HARV.forEach(h => { if (h.k !== 'fruit' || h.d < from || h.d > to) return; const x = fruit[h.p] = fruit[h.p] || { n: 0, v: 0 }, v = h.n * eachPrice(h.p); x.n += h.n; x.v += v; fruitV += v; byDay[h.d] = (byDay[h.d] || 0) + v; });
    const picks = HARV.filter(h => h.k === 'leaf' && h.d >= from && h.d <= to).length;
    return { leafOz, leafV: leafOz * ozPrice(), fruit, fruitV, total: leafOz * ozPrice() + fruitV, picks, byDay };
  }

  /* Flowers to fruit. Each picked fruit is matched to the oldest logged flower that could have made it;
     a flower past the "give" day without fruit didn't set. Three matches, and your own timing takes over. */
  const median = a => { const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2); };
  function fruitModel(pid) {
    const R = HV.ripe[pid] || {}, flowers = [], picks = [];
    FLOW.filter(x => x.p === pid).sort(byD).forEach(x => { for (let i = 0; i < x.n; i++) flowers.push(x.d); });
    HARV.filter(h => h.k === 'fruit' && h.p === pid).sort(byD).forEach(h => { for (let i = 0; i < h.n; i++) picks.push(h.d); });
    const minLag = R.lo ? Math.max(3, Math.floor(R.lo / 2)) : 5, maxLag = R.give || 120;
    const used = flowers.map(() => false), lags = [];
    picks.forEach(pd => { const p = dayNum(pd); for (let i = 0; i < flowers.length; i++) { if (used[i]) continue; const lag = p - dayNum(flowers[i]); if (lag < minLag) break; if (lag > maxLag) continue; used[i] = true; lags.push(lag); break; } });
    const mine = lags.length >= 3 ? median(lags) : null;
    const win = mine ? { lo: Math.round(mine * 0.85), hi: Math.round(mine * 1.15), give: Math.max(R.give || 0, Math.round(mine * 1.6)), mid: mine } : R.lo ? { lo: R.lo, hi: R.hi, give: R.give, mid: Math.round((R.lo + R.hi) / 2) } : null;
    const today = dayNum(todayISO());
    const open = flowers.filter((d, i) => !used[i]).map(d => ({ d, age: today - dayNum(d) })).filter(x => x.age <= (win ? win.give : 120));
    const now = win ? open.filter(x => x.age >= win.lo) : [];
    const next = win && open.length ? addDays(open[0].d, win.mid) : null;
    return { pid, R, win, mine, lags: lags.length, open, now, next };
  }
  function fruitPlants() {
    const at = {}; P.pods.forEach(p => { const pl = P.plants[p.p], q = parse(cur(p)); if (pl && pl.group === 'fruit' && q) at[p.p] = Math.min(at[p.p] || 99, q.r); });
    return Object.keys(at).sort((a, b) => at[a] - at[b]);
  }
  const ripeNow = () => fruitPlants().map(fruitModel).filter(m => m.now.length);
  function fruitStatus(m) {
    const fl = n => plural(n, 'flower', 'flowers');
    if (m.now.length) return m.now.length + ' ' + fw(m.pid, m.now.length) + ' should be ripe' + (m.open.length > m.now.length ? ' · ' + (m.open.length - m.now.length) + ' more on the way' : '');
    if (m.open.length && m.next) return fl(m.open.length) + ' on the way · first ripe about ' + fmtDate(m.next);
    if (m.open.length) return fl(m.open.length) + ' since ' + fmtDate(m.open[0].d);
    return 'No flowers logged';
  }
  const todayN = (arr, pid, k) => arr.reduce((s, x) => s + (x.p === pid && x.d === todayISO() && (!k || x.k === k) ? x.n : 0), 0);
  function bump(kind, pid, by) {
    const today = todayISO(), arr = kind === 'flower' ? FLOW : HARV;
    let e = arr.find(x => x.p === pid && x.d === today && (kind === 'flower' || (x.k === 'fruit' && !x.pod)));
    if (!e && by > 0) { e = kind === 'flower' ? { d: today, p: pid, n: 0 } : { d: today, p: pid, k: 'fruit', n: 0 }; arr.push(e); }
    if (!e) return;
    e.n = Math.max(0, e.n + by);
    if (!e.n) arr.splice(arr.indexOf(e), 1);
    if (kind === 'flower') saveFlow(); else saveHarv();
  }
  function stepper(kind, pid, n, label, aria) {
    const a = esc(aria || label + ' today');
    return '<span class="step' + (n ? ' on' : '') + '">' + (label ? '<span class="st-l">' + label + '</span>' : '') + '<button class="st-b" data-act="' + kind + 'Del" data-pid="' + pid + '" aria-label="' + a + ': one fewer"' + (n ? '' : ' disabled') + '>−</button><span class="st-v num">' + n + '</span><button class="st-b" data-act="' + kind + 'Add" data-pid="' + pid + '" aria-label="' + a + ': one more">+</button></span>';
  }
  function fruitRow(pid) {
    const pl = P.plants[pid], m = fruitModel(pid);
    return '<div class="fr"><button class="fr-n" data-open="plant" data-pid="' + pid + '"><span class="gwrap">' + plantPic(pid) + '</span><span class="fr-t"><b>' + esc(pl.name) + '</b><span class="small' + (m.now.length ? ' ripe' : '') + '">' + esc(fruitStatus(m)) + '</span></span></button>' +
      '<span class="fr-b">' + stepper('flower', pid, todayN(FLOW, pid), 'Flowers') + stepper('fruit', pid, todayN(HARV, pid, 'fruit'), 'Picked') + '</span></div>';
  }
  function fruitBlock(pid) {
    const m = fruitModel(pid), R = m.R, ym = todayISO().slice(0, 7);
    const all = HARV.filter(h => h.k === 'fruit' && h.p === pid), month = all.filter(h => h.d.slice(0, 7) === ym).reduce((s, h) => s + h.n, 0), total = all.reduce((s, h) => s + h.n, 0);
    let h = '<div class="block fruitblk"><h3>Flowers and fruit</h3><div class="fr solo"><span class="fr-t"><span class="small' + (m.now.length ? ' ripe' : '') + '">' + esc(fruitStatus(m)) + '</span></span><span class="fr-b">' + stepper('flower', pid, todayN(FLOW, pid), 'Flowers') + stepper('fruit', pid, todayN(HARV, pid, 'fruit'), 'Picked') + '</span></div>';
    h += '<p class="small">' + (m.mine ? '<b>Your towers:</b> about ' + m.mine + ' days from flower to picking, from ' + m.lags + ' ' + fw(pid, m.lags) + '.' + (R.say ? ' The books say ' + esc(R.say) + '.' : '') : R.say ? '<b>Flower to ripe:</b> ' + esc(R.say) + '. ' + esc(R.src) + ' After three matched pickings, the app goes by your own.' : esc(R.sign || '')) + '</p>';
    if (total) h += '<p class="small" style="margin-top:4px"><b>Picked:</b> ' + month + ' this month, ' + total + ' in all' + (eachPrice(pid) > 0 ? ', about ' + usd(total * eachPrice(pid)) + ' at the store.' : '.') + '</p>';
    return h + '</div>';
  }
  function sizeBlock() {
    const d = todayISO(), have = HAMT[d], est = dayEst(d), cal = leafCal();
    if (!est && have == null) return '';
    const said = have != null ? 'You said ' + ozStr(have) + '.' : 'Until you say, it’s counted as about ' + ozStr(est * cal.f) + (cal.n >= 2 ? ', going by the rounds you’ve sized.' : ', a starting guess.');
    return '<div class="block size"><h3>How much came off today?</h3><p class="small">By eye, in 5-ounce boxes of salad greens. ' + said + '</p><div class="dchips">' + HV.sizes.map(b => '<button data-act="hSize" data-b="' + b + '" aria-pressed="' + (have != null && Math.abs(have - b * HV.boxOz) < 0.01) + '">' + boxWord(b) + '</button>').join('') + '</div><label class="last">Or weigh it <input id="hOz" type="number" min="0" max="400" step="0.1" inputmode="decimal" value="' + (have != null ? have : '') + '" aria-label="Today’s picking, in ounces"> oz' + (have != null ? ' <button class="btn small ghost" data-act="hSizeClear">Clear</button>' : '') + '</label></div>';
  }
  function tallyLine() {
    const ym = todayISO().slice(0, 7), t = tally(ym + '-01', todayISO()), pow = powerMonth();
    return '<b>' + MONTHS_LONG[+ym.slice(5) - 1] + ' so far: about ' + usd(t.total) + ' of groceries</b> from the towers, against ' + usd(pow) + ' of power for the month. <button class="linkish" data-go="diy" data-anchor="harvSec">Open the scoreboard</button>';
  }
  function pickSheet(focus) {
    const L = pickList(), today = todayISO();
    const order = x => { const q = parse(cur(x.p)); return (q.t === 'S' ? 0 : 100) + q.r * 3 + 'LCR'.indexOf(q.c); };
    L.sort((a, b) => order(a) - order(b));
    const fps = fruitPlants(), ripe = fps.map(fruitModel).filter(m => m.now.length);
    let h = '<div><div class="eyebrow">Picking round</div><h2 id="sheetTitle">What to pick</h2><p class="small" style="margin:4px 0 0">A pick about once a week keeps leafy plants from bolting or crowding the pod two rows up. Walk the tower top to bottom and tick each one as you go; fruit gets counted below.</p></div>';
    if (ripe.length) h += '<div class="callout ripe"><b>Should be ripe now:</b> ' + esc(ripe.map(m => m.now.length + ' ' + fw(m.pid, m.now.length)).join(', ')) + ', going by the flowers you logged. Color and feel decide.</div>';
    ['S', 'F'].forEach(t => {
      const rows = L.filter(x => parse(cur(x.p)).t === t); if (!rows.length) return;
      h += '<div class="block"><h3>' + esc(P.towers[t].name) + '</h3><div class="list picks">' + rows.map(x => { const pl = P.plants[x.p.p], done = x.last === today; return '<div class="pk' + (x.days !== null && x.days >= PICK_EVERY ? ' due' : '') + '"><span class="gwrap">' + plantPic(x.p.p) + '</span><span class="pk-t"><b>' + esc(x.p.label) + '</b><span class="small">' + esc(seatName(cur(x.p))) + ' · ' + (done ? 'picked today' : x.last ? 'picked ' + (x.days === 1 ? 'yesterday' : x.days + ' days ago') : 'not logged') + '</span></span><button class="tick" data-act="pickToggle" data-pod="' + x.p.id + '" aria-pressed="' + done + '" aria-label="Picked ' + esc(x.p.label) + ' today"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button></div>'; }).join('') + '</div></div>';
    });
    h += L.length ? '<div class="btnrow"><button class="btn primary" data-act="pickAll">Picked them all today</button></div>' + sizeBlock() : '<div class="card small">Nothing leafy on the towers right now.</div>';
    if (fps.length) h += '<div class="block" id="fruitSec"><h3>Flowers and fruit</h3><p class="small">Count flowers as they open (the pollinating round is a good time) and fruit as you pick it. The app works out when each should be ripe, and learns your towers’ own timing.</p><div class="list fruits">' + fps.map(fruitRow).join('') + '</div></div>';
    h += '<div class="callout tally">' + tallyLine() + '</div><div class="btnrow"><button class="btn small" data-act="shareCard">Share tonight’s picture</button><button class="btn small ghost" data-act="lnPick">Send to The Landing</button></div>';
    showSheet(h, { kind: 'pick' });
    if (focus === 'fruit' && $('fruitSec')) { const s = $('sheet'); s.scrollTop = Math.max(0, $('fruitSec').offsetTop - 12); }
  }
  const AGO = [[0, 'Today'], [3, 'A few days ago'], [7, 'A week ago'], [14, 'Two weeks ago'], [30, 'A month or more']];
  function catchSheet() {
    const un = P.care.filter(c => careStatus(c).state === 'none');
    let h = '<div><div class="eyebrow">Care</div><h2 id="sheetTitle">When did you last…</h2><p class="small" style="margin:4px 0 0">Rough is fine: the app only needs a starting point. You can fix any date later on the Care tab.</p></div>';
    h += un.length ? '<div class="stack">' + un.map(c => '<div class="card"><h4>' + esc(c.title) + '</h4><div class="small muted">' + esc(c.where) + ' · every ' + everyText(c.every) + '</div><div class="dome" style="margin-top:8px">' + AGO.map(([d, l]) => '<button data-act="catchSet" data-id="' + c.id + '" data-d="' + d + '">' + l + '</button>').join('') + '</div></div>').join('') + '</div>' : '<div class="card"><b>All caught up.</b><p class="small">Every job has a date now.</p></div>';
    showSheet(h, { kind: 'catch' });
  }
  function copyLink(slot) {
    const url = SITE + '#seat-' + slot;
    const shown = () => toast(url.replace('https://', ''));
    try { navigator.clipboard.writeText(url).then(() => toast('Link copied: #seat-' + slot), shown); } catch (e) { shown(); }
  }
  function openSeat(slot) {
    UI.tower = slot[0]; UI.mode = 'now'; saveUI(); showView('towers');
    const cell = layout(slot[0], 'now')[slot]; if (!cell) return;
    if (cell.pods.length) openPod(cell.pods[0].id); else seatSheet(slot);
  }

  /* ----- Sheet ----- */
  let SHEET = null;
  const sheetOpen = () => !$('sheet').hidden;
  function showSheet(html, state) {
    const s = $('sheet'), b = $('sheetBack');
    const was = sheetOpen() && s.classList.contains('show');   // not one on its way out
    $('sheetIn').innerHTML = html; SHEET = state || {}; s.classList.toggle('tall', !!SHEET.tall);
    s.hidden = false; b.hidden = false;
    if (!was) { s.scrollTop = 0; requestAnimationFrame(() => { s.classList.add('show'); b.classList.add('show'); }); try { history.pushState({ sheet: 1 }, '', location.href); } catch (e) {} }
    const t = $('sheetTitle'); if (t && !was) { t.setAttribute('tabindex', '-1'); try { t.focus({ preventScroll: true }); } catch (e) {} }
  }
  function hideSheet(fromPop) {
    const s = $('sheet'), b = $('sheetBack');
    mailDraft();   // half a note to Claude is kept, however he leaves it
    s.classList.remove('show'); b.classList.remove('show'); SHEET = null;
    if (MU.open && MU.open !== 'box') { MU.open = null; MU.busy = false; }
    setTimeout(() => { if (!SHEET) { s.hidden = true; b.hidden = true; $('sheetIn').innerHTML = ''; phFree(); } }, 230);
    $('lightbox').hidden = true;
    if (!fromPop && history.state && history.state.sheet) { try { history.back(); } catch (e) {} }
  }
  function refreshSheet() {
    if (!SHEET) return; const top = $('sheet').scrollTop;
    if (SHEET.kind === 'plant') plantSheet(SHEET.pid, SHEET.podId);
    else if (SHEET.kind === 'stop') stopSheet(SHEET.id);
    else if (SHEET.kind === 'pick') pickSheet();
    else if (SHEET.kind === 'catch') catchSheet();
    else if (SHEET.kind === 'doctor') doctorSheet(SHEET.id);
    else if (SHEET.kind === 'seat') seatSheet(SHEET.slot);
    else if (SHEET.kind === 'forb') forbSheet(SHEET.id);
    else if (SHEET.kind === 'change') changeSheet(SHEET);
    else if (SHEET.kind === 'land') landSheet(SHEET);
    else if (SHEET.kind === 'mail') mailSheet(SHEET);
    else if (SHEET.kind === 'mailkey') mailKeySheet(SHEET);
    else if (SHEET.kind === 'trouble') troubleSheet(SHEET);
    else if (SHEET.kind === 'gnat') gnatSheet();
    else if (SHEET.kind === 'sow') sowSheet(SHEET);
    $('sheet').scrollTop = top;
  }

  /* ----- Toast ----- */
  let toastT; function toast(msg, ms) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), ms || 2000); }

  /* ----- Views ----- */
  const VIEWS = ['towers', 'plants', 'salad', 'care', 'ideas', 'diy', 'forbidden', 'supplies'];
  function showView(v, anchor) {
    if (!VIEWS.includes(v)) v = 'towers';
    VIEWS.forEach(k => { $('view-' + k).hidden = (k !== v); });
    const tabV = v === 'forbidden' ? 'ideas' : v === 'supplies' ? 'care' : v;
    document.querySelectorAll('.tab').forEach(t => t.setAttribute('aria-selected', t.dataset.view === tabV ? 'true' : 'false'));
    if (v === 'forbidden') renderForbidden();
    if (v === 'supplies') renderSupplies();
    if (v === 'plants') renderPlants();
    if (v === 'care') renderCare();
    if (v === 'ideas') renderIdeas();
    if (v === 'diy') renderDIY();
    if (v === 'salad') renderSalad();
    if (v === 'towers') { renderToday(); renderTip(); renderTower(); }
    if (location.hash !== '#' + v) { try { history.replaceState(history.state, '', '#' + v); } catch (e) {} }
    const el = anchor ? $(anchor) : null;
    if (el) { const top = el.getBoundingClientRect().top + window.scrollY - 70; window.scrollTo({ top: Math.max(0, top), behavior: 'auto' }); }
    else window.scrollTo({ top: 0, behavior: 'auto' });
  }
  function renderAll() { renderToday(); renderTower(); if (!$('view-care').hidden) renderCare(); if (!$('view-plants').hidden) renderPlants(); }

  /* ----- Boxes: preview copy, install, news ----- */
  const SITE = 'https://hectrvictorious.github.io/Gardyn-Plant-Book/';
  const standalone = () => window.matchMedia && (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true);
  let deferredInstall = null;
  function setupBoxes() {
    if (!window.__STANDALONE_SITE__) {
      $('movedBox').innerHTML = '<b>This is the preview copy</b><div class="small">The phone app lives at <a href="' + SITE + '" target="_blank" rel="noopener">hectrvictorious.github.io/Gardyn-Plant-Book</a>. Open it on your phone and add it to your home screen. Ticks and notes saved here stay in this browser.</div>';
      $('movedBox').hidden = false;
      return;
    }
    const box = $('installBox');
    if (standalone() || store.get('installLater', false)) return;
    window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; box.hidden = false; $('installBtn').hidden = false; });
    const iOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
    if (iOS) { $('installHint').textContent = 'On iPhone: tap Share, then Add to Home Screen. It opens like an app, with no address bar.'; $('installBtn').hidden = true; box.hidden = false; }
    $('installBtn').addEventListener('click', async () => { if (!deferredInstall) return; deferredInstall.prompt(); try { await deferredInstall.userChoice; } catch (e) {} deferredInstall = null; box.hidden = true; });
    $('installLater').addEventListener('click', () => { store.set('installLater', true); box.hidden = true; });
    window.addEventListener('appinstalled', () => { box.hidden = true; toast('Installed. Look for the Plant Book on your home screen.'); });
  }
  function renderNews() {
    const box = $('newsBox'), seen = store.get('seenVersion', null);
    const returning = Object.keys(DONE).length || Object.keys(CARE).length || Object.keys(NOTES).length;
    if (!NEWS || seen === APP_VERSION || !returning) { store.set('seenVersion', APP_VERSION); box.hidden = true; return; }
    const st = bkState(), due = bkLevel(st) || (!LASTBK && st.dirty ? 'never' : null);   // the update note is the moment to make the first backup
    box.innerHTML = '<b>New in the Plant Book</b><div class="small">' + NEWS + (due ? (LASTBK ? ' And a backup is due.' : ' Nothing here is backed up yet, so that’s the place to start.') : '') + '</div><div class="btnrow">' + (due ? '<button class="btn small primary" data-act="bkNow">Back up now</button>' : '') + '<button class="btn small' + (due ? ' ghost' : '') + '" data-act="newsOk">Got it</button></div>';
    box.hidden = false;
  }

  /* ----- Updates (installed app only) -----
     Opening the camera or the photo picker hides the page, which is when a waiting update reloads it. So an update
     waits while a photo is being picked (up to three minutes), while a Plant trouble or Sowing form or a half-written note
     to Claude is open, while a note is going out, and while he's on GitHub making the key for notes. */
  let PICKING = 0;
  const midForm = S => S.kind === 'trouble' || S.kind === 'sow' ? S.step === 'form' : S.kind === 'mail' ? !S.sent && !!(S.q.trim() || S.pics.length) : S.kind === 'mailkey';
  const midway = () => Date.now() - PICKING < 180000 || MB.busy || !!(SHEET && midForm(SHEET));
  function setupWorker() {
    if (!window.__STANDALONE_SITE__ || !('serviceWorker' in navigator)) return;
    const mine = 'plantbook-' + (window.__BUILD__ || '');
    let reloading = false;
    const reload = () => {
      if (reloading) return;
      const now = Date.now(), recent = (store.get('swReloads', []) || []).filter(t => now - t < 120000);
      if (recent.length >= 2) return;
      recent.push(now); store.set('swReloads', recent); reloading = true; location.reload();
    };
    let pending = null;
    const consider = v => { if (!v || !window.__BUILD__ || v === mine) return; if (!midway() && (document.hidden || !sheetOpen())) reload(); else pending = reload; };
    const hello = () => { try { const c = navigator.serviceWorker.controller; if (c) c.postMessage({ type: 'pb-hello' }); } catch (e) {} };
    navigator.serviceWorker.addEventListener('message', e => {
      const d = e.data || {};
      if (d.type === 'pb-updated') { try { e.source && e.source.postMessage({ type: 'pb-ack' }); } catch (err) {} consider(d.version); }
      else if (d.type === 'pb-version') consider(d.version);
    });
    navigator.serviceWorker.addEventListener('controllerchange', hello);
    hello();
    document.addEventListener('visibilitychange', () => { if (document.hidden && pending && !midway()) pending(); });
    try {
      navigator.serviceWorker.register('./sw.js').then(reg => {
        let last = Date.now();
        document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - last > 10 * 60000) { last = Date.now(); reg.update().catch(() => {}); } });
      }).catch(() => {});
    } catch (e) {}
  }

  /* ----- Backup: one file with everything, photos included, sent wherever the share sheet goes ----- */
  const BK = { photos: null, gen: 0, packing: null, pending: null, cardPending: null, persist: null, parsed: null, busy: false };
  let LASTBK = store.get('lastBackup', null);
  const isSite = () => !!window.__STANDALONE_SITE__;
  function snapshot() { const data = {}; KEYS.forEach(k => { data[k] = store.get(k, null); }); return data; }
  function hasData() { for (const k of TRACKED) { let v = store.get(k, null); if (k === 'mail') v = v && v.notes; if (v && (typeof v !== 'object' || Object.keys(v).length)) return true; } return false; }   // half a note to Claude isn't worth a backup
  function earliestDate() { const t = todayISO(), d = snapshot(); delete d.care; delete d.trouble; delete d.sow; const m = JSON.stringify(d).match(/20\d\d-[01]\d-[0-3]\d/g) || []; return m.filter(x => x <= t).sort()[0] || t; }   // care dates, losses and sowings can be backdated, so they don't count
  function bkState() {
    const dirty = store.get('dirty', null), since = LASTBK ? LASTBK.d : dirty ? dirty.since : null;
    return { dirty: !!(dirty && dirty.n), age: since ? dayNum(todayISO()) - dayNum(since) : 0, since, unsaved: dirty ? dirty.since : null };
  }
  function bkLevel(s) {
    if (!s.dirty) return null;
    if (s.age >= 14) return 'firm';
    if (!LASTBK) return s.age >= 1 ? 'never' : null;
    return s.age >= 7 ? 'soft' : null;
  }
  const fmtWhen = iso => { const d = new Date(iso); if (isNaN(d)) return ''; const h = d.getHours(), mm = String(d.getMinutes()).padStart(2, '0'); return MONTHS[d.getMonth()] + ' ' + d.getDate() + ', ' + ((h % 12) || 12) + ':' + mm + (h < 12 ? ' am' : ' pm'); };
  const sizeStr = b => b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
  function blobToB64(b) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = () => rej(r.error); r.readAsDataURL(b); }); }
  function b64ToBlob(s, type) { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], { type: type || 'image/jpeg' }); }
  const phPut = rec => phDB().then(d => new Promise((res, rej) => { const tx = d.transaction('photos', 'readwrite'); let id; const rq = tx.objectStore('photos').add(rec); rq.onsuccess = () => { id = rq.result; }; tx.oncomplete = () => res(id); tx.onerror = () => rej(tx.error); }));
  /* Photos are packed ahead of time, so a tap on Back up goes straight to the share sheet. */
  function packPhotos() {
    if (!PH.ok) return Promise.resolve([]);
    if (BK.photos) return Promise.resolve(BK.photos);
    if (BK.packing) return BK.packing;
    const gen = BK.gen;
    BK.packing = phAll().then(async all => { const out = []; for (const x of all) { try { out.push({ pid: x.pid, d: x.d, t: x.t, type: x.blob.type || 'image/jpeg', b64: await blobToB64(x.blob) }); } catch (e) {} } if (gen === BK.gen) BK.photos = out; return out; }).catch(() => []).then(r => { BK.packing = null; return r; });
    return BK.packing;
  }
  function download(file) { const u = URL.createObjectURL(file), a = document.createElement('a'); a.href = u; a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); }
  function copyText(t, ok, fail) { const f = fail || (() => toast('Couldn’t copy it here.')); try { navigator.clipboard.writeText(t).then(ok, f); } catch (e) { f(); } }
  function markBacked(meta) {
    LASTBK = { at: meta.at || new Date().toISOString(), d: meta.d || todayISO(), how: meta.how, photos: meta.photos, bytes: meta.bytes };
    store.raw('lastBackup', LASTBK); store.raw('dirty', null); store.raw('bkSnooze', null);
    renderBackupNote(); renderNews(); if (!$('view-care').hidden) renderData();
  }
  async function backupNow() {
    if (BK.busy) return;
    if (!isSite()) return bkCopy();
    if (BK.pending && Date.now() - BK.pending.t < 120000) { const p = BK.pending; BK.pending = null; return sendBackup(p.file, p.meta); }
    BK.busy = true;
    try {
      if (!BK.photos && PH.ok) toast('Packing the photos…');
      const photos = await packPhotos();
      const o = { app: 'plant-book', v: 2, at: new Date().toISOString(), d: todayISO(), version: APP_VERSION, data: snapshot(), photos };
      const file = new File([JSON.stringify(o)], 'Plant Book backup ' + todayISO() + '.txt', { type: 'text/plain' });
      await sendBackup(file, { at: o.at, d: o.d, photos: photos.length, bytes: file.size });
    } catch (e) { toast('The backup couldn’t be made. Try Copy as text, under Other ways.'); }
    finally { BK.busy = false; }
  }
  async function sendBackup(file, meta) {
    let can = false; try { can = !!(navigator.canShare && navigator.share && navigator.canShare({ files: [file] })); } catch (e) {}
    if (can) {
      try { await navigator.share({ files: [file], title: 'Plant Book backup' }); markBacked(Object.assign({ how: 'share' }, meta)); toast('Backed up.'); return; }
      catch (e) {
        if (e && e.name === 'AbortError') { toast('Closed without sending it anywhere.'); return; }
        if (e && e.name === 'NotAllowedError') { BK.pending = { file, meta, t: Date.now() }; toast('Ready. Tap Back up now once more to send it.'); return; }
      }
    }
    download(file); markBacked(Object.assign({ how: 'download' }, meta)); toast('Saved to Downloads. Send it to Drive or your email to keep it off the phone.');
  }
  function bkCopy() {
    const o = { app: 'plant-book', v: 2, at: new Date().toISOString(), d: todayISO(), version: APP_VERSION, data: snapshot(), photos: [] }, txt = JSON.stringify(o);
    copyText(txt, () => { markBacked({ at: o.at, d: o.d, how: 'copy', photos: 0, bytes: txt.length }); toast('Copied, without photos. Paste it somewhere safe.'); }, () => { const b = $('pasteBox'); if (b) { b.hidden = false; $('restoreText').value = txt; $('restoreText').select(); toast('Selected. Copy it from the box.'); } });
  }
  function parseBackup(txt) {
    const s = String(txt || ''), a = s.indexOf('{'), b = s.lastIndexOf('}'); if (a < 0 || b <= a) return null;
    let o; try { o = JSON.parse(s.slice(a, b + 1)); } catch (e) { return null; }
    if (!o || o.app !== 'plant-book' || !o.data || typeof o.data !== 'object') return null;
    o.photos = Array.isArray(o.photos) ? o.photos.filter(x => x && x.b64 && x.pid) : []; if (!o.at) o.at = new Date().toISOString(); if (!o.d) o.d = String(o.at).slice(0, 10);
    return o;
  }
  function bkSummary(o) {
    const d = o.data, n = x => x ? (Array.isArray(x) ? x.length : Object.keys(x).length) : 0;
    const notes = d.notes ? Object.values(d.notes).reduce((s, l) => s + ((l || []).length || 0), 0) : 0;
    const parts = [[n(d.care), 'care date', 'care dates'], [n(d.done), 'step done', 'steps done'], [notes, 'journal note', 'journal notes'], [n(d.trouble && d.trouble.log), 'plant trouble entry', 'plant trouble entries'], [n(d.harv) || n(d.pick), 'picking', 'pickings'], [n(d.flow), 'day of flowers', 'days of flowers'], [n(d.ate), 'bowl eaten', 'bowls eaten'], [n(d.prints), 'print', 'prints'], [n(d.seeds), 'seed entry', 'seed entries'], [n(d.sow && d.sow.log), 'sowing', 'sowings'], [n(d.mymap && d.mymap.log && d.mymap.log.filter(e => e && e.k !== 'undo')), 'pod change', 'pod changes'], [n(d.landing && d.landing.sent), 'task sent to The Landing', 'tasks sent to The Landing'], [n(d.mail && d.mail.notes), 'note to Claude', 'notes to Claude'], [o.photos.length, 'photo', 'photos']];
    return parts.filter(p => p[0]).map(p => plural(p[0], p[1], p[2])).join(', ') || 'nothing you’ve logged';
  }
  function offerRestore(txt) {
    const o = parseBackup(txt);
    if (!o) { toast('That isn’t a Plant Book backup. It needs the whole file or the whole text.'); return; }
    BK.parsed = o; showView('care', 'dataSec'); renderData();
  }
  function loadAll() {
    loadMine();
    DONE = store.get('done', {}); CARE = store.get('care', {}); CAMP = store.get('camp', {}); NOTES = store.get('notes', {}); TRAIL = store.get('trail', {});
    PICK = store.get('pick', {}); VERD = store.get('verdict', {}); SCOUT = store.get('scout', {}); ATE = store.get('ate', []);
    Object.assign(FOOT, { towers: 2, kwh: P.greener.kwh, rate: P.greener.rate }, store.get('foot', {}));
    PRINTS = store.get('prints', []); Object.assign(PSET, { w: 75, kg: 20, yc: 5.99, plug: 0.21, casing: 4, wool: 4 }, store.get('printer', {}));
    { const pz = store.get('podseats', {}); PODS.seats = pz.seats || {}; PODS.past = pz.past || 0; }
    Object.assign(FGS, { best: null, plays: 0 }, store.get('fgame', {}));
    BOWL.splice(0, BOWL.length, ...store.get('bowl', []).filter(id => P.plants[id])); SAVED.splice(0, SAVED.length, ...store.get('bowls', [])); MGSEL.splice(0, MGSEL.length, ...store.get('mgsel', []));
    HARV = store.get('harv', []); HAMT = store.get('hamt', {}); FLOW = store.get('flow', []); SEEDS = store.get('seeds', []); loadLand();
    priceDefaults(); Object.assign(PRICE, store.get('hprice', {}));
    Object.assign(UI, store.get('ui', {}));
    if ($('psW')) fillSet(); if ($('fTow')) { $('fTow').value = FOOT.towers; $('fKwh').value = FOOT.kwh; $('fRate').value = FOOT.rate; } fillPrices();
    applyMine();   // after DONE, which the replay reads
    loadTrouble(); loadSow(); swSync();
    loadMail(); mailPaint();
  }
  async function doRestore() {
    const o = BK.parsed; if (!o) return;
    const before = { at: new Date().toISOString(), data: snapshot(), last: LASTBK, added: [] };
    KEYS.forEach(k => { if (o.data[k] != null) store.set(k, o.data[k]); });
    loadAll();
    if (PH.ok && o.photos.length) {
      try {
        const have = new Set((await phAll()).map(x => x.pid + '|' + x.t));
        for (const x of o.photos) { if (have.has(x.pid + '|' + x.t)) continue; try { before.added.push(await phPut({ pid: x.pid, d: x.d || todayISO(), t: x.t || Date.now(), blob: b64ToBlob(x.b64, x.type) })); } catch (e) {} }
        BK.photos = null; BK.gen++;
      } catch (e) {}
    }
    store.raw('preRestore', before);
    LASTBK = { at: o.at, d: o.d, how: 'restored', photos: o.photos.length }; store.raw('lastBackup', LASTBK); store.raw('dirty', null);
    BK.parsed = null;
    renderAll(); renderCare(); renderData();
    toast('Restored' + (before.added.length ? ', with ' + plural(before.added.length, 'photo', 'photos') : '') + '.');
  }
  async function undoRestore() {
    const b = store.get('preRestore', null); if (!b || !b.data) return;
    KEYS.forEach(k => { const v = b.data[k]; if (v == null) store.raw(k, null); else store.set(k, v); });
    for (const id of (b.added || [])) { try { await phDel(id); } catch (e) {} }
    LASTBK = b.last || null; store.raw('lastBackup', LASTBK); store.raw('preRestore', null); touched();
    loadAll(); renderAll(); renderCare(); renderData(); toast('Undone: everything is as it was before the restore.');
  }
  function renderData() {
    const el = $('dataCard'); if (!el) return;
    const s = bkState(), lv = bkLevel(s), pre = store.get('preRestore', null);
    if (isSite() && PH.ok && !BK.photos) packPhotos();
    const when = !LASTBK ? '' : s.age <= 0 ? 'today' : s.age === 1 ? 'yesterday' : s.age + ' days ago';
    const how = LASTBK ? { share: 'sent from the share sheet', download: 'saved to Downloads', copy: 'copied as text, no photos', restored: 'restored on this phone' }[LASTBK.how] || '' : '';
    const meta = LASTBK ? [fmtWhen(LASTBK.at), how, LASTBK.photos ? plural(LASTBK.photos, 'photo', 'photos') : '', LASTBK.bytes ? sizeStr(LASTBK.bytes) : ''].filter(Boolean).join(' · ') + '. ' + (s.dirty ? 'You’ve logged more since.' : 'Nothing new since.') : 'Everything you’ve logged' + (s.unsaved ? ' since ' + fmtDate(s.unsaved) : '') + ' lives only on this phone.';
    let h = '<div class="bk-stat ' + (lv === 'firm' ? 'firm' : lv || !LASTBK ? 'soft' : 'ok') + '"><span class="bk-dot" aria-hidden="true"></span><div><b>' + (LASTBK ? 'Last backup ' + when : 'Not backed up yet') + '</b><div class="small">' + esc(meta) + '</div></div></div>';
    if (BK.parsed) {
      const o = BK.parsed;
      h += '<div class="restore-q"><b>Restore the backup from ' + esc(fmtWhen(o.at) || fmtDate(o.d)) + '?</b><p class="small">It holds ' + esc(bkSummary(o)) + '.</p><p class="small">What’s on this phone now is replaced by what’s in the backup; photos in it are added to the ones here. You can undo it afterward.</p><div class="btnrow"><button class="btn small primary" data-act="bkRestoreGo">Restore it</button><button class="btn small ghost" data-act="bkRestoreNo">Cancel</button></div></div>';
    } else {
      h += '<p class="small" style="margin:0">One file holds everything: ticks, dates, notes, harvests, bowls, prints and photos. Send it to Drive or your email; on a new phone, restore it here. Back up before uninstalling the app or clearing Chrome’s data: either can take everything here with it.</p>';
      h += '<div class="btnrow"><button class="btn small primary" data-act="bkNow">Back up now</button><label class="btn small ghost">Restore from a file<input type="file" accept=".txt,.json,text/plain,application/json" data-restore hidden></label></div>';
    }
    if (pre && pre.at && Date.now() - new Date(pre.at).getTime() < 7 * 86400000 && !BK.parsed) h += '<div class="undo-r"><span class="small">Restored a backup ' + esc(fmtWhen(pre.at)) + '.</span><button class="btn small ghost" data-act="bkUndo">Undo the restore</button></div>';
    if (BK.persist != null) h += '<p class="small muted" style="margin:0">' + (BK.persist ? 'Storage is marked to keep: Chrome won’t clear it on its own to make room.' : 'Chrome could clear this storage if the phone runs short of space. Installing the app usually protects it; a backup covers it either way.') + '</p>';
    h += '<details class="pset"><summary>Other ways</summary><div class="stack"><p class="small" style="margin:0">As text, without the photos: copy it into a note or an email, and paste it back here.</p><div class="btnrow"><button class="btn small" data-act="bkCopy">Copy as text</button><button class="btn small ghost" data-act="bkPaste">Paste a backup</button></div><div id="pasteBox" class="stack" hidden><textarea id="restoreText" class="search" rows="3" aria-label="Paste a backup"></textarea><div class="btnrow"><button class="btn small primary" data-act="bkPasteGo">Check it</button></div></div></div></details>';
    el.innerHTML = h;
  }
  function renderBackupNote() {
    const box = $('bkBox'); if (!box) return;
    const s = bkState(), lv = bkLevel(s), sn = store.get('bkSnooze', null);
    if (!lv || (sn && sn > todayISO()) || !$('newsBox').hidden) { box.hidden = true; return; }
    if (isSite() && PH.ok && !BK.photos) packPhotos();
    const since = fmtDate(s.unsaved || s.since);
    const T = {
      never: ['Nothing here is backed up yet', 'Everything you’ve logged since ' + since + ' lives only on this phone. One tap sends a copy to Drive or your email, photos and all.'],
      soft: ['Last backup: ' + s.age + ' days ago', 'You’ve logged more since. A fresh copy takes one tap.'],
      firm: [LASTBK ? 'It’s been ' + s.age + ' days since a backup' : 'Two weeks, and still no backup', 'Everything since ' + since + ' lives only on this phone. If it’s lost or reset, that goes with it.']
    }[lv];
    box.className = 'note bk ' + lv;
    box.innerHTML = '<div><b>' + esc(T[0]) + '</b><div class="small">' + esc(T[1]) + '</div></div><div class="btnrow"><button class="btn small primary" data-act="bkNow">Back up now</button><button class="btn small ghost" data-act="bkLater">Later</button></div>';
    box.hidden = false;
  }
  function askPersist() {
    try {
      if (!isSite() || !navigator.storage || !navigator.storage.persisted) return;
      navigator.storage.persisted().then(p => p || !navigator.storage.persist ? p : navigator.storage.persist()).then(p => { BK.persist = !!p; if (!$('view-care').hidden) renderData(); }).catch(() => {});
    } catch (e) {}
  }

  /* ----- Tonight's picture: the bowl and what's ready, drawn for sending ----- */
  const CARD = { paper: '#fbfcfa', band: '#1b3929', bandInk: '#f1f6f0', ink: '#142019', ink2: '#3c4d42', muted: '#66786d', line: '#cdd8cd', tile: '#e3e9e1', accent: '#a3205a', pink: '#ff8fbb' };
  const GLC = { ink: '#22352a', seed: '#f7ecb8', leaf: '#5d9c4c', lime: '#a2c64a', beet: '#8d2352', red: '#d23c3c', yellow: '#efb926', pink: '#de6aa0', blue: '#5370d4', orange: '#ea7a24', gold: '#d6a42a', cocoa: '#6f4532', sage: '#8ea888', purple: '#7a4aa4', husk: '#d4b26a', bronze: '#9b5b3b', tile: '#e3e9e1' };
  function glyphURL(kind, tint) {
    const tc = GLC[{ sorrel: 'leaf', speckle: 'leaf' }[tint] || tint] || GLC.leaf, ink = GLC.ink, vein = tint === 'sorrel' ? GLC.beet : ink;
    const S = { f: 'fill="' + tc + '" stroke="' + ink + '" stroke-width="1.3" stroke-linejoin="round"', f2: 'fill="' + GLC.leaf + '" stroke="' + ink + '" stroke-width="1.3" stroke-linejoin="round"', s: 'fill="none" stroke="' + ink + '" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"', v: 'fill="none" stroke="' + vein + '" stroke-width="1.5" stroke-linecap="round"', k: 'fill="none" stroke="' + tc + '" stroke-width="2.6" stroke-linecap="round"', kf: 'fill="none" stroke="' + tc + '" stroke-width="1.7" stroke-linecap="round"', kr: 'fill="none" stroke="' + GLC.beet + '" stroke-width="1.8" stroke-linecap="round"', k2: 'fill="none" stroke="' + GLC.lime + '" stroke-width="2" stroke-linecap="round"', s0: 'fill="' + ink + '"', s0b: 'fill="' + GLC.cocoa + '" stroke="' + ink + '" stroke-width="1.2"', seed: 'fill="' + GLC.seed + '"', dots: 'fill="' + GLC.beet + '"', fw: 'fill="#ffffff" stroke="' + ink + '" stroke-width="1"', cap1: 'fill="' + GLC.tile + '" stroke="' + ink + '" stroke-width="1.3"', cap2: 'fill="none" stroke="' + ink + '" stroke-width="1.3" stroke-linecap="round" opacity=".55"' };
    const body = ((G[kind] || G.leaf) + (tint === 'speckle' ? SPECKLE : '')).replace(/class="([a-z0-9]+)"/g, (m, c) => S[c] || '');
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 34 34" width="136" height="136">' + body + '</svg>');
  }
  const loadImg = src => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });
  function wrapText(g, text, x, y, maxW, lh, maxLines) {
    const words = String(text).split(/\s+/); let line = '', lines = [];
    words.forEach(w => { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; });
    if (line) lines.push(line);
    if (maxLines && lines.length > maxLines) { lines = lines.slice(0, maxLines); let l = lines[maxLines - 1]; while (l && g.measureText(l + '…').width > maxW) l = l.slice(0, -1); lines[maxLines - 1] = l.replace(/[\s,;:.]+$/, '') + '…'; }
    lines.forEach((l, i) => g.fillText(l, x, y + i * lh));
    return y + lines.length * lh;
  }
  const listWords = a => a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  function cardFacts() {
    const today = todayISO(), bowl = BOWL.filter(id => P.plants[id]);
    const picked = [...new Set(HARV.filter(h => h.d === today).map(h => h.p))].filter(id => P.plants[id]);
    const due = [...new Set(pickList().filter(x => x.due && x.last).map(x => x.p.p))];
    const fruitToday = {}; HARV.forEach(h => { if (h.d === today && h.k === 'fruit') fruitToday[h.p] = (fruitToday[h.p] || 0) + h.n; });
    const leafOz = HAMT[today] != null ? HAMT[today] : dayEst(today) * leafCal().f;
    const got = (leafOz > 0 ? ['about ' + ozStr(leafOz) + ' of greens'] : []).concat(Object.keys(fruitToday).map(pid => fruitToday[pid] + ' ' + fw(pid, fruitToday[pid])));
    const ym = today.slice(0, 7);
    return { bowl, picked, due, got, ripe: ripeNow(), t: tally(ym + '-01', today), bowls: bowlsThisMonth(), month: MONTHS_LONG[+ym.slice(5) - 1] };
  }
  function cardText() {
    const f = cardFacts(), out = [];
    if (f.bowl.length) { const d = dressingFor(bowlTotals()); out.push('Tonight’s bowl from the towers: ' + listWords(f.bowl.map(id => P.plants[id].name)) + '. Dressing: ' + d.name.toLowerCase() + '.'); }
    if (f.got.length) out.push('Picked today: ' + listWords(f.got) + '.');
    if (f.due.length) out.push('Ready to pick: ' + listWords(f.due.map(id => P.plants[id].name)) + '.');
    if (f.ripe.length) out.push('Should be ripe: ' + listWords(f.ripe.map(m => m.now.length + ' ' + fw(m.pid, m.now.length))) + '.');
    return out.join(' ') || 'From the towers on Swan’s Island: everything’s picked for now.';
  }
  async function makeCard() {
    const W = 1080, H0 = 1700, c = document.createElement('canvas'); c.width = W; c.height = H0; const g = c.getContext('2d');
    const FD = '"Barlow Semi Condensed", "Arial Narrow", Arial, sans-serif', FB = 'Literata, Georgia, serif';
    try { await Promise.race([Promise.all(['700 54px "Barlow Semi Condensed"', '600 30px "Barlow Semi Condensed"', '600 74px Literata', 'italic 400 34px Literata', '400 38px Literata'].map(x => document.fonts.load(x))), new Promise(r => setTimeout(r, 1200))]); } catch (e) {}
    const f = cardFacts(), now = new Date();
    const mode = f.bowl.length ? 'bowl' : f.picked.length ? 'picked' : 'due';
    const tiles = (mode === 'bowl' ? f.bowl : mode === 'picked' ? f.picked : f.due).slice(0, 8);
    const imgs = await Promise.all(tiles.map(id => loadImg(glyphURL(P.plants[id].glyph, P.plants[id].tint)).catch(() => null)));
    const track = px => { try { g.letterSpacing = px; } catch (e) {} };
    g.fillStyle = CARD.paper; g.fillRect(0, 0, W, H0);
    g.fillStyle = CARD.band; g.fillRect(0, 0, W, 214);
    g.fillStyle = CARD.pink; g.fillRect(80, 186, 56, 6);
    g.fillStyle = CARD.bandInk; g.globalAlpha = 0.78; g.font = '600 28px ' + FD; track('5px'); g.fillText('PLANT BOOK · SWAN’S ISLAND', 80, 84); track('0px'); g.globalAlpha = 1;
    g.font = '700 56px ' + FD; g.fillText(DAYS[now.getDay()] + ', ' + MONTHS_LONG[now.getMonth()] + ' ' + now.getDate(), 80, 152);
    g.fillStyle = CARD.ink; g.font = '600 74px ' + FB; g.fillText('Tonight from the towers', 80, 318);
    let y = 396;
    const eyebrow = txt => { g.fillStyle = CARD.muted; g.font = '600 28px ' + FD; track('4px'); g.fillText(txt.toUpperCase(), 80, y); track('0px'); y += 26; };
    const rule = () => { g.fillStyle = CARD.line; g.fillRect(80, y - 4, W - 160, 2); y += 50; };
    const para = (txt, lines) => { g.fillStyle = CARD.ink; g.font = '400 38px ' + FB; y = wrapText(g, txt, 80, y + 26, 920, 52, lines) + 30; };
    if (tiles.length) {
      eyebrow({ bowl: 'In the bowl', picked: 'Picked today', due: 'Ready to pick' }[mode]);
      const cols = 4, tw = 232, th = 206;
      tiles.forEach((id, i) => {
        const x = 80 + (i % cols) * tw, ty = y + Math.floor(i / cols) * th;
        g.fillStyle = CARD.tile; g.beginPath(); if (g.roundRect) g.roundRect(x, ty, 204, 132, 28); else g.rect(x, ty, 204, 132); g.fill();
        if (imgs[i]) g.drawImage(imgs[i], x + 102 - 50, ty + 66 - 50, 100, 100);
        g.fillStyle = CARD.ink; const nm = P.plants[id].name; let fs = 31; g.font = '600 31px ' + FD; while (fs > 24 && g.measureText(nm).width > 210) { fs -= 2; g.font = '600 ' + fs + 'px ' + FD; } wrapText(g, nm, x + 2, ty + 172, 210, 32, 1);
      });
      y += Math.ceil(tiles.length / cols) * th + 12;
      const extra = { bowl: f.bowl, picked: f.picked, due: f.due }[mode].length - tiles.length;
      if (extra > 0) { g.fillStyle = CARD.muted; g.font = '600 30px ' + FD; g.fillText('and ' + extra + ' more', 80, y + 4); y += 44; }
    }
    if (mode === 'bowl') { const d = dressingFor(bowlTotals()); g.fillStyle = CARD.ink2; g.font = 'italic 400 34px ' + FB; y = wrapText(g, 'Dressing: ' + d.name.toLowerCase() + '. ' + d.how, 80, y + 24, 920, 46, 3) + 34; }
    if (mode === 'picked' && f.got.length) { g.fillStyle = CARD.ink2; g.font = 'italic 400 34px ' + FB; y = wrapText(g, listWords(f.got).replace(/^./, x => x.toUpperCase()) + '.', 80, y + 24, 920, 46, 2) + 34; }
    const sections = [];
    if (mode === 'bowl' && f.got.length) sections.push(['Picked today', listWords(f.got) + '.', 2]);
    if (mode !== 'due' && f.due.length) sections.push(['Ready to pick', listWords(f.due.map(id => P.plants[id].name)) + '.', 3]);
    if (f.ripe.length) sections.push(['Should be ripe', listWords(f.ripe.map(m => m.now.length + ' ' + fw(m.pid, m.now.length))) + ', by the flowers logged.', 2]);
    sections.forEach(([k, txt, n], i) => { if (i === 0 && tiles.length) rule(); eyebrow(k); para(txt.replace(/^./, x => x.toUpperCase()), n); });
    if (!tiles.length && !sections.length) { g.fillStyle = CARD.ink2; g.font = 'italic 400 38px ' + FB; y = wrapText(g, 'Everything’s picked for now. The towers are catching up.', 80, y + 20, 920, 52, 2) + 20; }
    const H = Math.max(760, Math.min(H0, Math.round(y + 170)));
    g.fillStyle = CARD.line; g.fillRect(80, H - 140, W - 160, 2);
    g.fillStyle = CARD.ink2; g.font = '600 32px ' + FD;
    const foot = [f.bowls ? plural(f.bowls, 'bowl', 'bowls') + ' from the towers' : '', f.t.total >= 1 ? 'about ' + usd(f.t.total) + ' of groceries' : ''].filter(Boolean);
    wrapText(g, f.month + (foot.length ? ': ' + foot.join(', ') + '.' : ' on Swan’s Island.'), 80, H - 76, 920, 40, 1);
    const out = document.createElement('canvas'); out.width = W; out.height = H; out.getContext('2d').drawImage(c, 0, 0);
    return out;
  }
  async function shareCard() {
    if (BK.cardBusy) return;
    if (!isSite()) { const t = cardText(); copyText(t, () => toast('Copied tonight’s rundown. Paste it anywhere.'), () => toast(t)); return; }
    if (BK.cardPending && Date.now() - BK.cardPending.t < 120000) { const f = BK.cardPending.file; BK.cardPending = null; return sendCard(f); }
    BK.cardBusy = true;
    try {
      const c = await makeCard(), blob = await new Promise(r => c.toBlob(r, 'image/png'));
      if (!blob) throw new Error('no image');
      await sendCard(new File([blob], 'Tonight from the towers.png', { type: 'image/png' }));
    } catch (e) { const t = cardText(); copyText(t, () => toast('Copied tonight’s rundown instead.'), () => toast(t)); }
    finally { BK.cardBusy = false; }
  }
  async function sendCard(file) {
    let can = false; try { can = !!(navigator.canShare && navigator.share && navigator.canShare({ files: [file] })); } catch (e) {}
    if (can) {
      try { await navigator.share({ files: [file], title: 'Tonight from the towers' }); return; }
      catch (e) { if (e && e.name === 'AbortError') return; if (e && e.name === 'NotAllowedError') { BK.cardPending = { file, t: Date.now() }; toast('Ready. Tap Share once more to send it.'); return; } }
    }
    download(file); toast('Saved the picture to Downloads.');
  }

  /* ----- How a plant gives: Josh grows for perpetual harvests ----- */
  function givesOf(pid) {
    const pl = P.plants[pid], G = HV.gives; if (!pl) return null;
    if (pl.status === 'micro') return { k: 'quick', note: HV.givesGroup.micro };
    if (pid in G.keeps) return { k: 'keeps', note: G.keeps[pid] || HV.givesGroup[pl.group] || '' };
    const x = G.while[pid] || G.once[pid]; if (!x) return null;
    return { k: G.while[pid] ? 'while' : 'once', note: x[0], earns: x[1], short: x[2] };
  }
  const givesPill = g => g ? '<span class="gv gv-' + g.k + '">' + HV.givesWord[g.k] + '</span>' : '';
  function givesBlock(pid) {
    const g = givesOf(pid); if (!g) return '';
    return '<div class="gives">' + givesPill(g) + '<p class="small">' + esc(g.note) + (g.earns ? ' <b>Earns its seat:</b> ' + esc(g.earns) : g.k === 'once' ? ' By your rule, better bought, unless it earns a seat another way.' : '') + '</p></div>';
  }
  function renderGiveRule() {
    const el = $('giveRule'); if (!el) return;
    const ex = Object.keys(P.plants).filter(id => P.plants[id].status === 'tower').map(id => [id, givesOf(id)]).filter(([, g]) => g && g.k !== 'keeps');
    el.innerHTML = '<b>' + esc(HV.rule.title) + '</b><p class="small">' + esc(HV.rule.text) + '</p>' +
      '<p class="small"><b>On the towers now,</b> ' + (ex.length ? 'everything keeps giving except ' + esc(listWords(ex.map(([id, g]) => { const n = P.pods.filter(x => x.p === id && parse(cur(x))).length, nm = n > 1 && HV.fruitWord[id] ? fw(id, 2) : P.plants[id].name.toLowerCase(); return 'the ' + nm + (g.short ? ' (' + g.short + ')' : ''); }))) + '.' : 'everything keeps giving.') + '</p>' +
      '<p class="small muted">' + esc(HV.rule.micro) + '</p>';
  }

  /* ----- The seed box: yCubes, seed pads and packets on hand ----- */
  let SEEDS = store.get('seeds', []);
  const saveSeeds = () => store.set('seeds', SEEDS);
  const KEEP = {}; Object.keys(HV.keep).forEach(k => HV.keep[k].ids.forEach(id => { KEEP[id] = HV.keep[k]; }));
  const cubeWord = pid => P.plants[pid].status === 'micro' ? ['seed pad', 'seed pads'] : ['yCube', 'yCubes'];
  const hasCubes = pid => !P.plants[pid].notGardyn;
  const seedsOf = pid => SEEDS.filter(s => s.p === pid);
  const cubeOf = pid => SEEDS.find(s => s.p === pid && s.kind === 'cube');
  const seedOut = s => s.kind === 'cube' ? !(s.n > 0) : s.st === 'out';
  const seedLow = s => s.kind === 'cube' ? !(s.n > 1) : s.st !== 'ok';
  const seedOld = s => { const k = KEEP[s.p]; return s.kind === 'pack' && k && s.yr && (+todayISO().slice(0, 4) - s.yr) >= k.yrs; };
  function seedLine(s) {   // HTML: the warnings stand out, not the whole line
    const flag = t => ' · <span class="nudge">' + t + '</span>';
    if (s.kind === 'cube') { const w = cubeWord(s.p); return esc(plural(s.n || 0, w[0], w[1])) + (s.n === 1 ? flag('the last one') : ''); }
    return 'Packet' + esc((s.src ? ', ' + s.src : '') + (s.yr ? ', packed for ' + s.yr : '')) + (s.st === 'low' ? flag('running low') : s.st === 'out' ? flag('out') : '') + (seedOld(s) ? flag('getting old') : '');
  }
  function seedBlock(pid) {
    const pl = P.plants[pid], c = cubeOf(pid), w = cubeWord(pid), packs = seedsOf(pid).filter(s => s.kind === 'pack');
    let h = '<div class="block seedblk" id="seedBlk"><h3>In the seed box</h3><div class="list sb">';
    if (hasCubes(pid)) h += '<div class="sb-row"><span><b>' + esc(/^y/.test(w[1]) ? w[1] : w[1].replace(/^./, x => x.toUpperCase())) + '</b><span class="small">' + (c && c.n > 1 ? 'on hand' : c && c.n === 1 ? 'the last one' : 'none on hand') + '</span></span>' + stepper('cube', pid, c ? c.n : 0, '', w[1] + ' on hand') + '</div>';
    packs.forEach(s => { h += '<div class="sb-row"><span><b>Seed packet</b><span class="small">' + esc([s.src, s.yr ? 'packed for ' + s.yr : ''].filter(Boolean).join(', ') || 'no details') + (seedOld(s) ? ' · <span class="nudge">getting old</span>' : '') + '</span></span><span class="btnrow"><span class="seg sm" role="group" aria-label="How much is left">' + [['ok', 'Plenty'], ['low', 'Low'], ['out', 'Out']].map(([k, l]) => '<button data-act="packSt" data-id="' + s.id + '" data-st="' + k + '" aria-pressed="' + (s.st === k) + '">' + l + '</button>').join('') + '</span><button class="btn small ghost" data-act="packDel" data-id="' + s.id + '">Remove</button></span></div>'; });
    h += '</div><div class="sb-add stack calc" id="packForm" hidden><div class="fields"><label for="pkSrc">From<input id="pkSrc" type="text" maxlength="40" placeholder="Baker Creek, saved seed, a friend" autocomplete="off"></label><label for="pkYr">Packed for<input id="pkYr" type="number" min="1990" max="2100" step="1" inputmode="numeric" value="' + todayISO().slice(0, 4) + '"></label></div><div class="btnrow"><button class="btn small primary" data-act="packAdd" data-pid="' + pid + '">Add the packet</button><button class="btn small ghost" data-act="packCancel">Cancel</button></div></div>';
    h += '<div class="btnrow">' + (MU.open === pid ? '' : museBtn(pid)) + '<button class="btn small ghost" data-act="packOpen">Add a seed packet</button></div>';
    if (MU.open === pid) h += musePanel(); else h += askNote(pid);
    if (KEEP[pid]) h += '<p class="small muted" style="margin:0">' + esc(KEEP[pid].say) + '</p>';
    return h + '</div>';
  }
  function seedBuyList() {
    const out = [], pids = [...new Set(SEEDS.map(s => s.p))].filter(id => P.plants[id]);
    pids.forEach(pid => { const es = seedsOf(pid); if (es.length && es.every(seedLow)) out.push([pid, es.every(seedOut) ? 'out' : 'running low']); });
    Object.keys(SCOUT).forEach(pid => { if (P.plants[pid] && !seedsOf(pid).some(s => !seedOut(s)) && !out.some(b => b[0] === pid)) out.push([pid, 'on your shortlist']); });
    return out;
  }
  function renderSeedBox() {
    const el = $('seedBox'); if (!el) return;
    const pids = [...new Set(SEEDS.filter(s => !seedOut(s)).map(s => s.p))].filter(id => P.plants[id]).sort((a, b) => P.plants[a].name.localeCompare(P.plants[b].name));
    const buy = seedBuyList();
    $('seedCount').textContent = pids.length ? pids.length + ' on hand' : '';
    const row = (pid, subHTML) => '<button class="prow" data-open="plant" data-pid="' + pid + '" data-seeds="1"><span class="gwrap">' + plantPic(pid) + '</span><span style="min-width:0"><span class="nm">' + esc(P.plants[pid].name) + '</span><span class="wh" style="display:block">' + subHTML + '</span></span></button>';
    let h = pids.length ? '<div class="stack">' + pids.map(pid => row(pid, seedsOf(pid).filter(s => !seedOut(s)).map(seedLine).join(' · '))).join('') + '</div>' : '<p class="small" style="margin:0">Nothing logged yet. Every plant’s page has a seed box: yCubes and seed pads by count, packets with where they came from and the year.</p>';
    if (buy.length) {
      const more = buy.length > BUYX.maxItems ? 'Muse gets the first ' + BUYX.maxItems + ' of these; ask for the rest after.' : '';
      h += '<div class="sb-buy"><h4>To buy</h4><div class="stack">' + buy.map(([pid, why]) => { const a = lastAsk(pid); return row(pid, (why === 'on your shortlist' ? esc(why) : '<span class="nudge">' + esc(why) + '</span>') + (a ? ' · ' + esc(askWord(a)) : '')); }).join('') + '</div>' +
        (MU.open === 'box' ? musePanel(more) : '<div class="btnrow"><button class="btn small" data-act="museBox">Ask Muse for these</button><button class="btn small ghost" data-act="seedShare">Share the list</button></div>') + '</div>';
    }
    const opts = Object.keys(P.plants).filter(id => ['tower', 'micro', 'idea', 'dome', 'planned'].includes(P.plants[id].status)).sort((a, b) => P.plants[a].name.localeCompare(P.plants[b].name));
    h += '<label class="last sb-pick">Add seeds for <select id="sbPick"><option value="">a plant…</option>' + opts.map(id => '<option value="' + id + '">' + esc(P.plants[id].name) + '</option>').join('') + '</select></label>';
    el.innerHTML = h;
  }
  function seedShare() {
    const buy = seedBuyList(); if (!buy.length) return;
    const text = 'Seeds to buy: ' + buy.map(([pid, why]) => { const c = cubeOf(pid), what = c || (hasCubes(pid) && !seedsOf(pid).length) ? cubeWord(pid)[1] : 'seed'; return P.plants[pid].name + ' (' + what + ', ' + why + ')'; }).join('; ') + '.';
    if (isSite() && navigator.share) navigator.share({ title: 'Seeds to buy', text }).catch(e => { if (!e || e.name !== 'AbortError') copyText(text, () => toast('Copied the list.'), () => toast(text)); });
    else copyText(text, () => toast('Copied the list.'), () => toast(text));
  }
  function seedsChanged() { refreshSheet(); if (!$('view-ideas').hidden) renderSeedBox(); }

  /* ----- Ask Muse: seed bought by Muse (Meta's agent), handed over by Claude on shadowfax -----
     The Plant Book writes the request; the phone remote listener on shadowfax opens Claude with it;
     Claude passes it to Muse at muse.ai; Muse checks with Josh before it pays. No yCubes: Josh is
     moving to printed pods. The connection ({ u, k, pc }) comes from the Connect Plant Book QR code
     and is kept out of backup files. */
  const BUYX = P.buy;
  let NEXUS = store.get('nexus', null);
  let ASKS = store.get('asks', []);
  const MU = { open: null, items: [], note: '', busy: false, msg: '', kind: '', fallback: false, done: false, poll: 0 };
  const buyKind = pid => BUYX.live[pid] ? 'live' : P.plants[pid].status === 'micro' ? 'micro' : 'seed';
  const buyRule = pid => { const k = buyKind(pid); return k === 'live' ? BUYX.live[pid] : BUYX[k]; };
  const buyUnit = (pid, n) => { const u = buyRule(pid).unit; return plural(n, u[0], u[1]); };
  const askLabel = pid => buyKind(pid) === 'live' ? 'Ask Muse to buy plants' : 'Ask Muse to buy seeds';
  const lastSrc = pid => { const ps = SEEDS.filter(s => s.p === pid && s.kind === 'pack' && s.src); return ps.length ? ps[ps.length - 1].src : ''; };
  const lastAsk = pid => { for (let i = ASKS.length - 1; i >= 0; i--) if ((ASKS[i].items || []).some(x => x.p === pid)) return ASKS[i]; return null; };
  const askWord = a => (a.via === 'share' ? 'shared with Muse ' : 'asked Muse ') + fmtDate(a.d);
  const clockNow = () => new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  const pcName = () => (NEXUS && NEXUS.pc ? NEXUS.pc : 'shadowfax').toLowerCase();
  const muLive = () => MU.items.filter(i => i.n > 0);
  /* What Muse reads, in Josh's voice. Straight apostrophes: it travels in a link with a length limit. */
  function museText(items, note) {
    const live = items.some(i => buyKind(i.p) === 'live');
    const line = i => { const pl = P.plants[i.p], s = lastSrc(i.p); return pl.name + (pl.latin ? ' (' + pl.latin + ')' : '') + ', ' + buyUnit(i.p, i.n) + (s ? ', from ' + s + ' last time' : BUYX.from && BUYX.from[i.p] ? ', from ' + BUYX.from[i.p] + ' if they have it' : ''); };
    const kind = live ? '' : 'seeds ';
    const head = items.length === 1 ? 'Please buy ' + kind + 'for me: ' + line(items[0]) + '.' : 'Please buy these ' + kind + 'for me, from one seller if you can: ' + items.map(line).join('; ') + '.';
    const n = String(note || '').replace(/\s+/g, ' ').trim();
    return [head, "They're for my indoor hydroponic towers (Gardyn). Get the exact variety named; ask me before swapping.", n ? 'Note: ' + n.replace(/([^.!?])$/, '$1.') : '', 'Ship to my usual address. Before you pay, show me the seller, price and shipping, and wait for my OK. Thanks!'].filter(Boolean).join(' ');
  }
  function museOpen(where, pids) {
    clearTimeout(MU.poll);
    Object.assign(MU, { open: where, items: pids.slice(0, BUYX.maxItems).map(p => ({ p, n: buyRule(p).n })), note: '', busy: false, msg: '', kind: '', fallback: false, done: false });
  }
  function museRefresh() { if (!$('view-ideas').hidden) renderSeedBox(); if (SHEET && SHEET.kind === 'plant') refreshSheet(); }
  function museBtn(pid) { return '<button class="btn small" data-act="museOpen" data-pid="' + pid + '">' + askLabel(pid) + '</button>'; }
  function askNote(pid) { const a = lastAsk(pid); return a ? '<p class="small muted" style="margin:0">' + esc(askWord(a).replace(/^./, c => c.toUpperCase())) + '.</p>' : ''; }
  function musePanel(extra) {
    const site = isSite(), conn = !!NEXUS && site, live = MU.items.some(i => buyKind(i.p) === 'live'), seeds = MU.items.some(i => buyKind(i.p) !== 'live');
    let h = '<div class="muse" id="musePanel"><div class="mu-h"><b>' + (live && !seeds ? 'Ask Muse to buy plants' : 'Ask Muse to buy seeds') + '</b><span class="small">Claude, on ' + esc(pcName()) + ', passes it to Muse. Muse checks with you before it pays.</span></div>';
    h += '<div class="list sb">' + MU.items.map(i => '<div class="sb-row"><span><b>' + esc(P.plants[i.p].name) + '</b><span class="small">' + esc(buyRule(i.p).unit[1]) + '</span></span>' + (MU.done ? '<span class="num mu-n">' + i.n + '</span>' : stepper('mu', i.p, i.n, '', buyRule(i.p).unit[1])) + '</div>').join('') + '</div>';
    MU.items.forEach(i => { const L = BUYX.live[i.p]; if (L && L.why) h += '<p class="small" style="margin:0">' + esc(L.why) + '</p>'; });
    if (extra) h += '<p class="small muted" style="margin:0">' + esc(extra) + '</p>';
    if (!MU.done) h += '<label class="mu-note" for="muNote"><span>A note for Muse <span class="muted">(optional)</span></span><input id="muNote" type="text" maxlength="100" placeholder="Organic if they have it" autocomplete="off" value="' + esc(MU.note) + '"></label>';
    const items = muLive();
    h += '<details class="mu-msg"><summary>What Muse will read</summary><p class="small" id="muText">' + esc(items.length ? museText(items, MU.note) : 'Nothing yet: every count is zero.') + '</p></details>';
    if (MU.msg) h += '<p class="mu-st' + (MU.kind ? ' ' + MU.kind : '') + '" role="status">' + esc(MU.msg) + '</p>';
    h += '<div class="btnrow">';
    if (MU.done) h += '<button class="btn small primary" data-act="museDone">Done</button>';
    else {
      if (conn) h += '<button class="btn small primary" data-act="museSend"' + (MU.busy || !items.length ? ' disabled' : '') + '>' + (MU.busy ? 'Sending…' : 'Send to Claude') + '</button>';
      if (conn && MU.fallback) h += '<button class="btn small" data-act="museNexus">Send through the Nexus app</button>';
      h += '<button class="btn small' + (conn ? ' ghost' : '') + '" data-act="museShare"' + (items.length ? '' : ' disabled') + '>' + (site ? (conn ? 'Share it instead' : 'Share it') : 'Copy it') + '</button><button class="btn small ghost" data-act="museCancel">Cancel</button>';
    }
    h += '</div>';
    if (!site) h += '<p class="small muted mu-foot">Sending it through Claude works in the Plant Book on your phone. Here, copy it and paste it into Muse.</p>';
    else if (!NEXUS) h += '<p class="small muted mu-foot">To send it through Claude, connect once: on shadowfax, double-click <b>Connect Plant Book</b> in the Nexus Kit folder and scan the code with your Fold. Until then, share it to the Muse app or WhatsApp.</p>';
    else if (!MU.done) h += '<p class="small muted mu-foot">Connected to ' + esc(pcName()) + ' since ' + esc(fmtDate(NEXUS.at)) + ' · <button class="linkish" data-act="nexusForget">Disconnect</button></p>';
    return h + '</div>';
  }
  async function nexusCall(method, path, body) {
    const c = NEXUS; if (!c) throw new Error('not connected');
    const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 9000);
    try {
      const headers = { 'X-Nexus-Key': c.k }; if (body) headers['Content-Type'] = 'application/json';
      const res = await fetch(c.u + path, { method, headers, body: body ? JSON.stringify(body) : undefined, cache: 'no-store', credentials: 'omit', signal: ctl.signal });
      let data = {}; try { data = await res.json(); } catch (e) { data = {}; }
      return { status: res.status, data: data || {} };
    } finally { clearTimeout(tm); }
  }
  function logAsk(items, via) { ASKS.push({ d: todayISO(), at: Date.now(), items: items.map(i => ({ p: i.p, n: i.n })), note: String(MU.note || '').slice(0, 100), via }); ASKS = ASKS.slice(-60); store.set('asks', ASKS); }
  const muWhat = items => listWords(items.map(i => P.plants[i.p].name)).slice(0, 150);
  async function museSend() {
    const items = muLive(); if (MU.busy || !items.length || !NEXUS) return;
    MU.busy = true; MU.msg = 'Sending to ' + pcName() + '…'; MU.kind = ''; MU.fallback = false; museRefresh();
    let r = null;
    try { r = await nexusCall('POST', 'api/plantbook/ask', { text: museText(items, MU.note), what: muWhat(items), items: items.map(i => ({ p: i.p, n: i.n, k: buyKind(i.p) })), v: APP_VERSION }); } catch (e) { r = null; }
    MU.busy = false;
    if (!r) { MU.msg = 'Couldn’t reach ' + pcName() + ' from here. If Tailscale is on (on this phone) and the PC is awake, send it through the Nexus app instead, or share it.'; MU.kind = 'err'; MU.fallback = true; museRefresh(); return; }
    if (r.status === 401) { MU.msg = pcName().replace(/^./, c => c.toUpperCase()) + ' didn’t take this phone’s key (it may have been replaced). Connect again: double-click Connect Plant Book on the PC and scan the code.'; MU.kind = 'err'; museRefresh(); return; }
    if (r.status !== 200 || !r.data.ok) { MU.msg = r.data.error || pcName().replace(/^./, c => c.toUpperCase()) + ' answered, but didn’t take the request.'; MU.kind = 'err'; MU.fallback = r.status >= 500; museRefresh(); return; }
    if (!r.data.skipped) logAsk(items, 'claude');
    MU.done = true; MU.kind = r.data.warning ? 'warn' : 'ok';
    MU.msg = [r.data.skipped ? 'That request went to Claude a moment ago.' : 'Sent at ' + clockNow() + '. Claude is opening on ' + pcName() + ' to pass it to Muse.', r.data.warning || ''].filter(Boolean).join(' ');
    museRefresh(); toast('Sent to ' + pcName() + '.');
    if (r.data.id) musePoll(r.data.id);
  }
  function musePoll(id) {
    clearTimeout(MU.poll); const open = MU.open; let tries = 0, gone = 0;
    const tick = async () => {
      tries++; let r = null;
      try { r = await nexusCall('GET', 'api/plantbook/ask?id=' + encodeURIComponent(id)); } catch (e) { r = null; }
      if (r && r.status === 404 && ++gone >= 3) return;
      const st = r && r.status === 200 && r.data ? r.data.state : '';
      const fin = { sent: 'ok', 'needs-enter': 'warn', locked: 'warn', typed: 'warn', failed: 'err' }[st];
      if (fin) {
        if (MU.open === open && MU.done) { MU.msg = r.data.detail || MU.msg; MU.kind = fin; museRefresh(); }
        toast(st === 'sent' ? 'Claude has your request.' : st === 'failed' ? pcName().replace(/^./, c => c.toUpperCase()) + ' couldn’t open Claude.' : 'Claude is waiting for Enter on ' + pcName() + '.', 3200);
        return;
      }
      if (tries < 25) MU.poll = setTimeout(tick, 2000);
    };
    MU.poll = setTimeout(tick, 2000);
  }
  const b64url = s => { const by = new TextEncoder().encode(s); let bin = ''; by.forEach(b => { bin += String.fromCharCode(b); }); return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const unb64url = s => { const b = s.replace(/-/g, '+').replace(/_/g, '/'), bin = atob(b + '==='.slice((b.length + 3) % 4)); return new TextDecoder().decode(Uint8Array.from(bin, x => x.charCodeAt(0))); };
  function museNexus() {
    const items = muLive(); if (!items.length || !NEXUS) return;
    const pay = { text: museText(items, MU.note), what: muWhat(items), items: items.map(i => ({ p: i.p, n: i.n })), k: NEXUS.k, b: MU.open === 'box' ? '#ideas' : '#p-' + MU.open };
    logAsk(items, 'nexus');
    location.href = NEXUS.u + 'plantbook.html#ask=' + b64url(JSON.stringify(pay));
  }
  function museShare() {
    const items = muLive(); if (!items.length) return;
    const text = museText(items, MU.note), copied = () => toast('Copied. Paste it into Muse.', 3000);
    if (isSite() && navigator.share) navigator.share({ title: 'For Muse', text }).then(() => { logAsk(items, 'share'); MU.done = true; MU.kind = 'ok'; MU.msg = 'Shared. Muse takes it from there, and checks with you before it pays.'; museRefresh(); }).catch(e => { if (!e || e.name !== 'AbortError') copyText(text, copied, () => toast(text)); });
    else copyText(text, copied, () => toast('Couldn’t copy it here.'));
  }
  /* The Connect Plant Book QR code opens the app with #nexus=<this PC's Tailscale address and phone key>. */
  function nexusFromHash() {
    const m = /(?:^#|&)nexus=([A-Za-z0-9_-]+)/.exec(location.hash || ''); if (!m) return false;
    let c = null; try { c = JSON.parse(unb64url(m[1])); } catch (e) { c = null; }
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    const local = /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
    const okUrl = c && typeof c.u === 'string' && (/^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)*\.ts\.net\/$/i.test(c.u) || (local && /^http:\/\/(127\.0\.0\.1|localhost):\d+\/$/.test(c.u)));
    if (!okUrl || !/^[0-9a-f]{32,128}$/i.test(String(c.k || ''))) { toast('That connect code didn’t look right. Run Connect Plant Book on the PC again.', 4000); return true; }
    NEXUS = { u: c.u, k: String(c.k).toLowerCase(), pc: String(c.pc || 'shadowfax').slice(0, 40), at: todayISO() };
    store.raw('nexus', NEXUS);
    nexusCall('GET', 'api/plantbook/ping')
      .then(r => toast(r.status === 200 && r.data.keyOk ? 'Connected to ' + pcName() + '. Ask Muse can reach it now.' : 'Saved, but ' + pcName() + ' didn’t accept the key yet. Run Connect Plant Book again.', 4500))
      .catch(() => toast('Saved. ' + pcName().replace(/^./, x => x.toUpperCase()) + ' didn’t answer yet; check that Tailscale is on.', 4500));
    if (SHEET && SHEET.kind === 'plant') refreshSheet();
    return true;
  }

  /* ----- The Landing: send a Gardyn task to Josh's daily page -----
     The Landing (hectrvictorious.github.io/the-landing/) is Josh's daily page, an app at this same web address. Its own
     Add a reminder form leaves a note in its inbox, { kind: 'capture', ref: 'add/reminder', value: {t, due, time,
     repeat} }; The Landing shows the note at once (on its day at the top of Today, and in Loops until then) and
     Claude's next pass files it as a reminder. A task sent from here is that same note, travelling the way The
     Landing's own taps do: sealed with The Landing's key (AES-GCM, the envelope in its site/app.js) and handed to
     GitHub, which starts The Landing's site workflow with it. That job keeps the task and puts it in the sealed copy
     The Landing's site carries. Both apps used a public relay (ntfy.sh) until it stopped taking messages from web pages
     on December 16, 2026. The Landing moved to GitHub on December 23 (its PR 29), and this followed.
     Both keys are The Landing's. They're read where it keeps them on this phone and never copied, kept, shown or backed
     up here: tl.key seals a task, and tl.gh is the GitHub key Josh pastes in at the top of The Landing's Today, which
     can start that app's own jobs and nothing else. Without tl.key a task can still be copied into Tell The Landing.
     A task stays in pb:landing until GitHub has it, however long that takes, and Care says what it's waiting for. The
     app never drops one that hasn't gone. Only Josh can let it go.
     Keep the envelope, the handover and the note in step with The Landing's site/app.js (sealGroup, aadOf, setKey,
     handOver), site/page.js (addInbox, remsave), tools/take_taps.py and tools/landing_sync.py (check_op). */
  const LD = { hand: 'https://api.github.com/repos/Hectrvictorious/the-landing/actions/workflows/site.yml/dispatches', home: '/the-landing/', copy: '/the-landing/data/sync.json', tz: 'America/New_York', chunk: 2700, room: 60000 };   // room: GitHub takes 65,535 characters at once
  const LD_PART = [['', 'Any time'], ['morning', 'Morning'], ['afternoon', 'Afternoon'], ['evening', 'Evening']];
  const LD_REP = [['', 'Just once'], ['daily', 'Every day'], ['weekly', 'Every week'], ['monthly', 'Every month']];
  const LD_WAIT = [60000, 300000, 900000, 3600000];   // when GitHub says "not now", wait longer each time
  const LD_AGAIN = [20 * 60000, 36e5, 3 * 36e5];      // how long a task GitHub took may be missing from The Landing's copy before it goes again
  const LW = { busy: false, why: '', no: 0, until: 0, t: 0, checked: 0, gh: '', again: new Set() };
  /* The Landing remembers for three weeks which tasks it has, so inside that time one can go again, even out of a
     restored backup, and still arrive once. An older one that never went waits for Josh to say so. */
  const landOld = x => Date.now() - (Date.parse(x.d.at) || x.ts) > 20 * 864e5;
  let LAND = [];
  /* Two kinds from before 2026.12.23b wait again. One hadn't gone in a week, was marked 'stale' and was never tried
     again. The other reads 'sent', but went to an address The Landing had left on December 12, 2026, so it may never
     have been seen. */
  function loadLand() {
    const o = store.get('landing', null); LAND = o && Array.isArray(o.sent) ? o.sent.filter(x => x && x.id && x.p && x.d && x.t && x.due) : [];
    LAND.forEach(x => { if (!x.n && (x.st === 'stale' || (x.st === 'sent' && x.at > Date.UTC(2026, 11, 12, 15) && !landOld(x)))) x.st = 'wait'; });
  }
  loadLand();
  const landOne = id => LAND.find(x => x.id === id);
  /* Every change starts from what's stored, so two open copies of the app can't undo each other. Past 40 tasks the
     oldest that went make way. One that hasn't gone never does. */
  function keepLand(fn, fresh) {
    loadLand(); fn();
    while (LAND.length > 40) { const i = LAND.findIndex(ldGone); if (i < 0) break; LAND.splice(i, 1); }
    const v = { v: 1, sent: LAND }; if (fresh) store.set('landing', v); else store.raw('landing', v);   // only a new task counts as something to back up
  }
  const ldB64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const ldUn64 = s => { s = String(s).replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
  const ldRid = n => ldB64(crypto.getRandomValues(new Uint8Array(n)));
  async function ldHex(bytes) { return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), x => x.toString(16).padStart(2, '0')).join(''); }
  async function ldFetch(url, opts, ms) { const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), ms || 12000); try { return await fetch(url, Object.assign({ signal: ctl.signal }, opts || {})); } finally { clearTimeout(tm); } }
  /* What The Landing keeps on this phone under its own names. */
  function landHas(k) { try { return isSite() && window.crypto && crypto.subtle ? JSON.parse(localStorage.getItem('tl.' + k) || 'null') : null; } catch (e) { return null; } }
  /* Its key: 32 random bytes, base64url. */
  function landRaw() { const v = landHas('key'); return typeof v === 'string' && /^[A-Za-z0-9_-]{43}$/.test(v) ? v : null; }
  /* Its GitHub key. Only the kind made for one repository, the only kind it takes. */
  function landGh() { const v = landHas('gh'); return v && typeof v.key === 'string' && /^github_pat_[A-Za-z0-9_]{20,250}$/.test(v.key) ? v.key : null; }
  let LK = null;
  async function landKey() {
    const raw = landRaw(); if (!raw) return null;
    if (LK && LK.raw === raw) return LK;
    const bytes = ldUn64(raw);
    LK = { raw, key: await crypto.subtle.importKey('raw', bytes, { name: 'AES-GCM' }, false, ['encrypt']), fp: (await ldHex(bytes)).slice(0, 8) };
    return LK;
  }
  /* One tap, sealed as The Landing seals its own: what the envelope says in the clear is bound to its contents. */
  async function landSeal(K, x, ts) {
    const te = new TextEncoder(), body = te.encode(JSON.stringify({ id: x.id, ts, w: 'set', p: x.p, d: x.d }));
    const n = Math.max(1, Math.ceil(body.length / LD.chunk)), out = [];
    for (let i = 0; i < n; i++) {
      const e = { v: 1, fp: K.fp, id: x.id + '.' + i, k: 'o', ts, g: x.id, i, n };
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: te.encode(['L1', e.fp, e.id, e.k, e.ts, e.g, e.i, e.n].join('|')) }, K.key, body.subarray(i * LD.chunk, (i + 1) * LD.chunk));
      e.iv = ldB64(iv); e.ct = ldB64(new Uint8Array(ct)); out.push(e);
    }
    return out;
  }
  const ldYMD = () => { try { return new Intl.DateTimeFormat('en-CA', { timeZone: LD.tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); } catch (e) { return todayISO(); } };
  const ldDay = ymd => { const [y, m, d] = ymd.split('-').map(Number); return DAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()].slice(0, 3) + ', ' + fmtDate(ymd); };
  const ldRepWord = r => (LD_REP.find(x => x[0] === r && r) || ['', ''])[1].toLowerCase();
  const ldWhen = x => ldDay(x.due) + (x.time ? ', in the ' + x.time : '') + (x.repeat ? ', ' + ldRepWord(x.repeat) : '');
  /* The note, word for word what The Landing's own reminder form writes, plus where it came from. */
  const landNote = x => ({ at: new Date().toISOString(), day: ldYMD(), handled: false, kind: 'capture', text: 'Reminder: ' + x.t + ' (' + ldWhen(x) + '). From the Plant Book, for the Gardyn towers.', ref: 'add/reminder', value: JSON.stringify({ t: x.t, due: x.due, time: x.time, repeat: x.repeat }) });
  function landAdd(task) {
    const x = { id: ldRid(12), ts: Date.now(), p: 'inbox/' + ldRid(15), t: task.t, due: task.due, time: task.time || '', repeat: task.repeat || '', from: task.from || '', st: 'wait' };
    x.d = landNote(x); keepLand(() => { LAND.push(x); }, true); loadLand();
    return landOne(x.id);   // nothing, when this browser isn't keeping what the app saves
  }
  const ldGone = x => x.st === 'sent' || x.st === 'kept';
  const landAsks = x => x.st === 'stale' || (x.st === 'wait' && landOld(x));
  const landDue = x => (x.st === 'wait' && !landOld(x)) || (x.st === 'sent' && LW.again.has(x.id));
  /* Hand GitHub what's waiting, all together. If it can't go it stays on this phone for the next try: when the app opens
     or comes back to the screen, when the phone finds a connection, and once a minute while something waits. */
  async function landFlush() {
    clearTimeout(LW.t);
    const gh = landGh(); if (LW.busy || !gh || !landRaw() || !LAND.some(landDue)) return;
    if (gh !== LW.gh) { LW.gh = gh; LW.why = ''; LW.no = LW.until = 0; }   // a new key gets its try at once
    if (Date.now() < LW.until) { LW.t = setTimeout(landFlush, LW.until - Date.now() + 300); return; }
    LW.busy = true; if (!LW.why) landPaint();
    const going = new Map(), envs = []; let took = false;
    const later = (why, ms) => { LW.why = why; LW.until = Date.now() + Math.max(ms || 0, why === 'key' ? 36e5 : LD_WAIT[Math.min(LW.no++, LD_WAIT.length - 1)]); };
    try {
      const K = await landKey(); let room = LD.room;
      for (const x of LAND.filter(landDue)) {
        const ts = Date.now() - x.ts > 7 * 864e5 ? Date.now() : x.ts;   // The Landing turns away anything stamped more than 15 days ago
        const e = await landSeal(K, x, ts), size = JSON.stringify(JSON.stringify(e)).length; if (size > room) continue;
        room -= size; going.set(x.id, ts); envs.push(...e);
      }
      const r = going.size && await ldFetch(LD.hand, { method: 'POST', cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', headers: { Authorization: 'Bearer ' + gh, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' }, body: JSON.stringify({ ref: 'main', inputs: { taps: JSON.stringify(envs) } }) }, 20000);
      if (r && r.ok) {
        took = true; LW.why = ''; LW.no = 0;
        keepLand(() => LAND.forEach(x => { if (going.has(x.id)) { x.st = 'sent'; x.ts = going.get(x.id); x.at = Date.now(); x.n = (x.n || 0) + 1; LW.again.delete(x.id); } }));
      } else if (r) {
        let said = ''; try { said = String((await r.json()).message || ''); } catch (e) { said = ''; }
        const rest = (+r.headers.get('retry-after') || 0) * 1000, full = r.status === 429 || (r.status === 403 && (rest || r.headers.get('x-ratelimit-remaining') === '0' || /rate limit|abuse|temporar/i.test(said)));
        later(full ? 'busy' : [401, 403, 404].includes(r.status) ? 'key' : String(r.status), rest);
      }
    } catch (e) {   // no signal, unless this site still answers: then it's GitHub that doesn't
      if (await ldFetch('./?t=' + Date.now(), { method: 'HEAD', cache: 'no-store' }, 8000).then(r => r.ok, () => false)) later('silent'); else LW.why = 'signal';
    }
    LW.busy = false;
    if (took) { landChanged(); if (LAND.some(landDue)) LW.t = setTimeout(landFlush, 300); } else landPaint();
  }
  /* Sent by a tap: whatever stopped the last one is old news, unless GitHub asked to be left alone for a while. */
  function landTry() { if (Date.now() >= LW.until) LW.why = ''; landChanged(); return landFlush(); }
  /* GitHub saying yes isn't the end of it: The Landing's site shows what it has in its sealed copy, a few minutes later,
     and keeps it there six days. One that isn't in it goes again, up to three times. It's the same note with the same
     id, so it can't arrive twice. */
  async function landCheck(force) {
    const now = Date.now(), look = x => (x.st === 'sent' || (x.st === 'stale' && x.n)) && now - x.at < 5 * 864e5;
    if (!isSite() || !LAND.some(look) || (!force && now - LW.checked < 10 * 60000)) return;
    LW.checked = now;
    let have = null;
    try { const r = await ldFetch(LD.copy + '?t=' + now, { cache: 'no-store' }, 15000), j = r.ok ? await r.json() : null; if (j && Array.isArray(j.events)) have = new Set(j.events.map(e => e && e.g)); } catch (e) { have = null; }
    if (!have) return;
    LW.again.clear();
    keepLand(() => LAND.filter(look).forEach(x => {
      const n = x.n || 1;
      if (have.has(x.id)) x.st = 'kept';
      else if (now - x.at > LD_AGAIN[Math.min(n, LD_AGAIN.length) - 1]) { if (n > LD_AGAIN.length) x.st = 'stale'; else LW.again.add(x.id); }
    }));
    landChanged();
    if (LW.again.size) landFlush();
  }
  const landNow = () => LW.busy && !LW.why;   // on its way for the first time; a later try is quiet, and the reason stays up until it goes
  /* Why a task is still on this phone, and what gets it moving. */
  const LN_WHY = {
    link: 'The Landing isn’t set up in this browser yet. Open it here once (on its Horizon page, tap Open in Chrome), and tasks go by themselves.',
    step: 'Tasks go through GitHub now, and that takes one step, once. It’s at the top of Today in The Landing, and it covers the Plant Book too. If you don’t see it there, check anything off in The Landing and it comes up.',
    key: 'GitHub turned The Landing’s key away. The step for a new one comes up at the top of Today in The Landing. If you don’t see it there, check anything off in The Landing and look again in an hour.',
    busy: 'GitHub is busy. It tries again by itself.',
    silent: 'GitHub isn’t answering. It tries again by itself.',
    signal: 'There’s no signal. It goes by itself when there is.'
  };
  const landWhy = () => !landRaw() ? 'link' : !landGh() ? 'step' : LW.why;
  const landSays = () => { const w = landWhy(); return LN_WHY[w] || (w ? 'GitHub answered with a ' + w + '. It tries again by itself. If this is still here tomorrow, tell Claude that number.' : 'It goes by itself in a moment.'); };
  const landFix = cls => ['link', 'step', 'key'].includes(landWhy()) ? '<a class="btn small' + (cls || '') + '" href="' + LD.home + '" target="_blank" rel="noopener">Open The Landing</a>' : '';
  /* The ones to point out on the Towers tab: stuck until Josh does something, or here for more than a day. */
  const landStuck = () => !isSite() ? 0 : LAND.filter(x => landAsks(x) || (x.st === 'wait' && (landFix() || Date.now() - x.ts > 864e5))).length;
  function landPaint() { renderWatch(); if (!$('view-care').hidden) renderLand(); if (SHEET && SHEET.kind === 'land' && SHEET.sent) refreshSheet(); }
  function landChanged() { if (!$('view-care').hidden) renderCare(); landPaint(); }
  const ldLive = x => x.repeat || x.due >= todayISO();
  function landFor(from) { for (let i = LAND.length - 1; i >= 0; i--) if (LAND[i].from === from && ldLive(LAND[i])) return LAND[i]; return null; }
  const ldSaid = x => (x.st === 'kept' ? 'On The Landing for ' : ldGone(x) ? 'Sent to The Landing, for ' : 'Waiting to go to The Landing, for ') + ldWhen(x) + '.';

  /* The sheet: the same three questions The Landing's own reminder form asks. */
  function landOpen(pre) {
    const t = todayISO(), due = pre.due && pre.due > t ? pre.due : t, back = SHEET && SHEET.kind !== 'land' ? SHEET : null;
    landSheet({ kind: 'land', t: String(pre.t || '').replace(/\s+/g, ' ').trim().slice(0, 150), due, sug: pre.due && pre.due > addDays(t, 1) ? pre.due : '', why: pre.why || '', head: pre.head || '', time: '', repeat: '', from: pre.from || '', sent: '', back, backTop: back ? $('sheet').scrollTop : 0 });
    if (!back) $('sheet').scrollTop = 0;
  }
  function landSheet(S) {
    const t = todayISO(), x = S.sent ? LAND.find(y => y.id === S.sent) : null, key = landRaw(), site = isSite();
    const chip = (act, v, label, on, sub) => '<button data-act="' + act + '" data-v="' + esc(v) + '" aria-pressed="' + on + '">' + esc(label) + (sub ? ' <small>' + esc(sub) + '</small>' : '') + '</button>';
    const days = [[t, 'Today'], [addDays(t, 1), 'Tomorrow']];
    if (S.sug) days.push([S.sug, ldDay(S.sug), S.why]);
    if (S.sug !== addDays(t, 7)) days.push([addDays(t, 7), 'In a week']);
    let h = '<div><div class="eyebrow">The Landing</div><h2 id="sheetTitle">Send it to your day</h2><p class="small" style="margin:4px 0 0">A reminder on The Landing, your daily page: on its day it sits at the top of Today, and it waits in Loops until then.' + (S.head ? ' ' + esc(S.head) : '') + '</p></div><div class="land">';
    if (x) {
      const went = ldGone(x), fix = went ? '' : landFix(' primary');
      h += '<p class="mu-st ' + (went ? 'ok' : landNow() ? '' : 'warn') + '" role="status"><b>' + esc(x.t) + '</b><br>' + esc(x.st === 'kept' ? 'It’s on The Landing for ' + ldWhen(x) + '.' : went ? 'Sent for ' + ldWhen(x) + '. The Landing shows it in a few minutes, and Claude files it at its next pass.' : landNow() ? 'Sending it for ' + ldWhen(x) + '…' : 'Saved on this phone for ' + ldWhen(x) + '. ' + landSays()) + '</p>';
      h += '<div class="btnrow">' + fix + '<button class="btn small' + (fix ? '' : ' primary') + '" data-act="lnDone">Done</button><button class="btn small ghost" data-act="lnAgain">Send another</button></div>';
    } else {
      h += '<label class="mu-note" for="lnT"><span>What should it say?</span><input id="lnT" type="text" maxlength="150" autocomplete="off" placeholder="Tank Refresh (fruiting tower)" value="' + esc(S.t) + '"></label>';
      h += '<div class="ln-q"><span>Which day?</span><div class="dchips">' + days.map(d => chip('lnDay', d[0], d[1], S.due === d[0], d[2])).join('') + '</div><input id="lnDue" type="date" min="' + t + '" value="' + esc(S.due) + '" aria-label="The day"></div>';
      h += '<div class="ln-q"><span>What part of the day?</span><div class="dchips">' + LD_PART.map(p => chip('lnTime', p[0] || 'any', p[1], S.time === p[0])).join('') + '</div></div>';
      h += '<div class="ln-q"><span>Does it repeat?</span><div class="dchips">' + LD_REP.map(p => chip('lnRep', p[0] || 'once', p[1], S.repeat === p[0])).join('') + '</div></div>';
      if (key) h += '<div class="btnrow"><button class="btn small primary" data-act="lnSend">Send to The Landing</button><button class="btn small ghost" data-act="lnDone">Cancel</button></div><p class="small muted mu-foot">It goes from this phone by way of GitHub, sealed so only The Landing can read it. The Plant Book uses The Landing’s own keys where The Landing keeps them, and never stores them.</p>';
      else h += '<p class="mu-st warn">' + (site ? 'The Landing isn’t set up in this browser yet, so the Plant Book can’t reach it. Open The Landing here once (on its Horizon page, tap Open in Chrome), and this sends straight to it. Until then, copy it into Tell The Landing.' : 'Sending to The Landing works in the Plant Book on your phone. Here, copy it into Tell The Landing.') + '</p><div class="btnrow"><button class="btn small primary" data-act="lnCopy">Copy it</button><button class="btn small ghost" data-act="lnDone">Cancel</button></div>';
    }
    showSheet(h + '</div>', S);
  }
  function landRead(S) {
    const el = $('lnT'), t = String(el ? el.value : S.t).replace(/\s+/g, ' ').trim().slice(0, 150);
    if (!t) { toast('Say what the task is first.'); if (el) el.focus(); return null; }
    if (!(S.due >= todayISO())) { toast('Pick today or a later day.'); return null; }
    S.t = t; return { t, due: S.due, time: S.time, repeat: S.repeat, from: S.from };
  }
  async function landSend() {
    const S = SHEET; if (!S || S.kind !== 'land' || S.sent) return;
    const v = landRead(S); if (!v) return;
    const x = landAdd(v); if (!x) { toast('This browser isn’t keeping anything for the app, so this can’t wait here. Write it in The Landing instead.', 5000); return; }
    S.sent = x.id; await landTry();
    const y = landOne(x.id); if (y && !(SHEET && SHEET.kind === 'land' && SHEET.sent === x.id)) toast(ldGone(y) ? 'Sent to The Landing.' : 'Saved, but it hasn’t gone yet. Care, under The Landing, says why.', 3500);   // the sheet says so itself while it's open
  }
  /* The words to paste somewhere else: from the sheet, or for one that's waiting. */
  function landCopy(x) {
    const S = SHEET, v = x || (S && S.kind === 'land' ? landRead(S) : null); if (!v) return;
    const text = 'Don’t let me forget: ' + v.t + ', ' + ldWhen(v) + '. (From the Plant Book, for the Gardyn towers.)';
    copyText(text, () => toast(x ? 'Copied. Once it’s pasted somewhere else, let it go here so it doesn’t go twice.' : 'Copied. Paste it into Tell The Landing.', x ? 4500 : 3000), () => toast(text, 6000));
  }
  /* Josh's word on one that's waiting: send it after all, or let it go. */
  function landGo(id) { keepLand(() => { const x = landOne(id); if (x) { x.st = 'wait'; x.ts = Date.now(); x.d.at = new Date().toISOString(); x.d.day = ldYMD(); delete x.at; delete x.n; } }); landTry(); }
  function landLet(id) { if (LW.busy) { toast('It’s on its way right now. Look again in a moment.', 3000); return; } keepLand(() => { LAND = LAND.filter(x => x.id !== id || ldGone(x)); }, true); landChanged(); toast('Let go.'); }
  function landBack() {
    const S = SHEET; if (!S || S.kind !== 'land' || !S.back) { hideSheet(); return; }
    const top = S.backTop; SHEET = S.back; refreshSheet(); $('sheet').scrollTop = top;
  }
  /* What each place in the book puts in the sheet. */
  function landCare(id) {
    const c = P.care.find(x => x.id === id); if (!c) return;
    const s = careStatus(c);
    landOpen({ t: c.title + ' (' + c.where.toLowerCase() + ')', due: s.state === 'ok' ? s.due : '', why: 'when it’s due', from: 'care:' + id });
  }
  const ldFruit = pid => pid === 'strawberry' ? 'strawberries' : fw(pid, 2);
  function landPlant(pid, podId) {
    const pl = P.plants[pid]; if (!pl) return;
    const pod = podId && POD[podId] && parse(cur(POD[podId])) ? POD[podId] : null;
    if (pl.group === 'fruit') {
      const m = fruitModel(pid), next = !m.now.length && m.next && m.next > todayISO() ? m.next : '';
      landOpen({ t: 'Pick the ripe ' + ldFruit(pid), due: next, why: 'first ripe', from: 'plant:' + pid, head: m.now.length ? 'Going by the flowers you logged, ' + plural(m.now.length, fw(pid, 1), fw(pid, 2)) + ' should be ripe now.' : next ? 'Going by the flowers you logged, the first should be ripe about ' + fmtDate(next) + '.' : '' });
      return;
    }
    const last = pod ? PICK[pod.id] : null, next = last ? addDays(last, PICK_EVERY) : '';
    landOpen({ t: 'Harvest the ' + pl.name + (pod ? ' (' + seatName(cur(pod), true) + ')' : ''), due: next, why: 'a week on', from: 'plant:' + (pod ? pod.id : pid) });
  }
  function landPick() { landOpen({ t: 'Picking round, both towers', from: 'pick' }); }
  function landBtn(act, attrs, from, quiet) {
    const x = landFor(from);
    return '<div class="ln-row' + (quiet ? ' quiet' : '') + '"><button class="' + (quiet ? 'linkish' : 'btn small ghost') + '" data-act="' + act + '"' + attrs + '>Send to The Landing</button>' + (x ? '<span class="small muted">' + esc(ldSaid(x)) + '</span>' : '') + '</div>';
  }
  function landItem(x) {
    const id = ' data-id="' + esc(x.id) + '"', asks = landAsks(x), went = ldGone(x), off = landNow() && !asks && !went;
    return '<div class="ln-it"><span><b>' + esc(x.t) + '</b><span class="small">' + esc(ldWhen(x)) + '</span>' + (asks ? '<span class="small">' + (x.st === 'stale' ? 'GitHub took it four times, and it never showed up on The Landing. Tell Claude.' : 'It’s from ' + fmtDate(x.d.day) + ', so it goes only if you say so.') + '</span>' : '') + '</span>' +
      '<span class="chip ' + (went ? 'ok' : off ? '' : 'wait') + '">' + (x.st === 'kept' ? 'Arrived' : went ? 'Sent' : off ? 'Sending' : 'Waiting') + '</span>' +
      (went || off ? '' : '<span class="ln-do">' + (asks ? '<button class="linkish" data-act="lnGo"' + id + '>Send it now</button>' : '') + '<button class="linkish" data-act="lnWords"' + id + '>Copy it</button><button class="linkish" data-act="lnLet"' + id + '>Let it go</button></span>') + '</div>';
  }
  function renderLand() {
    const el = $('landCard'); if (!el) return;
    const here = LAND.filter(x => !ldGone(x)), went = LAND.filter(ldGone).slice(-6).reverse(), fix = isSite() ? landFix(' primary') : '';
    $('landCount').textContent = here.length ? here.length + ' waiting' : '';
    let h = '<p class="small" style="margin:0">Send a Gardyn job to The Landing, your daily page, and it sits at the top of Today on its day. Send to The Landing is on each job above, under Harvest on every plant on the towers, and on the picking round.</p>';
    const n = (fix ? here : here.filter(landDue)).length;   // the ones the reason is about
    if (fix || (isSite() && LW.why && n)) h += '<p class="mu-st warn">' + (n ? '<b>' + plural(n, 'task hasn’t', 'tasks haven’t') + ' gone yet.</b> ' : '') + esc(landSays()) + '</p>';
    h += '<div class="btnrow">' + fix + '<button class="btn small' + (fix ? '' : ' primary') + '" data-act="lnNew">Write a task</button></div>';
    if (here.length) h += '<div class="ln-sent"><div class="eyebrow">Waiting to go</div>' + here.map(landItem).join('') + '</div>';
    if (went.length) h += '<div class="ln-sent"><div class="eyebrow">Sent lately</div>' + went.map(landItem).join('') + '</div>';
    mailFill(el, h);
  }

  /* ----- Notes to Claude (Dec 23, 2026) -----
     Josh asked on December 5, 2026 for what The Landing has: a box on the thing he's looking at, sent to Claude in one
     tap, with the answer back under that thing by the next day. His notes are private and this code is public, so a note
     goes from this phone straight to a private repository of his on GitHub (ML.repo), as one issue, and Claude answers
     it in a comment there. The phone's key is a GitHub token he makes himself, good for that one repository's issues and
     nothing else. It's kept in pb:mailkey, on this phone only: it isn't in KEYS, so it never goes into a backup, and it
     is never shown, logged or sent anywhere but GitHub. Each time notes go out, the app first asks GitHub whether the
     repository is still private, and sends nothing if it isn't.
     pb:mail holds the notes and their answers, and backups carry it. A note keeps one id for life. Unless it's on its
     very first try, the app looks for that id on GitHub before sending, so a note can't arrive twice, not even from an
     old backup. Claude's side is tools/notes.py: keep mailIssue and mailPart in step with it. */
  const ML = { api: 'https://api.github.com/', repo: 'Hectrvictorious/plant-book-notes', words: 4000, answer: 6000, pics: 3, picBytes: 240000, part: 60000, keep: 200, bytes: 400000, gap: 5 * 60000 };
  const ML_ISSUES = 'repos/' + ML.repo + '/issues', ML_KEYS = 'https://github.com/settings/personal-access-tokens';
  const ML_FORM = ML_KEYS + '/new?name=Plant%20Book%20notes&description=' + encodeURIComponent('Lets the Plant Book on my phone file notes to Claude, and read the answers, in plant-book-notes. Nothing else.') + '&expires_in=366&issues=write';
  const ML_LATER = [60000, 300000, 900000, 3600000];   // when GitHub says "not now", wait longer each time
  const MB = { busy: false, checking: false, checked: 0, until: 0, refused: 0, why: '', at: 0, fresh: new Set(), t: 0, dt: 0 };
  let MAIL = { notes: [], drafts: {}, since: '' }, MK = null;
  function loadMail() {
    const o = store.get('mail', null) || {}, k = store.get('mailkey', null);
    MAIL = { notes: Array.isArray(o.notes) ? o.notes.filter(x => x && x.id && x.st) : [], drafts: o.drafts && typeof o.drafts === 'object' ? o.drafts : {}, since: typeof o.since === 'string' ? o.since : '' };
    MK = k && typeof k.k === 'string' ? k : null;
  }
  loadMail();
  const mailNote = id => MAIL.notes.find(x => x.id === id);
  const mailWaits = () => MAIL.notes.some(x => x.st === 'wait');
  const mailNew = x => (x.a || []).some(c => c.id > (x.seen || 0));
  const mailUnread = () => MAIL.notes.filter(mailNew).sort((a, b) => b.ts - a.ts);
  /* Every change starts from what's stored, so two open copies of the app (a tab and the installed one) can't undo each
     other. Only a note he writes counts as something new to back up. The oldest answered notes make way when the list
     gets long: this storage is shared with his other pages at this address. */
  function keepMail(fn, fresh) {
    loadMail(); fn();
    const pack = () => ({ v: 1, notes: MAIL.notes, drafts: MAIL.drafts, since: MAIL.since });
    while (MAIL.notes.length > ML.keep || JSON.stringify(pack()).length > ML.bytes) {
      const old = MAIL.notes.findIndex(x => x.st !== 'wait' && !mailNew(x));
      if (old < 0) break;
      MAIL.notes.splice(old, 1);
    }
    if (fresh) store.set('mail', pack()); else store.raw('mail', pack());
  }
  const editNote = (id, fn) => keepMail(() => { const x = mailNote(id); if (x) fn(x); });

  /* What a note is about: the thing in words, and the ids Claude needs. */
  function mailAbout(k, ref) {
    const A = (on, o) => Object.assign({ k, key: ref ? k + ':' + ref : k, ref: ref || '', on }, o || {});
    if (k === 'pod' && POD[ref]) { const p = POD[ref], s = cur(p); return A(p.label + ', ' + (parse(s) ? seatName(s, true) : s === 'out' ? 'pulled' : 'in ' + seatWords(s)), { pid: p.p, pod: ref, seat: parse(s) ? s : '' }); }
    if (k === 'plant' && P.plants[ref]) return A(P.plants[ref].name, { pid: ref });
    if (k === 'seat' && parse(ref)) return A(seatTitle(ref), { seat: ref });
    if (k === 'care') { const c = P.care.find(x => x.id === ref); if (c) return A(c.title + ', ' + c.where.toLowerCase()); }
    if (k === 'doctor') { const d = P.doctor.find(x => x.id === ref); if (d) return A('Plant Doctor: ' + d.title); }
    if (k === 'trouble') { const c = trById(ref); if (c) return A('Plant trouble: ' + trName(c), { pid: P.plants[c.p] ? c.p : '', pod: c.pod && POD[c.pod] ? c.pod : '', seat: parse(c.at) ? c.at : '' }); }
    if (k === 'bowl') return A('Tonight’s bowl');
    if (k === 'change') return A('Changes to your towers');
    if (k === 'app') return A('The Plant Book itself');
    return { k: 'any', key: 'any', ref: '', on: 'Your towers' };
  }
  /* The same thing again for a follow-up, even if the pod it was about has gone from the map. */
  const mailSame = x => { const A = mailAbout(x.k, x.key.slice(x.k.length + 1)); return A.key === x.key ? A : { k: x.k, key: x.key, ref: '', on: x.on, pid: x.pid, pod: x.pod, seat: x.seat }; };
  /* For each kind: the line beside the button, the hint in the empty box, where the answer comes back, and the button's
     own words when they aren't the usual ones. */
  const ML_ASK = {
    pod: ['Ask about it, or say what you see.', 'The lower leaves are going yellow. Is it light, food or age?', 'on this plant’s page'],
    plant: ['Ask about it, or say what you know.', 'How would this do on the salad tower?', 'on this plant’s page'],
    seat: ['Ask what would do well here.', 'What would you plant here, and why?', 'on this seat'],
    care: ['', 'Is this still the right amount, and the right week?', 'under this job'],
    doctor: ['Not quite it? Say what you see.', 'It looks like this, but…', 'here in the Plant Doctor'],
    trouble: ['', 'It’s drooping more today. What now?', 'on this entry', 'Ask Claude about it'],
    bowl: ['Ask what it’s missing.', 'What would you add to this one?', 'under the bowl'],
    app: ['Something off, or something you’d like it to do.', 'I wish this could…', 'here in Ideas'],
    change: ['', 'One more thing about these changes…', 'in Care'],
    any: ['', 'A question, something you noticed, something to change.', 'in Care']
  };
  /* What goes along with his words: what this phone knows and Claude can't see. He can read every line before it goes. */
  function mailFacts(A) {
    const out = [], lc = s => s.replace(/^./, c => c.toLowerCase()), T = t => P.towers[t].name;
    const picked = p => p.label + ': ' + (P.plants[p.p].group === 'fruit' ? lc(fruitStatus(fruitModel(p.p))) : PICK[p.id] ? 'last picked ' + fmtDate(PICK[p.id]) : 'no picking logged') + '.';
    const tower = t => {
      const jobs = P.care.filter(c => c.where === T(t) || c.where === 'Both towers'), did = jobs.filter(c => CARE[c.id]), not = jobs.filter(c => !CARE[c.id]).map(c => c.title.replace(/, .*/, ''));
      out.push(T(t) + ' care' + (did.length ? ', last done: ' + did.map(c => c.title.replace(/, .*/, '') + ' ' + fmtDate(CARE[c.id])).join(', ') + '.' + (not.length ? ' Not logged: ' + not.join(', ') + '.' : '') : ': nothing logged yet.'));
    };
    const seat = s => {
      const L = layout(s[0], 'now')[s];
      out.push(seatTitle(s) + ' (' + s + '): ' + ZONE[zoneOf(s)].toLowerCase() + ', faces ' + facing(s) + '. ' + (L.pods.length ? 'In it: ' + listWords(L.pods.map(p => p.label)) + '.' : L.hold && L.hold.cap ? 'A Cap is on it.' : 'It’s open.') + ' ' + twoUp(s, 'now'));
      if (PODS.seats[s]) out.push('In a printed pod since ' + fmtDate(PODS.seats[s].since) + '.');
    };
    if (A.k === 'pod' && POD[A.pod]) {
      const p = POD[A.pod], c = p.id in MINE.seat ? MINE.last[p.id] : null;
      if (A.seat) seat(A.seat); else out.push(p.label + ' is ' + (cur(p) === 'out' ? 'pulled' : 'in ' + seatWords(cur(p))) + '.');
      if (c) out.push('Your own change, ' + fmtDate(c.d) + ': ' + lc(chWords(c)) + '.');
      if (A.seat) out.push(picked(p), swFact(p));
    }
    if (A.k === 'plant' && P.plants[A.pid]) {
      const pl = P.plants[A.pid], on = P.pods.filter(p => p.p === A.pid && onTowerNow(p));
      out.push(on.length ? 'On your towers: ' + on.map(p => p.label + ' at ' + seatWords(cur(p), true)).join('; ') + '.' : 'Not on your towers now' + (pl.status !== 'tower' && STATUS_SHORT[pl.status] ? ': ' + STATUS_SHORT[pl.status] + (SCOUT[A.pid] ? ', on your shortlist' : '') : '') + '.');
      (pl.group === 'fruit' ? on.slice(0, 1) : on.slice(0, 12)).forEach(p => out.push(picked(p)));
      swDome().filter(x => swPid(x) === A.pid).forEach(x => out.push('In the dome or Nursery: started ' + fmtDate(x.d) + (x.sp ? ', sprouted ' + fmtDate(x.sp) : ', not sprouted yet') + '.'));
      ['S', 'F'].forEach(t => { if (on.some(p => cur(p)[0] === t)) tower(t); });
    }
    if (A.k === 'trouble') {
      const c = trById(A.ref); if (c) out.push(...trFacts(c)); if (A.seat) seat(A.seat);
      if (POD[A.pod] && onTowerNow(POD[A.pod])) out.push(picked(POD[A.pod]));
    }
    if (A.k === 'seat' && parse(A.seat)) {
      seat(A.seat); if (MINE.last[A.seat]) out.push(mineSaid(MINE.last[A.seat], A.seat));
      const L = layout(A.seat[0], 'now')[A.seat], best = suggestFor(A.seat, L.pods.length ? L.pods[0].id : '').slice(0, 5);
      if (best.length) out.push('The book’s own suggestions here: ' + best.map(x => P.plants[x.pid].name).join(', ') + '.');
    }
    if (A.pid && VERD[A.pid]) out.push('Your verdict on it: ' + VNAME[VERD[A.pid].v] + '.');
    if (A.seat) tower(A.seat[0]);
    const job = A.k === 'care' && P.care.find(x => x.id === A.ref);
    if (job) { out.push('Every ' + everyText(job.every) + '. ' + (CARE[job.id] ? 'Last done ' + fmtDate(CARE[job.id]) + '; ' + lc(careStatus(job).text) + '.' : 'Not logged yet.')); ['S', 'F'].forEach(t => { if (job.where === T(t) || job.where === 'Both towers') tower(t); }); }
    if (A.k === 'doctor' || A.k === 'any') { tower('S'); tower('F'); }
    if (A.k === 'bowl') out.push(BOWL.length ? 'In it: ' + listWords(BOWL.map(id => P.plants[id].name)) + '. Dressing: ' + dressingFor(bowlTotals()).name + '.' : 'It’s empty right now.');
    if (!['change', 'app', 'bowl'].includes(A.k)) { const n = unsentMine().length + mailPending().size; if (n) out.push(plural(n, 'pod change', 'pod changes') + ' of yours that Claude hasn’t been told about yet.'); }
    if (A.k === 'trouble') out.push('It’s a question, not a change to your maps.');
    return out.filter(Boolean);
  }
  /* His journal stays on this phone unless he ticks the box in the sheet. */
  const mailJournal = A => (NOTES[A.pid] || []).slice(-12).map(n => 'Your journal, ' + fmtDate(n.d) + ': ' + n.t);

  /* ----- Notes to Claude: the way to GitHub and back ----- */
  /* One request. A no from GitHub becomes an error that says why, in one word for the screens. */
  async function mailCall(path, body, key) {
    const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 25000);
    try {
      const headers = { Authorization: 'Bearer ' + (key || MK.k), Accept: 'application/vnd.github+json' }; if (body) headers['Content-Type'] = 'application/json';
      const r = await fetch(ML.api + path, { method: body ? 'POST' : 'GET', headers, body: body ? JSON.stringify(body) : undefined, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: ctl.signal });
      if (r.ok) return await r.json();
      let m = ''; try { m = String((await r.json()).message || ''); } catch (e) { m = ''; }
      const ra = +r.headers.get('retry-after') || 0, limit = r.status === 403 && (ra || r.headers.get('x-ratelimit-remaining') === '0' || /rate limit|abuse|temporar/i.test(m));
      const why = limit ? 'later' : { 401: 'key', 403: 'write', 404: 'repo', 410: 'off', 422: 'no' }[r.status] || 'later';
      if (why === 'later') MB.until = Date.now() + Math.max(ra * 1000, ML_LATER[Math.min(MB.refused++, ML_LATER.length - 1)]);
      throw Object.assign(new Error('GitHub said ' + r.status), { why });
    } finally { clearTimeout(tm); }
  }
  const mailWhy = e => (e && e.why) || 'signal';
  /* Does the key open the notes repository, and is that fit to take a note? Private above all. */
  async function mailRepo(key) {
    const j = await mailCall('repos/' + ML.repo, null, key);
    if (j.private !== true) throw Object.assign(new Error('not private'), { why: 'public' });
    if (j.has_issues === false || j.archived) throw Object.assign(new Error('no issues'), { why: 'off' });
  }
  const mailTail = (tag, o) => '<!-- ' + tag + ' ' + JSON.stringify(o).replace(/--/g, '-\\u002d') + ' -->';
  function mailMark(body, tag) { const s = String(body || ''), i = s.lastIndexOf('<!-- ' + tag + ' '), j = i < 0 ? -1 : s.indexOf(' -->', i); if (j < 0) return null; try { return JSON.parse(s.slice(i + tag.length + 6, j)); } catch (e) { return null; } }
  /* The issue: his words first, then what the phone knows, then all of it again for tools/notes.py. */
  function mailIssue(x, pics) {
    const said = x.q || 'A photo, with no words.', ev = x.ev || [];
    const t = (ev.length ? plural(ev.length, 'pod change', 'pod changes') + ': ' + evGroups(ev).map(g => g[0].k === 'undo' ? g[0].t : groupWords(g, true)).join('; ') : x.on + ': ' + said).replace(/\s+/g, ' ');
    const o = { v: 1, id: x.id, k: x.k, key: x.key, on: x.on, q: x.q, facts: x.facts || [], day: x.d, at: new Date(x.ts).toISOString(), app: x.app };
    ['pid', 'pod', 'seat', 're'].forEach(f => { if (x[f]) o[f] = x[f]; });
    if (ev.length) o.ev = ev; if (pics.length) o.pics = pics;
    return { title: t.length > 120 ? t.slice(0, 119) + '…' : t, body: (x.re ? 'Follows up on #' + x.re + '.\n\n' : '') + said + '\n\n---\n**About:** ' + x.on + '\n' + (x.facts || []).map(f => '- ' + f).join('\n') + '\n\n' + (pics.length ? plural(pics.length, 'photo', 'photos') + ' in the comments below, in parts. ' : '') + '`tools/notes.py` in the Plant Book’s code reads this note.\n\n' + mailTail('plant-book-note', o) };
  }
  const mailPart = (x, p) => ({ body: '<details><summary>Photo ' + p.pic + ', part ' + p.n + ' of ' + p.of + '</summary>\n\n```\n' + p.s + '\n```\n\n</details>\n\n' + mailTail('plant-book-part', { id: x.id, pic: p.pic, n: p.n, of: p.of }) });
  /* Photos wait in a small database of their own (not the journal's) and leave it once they've gone. */
  async function mlPics(fn) {
    const d = await new Promise((res, rej) => { const r = indexedDB.open('plantbook-mail', 1); r.onupgradeneeded = () => r.result.createObjectStore('pics', { keyPath: ['note', 'i'] }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    try { return await new Promise((res, rej) => { const tx = d.transaction('pics', 'readwrite'), q = fn(tx.objectStore('pics')); tx.oncomplete = () => res(q && q.result); tx.onerror = tx.onabort = () => rej(tx.error); }); } finally { d.close(); }
  }
  const mlRange = id => IDBKeyRange.bound([id, 0], [id, 99]);
  const mlGet = id => mlPics(st => st.getAll(mlRange(id))).then(l => l.map(x => x.blob)).catch(() => []);
  const mlPut = (id, blobs) => mlPics(st => { blobs.forEach((blob, i) => st.put({ note: id, i, blob })); });
  const mlDrop = id => mlPics(st => { st.delete(mlRange(id)); }).catch(() => {});
  /* Photos left behind by a note that never got written down, say when the phone died in between. */
  async function mailSweep() { try { const have = new Set(MAIL.notes.filter(x => x.st === 'wait').map(x => x.id)), keys = await mlPics(st => st.getAllKeys()); for (const id of new Set(keys.map(k => k[0]))) if (!have.has(id) && !MB.fresh.has(id)) await mlDrop(id); } catch (e) {} }
  /* Redrawn at 1280 px or less and about 240 KB, so nothing the camera wrote into the file (like where it was) goes along. */
  async function mailShrink(file) {
    let b = await shrink(file); if (b.size <= ML.picBytes) return b;
    const im = await createImageBitmap(b);
    for (const [px, q] of [[1280, 0.7], [1280, 0.55], [1024, 0.6], [1024, 0.45], [800, 0.45]]) {
      const s = Math.min(1, px / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      b = await new Promise((res, rej) => c.toBlob(x => x ? res(x) : rej(new Error('no image')), 'image/jpeg', q));
      if (b.size <= ML.picBytes) break;
    }
    im.close(); return b;
  }

  /* A new note, kept on this phone first. Returns its id, or nothing if the browser wouldn't keep it. */
  function mailAdd(A, q, facts, more) {
    const x = Object.assign({ id: ldRid(9), ts: Date.now(), d: todayISO(), k: A.k, key: A.key, on: A.on, q, facts, app: APP_VERSION, st: 'wait' }, A.pid ? { pid: A.pid } : {}, A.pod ? { pod: A.pod } : {}, A.seat ? { seat: A.seat } : {}, more || {});
    MB.fresh.add(x.id);
    keepMail(() => { MAIL.notes.push(x); delete MAIL.drafts[A.key]; }, true);
    loadMail(); return mailNote(x.id) ? x.id : '';
  }
  /* Has this note arrived already? Its id is in the issue, so look before sending it a second time. */
  async function mailFind(x) {
    const since = new Date(x.ts - 864e5).toISOString().slice(0, 19) + 'Z';
    for (let p = 1; p <= 10; p++) {
      const list = await mailCall(ML_ISSUES + '?state=all&sort=created&direction=desc&per_page=100&page=' + p + '&since=' + since);
      const hit = list.find(i => (mailMark(i.body, 'plant-book-note') || {}).id === x.id);
      if (hit || list.length < 100) return hit || null;
    }
    return null;
  }
  /* One note: the issue, then its photos as comments. Each step is saved as it lands, so a lost signal picks up where it
     left off. */
  async function mailPost(id) {
    const x = mailNote(id); if (!x || x.st !== 'wait') return;
    const blobs = x.pics ? await mlGet(id) : [], parts = [];
    for (let i = 0; i < blobs.length; i++) { const s = await blobToB64(blobs[i]), of = Math.ceil(s.length / ML.part); for (let n = 1; n <= of; n++) parts.push({ pic: i + 1, n, of, s: s.slice((n - 1) * ML.part, n * ML.part) }); }
    let num = x.n, up = x.up || 0;
    if (!num) {
      if (x.tried && Date.now() - x.tried < 15000) { MB.until = x.tried + 15000; throw new Error('too soon'); }   // give the first try time to show up in GitHub's list
      let hit = x.tried || !MB.fresh.has(id) ? await mailFind(x) : null; const old = !!hit;
      if (!hit) {
        editNote(id, y => { y.tried = Date.now(); });
        try { hit = await mailCall(ML_ISSUES, mailIssue(x, blobs.map((_, i) => parts.filter(p => p.pic === i + 1).length))); }
        catch (e) { if (['key', 'write', 'repo', 'off', 'no'].includes(e.why)) editNote(id, y => { delete y.tried; if (e.why === 'no') y.st = 'no'; }); if (e.why === 'no') return; throw e; }   // a plain no: it didn't arrive
      }
      num = hit.number;
      // One that was there already may have its answer, so look again from the day it arrived.
      editNote(id, y => { y.n = num; y.c = hit.created_at; y.u = old ? '' : hit.updated_at; if (old && MAIL.since > hit.created_at) MAIL.since = hit.created_at; });
    }
    for (; up < parts.length; up++) {
      let c; try { c = await mailCall(ML_ISSUES + '/' + num + '/comments', mailPart(x, parts[up])); } catch (e) { if (e.why === 'no') break; throw e; }   // it won't take the photo, but his words are there
      editNote(id, y => { y.up = up + 1; y.c = c.created_at; });
    }
    editNote(id, y => { y.st = 'sent'; y.at = Date.now(); delete y.tried; delete y.facts; });
    if (x.pics) mlDrop(id);
    if (x.ev) mailTold(x.ev);
  }
  /* Send what's waiting: when he taps Send, when the app opens or comes back to the screen, when the phone finds a
     signal, and once a minute while something waits. One sender at a time, across every open copy of the app. When
     GitHub turns the key down, only a tap or ten minutes brings another try: hammering on it gets a phone blocked. */
  async function mailFlush(auto) {
    clearTimeout(MB.t);
    if (MB.busy || !MK || !isSite() || !mailWaits()) return;
    if (auto === true && MB.why && !['signal', 'later'].includes(MB.why) && Date.now() - MB.at < 600000) return;
    if (Date.now() < MB.until) { MB.t = setTimeout(mailFlush, MB.until - Date.now() + 300, true); return; }
    MB.busy = true; mailPaint();
    const all = async lock => {
      if (lock === null) return;
      await mailRepo(); loadMail();
      for (const x of MAIL.notes.filter(y => y.st === 'wait')) await mailPost(x.id);
      MB.why = ''; MB.refused = 0;
    };
    try { await (navigator.locks ? navigator.locks.request('plantbook-mail', { ifAvailable: true }, all) : all()); } catch (e) { MB.why = mailWhy(e); MB.at = Date.now(); }
    MB.busy = false; mailPaint();
    if (mailWaits() && (!MB.why || MB.until > Date.now())) MB.t = setTimeout(mailFlush, Math.max(MB.until - Date.now(), 3000) + 300, true);
  }

  /* Answers: every comment on a note that this phone didn't write. GitHub's list of changed issues says which to open. */
  const mailClean = s => String(s || '').replace(/<!--[\s\S]*?-->/g, '').replace(/\r/g, '').replace(/\s*\n-{3,}\s*\n+_?Generated by \[Claude Code\][^\n]*\s*$/i, '').trim().slice(0, ML.answer);
  async function mailAnswers(x, i) {
    const got = [];
    for (let p = 1; p <= 5; p++) {
      const cs = await mailCall(ML_ISSUES + '/' + i.number + '/comments?per_page=100&page=' + p + '&since=' + (x.c || i.created_at));
      cs.forEach(c => { const t = mailMark(c.body, 'plant-book-part') ? '' : mailClean(c.body); if (t) got.push({ id: c.id, t, at: c.created_at }); });
      if (cs.length < 100) break;
    }
    return got.slice(-10);
  }
  async function mailCheck(force) {
    const mine = MAIL.notes.filter(x => x.n);
    if (!MK || !isSite() || MB.checking || !mine.length || Date.now() < MB.until || (force !== true && Date.now() - MB.checked < ML.gap)) return false;
    MB.checking = true; MB.checked = Date.now(); if (force === true) mailPaint();
    const had = new Set(mailUnread().map(x => x.id)); let ok = true;
    try {
      const from = MAIL.since || mine.map(x => x.c || '').filter(Boolean).sort()[0] || ''; let top = '';
      for (let p = 1; p <= 10; p++) {
        const list = await mailCall(ML_ISSUES + '?state=all&sort=updated&direction=asc&per_page=100&page=' + p + (from ? '&since=' + from : ''));
        for (const i of list) {
          const x = MAIL.notes.find(y => y.n === i.number);
          if (x && x.u !== i.updated_at) { const a = await mailAnswers(x, i); editNote(x.id, y => { y.a = a; y.shut = i.state === 'closed'; y.u = i.updated_at; }); }
          if (i.updated_at > top) top = i.updated_at;
        }
        if (list.length < 100) break;
      }
      if (top) keepMail(() => { if (top > MAIL.since) MAIL.since = top; });
      if (['signal', 'later', 'key', 'repo'].includes(MB.why)) MB.why = '';
    } catch (e) { MB.why = mailWhy(e); MB.at = Date.now(); ok = false; }
    MB.checking = false; mailPaint();
    if (mailUnread().some(x => !had.has(x.id)) && force !== true && $('view-towers').hidden) toast('Claude answered. It’s at the top of the Towers tab.', 3200);
    return ok;
  }

  /* ----- Notes to Claude: what he sees ----- */
  /* Claude's answer as plain words with a little shape: paragraphs, lists, bold, and links, to the web or into this app
     (#p-borage, #seat-S9R). Everything else in it is shown as the characters it is. */
  function mailHTML(s) {
    const inline = t => {
      const held = [];
      const hold = (u, l) => { if (u.startsWith(SITE + '#')) u = u.slice(SITE.length); return '\u0001' + (held.push('<a href="' + esc(u) + '"' + (u[0] === '#' ? '' : ' target="_blank" rel="noopener"') + '>' + esc(l.replace(/\*\*/g, '')) + '</a>') - 1) + '\u0002'; };
      t = t.replace(/[\u0001\u0002]/g, '')
        .replace(/\[([^\]\n]+)\]\((https:\/\/[^\s()<>"]+(?:\([^\s()<>"]*\)[^\s()<>"]*)*|#[\w-]+)\)/g, (m, l, u) => hold(u, l))
        .replace(/https:\/\/[^\s()<>"“”\u0001\u0002]+/g, u => { const end = (/[.,;:!?'’*_]+$/.exec(u) || [''])[0], v = end ? u.slice(0, -end.length) : u; return hold(v, v.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, '')) + end; });
      return esc(t).replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>').replace(/`([^`\n]+)`/g, '$1').replace(/(^|[\s(“])[*_]([^*_\n]+)[*_](?=$|[\s).,;:!?”])/g, '$1<i>$2</i>').replace(/\u0001(\d+)\u0002/g, (m, i) => held[+i]);
    };
    const out = []; let para = [], list = null;
    const endP = () => { if (para.length) out.push('<p>' + para.join('<br>') + '</p>'); para = []; };
    const endL = () => { if (list) out.push('<' + list.t + '>' + list.i.map(x => '<li>' + x + '</li>').join('') + '</' + list.t + '>'); list = null; };
    String(s || '').split('\n').forEach(line => {
      const b = /^\s*(?:[-*•]|(\d+)[.)])\s+(.*)$/.exec(line), h = /^#{1,6}\s+(.*)$/.exec(line);
      if (b) { endP(); const t = b[1] ? 'ol' : 'ul'; if (!list || list.t !== t) { endL(); list = { t, i: [] }; } list.i.push(inline(b[2])); }
      else if (!line.trim()) { endP(); endL(); }
      else if (h) { endP(); endL(); out.push('<p><b>' + inline(h[1]) + '</b></p>'); }
      else if (list && /^\s{2,}/.test(line)) list.i[list.i.length - 1] += ' ' + inline(line.trim());
      else { endL(); para.push(inline(line.replace(/^>\s?/, ''))); }
    });
    endP(); endL();
    return out.join('');
  }
  /* A long answer opens with its first paragraphs; the rest is a tap away. */
  function mailAnswer(c) {
    const at = c.t.length > 1100 ? c.t.lastIndexOf('\n\n', 800) : -1, d = new Date(c.at);
    return '<div class="ml-a"><p class="ml-by">Claude' + (isNaN(d) ? '' : ' <span>' + MONTHS[d.getMonth()] + ' ' + d.getDate() + '</span>') + '</p>' + (at > 200 ? mailHTML(c.t.slice(0, at)) + '<details data-k="a' + c.id + '"><summary>The rest of it</summary>' + mailHTML(c.t.slice(at)) + '</details>' : mailHTML(c.t)) + '</div>';
  }
  const ML_WHY = {
    signal: 'There’s no signal just now. It goes as soon as there is.',
    later: 'GitHub asked the app to wait, so it tries again in a few minutes.',
    key: 'GitHub didn’t take this phone’s key: it has run out, or been deleted. Make a new one and this goes.',
    repo: 'This phone’s key can’t see your notes on GitHub. Make a new one, and pick plant-book-notes under Repository access.',
    write: 'This phone’s key isn’t allowed to write notes. Make a new one here: the form asks for the right permission.',
    public: 'Your notes on GitHub aren’t private any more, so nothing goes there. Make plant-book-notes private again.',
    off: 'Issues are switched off for plant-book-notes on GitHub, so it can’t take a note. Switch them on in its settings.'
  };
  const mailFix = why => ['key', 'repo', 'write'].includes(why) ? '<button class="btn small primary" data-act="mlKey">Make a new key</button>' : ['public', 'off'].includes(why) ? '<a class="btn small primary" href="https://github.com/' + ML.repo + '/settings" target="_blank" rel="noopener">Open its settings</a>' : '';
  function mailWord(x) {
    if (x.st === 'wait') return MB.busy ? 'sending…' : 'waiting to go';
    if (x.st === 'no') return 'GitHub wouldn’t take it';
    if (x.st === 'shared') return 'shared ' + fmtDate(x.d);
    return (x.a || []).length ? 'you asked ' + fmtDate(x.d) : 'sent ' + fmtDate(x.d) + (x.shut ? ', closed without an answer' : ', no answer yet');
  }
  const mailSaid = x => (x.ev || []).length ? esc(evGroups(x.ev).map(g => g[0].k === 'undo' ? g[0].say || g[0].t : groupWords(g)).join('. ')) + '.' : x.q ? '“' + esc(x.q) + '”' + (x.pics ? ' <span class="muted">With ' + plural(x.pics, 'photo', 'photos') + '.</span>' : '') : plural(x.pics || 1, 'photo', 'photos') + ', no words.';
  function mailItem(x, named) {
    const fresh = mailNew(x), why = x.st === 'wait' && !MB.busy ? MB.why : '', fix = mailFix(why), b = [];
    let h = '<div class="ml-n' + (fresh ? ' new' : '') + '"><p class="ml-m">' + (named ? '<button class="linkish" data-act="mlGo" data-id="' + esc(x.id) + '">' + esc(x.on) + '</button> · ' + esc(mailWord(x)) : esc(mailWord(x).replace(/^./, c => c.toUpperCase()))) + '</p><p class="ml-q">' + mailSaid(x) + '</p>' + (x.a || []).map(mailAnswer).join('');
    if (why) h += '<p class="small nudge ml-why">' + ML_WHY[why] + '</p>';
    if (fresh) b.push('<button class="btn small primary" data-act="mlGot" data-id="' + esc(x.id) + '">Got it</button>');
    if ((x.a || []).length) b.push('<button class="btn small ghost" data-act="mlOpen" data-re="' + esc(x.id) + '">Ask more</button>');
    if (fix) b.push(fix);
    if (fix || x.st === 'no') b.push('<button class="btn small ghost" data-act="mlHand" data-id="' + esc(x.id) + '">Share it instead</button>');
    if ((x.st === 'wait' && !MB.busy && !x.tried && !x.n) || x.st === 'no') b.push('<button class="btn small ghost" data-act="mlTake" data-id="' + esc(x.id) + '">Take it back</button>');
    return h + (b.length ? '<div class="btnrow">' + b.join('') + '</div>' : '') + '</div>';
  }
  /* What still needs him, or Claude, stays open, unread answers first. The rest fold away, newest first. */
  function mailItems(list, named) {
    const rank = x => mailNew(x) ? 3 : x.st === 'wait' || x.st === 'no' ? 2 : x.st === 'sent' && !(x.a || []).length && !x.shut ? 1 : 0;
    const L = list.slice().sort((a, b) => rank(b) - rank(a) || b.ts - a.ts), rest = L.filter(x => !rank(x)), row = x => mailItem(x, named(x));
    return L.filter(rank).map(row).join('') + (rest.length ? '<details class="ml-old" data-k="old"><summary>' + plural(rest.length, 'earlier note', 'earlier notes') + '</summary>' + rest.map(row).join('') + '</details>' : '');
  }
  /* The box on a thing: the button, and what's been said about it. A plant's page has the notes on every pod of it, and
     on the seat it's in. An entry in Plant trouble has only its own. */
  function mailSpotIn(k, ref, quiet) {
    const A = mailAbout(k, ref), say = MAIL.drafts[A.key] ? 'Finish your note' : ML_ASK[k][3] || 'Note to Claude';
    const list = MAIL.notes.filter(x => x.key === A.key || (k !== 'trouble' && ((A.pid && x.pid === A.pid) || (A.seat && x.k === 'seat' && x.seat === A.seat))));
    return '<div class="ml-row"><button class="' + (quiet ? 'linkish' : 'btn small') + '" data-act="mlOpen" data-k="' + k + '" data-ref="' + esc(ref) + '" aria-label="' + say + ': ' + esc(A.on) + '">' + say + '</button>' + (ML_ASK[k][0] ? '<span class="small muted">' + ML_ASK[k][0] + '</span>' : '') + '</div>' + mailItems(list, x => x.key !== A.key);
  }
  const mailSpot = (k, ref, quiet) => '<div class="ml' + (quiet ? ' quiet' : '') + '" data-ml="' + k + '" data-ref="' + esc(ref || '') + '">' + mailSpotIn(k, ref || '', quiet) + '</div>';
  function mailFill(el, html) {
    if (!el || el.mlWas === html) return;
    const open = [...el.querySelectorAll('details[open]')].map(d => d.dataset.k);
    el.mlWas = html; el.innerHTML = html;
    el.querySelectorAll('details').forEach(d => { if (open.includes(d.dataset.k)) d.open = true; });
  }
  /* Repaint the notes wherever they show, and nothing else, so what he's half typed elsewhere on the page stays. */
  function mailPaint() {
    document.querySelectorAll('[data-ml]').forEach(el => mailFill(el, mailSpotIn(el.dataset.ml, el.dataset.ref || '', el.classList.contains('quiet'))));
    const un = mailUnread(), box = $('mailBox');
    box.hidden = !un.length;
    mailFill(box, un.length ? '<b>' + (un.length === 1 ? 'Claude answered your note' : 'Claude answered ' + un.length + ' of your notes') + '</b>' + un.slice(0, 3).map(x => mailItem(x, true)).join('') + (un.length > 3 ? '<p class="small" style="margin:0"><button class="linkish" data-go="care" data-anchor="mailSec">' + (un.length - 3) + ' more under Care</button></p>' : '') : '');
    renderMail();
    if (!$('view-towers').hidden) renderMine();
    if (SHEET && ((SHEET.kind === 'mail' && SHEET.sent) || (SHEET.kind === 'change' && SHEET.step === 'done'))) refreshSheet();
  }
  function renderMail() {
    const site = isSite(), wait = MAIL.notes.filter(x => x.st === 'wait').length, un = mailUnread().length;
    $('mailCount').textContent = [un ? un + ' answered' : '', wait ? wait + ' waiting' : ''].filter(Boolean).join(' · ');
    let h = '<p class="small" style="margin:0">Ask Claude about anything on the towers, or say what you see. <b>Note to Claude</b> is on every plant, seat and care job, in the Plant Doctor and under tonight’s bowl, and in Ideas for the app itself; an entry in Plant trouble has <b>Ask Claude about it</b>. The answer comes back to the same spot by the next day.</p>';
    if (site && !MK) h += '<div class="callout">Sending in one tap takes a few minutes to set up, once. Until then a note goes by the share sheet, and the answer stays wherever you sent it.<div class="btnrow" style="margin-top:8px"><button class="btn small primary" data-act="mlKey">Set it up</button></div></div>';
    h += '<div class="btnrow"><button class="btn small' + (site && !MK ? '' : ' primary') + '" data-act="mlOpen" data-k="any" data-ref="">' + (MAIL.drafts.any ? 'Finish your note' : 'Write a note') + '</button>' + (MK && MAIL.notes.some(x => x.n) ? '<button class="btn small ghost" data-act="mlCheck"' + (MB.checking ? ' disabled' : '') + '>' + (MB.checking ? 'Checking…' : 'Check for answers') + '</button>' : '') + '</div>';
    if (MK && MB.why && !wait) h += '<p class="mu-st warn">' + (MB.why === 'signal' ? 'Couldn’t reach GitHub just now. It looks for answers again by itself.' : ML_WHY[MB.why]) + '</p>' + (mailFix(MB.why) ? '<div class="btnrow">' + mailFix(MB.why) + '</div>' : '');
    if (MAIL.notes.length) h += '<div class="ml">' + mailItems(MAIL.notes, () => true) + '</div>';
    if (site && MK) h += '<p class="small muted mu-foot">Connected to your private notes on GitHub since ' + esc(fmtDate(MK.at)) + ' · <button class="linkish" data-act="mlForget">Disconnect</button></p>';
    mailFill($('mailCard'), h);
  }
  /* From a note to the thing it's about. */
  function mailGo(x) {
    const ref = x.key.slice(x.k.length + 1);
    if (x.k === 'trouble' && trById(ref)) trGo({ step: 'case', id: ref });
    else if (x.pod && POD[x.pod]) openPod(x.pod);
    else if (x.pid && P.plants[x.pid]) plantSheet(x.pid);
    else if (x.k === 'seat') openSeat(x.seat);
    else if (x.k === 'doctor') doctorSheet(ref);
    else { if (sheetOpen()) hideSheet(true); if (x.k === 'bowl') showView('salad', 'bowlSec'); else if (x.k === 'change') showView('towers', 'mineSec'); else if (x.k === 'app') showView('ideas', 'aboutSec'); else showView('care', x.k === 'care' ? 'care-' + ref : 'mailSec'); return; }
    const el = $('sheetIn').querySelector('[data-ml]'); if (el) $('sheet').scrollTop = Math.max(0, el.offsetTop - 60);
  }

  /* The sheet he writes in. Half a note is kept as he types, so a slip of the thumb loses nothing. An entry in Plant
     trouble brings its question the first time, and whichever of its photos haven't gone yet; he can change both. */
  function mailOpen(A, re, from) {
    const S = from || SHEET, back = !S ? null : S.kind === 'mail' || S.kind === 'mailkey' ? S.back : S, top = !S ? 0 : S === back ? $('sheet').scrollTop : S.backTop;
    const c = A.k === 'trouble' ? trById(A.ref) : null, last = MAIL.notes.reduce((t, x) => x.key === A.key ? Math.max(t, x.ts) : t, 0), half = MAIL.drafts[A.key] || '', ask = c && !last ? trQuestion(c) : '';
    const N = { kind: 'mail', tall: true, A, re: re || null, q: half || ask, ask, facts: mailFacts(A), journal: false, pics: [], sent: '', back, backTop: top };
    mailSheet(N); $('sheet').scrollTop = 0;
    const q = $('mlQ'), t = $('sheetTitle');
    if (ask && !half) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }   // it's ready to go as it is, so no keyboard over the Send button
    else { q.focus({ preventScroll: true }); q.setSelectionRange(q.value.length, q.value.length); }   // half a note goes on from its end
    if (c && isSite()) N.wait = trPhotos(c, last).then(blobs => mailBring(N, blobs));
  }
  async function mailBring(S, blobs) {
    for (const blob of blobs) { try { const b = await mailShrink(blob), u = URL.createObjectURL(b); PH.urls.push(u); S.pics.push({ b, u, own: true }); } catch (e) {} }
    if (!blobs.length || SHEET !== S || S.sent) return;
    const was = $('mlQ'), at = was && document.activeElement === was ? was.selectionStart : -1; refreshSheet();
    if (at >= 0) { const q = $('mlQ'); q.focus({ preventScroll: true }); q.setSelectionRange(at, at); }
  }
  function mailSheet(S) {
    const A = S.A, x = S.sent ? mailNote(S.sent) : null, site = isSite(), one = site && !!MK;
    let h = '<div class="ml-head"><div class="eyebrow">Note to Claude</div><h2 id="sheetTitle">' + esc(A.on) + '</h2>' + (S.re && !S.sent ? '<p class="small">More on what you asked ' + esc(fmtDate(S.re.d)) + '.</p>' : '') + '</div><div class="land">';
    if (S.sent) {
      const st = x ? x.st : '', why = st === 'wait' && !MB.busy ? MB.why : '', fix = mailFix(why);
      const say = st === 'sent' ? ['ok', 'Sent. The answer comes back by tomorrow: at the top of the Towers tab, and ' + ML_ASK[A.k][2] + '.'] : st === 'shared' ? ['ok', S.copied ? 'Copied. Paste it to Claude, and the answer comes back there.' : 'Shared. The answer stays wherever you sent it.'] : st === 'no' ? ['err', 'GitHub wouldn’t take this one. It’s still on this phone, so you can share it instead.'] : st === 'wait' ? (why ? ['warn', 'Saved on this phone. ' + ML_WHY[why]] : ['', 'Sending…']) : ['', 'Taken back.'];
      h += '<p class="mu-st ' + say[0] + '" role="status">' + say[1] + '</p>' + (x ? '<p class="ml-q">' + mailSaid(x) + '</p>' : '');
      h += '<div class="btnrow">' + fix + '<button class="btn small' + (fix ? ' ghost' : ' primary') + '" data-act="mlDone">Done</button><button class="btn small ghost" data-act="mlAgain">Write another</button></div>';
    } else {
      const jn = mailJournal(A), facts = S.facts.concat(S.journal ? jn : []);
      h += '<label class="mu-note" for="mlQ"><span>What’s on your mind?</span><textarea id="mlQ" rows="4" maxlength="' + ML.words + '" placeholder="' + esc(A.k === 'plant' && P.pods.some(p => p.p === A.pid && onTowerNow(p)) ? 'How much longer will it keep giving?' : ML_ASK[A.k][1]) + '">' + esc(S.q) + '</textarea></label>';
      if (S.pics.length) h += '<div class="photos">' + S.pics.map((p, i) => '<div class="ph-t"><img src="' + p.u + '" alt="Photo ' + (i + 1) + '"><button class="linkish" data-act="mlPicDel" data-i="' + i + '" aria-label="Take photo ' + (i + 1) + ' off">Take it off</button></div>').join('') + '</div>';
      h += '<div class="btnrow">' + (one ? '<button class="btn primary" data-act="mlSend">Send to Claude</button>' : '<button class="btn primary" data-act="mlShare">' + (site ? 'Share it with Claude' : 'Copy it') + '</button>') + (site && PH.ok && S.pics.length < ML.pics ? '<label class="btn">Add a photo<input type="file" accept="image/*" data-mlpic hidden></label>' : '') + '<button class="btn ghost" data-act="mlDone">Not now</button></div>';
      if (site && !MK) h += '<div class="callout">Want it to go in one tap, with the answer back here? <button class="linkish" data-act="mlKey">Set it up</button>. It takes a few minutes, once.</div>';
      h += '<details class="mu-msg" data-k="facts"' + (S.show ? ' open' : '') + '><summary>What goes with it</summary><ul class="ml-facts">' + facts.map(f => '<li>' + esc(f) + '</li>').join('') + '<li>Plant Book ' + esc(APP_VERSION) + '.</li></ul>' + (jn.length ? '<label class="ml-j"><input type="checkbox" data-mljournal' + (S.journal ? ' checked' : '') + '> Your journal on it too (' + plural(jn.length, 'entry', 'entries') + ')</label>' : '') + '</details>';
      h += '<p class="small muted mu-foot">' + (one ? 'It goes straight from this phone to your own private notes on GitHub, where Claude reads it.' : site ? 'Pick Claude in the share sheet.' : 'Sending works in the Plant Book on your phone. Here, copy it and paste it to Claude.') + (A.pid && !S.journal ? (S.pics.some(p => p.own) ? ' The photos are the entry’s; the rest of your journal stays on this phone.' : ' Your journal stays on this phone.') : '') + '</p>';
    }
    S.tall = !S.sent; showSheet(h + '</div>', S);
  }
  function mailDraft(typing) {
    clearTimeout(MB.dt); const S = SHEET; if (!S || S.kind !== 'mail' || S.sent || S.going) return;
    const w = S.q.trim(), q = w === S.ask ? '' : w, k = S.A.key; if ((MAIL.drafts[k] || '') === q) return;   // the question it came with isn't his yet
    keepMail(() => { delete MAIL.drafts[k]; if (q) MAIL.drafts[k] = q; const ks = Object.keys(MAIL.drafts); if (ks.length > 12) delete MAIL.drafts[ks[0]]; });
    if (typing !== true) mailPaint();
  }
  async function mailPic(file) {
    const S = SHEET; if (!S || S.kind !== 'mail' || S.sent) return;
    toast('Getting the photo ready…');
    try { const b = await mailShrink(file), u = URL.createObjectURL(b); PH.urls.push(u); S.pics.push({ b, u }); if (SHEET === S) refreshSheet(); toast('Photo added. It goes with the note.'); }
    catch (e) { toast('That photo couldn’t be added.'); }
  }
  function mailRead() {
    const S = SHEET; if (!S || S.kind !== 'mail' || S.sent || S.going) return null;
    const el = $('mlQ'); if (el) S.q = el.value;
    if (!S.q.trim() && !S.pics.length) { toast('Say what’s on your mind first.'); if (el) el.focus(); return null; }
    return S;
  }
  const mailAll = S => S.facts.concat(S.journal ? mailJournal(S.A) : []);
  /* The one tap. */
  async function mailSend() {
    const S = mailRead(); if (!S || !MK) return;
    S.going = true; clearTimeout(MB.dt); if (S.wait) await S.wait;
    const more = { id: ldRid(9) }; MB.fresh.add(more.id); if (S.re && S.re.n) more.re = S.re.n;
    if (S.pics.length) { try { await mlPut(more.id, S.pics.map(p => p.b)); more.pics = S.pics.length; } catch (e) { S.going = false; toast('The photo couldn’t be kept on this phone. Take it off, and your words can go.', 4000); return; } }
    const id = mailAdd(S.A, S.q.trim().slice(0, ML.words), mailAll(S), more); S.going = false;
    if (!id) { mlDrop(more.id); toast('This browser isn’t keeping anything for the app, so copy your words before you close this.', 5000); return; }
    S.sent = id; if (SHEET === S) { refreshSheet(); $('sheet').scrollTop = 0; }
    await mailFlush();
    const x = mailNote(id);
    if (x && !(SHEET && SHEET.kind === 'mail' && SHEET.sent === id)) toast(x.st === 'sent' ? 'Sent to Claude.' : 'Saved. It goes to Claude when it can.', 3000);   // the sheet says so itself while it's open
  }
  /* By hand, through the share sheet or the clipboard: until there's a key, or when GitHub won't take it. */
  function mailHand(x, blobs, done) {
    const text = (x.ev || []).length ? x.q : 'A note from my Plant Book, about ' + x.on + ':\n' + (x.q || 'See the photo.') + '\n\nWhat the app knows:\n' + (x.facts || []).map(f => '• ' + f + '\n').join('') + '• Plant Book ' + APP_VERSION + ', ' + fmtDate(x.d) + '.';
    const copy = () => copyText(text, () => { toast('Copied. Paste it to Claude.', 2600); done(true); }, () => toast('Couldn’t share or copy it here.'));
    if (!isSite() || !navigator.share) { copy(); return; }
    const files = blobs.map((b, i) => new File([b], 'photo-' + (i + 1) + '.jpg', { type: 'image/jpeg' })), o = { title: 'Plant Book note', text }, withPics = Object.assign({ files }, o);
    let can = false; try { can = !!(files.length && navigator.canShare && navigator.canShare(withPics)); } catch (e) { can = false; }
    navigator.share(can ? withPics : o).then(() => done()).catch(e => { if (!e || e.name !== 'AbortError') copy(); });
  }
  async function mailShare() {
    const S = mailRead(); if (!S) return; if (S.wait) await S.wait;
    const q = S.q.trim().slice(0, ML.words), facts = mailAll(S), n = S.pics.length;
    mailHand({ on: S.A.on, q, facts, d: todayISO() }, S.pics.map(p => p.b), copied => {
      S.copied = !!copied; S.sent = mailAdd(S.A, q, [], Object.assign({ st: 'shared' }, n ? { pics: n } : {})); mailPaint();
      if (SHEET === S) { if (S.sent) { refreshSheet(); $('sheet').scrollTop = 0; } else hideSheet(); }
    });
  }
  /* A note GitHub won't take, by hand instead. */
  async function mailHandOver(x) {
    const blobs = x.pics ? await mlGet(x.id) : [];
    mailHand(x, blobs, () => {
      editNote(x.id, y => { y.st = 'shared'; delete y.tried; delete y.facts; }); mlDrop(x.id);
      if (x.ev) mailTold(x.ev);
      mailPaint();
    });
  }
  function mailTake(x) {
    keepMail(() => { MAIL.notes = MAIL.notes.filter(y => y.id !== x.id); if (!(x.ev || []).length && x.q && !MAIL.drafts[x.key]) MAIL.drafts[x.key] = x.q; });
    mlDrop(x.id); mailPaint(); toast((x.ev || []).length ? 'Taken back. Tell Claude when you’re ready.' : 'Taken back. Your words are in the box if you want them.', 3000);
  }
  function mailClose() {
    mailDraft(); const S = SHEET; if (!S || !S.back) { hideSheet(); return; }
    SHEET = S.back; refreshSheet(); $('sheet').scrollTop = S.backTop;
  }

  /* ----- Notes to Claude: his pod changes ----- */
  /* Changes in a note that hasn't gone yet: Claude doesn't have them, and they needn't be sent again. */
  function mailPending() { const s = new Set(); MAIL.notes.forEach(x => { if (x.st === 'wait') (x.ev || []).forEach(e => s.add(e.id)); }); return s; }
  /* Claude has these now. The change log is read again first, in case another open copy of the app has added to it. */
  function mailTold(evs) {
    const ids = new Set(evs.map(e => e.id)), was = JSON.stringify(MINE.log); loadMine();
    const moved = JSON.stringify(MINE.log) !== was; MINE.log.forEach(e => { if (ids.has(e.id)) e.sent = todayISO(); });
    saveMine(); if (moved) mineChanged();
  }
  async function mailTell(evs) {
    const id = mailAdd(mailAbout('change'), claudeNote(evs), [], { ev: evs.map(e => Object.assign({}, e)) });
    if (!id) { toast('This browser isn’t keeping anything for the app, so it can’t send them.', 4000); return; }
    mailPaint(); await mailFlush();
    const x = mailNote(id); toast(x && x.st === 'sent' ? 'Sent. Claude brings the maps in the book up to date.' : 'Saved. They go to Claude when they can.', 2800);
  }
  /* He undid a change: if its note is still here, take it out. Returns the ones whose note may be on its way already. */
  function mailRecall(drop) {
    const gone = new Set();
    MAIL.notes.filter(x => x.st === 'wait' && (x.ev || []).some(e => drop.has(e.id))).forEach(x => {
      if (MB.busy || x.tried || x.n) { x.ev.forEach(e => { if (drop.has(e.id)) gone.add(e.id); }); return; }
      keepMail(() => { const y = mailNote(x.id); y.ev = y.ev.filter(e => !drop.has(e.id)); y.q = claudeNote(y.ev); if (!y.ev.length) MAIL.notes = MAIL.notes.filter(z => z !== y); });
    });
    return gone;
  }

  /* ----- Notes to Claude: the key, set up once ----- */
  function mailKeyOpen() {
    mailDraft(); const S = SHEET;
    mailKeySheet({ kind: 'mailkey', back: S, backTop: S ? $('sheet').scrollTop : 0 }); $('sheet').scrollTop = 0;
  }
  function mailKeySheet(S) {
    showSheet('<div class="ml-head"><div class="eyebrow">Note to Claude</div><h2 id="sheetTitle">Send in one tap</h2><p class="small">Your notes go from this phone to plant-book-notes, a private spot of yours on GitHub, and Claude reads and answers them there. For that the phone needs a key of its own. You make it once, in about three minutes, and it lasts a year.</p></div>' +
      '<ol class="ml-steps"><li><b>Open GitHub’s form.</b> It opens mostly filled in. Sign in if it asks.<div class="btnrow"><a class="btn small primary" href="' + esc(ML_FORM) + '" target="_blank" rel="noopener">Open the form</a></div></li>' +
      '<li><b>Under Repository access,</b> choose <b>Only select repositories</b>, then pick <b>plant-book-notes</b>. Leave the rest as it is.</li>' +
      '<li><b>Tap Generate token,</b> at the bottom, and copy what it gives you. It starts with github_pat_, and GitHub shows it only once.</li>' +
      '<li><b>Come back here and paste it.</b><input id="mlK" class="ml-key" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="300" placeholder="github_pat_…" aria-label="The key from GitHub"><p class="mu-st" id="mlKsay" role="status" hidden></p><div class="btnrow"><button class="btn primary" data-act="mlKeySave">Connect</button><button class="btn ghost" data-act="mlDone">Not now</button></div></li></ol>' +
      '<p class="small muted mu-foot">This key does one thing: it writes and reads notes in plant-book-notes. It stays on this phone, goes nowhere but GitHub, and isn’t in your backups. If you ever lose the phone, delete it from <a href="' + ML_KEYS + '" target="_blank" rel="noopener">your keys on GitHub</a> and it stops working.</p>', S);
  }
  async function mailKeySave() {
    const S = SHEET, el = $('mlK'), out = $('mlKsay'); if (!S || S.kind !== 'mailkey' || S.busy || !el) return;
    const say = (t, kind) => { out.hidden = false; out.className = 'mu-st ' + (kind || 'err'); out.textContent = t; };
    const k = el.value.replace(/\s+/g, '');
    if (/^gh[a-z]_/.test(k)) { say('That’s an older kind of key, and it opens everything you have on GitHub. Use the form above: it makes one for plant-book-notes alone.'); return; }
    if (!/^github_pat_[A-Za-z0-9_]{20,255}$/.test(k)) { say(k ? 'That doesn’t look like the whole key. Copy it again: it’s long, and starts with github_pat_.' : 'Paste the key first.'); return; }
    S.busy = true; say('Checking it with GitHub…', 'wait');
    let why = ''; try { await mailRepo(k); } catch (e) { why = mailWhy(e); }
    S.busy = false;
    if (why) { if (SHEET === S) say({ signal: 'Couldn’t reach GitHub. Check the signal, then tap Connect again.', later: 'GitHub asked the app to wait. Try again in a few minutes.', key: 'GitHub doesn’t know that key. Copy it again, all of it.', repo: 'GitHub knows that key, but it can’t open plant-book-notes. Make it again, and pick plant-book-notes in step 2.' }[why] || ML_WHY[why] || 'That didn’t work. Try once more.'); return; }
    store.raw('mailkey', { k, at: todayISO() }); loadMail(); MB.why = ''; MB.until = 0; MB.refused = 0; el.value = '';
    toast(MK ? 'Connected. Notes to Claude go in one tap now.' : 'It works, but this browser won’t keep it.', 3500);
    if (SHEET === S) mailClose();
    mailPaint(); mailFlush(); mailCheck(true);
  }

  /* Taps on anything above: data-act starts with ml. */
  function mailAct(act, a) {
    const S = SHEET, x = a.dataset.id ? mailNote(a.dataset.id) : null;
    if (act === 'mlOpen') { const re = a.dataset.re ? mailNote(a.dataset.re) : null; mailOpen(re ? mailSame(re) : mailAbout(a.dataset.k, a.dataset.ref || ''), re); }
    else if (act === 'mlSend') mailSend();
    else if (act === 'mlShare') mailShare();
    else if (act === 'mlPicDel') { if (S && S.kind === 'mail') { S.pics.splice(+a.dataset.i, 1); refreshSheet(); } }
    else if (act === 'mlAgain') { if (S && S.kind === 'mail') mailOpen(S.A, null, S); }
    else if (act === 'mlDone') mailClose();
    else if (act === 'mlGot') { if (x) { editNote(x.id, y => { y.seen = Math.max(0, ...(y.a || []).map(c => c.id)); }); mailPaint(); } }
    else if (act === 'mlGo') { if (x) mailGo(x); }
    else if (act === 'mlHand') { if (x) mailHandOver(x); }
    else if (act === 'mlTake') { if (x) mailTake(x); }
    else if (act === 'mlCheck') mailCheck(true).then(ok => toast(!ok ? 'Couldn’t check just now. It looks again by itself.' : mailUnread().length ? 'Claude answered. It’s at the top of the list.' : 'Nothing new yet.', 2600));
    else if (act === 'mlKey') mailKeyOpen();
    else if (act === 'mlKeySave') mailKeySave();
    else if (act === 'mlForget') { if (!a.dataset.armed) { a.dataset.armed = '1'; a.textContent = 'Tap again to disconnect'; return; } store.raw('mailkey', null); loadMail(); MB.why = ''; mailPaint(); toast('Disconnected. Your notes and answers stay here. To end the key for good, delete it on GitHub.', 4500); }
  }

  /* ----- Wire up ----- */
  function openPod(podId) { const pod = POD[podId]; plantSheet(pod.p, podId); }
  function init() {
    if (!LASTBK && hasData()) { const d = store.get('dirty', null), e = earliestDate(); if (!d || e < d.since) store.raw('dirty', { n: (d && d.n) || 1, since: e }); }
    renderDate(); setupBoxes(); renderNews(); askPersist();
    nexusFromHash();
    const start = (location.hash || '').slice(1);
    showView(VIEWS.includes(start) ? start : 'towers');
    if (/^p-/.test(start) && P.plants[start.slice(2)]) { showView('plants'); plantSheet(start.slice(2)); }
    const sm = /^seat-([SF](?:10|[1-9])[LCR])$/.exec(start); if (sm) openSeat(sm[1]);
    if (start === 'pick') { showView('towers'); pickSheet(); }
    if (start === 'doctor') showView('care', 'doctorSec');
    if (start === 'notes') showView('care', 'mailSec');
    if (start === 'trouble') showView('care', 'troubleSec');
    if (start === 'gnats') { showView('care', 'campSec'); gnatSheet(true); }
    swListen(start);
    trResume();
    setupWorker(); mailPaint();
    setTimeout(() => { landFlush(); landCheck(true); mailFlush(true); mailCheck(); if (store.get('mail', null)) mailSweep(); }, 1500);
    window.addEventListener('online', landFlush);
    window.addEventListener('online', () => mailFlush(true));
    document.addEventListener('visibilitychange', () => { if (document.hidden) mailDraft(); else { mailFlush(true); mailCheck(); } });
    window.addEventListener('storage', e => { if (e.key !== 'pb:mail' && e.key !== 'pb:mailkey') return; loadMail(); mailPaint(); if (e.key === 'pb:mailkey') { MB.why = ''; if (SHEET && SHEET.kind === 'mail') refreshSheet(); mailFlush(true); } });
    setInterval(() => { if (document.hidden) return; mailFlush(true); mailCheck(); }, 60000);
    document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (LW.why === 'key') LW.until = 0; landPaint(); landFlush(); landCheck(); });   // back from fixing the key, maybe
    window.addEventListener('storage', e => { if (!['tl.key', 'tl.gh', 'pb:landing'].includes(e.key)) return; if (e.key === 'pb:landing') loadLand(); landPaint(); if (e.key === 'tl.key' && SHEET && SHEET.kind === 'land' && !SHEET.sent) refreshSheet(); landFlush(); });
    setInterval(() => { if (document.hidden) return; landFlush(); landCheck(); }, 60000);
    window.addEventListener('hashchange', () => { if (/(?:^#|&)nexus=/.test(location.hash)) { nexusFromHash(); return; } const h = location.hash.slice(1); if (VIEWS.includes(h)) { if (sheetOpen()) hideSheet(true); showView(h); } else if (h === 'pick') { if (sheetOpen()) hideSheet(true); showView('towers'); pickSheet(); } else if (h === 'doctor') { if (sheetOpen()) hideSheet(true); showView('care', 'doctorSec'); } else if (h === 'notes') { if (sheetOpen()) hideSheet(true); showView('care', 'mailSec'); } else if (h === 'trouble') { if (sheetOpen()) hideSheet(true); showView('care', 'troubleSec'); } else if (h === 'gnats') { if (sheetOpen()) hideSheet(true); showView('care', 'campSec'); gnatSheet(true); } else if (/^p-/.test(h) && P.plants[h.slice(2)]) { if (sheetOpen()) hideSheet(true); showView('plants'); plantSheet(h.slice(2)); } else { const sm2 = /^seat-([SF](?:10|[1-9])[LCR])$/.exec(h); if (sm2) { if (sheetOpen()) hideSheet(true); openSeat(sm2[1]); } } });
    window.addEventListener('popstate', () => { if (sheetOpen()) hideSheet(true); });
    document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => { if (sheetOpen()) hideSheet(); showView(t.dataset.view); }));
    $('sheetBack').addEventListener('click', () => hideSheet());
    $('sheetX').addEventListener('click', () => hideSheet());
    document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && e.target.id === 'chName') { e.preventDefault(); const b = $('sheetIn').querySelector('[data-act="chTyped"]'); if (b) b.click(); } });
    document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && e.target.id === 'lnT') { e.preventDefault(); const b = $('sheetIn').querySelector('[data-act="lnSend"]'); if (b) b.click(); } });
    document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && e.target.id === 'mlK') { e.preventDefault(); mailKeySave(); } });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('lightbox').hidden) { $('lightbox').hidden = true; return; } if (sheetOpen()) hideSheet(); } });
    $('lightbox').addEventListener('click', e => { if (e.target === $('lightbox')) $('lightbox').hidden = true; });
    $('q').addEventListener('input', renderPlants);
    document.addEventListener('input', e => {
      const ch = SHEET && SHEET.kind === 'change' ? SHEET : null;
      if (ch && e.target && e.target.id === 'chQ') { ch.q = e.target.value.slice(0, 40); const l = $('chList'); if (l) l.innerHTML = pickRows(ch); return; }
      if (ch && e.target && e.target.id === 'chName') { ch.name = e.target.value.slice(0, 40); return; }
      if (SHEET && SHEET.kind === 'land' && e.target && e.target.id === 'lnT') SHEET.t = e.target.value.slice(0, 150);
      if (SHEET && SHEET.kind === 'mail' && e.target && e.target.id === 'mlQ') { SHEET.q = e.target.value; clearTimeout(MB.dt); MB.dt = setTimeout(mailDraft, 500, true); }
      if (SHEET && SHEET.kind === 'trouble' && e.target && e.target.id === 'trNote') SHEET.note = e.target.value.slice(0, 600);
      if (SHEET && SHEET.kind === 'sow' && e.target && e.target.id === 'swNm') SHEET.name = e.target.value.slice(0, 40);
    });
    document.addEventListener('click', e => { if (e.target && e.target.type === 'file') PICKING = Date.now(); }, true);
    document.addEventListener('visibilitychange', trKeepDraft);
    document.addEventListener('input', e => { if (e.target && e.target.id === 'muNote') { MU.note = e.target.value.slice(0, 100); const p = $('muText'), items = muLive(); if (p) p.textContent = items.length ? museText(items, MU.note) : 'Nothing yet: every count is zero.'; } });
    let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (!$('view-diy').hidden) renderTrail(); }, 150); });
    document.addEventListener('change', e => {
      if (e.target.type === 'file') PICKING = 0;
      const rs = e.target.closest && e.target.closest('input[data-restore]');
      if (rs) { const f = rs.files && rs.files[0]; rs.value = ''; if (!f) return; const r = new FileReader(); r.onload = () => offerRestore(r.result); r.onerror = () => toast('That file couldn’t be read.'); r.readAsText(f); return; }
      const mp = e.target.closest && e.target.closest('input[data-mlpic]'); if (mp) { const f = mp.files && mp.files[0]; mp.value = ''; if (f) mailPic(f); return; }
      if (e.target.closest && e.target.closest('input[data-mljournal]')) { if (SHEET && SHEET.kind === 'mail') { SHEET.journal = e.target.checked; SHEET.show = true; refreshSheet(); } return; }
      if (e.target.id === 'lnDue') { if (SHEET && SHEET.kind === 'land') { const v = e.target.value; if (v && v >= todayISO()) SHEET.due = v; refreshSheet(); } return; }
      if (e.target.id === 'trWho') { trWho(e.target.value); return; }
      if (e.target.id === 'trAt') { if (SHEET && SHEET.kind === 'trouble' && SHEET.step === 'form') { SHEET.at = e.target.value; trReseat(); } return; }
      if (e.target.id === 'trDay') { trDay(e.target.value); return; }
      if (/^sw[A-Z]/.test(e.target.id) && sowPick(e.target)) return;
      if ('gndate' in e.target.dataset) { gnatDate(+e.target.dataset.gndate, e.target.value); return; }
      if ('trshot' in e.target.dataset) { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) trShot(f); return; }
      if ('trphoto' in e.target.dataset) { const f = e.target.files && e.target.files[0], id = e.target.dataset.trphoto; e.target.value = ''; if (f) trAddPhoto(id, f); return; }
      if (e.target.id === 'hOz') { const v = parseFloat(e.target.value), d = todayISO(); if (isFinite(v) && v > 0) HAMT[d] = Math.min(400, Math.round(v * 10) / 10); else delete HAMT[d]; saveHamt(); harvestChanged(); return; }
      if (e.target.id === 'sbPick') { const pid = e.target.value; e.target.value = ''; if (P.plants[pid]) { plantSheet(pid); setTimeout(() => { const b = $('seedBlk'); if (b) $('sheet').scrollTop = Math.max(0, b.offsetTop - 12); }, 60); } return; }
      const ph = e.target.closest && e.target.closest('input[data-photo]');
      if (ph) { const f = ph.files && ph.files[0], pid = ph.dataset.photo; ph.value = ''; if (!f) return; toast('Saving the photo…'); shrink(f).then(b => phAdd(pid, b)).then(() => { toast('Photo saved on this phone.'); paintPhotos(pid); }).catch(() => toast('That photo couldn’t be saved.')); return; }
      const inp = e.target.closest && e.target.closest('input[data-care-date]'); if (!inp) return;
      const id = inp.dataset.careDate, v = inp.value;
      if (v && v <= todayISO()) CARE[id] = v; else if (!v) delete CARE[id];
      store.set('care', CARE); renderCare(); renderToday();
    });
    document.addEventListener('click', e => {
      const t = e.target;
      const tw = t.closest('[data-tower]'); if (tw) { UI.tower = tw.dataset.tower; saveUI(); renderTower(); return; }
      const ln = t.closest('[data-lens]'); if (ln) { UI.lens = ln.dataset.lens; saveUI(); renderTower(); return; }
      const sc = t.closest('[data-scout]'); if (sc) { UI.scout = sc.dataset.scout; saveUI(); renderIdeas(); return; }
      const jump = t.closest('[data-jump]'); if (jump) { const el = $(jump.dataset.jump); if (el) window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - 70), behavior: 'smooth' }); return; }
      const md = t.closest('[data-mode]'); if (md) { UI.mode = md.dataset.mode; saveUI(); renderTower(); return; }
      const fl = t.closest('[data-filter]'); if (fl) { UI.filter = fl.dataset.filter; saveUI(); $('q').value = ''; renderPlants(); return; }
      const go = t.closest('[data-go]'); if (go) { if (sheetOpen()) hideSheet(true); showView(go.dataset.go, go.dataset.anchor); return; }
      const pd = t.closest('.pod'); if (pd) { if (pd.dataset.pod) openPod(pd.dataset.pod); else seatSheet(pd.dataset.slot); return; }
      const op = t.closest('[data-open]');
      if (op) {
        const k = op.dataset.open;
        if (k === 'plant') { if (op.dataset.pod) openPod(op.dataset.pod); else plantSheet(op.dataset.pid); if (op.dataset.seeds) setTimeout(() => { const b = $('seedBlk'); if (b) $('sheet').scrollTop = Math.max(0, b.offsetTop - 12); }, 60); }
        else if (k === 'pod') openPod(op.dataset.pod);
        else if (k === 'fix') fixSheet(op.dataset.id);
        else if (k === 'stop') stopSheet(op.dataset.id);
        return;
      }
      const a = t.closest('[data-act]'); if (!a || a.disabled) return;
      const act = a.dataset.act;
      const settled = m => m && doneBy(m) && !DONE[mkey(m)];
      if ((act === 'toggleMove' && settled(MOVE_BY_POD[a.dataset.pod])) || (act === 'toggleMoveKey' && settled(P.moves.find(x => mkey(x) === a.dataset.key)))) { toast('Your own change on the map settled this one. Undo it under Your changes, on the Towers tab, to reopen it.', 3800); return; }
      if (act === 'toggleMove') { const m = MOVE_BY_POD[a.dataset.pod]; const on = !isDone(m); setDone(m, on); toast(on ? (m.kind === 'out' ? 'Marked out.' : 'Marked moved. The Now map follows.') : 'Undone.'); renderAll(); refreshSheet(); }
      else if (act === 'toggleMoveKey') { const m = P.moves.find(x => mkey(x) === a.dataset.key); const on = !isDone(m); setDone(m, on); renderMoves(); renderToday(); renderTower(); }
      else if (act === 'careDone') { CARE[a.dataset.id] = todayISO(); store.set('care', CARE); renderCare(); renderToday(); toast('Logged for today.'); }
      else if (act === 'careUndo') { delete CARE[a.dataset.id]; store.set('care', CARE); renderCare(); renderToday(); }
      else if (act === 'camp') { const id = a.dataset.id, i = a.dataset.i; const st = (CAMP[id] || []).slice(); if (i === 'clear') CAMP[id] = []; else { const n = +i; if (st[n]) st.length = n; else st[n] = todayISO(); CAMP[id] = st; } store.set('camp', CAMP); renderCamps(); }
      else if (act === 'stop') { TRAIL[a.dataset.id] = a.dataset.st; store.set('trail', TRAIL); renderTrail(); stopSheet(a.dataset.id); }
      else if (act === 'addNote') { const txt = ($('jText').value || '').trim(); if (!txt) { $('jText').focus(); return; } const pid = a.dataset.pid; (NOTES[pid] = NOTES[pid] || []).push({ d: todayISO(), t: txt.slice(0, 600) }); store.set('notes', NOTES); refreshSheet(); toast('Note saved on this phone.'); }
      else if (act === 'delNote') { const pid = a.dataset.pid; (NOTES[pid] || []).splice(+a.dataset.i, 1); store.set('notes', NOTES); refreshSheet(); }
      else if (act === 'bowlToggle') { const id = a.dataset.pid; const i = BOWL.indexOf(id); if (i >= 0) BOWL.splice(i, 1); else BOWL.push(id); saveBowl(); if (!$('view-salad').hidden) renderBowl(); if (SHEET) refreshSheet(); else if (i < 0 && $('view-salad').hidden) toast('Added to tonight\u2019s bowl.'); }
      else if (act === 'bowlClear') { BOWL.length = 0; saveBowl(); renderBowl(); }
      else if (act === 'bowlLoad') { const src = a.dataset.house ? P.house.find(x => x.id === a.dataset.house).plants : SAVED[+a.dataset.i].plants; BOWL.length = 0; src.filter(bowlable).forEach(x => BOWL.push(x)); saveBowl(); renderBowl(); const el = $('bowlSec'); window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - 70), behavior: 'smooth' }); toast('Loaded into the bowl.'); }
      else if (act === 'bowlSave') { if (!BOWL.length) return; const nm = ($('bowlName').value || '').trim() || 'Bowl of ' + fmtDate(todayISO()); SAVED.unshift({ name: nm.slice(0, 60), plants: BOWL.slice(), d: todayISO() }); store.set('bowls', SAVED.slice(0, 30)); $('bowlName').value = ''; renderSaved(); toast('Saved.'); }
      else if (act === 'bowlDel') { SAVED.splice(+a.dataset.i, 1); store.set('bowls', SAVED); renderSaved(); }
      else if (act === 'mgPick') { const id = a.dataset.pid; const i = MGSEL.indexOf(id); if (i >= 0) MGSEL.splice(i, 1); else MGSEL.push(id); store.set('mgsel', MGSEL); renderPlanner(); }
      else if (act === 'bowlAte') { const ids = P.pods.filter(p => BOWL.includes(p.p) && pickable(p)).map(p => p.id); setPicked(ids, true); ATE.push({ d: todayISO(), p: BOWL.slice() }); ATE = ATE.slice(-300); store.set('ate', ATE); renderToday(); renderBowl(); toast('Counted' + (ids.length ? ', and ' + ids.length + (ids.length === 1 ? ' pod' : ' pods') + ' logged as picked today.' : '.')); }
      else if (act === 'bowlShare' || act === 'shareCard') shareCard();
      else if (act === 'bkNow') backupNow();
      else if (act === 'bkLater') { const lv = bkLevel(bkState()); store.raw('bkSnooze', addDays(todayISO(), lv === 'firm' ? 1 : lv === 'soft' ? 3 : 2)); $('bkBox').hidden = true; toast(lv === 'firm' ? 'Tomorrow, then.' : 'Later, then.'); }
      else if (act === 'bkCopy') bkCopy();
      else if (act === 'bkPaste') { const b = $('pasteBox'); b.hidden = !b.hidden; if (!b.hidden) { $('restoreText').value = ''; $('restoreText').focus(); } }
      else if (act === 'bkPasteGo') offerRestore($('restoreText').value);
      else if (act === 'bkRestoreGo') doRestore();
      else if (act === 'bkRestoreNo') { BK.parsed = null; renderData(); }
      else if (act === 'bkUndo') { if (!a.dataset.armed) { a.dataset.armed = '1'; a.textContent = 'Tap again to undo it'; return; } undoRestore(); }
      else if (act === 'flowerAdd' || act === 'flowerDel' || act === 'fruitAdd' || act === 'fruitDel') { const kind = /^flower/.test(act) ? 'flower' : 'fruit'; bump(kind, a.dataset.pid, /Add$/.test(act) ? 1 : -1); harvestChanged(); }
      else if (act === 'fruitRound') pickSheet('fruit');
      else if (act === 'hSize') { HAMT[todayISO()] = +a.dataset.b * HV.boxOz; saveHamt(); harvestChanged(); }
      else if (act === 'hSizeClear') { delete HAMT[todayISO()]; saveHamt(); harvestChanged(); }
      else if (act === 'hpReset') { priceDefaults(); store.set('hprice', {}); fillPrices(); paintHarvest(); toast('Back to the USDA prices.'); }
      else if (act === 'cubeAdd' || act === 'cubeDel') { const pid = a.dataset.pid; let c = cubeOf(pid); if (!c && act === 'cubeAdd') { c = { id: Date.now().toString(36), p: pid, kind: 'cube', n: 0 }; SEEDS.push(c); } if (c) { c.n = Math.max(0, (c.n || 0) + (act === 'cubeAdd' ? 1 : -1)); saveSeeds(); seedsChanged(); } }
      else if (act === 'packOpen') { const f = $('packForm'); if (f) { f.hidden = false; a.hidden = true; $('pkSrc').focus(); } }
      else if (act === 'packCancel') { refreshSheet(); }
      else if (act === 'packAdd') { const yr = parseInt($('pkYr').value, 10); SEEDS.push({ id: Date.now().toString(36), p: a.dataset.pid, kind: 'pack', src: ($('pkSrc').value || '').trim().slice(0, 40), yr: yr >= 1990 && yr <= 2100 ? yr : null, st: 'ok' }); saveSeeds(); seedsChanged(); toast('In the seed box.'); }
      else if (act === 'packSt') { const s = SEEDS.find(x => x.id === a.dataset.id); if (s) { s.st = a.dataset.st; saveSeeds(); seedsChanged(); } }
      else if (act === 'packDel') { if (!a.dataset.armed) { a.dataset.armed = '1'; a.textContent = 'Tap again'; return; } SEEDS = SEEDS.filter(x => x.id !== a.dataset.id); saveSeeds(); seedsChanged(); }
      else if (act === 'seedShare') seedShare();
      else if (act === 'museOpen') { museOpen(a.dataset.pid, [a.dataset.pid]); refreshSheet(); setTimeout(() => { const m = $('musePanel'); if (m && SHEET) $('sheet').scrollTop = Math.max(0, m.offsetTop - 60); }, 30); }
      else if (act === 'museBox') { museOpen('box', seedBuyList().map(b => b[0])); renderSeedBox(); }
      else if (act === 'muAdd' || act === 'muDel') { const it = MU.items.find(x => x.p === a.dataset.pid); if (it && !MU.done && !MU.busy) { it.n = Math.max(0, Math.min(50, it.n + (act === 'muAdd' ? 1 : -1))); museRefresh(); } }
      else if (act === 'museSend') museSend();
      else if (act === 'museNexus') museNexus();
      else if (act === 'museShare') museShare();
      else if (act === 'museCancel' || act === 'museDone') { MU.open = null; MU.busy = false; museRefresh(); }
      else if (act === 'nexusForget') { if (!a.dataset.armed) { a.dataset.armed = '1'; a.textContent = 'Tap again to disconnect'; return; } NEXUS = null; store.raw('nexus', null); museRefresh(); toast('Disconnected from shadowfax.'); }
      else if (act === 'scoutStar') { const id = a.dataset.pid; if (SCOUT[id]) delete SCOUT[id]; else SCOUT[id] = todayISO(); store.set('scout', SCOUT); if (!$('view-ideas').hidden) renderIdeas(); if (SHEET) refreshSheet(); toast(SCOUT[id] ? 'On the shortlist.' : 'Off the shortlist.'); }
      else if (act === 'doctor') { doctorSheet(a.dataset.id); $('sheet').scrollTop = 0; }
      else if (act === 'trNew') { const o = {}; ['pod', 'at', 'sy', 'rt', 'gn', 'st'].forEach(k => { if (a.dataset[k]) o[k] = a.dataset[k]; }); if (a.dataset.pid) o.p = a.dataset.pid; if (a.dataset.slot) { o.at = a.dataset.slot; o.st = 'lost'; } trForm(o); }
      else if (act === 'trOpen') trGo({ step: 'case', id: a.dataset.id });
      else if (act === 'trKin') trGo({ step: 'kin', key: a.dataset.pid });
      else if (act === 'trSeat') trGo({ step: 'seat', slot: a.dataset.slot });
      else if (act === 'trChip') trChip(a);
      else if (act === 'trPickOther') { SHEET.pick = true; refreshSheet(); const w = $('trWho'); if (w) w.focus(); }
      else if (act === 'trShotDel') { const x = SHEET.shots && SHEET.shots.splice(+a.dataset.i, 1)[0]; if (x) URL.revokeObjectURL(x.url); refreshSheet(); }
      else if (act === 'trSave') trSave();
      else if (act === 'trCancel') { const id = SHEET && SHEET.id; trDrop(); if (id) trGo({ step: 'case', id }); else hideSheet(); }
      else if (act === 'trEdit') trForm({ id: a.dataset.id });
      else if (act === 'trDel') trDelete(a);
      else if (act === 'trLook') trLook(a.dataset.id, a.dataset.v);
      else if (act === 'trSet') trSet(a.dataset.id, a.dataset.k, a.dataset.v);
      else if (act === 'trMore') { if (SHEET) SHEET.more = !a.parentElement.open; }
      else if (act === 'trBack') trBack();
      else if (act === 'trLand') trLand(a.dataset.id);
      else if (act === 'gnGuide') gnatSheet(true);
      else if (/^gn[A-Z]/.test(act)) gnatAct(act, a);
      else if (/^sw[A-Z]/.test(act)) sowAct(act, a);
      else if (act === 'photoOpen') openLight(+a.dataset.id, a.dataset.src, a.dataset.d);
      else if (act === 'lightClose') $('lightbox').hidden = true;
      else if (act === 'photoCredits') creditsSheet();
      else if (act === 'photoDel') { if (!a.dataset.armed) { a.dataset.armed = '1'; a.textContent = 'Tap again to delete'; return; } phDel(+a.dataset.id).then(() => { $('lightbox').hidden = true; if (SHEET && SHEET.pid) paintPhotos(SHEET.pid); toast('Photo deleted.'); }).catch(() => toast('Couldn’t delete it.')); }
      else if (act === 'tipNext') { UI.tipShift = (UI.tipShift || 0) + 1; renderTip(); }
      else if (act === 'tipGo') { const g = P.tips[+a.dataset.i].go || {}; if (g.doctor) doctorSheet(g.doctor); else if (g.guide === 'gnats') gnatSheet(true); else if (g.plant) plantSheet(g.plant); else if (g.forb) forbSheet(g.forb); else if (g.view) showView(g.view, g.anchor); }
      else if (act === 'forbidden') showView('forbidden');
      else if (act === 'forbItem') { forbSheet(a.dataset.id); $('sheet').scrollTop = 0; }
      else if (act === 'fgPick') { if (FG && !FG.pick) { FG.pick = a.dataset.k; if (fgRight(FB.game[FG.q[FG.i]], FG.pick)) FG.score++; renderGame(); } }
      else if (act === 'fgNext') { FG.i++; FG.pick = null; if (FG.i >= FG.q.length) { FGS.plays++; FGS.best = Math.max(FGS.best || 0, FG.score); store.set('fgame', FGS); } renderGame(); const g = $('fgame'); if (g.getBoundingClientRect().top < 60) window.scrollTo({ top: Math.max(0, g.getBoundingClientRect().top + window.scrollY - 70), behavior: 'smooth' }); }
      else if (act === 'fgNew') { fgRound(); renderGame(); }
      else if (act === 'podMark') { const sl = a.dataset.slot, cell = layout(sl[0], 'now')[sl]; PODS.seats[sl] = { since: todayISO(), n: cell && cell.pods.length ? 1 : 0 }; savePods(); podChanged(); toast('Marked: a printed pod at ' + seatName(sl, true) + '.'); }
      else if (act === 'podReplant') { const ps = PODS.seats[a.dataset.slot]; if (ps) { ps.n = (ps.n || 0) + 1; savePods(); podChanged(); toast('Counted: one more yCube you didn’t buy.'); } }
      else if (act === 'podUndo') { const ps = PODS.seats[a.dataset.slot]; if (ps && ps.n > 0) { ps.n--; savePods(); podChanged(); } }
      else if (act === 'podOut') { if (!a.dataset.armed) { a.dataset.armed = '1'; a.textContent = 'Tap again to take it out'; return; } const sl = a.dataset.slot, ps = PODS.seats[sl]; if (ps) { PODS.past += ps.n || 0; delete PODS.seats[sl]; savePods(); podChanged(); toast('Taken out. Its plantings stay counted.'); } }
      else if (act === 'plogOpen') plOpen();
      else if (act === 'plogFor') plOpen(a.dataset.part);
      else if (act === 'plogAdd') plAdd();
      else if (act === 'plogCancel') $('plForm').hidden = true;
      else if (act === 'plogDel') { if (!a.dataset.armed) { a.dataset.armed = '1'; a.textContent = 'Tap again'; return; } PRINTS = PRINTS.filter(e => e.id !== a.dataset.id); store.set('prints', PRINTS); paintLogSum(); paintOff(); paintFoot(); }
      else if (act === 'pickRound') pickSheet();
      else if (act === 'pickToggle') { const id = a.dataset.pod; setPicked([id], PICK[id] !== todayISO()); harvestChanged(); }
      else if (act === 'pickAll') { setPicked(pickList().map(x => x.p.id), true); harvestChanged(); toast('Picking round logged. Say how much came off, if you like.'); }
      else if (act === 'catchUp') catchSheet();
      else if (act === 'catchSet') { CARE[a.dataset.id] = addDays(todayISO(), -(+a.dataset.d)); store.set('care', CARE); renderCare(); renderToday(); refreshSheet(); }
      else if (act === 'copyLink') copyLink(a.dataset.slot);
      else if (act === 'verdict') { const id = a.dataset.pid, v = a.dataset.v; if ((VERD[id] || {}).v === v) delete VERD[id]; else VERD[id] = { v, d: todayISO() }; store.set('verdict', VERD); if (!$('view-salad').hidden) renderFlights(); if (!$('view-plants').hidden) renderPlants(); if (SHEET) refreshSheet(); }
      else if (act === 'newsOk') { store.set('seenVersion', APP_VERSION); $('newsBox').hidden = true; renderBackupNote(); }
      else if (act === 'chOpen') chGo({ step: 'menu', slot: a.dataset.slot }, true);
      else if (act === 'chAway') chGo({ step: 'away', pod: a.dataset.pod }, true);
      else if (act === 'chGo') { const o = {}; ['step', 'slot', 'ex', 'pid', 'at', 'how', 'pod', 'sow', 'from', 'name', 'g'].forEach(k => { if (k in a.dataset) o[k] = a.dataset[k]; }); if (o.step && o.step !== 'plant' && o.step !== 'pick') o.q = ''; chGo(o); }
      else if (act === 'chGroup') { if (SHEET && SHEET.kind === 'change') SHEET.g = a.dataset.g; a.parentElement.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === a ? 'true' : 'false')); }
      else if (act === 'chTyped') {
        if (!SHEET || SHEET.kind !== 'change') return;
        const el = $('chName'), nm = ((el && el.value) || '').replace(/\s+/g, ' ').trim().slice(0, 40);
        if (!nm) { if (el) el.focus(); return; }
        const lc = nm.toLowerCase(), byId = P.plants[myPid(nm)] ? myPid(nm) : '';
        const hit = Object.keys(P.plants).find(id => P.plants[id].status !== 'micro' && P.plants[id].name.toLowerCase() === lc) || (byId && P.plants[byId].status !== 'micro' ? byId : '');
        if (hit) { toast('It’s in the book: ' + P.plants[hit].name + '.'); chGo({ step: 'plant', pid: hit, name: '', how: 'picked', at: SHEET.slot }); }
        else chGo({ step: 'plant', pid: '', name: nm, g: SHEET.g || (SHEET.slot[0] === 'F' ? 'fruit' : 'greens'), how: 'typed', at: SHEET.slot });
      }
      else if (act === 'chDo') chDo(a);
      else if (act === 'chUndo') { const back = !!a.dataset.back && SHEET && SHEET.kind === 'change', sl = back ? SHEET.slot : null; if (undoChange(a.dataset.id)) { toast('Undone. The map is back as it was.'); if (back) { if (sl) chGo({ step: 'menu', slot: sl }, true); else hideSheet(); } else refreshSheet(); } }
      else if (act === 'chRemove') { if (!a.dataset.armed) { a.dataset.armed = '1'; a.textContent = 'Tap again'; return; } removeChange(a.dataset.id); }
      else if (act === 'chTell') tellClaude();
      else if (act === 'lnCare') landCare(a.dataset.id);
      else if (act === 'lnPlant') landPlant(a.dataset.pid, a.dataset.pod);
      else if (act === 'lnPick') landPick();
      else if (act === 'lnNew') landOpen({ from: 'own' });
      else if (act === 'lnDay' || act === 'lnTime' || act === 'lnRep') { if (!SHEET || SHEET.kind !== 'land') return; const v = a.dataset.v; if (act === 'lnDay') SHEET.due = v; else if (act === 'lnTime') SHEET.time = v === 'any' ? '' : v; else SHEET.repeat = v === 'once' ? '' : v; refreshSheet(); }
      else if (act === 'lnSend') landSend();
      else if (act === 'lnCopy') landCopy();
      else if (act === 'lnWords') { const x = landOne(a.dataset.id); if (x) landCopy(x); }
      else if (act === 'lnGo') landGo(a.dataset.id);
      else if (act === 'lnLet') { if (!a.dataset.armed) { a.dataset.armed = '1'; a.textContent = 'Tap again to let it go'; return; } landLet(a.dataset.id); }
      else if (act === 'lnAgain') { if (SHEET && SHEET.kind === 'land') { SHEET.sent = ''; refreshSheet(); } }
      else if (act === 'lnDone') landBack();
      else if (act === 'chSee') seeSeat(a.dataset.slot);
      else if (/^ml/.test(act)) mailAct(act, a);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
