import * as People from './people.js'
import * as O from './office.js'
let base
export function calendar(offset){
 if(!base)base=D.g
 const g=base.map(x=>x.slice())
 if(offset){
 const r=rng(offset*193)
 for(const x of g)if(offset%2)[x[1],x[2]]=[x[2],x[1]]
 const days=[...new Set(g.map(x=>x[0]))]
 const map={}
 for(let i=0;i<days.length;i+=4){const a=days.slice(i,i+4),b=a.slice();for(const d of a)map[d]=b.splice(Math.floor(r()*b.length),1)[0]}
 for(const x of g)x[0]=map[x[0]]
 g.sort((a,b)=>a[0]-b[0])
 }
 book({...D,g});squads.clear()
}
// A season. Thirty-two clubs, eighty-four games each, and then the part everybody remembers
import { newGame, finish, rng, clamp, TAC } from './rink.js';
import { L, special } from './league.js';
export const G = { s: null };
let D = null; // the schedule, and the season as it stood
export const SK = ['gp', 'g', 'a', 'pm', 'sog', 'hit', 'blk', 'pim', 'ppg', 'toi', 'xg'],
  GK = ['gp', 'w', 'l', 'ot', 'sa', 'ga', 'so', 'toi'],
  TM = ['gp', 'gf', 'ga', 'sf', 'sa', 'xgf', 'xga', 'ppg', 'ppa', 'hit'];
export const book = j => ((D = j), (D.by = D.g.reduce((m, x, i) => ((m[x[0]] ||= []).push(i), m), {})), (D.end = Math.max(...D.g.map(x => x[0]))), D);
export const sched = () => D;
export const date = d => new Date(Date.UTC(G.s?.gm?.year||2026, 8, 29 + d)),
  said = (d, o = { weekday: 'long', day: 'numeric', month: 'long' }) => date(d).toLocaleDateString('en-GB', { ...o, timeZone: 'UTC' });
const P = id => L.p.get(id),
  squads = new Map();
export const squad = t => G.s?.gm ? O.club(t) : squads.get(t) || (squads.set(t, [...L.p.values()].filter(p => p.team === t)), squads.get(t));
const isF = p => p.pos !== 'D' && p.pos !== 'G';
export const grp = p => (p.pos === 'G' ? 'G' : p.pos === 'D' ? 'D' : 'F');

// ---------- starting
/* from: 'now' takes over where the real season has got to, 'open' goes back to opening night with nothing on the board */
export function begin(me, from, seed = (Math.random() * 2 ** 31) | 0) {
  G.s=null; O.reset();
  const now = from === 'now',
    S = { v: 1, me, from, seed, day: now ? D.now : 0, res: D.g.map(x => (now && x.length > 3 ? [x[3], x[4], x[5]] : 0)), st: {}, go: {}, tm: {}, ps: {}, pg: {}, inj: {}, tired: {}, wear: {}, tog: {}, tac: { ...TAC }, auto: { g: 1, sp: 1 }, mine: {}, news: [], cup: null, over: 0 };
  if (now) {
    for (const k in D.sk) S.st[k] = [...D.sk[k]];
    for (const k in D.go) S.go[k] = [...D.go[k]];
    for (const k in D.tm) S.tm[k] = [...D.tm[k]];
    for (const p of L.p.values())
      if (p.inj) {
        const [what, back] = p.inj.split('|'),
          d = back ? Math.round((new Date(back) - date(0)) / 864e5) : S.day + 14;
        if (d > S.day) S.inj[p.id] = { d, w: what || 'Undisclosed' };
      }
    for (const t of L.t.values()) for (const p of squad(t.id)) if (S.st[p.id]) S.wear[p.id] = norm(p);
  }
  G.s = S;
  const T = L.t.get(me);
  /* his real lines, and they've been together a while if it's December */
  S.lines = { f: T.f.map(l => l.map(p => p.id)), d: T.d.map(l => l.map(p => p.id)), g: T.g.map(p => p.id), pp: null, pk: null };
  if (!now) S.lines = ids(ideal(me));
  if (now) for (const u of units(S.lines)) S.tog[key(u)] = 10;
  O.open();
  return S;
}
const ids = l => ({ f: l.f.map(x => x.map(p => p.id)), d: l.d.map(x => x.map(p => p.id)), g: l.g.map(p => p.id), pp: null, pk: null });
const norm = p => (p.pos === 'G' ? 26 : 29 * clamp((p.tpg || 12) / (p.pos === 'D' ? 20 : 15), 0.3, 1.7));
export const key = u => [...u].sort((a, b) => a - b).join('-'),
  units = l => [...l.f, ...l.d];

