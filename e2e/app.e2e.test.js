'use strict';

/**
 * End-to-end smoke tests: the real app in a real browser, with a fresh database.
 * Run with `npm run test:e2e` (needs Playwright with Chromium: `npm i -D playwright && npx playwright install chromium`).
 * Without Playwright the tests are skipped.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const http = require('node:http');
const path = require('node:path');

let chromium = null;
try {
  ({ chromium } = require('playwright'));
} catch {
  chromium = null;
}
const skip = chromium ? false : 'Playwright ist nicht installiert';

const { openDb, createUser } = require('../src/db');
const { createApp } = require('../src/app');
const { createNotifier } = require('../src/notify');
const { createReminders } = require('../src/admin');

let server;
let base;
let browser;
let db;

test.before(async () => {
  if (skip) return;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sot-e2e-'));
  db = openDb(path.join(dir, 'tracker.db'));
  createUser(db, { username: 'coach', displayName: 'Coach Lena', password: 'coachpass123', role: 'coach' });
  const max = createUser(db, { username: 'max', displayName: 'Max Muster', password: 'maxpass123', role: 'client' });
  db.prepare("UPDATE users SET onboarded_at = '2026-01-01T00:00:00Z', seen_release = ? WHERE id = ?").run('x', max);
  const notifier = createNotifier(db, { subject: 'mailto:t@example.com', fetchImpl: async () => ({ status: 201 }) });
  server = http.createServer(createApp({ db, notifier, reminders: createReminders(db, notifier), publicDir: path.join(__dirname, '..', 'public') }));
  await new Promise((r) => server.listen(0, r));
  base = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
});

test.after(async () => {
  if (browser) await browser.close();
  if (server) server.close();
});

/** New browser session, logged in; dismisses "what's new" and the tour. */
async function loginAs(username, password, viewport = { width: 1200, height: 900 }) {
  const ctx = await browser.newContext({ viewport, acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base);
  await page.fill('input[name=username]', username);
  await page.fill('input[name=password]', password);
  await page.click('#login-form button[type=submit]');
  await page.waitForSelector('#app:not([data-loading="1"])');
  await dismissOverlays(page);
  return { page, errors };
}
async function dismissOverlays(page) {
  for (let i = 0; i < 4; i++) {
    await page.waitForTimeout(500);
    const close = page.locator('[data-wn-ok], .tour [data-skip], [data-thanks-later], [data-design-later]');
    if (await close.count()) await close.first().click();
  }
}

test('client: daily entry is saved and shown', { skip }, async () => {
  const { page, errors } = await loginAs('max', 'maxpass123');
  await page.waitForSelector('#entry-form');
  if (!(await page.locator('#f-weight').isVisible())) await page.click('[data-open-sheet]');
  await page.fill('#f-weight', '82,4');
  await page.fill('#f-steps', '9500');
  await page.click('#entry-form button[type=submit]');
  await page.waitForTimeout(800);
  const row = db.prepare("SELECT weight, steps FROM entries WHERE user_id = (SELECT id FROM users WHERE username = 'max') ORDER BY date DESC LIMIT 1").get();
  assert.deepEqual({ ...row }, { weight: 82.4, steps: 9500 });
  assert.deepEqual(errors, []);
});

test('client: food diary – search a food and add it', { skip }, async () => {
  const { page, errors } = await loginAs('max', 'maxpass123');
  await page.goto(`${base}/#/nutrition/diary`);
  await page.click('[data-add="fruehstueck"]');
  await page.fill('dialog input[name=q]', 'Haferflocken');
  await page.click('dialog .add-food-list li[data-i="0"]');
  await page.fill('dialog input[name=amount]', '60');
  await page.click('dialog button[type=submit]');
  await page.waitForSelector('.diary-item');
  assert.match(await page.locator('.diary-meal[data-meal="fruehstueck"]').innerText(), /Haferflocken/);
  assert.deepEqual(errors, []);
});

test('client: food diary – whole day like yesterday, favourite star, own meal in one tap', { skip }, async () => {
  const maxId = db.prepare("SELECT id FROM users WHERE username = 'max'").get().id;
  const d = new Date(Date.now() - 864e5);
  const yesterday = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  db.prepare('DELETE FROM food_log WHERE client_id = ? AND date IN (?, ?)').run(maxId, yesterday, todayStr);
  const ins = db.prepare("INSERT INTO food_log (client_id, date, meal, name, amount, unit, kcal, protein, carbs, fat) VALUES (?, ?, ?, ?, ?, 'g', ?, ?, ?, ?)");
  ins.run(maxId, yesterday, 'mittag', 'Reis gekocht', 200, 130, 2.7, 28, 0.3);
  ins.run(maxId, yesterday, 'snack', 'Skyr natur', 250, 63, 11, 4, 0.2);
  const { page, errors } = await loginAs('max', 'maxpass123');
  await page.goto(`${base}/#/nutrition/diary`);
  await page.click('[data-copy-day]');
  await page.waitForSelector('.diary-meal[data-meal="snack"] .diary-item');
  assert.match(await page.locator('.diary-meal[data-meal="mittag"]').innerText(), /Reis gekocht/);
  // star Skyr as a favourite
  await page.click('.diary-meal[data-meal="snack"] .diary-item');
  await page.click('dialog [data-fav]');
  await page.waitForSelector('dialog [data-fav][aria-pressed="true"]');
  await page.click('dialog [data-close]');
  // save lunch as an own meal
  await page.click('[data-save-meal="mittag"]');
  await page.fill('dialog input[name=name]', 'Reis-Teller');
  await page.click('dialog button[type=submit]');
  await page.waitForTimeout(400);
  // the add sheet offers both; the own meal goes into dinner with one tap
  await page.click('[data-add="abend"]');
  await page.waitForSelector('dialog .saved-meal-row');
  const sheet = await page.locator('dialog .add-food-list').innerText();
  assert.match(sheet, /Meine Mahlzeiten/);
  assert.match(sheet, /Favoriten/);
  await page.click('dialog .saved-meal-row');
  await page.waitForSelector('.diary-meal[data-meal="abend"] .diary-item');
  assert.match(await page.locator('.diary-meal[data-meal="abend"]').innerText(), /Reis gekocht/);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM food_log WHERE client_id = ? AND date = ?').get(maxId, todayStr).n, 3);
  assert.deepEqual(errors, []);
});

test('client: ＋ in the tab bar – search a food, pick the meal, calories on the dashboard', { skip }, async () => {
  const { page, errors } = await loginAs('max', 'maxpass123', { width: 390, height: 844 });
  await page.waitForSelector('#kcal-card:not([hidden])');
  assert.equal(await page.locator('.pulse-rings .pulse-track').count(), 3);
  assert.equal(await page.locator('.pulse-macros strong').count(), 3);
  await page.click('[data-quick-add]');
  await page.fill('dialog input[name=q]', 'Skyr');
  await page.locator('dialog .add-food-list li[data-i]').first().click();
  await page.fill('#fa-amount', '200');
  await page.selectOption('#fa-meal', 'abend');
  await page.click('dialog [type=submit]');
  // new design: the big number; classic: the line under the title
  await page.waitForFunction(() => /^[1-9]/.test((document.querySelector('#kcal-card .ck-num strong') || document.querySelector('#kcal-card .kcal-card-side p'))?.textContent || ''));
  const row = db.prepare("SELECT meal, amount FROM food_log WHERE client_id = (SELECT id FROM users WHERE username = 'max') ORDER BY id DESC LIMIT 1").get();
  assert.deepEqual({ ...row }, { meal: 'abend', amount: 200 });
  // strategy and more
  await page.click('.nav a[href="#/strategy"]');
  await page.waitForSelector('.tabs a[href="#/strategy/plan"]');
  await page.click('.nav a[href="#/more"]');
  await page.waitForSelector('.more-list a[href="#/chat"]');
  assert.deepEqual(errors, []);
});

test('coach: test fridge – buy for free, celebration, sold out', { skip }, async () => {
  const { page, errors } = await loginAs('coach', 'coachpass123');
  await page.goto(`${base}/#/account/fame/shop`);
  await page.click('.shop-item:has-text("Ultra White") [data-buy]');
  await page.waitForSelector('.buy-fx');
  await page.click('.buy-fx');
  await page.waitForSelector('.buy-fx', { state: 'detached' });
  await page.waitForSelector('.shop-item.sold-out:has-text("Ultra White")');
  assert.deepEqual(errors, []);
});

test('check-in: coach sends it, client sees it', { skip }, async () => {
  const { page: coach, errors } = await loginAs('coach', 'coachpass123');
  const id = db.prepare("SELECT id FROM users WHERE username = 'max'").get().id;
  await coach.goto(`${base}/#/checkin/${id}`);
  await coach.fill('#ci-msg', 'Starke Woche, weiter so!');
  await coach.click('#checkin-form button[type=submit]');
  await coach.waitForTimeout(800);
  const { page: client } = await loginAs('max', 'maxpass123');
  await client.waitForSelector('.checkin-card');
  assert.match(await client.locator('.checkin-card').innerText(), /Starke Woche/);
  assert.deepEqual(errors, []);
});

test('invite link: client creates the account and gets the welcome tour', { skip }, async () => {
  const { page: coach, errors } = await loginAs('coach', 'coachpass123');
  await coach.click('#btn-new-client');
  await coach.fill('dialog input[name=displayName]', 'Ida Neu');
  await coach.click('dialog [data-submit]');
  const link = await coach.inputValue('#inv-link');
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const ida = await ctx.newPage();
  await ida.goto(link);
  await ida.fill('#iv-user', 'ida');
  await ida.fill('#iv-pw', 'idapass123');
  await ida.check('input[name=consent]');
  await ida.click('#invite-form button[type=submit]');
  await ida.waitForSelector('.tour');
  await ida.click('.tour [data-skip]');
  await ida.waitForSelector('.tour', { state: 'detached' });
  assert.ok(db.prepare("SELECT onboarded_at FROM users WHERE username = 'ida'").get().onboarded_at);
  assert.deepEqual(errors, []);
});

test('privacy: client downloads own data', { skip }, async () => {
  const { page, errors } = await loginAs('max', 'maxpass123');
  await page.goto(`${base}/#/settings`);
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('a[href="/api/me/export"]')]);
  const data = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
  assert.equal(data.profile.username, 'max');
  assert.deepEqual(errors, []);
});

