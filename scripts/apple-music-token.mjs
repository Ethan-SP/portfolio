import { sign } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

const [teamId, keyId, keyPath] = process.argv.slice(2);
if (!/^[A-Z0-9]{10}$/.test(teamId ?? '') ||
    !/^[A-Z0-9]{10}$/.test(keyId ?? '') || !keyPath) {
  console.error('Usage: node scripts/apple-music-token.mjs TEAM_ID KEY_ID /path/to/AuthKey.p8');
  process.exit(1);
}

const privateKey = await readFile(keyPath);
const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
const issuedAt = Math.floor(Date.now() / 1000);
const unsigned = [
  encode({ alg: 'ES256', kid: keyId }),
  encode({ iss: teamId, iat: issuedAt, exp: issuedAt + 30 * 86400 }),
].join('.');
const signature = sign('sha256', Buffer.from(unsigned), {
  key: privateKey,
  dsaEncoding: 'ieee-p1363',
}).toString('base64url');

const envFile = new URL('../.env.activity', import.meta.url);
let contents = '';
try { contents = await readFile(envFile, 'utf8'); }
catch (error) { if (error.code !== 'ENOENT') throw error; }

const setting = `APPLE_MUSIC_DEVELOPER_TOKEN=${unsigned}.${signature}`;
const developerToken = /^APPLE_MUSIC_DEVELOPER_TOKEN=.*$/m;
const updated = developerToken.test(contents)
  ? contents.replace(developerToken, setting)
  : `${contents.trimEnd()}\n${setting}\n`.trimStart();
await writeFile(envFile, updated, { mode: 0o600 });
console.log('Saved the developer token to .env.activity. It expires in 30 days.');