// ---------- who's available, and who plays
export const out = (id, d = G.s.day) => {
  const i = G.s.inj[id];
  return i && i.d > d ? i : null;
};
export const available=t=>G.s?.gm?O.active(t):squad(t);
const fitG = t => available(t).filter(p => p.pos === 'G' && !out(p.id)).sort((a, b) => b.ov - a.ov || (b.gp || 0) - (a.gp || 0));
const slotOf = p => (p.pos === 'C' ? 1 : p.pos === 'R' ? 2 : 0);
/* anybody else's bench. Their usual lines, holes filled from below, and the best of the rest brought back when they're fit */
function ideal(t) {
  if(G.s?.gm){
    const a=available(t).sort(O.by),pick=(k,n,size)=>{let b=a.filter(p=>grp(p)===k);return Array.from({length:n},()=>b.splice(0,size).sort((x,y)=>slotOf(x)-slotOf(y)))}
    return {f:pick('F',4,3),d:pick('D',3,2),g:fitG(t).slice(0,2)}
  }
  const T = L.t.get(t),
    un = p => !p || out(p.id),
    f = T.f.map(l => [...l]),
    d = T.d.map(l => [...l]),
    inn = new Set([...f.flat(), ...d.flat()]),
    spare = k => squad(t).filter(p => grp(p) === k && !inn.has(p) && !out(p.id)).sort((a, b) => b.ov - a.ov);
  const drop = (g, j, n) => {
    for (let k = 0; k < n; k++)
      if (un(g[k][j])) {
        let q = k + 1;
        while (q < n && un(g[q][j])) q++;
        if (q < n) [g[k][j], g[q][j]] = [g[q][j], g[k][j]];
      }
  };
  for (const j of [0, 1, 2]) drop(f, j, 4);
  for (const j of [0, 1]) drop(d, j, 3);
  const fill = (g, kind) =>
    g.forEach((l, k) =>
      l.forEach((p, j) => {
        if (!un(p)) return;
        const s = spare(kind),
          c = s.find(q => kind === 'F' && slotOf(q) === j && q.ov > s[0].ov - 6) || s[0];
        if (p) inn.delete(p);
        if (c) (l[j] = c), inn.add(c);
      })
    );
  fill(f, 'F');
  fill(d, 'D');
  const rise = (g, kind, n) => {
    for (const q of spare(kind).slice(0, 4)) {
      const all = g.flat(),
        w = all.reduce((a, b) => (b.ov < a.ov ? b : a));
      if (q.ov < w.ov + 4) continue;
      const wk = g.findIndex(l => l.includes(w)),
        j = g[wk].indexOf(w);
      inn.delete(w);
      inn.add(q);
      g[wk][j] = q;
      for (let k = wk; k > 0 && g[k - 1][j].ov < q.ov - 2; k--) [g[k][j], g[k - 1][j]] = [g[k - 1][j], g[k][j]];
    }
  };
  rise(f, 'F', 4);
  rise(d, 'D', 3);
  const g = T.g.filter(p => !out(p.id));
  for (const q of fitG(t)) if (g.length < 2 && !g.includes(q)) g.push(q);
  return { f, d, g };
}
/* is anybody on the sheet who can't play? Swap him, and say who for */
export function patch(l, t, notes) {
  const S = G.s,
    inn = new Set([...l.f.flat(), ...l.d.flat()]);
  for (const [g, kind] of [[l.f, 'F'], [l.d, 'D']])
    g.forEach(u =>
      u.forEach((id, j) => {
        if (id && available(t).includes(P(id)) && !out(id)) return;
        const s = available(t).filter(p => grp(p) === kind && !inn.has(p.id) && !out(p.id)).sort((a, b) => b.ov - a.ov),
          c = s.find(q => kind === 'F' && slotOf(q) === j && q.ov > s[0].ov - 6) || s[0];
        if (!c) return;
        inn.delete(id);
        inn.add(c.id);
        u[j] = c.id;
        notes.push([c.id, id]);
      })
    );
  const gs = fitG(t).map(p => p.id);
  const lost = l.g.filter(i => !gs.includes(i));
  l.g = l.g.filter(i => gs.includes(i));
  for (const i of gs) if (l.g.length < 2 && !l.g.includes(i)) l.g.push(i), notes.push([i, lost.pop() || 0]);
  for (const k of ['pp', 'pk'])
    if (l[k]) l[k] = l[k].map(u => u.map(i => (inn.has(i) && !out(i) ? i : 0)));
  void S;
  return l;
}
export const best = t => ids(ideal(t)),
  style = t => D.sty[t];
