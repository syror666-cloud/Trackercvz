'use strict';

process.env.CLIENT_BACKFILL_DAYS = '100000';
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const path = require('node:path');
const { openDb, createUser } = require('../src/db');
const { createApp } = require('../src/app');

async function setup(t) {
  const db = openDb(':memory:');
  createUser(db, { username: 'coach', displayName: 'Coach', password: 'coachpass123', role: 'coach' });
  const anna = createUser(db, { username: 'anna', displayName: 'Anna', password: 'annapass123', role: 'client' });
  const ben = createUser(db, { username: 'ben', displayName: 'Ben', password: 'benpass1234', role: 'client' });
  const server = http.createServer(createApp({ db, publicDir: path.join(__dirname, '..', 'public') }));
  await new Promise((r) => server.listen(0, r));
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}`;
  const as = async (username, password) => {
    const login = await fetch(`${base}/api/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) });
    const cookie = login.headers.get('set-cookie').split(';')[0];
    return async (method, url, body) => {
      const r = await fetch(base + url, { method, headers: { Cookie: cookie, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
      return { status: r.status, data: await r.json() };
    };
  };
  return { db, anna, ben, annaCall: await as('anna', 'annapass123'), benCall: await as('ben', 'benpass1234'), coachCall: await as('coach', 'coachpass123') };
}

const skyr = { meal: 'fruehstueck', amount: 250, name: 'Skyr', brand: 'Arla', unit: 'g', kcal: 63, protein: 11, carbs: 4, fat: 0.2 };
const oats = { meal: 'fruehstueck', amount: 60, name: 'Haferflocken', unit: 'g', kcal: 370, protein: 13, carbs: 59, fat: 7 };
const rice = { meal: 'mittag', amount: 150, name: 'Reis', unit: 'g', kcal: 350, protein: 7, carbs: 77, fat: 1 };

test('favourites: add from values or a diary item, same food updates, only own, delete', async (t) => {
  const { annaCall, benCall, coachCall } = await setup(t);
  let r = await annaCall('POST', '/api/foodlog/favorites', skyr);
  assert.equal(r.status, 200);
  assert.equal(r.data.favorites.length, 1);
  assert.equal(r.data.favorites[0].amount, 250);
  // the same food again just updates the usual amount
  r = await annaCall('POST', '/api/foodlog/favorites', { ...skyr, amount: 300 });
  assert.equal(r.data.favorites.length, 1);
  assert.equal(r.data.favorites[0].amount, 300);
  // from a diary item
  const item = (await annaCall('POST', '/api/foodlog', { date: '2026-11-20', ...oats })).data.item;
  r = await annaCall('POST', '/api/foodlog/favorites', { itemId: item.id });
  assert.deepEqual(r.data.favorites.map((f) => f.name), ['Haferflocken', 'Skyr']);
  // someone else's diary item cannot be used, and the lists are private
  assert.equal((await benCall('POST', '/api/foodlog/favorites', { itemId: item.id })).status, 404);
  assert.equal((await benCall('GET', '/api/foodlog/favorites')).data.favorites.length, 0);
  assert.equal((await coachCall('GET', '/api/foodlog/favorites')).status, 403);
  // deleting someone else's favourite does nothing
  const id = r.data.favorites[0].id;
  await benCall('DELETE', `/api/foodlog/favorites/${id}`);
  assert.equal((await annaCall('GET', '/api/foodlog/favorites')).data.favorites.length, 2);
  r = await annaCall('DELETE', `/api/foodlog/favorites/${id}`);
  assert.deepEqual(r.data.favorites.map((f) => f.name), ['Skyr']);
});

test('own meals: save a meal of a day, add it later in one go, calories follow', async (t) => {
  const { db, anna, annaCall, benCall } = await setup(t);
  await annaCall('POST', '/api/foodlog', { date: '2026-11-20', ...skyr });
  await annaCall('POST', '/api/foodlog', { date: '2026-11-20', ...oats });
  await annaCall('POST', '/api/foodlog', { date: '2026-11-20', ...rice });
  assert.equal((await annaCall('POST', '/api/foodlog/meals', { date: '2026-11-20', meal: 'abend', name: 'Leer' })).status, 400);
  let r = await annaCall('POST', '/api/foodlog/meals', { date: '2026-11-20', meal: 'fruehstueck', name: 'Mein Frühstück' });
  assert.equal(r.status, 200);
  const m = r.data.meals[0];
  assert.equal(m.items.length, 2);
  assert.equal(m.kcal, Math.round(250 * 0.63 + 60 * 3.7));
  // into a different meal of another day
  r = await annaCall('POST', '/api/foodlog/copy', { date: '2026-11-22', meal: 'snack', savedMealId: m.id });
  assert.equal(r.status, 200);
  assert.equal(r.data.added, 2);
  assert.deepEqual(r.data.day.items.map((i) => [i.meal, i.name, i.amount]), [['snack', 'Skyr', 250], ['snack', 'Haferflocken', 60]]);
  assert.equal(db.prepare('SELECT calories FROM entries WHERE user_id = ? AND date = ?').get(anna, '2026-11-22').calories, m.kcal);
  // other clients cannot use it
  assert.equal((await benCall('POST', '/api/foodlog/copy', { date: '2026-11-22', meal: 'snack', savedMealId: m.id })).status, 404);
  r = await annaCall('DELETE', `/api/foodlog/meals/${m.id}`);
  assert.equal(r.data.meals.length, 0);
  // in the data export
  const exp = (await annaCall('GET', '/api/me/export')).data;
  assert.ok(JSON.stringify(exp).includes('foodFavorites') && JSON.stringify(exp).includes('savedMeals'), 'favourites and own meals are in the export');
});

test('"wie gestern": the day shows what the day before had per meal; copy one meal or the whole day', async (t) => {
  const { annaCall } = await setup(t);
  await annaCall('POST', '/api/foodlog', { date: '2026-11-20', ...skyr });
  await annaCall('POST', '/api/foodlog', { date: '2026-11-20', ...oats });
  await annaCall('POST', '/api/foodlog', { date: '2026-11-20', ...rice });
  let d = (await annaCall('GET', '/api/foodlog?date=2026-11-21')).data;
  assert.equal(d.prev.date, '2026-11-20');
  assert.deepEqual(d.prev.meals.fruehstueck, { n: 2, kcal: Math.round(250 * 0.63 + 60 * 3.7) });
  assert.deepEqual(d.prev.meals.mittag, { n: 1, kcal: 525 });
  // one meal
  let r = await annaCall('POST', '/api/foodlog/copy', { date: '2026-11-21', meal: 'mittag', from: { date: '2026-11-20', meal: 'mittag' } });
  assert.deepEqual(r.data.day.items.map((i) => [i.meal, i.name]), [['mittag', 'Reis']]);
  // the whole day keeps the meals
  r = await annaCall('POST', '/api/foodlog/copy', { date: '2026-11-23', from: { date: '2026-11-20' } });
  assert.deepEqual(r.data.day.items.map((i) => i.meal), ['fruehstueck', 'fruehstueck', 'mittag']);
  assert.equal(r.data.day.totals.kcal, Math.round(250 * 0.63 + 60 * 3.7 + 525));
  // nothing there, or not in the future
  assert.equal((await annaCall('POST', '/api/foodlog/copy', { date: '2026-11-21', from: { date: '2026-11-19' } })).status, 400);
  assert.equal((await annaCall('POST', '/api/foodlog/copy', { date: '2099-01-01', from: { date: '2026-11-20' } })).status, 400);
});

test('training day: logged weights tick "Training" when the day is still open; an explicit "Nein" stays', async (t) => {
  const { db, anna, annaCall } = await setup(t);
  const days = (await annaCall('GET', '/api/training/template?split=ppl&days=3')).data.days;
  await annaCall('PUT', '/api/training', { split: 'ppl', days });
  const push = days[0];
  const log = (date, sets) => annaCall('POST', '/api/training/workouts', { date, dayId: push.id, dayName: push.name, exercises: [{ name: 'Bankdrücken', sets }] });
  const training = (date) => (db.prepare('SELECT training FROM entries WHERE user_id = ? AND date = ?').get(anna, date) || {}).training;

  // no entry yet: one is created with "Training: ja"
  await log('2026-11-20', [{ weight: 60, reps: 8 }]);
  assert.equal(training('2026-11-20'), 1);
  // an entry without an answer: filled in, the rest stays
  await annaCall('PUT', '/api/entries/2026-11-21', { weight: 80 });
  await log('2026-11-21', [{ weight: 60, reps: 8 }]);
  assert.equal(training('2026-11-21'), 1);
  assert.equal(db.prepare('SELECT weight FROM entries WHERE user_id = ? AND date = ?').get(anna, '2026-11-21').weight, 80);
  // the client said "Nein" before: stays
  await annaCall('PUT', '/api/entries/2026-11-22', { training: false });
  await log('2026-11-22', [{ weight: 60, reps: 8 }]);
  assert.equal(training('2026-11-22'), 0);
  // nothing filled in: no training day
  await log('2026-11-23', [{ weight: '', reps: '' }]);
  assert.equal(training('2026-11-23'), undefined);
  // the daily entry saved later with the question left open keeps "ja"
  await annaCall('PUT', '/api/entries/2026-11-20', { weight: 79.5, training: null });
  assert.equal(training('2026-11-20'), 1);
  // … but an explicit "Nein" wins
  await annaCall('PUT', '/api/entries/2026-11-20', { training: false });
  assert.equal(training('2026-11-20'), 0);
});
