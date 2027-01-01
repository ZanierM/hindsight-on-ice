import {crest} from './crests.js'
import * as Desk from './desk.js'
import * as People from './people.js'
import * as O from './office.js'
import {office,action} from './front.js'
import { L, load, side } from './league.js';
import { newGame } from './rink.js';
import * as Z from './season.js';
import * as K from './save.js';
import * as Q from './pages.js';
import * as H from './home.js';
import { V, start, stop, press, pane, ctl, nextGoal, skip, esc } from './match.js';
const $ = s => document.querySelector(s),
  app = $('#app'),
  rest = (() => {
    try {
      return JSON.parse(localStorage.hoi || '{}');
    } catch {
      return {};
    }
  })(),
  keep = () => {
    try {
      localStorage.hoi = JSON.stringify({ me: P.me, op: P.op, sp: V.sp });
    } catch {}
  };
const P = { me: rest.me || 'TOR', op: rest.op || 'MTL', w: 'me', from: 'now' },
  A = { pg: 'home', busy: false, halt: false, g: null, list: [] };
V.sp = rest.sp || 4;
const tint = t => document.documentElement.style.setProperty('--club', '#' + t.col[0]);
const clubs = off => `<div class="clubs" role="group" aria-label="Clubs">${[...L.t.values()].sort((x, y) => x.name.localeCompare(y.name)).map(t => `<button data-c="${t.id}" title="${esc(t.name)}" aria-label="${esc(t.name)}" aria-pressed="${t.id === P.me}" style="--c:#${t.col[0]};--k:#${t.col[1]}" ${off.includes(t.id) ? 'disabled' : ''}>${crest(t.id)}<span>${t.id}</span></button>`).join('')}</div>`,
  credit = `<p class="key">Statistics, squads and schedule: <a href="https://pucknightly.com" target="_blank" rel="noopener">Puck Nightly</a>, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>, turned into ratings here. Contracts: HockeySkytte, CC0. Club logos from <a href="https://www.nhl.com/info/teams/" target="_blank" rel="noopener">NHL.com</a> belong to their respective owners. Unofficial game.</p>`,
  toast = t => {
    if (!t) return;
    const d = $('#say');
    d.textContent = t;
    d.hidden = false;
    clearTimeout(toast.t);
    toast.t = setTimeout(() => (d.hidden = true), 3200);
  };

// ---------- the way in
async function home() {
  stop();
  V.M = null;
  Z.G.s = null; O.reset();
  A.pg = 'home';
  app.innerHTML = '<p class="wait">Looking for your seasons…</p>';
  A.list = await K.seasons();
  if (A.pg === 'home') draw();
}
function draw() {
  const t = L.t.get(P.me);
  tint(t);
  app.innerHTML = `<div class="pick careers"><header class="mast"><small>Ice hockey &nbsp; / &nbsp; Front office</small><h1>The Last Change</h1></header>${A.list.length ? `<section><h2>Carry on</h2><ul class="saves">${A.list.map((c, i) => `<li><button data-open="${i}" style="--c:#${L.t.get(c.me).col[0]}">${crest(c.me)}<b>${esc(L.t.get(c.me).name)}</b><small>${c.year||2026}–${(c.year||2026)+1} · ${c.summer || (c.over ? 'Season over' : Z.said(c.day))}${c.rec ? `, ${c.rec.join('–')}` : ''}</small></button><button data-bin="${i}" aria-label="Throw away ${esc(L.t.get(c.me).name)}">${A.sure === i ? 'Sure?' : 'Bin'}</button>${H.give ? `<button data-copy="${i}" aria-label="Save a copy of ${esc(L.t.get(c.me).name)} to your files">Copy</button>` : ''}</li>`).join('')}</ul></section>` : ''}<section><h2>${A.list.length ? 'Start another' : 'Whose bench?'}</h2>${clubs([])}<p class="chosen">${crest(t.id)}<b>${esc(t.name)}</b> ${t.rec.join('–')} on 29 December</p><div class="seg" role="group" aria-label="When to start">${[['now', 'Take over today'], ['open', 'From opening night']].map(([k, n]) => `<button data-from="${k}" aria-pressed="${P.from === k}">${n}</button>`).join('')}</div><p class="key">${P.from === 'now' ? 'The real table, results and injuries as of 29 December 2026, and the rest of the season to play.' : 'Back to 29 September with nothing on the board. Same squads as now, everybody fit.'}</p><button class="go" data-begin>Take the job</button></section><div class="acts small"><button data-watch>Just watch one game</button>${H.give ? '<button data-upload>Open a saved copy</button>' : ''}</div><p class="key" id="air"></p>${credit}</div>`;
  H.sign(t => $('#air') && ($('#air').textContent = t));
}
function exhib() {
  A.pg = 'exhib';
  const a = L.t.get(P.me),
    b = L.t.get(P.op);
  tint(a);
  app.innerHTML = `<div class="pick"><h1>Who’s playing?</h1><div class="bill">${[['me', a, 'Os, at home'], ['op', b, 'Xs, visiting']].map(([k, t, n], i) => `${i ? '<span>v</span>' : ''}<button data-w="${k}" aria-pressed="${P.w === k}" style="--c:#${t.col[0]}">${crest(t.id)}<small>${n}</small><b>${esc(t.name)}</b></button>`).join('')}</div>${clubs([P.me, P.op])}<button class="go" data-friendly>Drop the puck</button><div class="acts small"><button data-home>Back</button></div></div>`;
}