/* special teams: yours if you've picked them, and the obvious ones where you haven't */
export function teams(l) {
  const T = { f: l.f.map(u => u.map(P)), d: l.d.map(u => u.map(P)) },
    a = special(T),
    r = {};
  for (const k of ['pp', 'pk'])
    r[k] = a[k].map((u, i) => {
      const w = l[k]?.[i];
      if (!w) return u.map(p => p.id);
      const o = [...w],
        kind = j => (k === 'pp' ? (j === 3 ? 'D' : 'F') : j < 2 ? 'F' : 'D');
      o.forEach((id, j) => {
        if (id) return;
        const c = [u[j], ...(kind(j) === 'D' ? T.d : T.f).flat()].find(p => p && !o.includes(p.id));
        o[j] = c ? c.id : u[j].id;
      });
      return o;
    });
  return r;
}
/* whose turn is it in goal? The number one, unless he played last night or he's had too much of it */
export function starter(t, g, d) {
  const S = G.s;
  if (g.length < 2) return 0;
  if (S.cup) return 0;
  const a = g[0].id ?? g[0],
    b = g[1].id ?? g[1];
  if (S.last?.[t]?.[0] === d - 1 && S.last[t][1] === a) return 1;
  return (S.wear[a] || 0) > 20 + clamp((P(a).ov - P(b).ov) * 0.3, 0, 7) && S.last?.[t]?.[1] === a ? 1 : 0;
}
// ---------- legs
/* what the last few days have taken out of him (tired), and what the last two months have (wear), in points off everything */
export const legs = id => {
  const S = G.s,
    p = P(id);
  return (S.tired[id] || 0) * (p.pos === 'G' ? 0.16 : 0.1) + Math.max(0, (S.wear[id] || 0) - (p.pos === 'G' ? 31 : 29)) * (p.pos === 'G' ? 0.12 : 0.09);
};
export const feel = id => {
  const v = legs(id);
  return v < 0.5 ? 'Fresh' : v < 1.2 ? 'Fine' : v < 2.2 ? 'A bit heavy' : v < 3.4 ? 'Tired' : 'Needs a night off';
};
function spend(id, min) {
  const S = G.s,
    p = P(id),
    u = min / (p.pos === 'G' ? 60 : p.pos === 'D' ? 20 : 15);
  S.tired[id] = (S.tired[id] || 0) + u * 12;
  S.wear[id] = (S.wear[id] || 0) + (p.pos === 'G' ? 1.45 : 1) * u;
}
/* he's fit. If somebody was only keeping his place warm, he gets it back */
function home(id, auto) {
  const S = G.s,
    l = S.lines,
    p = P(id),
    c = (S.cover ||= {});
  let a = c[id],
    n = 0;
  delete c[id];
  const at = i => {
    for (const g of [l.f, l.d]) for (const u of g) if (u.includes(i)) return [u, u.indexOf(i)];
  };
  while (a && !at(a) && c[a] && n++ < 9) a = c[a];
  if (p.pos === 'G') {
    const i = l.g.indexOf(a);
    if (i >= 0) return (l.g[i] = id), ['back', id, a];
    return ['fit', id];
  }
  const w = a && at(a);
  if (w) return (w[0][w[1]] = id), ['back', id, a];
  /* with the assistant in charge he goes in wherever he's better than what's there */
  if (auto) {
    const g = grp(p) === 'F' ? l.f : l.d,
      all = g.flat().sort((x, y) => P(x).ov - P(y).ov),
      u = P(all[0]).ov < p.ov && (g.find(q => q.some(i => P(i).ov < p.ov)) || null);
    if (u) {
      const i = u.reduce((x, y) => (P(y).ov < P(x).ov ? y : x)),
        j = at(i),
        z = at(all[0]);
      z[0][z[1]] = i;
      j[0][j[1]] = id;
      return ['back', id, all[0]];
    }
  }
  return ['fit', id];
}
function night(auto) {
  const S = G.s;
  for (const k in S.tired) (S.tired[k] *= 0.5) < 0.3 && delete S.tired[k];
  for (const k in S.wear) S.wear[k] *= 0.985;
  for (const k in S.inj)
    if (S.inj[k].d <= S.day) {
      const p = P(+k);
      delete S.inj[k];
      if (p?.team === S.me) S.news.unshift([S.day, ...home(+k, auto)]);
    }
  if (S.news.length > 60) S.news.length = 60;
}
/* three who know where the others are going to be */
export const knit = u => Math.min(10, G.s.tog[key(u)] || 0);
const KEYS = ['fin', 'gen', 'ply', 'dfn', 'phy', 'fo', 'sv'];
function dress(l, g, mine) {
  const c = new Map(),
    f = (id, up = 0) => {
      if (c.has(id)) return c.get(id);
      const p = P(id),
        m = up - legs(id) + (G.s.gm?.people ? (People.trust(id)-50)/30 : 0),
        q = { ...p };
      if (m) for (const k of KEYS) q[k] = p[k] + m;
      c.set(id, q);
      return q;
    };
  /* everybody else's lines are about as used to each other as lines are */
  const k = u => (mine ? (knit(u) - 7) * 0.22 : 0);
  return { f: l.f.map(u => u.map(i => f(i, k(u)))), d: l.d.map(u => u.map(i => f(i, k(u)))), g: f(g), at: f };
}
export function side(t, d, assistant=false) {
  const S = G.s,
    T = L.t.get(t),
    mine = t === S.me && !assistant;
  let l, gi;
  if (mine) {
    l = S.lines;
    gi = S.auto.g ? starter(t, l.g, d) : 0;
  } else {
    l = best(t);
    gi = starter(t, l.g, d);
  }
  if(S.gm&&S.cup){
    const dressed=[...l.f.flat(),...l.d.flat(),...l.g].map(P)
    if(dressed.length!==20||new Set(dressed).size!==20||O.cost(t,dressed)>O.max)throw Error('Invalid playoff lineup for '+t)
  }
  const g = l.g[gi],
    b = l.g[1 - gi],
    X = dress(l, g, mine),
    sp = teams(l),
    R = { id: T.id, f: X.f, d: X.d, g: X.g, b: b ? X.at(b) : null, pp: sp.pp.map(u => u.map(i => X.at(i))), pk: sp.pk.map(u => u.map(i => X.at(i))), tac: mine ? S.tac : { ...TAC, ...D.sty[t] }, at: X.at };
  return R;
}

