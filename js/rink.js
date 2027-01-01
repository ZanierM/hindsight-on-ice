// The game itself. Ten skaters and a puck, four times a second, on a sheet of ice 200 feet by 85. Nobody decides who wins: they skate, pass, get in
// the way and shoot, and somebody keeps count. x runs goal to goal (-100..100), y across (-42.5..42.5), nets at ±89, blue lines at ±25.
export const DT = 0.25,
  NET = 89;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
  hyp = (a, b) => Math.sqrt(a * a + b * b),
  sig = x => 1 / (1 + Math.exp(-x)),
  lgt = p => Math.log(p / (1 - p));
/* the dials. Each one was turned until the numbers it touches matched this season's NHL (test/audit.mjs) */
export const K = {
  wb: -1.4,
  wpp: 0.4,
  nf: 0.34, // how often a rebound goes straight back at him
  lg: 0.02, // everybody's finishing
  fin: 0.14, // how much a finisher finishes
  gen: 0.12, // how often a shooter finds a shot
  see: 0.38, // how often they look for him
  ply: 0.1, // what a good pass is worth to the man who gets it
  sv: 0.115, // how much a goalie matters
  sh: 0.45, // how keen they are to shoot
  blk: 1.55, // how often somebody's in the way
  miss: 0.34,
  hit: 0.28, // how often that hurts
  puck: 1, // how long they like to hold it
  gfz: 0.05, // how often a goalie falls on a loose one
  take: 0.16, // how often a checker gets it
  pen: 0.115,
  home: 0.11,
  pk: 1, // how well four men hold a shape
  back: 0.1, // how much the score changes how they play
  hurt: 0.011, // how often somebody doesn't get up
  frz: 0.32, // how often a goalie holds on to it
  out: 0.03
};
export const STN = ['g', 'a', 'sog', 'att', 'xg', 'hit', 'blk', 'pim', 'fow', 'fol', 'toi', 'pm', 'tk', 'gv', 'ppg', 'pen'];
const z = v => (v - 50) / 15;
/* what a shot from there is worth, fitted to this season's 52,000 unblocked shots: distance, angle, and how it got there */
export function worth(d, ang, x = {}) {
  let l = K.wb - 0.0372 * d - 0.62 * ang;
  if (x.tip) l += 0.1;
  if (x.reb) l += 0.55;
  if (x.rush) l += 0.28;
  if (x.seam) l += 0.5;
  if (x.screen) l += 0.22;
  if (x.pp) l += K.wpp;
  l -= (x.press || 0) * 0.55;
  if (x.from) l += x.from * K.ply;
  return sig(l);
}
export function rng(seed) {
  let a = seed >>> 0 || 1;
  const f = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return f;
}
/* how a side plays. 0, 1, 2 each, and 1 is what most people do. match is which of your lines goes out against their first, or -1 */
export const TAC = { fore: 1, pinch: 1, shoot: 1, pace: 1, body: 1, ride: 1, pull: 1, match: -1 };
const ROLE = ['LW', 'C', 'RW', 'LD', 'RD'],
  FSH = [[0.285, 0.265, 0.24, 0.21], [0.335, 0.28, 0.225, 0.16], [0.4, 0.31, 0.18, 0.11]],
  DSH = [[0.36, 0.335, 0.305], [0.395, 0.335, 0.27], [0.45, 0.34, 0.21]],
  tc = (M, s) => M.S[s].tac || TAC;

// ---------- a game
/* a side: { id, f: [[lw, c, rw] × 4], d: [[l, r] × 3], g, pp: [[5], [5]], pk: [[4], [4]], tac }, players by reference */
export function newGame(A, B, seed, o = {}) {
  const M = {
    S: [A, B],
    r: rng(seed),
    t: 0,
    per: 1,
    len: 1200,
    done: false,
    so: false,
    o,
    sc: [0, 0],
    sog: [0, 0],
    att: [0, 0],
    xg: [0, 0],
    fo: [0, 0],
    hit: [0, 0],
    ppn: [0, 0],
    ppg: [0, 0],
    on: [[], []],
    g: [
      { p: A.g, x: 0, y: 0, in: true },
      { p: B.g, x: 0, y: 0, in: true }
    ],
    box: [[], []],
    st: new Map(),
    use: [
      { f: [0, 0, 0, 0], d: [0, 0, 0], cf: 0, cd: 0 },
      { f: [0, 0, 0, 0], d: [0, 0, 0], cf: 0, cd: 0 }
    ],
    pk: { x: 0, y: 0, vx: 0, vy: 0, s: -1, c: null, k: 'dead', w: 0 },
    poss: [0, 0],
    ev: [],
    shots: [],
    mom: [0, 0],
    last: null,
    pas: [],
    stop: null,
    nx: null,
    gs: [{ sa: 0, ga: 0 }, { sa: 0, ga: 0 }],
    gk: new Map(),
    hurt: [new Set(), new Set()],
    want: [null, null],
    tout: [1, 1]
  };
  for (const s of [0, 1]) for (const p of roster(M.S[s])) M.st.set(p.id, Object.assign({ s }, Object.fromEntries(STN.map(k => [k, 0]))));
  for (const s of [0, 1]) keeper(M, s);
  face(M, 0, 0, 'start');
  return M;
}
const keeper = (M, s) => {
  const p = M.g[s].p;
  let k = M.gk.get(p.id);
  if (!k) M.gk.set(p.id, (k = { s, p, sa: 0, ga: 0, toi: 0 }));
  return k;
};
/* the other goalie, and a long skate for this one */
export function swapG(M, s) {
  const S = M.S[s];
  if (!S.b) return false;
  [S.g, S.b] = [S.b, S.g];
  M.g[s].p = S.g;
  keeper(M, s);
  say(M, 'gswap', { s, p: S.g, q: S.b });
  return true;
}
/* thirty seconds, a whiteboard and some language. Only when it's stopped */
export function timeout(M, s) {
  if (!M.tout[s] || M.pk.k !== 'dead' || M.so) return false;
  M.tout[s] = 0;
  for (const a of M.on[s]) a.sh = 0;
  M.pk.w = Math.max(M.pk.w, 3);
  say(M, 'tout', { s });
  return true;
}
/* he's not coming back tonight */
function injure(M, s, p, how) {
  const S = M.S[s];
  if (M.o.safe || M.hurt[s].has(p.id) || M.hurt[s].size > 3) return;
  M.hurt[s].add(p.id);
  say(M, 'hurt', { s, p, how });
  const i = M.box[s].findIndex(b => b.p === p);
  if (i < 0 && M.on[s].some(a => a.p === p)) put(M, s, 0);
  void S;
}
export const roster = S => [...S.f.flat(), ...S.d.flat()];
export const dir = (M, s) => ((M.per % 2 === 1) === (s === 0) ? 1 : -1);
const stat = (M, p, k, n = 1) => {
  const a = p && M.st.get(p.id);
  if (a) a[k] += n;
};
export const men = (M, s) => {
  const b = M.box[s];
  if (!b.length) return 5;
  let n = 0;
  for (const q of b) if (!q.even) n++;
  return 5 - Math.min(2, n);
};
const strength = (M, s) => men(M, s) - men(M, 1 - s);
const say = (M, k, x) => {
  const e = { k, t: M.t, per: M.per, ...x };
  M.ev.push(e);
  return e;
};