// ---------- a season
function homeDesk(){
 if(Z.G.s?.desk)Z.G.s.desk.tab='Desk'
 go('desk')
}
function go(pg = A.pg, top = true) {
  const s = Z.G.s;
  if (!s) return home();
  if(s.gm?.summer)pg='office';
  if (pg !== A.pg) Q.clear();
  A.pg = pg;
  tint(L.t.get(s.me));
  const y = scrollY;
  app.innerHTML = `${s.gm?.summer?'<div class="acts"><button data-home>Save and close</button></div>':Q.nav(pg)}<div class="page ${pg}">${['league','stats','bench','tactics'].includes(pg)?`<div class="letterhead">${crest(s.me)}<span>${esc(L.t.get(s.me).name)}</span><time>${Z.said(s.day,{day:"numeric",month:"short",year:"numeric"})}</time></div>`:""}${pg === 'bench' ? `<h1>Lines</h1><p class="key">Tap one magnet, then the one he’s swapping with. Lines get better the longer they stay together.</p>${Q.bench()}` : pg==='office'?office():pg==='desk'?Desk.view():(pg==='today'?Desk.strip():'')+Q[pg]()}</div>`;
  scrollTo(0, top ? 0 : y);
}
/* other people's games, until it's your turn again */
async function roll(days = 0) {
  const s = Z.G.s;
  A.busy = true;
  A.halt = false;
  const end = s.day + days,
    d = $('#roll'),
    got = [];
  let t0 = performance.now();
  d.innerHTML = '<div><h2></h2><ul class="scores"></ul><button data-halt hidden>Stop here</button></div>';
  d.hidden = false;
  const head = () => ($('#roll h2').textContent = Z.said(s.day)),
    breathe = () => new Promise(y => setTimeout(y, 0));
  head();
  const more = days > 7;
  $('[data-halt]').hidden = !(days > 0);
  try {
    while (!s.over) {
      const g = Z.mineOn(s.day),
        mine = g && !g.r;
      if (mine && (days ? s.day >= end : true)) break;
      if (!days && !Z.alive(s.me) && !A.out) break;
      if (A.halt && (mine || !Z.alive(s.me))) break;
      /* jumping stops when the playoffs start: you'll want to be there */
      if (days && s.cup && Z.alive(s.me) && mine) break;
      if (days && s.cup && !Z.alive(s.me)) break;
      if (mine) Z.quick(g);
      for (const [q, r] of Z.rest()) {
        got.unshift([q, r]);
        if (got.length > 8) got.length = 8;
        if (performance.now() - t0 > 60) {
          $('#roll ul').innerHTML = got.slice(0, more ? 6 : 8).map(([x, y]) => `<li><span class="${y[0] < y[1] ? 'gone' : ''}">${x.a}<b>${y[0]}</b></span><span class="${y[1] < y[0] ? 'gone' : ''}">${x.h}<b>${y[1]}</b></span></li>`).join('');
          await breathe();
          t0 = performance.now();
        }
      }
      Z.sleep(days > 0);
      head();
    }
  } finally {
    d.hidden = true;
    A.busy = false;
    A.out = false;
  }
  Q.fresh();
  const m = Z.table().get(s.me);
  s.rec = [m.w, m.l, m.o];
  K.save(s).then(ok => ok || toast('This browser won’t keep your season. It’ll be gone when you close the page.'));
  homeDesk();
}
function face() {
  const s = Z.G.s,
    g = Z.next();
  if (!g || g.d !== s.day) return;
  A.g = g;
  Q.clear();
  const M = Z.setUp(g, true);
  A.pg = 'game';
  start(M, g.h === s.me ? 0 : 1, {
    out: 'Carry on',
    keep,
    bench: el => (el.innerHTML = `<div class="seg two" role="group">${[['lines', 'Lines'], ['how', 'Tactics']].map(([k, n]) => `<button data-sub="${k}" aria-pressed="${(A.sub || 'lines') === k}">${n}</button>`).join('')}</div>${A.sub === 'how' ? Q.tactics(M) : Q.bench(M)}`),
    /* only redraw the magnets when something's happened to somebody, and not while you're holding one */
    stir: () => A.sub !== 'how'
  });
}
function friendly() {
  A.pg = 'watch';
  const a = L.t.get(P.me),
    b = L.t.get(P.op);
  start(newGame(side(a), side(b), (Math.random() * 2 ** 31) | 0), 0, { keep });
}