// ---------- playing
export const games = d => (G.s.cup ? cupOn(d) : (D.by[d] || []).map(i => ({ i, a: D.t[D.g[i][1]], h: D.t[D.g[i][2]], r: G.s.res[i] })));
export const mineOn = d => games(d).find(g => g.a === G.s.me || g.h === G.s.me);
export function next(d = G.s.day) {
  const S = G.s;
  if (S.over) return null;
  if (S.cup) {
    for (let k = d; k < d + 30; k++) {
      const g = mineOn(k);
      if (g && !g.r) return { ...g, d: k };
    }
    return null;
  }
  for (let k = d; k <= D.end; k++) {
    const g = mineOn(k);
    if (g && !g.r) return { ...g, d: k };
  }
  return null;
}
/* live means you're behind the bench yourself. Otherwise the assistant changes the goalie when he's had enough */
export const setUp = (g, live) => {
  const S = G.s,
    A = [side(g.h, S.day), side(g.a, S.day)];
  const seed=(S.seed + (g.i + 1) * 7919 + S.day * 104729) | 0
  const comparison=S.desk&&[g.h,g.a].includes(S.me)?People.prepare(g,A,seed):null
  if (live) for (const x of A) if (x.id === S.me) x.mine = 1;
  const game=newGame(...A,seed,{cup:!!S.cup})
  if(comparison)game.comparison=comparison
  return game
};
const LONG = [[0.4, 2, 7], [0.3, 7, 18], [0.18, 18, 45], [0.12, 45, 130]],
  HIT = ['Upper body', 'Lower body', 'Shoulder', 'Knee', 'Head', 'Back', 'Wrist'],
  BLK = ['Foot', 'Ankle', 'Hand', 'Lower body', 'Wrist'];