test('training: unsaved workout input survives a reload and is cleared after saving', { skip }, async () => {
  const maxId = db.prepare("SELECT id FROM users WHERE username = 'max'").get().id;
  const days = [{ id: 'd-push', name: 'Push', exercises: [{ id: 'e1', name: 'Brustpresse', sets: 2, reps: '10' }] }];
  db.prepare('INSERT OR REPLACE INTO training_plans (client_id, split, days_per_week, data, updated_by) VALUES (?, ?, ?, ?, ?)')
    .run(maxId, 'Custom', 1, JSON.stringify(days), maxId);
  const { page, errors } = await loginAs('max', 'maxpass123', { width: 420, height: 900 });
  await page.goto(`${base}/#/training`);
  await page.click('[data-start="0"]');
  const weight = page.locator('[data-f="weight"]').first();
  await weight.fill('55');
  await page.locator('[data-f="reps"]').first().fill('12');
  // the phone throws the page away while the app is in the background
  await page.reload();
  await page.waitForSelector('#app:not([data-loading="1"])');
  await page.goto(`${base}/#/training`);
  await page.waitForSelector('[data-f="weight"]');
  assert.equal(await page.locator('[data-f="weight"]').first().inputValue(), '55');
  assert.equal(await page.locator('[data-f="reps"]').first().inputValue(), '12');
  // ✓ on a set starts the rest timer
  await page.locator('[data-done-set]').first().click();
  await page.waitForSelector('.rest-time strong');
  assert.match(await page.locator('.rest-time strong').innerText(), /^1:(2|3)\d$/);
  await page.click('[data-rest-skip]');
  await page.waitForSelector('[data-rest-go]');
  await page.click('[data-save]');
  // the summary with the numbers of this workout
  await page.waitForSelector('.wo-sum-tiles');
  assert.match(await page.locator('.wo-sum-tiles').innerText(), /660\s+kg bewegt/); // 55 kg × 12
  await page.click('[data-nophoto]');
  await page.waitForFunction(() => (document.querySelector('.wo-preview') || {}).src?.startsWith('blob:'));
  await page.click('[data-done]');
  const set = db.prepare('SELECT weight, reps FROM workout_sets WHERE workout_id = (SELECT MAX(id) FROM workouts WHERE client_id = ?) ORDER BY id LIMIT 1').get(maxId);
  assert.deepEqual({ ...set }, { weight: 55, reps: 12 });
  // the monthly recap opens as a story and closes with Escape
  await page.waitForSelector('[data-recap]');
  await page.click('[data-recap]');
  await page.waitForSelector('.recap .rc-huge');
  await page.keyboard.press('ArrowRight');
  await page.waitForSelector('.recap .rc-big');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('.recap'));
  const left = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('sot-workout-')));
  assert.deepEqual(left, []);
  // next workout: last time's values are only grey hints, ✓ without typing takes them over
  await page.goto(`${base}/#/training`);
  await page.click('[data-start="0"]');
  await page.waitForSelector('[data-f="weight"]');
  const w1 = page.locator('[data-f="weight"]').first();
  assert.equal(await w1.inputValue(), '');
  assert.equal(await w1.getAttribute('placeholder'), '55');
  assert.equal(await page.locator('[data-f="reps"]').first().getAttribute('placeholder'), '12');
  await page.locator('[data-f="weight"]').nth(1).fill('60'); // typed straight in, nothing to delete
  await page.locator('[data-done-set]').first().click();
  assert.equal(await w1.inputValue(), '55');
  assert.equal(await page.locator('[data-f="reps"]').first().inputValue(), '12');
  await page.click('[data-rest-skip]').catch(() => {});
  await page.click('[data-back]');
  assert.deepEqual(errors, []);
});