// ---------- who's out there
function pickF(M, s) {
  const u = M.use[s].f,
    T = u.reduce((a, b) => a + b, 1),
    C = tc(M, s),
    top = M.use[1 - s].cf === 0;
  let b = 0,
    bv = -1e9;
  if (M.want[s] != null) {
    const k = M.want[s];
    M.want[s] = null;
    if (k !== M.use[s].cf) return k;
  }
  for (let k = 0; k < 4; k++) {
    if (k === M.use[s].cf && u[k] > 1) continue;
    let w = FSH[C.ride][k];
    /* last change at home, so it's easier to get who you want */
    if (C.match >= 0) w *= top === (k === C.match) ? (s === 0 ? 1.7 : 1.3) : s === 0 ? 0.75 : 0.9;
    const d = M.sc[s] - M.sc[1 - s];
    if (M.per >= 3 && M.t > 600) w *= d < 0 ? [1.3, 1.15, 0.8, 0.45][k] : 1;
    const v = w - u[k] / T;
    if (v > bv) {
      bv = v;
      b = k;
    }
  }
  return b;
}
function pickD(M, s) {
  const u = M.use[s].d,
    T = u.reduce((a, b) => a + b, 1);
  let b = 0,
    bv = -1e9;
  for (let k = 0; k < 3; k++) {
    if (k === M.use[s].cd && u[k] > 1) continue;
    const v = DSH[tc(M, s).ride][k] - u[k] / T;
    if (v > bv) {
      bv = v;
      b = k;
    }
  }
  return b;
}
const boxed = (M, s) => new Set([...M.box[s].map(b => b.p.id), ...M.hurt[s]]);
/* five men, or however many we're allowed, for what's going on */
function unit(M, s, half) {
  const S = M.S[s],
    U = M.use[s],
    out = boxed(M, s),
    n = M.ot ? 3 + Math.max(0, strength(M, s)) : men(M, s),
    adv = strength(M, s);
  let l;
  if (M.ot) {
    U.cf = (U.cf + 1) % 3;
    U.cd = (U.cd + 1) % 3;
    const f = S.f[U.cf],
      d = S.d[U.cd];
    l = [
      [f[1], 'C'],
      [[...f].sort((a, b) => b.ov - a.ov).find(p => p !== f[1]), 'RW'],
      [[...d].sort((a, b) => b.ov - a.ov)[0], 'LD']
    ];
    while (l.length < n) l.push([d.find(p => p !== l[2][0]), 'RD']);
  } else if (adv > 0 && S.pp) {
    U.pp = half ? 1 - (U.pp ?? 1) : (U.pp ?? 0);
    l = S.pp[U.pp].map((p, i) => [p, ['LW', 'C', 'RW', 'LD', 'RD'][i]]);
  } else if (adv < 0 && S.pk) {
    U.pk = half ? 1 - (U.pk ?? 1) : (U.pk ?? 0);
    l = S.pk[U.pk].map((p, i) => [p, ['LW', 'RW', 'LD', 'RD'][i]]);
    if (n < 4) l = [l[0], l[2], l[3]];
  } else {
    if (half !== 'd') U.cf = pickF(M, s);
    if (half !== 'f') U.cd = pickD(M, s);
    l = [...S.f[U.cf].map((p, i) => [p, ROLE[i]]), ...S.d[U.cd].map((p, i) => [p, ROLE[3 + i]])];
    if (n < 5) l = n === 4 ? [l[1], l[0], l[3], l[4]] : [l[1], l[3], l[4]];
  }
  const seen = new Set();
  l = l.map(([p, r]) => {
    if (out.has(p.id) || seen.has(p.id)) {
      const d = r === 'LD' || r === 'RD',
        alt = (d ? S.d.flat() : S.f.flat()).find(q => !out.has(q.id) && !seen.has(q.id) && !l.some(x => x[0] === q));
      p = alt || p;
    }
    seen.add(p.id);
    return [p, r];
  });
  l = l.slice(0, n);
  if (!M.g[s].in && !M.ot) {
    const x = S.f
      .flat()
      .filter(p => !seen.has(p.id) && !out.has(p.id))
      .sort((a, b) => b.ov - a.ov)[0];
    l.push([x, 'X']);
  }
  return l;
}
const man = (M, p, r, s, x, y) => ({ p, r, s, x, y, vx: 0, vy: 0, sh: 0, k: p.id % 997, q: M.st.get(p.id), to: null, fast: 17, seam: -9, from: 0, ft: -9 });
const bench = (M, s) => ({ x: (s === 0 ? -1 : 1) * 18, y: -41 });
function put(M, s, half, cold) {
  const l = unit(M, s, half),
    was = M.on[s],
    b = bench(M, s);
  M.on[s] = l.map(([p, r], i) => {
    const o = was.find(a => a.p === p);
    if (o) {
      o.r = r;
      if (cold) o.sh = 0;
      return o;
    }
    return man(M, p, r, s, cold ? 0 : b.x + i * 2, cold ? 0 : b.y);
  });
  if (M.pk.c && M.pk.s === s && !M.on[s].includes(M.pk.c)) M.pk.c = M.on[s].reduce((a, q) => (dist(q, M.pk) < dist(a, M.pk) ? q : a));
}
const dist = (a, b) => hyp(a.x - b.x, a.y - b.y);

