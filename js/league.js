// Thirty-two clubs and everybody on them
import { TAC } from './rink.js';
export const L = { t: new Map(), p: new Map() };
export function load(j) {
  L.date = j.date;
  for (const r of j.players) {
    const p = Object.fromEntries(j.keys.map((k, i) => [k, r[i]]));
    p.last = p.name.split(' ').slice(1).join(' ') || p.name;
    L.p.set(p.id, p);
  }
  for (const t of j.teams) L.t.set(t.id, { ...t, f: t.f.map(l => l.map(i => L.p.get(i))), d: t.d.map(l => l.map(i => L.p.get(i))), g: t.g.map(i => L.p.get(i)) });
  L.original=[...L.p.values()]; L.office=j.office; return L;
}
/* who goes out when somebody's in the box */
export function special(T) {
  const F = T.f.flat(),
    D = T.d.flat(),
    by = (l, f) => [...l].sort((a, b) => f(b) - f(a)),
    at = by(F, p => p.gen * 0.4 + p.ply * 0.4 + p.fin * 0.25 + p.tpg * 1.5),
    pt = by(D, p => p.ply * 0.6 + p.gen * 0.4 + p.tpg),
    pp = [at.slice(0, 4), at.slice(4, 8)].map((l, k) => {
      /* the biggest goes and stands in front */
      const nf = by(l, p => p.phy * 0.5 + p.gen * 0.5 - p.ply * 0.6)[0],
        r = l.filter(p => p !== nf),
        c = by(r, p => p.fo)[0],
        w = by(r.filter(p => p !== c), p => (p.hand === 'R' ? 1 : 0));
      return [w[0], c, w[1], pt[k], nf];
    }),
    kf = by(F, p => p.dfn + p.fo * 0.15 - at.slice(0, 3).includes(p) * 12),
    kd = by(D, p => p.dfn * 0.8 + p.blk * 0.4);
  return { pp, pk: [[kf[0], kf[1], kd[0], kd[1]], [kf[2], kf[3], kd[2], kd[3]]] };
}
export const side = (T, o = {}) => ({ id: T.id, f: T.f, d: T.d, g: o.g || T.g[0], ...special(T), tac: { ...TAC, ...T.tac, ...o.tac } });