test('coach: pause a client, bring them back, delete another one', { skip }, async () => {
  const pauseId = createUser(db, { username: 'paula', displayName: 'Paula Pause', password: 'paulapass123', role: 'client' });
  const goneId = createUser(db, { username: 'gustav', displayName: 'Gustav Weg', password: 'gustavpass123', role: 'client' });
  const { page, errors } = await loginAs('coach', 'coachpass123');
  // pause for two weeks with a note
  await page.goto(`${base}/#/client/${pauseId}`);
  await page.click('[data-archive-client]');
  await page.waitForSelector('#ar-note');
  await page.click('dialog [data-days="14"]');
  await page.fill('#ar-note', 'Urlaub');
  await page.click('dialog [type=submit]');
  await page.waitForSelector('.archive-banner');
  const row = db.prepare('SELECT archived_at, archive_until, archive_note FROM users WHERE id = ?').get(pauseId);
  assert.ok(row.archived_at);
  assert.equal(row.archive_note, 'Urlaub');
  assert.match(row.archive_until, /^\d{4}-\d{2}-\d{2}$/);
  // home: no longer in the client list, but in the archive
  await page.goto(`${base}/#/`);
  await page.waitForSelector('.archive-section');
  assert.equal(await page.locator('.client-list a[href="#/client/' + pauseId + '"]').count(), 0);
  await page.click('.archive-section summary');
  await page.click(`[data-unarchive="${pauseId}"]`);
  await page.waitForSelector(`.client-list a[href="#/client/${pauseId}"]`);
  assert.equal(db.prepare('SELECT archived_at FROM users WHERE id = ?').get(pauseId).archived_at, null);
  // delete: only after typing the name
  await page.goto(`${base}/#/client/${goneId}`);
  await page.click('[data-delete-client]');
  await page.waitForSelector('#del-confirm');
  assert.equal(await page.locator('dialog [type=submit]').isDisabled(), true);
  await page.fill('#del-confirm', 'gustav weg');
  await page.click('dialog [type=submit]');
  await page.waitForTimeout(800);
  assert.equal(db.prepare('SELECT 1 FROM users WHERE id = ?').get(goneId), undefined);
  assert.deepEqual(errors, []);
});