// ---------- draws
/* a faceoff at a dot. why is what stopped it */
export function face(M, x, y, why) {
  const P = M.pk;
  Object.assign(P, { x, y, vx: 0, vy: 0, s: -1, c: null, k: 'dead', w: 2, fl: null });
  M.stop = why;
  M.pas = [];
  M.own = -1;
  M.old = null;
  M.reb = 0;
  for (const s of [0, 1]) {
    const tired = M.on[s].some(a => a.sh > 22) || why === 'goal' || why === 'period' || why === 'start' || why === 'pen' || M.on[s].length !== men(M, s) + (M.g[s].in ? 0 : 1);
    if (!(why === 'icing' && M.iced === s) && tired) put(M, s, why === 'pp' ? 1 : 0, 1);
    line(M, s, x, y);
  }
}
function line(M, s, x, y) {
  const d = dir(M, s),
    ax = x * d,
    sp = { C: [-2, 0], LW: [-3, -15], RW: [-3, 15], LD: [-17, -9], RD: [-17, 9], X: [-5, 21] },
    l = M.on[s];
  /* somebody has to take it, and it's whoever's best at it */
  const t = l.find(a => a.r === 'C') || [...l].sort((a, b) => b.p.fo - a.p.fo)[0];
  for (const a of l) {
    const [dx, dy] = a === t ? sp.C : sp[a.r === 'C' ? 'LW' : a.r];
    a.x = clamp(x + dx * d, -97, 97);
    a.y = clamp(y + dy * d, -40, 40);
    a.vx = a.vy = 0;
  }
  void ax;
}
const DOT = (x, y) => {
  /* the nearest dot to where it died */
  const sx = Math.abs(x) < 12 ? 0 : Math.sign(x);
  return Math.abs(x) > 25 ? [69 * sx, 22 * (Math.sign(y) || 1)] : sx === 0 ? [0, 0] : [20 * sx, 22 * (Math.sign(y) || 1)];
};
function drop(M) {
  const t = [0, 1].map(s => M.on[s].find(a => a.r === 'C') || [...M.on[s]].sort((a, b) => b.p.fo - a.p.fo)[0]),
    w = M.r() < sig((z(t[0].p.fo) - z(t[1].p.fo)) * 0.14 + K.home) ? 0 : 1;
  M.fo[w]++;
  stat(M, t[w].p, 'fow');
  stat(M, t[1 - w].p, 'fol');
  const ds = M.on[w].filter(a => a !== t[w]),
    back = ds.filter(a => a.r === 'LD' || a.r === 'RD'),
    c = M.r() < 0.72 && back.length ? back[Math.floor(M.r() * back.length)] : ds[Math.floor(M.r() * ds.length)] || t[w];
  M.stop = null;
  M.win = { s: w, t: M.t };
  M.own = w;
  M.pas = [t[w].p];
  send(M, t[w], c, 1);
  say(M, 'fo', { s: w, p: t[w].p, q: t[1 - w].p });
}

// ---------- the puck
function gain(M, a, how) {
  const P = M.pk;
  if (M.own !== a.s) {
    /* they only borrowed it */
    const o = M.old;
    M.old = { s: M.own, p: M.pas, t: M.t };
    M.own = a.s;
    M.pas = o && o.s === a.s && M.t - o.t < 2.2 ? o.p : [];
    M.ent = 0;
    M.turn = { s: a.s, t: M.t, x: a.x * dir(M, a.s) };
    M.reb = how === 'reb' ? M.reb : 0;
  }
  Object.assign(P, { s: a.s, c: a, k: 'carry', x: a.x, y: a.y, vx: 0, vy: 0, fl: null, w: how === 'pass' ? 0.25 : 0.4, how });
  if (M.pas.at(-1) !== a.p) M.pas.push(a.p);
  if (M.pas.length > 6) M.pas.shift();
}
function loose(M, x, y, vx, vy, s = -1) {
  Object.assign(M.pk, { x: clamp(x, -99, 99), y: clamp(y, -42, 42), vx, vy, c: null, k: 'loose', fl: null, w: 0, ls: s });
}
/* a pass is on its way, and it gets there or it doesn't */
function send(M, a, b, sure, x) {
  const P = M.pk,
    D = dist(a, b),
    tx = clamp(b.x + b.vx * (D / 75), -98, 98),
    ty = clamp(b.y + b.vy * (D / 75), -41, 41);
  let ok = 0.985 - D * 0.0016 + z(a.p.ply) * 0.012,
    cut = null;
  if (!sure) {
    for (const q of M.on[1 - a.s]) {
      const e = near(a.x, a.y, tx, ty, q.x, q.y);
      if (e.u > 0.08 && e.u < 0.97 && e.d < 7) {
        const h = (1 - e.d / 7) * (0.34 + z(q.p.dfn) * 0.035);
        ok -= h;
        if (!cut || h > cut.h) cut = { q, h, e };
      }
    }
    ok -= (x?.press || 0) * 0.07;
  }
  const good = sure || M.r() < clamp(ok, 0.35, 0.985);
  Object.assign(P, {
    k: 'fly',
    s: a.s,
    c: null,
    x: a.x,
    y: a.y,
    w: 0,
    fl: { a, b, x0: a.x, y0: a.y, x1: good || !cut ? tx : cut.e.x, y1: good || !cut ? ty : cut.e.y, t: 0, T: Math.max(DT, D / 72), ok: good, cut: good ? null : cut?.q }
  });
  return good;
}
const near = (x0, y0, x1, y1, x, y) => {
  const dx = x1 - x0,
    dy = y1 - y0,
    L = dx * dx + dy * dy || 1,
    u = clamp(((x - x0) * dx + (y - y0) * dy) / L, 0, 1),
    X = x0 + dx * u,
    Y = y0 + dy * u;
  return { u, d: hyp(x - X, y - Y), x: X, y: Y };
};
const goalAt = (M, s) => NET * dir(M, s);

