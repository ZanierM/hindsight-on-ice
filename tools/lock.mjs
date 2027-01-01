// Locks the squads and the schedule into data/locked.bin, which only opens with the password:
//   node tools/lock.mjs <folder holding league.json and season.json> <password>
// Keep that folder out of this repository. Lock again with the same password and devices that know it carry on without asking.
import { createCipheriv, pbkdf2Sync, randomBytes } from 'crypto';
import { gzipSync } from 'zlib';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
const [dir, pw] = process.argv.slice(2);
if (!dir || !pw) {
  console.log('node tools/lock.mjs <folder> <password>');
  process.exit(1);
}
const here = f => new URL('../' + f, import.meta.url),
  read = f => readFileSync(`${dir}/${f}`, 'utf8'),
  out = here('data/locked.bin'),
  tidy = pw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, ''),
  salt = existsSync(out) ? readFileSync(out).subarray(0, 16) : randomBytes(16),
  iv = randomBytes(12),
  plain = gzipSync(JSON.stringify({ league: read('league.json'), season: read('season.json') }), { level: 9 }),
  c = createCipheriv('aes-256-gcm', pbkdf2Sync(tidy, salt, 600000, 32, 'sha256'), iv),
  body = Buffer.concat([c.update(plain), c.final(), c.getAuthTag()]);
mkdirSync(here('data/'), { recursive: true });
writeFileSync(out, Buffer.concat([salt, iv, body]));
console.log('data/locked.bin', Math.round((body.length + 28) / 1024) + ' KB');