test('offline: the app opens without a connection, entries wait in the outbox and arrive exactly once', { skip }, async () => {
  const maxId = db.prepare("SELECT id FROM users WHERE username = 'max'").get().id;
  const days = [{ id: 'd-off', name: 'Offline-Push', exercises: [{ id: 'e1', name: 'Schulterdrücken', sets: 1, reps: '10' }] }];
  db.prepare('INSERT OR REPLACE INTO training_plans (client_id, split, days_per_week, data, updated_by) VALUES (?, ?, ?, ?, ?)')
    .run(maxId, 'Custom', 1, JSON.stringify(days), maxId);
  const count = (sql) => db.prepare(sql).get(maxId).n;
  const foodBefore = count('SELECT COUNT(*) AS n FROM food_log WHERE client_id = ?');
  const msgBefore = count('SELECT COUNT(*) AS n FROM messages WHERE client_id = ?');
  const woBefore = count("SELECT COUNT(*) AS n FROM workouts WHERE client_id = ? AND day_id = 'd-off'");
  const { page, errors } = await loginAs('max', 'maxpass123', { width: 390, height: 844 });
  const ctx = page.context();
  // online once: the service worker keeps the app, the app keeps the data
  await page.evaluate(() => navigator.serviceWorker.ready);
  for (const h of ['#/', '#/training', '#/nutrition/diary', '#/chat']) {
    await page.goto(`${base}/${h}`);
    await page.waitForTimeout(900);
  }
  await page.goto(`${base}/#/`);
  await page.waitForTimeout(3000); // prefetch for offline

  await ctx.setOffline(true);
  await page.reload();
  await page.waitForSelector('#kcal-card:not([hidden])', { timeout: 8000 });
  await page.waitForSelector('#offline-bar');
  assert.match(await page.locator('#offline-bar').innerText(), /Offline/);

  // food via ＋
  await page.click('[data-quick-add]');
  await page.fill('dialog input[name=q]', 'Skyr');
  await page.locator('dialog .add-food-list li[data-i]').first().click();
  await page.click('dialog [type=submit]');
  await page.waitForFunction(() => /wartet/.test(document.getElementById('offline-bar')?.textContent || ''));
  // weight
  if (!(await page.locator('#f-weight').isVisible())) await page.click('[data-open-sheet]');
  await page.fill('#f-weight', '79,9');
  await page.click('#entry-form button[type=submit]');
  await page.waitForTimeout(600);
  // workout with summary
  await page.goto(`${base}/#/training`);
  await page.waitForSelector('[data-start]');
  const idx = await page.locator('[data-start]').evaluateAll((els) => els.findIndex((e) => /Offline-Push/.test(e.closest('section,li,div').textContent)));
  await page.locator('[data-start]').nth(Math.max(0, idx)).click();
  await page.fill('[data-f="weight"]', '40');
  await page.fill('[data-f="reps"]', '10');
  await page.click('[data-save]');
  await page.waitForSelector('.wo-sum');
  assert.match(await page.locator('.wo-sum').innerText(), /Offline gespeichert/);
  await page.click('[data-done]');
  // chat
  await page.goto(`${base}/#/chat`);
  await page.waitForTimeout(800);
  await page.fill('.chat textarea, textarea[name=body]', 'Hab im Keller kein Netz 💪');
  await page.locator('.chat textarea, textarea[name=body]').press('Enter').catch(() => {});
  await page.locator('form button[type=submit], .chat-form button').last().click().catch(() => {});
  await page.waitForSelector('.msg.pending');
  const waiting = await page.evaluate(() => JSON.parse(localStorage.getItem('sot-outbox') || '[]').length);
  assert.ok(waiting >= 4, `outbox has ${waiting} entries`);
  // nothing reached the server yet
  assert.equal(count('SELECT COUNT(*) AS n FROM food_log WHERE client_id = ?'), foodBefore);

  // back online: everything arrives, exactly once
  await ctx.setOffline(false);
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('sot-outbox') || '[]').length === 0, null, { timeout: 15000 });
  await page.waitForTimeout(800);
  assert.equal(count('SELECT COUNT(*) AS n FROM food_log WHERE client_id = ?'), foodBefore + 1);
  assert.equal(count('SELECT COUNT(*) AS n FROM messages WHERE client_id = ?'), msgBefore + 1);
  assert.equal(count("SELECT COUNT(*) AS n FROM workouts WHERE client_id = ? AND day_id = 'd-off'"), woBefore + 1);
  const today = await page.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
  assert.equal(db.prepare('SELECT weight FROM entries WHERE user_id = ? AND date = ?').get(maxId, today).weight, 79.9);
  await page.waitForFunction(() => !document.getElementById('offline-bar'));

  // logout clears the offline data on the device
  await page.click('#avatar-btn');
  await page.click('#btn-logout');
  await page.waitForSelector('#login-form');
  const left = await page.evaluate(async () => ({ outbox: localStorage.getItem('sot-outbox'), caches: (await caches.keys()).filter((k) => k.startsWith('sot-data')) }));
  assert.deepEqual(left, { outbox: null, caches: [] });
  assert.deepEqual(errors, []);
});

