// Run this after changing anything: node tools/build.mjs
// It gives sw.js the list of files to keep on the device and a new version name, so that phones fetch the new copy.
import { createHash } from 'crypto';
import { readdirSync, readFileSync, writeFileSync } from 'fs';
const root = new URL('../', import.meta.url),
  walk = d =>
    readdirSync(new URL(d || '.', root), { withFileTypes: true }).flatMap(f =>
      f.isDirectory() ? walk(d + f.name + '/') : [d + f.name]
    ),
  files = walk('')
    .filter(f => !/^(\.|tools\/|README|sw\.js$|index\.html$)|\.txt$/.test(f))
    .sort(),
  h = createHash('sha256');
for (const f of ['index.html', ...files]) h.update(f).update(readFileSync(new URL(f, root)));
const v = h.digest('hex').slice(0, 10),
  p = new URL('sw.js', root),
  s = readFileSync(p, 'utf8')
    .replace(/NAME = 'onice-[^']*'/, `NAME = 'onice-${v}'`)
    .replace(/FILES = (__FILES__|\[[^\]]*\])/, `FILES = ${JSON.stringify(files, null, 4).replace(/"/g, "'").replace(/\]$/, '  ]')}`);
if (!s.includes(v) || s.includes('__')) throw new Error('sw.js has changed shape');
writeFileSync(p, s);
console.log('version', v, 'with', files.length + 1, 'files');
