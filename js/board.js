// The coach's board. Os are yours, Xs are theirs, and the ink's the sort coaches use: a wavy line for a man carrying it, dashes for a pass and two
// lines for a shot.
import { NET, hyp, clamp } from './rink.js';
const INK = '#16181b',
  RED = '#c4202c',
  BLUE = '#1f4fa8';
export function board(cv, o) {
  const g = cv.getContext('2d'),
    B = { ink: [], note: null, full: false, cam: 0, o };
  let W = 0,
    H = 0,
    up = true,
    k = 1,
    dpr = 1,
    ice = null;
  /* rink to board. Upright, we attack up the page */
  const X = (x, y) => (up ? W / 2 + y * k * B.flip : W / 2 + x * k * B.flip),
    Y = (x, y) => (up ? H / 2 - (x * B.flip - B.cam) * k : H / 2 + y * k * B.flip);
  B.flip = 1;
  B.size = () => {
    const r = cv.getBoundingClientRect();
    dpr = Math.min(3, devicePixelRatio || 1);
    W = r.width;
    H = r.height;
    cv.width = W * dpr;
    cv.height = H * dpr;
    up = H > W * 0.75;
    k = up ? (B.full ? Math.min(H / 206, W / 88) : Math.min(W / 88, H / 104)) : Math.min(W / 206, H / 88);
    ice = null;
  };
  const wob = (n, a) => Math.sin(n * 12.9898) * a;
  const path = (...p) => {
    g.beginPath();
    p.forEach(([x, y], i) => (i ? g.lineTo(X(x, y), Y(x, y)) : g.moveTo(X(x, y), Y(x, y))));
    g.stroke();
  };
  function sheet() {
    g.lineCap = g.lineJoin = 'round';
    /* boards */
    g.strokeStyle = INK;
    g.lineWidth = Math.max(2, k * 0.55);
    g.beginPath();
    const R = 28,
      pt = (x, y) => [X(x, y), Y(x, y)];
    g.moveTo(...pt(-100 + R, -42.5));
    for (const [cx, cy, a] of [[100 - R, -42.5 + R, -90], [100 - R, 42.5 - R, 0], [-100 + R, 42.5 - R, 90], [-100 + R, -42.5 + R, 180]]) for (let i = 0; i <= 9; i++) { const t = ((a + i * 10) * Math.PI) / 180; g.lineTo(...pt(cx + Math.cos(t) * R, cy + Math.sin(t) * R)); }
    g.closePath();
    g.stroke();
    g.globalAlpha = 0.78;
    g.strokeStyle = RED;
    g.lineWidth = Math.max(2, k * 0.9);
    path([0, -42.3], [0, 42.3]);
    g.strokeStyle = BLUE;
    for (const x of [-25, 25]) path([x, -42.3], [x, 42.3]);
    g.strokeStyle = RED;
    g.lineWidth = Math.max(1, k * 0.28);
    for (const x of [-NET, NET]) path([x, -37], [x, 37]);
    const ring = (x, y, r, f) => {
      g.beginPath();
      g.arc(X(x, y), Y(x, y), r * k, 0, 7);
      f ? g.fill() : g.stroke();
    };
    g.fillStyle = RED;
    for (const x of [-69, 69]) for (const y of [-22, 22]) ring(x, y, 15), ring(x, y, 0.9, 1);
    for (const x of [-20, 20]) for (const y of [-22, 22]) ring(x, y, 0.9, 1);
    g.strokeStyle = BLUE;
    ring(0, 0, 15);
    /* creases and nets */
    for (const s of [-1, 1]) {
      g.beginPath();
      for (let i = 0; i <= 12; i++) {
        const t = (i / 12 - 0.5) * Math.PI,
          x = s * (NET - Math.cos(t) * 6),
          y = Math.sin(t) * 6;
        i ? g.lineTo(X(x, y), Y(x, y)) : g.moveTo(X(x, y), Y(x, y));
      }
      g.strokeStyle = BLUE;
      g.stroke();
      g.strokeStyle = RED;
      path([s * NET, -3], [s * (NET + 3.6), -2.4], [s * (NET + 3.6), 2.4], [s * NET, 3]);
    }
    g.globalAlpha = 1;
  }
  const arrow = (x0, y0, x1, y1, z) => {
    const a = Math.atan2(y1 - y0, x1 - x0);
    g.beginPath();
    g.moveTo(x1 - Math.cos(a - 0.5) * z, y1 - Math.sin(a - 0.5) * z);
    g.lineTo(x1, y1);
    g.lineTo(x1 - Math.cos(a + 0.5) * z, y1 - Math.sin(a + 0.5) * z);
    g.stroke();
  };
  function line(l, al) {
    g.globalAlpha = al;
    g.strokeStyle = l.c;
    g.lineWidth = 2.4;
    const q = l.p.map(([x, y]) => [X(x, y), Y(x, y)]),
      a = q[0],
      b = q.at(-1);
    if (l.k === 'pass') {
      g.setLineDash([7, 7]);
      g.beginPath();
      g.moveTo(...a);
      g.lineTo(...b);
      g.stroke();
      g.setLineDash([]);
      arrow(...a, ...b, 9);
    } else if (l.k === 'shot') {
      const D = hyp(b[0] - a[0], b[1] - a[1]) || 1,
        nx = (-(b[1] - a[1]) / D) * 2.6,
        ny = ((b[0] - a[0]) / D) * 2.6;
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(a[0] + nx * s, a[1] + ny * s);
        g.lineTo(b[0] + nx * s, b[1] + ny * s);
        g.stroke();
      }
      g.lineWidth = 3;
      arrow(...a, ...b, 13);
    } else {
      /* wavy */
      g.beginPath();
      let n = 0;
      for (let i = 1; i < q.length; i++) {
        const [x0, y0] = q[i - 1],
          [x1, y1] = q[i],
          D = hyp(x1 - x0, y1 - y0) || 1,
          m = Math.max(1, Math.round(D / 3));
        if (i === 1) g.moveTo(x0, y0);
        for (let j = 1; j <= m; j++) {
          n += D / m;
          const w = Math.sin(n / 3.4) * 2.8,
            u = j / m;
          g.lineTo(x0 + (x1 - x0) * u - ((y1 - y0) / D) * w, y0 + (y1 - y0) * u + ((x1 - x0) / D) * w);
        }
      }
      g.stroke();
    }
    g.globalAlpha = 1;
  }
  const mark = (a, x, y, mine, c, has) => {
    const r = clamp(k * 2.9, 8.5, 15),
      t = wob(a.p.id % 97, 0.16);
    g.save();
    g.translate(X(x, y), Y(x, y));
    g.strokeStyle = g.fillStyle = c;
    g.lineWidth = has ? 3.6 : 2.7;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (mine) {
      g.fillStyle = '#fbfcfc';
      g.beginPath();
      g.ellipse(0, 0, r * 1.04, r, t, 0.25, 6.45);
      g.fill();
      g.stroke();
      g.fillStyle = c;
      g.font = `700 ${r * 1.15}px 'Barlow Condensed', sans-serif`;
      g.fillText(a.p.num || '', 0, 1);
    } else {
      const q = r * 0.72;
      g.rotate(t);
      g.beginPath();
      g.moveTo(-q, -q);
      g.lineTo(q, q);
      g.moveTo(q * 1.05, -q * 0.95);
      g.lineTo(-q * 0.95, q);
      g.stroke();
      g.rotate(-t);
      g.font = `700 ${Math.max(11, r * 0.86)}px 'Barlow Condensed', sans-serif`;
      g.fillText(a.p.num || '', r * 1.25, r * 0.8);
    }
    g.restore();
  };
  /* f: how far between one moment and the next */
  B.draw = (M, was, f, me, col, now) => {
    const at = a => {
        const q = was?.get(a);
        return q && hyp(a.x - q[0], a.y - q[1]) < 14 ? [q[0] + (a.x - q[0]) * f, q[1] + (a.y - q[1]) * f] : [a.x, a.y];
      },
      pk = at(M.pk);
    if (up && !B.full) {
      const want = clamp(pk[0] * B.flip, -103 + H / k / 2, 103 - H / k / 2);
      B.cam += (want - B.cam) * B.ease;
    } else B.cam = 0;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = '#fbfcfc';
    g.fillRect(0, 0, W, H);
    /* it's never been wiped properly */
    g.strokeStyle = 'rgba(60,80,110,.035)';
    g.lineWidth = 26;
    for (let i = 0; i < 5; i++) {
      g.beginPath();
      g.moveTo(-20, H * (0.1 + i * 0.21));
      g.quadraticCurveTo(W / 2, H * (0.02 + i * 0.25), W + 20, H * (0.14 + i * 0.2));
      g.stroke();
    }
    sheet();
    B.ink = B.ink.filter(l => now - l.t < l.life);
    for (const l of B.ink) line(l, clamp(1.15 - (now - l.t) / l.life, 0, 1) * 0.85);
    for (const s of [1 - me, me]) {
      const G = M.g[s];
      if (G.in) {
        const [x, y] = at(G),
          r = clamp(k * 2.9, 9, 15);
        g.fillStyle = col[s];
        g.font = `${r * 1.7}px 'Permanent Marker', cursive`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('G', X(x, y), Y(x, y));
      }
      for (const a of M.on[s]) {
        const [x, y] = at(a);
        mark(a, x, y, s === me, col[s], M.pk.c === a);
      }
    }
    /* his name, if he's got it */
    const c = M.pk.c;
    if (c && o.names()) {
      const [x, y] = at(c);
      g.font = "16px 'Permanent Marker', cursive";
      g.fillStyle = col[c.s];
      const w = g.measureText(c.p.last).width / 2 + 4;
      g.textAlign = 'center';
      g.fillText(c.p.last, clamp(X(x, y), w, W - w), Y(x, y) - clamp(k * 2.9, 9, 15) - 11);
    }
    g.fillStyle = '#0b0c0e';
    g.beginPath();
    g.arc(X(...pk), Y(...pk), clamp(k * 1.05, 4, 6), 0, 7);
    g.fill();
    if (B.note) {
      const n = B.note,
        L = n.l,
        z = Math.min(40, (W - 30) / (Math.max(...L.map((t, i) => t.length * (i ? 0.62 : 1))) * 0.62)),
        h = z * 1.15 + (L.length - 1) * z * 0.72 + 18,
        /* not over the top of what he's just drawn */
        top = n.at ? (Y(...n.at) > H / 2 ? 0.24 : 0.74) : 0.5,
        y = clamp(H * top - h / 2, 6, H - h - 6);
      g.fillStyle = 'rgba(251,252,252,.9)';
      g.fillRect(0, y, W, h);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      L.forEach((t, i) => {
        g.fillStyle = i ? INK : n.c;
        g.font = `${i ? z * 0.62 : z}px 'Permanent Marker', cursive`;
        g.fillText(t, W / 2, y + 9 + (i ? z * 1.15 + (i - 0.5) * z * 0.72 : z * 0.58));
      });
      if (n.at) {
        g.strokeStyle = RED;
        g.lineWidth = 3.5;
        g.beginPath();
        g.ellipse(X(...n.at), Y(...n.at), 23, 20, 0.2, 0.3, 6.9);
        g.stroke();
      }
    }
  };
  B.ease = 0.08;
  return B;
}