/* it's finished. Write it all down */
export function enter(g, M) {
  const S = G.s,
    E = { REG: 0, OT: 1, SO: 2 }[M.end],
    w = M.sc[0] > M.sc[1] ? 0 : 1,
    T = [g.h, g.a],
    st = S.cup ? S.ps : S.st,
    go = S.cup ? S.pg : S.go,
    r = rng(S.seed ^ (g.i * 31 + S.day * 977 + 5));
  if(M.comparison)People.after(M)
  for (const [id, x] of M.st) {
    if (!x.toi) continue;
    const a = (st[id] ||= SK.map(() => 0)),
      v = [1, x.g, x.a, x.pm, x.sog, x.hit, x.blk, x.pim, x.ppg, Math.round(x.toi), x.xg];
    for (let i = 0; i < v.length; i++) a[i] += v[i];
    a[10] = Math.round(a[10] * 100) / 100;
    spend(id, x.toi / 60);
  }
  /* the decision goes to whoever was in when the one that mattered went in */
  const n = M.sc[1 - w] + 1,
    win = M.ev.filter(e => e.k === 'goal' && e.s === w)[n - 1],
    dec = E === 2 ? [M.g[0].p.id, M.g[1].p.id] : win ? win.gk : [M.g[0].p.id, M.g[1].p.id];
  for (const [id, k] of M.gk) {
    if (!k.toi) continue;
    const a = (go[id] ||= GK.map(() => 0)),
      me = dec[k.s] === id;
    a[0]++;
    if (me) a[k.s === w ? 1 : E && !S.cup ? 3 : 2]++;
    a[4] += k.sa;
    a[5] += k.ga;
    if (!k.ga && k.toi > 3500) a[6]++;
    a[7] += Math.round(k.toi);
    spend(id, k.toi / 60);
  }
  S.last ||= {};
  for (const s of [0, 1]) {
    const o = 1 - s;
    S.last[T[s]] = [S.day, [...M.gk.values()].filter(k => k.s === s).sort((a, b) => b.toi - a.toi)[0].p.id];
    if (!S.cup) {
      const a = (S.tm[T[s]] ||= TM.map(() => 0));
      [1, M.sc[s], M.sc[o], M.sog[s], M.sog[o], M.xg[s], M.xg[o], M.ppg[s], M.ppg[o], M.hit[s]].forEach((v, i) => (a[i] = Math.round((a[i] + v) * 10) / 10));
    }
  }
  for (const e of M.ev)
    if (e.k === 'hurt') {
      let u = r(),
        k = 0;
      while ((u -= LONG[k][0]) > 0 && k < 3) k++;
      const [, lo, hi] = LONG[k],
        d = S.day + Math.round(lo + r() * (hi - lo)),
        W = e.how === 'blk' ? BLK : HIT;
      S.inj[e.p.id] = { d, w: W[Math.floor(r() * W.length)] };
      if (T[e.s] === S.me) S.news.unshift([S.day, 'hurt', e.p.id, d, S.inj[e.p.id].w]);
    }
  const mine = T.indexOf(S.me),
    R = [M.sc[1], M.sc[0], E];
  if (mine >= 0) {
    for (const u of [...M.S[mine].f, ...M.S[mine].d]) {
      const k = key(u.map(p => p.id));
      S.tog[k] = Math.min(10, (S.tog[k] || 0) + 1);
    }
    /* and anybody you've split up starts to forget */
    const on = new Set([...M.S[mine].f, ...M.S[mine].d].map(u => key(u.map(p => p.id))));
    for (const k in S.tog) if (!on.has(k) && (S.tog[k] -= 0.25) <= 0) delete S.tog[k];
    S.mine[(S.cup ? 'c' : '') + g.i + (S.cup ? '.' + S.day : '')] = { d: S.day, v: T[1 - mine], h: mine === 0 ? 1 : 0, r: [M.sc[mine], M.sc[1 - mine], E], sog: [M.sog[mine], M.sog[1 - mine]], xg: [M.xg[mine], M.xg[1 - mine]].map(x => Math.round(x * 10) / 10), pp: [M.ppg[mine], M.ppn[mine], M.ppg[1 - mine], M.ppn[1 - mine]], cup: S.cup ? 1 : 0, gl: M.ev.filter(e => e.k === 'goal').map(e => [e.s === mine ? 1 : 0, e.p.id, e.as.map(p => p.id), e.per, Math.round(e.t), e.str]) };
  }
  if (S.cup) cupIn(g, R);
  else S.res[g.i] = R;
  return R;
}
export const quick = g => {
  const M = setUp(g);
  return enter(g, finish(M));
};
/* one day for everybody else, a game at a time so the page can breathe */
export function* rest() {
  const S = G.s;
  for (const g of games(S.day)) if (!g.r) yield [g, quick(g)];
}
/* and so to bed */
export function sleep(auto) {
  const S = G.s;
  S.day++;
  night(auto);
  if(S.gm) O.daily();
  if (S.cup) cupNight();
  else if (S.day > D.end) draw();
  const n = [];
  patch(S.lines, S.me, n);
  for (const [a, b] of n) S.news.unshift([S.day, 'in', a, b]), b && ((S.cover ||= {})[b] = a);
}