test('design: no vote anymore, tab bar stays at the bottom, the look is switched under Darstellung', { skip }, async () => {
  createUser(db, { username: 'lena', displayName: 'Lena Lauf', password: 'lenapass123', role: 'client' });
  db.prepare("UPDATE users SET onboarded_at = '2026-01-01T00:00:00Z' WHERE username = 'lena'").run();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base);
  // on the login screen the tab bar is not shown
  assert.ok(!(await page.locator('#nav').isVisible()));
  await page.fill('input[name=username]', 'lena');
  await page.fill('input[name=password]', 'lenapass123');
  await page.click('#login-form button[type=submit]');
  await page.waitForSelector('#app:not([data-loading="1"])');
  await dismissOverlays(page);
  assert.ok(await page.evaluate(() => document.documentElement.classList.contains('design-club')));
  assert.equal(await page.locator('dialog.design-intro, #design-card, .feedback-form').count(), 0);
  // on phones the tab bar lives outside the sticky header and hugs the bottom, also after scrolling
  const navAtBottom = () => page.evaluate(() => {
    const n = document.getElementById('nav');
    const r = n.getBoundingClientRect();
    return { inBody: n.parentNode === document.body, gap: Math.round(innerHeight - r.bottom) };
  });
  let pos = await navAtBottom();
  assert.ok(pos.inBody && pos.gap >= 0 && pos.gap < 60, JSON.stringify(pos));
  await page.mouse.wheel(0, 1500);
  await page.waitForTimeout(300);
  pos = await navAtBottom();
  assert.ok(pos.gap >= 0 && pos.gap < 60, JSON.stringify(pos));
  // switch to the classic look in the Darstellung card; it survives a reload
  await page.goto(base + '/#/settings');
  await page.click('[data-pref="design"][data-val="classic"]');
  await page.waitForFunction(() => !document.documentElement.classList.contains('design-club'));
  await page.waitForTimeout(400);
  await page.reload();
  await page.waitForSelector('#app:not([data-loading="1"])');
  assert.ok(!(await page.evaluate(() => document.documentElement.classList.contains('design-club'))));
  // on a wide screen the tab bar goes back into the header
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.waitForFunction(() => document.getElementById('nav').parentNode.id === 'topbar');
  await ctx.close();
  const coach = await loginAs('coach', 'coachpass123');
  await coach.page.waitForSelector('#app:not([data-loading="1"])');
  assert.equal(await coach.page.locator('.design-votes').count(), 0);
  assert.deepEqual(errors, []);
  assert.deepEqual(coach.errors, []);
});

