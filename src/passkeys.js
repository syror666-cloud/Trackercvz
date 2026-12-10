'use strict';

/**
 * Sign-in with biometrics: passkeys (WebAuthn) bound to the device's Face ID, Touch ID, fingerprint or Windows Hello.
 *
 * - Setup (logged in, password again): the browser creates a key pair on the device; only the public key is stored.
 * - Login: the server sends a one-time challenge, the device signs it after the biometric check, the server verifies
 *   the signature with the stored public key. The fingerprint or face never leaves the device.
 * - Only "user verified" signatures count (biometric or device PIN), so a passkey is already two factors: the
 *   authenticator-app code is not asked for on top.
 * - Every passkey is bound to this site's domain (RP ID); the origin, the domain hash, the challenge (single use,
 *   5 minutes) and the signature counter are all checked. No attestation, no third-party library.
 */

const crypto = require('node:crypto');

const CHALLENGE_MS = 5 * 60 * 1000;
const MAX_CHALLENGES = 5000;
const MAX_PER_USER = 10;
const RP_NAME = 'StayOnTrack';

const b64u = (buf) => Buffer.from(buf).toString('base64url');
const fromB64u = (s) => {
  if (typeof s !== 'string' || !/^[A-Za-z0-9_-]{1,4096}$/.test(s)) throw new Error('bad base64url');
  return Buffer.from(s, 'base64url');
};
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest();

/** Minimal CBOR decoder (RFC 8949) – enough for WebAuthn attestation objects and COSE keys. */
function decodeCbor(buf) {
  let pos = 0;
  const need = (n) => {
    if (pos + n > buf.length) throw new Error('cbor: truncated');
  };
  const readLen = (info) => {
    if (info < 24) return info;
    if (info === 24) { need(1); return buf[pos++]; }
    if (info === 25) { need(2); const v = buf.readUInt16BE(pos); pos += 2; return v; }
    if (info === 26) { need(4); const v = buf.readUInt32BE(pos); pos += 4; return v; }
    if (info === 27) {
      need(8);
      const v = buf.readBigUInt64BE(pos);
      pos += 8;
      if (v > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error('cbor: too large');
      return Number(v);
    }
    throw new Error('cbor: unsupported length');
  };
  const item = (depth) => {
    if (depth > 16) throw new Error('cbor: too deep');
    need(1);
    const b = buf[pos++];
    const major = b >> 5;
    const info = b & 31;
    if (major === 7) {
      if (info === 20) return false;
      if (info === 21) return true;
      if (info === 22 || info === 23) return null;
      throw new Error('cbor: unsupported simple value');
    }
    const len = readLen(info);
    switch (major) {
      case 0: return len;
      case 1: return -1 - len;
      case 2: { need(len); const v = buf.subarray(pos, pos + len); pos += len; return Buffer.from(v); }
      case 3: { need(len); const v = buf.toString('utf8', pos, pos + len); pos += len; return v; }
      case 4: { const a = []; for (let i = 0; i < len; i++) a.push(item(depth + 1)); return a; }
      case 5: { const m = new Map(); for (let i = 0; i < len; i++) { const k = item(depth + 1); m.set(k, item(depth + 1)); } return m; }
      default: throw new Error('cbor: unsupported type');
    }
  };
  const value = item(0);
  return { value, length: pos };
}

/** COSE public key (ES256 or RS256) → Node KeyObject + algorithm id. */
function coseToKey(cose) {
  if (!(cose instanceof Map)) throw new Error('cose: not a map');
  const kty = cose.get(1);
  const alg = cose.get(3);
  if (kty === 2 && alg === -7) {
    const x = cose.get(-2);
    const y = cose.get(-3);
    if (cose.get(-1) !== 1 || !Buffer.isBuffer(x) || !Buffer.isBuffer(y) || x.length !== 32 || y.length !== 32) throw new Error('cose: bad EC key');
    return { alg, key: crypto.createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: b64u(x), y: b64u(y) }, format: 'jwk' }) };
  }
  if (kty === 3 && alg === -257) {
    const n = cose.get(-1);
    const e = cose.get(-2);
    if (!Buffer.isBuffer(n) || !Buffer.isBuffer(e) || n.length < 256) throw new Error('cose: bad RSA key');
    return { alg, key: crypto.createPublicKey({ key: { kty: 'RSA', n: b64u(n), e: b64u(e) }, format: 'jwk' }) };
  }
  throw new Error('cose: unsupported algorithm');
}

