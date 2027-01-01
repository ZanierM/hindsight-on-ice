import {crest} from './crests.js'
// Everything that isn't the game itself
import { L } from './league.js';
import * as Z from './season.js';
import { esc, V, clock } from './match.js';
import { timeout, swapG } from './rink.js';
const T = t => L.t.get(t),
  P = id => L.p.get(+id),
  S = () => Z.G.s,
  nth = n => n + (['th', 'st', 'nd', 'rd'][(n % 100 >> 3) ^ 1 && n % 10] || 'th'),
  short = d => Z.said(d, { weekday: 'short', day: 'numeric', month: 'short' }),
  rec = x => `${x.w}–${x.l}–${x.o}`,
  chip = (t, x = '') => `<span class="chip" style="--c:#${T(t).col[0]};--k:#${T(t).col[1]}">${crest(t)}${t}</span>${x}`,
  who = (id, n = 'last') => `<button class="nm" data-p="${id}">${esc(P(id)[n])}</button>`,
  plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`,
  svp = a => (a[4] ? (1 - a[5] / a[4]).toFixed(3).replace(/^0/, '') : '–'),
  gaa = a => (a[7] ? ((a[5] * 3600) / a[7]).toFixed(2) : '–');
export const nav = pg =>
  `<nav aria-label="Pages">${[['desk','Desk'], ['today', 'Today'], ['bench', 'Lines'], ['tactics', 'Tactics'], ['league', 'League'], ['stats', 'Players'],['office','GM']].map(([k, n]) => `<button data-go="${k}" ${pg === k ? 'aria-current="page"' : ''}>${n}</button>`).join('')}</nav>`;

// ---------- today
const how = t => {
  const s = Z.style(t),
    l = [s.fore === 2 && 'come at you in your own end', s.fore === 0 && 'sit back and wait', s.body === 2 && 'hit anything that moves', s.body === 0 && 'would rather not hit anybody', s.shoot === 2 && 'shoot from wherever they happen to be', s.shoot === 0 && 'wait for a good look', s.pace === 2 && 'carry it in', s.pace === 0 && 'dump it and chase it'].filter(Boolean).slice(0, 3);
  return l.length ? `They ${l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l.at(-1) : l[0]}.` : 'They don’t do anything unusual, and they don’t do it badly.';
};
const place = (t, F) => {
  const q = Z.spot(t, F);
  return q.w ? (q.in ? `${nth(q.n)} wild card` : `${plural(q.by, 'point')} off a wild card`) : `${nth(q.n)} in the ${q.d}`;
};
const top = (t, k) => {
  const c = S().cup && Z.squad(t).some(p => S().ps[p.id]);
  return Z.squad(t).filter(p => p.pos !== 'G' && Z.line(p.id, c)[0]).sort((a, b) => k(Z.line(b.id, c)) - k(Z.line(a.id, c)))[0];
};
export function news(n) {
  const [d, k, a, b, w] = n,
    t = k === 'hurt' ? `${who(a, 'name')}, ${w.toLowerCase()}. ${b - d > 42 ? `About ${Math.round((b - d) / 7)} weeks` : b - d > 13 ? `Two weeks or more` : 'Days, not weeks'}; they’re saying ${short(b)}.` : k === 'fit' ? `${who(a, 'name')} is fit again.${on(a) ? '' : ' He isn’t in your line-up.'}` : k === 'back' ? `${who(a, 'name')} is fit again and back in for ${esc(P(b).last)}.` : `${who(a, 'name')} comes in for ${b ? esc(P(b).last) : 'the gap'}.`;
  return `<li><time>${short(d)}</time><span>${t}</span></li>`;
}
const on = id => [...S().lines.f.flat(), ...S().lines.d.flat(), ...S().lines.g].includes(+id);
export function today() {
  const s = S(),
    me = s.me,
    m = Z.table(),
    F = Z.field(m),
    x = m.get(me),
    n = Z.next(),
    g = n && n.d === s.day ? n : null,
    past = Object.values(s.mine).slice(-1)[0];
  s.rec = [x.w, x.l, x.o];
  let h = `<header class="top">${crest(me)}<div><h1>${esc(T(me).name)}</h1><p>${s.cup ? 'Playoffs' : `${rec(x)}, ${plural(x.p, 'point')}. ${x.gp ? place(me, F) : 'Nothing on the board yet'}`}</p></div><time>${short(s.day)} · ${Z.date(s.day).getUTCFullYear()}</time></header>`;
  if(s.gm.offers.length)h+='<div class="acts"><button data-go="office" data-calls>Trade offer from '+s.gm.offers[0].u+'</button></div>'
  if (s.over) h += done(m);
  else if (g) {
    const o = g.h === me ? g.a : g.h,
      home = g.h === me,
      y = m.get(o),
      pk = top(o, a => a[1] + a[2]),
      l = Z.best(o),
      og = l.g[Z.starter(o, l.g, s.day)],
      hurt = Z.squad(o).filter(p => Z.out(p.id) && p.tpg > 14).sort((a, b) => b.ov - a.ov).slice(0, 3),
      mg = s.lines.g[s.auto.g ? Z.starter(me, s.lines.g, s.day) : 0],
      b2 = t => s.last?.[t]?.[0] === s.day - 1,
      heavy = [...s.lines.f.flat(), ...s.lines.d.flat()].filter(i => Z.legs(i) > 2.2);
    h += `<section class="tonight" style="--c:#${T(o).col[0]}"><h2>${g.x ? `${Z.ROUND[s.cup.r]}, game ${g.x.g.length + 1}` : home ? 'Tonight, at home' : 'Tonight, away'}</h2><p class="opp">${crest(o)}${esc(T(o).name)}</p><p>${g.x ? `${home ? 'At home' : 'Away'}. ${ser(g.x, me)}` : `${rec(y)}. ${y.gp ? `Last ten: ${ten(y.f)}.` : ''}`} ${how(o)}</p><dl>${pk ? `<dt>Watch</dt><dd>${who(pk.id, 'name')}, ${sline(pk.id)}</dd>` : ''}<dt>In goal</dt><dd>${og ? `${who(og, 'name')}, ${svp(Z.gline(og, s.cup && s.pg[og]))}` : ''}</dd>${hurt.length ? `<dt>Out</dt><dd>${hurt.map(p => who(p.id)).join(', ')}</dd>` : ''}<dt>Yours</dt><dd>${who(mg, 'name')} starts${s.auto.g ? '' : ', your pick'}</dd></dl>${b2(me) || b2(o) ? `<p>${b2(me) && b2(o) ? 'Both of you played last night.' : b2(me) ? 'You played last night and they didn’t.' : 'They played last night and you didn’t.'}</p>` : ''}${heavy.length ? `<p>Tired: ${heavy.slice(0, 5).map(i => who(i)).join(', ')}.</p>` : ''}<div class="acts">${s.gm.coach?'<button class="go" data-sim>Staff coaching · play game</button>':'<button class="go" data-play-it>Drop the puck</button><button data-sim>Leave it to the assistant</button>'}</div></section>`;
  } else if (s.cup) h += `<section class="tonight"><h2>${Z.alive(me) ? 'Between rounds' : s.fin && !inCup(me) ? 'You missed it' : 'You’re out'}</h2><p>${inCup(me) ? 'The rest of them carry on without you.' : 'Sixteen clubs are still playing. You have the use of the garden.'}</p><div class="acts"><button class="go" data-on>Play out the rest</button></div></section>`;
  if (past) h += last(past);
  if (s.cup) h += `<section><h2>${Z.ROUND[s.cup.r]}</h2>${series(s.cup.s[s.cup.r])}</section>`;
  if (s.news.length) h += `<section><h2>Lately</h2><ol class="news">${s.news.slice(0, 6).map(news).join('')}</ol></section>`;
  if (!s.cup) {
    const up = [];
    for (let d = s.day + (g ? 1 : 0); d <= Z.sched().end && up.length < 5; d++) {
      const q = Z.mineOn(d);
      if (q) up.push(`<li><time>${short(d)}</time><span>${crest(q.h===me?q.a:q.h)}${q.h === me ? 'v' : 'at'} ${esc(T(q.h === me ? q.a : q.h).name)}</span></li>`);
    }
    if (up.length) h += `<section><h2>Coming up</h2><ol class="news">${up.join('')}</ol><div class="acts small"><button data-jump="7">Jump a week</button><button data-jump="30">Jump a month</button><button data-jump="999">Jump to the playoffs</button></div><p class="key">The assistant runs the bench while you’re away, with your lines and your tactics.</p></section>`;
  }
  return h + `<section class="acts small"><button data-home>Other seasons</button></section>`;
}
const inCup = t => S().cup?.s[0].some(x => x.a === t || x.b === t);
const ten = f => {
  const l = f.slice(-10),
    c = k => l.filter(x => x === k).length;
  return `${c('W')}–${c('L')}–${c('O')}`;
};
const sline = id => {
  const a = Z.line(id, S().cup && S().ps[id]);
  return `${plural(a[1], 'goal')}, ${plural(a[2], 'assist')}`;
};
const ser = (x, me) => {
  const [a, b] = x.a === me ? x.w : [x.w[1], x.w[0]];
  return !a && !b ? 'Nothing in it yet.' : a === b ? `Level at ${a}–${b}.` : a > b ? `You lead ${a}–${b}.` : `You trail ${a}–${b}.`;
};
function last(g) {
  return `<section><h2>Last time out</h2><p class="res"><b>${g.r[0] > g.r[1] ? 'Won' : 'Lost'} ${g.r[0]}–${g.r[1]}</b> ${['', 'in overtime ', 'in a shootout '][g.r[2]]}${g.h ? 'against' : 'at'} ${esc(T(g.v).name)}</p><p class="key">Shots ${g.sog[0]}–${g.sog[1]}, expected goals ${g.xg[0]}–${g.xg[1]}, power play ${g.pp[0]} from ${g.pp[1]}.</p><ol class="goals">${g.gl.map(([us, p, as, per, t, str]) => `<li class="${us ? 'us' : ''}"><time>${per > 3 ? 'OT' : 'P' + per} ${clock(t, per > 3 && !g.cup ? 300 : 1200)}</time><span>${who(p)}${as.length ? ` <small>from ${as.map(i => esc(P(i).last)).join(', ')}</small>` : ''}${str === 'pp' ? ' <small>power play</small>' : str === 'sh' ? ' <small>short-handed</small>' : str === 'en' ? ' <small>empty net</small>' : ''}</span></li>`).join('')}</ol></section>`;
}
function done(m) {
  const s = S(),
    me = s.me,
    w = s.over,
    f = s.cup.s.at(-1)[0],
    x = m.get(me),
    r = s.cup.s.map((l, i) => l.find(q => q.a === me || q.b === me) && i).filter(i => i !== undefined && i !== false),
    out_ = r.length ? r.at(-1) : -1,
    p = Object.entries(s.st).map(([i, a]) => [P(i), a]).filter(q => q[0]),
    lead = k => p.reduce((a, c) => (k(c[1]) > k(a[1]) ? c : a));
  const pts = lead(a => a[1] + a[2]),
    gl = lead(a => a[1]),
    gk = Object.entries(s.go).filter(q => q[1][0] >= 25).sort((a, c) => a[1][5] / a[1][4] - c[1][5] / c[1][4])[0],
    hero = Object.entries(s.ps).filter(q => P(q[0])?.team === w).sort((a, c) => c[1][1] + c[1][2] - a[1][1] - a[1][2])[0];
  const mine = [...Z.squad(me)].filter(q => q.pos !== 'G' && s.st[q.id]).sort((q, v) => s.st[v.id][1] + s.st[v.id][2] - s.st[q.id][1] - s.st[q.id][2])[0];
  return `<section class="tonight" style="--c:#${T(w).col[0]}"><h2>${w === me ? 'You’ve won the Stanley Cup' : `${esc(T(w).name)} win the Stanley Cup`}</h2><p class="opp">${Math.max(...f.w)}–${Math.min(...f.w)} over ${esc(T(f.a === w ? f.b : f.a).name)}</p><p>${w === me ? `${rec(x)} over the winter, sixteen more wins in the spring, and somebody has already dropped it in a swimming pool.` : out_ < 0 ? `You finished ${rec(x)} and watched it on television.` : out_ === 3 ? `You finished ${rec(x)} and got as far as anybody can without getting a parade.` : `You finished ${rec(x)} and went out in the ${Z.ROUND[out_].toLowerCase()}.`}</p><dl><dt>Most points</dt><dd>${who(pts[0].id, 'name')}, ${pts[1][1] + pts[1][2]}</dd><dt>Most goals</dt><dd>${who(gl[0].id, 'name')}, ${gl[1][1]}</dd>${gk ? `<dt>Best save rate</dt><dd>${who(gk[0], 'name')}, ${svp(gk[1])}</dd>` : ''}${hero ? `<dt>The Cup run</dt><dd>${who(hero[0], 'name')}, ${plural(hero[1][1], 'goal')} and ${plural(hero[1][2], 'assist')}</dd>` : ''}${mine ? `<dt>Your best</dt><dd>${who(mine.id, 'name')}, ${s.st[mine.id][1] + s.st[mine.id][2]} points</dd>` : ''}</dl><div class="acts"><button class="go" data-go="office">Go to the summer</button></div></section>`;
}

// ---------- the lines, as magnets
const ED = { mode: 'es', sel: null };
export const clear = () => ((ED.sel = null), (ED.mode = 'es'));
const mag = (id, k, x = '') => {
  const p = P(id);
  if (!p) return `<span class="mag none">–</span>`;
  const o = Z.out(id),
    v = Z.legs(id);
  return `<button class="mag ${ED.sel === k ? 'sel' : ''} ${o ? 'hurt' : ''}" data-m="${k}" aria-pressed="${ED.sel === k}"><b>${p.num || ''}</b><span>${esc(p.last)}</span><small>${o ? `out, ${short(o.d)}` : x || (v >= 1.2 ? Z.feel(id).toLowerCase() : `${p.pos === 'L' ? 'LW' : p.pos === 'R' ? 'RW' : p.pos}, ${p.ov}`)}</small></button>`;
};
const at = k => {
  const [g, i, j] = k.split('.'),
    s = S(),
    l = s.lines;
  if (g === 'x') return { id: +i, set() {} };
  if (g === 'g') return { id: l.g[i], set: v => (l.g[i] = v) };
  if (g === 'pp' || g === 'pk') return { id: Z.teams(l)[g][i][j], set: v => ((l[g] ||= Z.teams(l)[g].map(u => [...u])), (l[g][i][j] = v)) };
  return { id: l[g][i][j], set: v => (l[g][i][j] = v) };
};
/* M is the game if there's one on: then only the twenty who are dressed */
export function bench(M) {
  const s = S(),
    l = s.lines,
    st = Z.teams(l),
    inn = new Set([...l.f.flat(), ...l.d.flat(), ...l.g]),
    sel = ED.sel && at(ED.sel).id,
    hurt = M ? M.hurt[V.me] : new Set(),
    mm = (id, k) => (hurt.has(id) ? mag(id, k, 'down the tunnel') : M?.box[V.me].some(b => b.p.id === id) ? mag(id, k, 'in the box') : mag(id, k)),
    knit = u => ['Strangers', 'Getting there', 'Know each other', 'Could do it blindfold'][Math.min(3, Math.floor(Z.knit(u) / 3.01))];
  let h = `<div class="seg" role="group" aria-label="Which units">${[['es', 'Even strength'], ['pp', 'Power play'], ['pk', 'Penalty kill']].map(([k, n]) => `<button data-ed="${k}" aria-pressed="${ED.mode === k}">${n}</button>`).join('')}</div><div class="wb">`;
  if (ED.mode === 'es') {
    h += l.f.map((u, i) => `<div class="row"><h3>${nth(i + 1)} line<small>${knit(u)}</small>${M ? `<button class="send" data-send="${i}" aria-pressed="${M.want[V.me] === i}">Next</button>` : ''}</h3><div class="u3">${u.map((id, j) => mm(id, `f.${i}.${j}`)).join('')}</div></div>`).join('');
    h += l.d.map((u, i) => `<div class="row"><h3>${nth(i + 1)} pair<small>${knit(u)}</small></h3><div class="u2">${u.map((id, j) => mm(id, `d.${i}.${j}`)).join('')}</div></div>`).join('');
    h += `<div class="row"><h3>In goal<small>${M ? esc(M.g[V.me].p.last) + ' is in' : s.auto.g ? 'Assistant rests him' : 'You decide'}</small></h3><div class="u2">${l.g.map((id, j) => mm(id, `g.${j}`)).join('')}</div></div>`;
  } else {
    const k = ED.mode;
    h += st[k].map((u, i) => `<div class="row"><h3>${nth(i + 1)} unit<small>${k === 'pp' ? 'Wing, middle, wing, point, net' : 'Two forwards, two at the back'}</small></h3><div class="${k === 'pp' ? 'u3' : 'u2'}">${u.map((id, j) => mm(id, `${k}.${i}.${j}`)).join('')}</div></div>`).join('');
  }
  h += '</div>';
  if (sel) {
    const p = P(sel),
      a = p.pos === 'G' ? Z.gline(sel, s.cup) : Z.line(sel, s.cup);
    h += `<div class="held"><div><b>${esc(p.name)}</b><small>${p.pos === 'G' ? `${plural(a[1], 'win')}, ${svp(a)}` : `${plural(a[1], 'goal')}, ${plural(a[2], 'assist')} in ${a[0]}`}. ${Z.feel(sel)}.</small></div><button data-p="${sel}">Look at him</button><button data-drop>Put him back</button></div><p class="key">Now tap whoever he’s swapping with.</p>`;
  }
  if (!M || ED.mode !== 'es') {
    const rest = ED.mode === 'es' ? Z.available(s.me).filter(p => !inn.has(p.id)).sort((a, b) => !!Z.out(a.id) - !!Z.out(b.id) || (a.pos === 'G') - (b.pos === 'G') || b.ov - a.ov) : [...l.f.flat(), ...l.d.flat()].filter(i => !st[ED.mode].flat().includes(i)).map(P);
    h += `<h3 class="rest">${ED.mode === 'es' ? 'Not dressed' : 'Not on either unit'}</h3><div class="pool">${rest.map(p => mag(p.id, 'x.' + p.id)).join('')}</div>`;
  }
  h += `<div class="acts small">${M ? `<button data-tout ${M.tout[V.me] ? '' : 'disabled'}>${M.tout[V.me] ? 'Time-out' : 'Time-out used'}</button>${M.S[V.me].b ? `<button data-gs>Bring in ${esc(M.S[V.me].b.last)}</button>` : ''}` : `<button data-best>Let the assistant pick</button>${ED.mode !== 'es' ? `<button data-auto>Pick these for me</button>` : `<button data-gauto aria-pressed="${!!s.auto.g}">${s.auto.g ? 'Assistant rests the goalie' : 'I’ll choose the goalie'}</button>`}`}</div>`;
  return h;
}
/* one's in your hand and you've pointed at another */
export function touch(k, M) {
  if (ED.sel === k) return (ED.sel = null), '';
  if (!ED.sel) return (ED.sel = k), '';
  const a = at(ED.sel),
    b = at(k),
    ga = ED.sel[0],
    gb = k[0],
    pa = P(a.id),
    pb = P(b.id),
    es = ED.mode === 'es';
  const no = t => ((ED.sel = null), t);
  if (ga === 'x' && gb === 'x') return (ED.sel = k), '';
  if (es && Z.grp(pa) !== Z.grp(pb)) return no(`${pa.last} and ${pb.last} don’t do the same job.`);
  for (const [x, p] of [[gb, pa], [ga, pb]]) if (x !== 'x' && Z.out(p.id)) return no(`${p.last} is hurt. He’d only say yes.`);
  if (!es && k.split('.')[0] === ED.sel.split('.')[0] && k.split('.')[1] !== ED.sel.split('.')[1]) {
    const l = Z.teams(S().lines)[ED.mode];
    if (l[+k.split('.')[1]].includes(a.id) || l[+ED.sel.split('.')[1]].includes(b.id)) return no('He’s already on that one.');
  }
  const u = a.id,
    v = b.id;
  a.set(v);
  b.set(u);
  ED.sel = null;
  if (es) {
    /* anybody who's just been scratched can't be on the power play */
    const l = S().lines,
      inn = new Set([...l.f.flat(), ...l.d.flat()]);
    for (const q of ['pp', 'pk']) if (l[q]) l[q] = l[q].map(w => w.map(i => (inn.has(i) ? i : 0)));
  }
  if (M) sync(M);
  return '';
}
/* what you've done to the magnets, done to the men */
function sync(M) {
  const X = M.S[V.me],
    l = S().lines,
    t = Z.teams(l),
    w = u => u.map(i => X.at(i));
  X.f = l.f.map(w);
  X.d = l.d.map(w);
  X.pp = t.pp.map(w);
  X.pk = t.pk.map(w);
}
export function benchDo(d, M) {
  const s = S();
  if (d.ed) (ED.mode = d.ed), (ED.sel = null);
  else if ('drop' in d) ED.sel = null;
  else if ('best' in d) {
    const b = Z.best(s.me);
    Object.assign(s.lines, { f: b.f, d: b.d, g: b.g, pp: null, pk: null });
    ED.sel = null;
  } else if ('auto' in d) s.lines[ED.mode] = null;
  else if ('gauto' in d) s.auto.g = s.auto.g ? 0 : 1;
  else if (d.send) M.want[V.me] = M.want[V.me] === +d.send ? null : +d.send;
  else if ('tout' in d) return timeout(M, V.me) ? '' : 'You can only call it when play’s stopped.';
  else if ('gs' in d) swapG(M, V.me);
  else return null;
  return '';
}

// ---------- how you play
const DIAL = [
  ['fore', 'Forecheck', ['Sit back', 'Send two', 'Send everybody'], ['Meet them at your own line. Fewer goals, at both ends.', 'One chases, one helps, and the rest mind the shop.', 'Hound them in their own end. You’ll win it back more and get caught up the ice more.']],
  ['pinch', 'Defencemen', ['Stay at home', 'Pick their moments', 'Join in'], ['Quieter at both ends. Good for a lead.', 'Up when it’s on, back when it isn’t.', 'More for you, and more for them going the other way.']],
  ['shoot', 'Shooting', ['Wait for a good one', 'Use your eyes', 'Shoot on sight'], ['Fewer shots from better places.', 'If it’s there, take it.', 'A lot of shots, and some of them will be rubbish.']],
  ['pace', 'Over the blue line', ['Get it in deep', 'Whatever’s there', 'Carry it'], ['Dump it and go and dig it out. Nobody gets caught.', 'Skate it if there’s room, dump it if there isn’t.', 'More off the rush. Lose it there and it’s coming straight back.']],
  ['body', 'The rough stuff', ['Hands to yourselves', 'Within reason', 'Finish every check'], ['About a third fewer hits and fewer penalties.', 'The usual amount.', 'About a third more hits, more loose pucks, and more time in the box.']],
  ['ride', 'Ice time', ['Roll four lines', 'The usual', 'Lean on your best'], ['First line about 18 minutes. Everybody’s legs last.', 'First line about 21 minutes.', 'First line about 24 minutes. You’ll see it in February.']],
  ['pull', 'Pulling the goalie', ['Late', 'The usual', 'Early'], ['A minute left.', 'A minute and a half, a goal down.', 'Nearly three minutes, and even three goals down. More empty-net goals against.']]
];
export function tactics(M) {
  const s = S(),
    t = s.tac;
  return `${M ? '' : '<h1>Tactics</h1>'}${DIAL.map(([k, n, o, d]) => `<div class="dial"><h3>${n}</h3><div class="seg" role="group" aria-label="${n}">${o.map((x, i) => `<button data-t="${k}.${i}" aria-pressed="${t[k] === i}">${x}</button>`).join('')}</div><p class="key">${d[t[k]]}</p></div>`).join('')}<div class="dial"><h3>Who goes out against their first line?</h3><div class="seg" role="group">${[['-1', 'Any'], ['0', '1st'], ['1', '2nd'], ['2', '3rd'], ['3', '4th']].map(([v, n]) => `<button data-t="match.${v}" aria-pressed="${t.match === +v}">${n}</button>`).join('')}</div><p class="key">${t.match < 0 ? 'Whoever’s turn it is.' : 'You’ll get it most of the time at home, where you change last, and some of the time away.'}</p></div>`;
}
export const tune = v => {
  const [k, n] = v.split('.');
  S().tac[k] = +n;
};

// ---------- everybody else
const LG = { tab: 'div', day: null };
const series = l => `<ul class="series">${l.map(x => `<li><span class="${Z.won(x) === x.b ? 'gone' : ''}">${chip(x.a)}<b>${x.w[0]}</b></span><span class="${Z.won(x) === x.a ? 'gone' : ''}">${chip(x.b)}<b>${x.w[1]}</b></span></li>`).join('')}</ul>`;
const rows = (l, cut) => l.map((x, i) => `<tr class="${x.t === S().me ? 'me' : ''} ${cut && i === cut ? 'cut' : ''}"><td>${chip(x.t)}</td><td>${x.gp}</td><td>${x.w}</td><td>${x.l}</td><td>${x.o}</td><td><b>${x.p}</b></td><td class="wide">${x.rw}</td><td>${x.gf - x.ga > 0 ? '+' : ''}${x.gf - x.ga}</td><td class="wide">${ten(x.f)}</td></tr>`).join(''),
  tab = (n, l, cut) => `<h3>${n}</h3><table><thead><tr><th>Club</th><th>GP</th><th>W</th><th>L</th><th>OT</th><th>Pts</th><th class="wide">RW</th><th>+/−</th><th class="wide">Last 10</th></tr></thead><tbody>${rows(l, cut)}</tbody></table>`;
export function league() {
  const s = S(),
    m = Z.table(),
    F = Z.field(m),
    all = [...m.values()];
  let h = `<h1>League</h1><div class="seg" role="group">${[['div', 'Divisions'], ['wild', 'Wild card'], ['res', 'Scores'], ...(s.cup ? [['cup', 'Playoffs']] : [])].map(([k, n]) => `<button data-lg="${k}" aria-pressed="${LG.tab === k}">${n}</button>`).join('')}</div>`;
  const C = T(s.me).conf,
    cs = C === 'E' ? ['E', 'W'] : ['W', 'E'];
  if (LG.tab === 'div') h += cs.flatMap(c => F[c].dv.sort((a, b) => (b === T(s.me).div) - (a === T(s.me).div)).map(d => tab(d, all.filter(x => x.dv === d).sort(Z.above), 3))).join('');
  else if (LG.tab === 'wild') h += cs.map(c => `<h2>${c === 'E' ? 'Eastern' : 'Western'} Conference</h2>${F[c].dv.map(d => tab(d, F[c].top[d])).join('')}${tab('Wild card: two go through', F[c].wild, 2)}`).join('');
  else if (LG.tab === 'cup' && s.cup) h += s.cup.s.map((l, i) => `<h3>${Z.ROUND[i]}</h3>${series(l)}`).reverse().join('');
  else {
    let d = LG.day ?? s.day - 1;
    d = Math.max(0, Math.min(d, Z.sched().end));
    LG.day = d;
    const l = (Z.sched().by[d] || []).map(i => ({ a: Z.sched().t[Z.sched().g[i][1]], h: Z.sched().t[Z.sched().g[i][2]], r: s.res[i] }));
    h += `<div class="days"><button data-day="-1" aria-label="Day before">Before</button><b>${short(d)}</b><button data-day="1" aria-label="Day after">After</button></div>${l.length ? `<ul class="scores">${l.map(g => `<li class="${g.a === s.me || g.h === s.me ? 'me' : ''}"><span class="${g.r && g.r[0] < g.r[1] ? 'gone' : ''}">${chip(g.a)}<b>${g.r ? g.r[0] : ''}</b></span><span class="${g.r && g.r[1] < g.r[0] ? 'gone' : ''}">${chip(g.h)}<b>${g.r ? g.r[1] : ''}</b></span><small>${g.r ? ['Final', 'Overtime', 'Shootout'][g.r[2]] : 'To come'}</small></li>`).join('')}</ul>` : '<p class="key">Nobody played.</p>'}`;
  }
  return h;
}
export const leagueDo = d => {
  if (d.lg) LG.tab = d.lg;
  else if (d.day) {
    const to = +d.day;
    LG.day += to;
    while (LG.day > 0 && LG.day < Z.sched().end && !Z.sched().by[LG.day]) LG.day += to;
  } else return false;
  return true;
};
export const fresh = () => (LG.day = null);

// ---------- players
const ST = { tab: 'mine' };
export function stats() {
  const s = S(),
    cup = s.cup && Object.keys(s.ps).length ? s.cup : null,
    sk = Object.entries(cup ? s.ps : s.st).map(([i, a]) => [P(i), a]).filter(x => x[0]),
    gk = Object.entries(cup ? s.pg : s.go).map(([i, a]) => [P(i), a]).filter(x => x[0]),
    need = Math.max(1, Math.max(...Z.sched().t.map(t => s.tm[t]?.[0] || 0)) * 0.3),
    lead = (n, l, f, w = f) => `<h3>${n}</h3><ol class="lead">${l.filter(x => x[1][0]).sort((a, b) => f(b[1]) - f(a[1])).slice(0, 10).map(([p, a]) => `<li class="${p.team === s.me ? 'me' : ''}">${chip(p.team)}${who(p.id, 'name')}<b>${w(a)}</b></li>`).join('')}</ol>`;
  let h = `<h1>Players</h1><div class="seg" role="group">${[['mine', 'Yours'], ['lead', cup ? 'Playoff leaders' : 'League leaders']].map(([k, n]) => `<button data-st="${k}" aria-pressed="${ST.tab === k}">${n}</button>`).join('')}</div>`;
  if (ST.tab === 'lead') return h + `<div class="cols">${lead('Points', sk, a => a[1] + a[2])}${lead('Goals', sk, a => a[1])}${lead('Assists', sk, a => a[2])}${lead('Save rate', gk.filter(x => x[1][0] >= (cup ? 1 : need)), a => 1 - a[5] / (a[4] || 1), svp)}</div>`.replace(/<h3>/g, '<div><h3>').replace(/<\/ol>/g, '</ol></div>');
  const q = Z.squad(s.me),
    c = s.cup,
    f = q.filter(p => p.pos !== 'G').map(p => [p, Z.line(p.id, c)]).sort((a, b) => b[1][1] + b[1][2] - a[1][1] - a[1][2] || b[1][0] - a[1][0] || b[0].ov - a[0].ov),
    g = q.filter(p => p.pos === 'G').map(p => [p, Z.gline(p.id, c)]).sort((a, b) => b[1][0] - a[1][0]);
  return h + `<table><thead><tr><th>${c ? 'In the playoffs' : 'Skaters'}</th><th>GP</th><th>G</th><th>A</th><th>Pts</th><th>+/−</th><th class="wide">Shots</th><th class="wide">Hits</th><th>Ice</th></tr></thead><tbody>${f.map(([p, a]) => `<tr class="${Z.out(p.id) ? 'gone' : ''}"><td>${who(p.id)}</td><td>${a[0]}</td><td>${a[1]}</td><td>${a[2]}</td><td><b>${a[1] + a[2]}</b></td><td>${a[3] > 0 ? '+' : ''}${a[3]}</td><td class="wide">${a[4]}</td><td class="wide">${a[5]}</td><td>${a[0] ? clock(0, a[9] / a[0]) : '–'}</td></tr>`).join('')}</tbody></table><table><thead><tr><th>Goalies</th><th>GP</th><th>W</th><th>L</th><th>OT</th><th>Save</th><th>GA</th><th class="wide">SO</th></tr></thead><tbody>${g.map(([p, a]) => `<tr><td>${who(p.id)}</td><td>${a[0]}</td><td>${a[1]}</td><td>${a[2]}</td><td>${a[3]}</td><td><b>${svp(a)}</b></td><td>${gaa(a)}</td><td class="wide">${a[6]}</td></tr>`).join('')}</tbody></table>`;
}
export const statsDo = d => (d.st ? ((ST.tab = d.st), true) : false);
/* one man, on a card */
const RT = [['fin', 'Finishing'], ['gen', 'Finding a shot'], ['ply', 'Passing'], ['dfn', 'Defending'], ['phy', 'Strength'], ['blk', 'Blocking shots'], ['dis', 'Discipline'], ['fo', 'Faceoffs']];
export function person(id) {
  const p = P(id),
    s = S(),
    now = Z.date(s.day),
    b = p.born && new Date(p.born),
    age = b ? now.getUTCFullYear() - b.getUTCFullYear() - (now.getUTCMonth() * 31 + now.getUTCDate() < b.getUTCMonth() * 31 + b.getUTCDate() ? 1 : 0) : null,
    o = Z.out(id),
    G = p.pos === 'G',
    a = G ? Z.gline(id) : Z.line(id),
    c = G ? Z.gline(id, 1) : Z.line(id, 1),
    row = x => (G ? `${plural(x[0], 'game')}, ${x[1]}–${x[2]}–${x[3]}, ${svp(x)}, ${plural(x[6], 'shutout')}` : `${plural(x[0], 'game')}, ${plural(x[1], 'goal')}, ${plural(x[2], 'assist')}, ${x[3] > 0 ? '+' : ''}${x[3]}, ${x[0] ? clock(0, x[9] / x[0]) : '0:00'} a night`),
    sk = p.team === s.me || (s.wear[id] ?? 0) > 0;
  return `<div class="card" style="--c:#${(T(p.team)?.col[0]||'233349')}"><header>${crest(p.team)}<b>${p.num || ''}</b><div><h2>${esc(p.name)}</h2><p>${{ C: 'Centre', L: 'Left wing', R: 'Right wing', D: 'Defence', G: 'Goalie' }[p.pos]}, ${esc(T(p.team)?.name||'Free agent')}</p></div></header><p>${[age && `${age}`, p.nat, `${p.hand === 'R' ? 'right' : 'left'}-handed`].filter(Boolean).join(', ')}. ${o ? `Out until ${short(o.d)}: ${o.w.toLowerCase()}.` : sk ? `Legs: ${Z.feel(id).toLowerCase()}.` : ''}</p><p><b>This season</b> ${row(a)}.</p>${c[0] ? `<p><b>Playoffs</b> ${row(c)}.</p>` : ''}<div class="bars">${[['ov', 'Overall'], ...(G ? [['sv', 'Stopping them']] : RT)].map(([k, n]) => `<span>${n}</span><i><em style="width:${p[k]}%"></em></i><b>${p[k]}</b>`).join('')}</div><p class="key">50 is an ordinary NHL regular. ${p.sim?'Simulated player. Ratings change each summer.':'Based on the supplied stats, ice time and wages, then adjusted each summer.'}</p><button class="go" data-shut>Close</button></div>`;
}
