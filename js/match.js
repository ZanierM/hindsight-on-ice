import {crest} from './crests.js'
// The game, on the coach's board. You're always the Os
import { step, finish, dir, DT, clamp } from './rink.js';
import { L } from './league.js';
import { board } from './board.js';
const $ = s => document.querySelector(s),
  app = $('#app');
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`),
  clock = (t, len = 1200) => {
    const s = Math.max(0, Math.ceil(len - t));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };
export const V = { M: null, me: 0, sp: 4, run: false, tab: 'feed', who: 0, o: {} };
const ORD = ['', '1st', '2nd', '3rd'],
  per = M => (M.so ? 'Shootout' : M.per > 3 ? 'Overtime' : `${ORD[M.per]} period`);

// ---------- the game
let B,
  raf = 0,
  acc = 0,
  tm = 0,
  seenEv = 0,
  was = null,
  hold = 0,
  car = null,
  fl = null;
/* M is a game about to start, me is which side of it is yours, o.bench draws what goes under the Bench tab, o.out is what to do when it's over */
export function start(M, me, o = {}) {
  V.M = M;
  V.me = me;
  V.o = o;
  V.T = M.S.map(x => L.t.get(x.id));
  V.feed = [];
  V.tab = 'feed';
  V.who = me;
  const a = V.T[me],
    b = V.T[1 - me];
  seenEv = 0;
  V.film = still = null;
  was = null;
  hold = 0;
  car = fl = null;
  acc = 0;
  /* two blues on a white board are no use to anybody */
  const dark = c => {
      const [r, g, b] = [0, 2, 4].map(i => parseInt(c.slice(i, i + 2), 16));
      return r * 0.3 + g * 0.6 + b * 0.1;
    },
    far = (x, y) => [0, 2, 4].reduce((n, i) => n + Math.abs(parseInt(x.slice(i, i + 2), 16) - parseInt(y.slice(i, i + 2), 16)), 0),
    c0 = a.col[0];
  let c1 = b.col.find(c => far(c, c0) > 170 && dark(c) < 150) || (far('16181b', c0) > 130 ? '16181b' : 'c4202c');
  V.col = me === 0 ? ['#' + c0, '#' + c1] : ['#' + c1, '#' + c0];
  const sym = [`<svg class="sym" viewBox="0 0 24 24" aria-label="Os"><circle cx="12" cy="12" r="9" fill="none" stroke="#fff" stroke-width="3.5"/></svg>`, `<svg class="sym" viewBox="0 0 24 24" aria-label="Xs"><path d="M4 4l16 16M20 4L4 20" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/></svg>`];
  document.body.classList.add('playing');
  app.innerHTML = `<div class="game"><section aria-label="The game"><h1 class="vh">${esc(V.T[0].name)} v ${esc(V.T[1].name)}</h1><div class="sb">${[a, b].map((t, i) => `<div class="tm">${sym[i]}${crest(t.id)}<span>${t.id}<small id="sg${i ? 1 - me : me}"></small></span><b id="sc${i ? 1 - me : me}">0</b></div>`).join('<div class="ck"><span id="ck"></span><small id="pr"></small></div>')}</div><div class="pen" id="pen"></div><div class="board"><canvas id="cv" role="img" aria-label="The coach’s board"></canvas></div><div class="ctl"><button class="main" data-play></button>${[[1, 'Real time'], [4, '4×'], [14, '14×']].map(([n, t]) => `<button data-sp="${n}">${t}</button>`).join('')}<button data-goal>Next goal</button><button data-rest>Skip to the end</button><button data-full id="full">Whole rink</button></div></section><section class="side" aria-label="What’s been going on"><div class="tabs" role="tablist">${[['feed', 'So far'], ...(o.bench ? [['bench', 'Bench']] : []), ['lines', 'Ice time'], ['shots', 'Shots'], ['box', 'Players']].map(([k, n]) => `<button role="tab" data-tab="${k}">${n}</button>`).join('')}</div><div id="pane"></div></section></div>`;
  B = board($('#cv'), { names: () => V.sp < 14 });
  B.size();
  V.run = true;
  ctl();
  pane();
  head();
  tm = performance.now();
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(frame);
  scrollTo(0, 0);
}
export const stop = () => {
  document.body.classList.remove('playing');
  V.run = false;
  cancelAnimationFrame(raf);
};
export function ctl() {
  const p = $('[data-play]');
  if (!p) return;
  p.textContent = V.M.done && !V.film ? V.o.out || 'Another game' : V.run ? 'Pause' : 'Play';
  for (const b of document.querySelectorAll('[data-sp]')) b.setAttribute('aria-pressed', +b.dataset.sp === V.sp);
  for (const q of ['[data-goal]', '[data-rest]']) $(q).hidden = V.M.done;
  const f = $('#full');
  f.setAttribute('aria-pressed', B.full);
  f.hidden = matchMedia('(orientation:landscape)').matches;
}
function head() {
  const M = V.M;
  for (const s of [0, 1]) {
    $('#sc' + s).textContent = M.sc[s];
    $('#sg' + s).textContent = `${M.sog[s]} shot${M.sog[s] === 1 ? '' : 's'}`;
  }
  $('#ck').textContent = M.done ? 'Final' : M.so ? [M.so.s[V.me], M.so.s[1 - V.me]].join('–') : clock(M.t, M.len);
  $('#pr').textContent = M.done ? { REG: '', OT: 'in overtime', SO: 'in a shootout' }[M.end] : per(M);
  $('#pen').innerHTML = [0, 1].flatMap(s => M.box[s].map(b => `<span>${V.T[s].id} ${esc(b.p.last)} ${clock(0, b.t)}</span>`)).join('') + [0, 1].filter(s => !M.g[s].in && !M.done).map(s => `<span>${V.T[s].id} net empty</span>`).join('');
}
const way = s => `${s[V.me]}–${s[1 - V.me]}`;
const INTO = ['through the middle of everybody', 'and the goalie had a good view of it going past', 'off the post and in', 'before anybody had turned round', 'over the glove', 'and it was still rising', 'between the pads, which he’ll hear about'];
function word(e) {
  const t = e.s != null ? V.T[e.s] : null,
    n = p => esc(p.last);
  switch (e.k) {
    case 'goal': {
      const how = e.how.tip ? 'tipped in front' : e.how.reb ? 'off the rebound' : e.how.seam ? 'one touch, across the slot' : e.how.rush ? 'off the rush' : INTO[(e.p.id + Math.floor(e.t)) % INTO.length];
      return `<b>${t.id} goal, ${way(e.sc)}.</b> ${n(e.p)}, ${e.str === 'en' ? 'into the empty net' : how}${e.str === 'pp' ? ', on the power play' : e.str === 'sh' ? ', a man short' : ''}.${e.as.length ? ` From ${e.as.map(n).join(' and ')}.` : ' On his own.'}`;
    }
    case 'pen': return `${t.id}: ${n(e.p)}, ${e.min} minutes for ${e.what}.${e.q ? ` ${n(e.q)} goes with him.` : ''}`;
    case 'save': return e.big ? `${esc(e.q.last)} robs ${n(e.p)}.` : '';
    case 'hurt': return `${t.id}: ${n(e.p)} goes down the tunnel ${e.how === 'blk' ? 'after getting in the way of one' : 'after that hit'}. He won’t be back tonight.`;
    case 'gswap': return `${t.id} change their goalie. ${n(e.p)} is in, and ${n(e.q)} has the long walk to the bench.`;
    case 'tout': return `${t.id} take their time-out.`;
    case 'pull': return `${t.id} have called their goalie to the bench.`;
    case 'per': return e.n > 3 ? 'Overtime.' : `${ORD[e.n]} period.`;
    case 'ot': return 'Level after three. Overtime, three against three.';
    case 'so': return 'Nobody could settle it. Shootout.';
    case 'sot': return `${t.id}: ${n(e.p)} ${e.ok ? 'scores' : 'is stopped'}. ${way(e.sc)}.`;
    case 'end': return `<b>Final: ${V.T[V.me].id} ${e.sc[V.me]}, ${V.T[1 - V.me].id} ${e.sc[1 - V.me]}</b>${e.how === 'REG' ? '' : e.how === 'OT' ? ', in overtime' : ', in a shootout'}.`;
  }
  return '';
}
/* new ink for whatever's just happened */
const ink = (now, life) => inkOf(V.M.pk, now, life);
function inkOf(Q, now, life) {
  if (Q.k === 'fly' && Q.fl !== fl) {
    fl = Q.fl;
    B.ink.push({ k: 'pass', p: [[fl.x0, fl.y0], [fl.x1, fl.y1]], c: V.col[fl.a.s], t: now, life });
    car = null;
  }
  if (Q.k === 'carry') {
    if (car?.a !== Q.c.p) {
      car = { a: Q.c.p, k: 'carry', p: [[Q.x, Q.y]], c: V.col[Q.c.s], t: now, life };
      B.ink.push(car);
    } else {
      car.p.push([Q.x, Q.y]);
      car.t = now;
      if (car.p.length > 26) car.p.shift();
    }
  } else car = null;
  if (B.ink.length > 14) B.ink.splice(0, B.ink.length - 14);
}
const when = e => (['per', 'ot', 'so', 'sot', 'end'].includes(e.k) ? '' : `${e.per > 3 ? 'OT' : 'P' + e.per} ${clock(e.t, e.per > 3 ? V.M.len : 1200)}`);
function events(now, quiet) {
  const M = V.M;
  let fresh = false;
  for (; seenEv < M.ev.length; seenEv++) {
    const e = M.ev[seenEv];
    if (!quiet && ['save', 'miss', 'blk', 'goal'].includes(e.k)) B.ink.push({ k: 'shot', p: [[e.x, e.y], [e.k === 'blk' ? e.x + (e.gx - e.x) * 0.45 : e.gx, e.k === 'miss' ? e.gy : e.k === 'blk' ? e.y * 0.55 : 0]], c: V.col[e.s], t: now, life: e.k === 'goal' ? 4000 : 1500 });
    const t = word(e);
    if (t) {
      V.feed.unshift({ t, c: e.k, at: when(e) });
      fresh = true;
    }
    if (e.k === 'goal') {
      $('#live').textContent = t.replace(/<[^>]+>/g, '');
      B.note = { l: [`GOAL! ${V.T[e.s].id}`, e.p.name, ...(e.as.length ? [e.as.map(p => p.last).join(', ')] : [])], c: V.col[e.s], at: quiet ? null : [e.x, e.y] };
      hold = now + 3200;
    } else if (e.k === 'end') {
      B.note = { l: [`${V.T[V.me].id} ${e.sc[V.me]}  ${V.T[1 - V.me].id} ${e.sc[1 - V.me]}`, e.how === 'REG' ? 'Final' : e.how === 'OT' ? 'In overtime' : 'In a shootout'], c: V.col[e.sc[0] > e.sc[1] ? 0 : 1] };
      hold = 0;
    } else if (!quiet && e.k === 'pen') {
      B.note = { l: [`${e.min} minutes`, `${V.T[e.s].id} ${e.p.last}`, e.what], c: V.col[e.s] };
      hold = now + 1700;
    } else if (!quiet && e.k === 'sot') {
      B.note = { l: [`${way(e.sc)}`, `${e.p.last} ${e.ok ? 'scores' : 'stopped'}`], c: V.col[e.s] };
      hold = now + 1400;
    }
  }
  return fresh;
}
/* a picture of the ice as it is now, to keep */
const snap = M => {
  const c = new Map(),
    on = M.on.map(l => l.map(a => { const o = { p: a.p, s: a.s, x: a.x, y: a.y }; c.set(a, o); return o; }));
  return { on, g: M.g.map(g => ({ ...g })), pk: { ...M.pk, c: c.get(M.pk.c) || null }, flip: B.flip, t: M.t, per: M.per };
};
/* the last few seconds, again. Everybody's in a new picture each time, so match them up by name */
const before = (a, b) => {
  const m = new Map();
  for (const s of [0, 1]) {
    for (const q of b.on[s]) { const o = a.on[s].find(z => z.p === q.p); if (o) m.set(q, [o.x, o.y]); }
    m.set(b.g[s], [a.g[s].x, a.g[s].y]);
  }
  return m.set(b.pk, [a.pk.x, a.pk.y]);
};
let pt = 0,
  still = null;
function frame(now) {
  raf = requestAnimationFrame(frame);
  const M = V.M;
  if (!M || !$('#cv')) return;
  if (document.hidden) return void (tm = now);
  const dt = Math.min(0.1, (now - tm) / 1000);
  tm = now;
  let fresh = false;
  if (hold && now > hold) {
    hold = 0;
    if (!M.done) B.note = null;
  }
  if (V.film) {
    const F = V.film;
    F.a += dt * 1.6;
    while (F.a >= DT && F.i < F.l.length - 1) {
      F.a -= DT;
      F.i++;
      V.pkv = F.l[F.i].pk;
      inkOf(V.pkv, now, 2600);
    }
    const i = F.i,
      q = F.l[i];
    B.flip = q.flip;
    if (i >= F.l.length - 1) {
      V.film = null;
      still = q;
      events(now);
      head();
      pane();
      if (M.done) V.run = false;
      ctl();
    }
    B.ease = 0.14;
    B.draw(q, i ? before(F.l[i - 1], q) : null, clamp(F.a / DT, 0, 1), V.me, V.col, now);
    $('#ck').textContent = clock(q.t, q.per > 3 ? M.len : 1200);
    return;
  }
  if (V.run && !hold && !M.done) {
    still = null;
    acc += dt * V.sp * (M.pk.k === 'dead' ? 0.8 : 1);
    let n = 0;
    while (acc >= DT && !hold && !M.done && n++ < 40) {
      acc -= DT;
      was = new Map([...M.on[0], ...M.on[1], M.g[0], M.g[1], M.pk].map(a => [a, [a.x, a.y]]));
      const p = M.per,
        pic = snap(M),
        g = M.sc[0] + M.sc[1];
      step(M);
      if (M.sc[0] + M.sc[1] > g && !M.so) still = pic;
      if (M.per !== p) B.flip = flip(M);
      if (M.pk.k === 'dead') was = null;
      ink(now, clamp(7000 / V.sp, 700, 2600));
      fresh = events(now) || fresh;
    }
    if (M.done) {
      V.run = false;
      ctl();
      fresh = true;
    }
  }
  B.ease = clamp(0.05 * Math.sqrt(V.sp), 0.05, 0.3);
  const pic = (hold || M.done) && still;
  if (pic) B.flip = pic.flip;
  else B.flip = flip(M);
  B.draw(pic || M, pic ? null : was, clamp(acc / DT, 0, 1), V.me, V.col, now);
  if (!V.film && now - pt > 250) {
    pt = now;
    head();
    if (V.tab === 'bench' ? fresh && V.o.stir?.() : fresh || V.tab === 'lines' || (V.tab !== 'feed' && V.run)) pane();
  } else if (fresh) {
    head();
    if (V.tab !== 'bench') pane();
  }
}
/* you always attack the same way on your own board */
const flip = M => dir(M, V.me);
/* somebody else can watch the rest */
export function skip() {
  V.film = null;
  hold = 0;
  B.note = null;
  finish(V.M);
  B.ink = [];
  was = still = null;
  car = fl = null;
  events(performance.now(), true);
  V.run = false;
  head();
  ctl();
  pane();
}
export function nextGoal() {
  const M = V.M,
    g = M.sc[0] + M.sc[1],
    l = [];
  let n = 0;
  hold = 0;
  B.note = null;
  while (!M.done && M.sc[0] + M.sc[1] === g && n++ < 60000) {
    if (M.pk.k === 'dead') l.length = 0;
    else {
      l.push(snap(M));
      if (l.length > 34) l.shift();
    }
    const p = M.per;
    step(M);
    if (M.per !== p) B.flip = flip(M);
  }
  B.ink = [];
  was = null;
  car = fl = null;
  /* everything up to it goes in the book. The goal itself waits until you've seen it */
  const k = M.ev.findLastIndex(e => e.k === 'goal');
  if (M.sc[0] + M.sc[1] > g && !M.so && l.length > 2) {
    for (let i = seenEv; i < k; i++) {
      const t = word(M.ev[i]);
      if (t) V.feed.unshift({ t, c: M.ev[i].k, at: when(M.ev[i]) });
    }
    seenEv = k;
    V.film = { l, i: 0, a: 0 };
    V.run = !M.done || V.run;
  } else {
    events(performance.now(), true);
    if (M.done) V.run = false;
    head();
  }
  ctl();
  pane();
}

// ---------- beside it
export function pane() {
  const M = V.M,
    el = $('#pane');
  for (const b of document.querySelectorAll('[data-tab]')) b.setAttribute('aria-selected', b.dataset.tab === V.tab);
  const who = `<div class="who">${[V.me, 1 - V.me].map(i => `<button data-who="${i}" aria-pressed="${V.who === i}">${V.T[i].id}</button>`).join('')}</div>`,
    S = M.S[V.who];
  if (V.tab === 'feed') el.innerHTML = V.feed.length ? `<ol class="feed">${V.feed.map(f => `<li><time>${f.at}</time><span class="${f.c}">${f.t}</span></li>`).join('')}</ol>` : '<p class="key">Nothing worth writing down yet. Wavy lines are men carrying it, dashes are passes, and two lines together is a shot.</p>';
  else if (V.tab === 'bench') V.o.bench(el);
  else if (V.tab === 'lines') {
    const on = new Set(M.on[V.who].map(a => a.p)),
      c = p => `<span class="${on.has(p) ? 'on' : ''}">${esc(p.last)}<small>${p.num || ''} · ${Math.round(M.st.get(p.id).toi / 60)} min</small></span>`.replace(' · ', ', ');
    el.innerHTML = `${who}${S.f.map(l => `<div class="ln">${l.map(c).join('')}</div>`).join('')}<div style="height:10px"></div>${S.d.map(l => `<div class="ln two">${l.map(c).join('')}</div>`).join('')}<p class="key" style="margin-top:10px">In goal, ${[...M.gk.values()].filter(k => k.s === V.who).map(k => `${esc(k.p.name)}: ${k.sa - k.ga} saves from ${k.sa}`).join('. ')}.</p>`;
  } else if (V.tab === 'shots') {
    const rows = [['Shots', M.sog], ['Attempts', M.att], ['Expected goals', M.xg.map(x => +x.toFixed(1))], ['Faceoffs won', M.fo], ['Hits', M.hit], ['Power play', M.ppg.map((g, i) => `${g}/${M.ppn[i]}`)]];
    el.innerHTML = `${map(M)}<p class="key">Os shoot to the right, Xs to the left. Bigger means a better chance, and filled in means it went in.</p><div class="cmp">${rows.map(([n, q]) => [n, V.me ? [q[1], q[0]] : q]).map(([n, [a, b]]) => `<b>${a}</b><div>${n}${typeof a === 'number' ? `<i><span style="flex:${a || 0.01}"></span><span style="flex:${b || 0.01}"></span></i>` : ''}</div><b>${b}</b>`).join('')}</div>`;
  } else {
    const l = [...S.f.flat(), ...S.d.flat()].map(p => [p, M.st.get(p.id)]).sort((a, b) => b[1].g * 3 + b[1].a * 2 + b[1].sog * 0.1 - a[1].g * 3 - a[1].a * 2 - a[1].sog * 0.1);
    el.innerHTML = `${who}<table><thead><tr><th>Player</th><th>G</th><th>A</th><th>+/−</th><th>Sh</th><th>Hits</th><th>Ice</th></tr></thead><tbody>${l.map(([p, s]) => `<tr><td>${esc(p.last)}</td><td>${s.g}</td><td>${s.a}</td><td>${s.pm > 0 ? '+' : ''}${s.pm}</td><td>${s.sog}</td><td>${s.hit}</td><td>${clock(0, s.toi)}</td></tr>`).join('')}</tbody></table>`;
  }
}
function map(M) {
  const c = V.col;
  return `<svg class="map" viewBox="-102 -44.5 204 89" role="img" aria-label="Where the shots came from"><g fill="none" stroke-width=".7"><rect x="-100" y="-42.5" width="200" height="85" rx="28" stroke="#16181b"/><path d="M0-42v84" stroke="#c4202c"/><path d="M-25-42v84M25-42v84" stroke="#1f4fa8"/><path d="M-89-37v74M89-37v74" stroke="#c4202c" stroke-width=".4"/></g>${M.shots.filter(h => h.k !== 'blk').map(h => {
    const f = h.s === V.me ? 1 : -1,
      x = (h.x * f).toFixed(1),
      y = (h.y * f).toFixed(1),
      r = 1.3 + Math.sqrt(h.xg) * 5;
    return h.s === V.me ? `<circle cx="${x}" cy="${y}" r="${r.toFixed(1)}" fill="${h.k === 'goal' ? c[V.me] : 'none'}" stroke="${c[V.me]}" stroke-width=".8"/>` : `<path d="M${x - r * 0.8} ${y - r * 0.8}l${r * 1.6} ${r * 1.6}m0 ${-r * 1.6}l${-r * 1.6} ${r * 1.6}" stroke="${c[1 - V.me]}" stroke-width="${h.k === 'goal' ? 2.2 : 0.8}" stroke-linecap="round"/>`;
  }).join('')}</svg>`;
}


/* the buttons under the board and beside it. True if it was one of ours */
export function press(d) {
  if (!V.M) return false;
  if ('play' in d) {
    if (V.M.done && !V.film) return 'over';
    V.run = !V.run;
    ctl();
  } else if (d.sp) {
    V.sp = +d.sp;
    if (!V.M.done) V.run = true;
    V.o.keep?.();
    ctl();
  } else if ('goal' in d) V.film ? (V.film.i = V.film.l.length - 1) : nextGoal();
  else if ('rest' in d) skip();
  else if ('full' in d) {
    B.full = !B.full;
    B.size();
    ctl();
  } else if (d.tab) (V.tab = d.tab), pane();
  else if (d.who) (V.who = +d.who), pane();
  else return false;
  return true;
}
addEventListener('resize', () => {
  if (V.M && $('#cv')) B.size(), ctl();
});