// ---------- buttons
document.addEventListener('click', async e => {
  const b = e.target.closest('button');
  if (!b) {
    if (e.target.id === 'who') $('#who').close();
    return;
  }
  const d = b.dataset,
    s = Z.G.s;
  if ('halt' in d) return void ((A.halt = true), (b.textContent = 'Stopping at your next game…'));
  if (A.busy) return;
  if ('shut' in d) return $('#who').close();
  if (d.p) {
    $('#who').innerHTML = Q.person(+d.p);
    if (!$('#who').open) $('#who').showModal();
    return;
  }
  /* the board */
  if (V.M) {
    const r = press(d);
    if (r === 'over') {
      if(A.pg==='replay'){stop();V.M=null;return go('desk')}
      if (A.pg === 'watch') return stop(), (V.M = null), exhib();
      const M = V.M;
      stop();
      V.M = null;
      M.S[M.S.findIndex(x => x.id === s.me)].mine = 0;
      Z.enter(A.g, M);
      Q.clear();
      return roll();
    }
    if (r) {
      if ('rest' in d) void 0;
      return;
    }
    if (d.sub) return (A.sub = d.sub), pane();
    if (d.m) return toast(Q.touch(d.m, V.M)), pane();
    if (d.t) return Q.tune(d.t), pane();
    const k = Q.benchDo(d, V.M);
    if (k !== null) return toast(k), pane();
    return;
  }
  if('notes' in d)return go('today')
  if('lines' in d)return go('bench')
  if(d.desk){
   if(d.desk.split(':')[0]==='film'){
    const f=People.unpack(s.desk.runs.at(+(d.desk.split(':')[1]??-1)).film);A.pg='replay'
    return start(People.replay(f),f.me,{out:'Back to Nish',keep})
   }
   Desk.handle(d.desk);K.save(s);return go('desk')
  }
  if(d.gm){
   A.busy=true;let msg;try{msg=action(d.gm);toast(msg)}finally{A.busy=false}
   Q.clear();K.save(Z.G.s)
   if(msg==='Opening night')return roll()
   return go('office',/^(tab|talk|draft|skipDraft|summer|partner)/.test(d.gm))
  }
  if(d.go==='desk')s.desk.tab='Desk'
  if ('calls' in d)s.gm.tab='Trades'
  if (d.go) return go(d.go);
  if (d.from) return (P.from = d.from), draw();
  if (d.w) return (P.w = d.w), exhib();
  if (d.c) {
    if (A.pg === 'exhib') {
      P[P.w] = d.c;
      P.w = P.w === 'me' ? 'op' : 'me';
    } else {
      P.me = d.c;
      if (P.op === d.c) P.op = d.c === 'MTL' ? 'TOR' : 'MTL';
    }
    keep();
    const y = scrollY;
    A.pg === 'exhib' ? exhib() : draw();
    return scrollTo(0, y);
  }
  if (d.copy) {
    const c = A.list[+d.copy];
    return H.give(`The Last Change ${c.me} ${Z.said(c.day, { day: 'numeric', month: 'short' })}.json`, await K.text(c)).catch?.(() => {});
  }
  if ('upload' in d) {
    const i = Object.assign(document.createElement('input'), { type: 'file', accept: '.json,application/json' });
    i.onchange = async () => {
      try {
        Z.G.s = K.read(await i.files[0].text()); O.open();
        await K.save(Z.G.s);
        Q.fresh();
        homeDesk();
      } catch {
        toast('That isn’t one of ours.');
      }
    };
    return i.click();
  }
  if ('watch' in d) return exhib();
  if ('friendly' in d) return friendly();
  if ('home' in d) return home();
  if (d.open) {
    try {
      Z.G.s = await K.load(A.list[+d.open]); O.open();
      Q.fresh();
      return homeDesk();
    } catch (x) {
      console.error(x);
      return toast('That one won’t open.');
    }
  }
  if (d.bin) {
    if (A.sure !== +d.bin) return (A.sure = +d.bin), draw();
    A.sure = null;
    await K.bin(A.list[+d.bin]);
    return home();
  }
  if ('begin' in d) {
    Z.begin(P.me, P.from);
    return roll();
  }
  if (!s) return;
  if ('playIt' in d && !s.gm.coach) return face();
  if ('sim' in d || 'playIt' in d) {
    const g = Z.next();
    Z.quick(g);
    return roll();
  }
  if ('on' in d) return (A.out = true), roll();
  if (d.jump) return roll(+d.jump);
  const kept = () => (K.save(s), go(A.pg, false));
  if (d.m) return toast(Q.touch(d.m)), kept();
  if (d.t) return Q.tune(d.t), kept();
  if (Q.leagueDo(d) || Q.statsDo(d)) return go(A.pg, false);
  const k = Q.benchDo(d);
  if (k !== null) toast(k), kept();
});
window.__hoi = { V, P, A, Z, start, nextGoal, skip, go, ctl };
/* the squads are for one person's use, so there's a man on the door */
const door = () =>
  new Promise(y => {
    app.innerHTML = '<form class="pick gate"><small class="stamp">Hockey operations</small><h1>The Last<br>Change</h1><div class="playSketch" aria-hidden="true"><span>×</span><span>○</span><span>×</span><span>○</span></div><label for="pw">What’s the password?</label><input type="password" id="pw" autocomplete="current-password" autocapitalize="none" spellcheck="false"><button class="go">Let me in</button><p class="key" role="alert"></p></form>';
    const f = $('.gate');
    f.onsubmit = async e => {
      e.preventDefault();
      const p = f.querySelector('p');
      p.textContent = 'Having a look…';
      if (await H.open($('#pw').value)) y();
      else p.textContent = 'That’s not it.';
    };
  });
(async () => {
  try {
    if (await H.locked()) await door();
    const [a, b] = await H.files();
    load(a);
    Z.book(b);
    await document.fonts?.load?.("20px 'Permanent Marker'").catch(() => {});
    home();
  } catch (e) {
    app.innerHTML = '<p class="wait">The squads didn’t load. Reload the page to try again.</p>';
    console.error(e);
  }
})();