test('advent: card on the home screen, door opens with its gift, a future door stays shut', { skip }, async () => {
  process.env.ADVENT_TODAY = '2026-12-08';
  try {
    const { page, errors } = await loginAs('max', 'maxpass123', { width: 390, height: 844 });
    await page.waitForSelector('.advent-teaser');
    await page.click('.advent-teaser');
    await page.waitForSelector('.adv-door[data-day="6"]');
    // door 6 is missed but can still be opened; its fridge-only item appears in the sheet
    await page.click('.adv-door[data-day="6"]');
    await page.waitForSelector('#adv-sheet:not([hidden])');
    assert.match(await page.textContent('#adv-sheet'), /Ultra Nikolaus/);
    assert.match(await page.textContent('#adv-sheet'), /\+2 Token/);
    // the sheet sits above the tab bar: a tap on "Schön" must not reach a tab underneath
    await page.waitForTimeout(600);
    const top = await page.evaluate(() => {
      const b = document.querySelector('[data-adv-close]').getBoundingClientRect();
      const el = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
      return { onButton: Boolean(el && el.closest('[data-adv-close]')), inBody: document.getElementById('adv-sheet').parentNode === document.body,
        navTaps: getComputedStyle(document.getElementById('nav')).pointerEvents };
    });
    assert.deepEqual(top, { onButton: true, inBody: true, navTaps: 'none' });
    await page.click('[data-adv-close]');
    await page.waitForSelector('#adv-sheet[hidden]', { state: 'attached' });
    assert.equal(page.url().endsWith('#/advent'), true);
    assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('nav')).pointerEvents), 'auto');
    assert.ok(await page.locator('.adv-door[data-day="6"].open').count());
    // door 9 is tomorrow and stays shut
    await page.click('.adv-door[data-day="9"]');
    await page.waitForTimeout(400);
    assert.equal(await page.locator('.adv-door[data-day="9"].open').count(), 0);
    assert.ok(await page.locator('#adv-sheet[hidden]').count());
    const fridge = await page.evaluate(() => fetch('/api/shop').then((r) => r.json()));
    assert.ok(JSON.stringify(fridge).includes('advent_nikolaus'));
    // in the fridge a tap on the item shows its info card
    await page.goto(`${base}/#/account/fame/fridge`);
    await page.click('.shelf-can:has-text("Ultra Nikolaus")');
    await page.waitForSelector('dialog[open] .item-info');
    const info = await page.textContent('dialog[open] .item-info');
    assert.match(info, /Episch/);
    assert.match(info, /Koffein-Schub/);
    assert.match(info, /Nur im Adventskalender 2026/);
    await page.click('dialog[open] [data-close]');
    await page.waitForSelector('dialog[open]', { state: 'detached' }).catch(() => {});
    assert.equal(await page.locator('dialog[open]').count(), 0);
    assert.deepEqual(errors, []);
  } finally {
    delete process.env.ADVENT_TODAY;
  }
});