// ---------- the table
/* gp w l ot, regulation wins, regulation and overtime wins, goals for and against, last ten, points */
export function table(results=G.s.res) {
  const S = G.s,
    m = new Map(D.t.map(t => [t, { t, gp: 0, w: 0, l: 0, o: 0, rw: 0, row: 0, gf: 0, ga: 0, f: [] }]));
  D.g.forEach((g, i) => {
    const r = results[i];
    if (!r) return;
    const A = m.get(D.t[g[1]]),
      H = m.get(D.t[g[2]]);
    for (const [x, u, v] of [[A, r[0], r[1]], [H, r[1], r[0]]]) {
      x.gp++;
      x.gf += u;
      x.ga += v;
      if (u > v) {
        x.w++;
        if (r[2] === 0) x.rw++;
        if (r[2] < 2) x.row++;
      } else r[2] ? x.o++ : x.l++;
      x.f.push(u > v ? 'W' : r[2] ? 'O' : 'L');
    }
  });
  for (const x of m.values()) (x.p = x.w * 2 + x.o), (x.pct = x.gp ? x.p / x.gp / 2 : 0), (x.c = L.t.get(x.t).conf), (x.dv = L.t.get(x.t).div);
  return m;
}
export const above = (a, b) => b.p - a.p || a.gp - b.gp || b.rw - a.rw || b.row - a.row || b.w - a.w || b.gf - b.ga - a.gf + a.ga || b.gf - a.gf || (a.t < b.t ? -1 : 1);
/* three from each division and two more from each conference */
export function field(m = table()) {
  const by = f => [...m.values()].filter(f).sort(above),
    R = {};
  for (const c of ['E', 'W']) {
    const dv = [...new Set(by(x => x.c === c).map(x => x.dv))],
      top = Object.fromEntries(dv.map(d => [d, by(x => x.dv === d).slice(0, 3)])),
      inn = new Set(Object.values(top).flat()),
      wild = by(x => x.c === c && !inn.has(x));
    R[c] = { dv, top, wild };
  }
  return R;
}
export const spot = (t, F = field()) => {
  for (const c of ['E', 'W']) {
    for (const d of F[c].dv) {
      const i = F[c].top[d].findIndex(x => x.t === t);
      if (i >= 0) return { in: 1, n: i + 1, d };
    }
    const i = F[c].wild.findIndex(x => x.t === t);
    if (i >= 0) return { in: i < 2 ? 1 : 0, n: i + 1, w: 1, c, by: F[c].wild[1].p - F[c].wild[i].p };
  }
};