// ---------- shooting
function view(M, a) {
  const gx = goalAt(M, a.s),
    d = hyp(gx - a.x, a.y),
    behind = (a.x - gx) * dir(M, a.s) > -1;
  return { d, ang: behind ? 2 : Math.atan2(Math.abs(a.y), Math.abs(gx - a.x)), behind };
}
function press(M, a) {
  let m = 99;
  for (const q of M.on[1 - a.s]) m = Math.min(m, dist(q, a));
  return clamp(1 - (m - 3) / 9, 0, 1);
}
function shoot(M, a, x = {}) {
  const s = a.s,
    o = 1 - s,
    v = view(M, a),
    gx = goalAt(M, s),
    empty = !M.g[o].in,
    pr = press(M, a);
  x.press = pr;
  x.pp = strength(M, s) > 0;
  /* who's in the way? */
  let bp = 0,
    bl = null;
  for (const q of M.on[o]) {
    const e = near(a.x, a.y, gx, 0, q.x, q.y);
    if (e.u > 0.06 && e.u < 0.96 && e.d < 4.5) {
      const h = (1 - e.d / 4.5) * (0.42 + z(q.p.blk) * 0.07) * K.blk;
      bp = 1 - (1 - bp) * (1 - h);
      if (!bl || h > bl.h) bl = { q, h };
    }
  }
  if (v.d < 14) bp *= 0.45;
  if (x.tip) bp *= 0.2;
  M.att[s]++;
  stat(M, a.p, 'att');
  const T = Math.max(DT, v.d / 105);
  if (bl && M.r() < bp) {
    stat(M, bl.q.p, 'blk');
    if (M.r() < K.hurt * 0.5) injure(M, o, bl.q.p, 'blk');
    M.pk.fl = null;
    loose(M, bl.q.x, bl.q.y, (M.r() - 0.5) * 50, (M.r() - 0.5) * 50);
    M.shots.push({ s, x: a.x * dir(M, s), y: a.y * dir(M, s), xg: 0, k: 'blk', p: a.p, t: M.t, per: M.per });
    return say(M, 'blk', { s, p: a.p, q: bl.q.p, x: a.x, y: a.y, gx });
  }
  const front = M.on[s].some(q => q !== a && hyp(gx - q.x, q.y) < 11);
  if (front && v.d > 24) x.screen = 1;
  const xg = empty ? clamp(0.9 - v.d * 0.0045, 0.12, 0.95) : worth(v.d, v.ang, x),
    G = M.g[o].p,
    p = empty ? xg : sig(lgt(xg) + K.lg + z(a.p.fin) * K.fin - z(G.sv) * K.sv + (s === 0 ? K.home : -K.home) * 0.5),
    u = M.r();
  M.xg[s] += xg;
  stat(M, a.p, 'xg', xg);
  const rec = { s, x: a.x * dir(M, s), y: a.y * dir(M, s), xg, k: 'sog', p: a.p, t: M.t, per: M.per, pp: x.pp ? 1 : 0, en: empty ? 1 : 0 };
  M.shots.push(rec);
  if (u < p) {
    rec.k = 'goal';
    M.sog[s]++;
    stat(M, a.p, 'sog');
    if (!empty) M.gs[o].sa++, keeper(M, o).sa++;
    return goal(M, s, a, xg, x, empty);
  }
  const ms = empty ? 0.9 : x.tip ? 0.45 : K.miss + (v.d > 45 ? -0.02 : 0);
  if (M.r() < ms / (1 - p * 0.5)) {
    rec.k = 'miss';
    M.pk.fl = null;
    /* off the glass, and round */
    const side = M.r() < 0.5 ? -1 : 1;
    loose(M, gx + dir(M, s) * 5, side * (8 + M.r() * 25), -dir(M, s) * M.r() * 22, side * 20, s);
    say(M, 'miss', { s, p: a.p, x: a.x, y: a.y, gx, gy: side * (4 + M.r() * 3), xg });
    if (M.r() < K.out) return whistle(M, a.x, a.y, 'out');
    return;
  }
  M.sog[s]++;
  M.gs[o].sa++;
  keeper(M, o).sa++;
  stat(M, a.p, 'sog');
  say(M, 'save', { s, p: a.p, q: G, x: a.x, y: a.y, gx, xg, big: xg > 0.17 });
  const r = M.r(),
    fz = K.frz + (v.d < 15 ? 0.06 : 0) + z(G.sv) * 0.015;
  if (r < fz) return whistle(M, gx, a.y, 'freeze');
  if (r < fz + 0.17) {
    /* it's still there */
    M.reb = M.t;
    return loose(M, gx - dir(M, s) * (4 + M.r() * 9), (M.r() - 0.5) * 20, 0, 0, s);
  }
  const side = Math.sign(a.y) * (M.r() < 0.7 ? 1 : -1) || 1;
  loose(M, gx - dir(M, s) * M.r() * 8, side * 15, dir(M, s) * 8, side * 30, s);
  void T;
}
function goal(M, s, a, xg, x, empty) {
  const o = 1 - s,
    l = [...new Set(M.pas.filter(p => p !== a.p).reverse())].slice(0, 2),
    as = [],
    ppg = strength(M, s) > 0 && !M.ot;
  if (l[0]) as.push(l[0]);
  if (l[1] && as.length && M.r() < 0.98) as.push(l[1]);
  M.sc[s]++;
  stat(M, a.p, 'g');
  for (const p of as) stat(M, p, 'a');
  if (!empty) M.gs[o].ga++, keeper(M, o).ga++;
  if (ppg) {
    M.ppg[s]++;
    stat(M, a.p, 'ppg');
  } else
    for (const k of [0, 1]) for (const q of M.on[k]) stat(M, q.p, 'pm', k === s ? 1 : -1);
  say(M, 'goal', { s, p: a.p, as, xg, x: a.x, y: a.y, gx: goalAt(M, s), sc: [...M.sc], gk: [M.g[0].p.id, M.g[1].p.id], str: empty ? 'en' : ppg ? 'pp' : strength(M, s) < 0 ? 'sh' : '', how: x, on: [0, 1].map(k => M.on[k].map(q => q.p.id)) });
  if (ppg) {
    const k = M.box[o].findIndex(b => !b.even && b.min === 2);
    if (k >= 0) M.box[o].splice(k, 1);
  }
  if (M.per > 3) return over(M);
  /* the bench runs out of patience at about five */
  {
    const k = keeper(M, o);
    if (M.S[o].b && !M.S[o].mine && !M.S[o].swapped && k.ga >= 5 && M.per < 4) (M.S[o].swapped = 1), swapG(M, o);
  }
  M.g[o].in = true;
  M.g[s].in = true;
  face(M, 0, 0, 'goal');
}
function whistle(M, x, y, why) {
  const [a, b] = DOT(x, y);
  say(M, 'stop', { why });
  face(M, a, b, why);
}

// ---------- penalties
const CALL = [
  ['tripping', 24],
  ['hooking', 15],
  ['holding', 14],
  ['interference', 13],
  ['slashing', 11],
  ['high-sticking', 10],
  ['roughing', 9],
  ['cross-checking', 7]
];
function foul(M, a) {
  let r = M.r() * 103,
    k = 0;
  while ((r -= CALL[k][1]) > 0 && k < CALL.length - 1) k++;
  const even = M.r() < 0.14,
    dbl = CALL[k][0] === 'high-sticking' && M.r() < 0.16;
  M.box[a.s].push({ p: a.p, t: dbl ? 240 : 120, min: 2, even, what: CALL[k][0] });
  stat(M, a.p, 'pim', dbl ? 4 : 2);
  stat(M, a.p, 'pen');
  let b = null;
  if (even) {
    b = M.on[1 - a.s][Math.floor(M.r() * M.on[1 - a.s].length)];
    M.box[1 - a.s].push({ p: b.p, t: 120, min: 2, even: 1, what: 'roughing' });
    stat(M, b.p, 'pim', 2);
    stat(M, b.p, 'pen');
  } else if (men(M, a.s) < men(M, 1 - a.s)) M.ppn[1 - a.s]++;
  say(M, 'pen', { s: a.s, p: a.p, what: CALL[k][0], min: dbl ? 4 : 2, q: b?.p });
  M.use[0].pp = M.use[1].pp = M.use[0].pk = M.use[1].pk = undefined;
  const gx = goalAt(M, 1 - a.s);
  face(M, even ? 20 * Math.sign(M.pk.x || 1) : 69 * Math.sign(gx), 22 * (M.r() < 0.5 ? 1 : -1), 'pen');
}

