'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const path = require('node:path');
const { openDb, createUser } = require('../src/db');
const { createApp } = require('../src/app');
const { createNotifier } = require('../src/notify');

test('design: new look by default, classic selectable; the vote is closed, votes stay in the export', async (t) => {
  const db = openDb(':memory:');
  createUser(db, { username: 'coach', displayName: 'Coach', password: 'coachpass123', role: 'coach' });
  const anna = createUser(db, { username: 'anna', displayName: 'Anna', password: 'annapass123', role: 'client' });
  db.prepare("UPDATE users SET onboarded_at = '2026-01-01T00:00:00Z'").run();
  db.prepare("INSERT INTO design_votes (user_id, choice, comment) VALUES (?, 'club', 'Das Beige ist top')").run(anna);
  const notifier = createNotifier(db, { subject: 'mailto:t@example.com', fetchImpl: async () => ({ status: 201 }) });
  const server = http.createServer(createApp({ db, notifier, publicDir: path.join(__dirname, '..', 'public') }));
  await new Promise((r) => server.listen(0, r));
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}`;
  const jar = {};
  const call = async (who, method, url, body) => {
    const res = await fetch(base + url, { method, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(jar[who] ? { Cookie: jar[who] } : {}) }, body: body ? JSON.stringify(body) : undefined });
    const set = res.headers.get('set-cookie');
    if (set) jar[who] = set.split(';')[0];
    return { status: res.status, data: await res.json().catch(() => null) };
  };
  for (const [w, p] of [['coach', 'coachpass123'], ['anna', 'annapass123']]) await call(w, 'POST', '/api/login', { username: w, password: p });

  const me = (await call('anna', 'GET', '/api/me')).data.user;
  assert.equal(me.prefs.design, 'club');
  assert.equal(me.prefs.haptics, true);
  assert.ok(me.memberSince);
  assert.equal(me.showDesignIntro, undefined, 'no announcement anymore');

  assert.equal((await call('anna', 'PATCH', '/api/me/prefs', { design: 'neon' })).status, 400);
  const pr = (await call('anna', 'PATCH', '/api/me/prefs', { design: 'classic', haptics: false })).data.prefs;
  assert.equal(pr.design, 'classic');
  assert.equal(pr.haptics, false);

  // voting is closed
  assert.equal((await call('anna', 'PUT', '/api/design-vote', { choice: 'club' })).status, 404);
  assert.equal((await call('coach', 'GET', '/api/design-votes')).status, 404);
  // what was voted stays part of the personal data
  const exp = (await call('anna', 'GET', '/api/me/export')).data;
  assert.equal(exp.designVote[0].choice, 'club');
  assert.equal(exp.designVote[0].comment, 'Das Beige ist top');
});

test('design vote round 2: votes cleared, announcement again, everyone back on the new look – once', () => {
  const fs = require('node:fs');
  const os = require('node:os');
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'sot-dv-')), 'db.sqlite');
  let db = openDb(file);
  const id = createUser(db, { username: 'anna', displayName: 'Anna', password: 'annapass123', role: 'client' });
  // state as after round 1
  db.prepare("DELETE FROM settings WHERE key = 'design_vote_round2'").run();
  db.prepare("UPDATE users SET design_intro_at = '2026-11-20T10:00:00Z', prefs = ? WHERE id = ?").run(JSON.stringify({ lang: 'de', design: 'classic', glass: true }), id);
  db.prepare("INSERT INTO design_votes (user_id, choice) VALUES (?, 'classic')").run(id);
  db.close();
  db = openDb(file);
  const u = db.prepare('SELECT design_intro_at, prefs FROM users WHERE id = ?').get(id);
  assert.equal(u.design_intro_at, null);
  assert.deepEqual(JSON.parse(u.prefs), { lang: 'de', design: 'club', glass: true });
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM design_votes').get().n, 0);
  // a vote in round 2 survives the next restart
  db.prepare("INSERT INTO design_votes (user_id, choice) VALUES (?, 'club')").run(id);
  db.close();
  db = openDb(file);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM design_votes').get().n, 1);
  db.close();
});

test('coach note: the latest unread coach message of the last week; gone once the chat is opened; seen status', async (t) => {
  const db = openDb(':memory:');
  const coach = createUser(db, { username: 'coach', displayName: 'Thabs', password: 'coachpass123', role: 'coach' });
  const anna = createUser(db, { username: 'anna', displayName: 'Anna', password: 'annapass123', role: 'client' });
  const notifier = createNotifier(db, { subject: 'mailto:t@example.com', fetchImpl: async () => ({ status: 201 }) });
  const server = http.createServer(createApp({ db, notifier, publicDir: path.join(__dirname, '..', 'public') }));
  await new Promise((r) => server.listen(0, r));
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}`;
  const login = async (u, p) => (await fetch(`${base}/api/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: u, password: p }) })).headers.get('set-cookie').split(';')[0];
  const ca = await login('anna', 'annapass123');
  const cc = await login('coach', 'coachpass123');
  const note = async (cookie) => fetch(`${base}/api/coach-note`, { headers: { Cookie: cookie } });
  assert.equal((await (await note(ca)).json()).note, null);
  assert.equal((await note(cc)).status, 403);
  const ins = db.prepare('INSERT INTO messages (client_id, sender_id, body, created_at) VALUES (?, ?, ?, ?)');
  ins.run(anna, coach, 'Alte Nachricht', '2020-01-01T08:00:00Z');
  assert.equal((await (await note(ca)).json()).note, null, 'older than a week');
  ins.run(anna, coach, 'Starke Woche. Heute Beine!', new Date().toISOString().slice(0, 19) + 'Z');
  ins.run(anna, anna, 'Danke!', new Date().toISOString().slice(0, 19) + 'Z');
  const n = (await (await note(ca)).json()).note;
  assert.equal(n.body, 'Starke Woche. Heute Beine!');
  assert.equal(n.coachName, 'Thabs');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM messages WHERE read_at IS NOT NULL').get().n, 0);

  // the coach sees "Zugestellt" for their last message while anna has not opened the chat
  const msgs = async (cookie, q = '') => (await fetch(`${base}/api/messages${q}`, { headers: { Cookie: cookie } })).json();
  const send = (cookie, body, q = '') => fetch(`${base}/api/messages${q}`, { method: 'POST', headers: { Cookie: cookie, 'Content-Type': 'application/json' }, body: JSON.stringify({ body }) });
  const coachMsgId = db.prepare("SELECT id FROM messages WHERE body = 'Starke Woche. Heute Beine!'").get().id;
  // (the coach opening the chat marks anna's "Danke!" read, not his own message)
  let c = await msgs(cc, `?userId=${anna}`);
  assert.deepEqual(c.seen, { id: coachMsgId, readAt: null });
  // anna opens the chat: the note is gone and the coach sees "Gesehen"
  const a = await msgs(ca);
  assert.ok(a.seen && a.seen.readAt, 'anna\'s own "Danke!" was seen by the coach');
  assert.equal((await (await note(ca)).json()).note, null);
  c = await msgs(cc, `?userId=${anna}`);
  assert.equal(c.seen.id, coachMsgId);
  assert.ok(c.seen.readAt);
  // a new message from anna: "Zugestellt" until the coach looks
  assert.equal((await send(ca, 'Mach ich')).status, 201);
  const a2 = await msgs(ca);
  assert.equal(a2.seen.readAt, null);
  await msgs(cc, `?userId=${anna}`);
  assert.ok((await msgs(ca)).seen.readAt);
});