/** authenticatorData: rpIdHash(32) | flags(1) | signCount(4) | [attestedCredentialData] */
function parseAuthData(buf) {
  if (buf.length < 37) throw new Error('authData: too short');
  const out = { rpIdHash: buf.subarray(0, 32), flags: buf[32], signCount: buf.readUInt32BE(33) };
  out.up = Boolean(out.flags & 0x01);
  out.uv = Boolean(out.flags & 0x04);
  if (out.flags & 0x40) {
    if (buf.length < 55) throw new Error('authData: no credential');
    const idLen = buf.readUInt16BE(53);
    if (idLen < 16 || idLen > 1023 || buf.length < 55 + idLen) throw new Error('authData: bad credential id');
    out.credId = buf.subarray(55, 55 + idLen);
    const { value } = decodeCbor(buf.subarray(55 + idLen));
    out.cose = value;
  }
  return out;
}

function createPasskeys({ db }) {
  const q = {
    list: db.prepare('SELECT id, name, created_at, last_used_at FROM passkeys WHERE user_id = ? ORDER BY id'),
    count: db.prepare('SELECT COUNT(*) AS n FROM passkeys WHERE user_id = ?'),
    ids: db.prepare('SELECT cred_id FROM passkeys WHERE user_id = ?'),
    byCred: db.prepare('SELECT * FROM passkeys WHERE cred_id = ?'),
    insert: db.prepare('INSERT INTO passkeys (user_id, cred_id, public_key, alg, sign_count, name) VALUES (?, ?, ?, ?, ?, ?)'),
    used: db.prepare("UPDATE passkeys SET sign_count = ?, last_used_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now') WHERE id = ?"),
    remove: db.prepare('DELETE FROM passkeys WHERE id = ? AND user_id = ?'),
  };
  const challenges = new Map();

  function newChallenge(purpose, userId, origin) {
    const now = Date.now();
    if (challenges.size >= MAX_CHALLENGES) {
      for (const [k, c] of challenges) if (c.exp < now) challenges.delete(k);
      while (challenges.size >= MAX_CHALLENGES) challenges.delete(challenges.keys().next().value);
    }
    const challenge = b64u(crypto.randomBytes(32));
    challenges.set(challenge, { purpose, userId, origin, exp: now + CHALLENGE_MS });
    return challenge;
  }

  /** Checks clientDataJSON and uses up its challenge. Returns the challenge record. */
  function checkClientData(clientDataB64, type, purpose, origin) {
    let cd;
    try {
      cd = JSON.parse(fromB64u(clientDataB64).toString('utf8'));
    } catch {
      throw new Error('clientData');
    }
    if (!cd || cd.type !== type || typeof cd.challenge !== 'string') throw new Error('clientData type');
    const rec = challenges.get(cd.challenge);
    challenges.delete(cd.challenge); // single use, also when something below fails
    if (!rec || rec.purpose !== purpose || rec.exp < Date.now()) throw new Error('challenge');
    if (cd.origin !== origin || rec.origin !== origin) throw new Error('origin');
    if (cd.crossOrigin === true) throw new Error('crossOrigin');
    return rec;
  }

  const rpIdOf = (origin) => new URL(origin).hostname;

  return {
    status(userId) {
      return {
        passkeys: q.list.all(userId).map((r) => ({ id: r.id, name: r.name, createdAt: r.created_at, lastUsedAt: r.last_used_at })),
      };
    },

    registrationOptions(user, origin) {
      if (q.count.get(user.id).n >= MAX_PER_USER) return null;
      return {
        challenge: newChallenge('register', user.id, origin),
        rp: { id: rpIdOf(origin), name: RP_NAME },
        user: { id: b64u(Buffer.from(`sot:${user.id}`)), name: user.username, displayName: user.display_name || user.username },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
        authenticatorSelection: { authenticatorAttachment: 'platform', residentKey: 'required', requireResidentKey: true, userVerification: 'required' },
        excludeCredentials: q.ids.all(user.id).map((r) => ({ type: 'public-key', id: r.cred_id })),
        attestation: 'none',
        timeout: 120000,
      };
    },

    /** Returns the new passkey's row id, or throws Error (message for logs only). */
    register(user, origin, body) {
      const rec = checkClientData(body.clientDataJSON, 'webauthn.create', 'register', origin);
      if (rec.userId !== user.id) throw new Error('user');
      const { value: att } = decodeCbor(fromB64u(body.attestationObject));
      if (!(att instanceof Map) || !Buffer.isBuffer(att.get('authData'))) throw new Error('attestation');
      const ad = parseAuthData(att.get('authData'));
      if (!ad.rpIdHash.equals(sha256(Buffer.from(rpIdOf(origin))))) throw new Error('rpId');
      if (!ad.up || !ad.uv) throw new Error('user verification');
      if (!ad.credId || !ad.cose) throw new Error('no credential');
      const { alg, key } = coseToKey(ad.cose);
      const credId = b64u(ad.credId);
      if (body.id !== credId) throw new Error('credential id');
      if (q.byCred.get(credId)) throw new Error('exists');
      if (q.count.get(user.id).n >= MAX_PER_USER) throw new Error('limit');
      const name = (typeof body.name === 'string' ? body.name.trim().slice(0, 40) : '') || 'Gerät';
      const pem = key.export({ type: 'spki', format: 'pem' });
      return Number(q.insert.run(user.id, credId, pem, alg, ad.signCount, name).lastInsertRowid);
    },

    loginOptions(origin) {
      return { challenge: newChallenge('login', null, origin), rpId: rpIdOf(origin), userVerification: 'required', allowCredentials: [], timeout: 120000 };
    },

    /** Returns the user id, or throws Error. */
    login(origin, body) {
      checkClientData(body.clientDataJSON, 'webauthn.get', 'login', origin);
      if (typeof body.id !== 'string') throw new Error('id');
      const row = q.byCred.get(body.id);
      if (!row) throw new Error('unknown credential');
      if (body.userHandle && fromB64u(body.userHandle).toString('utf8') !== `sot:${row.user_id}`) throw new Error('userHandle');
      const authData = fromB64u(body.authenticatorData);
      const ad = parseAuthData(authData);
      if (!ad.rpIdHash.equals(sha256(Buffer.from(rpIdOf(origin))))) throw new Error('rpId');
      if (!ad.up || !ad.uv) throw new Error('user verification');
      const signed = Buffer.concat([authData, sha256(fromB64u(body.clientDataJSON))]);
      const key = crypto.createPublicKey(row.public_key);
      if (!crypto.verify('sha256', signed, key, fromB64u(body.signature))) throw new Error('signature');
      // a counter that does not go up points to a cloned authenticator (synced passkeys always send 0)
      if ((ad.signCount !== 0 || row.sign_count !== 0) && ad.signCount <= row.sign_count) throw new Error('counter');
      q.used.run(ad.signCount, row.id);
      return row.user_id;
    },

    remove(userId, id) {
      return q.remove.run(id, userId).changes > 0;
    },
  };
}

module.exports = { createPasskeys, decodeCbor, parseAuthData, coseToKey };