// ---------- where everybody ought to be
/* ax, ay: looking up the ice the way he's going */
function spot(M, a, P, d) {
  const px = P.x * d,
    py = P.y * d,
    mine = P.s === a.s && P.k !== 'loose',
    adv = strength(M, a.s),
    T = M.S[a.s].tac || TAC,
    r = a.r,
    sgn = r === 'LW' || r === 'LD' ? -1 : 1,
    near_ = Math.sign(py || 1);
  if (M.ot) {
    if (mine) return px > 20 ? (r === 'C' ? [70, -py * 0.5] : r === 'LD' ? [44, 0] : [64, -near_ * 20]) : [Math.min(24, px + (r === 'LD' ? -18 : 12)), r === 'C' ? 0 : sgn * 24];
    return [Math.min(px - 9, 40), r === 'C' ? py * 0.4 : sgn * 11];
  }
  if (mine || (P.k === 'loose' && P.ls === a.s)) {
    if (px > 25) {
      if (adv > 0) {
        /* one at the top, two on the walls, one in the middle, one in the goalie's eyes */
        return { LW: [63, -25], RW: [63, 25], C: [70, near_ * -4], RD: [85, near_ * 3], LD: [37, py * 0.2], X: [55, -near_ * 14] }[r];
      }
      if (adv < 0) return [Math.min(40, px - 8), sgn * 18];
      const low = Math.abs(py) > 20 || px > 78;
      if (r === 'LD' || r === 'RD') {
        const ss = near_ === sgn;
        return [ss ? 34 + T.pinch * 2 : 33, ss ? sgn * 25 : sgn * 9];
      }
      if (r === 'X') return [60, -near_ * 18];
      /* whoever's nearest the net goes to it, one comes in behind, and the last one stays high */
      let k = 0;
      const mv = a.p.phy + a.x * d * 0.9;
      for (const q of M.on[a.s]) if (q !== a && q !== P.c && (q.r === 'LW' || q.r === 'C' || q.r === 'RW') && q.p.phy + q.x * d * 0.9 > mv) k++;
      return k <= 0 ? [83, near_ * -3] : k === 1 ? [low ? 68 : 73, -near_ * 11] : [56, -near_ * 15];
    }
    if (px > -25) {
      if (r === 'LD' || r === 'RD') return [px - 18, sgn * 15];
      const on = Math.min(23.5, px + 26);
      return r === 'C' ? [Math.min(23, px + 6), -near_ * 8] : r === 'X' ? [Math.min(23, px + 10), near_ * 10] : [on, sgn * 29];
    }
    if (r === 'LD' || r === 'RD') return near_ === sgn ? [px - 6, sgn * 24] : [-82, -near_ * 10];
    return r === 'C' ? [clamp(px + 18, -62, -28), -near_ * 9] : r === 'X' ? [-20, 0] : near_ === sgn ? [-44, sgn * 37] : [-28, sgn * 20];
  }
  /* they've got it */
  if (px < -25) {
    if (adv < 0) {
      /* a box, leaning the way the puck is */
      const n = M.on[a.s].length,
        f = r === 'LW' || r === 'RW' || r === 'C';
      if (n < 4) return f ? [-58, py * 0.3] : [-76, sgn * 8 + py * 0.15];
      return f ? [-57 + (near_ === sgn ? 4 : -4), sgn * 11 + py * 0.24] : [-77 + (near_ === sgn ? 4 : 0), sgn * 8 + py * 0.2];
    }
    if (r === 'LD' || r === 'RD') {
      const ss = near_ === sgn;
      return ss && Math.abs(py) > 14 && px < -58 ? [px * 0.55 - 38, py * 0.66] : [-82, sgn * 5 + py * 0.1];
    }
    if (r === 'C' || r === 'X') return [clamp(px * 0.45 - 36, -80, -56), py * 0.42];
    return near_ === sgn ? [clamp(px * 0.4 - 30, -66, -42), sgn * 16 + py * 0.25] : [-62, sgn * 8];
  }
  if (px < 25) {
    if (r === 'LD' || r === 'RD') return [Math.max(-70, px - [25, 24, 10][T.pinch] - (adv < 0 ? 6 : 0)), sgn * 11 + py * 0.25];
    const back = T.fore === 0 ? 12 : 5;
    return r === 'C' || r === 'X' ? [px - back - 4, py * 0.5] : [px - back + (near_ === sgn ? 2 : -6), sgn * 20 + py * 0.15];
  }
  /* and it's in their end, so go and get it */
  if (adv < 0) return r === 'LD' || r === 'RD' ? [-12, sgn * 13] : [22, sgn * 9 + py * 0.3];
  if (r === 'LD' || r === 'RD') return [near_ === sgn ? 14 + T.pinch * 9 : 8 + T.pinch * 2, sgn * 18];
  const ch = [0.35, 0.72, 1][T.fore] ?? 0.7;
  if (r === 'C') return [30 + ch * 18, py * 0.25];
  return near_ === sgn ? [36 + ch * 28, sgn * 31] : [28 + ch * 16, sgn * 12];
}

