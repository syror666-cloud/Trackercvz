'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const path = require('node:path');
const crypto = require('node:crypto');
const { openDb, createUser } = require('../src/db');
const { createApp } = require('../src/app');
const { decodeCbor } = require('../src/passkeys');

// ---- a tiny software authenticator (what Face ID / Touch ID does on the device) ----
function cbor(v) {
  const head = (major, n) => {
    if (n < 24) return Buffer.from([(major << 5) | n]);
    if (n < 256) return Buffer.from([(major << 5) | 24, n]);
    const b = Buffer.alloc(3); b[0] = (major << 5) | 25; b.writeUInt16BE(n, 1); return b;
  };
  if (Buffer.isBuffer(v)) return Buffer.concat([head(2, v.length), v]);
  if (typeof v === 'string') { const b = Buffer.from(v); return Buffer.concat([head(3, b.length), b]); }
  if (typeof v === 'number') return v >= 0 ? head(0, v) : head(1, -1 - v);
  if (v instanceof Map) return Buffer.concat([head(5, v.size), ...[...v].flatMap(([k, x]) => [cbor(k), cbor(x)])]);
  throw new Error('cbor test encoder: ' + typeof v);
}
const sha = (b) => crypto.createHash('sha256').update(b).digest();
const b64u = (b) => Buffer.from(b).toString('base64url');

