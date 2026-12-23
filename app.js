(() => {
'use strict';
const D = window.DATA, KEY = 'socdrill.mobile.v1', app = document.getElementById('app');
let S = { srs: {}, read: {}, days: {}, cat: {} };
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const day = (o = 0) => { const d = new Date(); d.setDate(d.getDate() + o); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const CARDS = [...D.questions.map((q, i) => ({ k: 'q:' + i, t: 'q', i, cat: q.cat })), ...D.flash.map((f, i) => ({ k: 'f:' + i, t: 'f', i, cat: 'interview' }))];
const CATS = [...new Set(D.questions.map(q => q.cat))].sort();
const INT = { 1: 0, 2: 1, 3: 3, 4: 7, 5: 14 };
const kindsFor = c => c === 'interview' ? ['f'] : c ? ['q'] : ['q', 'f'];

function record(c, ok) {
  const r = S.srs[c.k] || { box: 1, seen: 0, ok: 0 };
  r.box = ok ? Math.min(5, r.box + 1) : 1; r.due = day(INT[r.box]); r.seen++; if (ok) r.ok++; r.last = Date.now(); S.srs[c.k] = r;
  const g = S.cat[c.cat] || (S.cat[c.cat] = { n: 0, ok: 0 }); g.n++; if (ok) g.ok++;
  S.days[day()] = (S.days[day()] || 0) + 1; save();
}
function next(cat, kinds, ex) {
  const t = day(), pool = CARDS.filter(c => (!cat || c.cat === cat) && kinds.includes(c.t) && !ex.has(c.k));
  if (!pool.length) return null;
  let last = null, lt = 0; for (const k in S.srs) if (S.srs[k].last > lt) { lt = S.srs[k].last; last = k; }
  const due = pool.filter(c => S.srs[c.k] && S.srs[c.k].due <= t && c.k !== last), nw = pool.filter(c => !S.srs[c.k]);
  if (due.length && (!nw.length || Math.random() > .25)) return pick(due);
  if (nw.length) return pick(nw);
  return pool.reduce((a, b) => S.srs[a.k].due <= S.srs[b.k].due ? a : b);
}
const streak = () => { let n = 0, o = S.days[day()] ? 0 : -1; while (S.days[day(o)]) { n++; o--; } return n; };

let sess = null;
function start(total, cat, kinds) { sess = { total, cat, kinds, n: 0, ok: 0, missed: [], asked: new Set(), cur: null, fb: null, back: false }; if (location.hash === '#/run') render(); else location.hash = '#/run'; }

function home() {
  const t = day(), due = CARDS.filter(c => S.srs[c.k] && S.srs[c.k].due <= t).length;
  app.innerHTML = `<h1>Study</h1><div class="card"><p><b>${S.days[t] || 0}</b> answered today | streak <b>${streak()}</b> | <b>${due}</b> due for review</p></div>
<div class="card"><label>Topic<br><select id="cat"><option value="">All topics</option>${CATS.map(c => `<option>${esc(c)}</option>`).join('')}<option value="interview">interview (flashcards)</option></select></label>
<button data-a="start" data-n="3">3 questions (about 1 min)</button><button data-a="start" data-n="10">10 questions (about 5 min)</button><button data-a="start" data-n="20">20 questions (about 10 min)</button></div>
<p class="mute">Missed cards come back sooner. Progress is saved on this phone only.</p>`;
}
function run() {
  if (!sess) { location.hash = '#/'; return; }
  if (sess.n >= sess.total && !sess.fb) return done();
  if (!sess.cur) {
    sess.cur = next(sess.cat, sess.kinds, sess.asked);
    if (!sess.cur) { sess.total = sess.n; return done(); }
    sess.fb = null; sess.back = false;
    sess.opts = sess.cur.t === 'q' ? shuffle(D.questions[sess.cur.i].o.map((t, i) => ({ t, i }))) : null;
  }
  const c = sess.cur, head = `<p class="mute">Card ${sess.n + (sess.fb ? 0 : 1)} of ${sess.total} | ${esc(c.cat)}</p><progress max="${sess.total}" value="${sess.n}"></progress>`;
  if (c.t === 'q') {
    const q = D.questions[c.i]; let h = `${head}<div class="card"><p><b>${esc(q.q)}</b></p>`;
    if (!sess.fb) h += sess.opts.map(o => `<button data-a="pick" data-i="${o.i}">${esc(o.t)}</button>`).join('');
    else h += `<h2 class="${sess.fb.ok ? 'ok' : 'bad'}" style="margin-top:.6rem">${sess.fb.ok ? 'Correct' : 'Not quite'}</h2><p>Answer: <b>${esc(q.o[q.a])}</b></p><p>${esc(q.why)}</p><button data-a="next">${sess.n >= sess.total ? 'See results' : 'Next'}</button>`;
    app.innerHTML = h + '</div>';
  } else {
    const f = D.flash[c.i]; let h = `${head}<div class="card"><p class="mute">Say your answer out loud first.</p><p><b>${esc(f.f)}</b></p>`;
    h += !sess.back ? '<button data-a="reveal">Show answer</button>' : `<pre>${esc(f.b)}</pre><div class="row"><button data-a="grade" data-v="1">Got it</button><button data-a="grade" data-v="0">Missed it</button></div>`;
    app.innerHTML = h + '</div>';
  }
}
function done() {
  const m = sess.missed.map(c => c.t === 'q' ? `<div class="card bad"><p><b>${esc(D.questions[c.i].q)}</b></p><p>Answer: <b>${esc(D.questions[c.i].o[D.questions[c.i].a])}</b></p><p>${esc(D.questions[c.i].why)}</p></div>` : `<div class="card bad"><p><b>${esc(D.flash[c.i].f)}</b></p><pre>${esc(D.flash[c.i].b)}</pre></div>`).join('');
  app.innerHTML = `<h1>Results</h1><div class="card ${sess.n && sess.ok === sess.n ? 'ok' : ''}"><h2>Score: ${sess.ok}/${sess.n}</h2></div>${m ? '<h2>Review these</h2>' + m : ''}<button data-a="again">Another round</button>`;
}
function list() {
  app.innerHTML = `<h1>Lessons</h1><p class="mute">${Object.keys(S.read).length} of ${D.lessons.length} read</p>` + D.lessons.map(l => `<a href="#/learn/${l.slug}" style="text-decoration:none;color:inherit"><div class="card ${S.read[l.slug] ? 'ok' : ''}"><b>${S.read[l.slug] ? '[x]' : '[ ]'} ${esc(l.title)}</b></div></a>`).join('');
}
function lesson(slug) {
  const l = D.lessons.find(x => x.slug === slug); if (!l) return list();
  app.innerHTML = `<h1>${esc(l.title)}</h1><div class="card"><ul>${l.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul></div><button data-a="topic" data-cat="${esc(l.cat)}">Quiz this topic</button>${S.read[slug] ? '<p class="mute">Marked as read.</p>' : `<button data-a="read" data-slug="${esc(slug)}">Mark as read</button>`}<p><a href="#/learn">All lessons</a></p>`;
}
function stats() {
  const t = day(), seen = Object.keys(S.srs).length, mastered = Object.values(S.srs).filter(r => r.box >= 4).length, due = CARDS.filter(c => S.srs[c.k] && S.srs[c.k].due <= t).length;
  const rows = Object.entries(S.cat).sort().map(([c, g]) => `<tr><td>${esc(c)}</td><td>${g.n}</td><td>${Math.round(100 * g.ok / g.n)}%</td></tr>`).join('');
  app.innerHTML = `<h1>Progress</h1><div class="card"><p>Streak: <b>${streak()}</b> days<br>Cards seen: <b>${seen}</b> of ${CARDS.length}<br>Mastered (box 4+): <b>${mastered}</b><br>Due now: <b>${due}</b></p></div>${rows ? `<table><tr><th>Topic</th><th>Answers</th><th>Accuracy</th></tr>${rows}</table>` : '<p class="mute">Answer some cards to see accuracy by topic.</p>'}<button data-a="reset">Reset progress</button>`;
}
function render() {
  const [p, a] = (location.hash || '#/').slice(2).split('/');
  if (p === 'run') run(); else if (p === 'learn') (a ? lesson(a) : list()); else if (p === 'stats') stats(); else home();
}
function answer(ok) { const c = sess.cur; record(c, ok); sess.n++; sess.ok += ok ? 1 : 0; sess.asked.add(c.k); if (!ok) sess.missed.push(c); }
app.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return; const d = b.dataset;
  if (d.a === 'start') { const cat = document.getElementById('cat').value; start(+d.n, cat || null, kindsFor(cat)); return; }
  if (d.a === 'topic') { start(10, d.cat, kindsFor(d.cat)); return; }
  if (d.a === 'again') { start(sess.total || 10, sess.cat, sess.kinds); return; }
  if (d.a === 'pick' && sess && !sess.fb) { const ok = +d.i === D.questions[sess.cur.i].a; answer(ok); sess.fb = { ok }; render(); return; }
  if (d.a === 'next' && sess) { sess.cur = null; sess.fb = null; render(); return; }
  if (d.a === 'reveal' && sess) { sess.back = true; render(); return; }
  if (d.a === 'grade' && sess && sess.back) { answer(d.v === '1'); sess.cur = null; render(); return; }
  if (d.a === 'read') { S.read[d.slug] = 1; save(); render(); return; }
  if (d.a === 'reset' && confirm('Erase all progress on this phone?')) { S = { srs: {}, read: {}, days: {}, cat: {} }; save(); render(); }
});
window.addEventListener('hashchange', render);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
render();
})();
