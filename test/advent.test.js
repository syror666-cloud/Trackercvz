'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const path = require('node:path');
const { openDb, createUser } = require('../src/db');
const { createApp } = require('../src/app');
const { DOORS, ADVENT_ITEMS } = require('../src/advent');

async function setup(t) {
  const db = openDb(':memory:');
  createUser(db, { username: 'coach', displayName: 'Coach', password: 'coachpass123', role: 'coach' });
  const anna = createUser(db, { username: 'anna', displayName: 'Anna', password: 'annapass123', role: 'client' });
  const server = http.createServer(createApp({ db, publicDir: path.join(__dirname, '..', 'public') }));
  await new Promise((r) => server.listen(0, r));
  t.after(() => { server.close(); delete process.env.ADVENT_TODAY; });
  const base = `http://127.0.0.1:${server.address().port}`;
  const as = async (username, password) => {
    const login = await fetch(`${base}/api/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) });
    const cookie = login.headers.get('set-cookie').split(';')[0];
    return async (method, url, body) => {
      const r = await fetch(base + url, { method, headers: { Cookie: cookie, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
      return { status: r.status, data: await r.json() };
    };
  };
  return { db, anna, call: await as('anna', 'annapass123'), coach: await as('coach', 'coachpass123') };
}

test('advent: only 1–27 December; doors open from their day on, missed ones later; content stays hidden until opened', async (t) => {
  const { call } = await setup(t);
  process.env.ADVENT_TODAY = '2026-11-30';
  assert.deepEqual((await call('GET', '/api/advent')).data, { active: false });
  assert.equal((await call('POST', '/api/advent/1/open')).status, 409);
  process.env.ADVENT_TODAY = '2026-12-28';
  assert.equal((await call('GET', '/api/advent')).data.active, false);

  process.env.ADVENT_TODAY = '2026-12-08';
  let s = (await call('GET', '/api/advent')).data;
  assert.equal(s.active, true);
  assert.equal(s.today, 8);
  assert.equal(s.doors.length, 27);
  assert.equal(s.doors.filter((d) => d.available).length, 8);
  assert.ok(s.doors.every((d) => d.title === undefined && d.text === undefined), 'nothing to peek at');
  // a future door stays shut
  const future = await call('POST', '/api/advent/9/open');
  assert.equal(future.status, 409);
  assert.match(future.data.error, /Noch 1 Tag bis Tür 9/);
  // today and a missed one
  let r = await call('POST', '/api/advent/8/open');
  assert.equal(r.status, 200);
  assert.equal(r.data.door.title, DOORS[7].title);
  r = await call('POST', '/api/advent/2/open');
  assert.equal(r.data.state.opened, 2);
  // opening twice does not count twice
  r = await call('POST', '/api/advent/2/open');
  assert.equal(r.data.state.opened, 2);
  assert.equal(r.data.state.tokens, DOORS[7].tokens + DOORS[1].tokens);
  assert.equal((await call('POST', '/api/advent/30/open')).status, 404);
});

test('advent: tokens go to the shop, one-time items into the fridge (not buyable, never taken back)', async (t) => {
  const { db, anna, call, coach } = await setup(t);
  process.env.ADVENT_TODAY = '2026-12-06';
  let shop = (await call('GET', '/api/shop')).data;
  assert.equal(shop.balance.earned, 0);
  const r = await call('POST', '/api/advent/6/open');
  assert.equal(r.data.door.item.key, 'advent_nikolaus');
  await call('POST', '/api/advent/1/open');
  shop = (await call('GET', '/api/shop')).data;
  assert.equal(shop.balance.earned, DOORS[5].tokens + DOORS[0].tokens);
  assert.deepEqual(shop.items.map((i) => [i.flavor, i.cost]), [['advent_nikolaus', 0]]);
  assert.ok(shop.flavors.find((f) => f.key === 'advent_nikolaus').exclusive);
  // can't be bought, not even by the coach for the test fridge
  assert.equal((await call('POST', '/api/shop/buy', { flavor: 'advent_zimtstern' })).status, 400);
  assert.equal((await coach('POST', '/api/shop/buy', { flavor: 'advent_zimtstern' })).status, 400);
  // spend the tokens, then lose them (e.g. a medal is corrected): the bought item goes back, the gift stays
  await call('POST', '/api/shop/buy', { flavor: 'creatine' });
  db.prepare('DELETE FROM advent_doors WHERE user_id = ? AND day = 1').run(anna);
  db.prepare('DELETE FROM advent_doors WHERE user_id = ? AND day = 6').run(anna);
  shop = (await call('GET', '/api/shop')).data;
  assert.deepEqual(shop.items.map((i) => i.flavor), ['advent_nikolaus']);
  assert.equal(shop.revoked.length, 1);
  // the coach can try it out: the item lands in the coach's own test fridge
  await coach('POST', '/api/advent/6/open');
  assert.ok((await coach('GET', '/api/shop')).data.items.some((i) => i.flavor === 'advent_nikolaus'));
  // in the data export
  const exp = (await call('GET', '/api/me/export')).data;
  assert.ok(JSON.stringify(exp).includes('adventDoors'));
  assert.equal(ADVENT_ITEMS.length, DOORS.filter((d) => d.item).length);
});