function authenticator(rpId) {
  const { privateKey, publicKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const jwk = publicKey.export({ format: 'jwk' });
  const credId = crypto.randomBytes(32);
  let counter = 0;
  const authData = (flags, extra = Buffer.alloc(0), rp = rpId) => {
    const cnt = Buffer.alloc(4); cnt.writeUInt32BE(counter);
    return Buffer.concat([sha(Buffer.from(rp)), Buffer.from([flags]), cnt, extra]);
  };
  return {
    credId,
    create(opts, origin, { flags = 0x45 } = {}) {
      const cose = new Map([[1, 2], [3, -7], [-1, 1], [-2, Buffer.from(jwk.x, 'base64url')], [-3, Buffer.from(jwk.y, 'base64url')]]);
      const idLen = Buffer.alloc(2); idLen.writeUInt16BE(credId.length);
      const attested = Buffer.concat([Buffer.alloc(16), idLen, credId, cbor(cose)]);
      const clientDataJSON = Buffer.from(JSON.stringify({ type: 'webauthn.create', challenge: opts.challenge, origin }));
      const attestationObject = cbor(new Map([['fmt', 'none'], ['attStmt', new Map()], ['authData', authData(flags | 0x40, attested)]]));
      return { id: b64u(credId), clientDataJSON: b64u(clientDataJSON), attestationObject: b64u(attestationObject), name: 'iPhone' };
    },
    get(opts, origin, { flags = 0x05, userHandle, rp, type = 'webauthn.get' } = {}) {
      counter += 1;
      const ad = authData(flags, undefined, rp);
      const clientDataJSON = Buffer.from(JSON.stringify({ type, challenge: opts.challenge, origin }));
      const signature = crypto.sign('sha256', Buffer.concat([ad, sha(clientDataJSON)]), privateKey);
      return { id: b64u(credId), clientDataJSON: b64u(clientDataJSON), authenticatorData: b64u(ad), signature: b64u(signature), userHandle };
    },
  };
}

async function setup(t) {
  const db = openDb(':memory:');
  const anna = createUser(db, { username: 'anna', displayName: 'Anna', password: 'annapass123', role: 'client' });
  createUser(db, { username: 'ben', displayName: 'Ben', password: 'benpass1234', role: 'client' });
  const server = http.createServer(createApp({ db, publicDir: path.join(__dirname, '..', 'public') }));
  await new Promise((r) => server.listen(0, r));
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}`;
  const raw = async (method, url, body, cookie) => {
    const r = await fetch(base + url, { method, headers: { ...(cookie ? { Cookie: cookie } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, data: await r.json(), cookie: (r.headers.get('set-cookie') || '').split(';')[0] };
  };
  const as = async (username, password) => {
    const { cookie } = await raw('POST', '/api/login', { username, password });
    return (method, url, body) => raw(method, url, body, cookie);
  };
  return { db, anna, base, raw, origin: base, rpId: '127.0.0.1', annaCall: await as('anna', 'annapass123'), benCall: await as('ben', 'benpass1234') };
}

test('passkeys: set up with password, sign in with the device, counter and challenge are checked', async (t) => {
  const { db, anna, raw, origin, rpId, annaCall, benCall } = await setup(t);
  const dev = authenticator(rpId);

  // setup needs the password again
  assert.equal((await annaCall('POST', '/api/me/passkeys/options', { password: 'falsch' })).status, 400);
  const opts = (await annaCall('POST', '/api/me/passkeys/options', { password: 'annapass123' })).data;
  assert.equal(opts.rp.id, rpId);
  assert.equal(opts.authenticatorSelection.userVerification, 'required');
  assert.equal(opts.attestation, 'none');

  // a device without user verification (no biometrics/PIN) is refused
  const noUv = (await annaCall('POST', '/api/me/passkeys/options', { password: 'annapass123' })).data;
  assert.equal((await annaCall('POST', '/api/me/passkeys', dev.create(noUv, origin, { flags: 0x01 }))).status, 400);
  // the challenge belongs to anna: ben cannot use it
  assert.equal((await benCall('POST', '/api/me/passkeys', dev.create(opts, origin))).status, 400);
  // already used up by the failed attempt above
  assert.equal((await annaCall('POST', '/api/me/passkeys', dev.create(opts, origin))).status, 400);

  const opts2 = (await annaCall('POST', '/api/me/passkeys/options', { password: 'annapass123' })).data;
  const reg = await annaCall('POST', '/api/me/passkeys', dev.create(opts2, origin));
  assert.equal(reg.status, 200);
  assert.equal(reg.data.passkeys.length, 1);
  assert.equal(reg.data.passkeys[0].name, 'iPhone');
  const stored = db.prepare('SELECT * FROM passkeys').get();
  assert.equal(stored.user_id, anna);
  assert.match(stored.public_key, /BEGIN PUBLIC KEY/);

  // sign in without password
  const lo = (await raw('POST', '/api/login/passkey/options')).data;
  assert.equal(lo.rpId, rpId);
  assert.equal(lo.userVerification, 'required');
  const ok = await raw('POST', '/api/login/passkey', dev.get(lo, origin, { userHandle: b64u(Buffer.from(`sot:${anna}`)) }));
  assert.equal(ok.status, 200);
  assert.equal(ok.data.user.username, 'anna');
  assert.ok(ok.cookie.startsWith('sid='));
  assert.equal((await raw('GET', '/api/me', null, ok.cookie)).data.user.username, 'anna');
  assert.ok(db.prepare('SELECT last_used_at FROM passkeys').get().last_used_at);

  // the same signed answer a second time (replay): challenge is gone
  assert.equal((await raw('POST', '/api/login/passkey', dev.get(lo, origin))).status, 401);
  // wrong origin, wrong domain, wrong type, no user verification, someone else's user handle
  const bad = async (o) => (await raw('POST', '/api/login/passkey', dev.get((await raw('POST', '/api/login/passkey/options')).data, o.origin || origin, o))).status;
  assert.equal(await bad({ origin: 'https://evil.example' }), 401);
  assert.equal(await bad({ rp: 'evil.example' }), 401);
  assert.equal(await bad({ type: 'webauthn.create' }), 401);
  assert.equal(await bad({ flags: 0x01 }), 401);
  assert.equal(await bad({ userHandle: b64u(Buffer.from('sot:999')) }), 401);
  // a tampered signature
  const lo2 = (await raw('POST', '/api/login/passkey/options')).data;
  const tampered = dev.get(lo2, origin);
  tampered.signature = b64u(Buffer.from(tampered.signature, 'base64url').map((x, i) => (i === 10 ? x ^ 1 : x)));
  assert.equal((await raw('POST', '/api/login/passkey', tampered)).status, 401);
  // a cloned authenticator: the counter goes backwards
  db.prepare('UPDATE passkeys SET sign_count = 1000').run();
  assert.equal(await bad({}), 401);
  db.prepare('UPDATE passkeys SET sign_count = 0').run();
  assert.equal(await bad({}), 200);

  // ben cannot remove anna's passkey, anna can
  const id = stored.id;
  assert.equal((await benCall('DELETE', `/api/me/passkeys/${id}`)).status, 404);
  assert.equal((await annaCall('GET', '/api/me/passkeys')).data.passkeys.length, 1);
  assert.equal((await annaCall('DELETE', `/api/me/passkeys/${id}`)).data.passkeys.length, 0);
  assert.equal(await bad({}), 401);

  // the data export lists devices, without keys
  const exp = (await annaCall('GET', '/api/me/export')).data;
  assert.ok(!JSON.stringify(exp).includes('BEGIN PUBLIC KEY'));
});

test('passkeys: the CBOR reader refuses broken input', () => {
  assert.throws(() => decodeCbor(Buffer.from([0x5a, 0xff, 0xff, 0xff, 0xff])));
  assert.throws(() => decodeCbor(Buffer.from([0xa1])));
  assert.deepEqual(decodeCbor(Buffer.from([0x82, 0x01, 0x20])).value, [1, -1]);
});