// ---------- sixteen of them, and four rounds
const HOME = [1, 1, 0, 0, 1, 0, 1];
function draw() {
  const S = G.s,
    m = table(),
    F = field(m),
    R = [];
  S.fin = D.t.map(t => { const x = m.get(t); return [t, x.w, x.l, x.o, x.p]; });
  for (const c of ['E', 'W']) {
    const [p, q] = F[c].dv.sort((a, b) => above(F[c].top[a][0], F[c].top[b][0])),
      [w1, w2] = F[c].wild;
    R.push([F[c].top[p][0].t, w2.t], [F[c].top[p][1].t, F[c].top[p][2].t], [F[c].top[q][0].t, w1.t], [F[c].top[q][1].t, F[c].top[q][2].t]);
  }
  S.cup = { rk: Object.fromEntries([...m.values()].sort(above).map((x, i) => [x.t, i])), r: 0, s: [R.map((x, i) => pair(x, S.day + 2 + (i % 2)))] };
}
const pair = ([a, b], d) => ({ a, b, w: [0, 0], g: [], d });
const live = () => G.s.cup.s[G.s.cup.r];
function cupOn(d) {
  return live().flatMap((x, i) => {
    const g = x.g.find(y => y[3] === d);
    if (g) return [{ i, a: g[4] ? x.b : x.a, h: g[4] ? x.a : x.b, r: g, x }];
    if (x.w[0] === 4 || x.w[1] === 4 || d < x.d || (d - x.d) % 2) return [];
    const h = HOME[x.g.length];
    if (d !== x.d + 2 * x.g.length) return [];
    return [{ i, a: h ? x.b : x.a, h: h ? x.a : x.b, r: null, x }];
  });
}
function cupIn(g, r) {
  const x = g.x,
    ah = g.h === x.a ? 1 : 0;
  x.g.push([...r, G.s.day, ah]);
  const home = r[1] > r[0];
  x.w[home === !!ah ? 0 : 1]++;
}
export const won = x => (x.w[0] === 4 ? x.a : x.w[1] === 4 ? x.b : null);
function cupNight() {
  const S = G.s,
    C = S.cup,
    l = live();
  if (!l.every(won)) return;
  if (C.r === 3) {
    S.over = won(l[0]);if(S.desk)People.review();
    return;
  }
  const n = [];
  for (let i = 0; i < l.length; i += 2) n.push(pair([won(l[i]), won(l[i + 1])].sort((a, b) => C.rk[a] - C.rk[b]), S.day + 1 + ((i / 2) % 2)));
  C.s.push(n);
  C.r++;
}
export const ROUND = ['First round', 'Second round', 'Conference final', 'Stanley Cup Final'];
export const alive = t => !G.s.cup || live().some(x => (x.a === t || x.b === t) && won(x) !== (x.a === t ? x.b : x.a));

// ---------- who's had a good one
export const line = (id, cup) => (cup ? G.s.ps : G.s.st)[id] || SK.map(() => 0),
  gline = (id, cup) => (cup ? G.s.pg : G.s.go)[id] || GK.map(() => 0);
