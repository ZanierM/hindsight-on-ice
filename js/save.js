// Your seasons. Kept on this device after every game and, where the page is allowed, copied privately to your Claude account
let db = null;
const mem = {},
  open = () =>
    db ||
    (db = new Promise((y, n) => {
      let r;
      try {
        r = indexedDB.open('hindsight-ice', 1);
      } catch (e) {
        return n(e);
      }
      r.onupgradeneeded = () => r.result.createObjectStore('k');
      r.onsuccess = () => y(r.result);
      r.onerror = () => n(r.error);
      setTimeout(() => n(new Error('slow')), 4000);
    })),
  tx = async (mode, f) => {
    const d = await open();
    return new Promise((y, n) => {
      const t = d.transaction('k', mode),
        q = f(t.objectStore('k'));
      t.oncomplete = () => y(q?.result);
      t.onerror = t.onabort = () => n(t.error);
    });
  };
export async function put(k, v) {
  mem[k] = v;
  try {
    await tx('readwrite', s => s.put(v, k));
    return true;
  } catch {
    return false;
  }
}
export async function get(k) {
  try {
    const v = await tx('readonly', s => s.get(k));
    if (v !== undefined) return v;
  } catch {}
  return mem[k];
}
const wrong = o => !o || o.v !== 1 || !o.me || !(o.day >= 0) || !Array.isArray(o.res) || !o.lines?.f || !o.st;
const card = o => ({ year:o.gm?.year||2026,summer:o.gm?.summer||'',cid: o.cid, at: o.at, day: o.day, me: o.me, rec: o.rec, over: o.over || 0, cup: o.cup ? 1 : 0 });
let chain = Promise.resolve();
/* written from a copy, so you can carry on while it happens */
export function save(s) {
  s.cid ||= 'h' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);
  s.at = Date.now();
  const t = JSON.stringify(s),
    c = card(s);
  chain = chain
    .then(async () => {
      const ok = await put(c.cid, t);
      await put('list', [c, ...((await get('list')) || []).filter(x => x.cid !== c.cid)]);
      last = [c, t];
      soon();
      return ok;
    })
    .catch(() => false);
  return chain;
}
export async function seasons() {
  const a = ((await get('list')) || []).slice();
  for (const f of await far()) {
    const i = a.findIndex(x => x.cid === f.cid);
    if (i < 0) a.push(f);
    else if (f.at > a[i].at) a[i] = f;
  }
  return a.sort((x, y) => y.at - x.at);
}
export async function load(c) {
  const t = c.far ? await farRead(c) : await get(c.cid),
    o = t && JSON.parse(t);
  if (wrong(o)) throw new Error('not a season');
  return o;
}
/* a copy for your own files, and back again */
export const text = async c => JSON.stringify({ game: 'The Last Change', season: await load(c) });
export function read(t) {
  const o = JSON.parse(t);
  if (!['The Last Change', 'Hindsight on ice'].includes(o.game) || wrong(o.season)) throw new Error('not ours');
  return o.season;
}
export const del = async k => {
  delete mem[k];
  try {
    await tx('readwrite', s => s.delete(k));
  } catch {}
};
export async function bin(c) {
  delete mem[c.cid];
  try {
    await tx('readwrite', s => s.delete(c.cid));
  } catch {}
  await put('list', ((await get('list')) || []).filter(x => x.cid !== c.cid));
  if (last?.[0].cid === c.cid) last = null;
  if (await cloud)
    try {
      for (const s of ['a', 'b']) for (let i = 0; i < 4; i++) await part(c.cid, s + i).delete();
      await meta(c.cid).delete();
    } catch {}
}
// ---------- the copy in your account. Two slots, so a half-finished copy never replaces a good one
const pipe = (b, T) => new Response(b.stream().pipeThrough(new T('gzip'))),
  b64 = async t => {
    const u = new Uint8Array(await (await pipe(new Blob([t]), CompressionStream)).arrayBuffer());
    let s = '';
    for (let i = 0; i < u.length; i += 24573) s += btoa(String.fromCharCode.apply(null, u.subarray(i, i + 24573)));
    return s;
  },
  un64 = async s => {
    const t = atob(s),
      u = new Uint8Array(t.length);
    for (let i = 0; i < u.length; i++) u[i] = t.charCodeAt(i);
    return (await pipe(new Blob([u]), DecompressionStream)).text();
  };
let cl = null,
  last = null,
  sent = 0,
  timer = 0,
  when = 0;
const cloud = (async () => {
    try {
      if (!window.claude?.use) return false;
      const [d, u] = await Promise.all([window.claude.use('db'), window.claude.use('user')]),
        id = u && (await u.id());
      if (!d || !id) return false;
      cl = { d, id };
      return true;
    } catch {
      return false;
    }
  })(),
  meta = c => cl.d.doc(`data/users/${cl.id}/${c}`),
  part = (c, k) => meta(c).collection('parts').doc(k),
  PART = 23e4;
async function far() {
  const ok = await Promise.race([cloud, new Promise(y => setTimeout(y, 3000))]);
  if (!ok) return [];
  try {
    const s = await cl.d.collection(`data/users/${cl.id}`).get();
    return s.docs.filter(d => d.exists && d.data()?.v === 1).map(d => ({ ...d.data(), cid: d.id, far: 1 }));
  } catch {
    return [];
  }
}
async function farRead(c) {
  const t = await Promise.all(Array.from({ length: c.parts }, (_, i) => part(c.cid, c.slot + i).get())),
    s = t.map(x => (x.exists ? x.data().t : '')).join('');
  if (s.length !== c.len) throw new Error('short');
  return un64(s);
}
function soon() {
  if (!cl || timer) return;
  timer = setTimeout(async () => {
    timer = 0;
    if (!last || last[0].at === sent) return;
    const [c, t] = last;
    try {
      const s = await b64(t),
        n = Math.ceil(s.length / PART),
        was = await meta(c.cid).get(),
        slot = was.exists && was.data().slot === 'a' ? 'b' : 'a';
      if (n > 4) return;
      for (let i = 0; i < n; i++) await part(c.cid, slot + i).set({ t: s.slice(i * PART, (i + 1) * PART) });
      const { cid, ...m } = c;
      await meta(cid).set({ v: 1, ...m, rec: m.rec || null, slot, parts: n, len: s.length });
      sent = c.at;
    } catch (e) {
      console.warn('no copy this time', e);
    }
    when = Date.now();
    if (last && last[0].at !== sent) soon();
  }, Math.max(2500, 6e4 - (Date.now() - when)));
}