// ---------- four times a second
export function step(M) {
  if (M.done) return;
  const P = M.pk;
  if (M.so) return tryShootout(M);
  if (P.k === 'dead') {
    P.w -= DT;
    if (P.w <= 0) drop(M);
    return;
  }
  M.t += DT;
  /* the box */
  for (const s of [0, 1])
    for (let i = M.box[s].length - 1; i >= 0; i--) {
      const b = M.box[s][i];
      /* only two can be serving at once */
      if (!b.even && M.box[s].filter((q, j) => !q.even && j < i).length >= 2) continue;
      b.t -= DT;
      if (b.t <= 0) {
        M.box[s].splice(i, 1);
        if (!b.even) {
          say(M, 'back', { s, p: b.p });
          M.use[0].pp = M.use[1].pp = undefined;
          const bx = bench(M, s);
          if (M.on[s].length < men(M, s) + (M.g[s].in ? 0 : 1) && !M.ot) M.on[s].push(man(M, b.p, missing(M, s, b.p), s, bx.x * 0.3, 41));
        }
      }
    }
  for (const s of [0, 1]) {
    for (const a of M.on[s]) {
      a.sh += DT;
      a.q.toi += DT;
    }
    const U = M.use[s];
    U.f[U.cf] += DT;
    U.d[U.cd] += DT;
    if (M.g[s].in) keeper(M, s).toi += DT;
  }
  if (P.s >= 0) M.poss[P.s] += DT;
  if (P.c && !M.on[P.s].includes(P.c)) loose(M, P.x, P.y, 0, 0, P.s);
  move(M);
  if (P.k === 'carry') carry(M);
  else if (P.k === 'fly') fly(M);
  else if (P.k === 'loose') chase(M);
  if (M.done || P.k === 'dead') return end(M);
  changes(M);
  pull(M);
  end(M);
}
const missing = (M, s, p) => ROLE.find(r => !M.on[s].some(a => a.r === r) && (p.pos === 'D') === (r === 'LD' || r === 'RD')) || ROLE.find(r => !M.on[s].some(a => a.r === r)) || 'C';
function move(M) {
  const P = M.pk;
  let hot = [null, null];
  /* the nearest man goes to the puck. Everybody else has a job */
  for (const s of [0, 1]) {
    if (P.k === 'carry' && P.s === s) continue;
    if (P.k === 'fly' && P.s === s) {
      hot[s] = P.fl.b;
      continue;
    }
    let m = 1e9;
    const d = dir(M, s),
      px = P.x * d;
    for (const a of M.on[s]) {
      const back = a.r === 'LD' || a.r === 'RD';
      let q = dist(a, P);
      if (back && px > 20 && P.k !== 'loose') q += 40;
      if (!back && px < -62 && P.k !== 'loose' && a.r !== 'C') q += 14;
      if (q < m) {
        m = q;
        hot[s] = a;
      }
    }
    /* four men don't go chasing into corners */
    if (strength(M, s) < 0 && P.k !== 'loose' && m > 15) hot[s] = null;
    if ((M.S[s].tac || TAC).fore === 0 && px > 45 && P.k !== 'loose' && M.r() < 0.7) hot[s] = null;
  }
  for (const s of [0, 1]) {
    const d = dir(M, s);
    for (const a of M.on[s]) {
      let tx,
        ty,
        v = 19;
      if (P.c === a) {
        [tx, ty] = a.to || [a.x, a.y];
        v = a.fast || 17;
      } else if (hot[s] === a) {
        const ld = P.k === 'carry' ? 0.3 : 0.45,
          c = P.c || P;
        tx = P.x + (c.vx || 0) * ld;
        ty = P.y + (c.vy || 0) * ld;
        /* goal side of him, not through him */
        if (P.k === 'carry') tx -= d * 3;
        v = 25;
      } else {
        [tx, ty] = spot(M, a, P, d);
        tx *= d;
        ty *= d;
        v = (tx - a.x) * d < -12 ? 25 : hyp(tx - a.x, ty - a.y) > 30 ? 23 : 17;
        /* a second man always seems to be drawn to it */
        tx += Math.sin(M.t * 0.9 + a.k) * 3;
        ty += Math.cos(M.t * 0.7 + a.k * 1.7) * 3;
      }
      v *= 1 - clamp((a.sh - 45) / 200, 0, 0.16);
      const dx = tx - a.x,
        dy = ty - a.y,
        D = hyp(dx, dy) || 1,
        w = Math.min(v, D * 2.4),
        wx = (dx / D) * w,
        wy = (dy / D) * w,
        ex = wx - a.vx,
        ey = wy - a.vy,
        E = hyp(ex, ey) || 1,
        m = Math.min(E, 30 * DT);
      a.vx += (ex / E) * m;
      a.vy += (ey / E) * m;
      a.x = clamp(a.x + a.vx * DT, -98.5, 98.5);
      a.y = clamp(a.y + a.vy * DT, -41, 41);
    }
    const g = M.g[s],
      gx = -NET * d;
    if (g.in) {
      const an = Math.atan2(P.y, (P.x - gx) * d);
      g.x += (gx + d * Math.cos(an) * 4 - g.x) * 0.5;
      g.y += (clamp(Math.sin(an) * 3.2, -3.2, 3.2) - g.y) * 0.5;
    } else {
      g.x = bench(M, s).x;
      g.y = -46;
    }
  }
  if (P.c) {
    P.x = P.c.x + Math.sign(dir(M, P.s)) * 2;
    P.y = P.c.y;
  }
}
function fly(M) {
  const P = M.pk,
    f = P.fl;
  f.t += DT;
  const u = Math.min(1, f.t / f.T);
  P.x = f.x0 + (f.x1 - f.x0) * u;
  P.y = f.y0 + (f.y1 - f.y0) * u;
  if (u < 1) return;
  if (f.ok) {
    if (!M.on[f.b.s].includes(f.b)) return loose(M, P.x, P.y, 0, 0, P.s);
    /* across the middle, and the goalie's still looking at the other fellow */
    const d = dir(M, f.b.s),
      seam = f.y0 * f.y1 < 0 && Math.abs(f.y0 - f.y1) > 18 && f.x1 * d > 50 && f.x0 * d > 45;
    f.b.x += (P.x - f.b.x) * 0.5;
    f.b.y += (P.y - f.b.y) * 0.5;
    gain(M, f.b, 'pass');
    f.b.seam = seam ? M.t : -9;
    f.b.from = z(f.a.p.ply);
    f.b.ft = M.t;
    return;
  }
  if (f.cut && M.on[f.cut.s].includes(f.cut) && M.r() < 0.7) {
    /* the man with the clipboard sees about one in four */
    if (M.r() < 0.27) stat(M, f.a.p, 'gv');
    return gain(M, f.cut, 'cut');
  }
  loose(M, P.x, P.y, (M.r() - 0.5) * 24, (M.r() - 0.5) * 24, P.s);
}
function chase(M) {
  const P = M.pk;
  P.x += P.vx * DT;
  P.y += P.vy * DT;
  P.vx *= 0.8;
  P.vy *= 0.8;
  if (Math.abs(P.y) > 41) {
    P.y = 41 * Math.sign(P.y);
    P.vy *= -0.3;
  }
  if (Math.abs(P.x) > 98) {
    P.x = 98 * Math.sign(P.x);
    P.vx *= -0.3;
  }
  const c = [null, null],
    D = [99, 99];
  for (const s of [0, 1])
    for (const a of M.on[s]) {
      const q = dist(a, P);
      if (q < D[s]) {
        D[s] = q;
        c[s] = a;
      }
    }
  /* the goalie falls on it if he can */
  for (const s of [0, 1]) if (M.g[s].in && Math.abs(P.x - goalAt(M, 1 - s)) < 9 && Math.abs(P.y) < 7 && M.r() < K.gfz) return whistle(M, P.x, P.y || 1, 'freeze');
  const w = D[0] < 4.5 && D[1] < 4.5 ? 2 : D[0] < 4.5 ? 0 : D[1] < 4.5 ? 1 : -1;
  if (w < 0) return;
  if (w === 2) {
    /* two of them in a corner, and one stick */
    if (M.r() > 0.3) return;
    hitMaybe(M, M.r() < 0.5 ? c[0] : c[1], null, 0.3);
    const s = M.r() < sig((z(c[0].p.phy) + z(c[0].p.dfn) - z(c[1].p.phy) - z(c[1].p.dfn)) * 0.14 + K.home) ? 0 : 1;
    return take(M, c[s]);
  }
  take(M, c[w]);
}
function take(M, a) {
  const d = dir(M, a.s),
    fresh = M.reb && M.t - M.reb < 2.5,
    v = view(M, a);
  gain(M, a, fresh ? 'reb' : 'loose');
  if (fresh && v.d < 20 && !v.behind && a.x * d > 0 && M.r() < K.nf) {
    M.reb = 0;
    return shoot(M, a, { reb: 1 });
  }
}
function hitMaybe(M, a, b, p) {
  if (M.r() < p * K.hit * [0.7, 1, 1.35][tc(M, a.s).body] * Math.exp(z(a.p.phy) * 0.45 - 0.1)) {
    stat(M, a.p, 'hit');
    M.hit[a.s]++;
    say(M, 'hit', { s: a.s, p: a.p, q: b?.p, x: a.x, y: a.y });
    /* and he who hits gets hit */
    if (M.r() < K.hurt) b && M.r() < 0.75 ? injure(M, b.s, b.p, 'hit') : injure(M, a.s, a.p, 'hit');
    return true;
  }
}
/* he's got it. What's he going to do? */
function carry(M) {
  const P = M.pk,
    a = P.c,
    s = a.s,
    o = 1 - s,
    d = dir(M, s),
    ax = a.x * d,
    ay = a.y * d,
    T = M.S[s].tac || TAC,
    adv = strength(M, s),
    pr = press(M, a),
    lead = M.sc[s] - M.sc[o];
  P.w -= DT;
  const r = k => M.r() < k * DT;
  /* somebody's on him */
  let q = null,
    qd = 99;
  for (const b of M.on[o]) {
    const e = dist(a, b);
    if (e < qd) {
      qd = e;
      q = b;
    }
  }
  if (q && qd < 7) {
    const along = Math.abs(a.y) > 33 || Math.abs(a.x) > 92;
    if (r(0.23 * K.pen * Math.exp(-z(q.p.dis) * 0.3) * (along ? 1 : 0.8) * 0.28 * [0.88, 1, 1.15][tc(M, o).body])) return foul(M, q);
    if (r(along ? 0.62 : 0.2) && hitMaybe(M, q, a, 0.5) && M.r() < [0.4, 0.45, 0.52][tc(M, o).body]) return loose(M, a.x, a.y, a.vx * 0.4, a.vy * 0.4, s);
    if (r(0.3 * K.take * Math.exp((z(q.p.dfn) - z(a.p.ply) * 0.6 - z(a.p.gen) * 0.3) * 0.17) * (ax > 25 ? 0.95 : 0.8) * (ax < -25 && !adv ? [0.5, 1, 2.4][tc(M, o).fore] : 1))) {
      if (M.r() < 0.45) {
        if (M.r() < 0.4) stat(M, q.p, 'tk');
        return gain(M, q, 'take');
      }
      return loose(M, a.x, a.y, (M.r() - 0.5) * 20, (M.r() - 0.5) * 20, s);
    }
  }
  const empty = !M.g[o].in;
  if (empty && ax > -25 && r(ax > 25 ? 0.6 : 0.05)) return shoot(M, a, {});
  if (empty && ax < -25 && r(0.015)) return shoot(M, a, {});
  if (ax <= -25) {
    /* our end. Get it out */
    a.to = [(ax + 20) * d, clamp(ay + Math.sign(ay || 1) * (pr > 0.5 ? 6 : -3), -37, 37) * d];
    a.fast = 17 + (pr < 0.2 ? 4 : 0);
    if (P.w > 0) return;
    if (adv < 0 && r(2.4)) return dump(M, a, 1);
    if (pr > 0.55 && r(0.42)) return dump(M, a, 1);
    if (r(0.55 + pr * 1.1)) return pass(M, a, 'out');
    return;
  }
  if (ax <= 25) {
    /* the middle. Over the line with it, or get it in deep */
    a.to = [(ax + 26) * d, clamp(ay * 1.04, -36, 36) * d];
    a.fast = 23;
    if (ax > 17) {
      const wall = M.on[o].filter(b => (b.x * d > ax - 3 && Math.abs(b.y - a.y) < 15 && dist(a, b) < 22)).length;
      if (r(wall * 0.62 * (adv < 0 ? 2 : adv > 0 ? 0.45 : [1.05, 1, 0.72][T.pace]) + (T.pace === 0 && !adv ? 0.04 : 0) + (a.sh > 40 ? 0.9 : 0))) return dump(M, a, 0);
      /* try to walk through two of them and sometimes you don't */
      if (T.pace === 2 && !adv && q && r(wall * 0.12)) return gain(M, q, 'take');
      if (r(0.05)) {
        say(M, 'stop', { why: 'offside' });
        return face(M, 20 * d, 22 * Math.sign(a.y || 1), 'offside');
      }
    }
    if (P.w > 0) return;
    if (r(0.28 + pr * 0.75)) return pass(M, a, 'mid');
    return;
  }
  /* their end */
  if (!M.ent) {
    M.ent = M.t;
    M.rush = M.turn && M.t - M.turn.t < 7;
  }
  const v = view(M, a),
    rush = M.rush && M.t - M.ent < 3,
    seam = M.t - (a.seam ?? -9) < 1.1,
    x = { press: pr, seam, rush, pp: adv > 0, from: M.t - (a.ft ?? -9) < 2 ? a.from : 0 },
    w = worth(v.d, v.ang, x);
  /* carry it somewhere better, if there is somewhere */
  const deep = ax > 72;
  a.to = rush ? [84 * d, ay * 0.35 * d] : adv > 0 ? [(ax + Math.sin(M.t * 0.6) * 7) * d, a.y + Math.cos(M.t * 0.5) * 7] : deep ? [(Math.abs(ay) > 26 ? 72 : 94) * d, (Math.abs(ay) > 26 ? ay * 0.6 : Math.sign(ay || 1) * 32) * d] : [(ax + 9 * (pr < 0.45 ? 1 : 0.3)) * d, ay * (pr < 0.45 ? 0.72 : 1.05) * d];
  a.fast = rush ? 23 : 14;
  if (!v.behind) {
    /* how long he'll wait depends on how good it is, and on him */
    const like = (0.14 * [0.35, 1, 1.8][T.shoot] + w * 5.1 * [1.12, 1, 0.81][T.shoot] + (seam ? 1.4 : 0)) * K.sh * Math.exp(z(a.p.gen) * K.gen) * (M.ot ? 1.6 : 1) * (v.d > 62 ? 0.25 : 1) * push(M, lead) * (adv < 0 ? 0.6 : 1) * (adv > 0 ? 0.72 : 1);
    if (r(like)) {
      /* from the point with a man in front, there's always a chance it hits something on the way */
      const t = v.d > 32 && M.on[s].find(b => b !== a && hyp(goalAt(M, s) - b.x, b.y) < 13);
      if (t && M.r() < 0.27) {
        M.pas.push(t.p);
        M.pas = M.pas.filter((p, i, l) => l.lastIndexOf(p) === i);
        return shoot(M, t, { tip: 1 });
      }
      return shoot(M, a, x);
    }
  }
  if (P.w > 0) return;
  if (r(0.5 + pr * 0.75 + (adv > 0 ? 0.45 : 0))) return pass(M, a, 'zone');
}
/* behind, and they come at you. In front, and you start admiring it */
const push = (M, lead) => (lead === 0 ? 1 : 1 - Math.sign(lead) * Math.min(3, Math.abs(lead)) * (M.per > 2 ? K.back * 1.6 : K.back));
function pass(M, a, k) {
  const s = a.s,
    d = dir(M, s),
    pr = press(M, a);
  let b = null,
    bv = -1e9;
  for (const q of M.on[s]) {
    if (q === a) continue;
    const D = dist(a, q),
      up = (q.x - a.x) * d;
    if (D < 8 || D > 95) continue;
    let lane = 1,
      op = 99;
    for (const e of M.on[1 - s]) {
      const n = near(a.x, a.y, q.x, q.y, e.x, e.y);
      if (n.u > 0.08 && n.u < 0.95 && n.d < 7) lane -= (1 - n.d / 7) * 0.5;
      op = Math.min(op, dist(e, q));
    }
    const vq = view(M, q),
      w = k === 'zone' && !vq.behind ? worth(vq.d, vq.ang, {}) * 9 : 0;
    /* he can't see everything, and the good ones see more */
    const v = lane * 1.5 + clamp(op / 20, 0, 1) * 0.9 + (k === 'zone' ? w * (0.85 + z(a.p.ply) * 0.14) : clamp(up / 45, -1, 1.1)) - D * 0.007 + (k === 'out' ? 0.1 : K.see) * (z(q.p.gen) * 0.6 + z(q.p.ply) * 0.4) + M.r() * (1.1 - z(a.p.ply) * 0.12);
    if (k === 'mid' && q.x * d > 25) continue;
    if (v > bv) {
      bv = v;
      b = q;
    }
  }
  if (!b) return;
  /* two lines up, and nobody there */
  send(M, a, b, 0, { press: pr });
}
function dump(M, a, clear) {
  const s = a.s,
    d = dir(M, s),
    side = Math.sign(a.y || M.r() - 0.5);
  if (clear) {
    if (M.r() < 0.04) return whistle(M, a.x, a.y, 'out');
    const far = M.r();
    if (far < (strength(M, s) < 0 ? 0.62 : 0.3)) {
      const nobody = strength(M, s) >= 0 && M.r() < 0.3;
      if (nobody) {
        M.iced = s;
        say(M, 'stop', { why: 'icing', s });
        return face(M, -69 * d, 22 * side, 'icing');
      }
      return loose(M, a.x, a.y, d * 150, side * 10, s);
    }
    return loose(M, a.x, a.y, d * (34 + M.r() * 48), side * 20, s);
  }
  say(M, 'dump', { s, p: a.p });
  loose(M, a.x, a.y, d * (66 + M.r() * 22), (M.r() < 0.5 ? 1 : -1) * 46, s);
  M.dmp = s;
}
/* over the boards */
function changes(M) {
  const P = M.pk;
  for (const s of [0, 1]) {
    const l = M.on[s],
      d = dir(M, s),
      px = P.x * d,
      safe = (P.s === s && px > -20 && px < 60 && P.k !== 'loose') || (P.k === 'loose' && P.ls === s && px > 30) || (P.s !== s && px > 55);
    const fs = l.filter(a => a.r === 'LW' || a.r === 'C' || a.r === 'RW'),
      bs = l.filter(a => a.r === 'LD' || a.r === 'RD'),
      old = q => q.reduce((m, a) => Math.max(m, a.sh), 0),
      adv = strength(M, s);
    if (M.ot || adv) {
      const lim = M.ot ? 38 : adv > 0 ? 58 : 40;
      if (old(l) > lim && safe && M.r() < 0.3) put(M, s, 1);
      else if (old(l) > lim * 2 && M.r() < 0.05) put(M, s, 1);
      continue;
    }
    const F = [38, 41, 46][tc(M, s).ride];
    if ((old(fs) > F && safe && M.r() < 0.22) || (old(fs) > 85 && M.r() < 0.08) || l.length !== 5 + (M.g[s].in ? 0 : 1)) put(M, s, 'f');
    else if ((old(bs) > 43 && safe && px > 0 && M.r() < 0.22) || (old(bs) > 90 && M.r() < 0.08)) put(M, s, 'd');
  }
}
function pull(M) {
  if (M.per !== 3) return;
  for (const s of [0, 1]) {
    const d = M.sc[s] - M.sc[1 - s],
      left = M.len - M.t,
      G = M.g[s];
    if (G.in && d < 0 && left < (d === -1 ? [55, 95, 165] : d === -2 ? [60, 110, 230] : d === -3 ? [0, 0, 260] : [0, 0, 0])[tc(M, s).pull] && M.pk.s === s && M.pk.x * dir(M, s) > 0) {
      G.in = false;
      say(M, 'pull', { s, p: G.p });
      put(M, s, 0);
    } else if (!G.in && d >= 0) G.in = true;
  }
}
function end(M) {
  if (M.t < M.len || M.done) return;
  if (M.per < 3) {
    M.per++;
    M.t = 0;
    say(M, 'per', { n: M.per });
    return face(M, 0, 0, 'period');
  }
  if (M.sc[0] !== M.sc[1]) return over(M);
  if (M.per === 3) {
    M.per = 4;
    M.t = 0;
    M.g[0].in = M.g[1].in = true;
    if (M.o.cup) {
      say(M, 'per', { n: 4 });
      return face(M, 0, 0, 'period');
    }
    M.ot = true;
    M.len = 300;
    say(M, 'ot', {});
    return face(M, 0, 0, 'period');
  }
  if (M.o.cup) {
    M.per++;
    M.t = 0;
    say(M, 'per', { n: M.per });
    return face(M, 0, 0, 'period');
  }
  M.so = { n: 0, s: [0, 0], k: [0, 0], w: 2, l: [] };
  M.ot = false;
  say(M, 'so', {});
}
function tryShootout(M) {
  const O = M.so;
  O.w -= DT;
  if (O.w > 0) return;
  O.w = 4;
  const s = O.n % 2 === 0 ? 1 : 0,
    l = M.S[s].f.flat().sort((a, b) => b.fin + b.gen * 0.6 - a.fin - a.gen * 0.6),
    p = l[O.k[s] % l.length],
    G = M.S[1 - s].g,
    ok = M.r() < sig(lgt(0.28) + z(p.fin) * 0.16 - z(G.sv) * 0.12);
  O.n++;
  O.k[s]++;
  if (ok) O.s[s]++;
  O.l.push({ s, p, ok });
  say(M, 'sot', { s, p, q: G, ok, sc: [...O.s] });
  const a = O.s[0],
    b = O.s[1],
    [ka, kb] = O.k;
  const done = ka <= 3 && kb <= 3 ? (a > b + Math.max(0, 3 - kb) || b > a + Math.max(0, 3 - ka)) || (ka === 3 && kb === 3 && a !== b) : ka === kb && a !== b;
  if (done) {
    M.sc[a > b ? 0 : 1]++;
    over(M);
  }
}
function over(M) {
  M.done = true;
  M.pk.k = 'dead';
  M.end = M.so ? 'SO' : M.per > 3 ? 'OT' : 'REG';
  say(M, 'end', { sc: [...M.sc], how: M.end });
}
export function finish(M) {
  let n = 0;
  while (!M.done && n++ < 120000) step(M);
  return M;
}