test('biometrics: set up a passkey under Konto, then sign in with it instead of the password', { skip }, async () => {
  // WebAuthn needs a domain (not an IP address) and a secure context: localhost is both
  const local = base.replace('127.0.0.1', 'localhost');
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // a virtual fingerprint sensor that always says "yes, that's the owner"
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('WebAuthn.enable');
  await cdp.send('WebAuthn.addVirtualAuthenticator', { options: {
    protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true,
  } });
  await page.goto(local);
  await page.fill('input[name=username]', 'max');
  await page.fill('input[name=password]', 'maxpass123');
  await page.click('#login-form button[type=submit]');
  await page.waitForSelector('#app:not([data-loading="1"])');
  await dismissOverlays(page);
  await page.goto(`${local}/#/account`);
  await page.click('[data-pk-add]');
  await page.fill('dialog[open] input[name=password]', 'maxpass123');
  await page.fill('dialog[open] input[name=devname]', 'Testhandy');
  await page.click('dialog[open] [type=submit]');
  await page.waitForSelector('.pk-list li:has-text("Testhandy")');

  // signed out: the biometric button is the main way in now
  await ctx.clearCookies();
  await page.goto(local);
  await page.waitForSelector('[data-bio]:not([hidden])');
  assert.ok(await page.locator('[data-bio].btn-primary').count());
  await page.click('[data-bio]');
  await page.waitForSelector('#app:not([data-loading="1"])');
  await page.waitForFunction(() => !document.getElementById('login-form'));
  const who = await page.evaluate(() => fetch('/api/me').then((r) => r.json()));
  assert.equal(who.user.username, 'max');

  // removed again: the passkey no longer gets anyone in
  await page.goto(`${local}/#/account`);
  await dismissOverlays(page);
  page.once('dialog', (d) => d.accept());
  await page.click('[data-pk-del]');
  await page.waitForSelector('.pk-list', { state: 'detached' });
  await ctx.clearCookies();
  await page.goto(local);
  await page.click('[data-bio]');
  await page.waitForSelector('#login-form .error:not([hidden])');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('chat: coach note leaves the home screen once the chat is open; Zugestellt → Gesehen under my last message', { skip }, async () => {
  const maxId = db.prepare("SELECT id FROM users WHERE username = 'max'").get().id;
  const coach = await loginAs('coach', 'coachpass123', { width: 390, height: 844 });
  const coachSend = (body) => coach.page.evaluate(([id, b]) => fetch(`/api/messages?userId=${id}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ body: b }),
  }).then((r) => r.status), [maxId, body]);
  assert.equal(await coachSend('Stark heute, weiter so!'), 201);

  const { page, errors } = await loginAs('max', 'maxpass123', { width: 390, height: 844 });
  await page.waitForSelector('[data-coach-note]:has-text("Stark heute")');
  await page.click('[data-coach-note]');
  await page.waitForSelector('.msg.theirs:has-text("Stark heute")');
  // back on the home screen the note is gone
  await page.goto(`${base}/#/`);
  await page.waitForSelector('#app:not([data-loading="1"])');
  await page.waitForTimeout(800);
  assert.equal(await page.locator('[data-coach-note]').count(), 0);

  // reply: "Zugestellt" until the coach opens the chat, then "Gesehen"
  await page.goto(`${base}/#/chat`);
  await page.fill('.chat-form textarea', 'Danke, mach ich!');
  await page.click('.chat-form button[type=submit]');
  await page.waitForSelector('.msg-status[data-state="sent"]:has-text("Zugestellt")');
  await coach.page.evaluate((id) => fetch(`/api/messages?userId=${id}`).then((r) => r.json()), maxId);
  await page.waitForSelector('.msg-status[data-state="seen"]:has-text("Gesehen")', { timeout: 12000 });
  // the coach replies: the status line disappears (the newest message is not mine anymore)
  assert.equal(await coachSend('👍'), 201);
  await page.waitForSelector('.msg.theirs:has-text("👍")', { timeout: 12000 });
  assert.equal(await page.locator('.msg-status').count(), 0);
  assert.deepEqual(errors, []);
});

test('muscle map: weekly volume, exercise details and previous week', { skip }, async () => {
  const id = createUser(db, { username: 'muskeltest', displayName: 'Test', password: 'maptest123', role: 'client' });
  db.prepare("UPDATE users SET onboarded_at = '2026-01-01' WHERE id = ?").run(id);
  const { page, errors } = await loginAs('muskeltest', 'maptest123', { width: 390, height: 844 });
  const today = await page.evaluate(() => {
    const d = new Date();
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  });
  const addWorkout = db.prepare("INSERT INTO workouts (client_id, date, day_id, day_name) VALUES (?, date(?, ?), 'push', 'Push')");
  const addSet = db.prepare("INSERT INTO workout_sets (workout_id, exercise_key, exercise_name, set_no, weight, reps) VALUES (?, 'bankdrücken', 'Bankdrücken', ?, 40, 8)");
  for (const [offset, count] of [['-7 days', 2], ['+0 days', 7]]) {
    const workout = addWorkout.run(id, today, offset).lastInsertRowid;
    for (let i = 1; i <= count; i++) addSet.run(workout, i);
  }
  await page.goto(base + '/#/training/history');
  const chest = page.locator('[data-region="Brust"]');
  await chest.locator('path').first().click();
  assert.match(await page.locator('.muscle-detail').innerText(), /7 Sätze · Bankdrücken/);
  const color = await chest.getAttribute('fill');
  await page.click('[data-prev-week]');
  assert.notEqual(await chest.getAttribute('fill'), color);
  await chest.locator('path').first().click();
  assert.match(await page.locator('.muscle-detail').innerText(), /2 Sätze · Bankdrücken/);
  assert.deepEqual(errors, []);
});
