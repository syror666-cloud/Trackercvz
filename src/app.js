'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { hashPassword, verifyPassword, createUser } = require('./db');
const { createNotifier } = require('./notify');
const { isAllowedEndpoint } = require('./push');
const { nextRecurringRun, localDate, zonedToUtc } = require('./schedule');
const { weekComparison, weekHighlights } = require('./weekstats');
const { nutritionRoutes } = require('./nutrition');
const { trainingRoutes } = require('./training');
const { achievementsModule } = require('./achievements');
const { shopRoutes } = require('./shop');
const { nutritionRequestRoutes } = require('./nutrition-request');
const { aiRoutes } = require('./ai');
const { foodlogRoutes } = require('./foodlog');
const { emailAuth } = require('./email-auth');
const { createMailer } = require('./mail');
const { h2hRoutes } = require('./h2h');
const { reportRoutes } = require('./reports');
const { googleHealth } = require('./google-health');
const { legalHandler } = require('./legal');
const { inviteRoutes } = require('./invites');
const { attentionRoutes } = require('./attention');
const { calorieReview } = require('./calorie-review');
const { recapRoutes } = require('./recap');
const { feedbackRoutes } = require('./feedback');
const { designVoteRoutes, DESIGN_CHOICES } = require('./design-vote');
const { adventRoutes } = require('./advent');
const { createTwoFactor } = require('./twofa');
const { createPasskeys } = require('./passkeys');
const { privacyRoutes } = require('./privacy');
const { createReminders, adminRoutes } = require('./admin');
const { metricsModule, CATEGORIES } = require('./metrics');

const SESSION_DAYS = 30;
const SESSION_MS = SESSION_DAYS * 24 * 60 * 60 * 1000;
const MAX_BODY = 400 * 1024; // room for a small profile picture
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 10; // failed logins per client address and window
const LOGIN_MAX_PER_ACCOUNT = 10; // failed logins per username and window, whatever the address
const LOGIN_MAX_PER_ACCOUNT_DAY = 30; // and per username and day – rotating addresses can't guess for long
const LOGIN_MAX_TRACKED = 10000; // upper bound for the in-memory attempt table

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

const addDaysIso = (date, n) => new Date(Date.parse(`${date}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);

function isValidDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

/** Latest date a client may log: tomorrow in UTC, which covers every time zone's "today". */
function maxAllowedDate() {
  return new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/** Earliest date a client may still log or change (31 days back): honest catching up yes, inventing a past
 *  to collect medals and tokens no. Coaches are not limited. */
const CLIENT_BACKFILL_DAYS = 31;
function minClientDate() {
  // CLIENT_BACKFILL_DAYS only exists for tests that replay long histories
  const days = Number(process.env.CLIENT_BACKFILL_DAYS) || CLIENT_BACKFILL_DAYS;
  return new Date(Date.now() - (days + 1) * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}
const BACKFILL_MSG = `Einträge sind nur für die letzten ${CLIENT_BACKFILL_DAYS} Tage möglich`;

function numberField(value, { name, min, max, integer }) {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  const n = typeof value === 'string' ? Number(value.replace(',', '.')) : value;
  if (typeof n !== 'number' || !Number.isFinite(n)) throw new HttpError(400, `${name}: ungültige Zahl`);
  if (integer && !Number.isInteger(n)) throw new HttpError(400, `${name}: nur ganze Zahlen`);
  if (n < min || n > max) throw new HttpError(400, `${name}: muss zwischen ${min} und ${max} liegen`);
  return n;
}

function textField(value, { name, max }) {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (typeof value !== 'string') throw new HttpError(400, `${name}: ungültiger Text`);
  const t = value.trim();
  if (t.length > max) throw new HttpError(400, `${name}: maximal ${max} Zeichen`);
  return t || null;
}

function validateUsername(u) {
  if (typeof u !== 'string' || !/^[a-zA-Z0-9._-]{3,32}$/.test(u)) {
    throw new HttpError(400, 'Benutzername: 3–32 Zeichen, nur Buchstaben, Ziffern, . _ -');
  }
  return u;
}

// The most common passwords (and simple patterns) are refused – they fall to the first guesses of any attacker.
const COMMON_PASSWORDS = new Set(['12345678', '123456789', '1234567890', 'password', 'passwort', 'password1', 'passwort1', 'qwertz123', 'qwerty123', 'qwertzuiop', 'qwertyuiop', 'iloveyou', 'sunshine', 'princess', 'football', 'fussball', 'schalke04', 'hallo123', 'hallo1234', 'abc12345', 'abcd1234', '11111111', '00000000', '87654321', 'asdfghjk', 'letmein1', 'welcome1', 'willkommen', 'geheim123', 'stayontrack', 'fitness123', 'training1', 'gym12345']);
function validatePassword(p, { username, displayName } = {}) {
  if (typeof p !== 'string' || p.length < 8 || p.length > 200) {
    throw new HttpError(400, 'Passwort: mindestens 8 Zeichen');
  }
  const low = p.toLowerCase();
  const personal = [username, ...(String(displayName || '').split(/\s+/))].filter((x) => x && String(x).length >= 3).map((x) => String(x).toLowerCase());
  if (COMMON_PASSWORDS.has(low) || /^(.)\1+$/.test(p) || /^(0123456789|123456789|12345678|abcdefgh)/.test(low) || personal.some((x) => low === x || low.startsWith(x) && /^\d*$/.test(low.slice(x.length)))) {
    throw new HttpError(400, 'Dieses Passwort ist zu leicht zu erraten – bitte ein anderes wählen');
  }
  return p;
}
// a real scrypt run for unknown usernames, so the answer time doesn't tell whether an account exists
const DUMMY_HASH = hashPassword('dummy-password-for-timing');

function parseCookies(header) {
  const out = {};
  for (const part of String(header || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    let tooBig = false;
    const chunks = [];
    req.on('data', (c) => {
      if (tooBig) return;
      size += c.length;
      if (size > MAX_BODY) {
        // answer 413 first (the app can show "zu groß"), then drop the connection instead of reading the rest
        tooBig = true;
        chunks.length = 0;
        req.pause();
        if (req.res) req.res.once('finish', () => req.destroy());
        reject(new HttpError(413, 'Anfrage zu groß'));
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      if (tooBig) return;
      if (!chunks.length) return resolve({});
      try {
        const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error();
        resolve(parsed);
      } catch {
        reject(new HttpError(400, 'Ungültiges JSON'));
      }
    });
    req.on('error', reject);
  });
}

function entryRow(r) {
  return {
    date: r.date,
    weight: r.weight,
    steps: r.steps,
    sleep: r.sleep,
    stepsManual: Boolean(r.steps_manual),
    sleepManual: Boolean(r.sleep_manual),
    note: r.note,
    caloriesOk: r.calories_ok === null || r.calories_ok === undefined ? null : Boolean(r.calories_ok),
    calories: r.calories ?? null,
    training: r.training === null || r.training === undefined ? null : Boolean(r.training),
    updatedAt: r.updated_at,
  };
}

/** Yes/no answers: true/false, null clears, undefined keeps the saved value. Stored as 1/0. */
function boolField(value, name) {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (typeof value !== 'boolean') throw new HttpError(400, `${name}: nur Ja oder Nein`);
  return value ? 1 : 0;
}

function goalsRow(r) {
  return {
    targetWeight: r ? r.target_weight : null,
    stepsGoal: r ? r.steps_goal : null,
    sleepGoal: r ? r.sleep_goal : null,
    caloriesMin: r ? r.calories_min ?? null : null,
    caloriesMax: r ? r.calories_max ?? null : null,
  };
}

const PLAN_FIELDS = {
  caloriesMin: { name: 'Kalorien (von)', min: 800, max: 8000, integer: true },
  caloriesMax: { name: 'Kalorien (bis)', min: 800, max: 8000, integer: true },
  stepsGoal: { name: 'Schrittziel', min: 0, max: 200000, integer: true, unit: 'Schritte', label: 'Schritte pro Tag' },
  sleepGoal: { name: 'Schlafziel', min: 0, max: 24, unit: 'Std.', label: 'Schlaf pro Nacht' },
  targetWeight: { name: 'Zielgewicht', min: 20, max: 400, unit: 'kg', label: 'Zielgewicht' },
};

/**
 * Validates plan values from a request. A single calorie value becomes a range with equal bounds.
 * Keys that are missing stay undefined.
 */
function parsePlan(raw) {
  const p = {};
  for (const [k, spec] of Object.entries(PLAN_FIELDS)) p[k] = numberField(raw[k], spec);
  const lo = p.caloriesMin ?? null;
  const hi = p.caloriesMax ?? null;
  if (lo !== null || hi !== null) {
    p.caloriesMin = lo ?? hi;
    p.caloriesMax = hi ?? lo;
    if (p.caloriesMin > p.caloriesMax) throw new HttpError(400, 'Kalorien: „von“ muss kleiner als „bis“ sein');
  }
  return p;
}

/** Older check-ins stored a single calorie goal; read it as a range. */
function normalizePlan(obj) {
  const o = { ...obj };
  if ('caloriesGoal' in o) {
    if (!('caloriesMin' in o)) {
      o.caloriesMin = o.caloriesGoal;
      o.caloriesMax = o.caloriesGoal;
    }
    delete o.caloriesGoal;
  }
  return o;
}

const de = (v, d = 0) => Number(v).toLocaleString('de-DE', { maximumFractionDigits: d });

function fmtKcalRange(min, max) {
  if (min === null || min === undefined) return '–';
  return min === max ? `${de(min)} kcal` : `${de(min)}–${de(max)} kcal`;
}

function fmtPlanValue(key, v) {
  if (v === null || v === undefined) return '–';
  const d = key === 'sleepGoal' || key === 'targetWeight' ? 1 : 0;
  return `${de(v, d)} ${PLAN_FIELDS[key].unit}`;
}

/** Proposed plan changes as {label, before, after}; the calorie range counts as one item. */
function proposalItems(previous, proposal) {
  const items = [];
  if ('caloriesMin' in proposal || 'caloriesMax' in proposal) {
    items.push({
      key: 'calories',
      label: 'Kalorien pro Tag',
      before: fmtKcalRange(previous.caloriesMin, previous.caloriesMax),
      after: fmtKcalRange(proposal.caloriesMin ?? previous.caloriesMin, proposal.caloriesMax ?? previous.caloriesMax),
    });
  }
  for (const k of ['stepsGoal', 'sleepGoal', 'targetWeight']) {
    if (k in proposal) {
      items.push({ key: k, label: PLAN_FIELDS[k].label, before: fmtPlanValue(k, previous[k]), after: fmtPlanValue(k, proposal[k]) });
    }
  }
  return items;
}

function describeProposal(previous, proposal) {
  return proposalItems(previous, proposal).map((i) => `${i.label}: ${i.before} → ${i.after}`);
}

const avatarUrl = (u) => (u.avatar ? `/api/avatar/${u.id}?v=${encodeURIComponent(u.avatar_updated || '1')}` : null);
const PREF_DEFAULTS = { lang: 'de', theme: 'system', glass: false, mailReports: true, design: 'club', haptics: true };
const LANGS = ['de', 'en', 'es', 'it'];
function prefsOf(u) {
  let p = {};
  try { p = JSON.parse(u.prefs || '{}') || {}; } catch { p = {}; }
  return {
    lang: LANGS.includes(p.lang) ? p.lang : PREF_DEFAULTS.lang,
    theme: ['system', 'light', 'dark'].includes(p.theme) ? p.theme : PREF_DEFAULTS.theme,
    glass: typeof p.glass === 'boolean' ? p.glass : PREF_DEFAULTS.glass,
    mailReports: typeof p.mailReports === 'boolean' ? p.mailReports : PREF_DEFAULTS.mailReports,
    design: DESIGN_CHOICES.includes(p.design) ? p.design : PREF_DEFAULTS.design,
    haptics: typeof p.haptics === 'boolean' ? p.haptics : PREF_DEFAULTS.haptics,
  };
}
const publicUser = (u) => ({
  id: u.id, username: u.username, displayName: u.display_name, role: u.role, avatar: avatarUrl(u), prefs: prefsOf(u),
  email: u.email || null, emailVerified: Boolean(u.email_verified), h2hVisible: Boolean(u.h2h_visible),
  mustChangePassword: Boolean(u.must_change_password), onboarded: Boolean(u.onboarded_at) || u.role === 'coach',
  deletionRequestedAt: u.deletion_requested_at || null,
  archivedAt: u.archived_at || null, archiveUntil: u.archive_until || null,
  showThanks: u.role === 'client' && !u.thanks_seen_at && Boolean(u.onboarded_at),
  memberSince: u.created_at || null,
  twoFactor: Boolean(u.totp_enabled_at),
});

/** Accepts a small JPEG/PNG/WebP data URL (the browser resizes the picture before upload). */
function parseAvatar(dataUrl) {
  const m = typeof dataUrl === 'string' && dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!m) throw new HttpError(400, 'Bitte ein Bild (JPG, PNG oder WebP) wählen');
  const bytes = Buffer.from(m[2], 'base64');
  if (bytes.length > 250 * 1024) throw new HttpError(413, 'Das Bild ist zu groß');
  // the bytes must really be that kind of picture (file signature), not HTML/script/anything else labelled as one
  const sig = {
    'image/png': (b) => b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
    'image/jpeg': (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
    'image/webp': (b) => b.length > 12 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP',
  };
  if (!sig[m[1]](bytes)) throw new HttpError(400, 'Das ist kein gültiges Bild (JPG, PNG oder WebP)');
  return { type: m[1], bytes };
}

function csvCell(v) {
  if (v === null || v === undefined) return '';
  let s = String(v);
  // Excel/Sheets would run cells starting with = + - @ as formulas (CSV injection): make them plain text
  if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const WEEKDAY_NAMES = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

function createApp({ db, publicDir, secureCookies = false, trustProxy = false, notifier, reminders, aiClient = null, barcodeLookup, catalog = null, mailer = null, appUrl = null, googleEnv, googleFetch, legalEnv, backups = null, telegram = null }) {
  notifier = notifier || createNotifier(db, {});
  reminders = reminders || createReminders(db, notifier);
  let metrics; // created further down, once all helpers exist
  let shop; // likewise
  const q = {
    setPrefs: db.prepare('UPDATE users SET prefs = ? WHERE id = ?'),
    setSeenRelease: db.prepare('UPDATE users SET seen_release = ? WHERE id = ?'),
    sessionUser: db.prepare(
      `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ?`
    ),
    insertSession: db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)'),
    deleteSession: db.prepare('DELETE FROM sessions WHERE token_hash = ?'),
    deleteExpiredSessions: db.prepare('DELETE FROM sessions WHERE expires_at <= ?'),
    deleteUserSessions: db.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?'),
    deleteAllUserSessions: db.prepare('DELETE FROM sessions WHERE user_id = ?'),
    userByName: db.prepare('SELECT * FROM users WHERE username = ?'),
    userById: db.prepare('SELECT * FROM users WHERE id = ?'),
    setPassword: db.prepare('UPDATE users SET password_hash = ?, must_change_password = 0 WHERE id = ?'),
    mustChange: db.prepare('UPDATE users SET must_change_password = 1 WHERE id = ?'),
    setOnboarded: db.prepare("UPDATE users SET onboarded_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now') WHERE id = ? AND onboarded_at IS NULL"),
    setDisplayName: db.prepare('UPDATE users SET display_name = ? WHERE id = ?'),
    setUsername: db.prepare('UPDATE users SET username = ? WHERE id = ?'),
    setAvatar: db.prepare('UPDATE users SET avatar = ?, avatar_updated = ? WHERE id = ?'),
    setCategory: db.prepare('UPDATE users SET category = ? WHERE id = ?'),
    deleteUser: db.prepare("DELETE FROM users WHERE id = ? AND role = 'client'"),
    archive: db.prepare("UPDATE users SET archived_at = COALESCE(archived_at, strftime('%Y-%m-%dT%H:%M:%SZ', 'now')), archive_until = ?, archive_note = ? WHERE id = ?"),
    unarchive: db.prepare('UPDATE users SET archived_at = NULL, archive_until = NULL, archive_note = NULL WHERE id = ?'),
    clients: db.prepare(
      `SELECT u.id, u.username, u.display_name, u.email, u.email_verified, u.deletion_requested_at, u.deletion_reason, u.created_at, u.category, u.avatar IS NOT NULL AS has_avatar, u.avatar_updated,
         u.archived_at, u.archive_until, u.archive_note,
         (SELECT MAX(date) FROM entries e WHERE e.user_id = u.id) AS last_entry,
         (SELECT weight FROM entries e WHERE e.user_id = u.id AND weight IS NOT NULL ORDER BY date DESC LIMIT 1) AS last_weight,
         (SELECT weight FROM entries e WHERE e.user_id = u.id AND weight IS NOT NULL ORDER BY date ASC LIMIT 1) AS first_weight,
         (SELECT COUNT(*) FROM entries e WHERE e.user_id = u.id AND e.date > date('now', '-7 days')) AS entries_7d,
         (SELECT AVG(steps) FROM entries e WHERE e.user_id = u.id AND steps IS NOT NULL AND e.date > date('now', '-7 days')) AS avg_steps_7d,
         (SELECT AVG(sleep) FROM entries e WHERE e.user_id = u.id AND sleep IS NOT NULL AND e.date > date('now', '-7 days')) AS avg_sleep_7d,
         (SELECT COUNT(*) FROM messages m WHERE m.client_id = u.id AND m.sender_id = u.id AND m.read_at IS NULL) AS unread_messages,
         (SELECT status FROM push_consent pc WHERE pc.user_id = u.id) AS push_status,
         (SELECT COUNT(*) FROM push_subscriptions ps WHERE ps.user_id = u.id) AS push_devices,
         (SELECT gl.last_sync_at FROM google_links gl WHERE gl.user_id = u.id AND COALESCE(gl.last_error, '') <> 'revoked') AS google_sync,
         (SELECT COUNT(*) FROM google_links gl WHERE gl.user_id = u.id AND COALESCE(gl.last_error, '') <> 'revoked') AS google_linked,
         (SELECT COUNT(*) FROM nutrition_requests nr WHERE nr.client_id = u.id AND nr.status = 'open') AS plan_request,
         (SELECT COUNT(*) FROM swap_requests sr WHERE sr.client_id = u.id AND sr.status = 'open') AS open_swaps,
         (SELECT weight FROM entries e WHERE e.user_id = u.id AND e.date = :today) AS weight_today
       FROM users u WHERE u.role = 'client' ORDER BY u.display_name COLLATE NOCASE`
    ),
    entries: db.prepare('SELECT * FROM entries WHERE user_id = ? AND date >= ? AND date <= ? ORDER BY date ASC'),
    entry: db.prepare('SELECT * FROM entries WHERE user_id = ? AND date = ?'),
    upsertEntry: db.prepare(
      `INSERT INTO entries (user_id, date, weight, steps, sleep, note, calories_ok, calories, training, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
       ON CONFLICT (user_id, date) DO UPDATE SET
         weight = excluded.weight, steps = excluded.steps, sleep = excluded.sleep, note = excluded.note,
         calories_ok = excluded.calories_ok, calories = excluded.calories, training = excluded.training,
         updated_at = excluded.updated_at`
    ),
    deleteEntry: db.prepare('DELETE FROM entries WHERE user_id = ? AND date = ?'),
    goals: db.prepare('SELECT * FROM goals WHERE user_id = ?'),
    insertLogin: db.prepare('INSERT INTO logins (user_id) VALUES (?)'),
    markActiveDay: db.prepare('INSERT OR IGNORE INTO activity_days (user_id, date) VALUES (?, ?)'),
    setLastSeen: db.prepare("UPDATE users SET last_seen_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now') WHERE id = ?"),
    consent: db.prepare('SELECT status FROM push_consent WHERE user_id = ?'),
    setConsent: db.prepare(
      `INSERT INTO push_consent (user_id, status) VALUES (?, ?)
       ON CONFLICT (user_id) DO UPDATE SET status = excluded.status, updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')`
    ),
    subCount: db.prepare('SELECT COUNT(*) AS n FROM push_subscriptions WHERE user_id = ?'),
    upsertSub: db.prepare(
      `INSERT INTO push_subscriptions (user_id, endpoint, p256dh, auth, user_agent) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (endpoint) DO UPDATE SET user_id = excluded.user_id, p256dh = excluded.p256dh,
         auth = excluded.auth, user_agent = excluded.user_agent`
    ),
    deleteSubByEndpoint: db.prepare('DELETE FROM push_subscriptions WHERE user_id = ? AND endpoint = ?'),
    deleteSubsOfUser: db.prepare('DELETE FROM push_subscriptions WHERE user_id = ?'),
    notifications: db.prepare('SELECT * FROM notifications ORDER BY active DESC, COALESCE(next_run_at, last_sent_at) DESC, id DESC'),
    notification: db.prepare('SELECT * FROM notifications WHERE id = ?'),
    insertNotification: db.prepare(
      `INSERT INTO notifications (title, body, audience, recipient_ids, schedule, time, weekdays, next_run_at, only_open)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ),
    setNotificationActive: db.prepare('UPDATE notifications SET active = ?, next_run_at = ? WHERE id = ?'),
    deleteNotification: db.prepare('DELETE FROM notifications WHERE id = ?'),
    messages: db.prepare(
      `SELECT m.*, u.role AS sender_role, u.display_name AS sender_name
       FROM messages m JOIN users u ON u.id = m.sender_id
       WHERE m.client_id = ? AND m.id > ? ORDER BY m.id ASC LIMIT 500`
    ),
    lastMessages: db.prepare(
      `SELECT * FROM (
         SELECT m.*, u.role AS sender_role, u.display_name AS sender_name
         FROM messages m JOIN users u ON u.id = m.sender_id
         WHERE m.client_id = ? ORDER BY m.id DESC LIMIT 300
       ) ORDER BY id ASC`
    ),
    inbox: db.prepare(
      `SELECT u.id, u.display_name, u.username, u.category, u.avatar IS NOT NULL AS has_avatar, u.avatar_updated,
         lm.id AS last_id, lm.body AS last_body, lm.created_at AS last_at, (lm.sender_id <> u.id) AS last_from_coach,
         (SELECT COUNT(*) FROM messages m WHERE m.client_id = u.id AND m.sender_id = u.id AND m.read_at IS NULL) AS unread
       FROM users u
       LEFT JOIN messages lm ON lm.id = (SELECT MAX(id) FROM messages m2 WHERE m2.client_id = u.id)
       WHERE u.role = 'client'
       ORDER BY lm.id IS NULL, lm.id DESC, u.display_name COLLATE NOCASE`
    ),
    insertMessage: db.prepare('INSERT INTO messages (client_id, sender_id, body) VALUES (?, ?, ?)'),
    // my newest message in a chat and whether the other side has seen it ("Zugestellt" / "Gesehen")
    lastMine: db.prepare('SELECT id, read_at FROM messages WHERE client_id = ? AND sender_id = ? ORDER BY id DESC LIMIT 1'),
    markRead: db.prepare(
      `UPDATE messages SET read_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
       WHERE client_id = ? AND sender_id <> ? AND read_at IS NULL`
    ),
    unreadForClient: db.prepare(
      'SELECT COUNT(*) AS n FROM messages WHERE client_id = ? AND sender_id <> ? AND read_at IS NULL'
    ),
    unreadForCoach: db.prepare(
      `SELECT COUNT(*) AS n FROM messages m JOIN users u ON u.id = m.sender_id
       WHERE u.role = 'client' AND m.read_at IS NULL`
    ),
    upsertGoals: db.prepare(
      `INSERT INTO goals (user_id, target_weight, steps_goal, sleep_goal, calories_min, calories_max, calories_goal)
       VALUES (?, ?, ?, ?, ?, ?, NULL)
       ON CONFLICT (user_id) DO UPDATE SET
         target_weight = excluded.target_weight, steps_goal = excluded.steps_goal, sleep_goal = excluded.sleep_goal,
         calories_min = excluded.calories_min, calories_max = excluded.calories_max, calories_goal = NULL`
    ),
    insertGoalHistory: db.prepare(
      `INSERT INTO goal_history (user_id, target_weight, steps_goal, sleep_goal, calories_min, calories_max, source)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ),
    goalHistory: db.prepare('SELECT * FROM goal_history WHERE user_id = ? ORDER BY id ASC'),
    allEntries: db.prepare('SELECT * FROM entries WHERE user_id = ? ORDER BY date ASC'),
    insertCheckin: db.prepare(
      'INSERT INTO checkins (client_id, coach_id, message, proposal, previous, highlights) VALUES (?, ?, ?, ?, ?, ?)'
    ),
    checkin: db.prepare('SELECT * FROM checkins WHERE id = ?'),
    checkinsOf: db.prepare('SELECT * FROM checkins WHERE client_id = ? ORDER BY id DESC LIMIT ?'),
    lastCheckin: db.prepare('SELECT * FROM checkins WHERE client_id = ? ORDER BY id DESC LIMIT 1'),
    acceptCheckin: db.prepare(
      "UPDATE checkins SET status = 'accepted', accepted_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now') WHERE id = ?"
    ),
    seenCheckins: db.prepare(
      "UPDATE checkins SET seen_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now') WHERE client_id = ? AND seen_at IS NULL"
    ),
    repliedCheckin: db.prepare(
      "UPDATE checkins SET replied_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now') WHERE id = ?"
    ),
    clientsBasic: db.prepare(
      `SELECT u.id, u.display_name, u.username, u.category,
         (SELECT MAX(date) FROM entries e WHERE e.user_id = u.id) AS last_entry
       FROM users u WHERE u.role = 'client' AND u.archived_at IS NULL ORDER BY u.display_name COLLATE NOCASE`
    ),
    messagesSince: db.prepare(
      `SELECT m.*, u.role AS sender_role FROM messages m JOIN users u ON u.id = m.sender_id
       WHERE m.client_id = ? AND m.created_at >= ? ORDER BY m.id ASC LIMIT 50`
    ),
  };

  const loginAttempts = new Map();
  const userName = db.prepare('SELECT display_name FROM users WHERE id = ?');

  function notificationRow(n) {
    const ids = JSON.parse(n.recipient_ids);
    const weekdays = JSON.parse(n.weekdays);
    let scheduleText;
    if (n.schedule === 'daily') scheduleText = `Täglich um ${n.time} Uhr`;
    else if (n.schedule === 'weekly') scheduleText = `${weekdays.map((d) => WEEKDAY_NAMES[d - 1]).join(', ')} um ${n.time} Uhr`;
    else scheduleText = 'Einmalig';
    return {
      id: n.id,
      title: n.title,
      body: n.body,
      audience: n.audience,
      recipientIds: ids,
      recipientNames: ids.map((id) => (userName.get(id) || {}).display_name).filter(Boolean),
      schedule: n.schedule,
      scheduleText,
      time: n.time,
      weekdays,
      active: Boolean(n.active),
      onlyOpen: Boolean(n.only_open),
      nextRunAt: n.active && n.next_run_at ? new Date(n.next_run_at).toISOString() : null,
      lastSentAt: n.last_sent_at ? new Date(n.last_sent_at).toISOString() : null,
      lastResult: n.last_result,
    };
  }

  /**
   * Check-ins happen on the weekend. The current check-in period starts on the most recent
   * Saturday 00:00 (local time) – today if it is Saturday.
   */
  function checkinPeriodStart(now) {
    const today = localDate(now, notifier.timezone);
    const dow = new Date(`${today}T00:00:00Z`).getUTCDay(); // 0 = Sunday … 6 = Saturday
    const back = (dow + 1) % 7; // days since Saturday
    const sat = new Date(Date.parse(`${today}T00:00:00Z`) - back * 86400000).toISOString().slice(0, 10);
    return zonedToUtc(sat, '00:00', notifier.timezone);
  }

  function saveGoals(userId, g, source) {
    const v = [g.targetWeight ?? null, g.stepsGoal ?? null, g.sleepGoal ?? null, g.caloriesMin ?? null, g.caloriesMax ?? null];
    q.upsertGoals.run(userId, ...v);
    q.insertGoalHistory.run(userId, ...v, source);
  }

  function checkinRow(ci) {
    const proposal = normalizePlan(JSON.parse(ci.proposal));
    const previous = normalizePlan(JSON.parse(ci.previous));
    return {
      id: ci.id,
      message: ci.message,
      proposal,
      previous,
      changes: describeProposal(previous, proposal),
      changeItems: proposalItems(previous, proposal),
      highlights: JSON.parse(ci.highlights || '[]'),
      status: ci.status,
      createdAt: ci.created_at,
      seenAt: ci.seen_at,
      repliedAt: ci.replied_at,
      acceptedAt: ci.accepted_at,
      kind: ci.kind || 'checkin',
      dismissedAt: ci.dismissed_at || null,
    };
  }

  function requestOrigin(req) {
    const proto = trustProxy ? String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() : secureCookies ? 'https' : 'http';
    return req.headers.host ? `${proto || 'http'}://${req.headers.host}` : null;
  }

  function cookie(token, maxAgeSec) {
    const parts = [`sid=${token}`, 'Path=/', 'HttpOnly', 'SameSite=Strict', `Max-Age=${maxAgeSec}`];
    if (secureCookies) parts.push('Secure');
    return parts.join('; ');
  }

  function currentUser(req) {
    const token = parseCookies(req.headers.cookie).sid;
    if (!token) return null;
    const u = q.sessionUser.get(sha256(token), Date.now());
    return u ? { ...u, tokenHash: sha256(token) } : null;
  }

  function requireUser(ctx) {
    if (!ctx.user) throw new HttpError(401, 'Nicht angemeldet');
    return ctx.user;
  }

  function requireCoach(ctx) {
    const u = requireUser(ctx);
    if (u.role !== 'coach') throw new HttpError(403, 'Nur für Coaches');
    return u;
  }

  /** Which client's data a request is about: clients always see themselves, coaches pick one. */
  function targetClient(ctx) {
    const u = requireUser(ctx);
    if (u.role === 'client') return u;
    const id = Number(ctx.url.searchParams.get('userId'));
    const c = Number.isInteger(id) ? q.userById.get(id) : null;
    if (!c || c.role !== 'client') throw new HttpError(404, 'Klient nicht gefunden');
    return c;
  }

  function clientById(id) {
    const c = q.userById.get(Number(id));
    if (!c || c.role !== 'client') throw new HttpError(404, 'Klient nicht gefunden');
    return c;
  }

  function rangeParams(url) {
    const from = url.searchParams.get('from') || '0000-01-01';
    const to = url.searchParams.get('to') || '9999-12-31';
    if (!isValidDate(from) && from !== '0000-01-01') throw new HttpError(400, 'Ungültiges Startdatum');
    if (!isValidDate(to) && to !== '9999-12-31') throw new HttpError(400, 'Ungültiges Enddatum');
    return { from, to };
  }

  /**
   * Client address of a request. Behind the hosting proxy (trustProxy) the LAST X-Forwarded-For entry is the one the
   * proxy appended itself; earlier entries come from the client and can be forged, so they are never used.
   */
  function clientIp(req) {
    if (trustProxy) {
      const hops = String(req.headers['x-forwarded-for'] || '').split(',').map((x) => x.trim()).filter(Boolean);
      if (hops.length) return hops[hops.length - 1];
    }
    return req.socket.remoteAddress || 'unknown';
  }

  function pruneLoginAttempts(now) {
    for (const [k, rec] of loginAttempts) if (rec.reset < now) loginAttempts.delete(k);
    // still too many live entries: drop the oldest (insertion order) so memory stays bounded
    while (loginAttempts.size > LOGIN_MAX_TRACKED) loginAttempts.delete(loginAttempts.keys().next().value);
  }

  /** Blocks further attempts once a key (address or username) has too many failures in the window. */
  function checkLoginRate(keys) {
    const now = Date.now();
    for (const [key, max] of keys) {
      const rec = loginAttempts.get(key);
      if (rec && rec.reset >= now && rec.count >= max) {
        throw new HttpError(429, 'Zu viele Anmeldeversuche. Bitte in 15 Minuten erneut versuchen.');
      }
    }
  }

  function recordLoginFailure(keys) {
    const now = Date.now();
    if (loginAttempts.size >= LOGIN_MAX_TRACKED) pruneLoginAttempts(now);
    for (const [key, , windowMs = LOGIN_WINDOW_MS] of keys) {
      const rec = loginAttempts.get(key);
      if (!rec || rec.reset < now) loginAttempts.set(key, { count: 1, reset: now + windowMs });
      else rec.count += 1;
    }
  }

  /** New login session for u (cookie on this response). */
  function startSession(ctx, u) {
    q.deleteExpiredSessions.run(Date.now());
    const token = crypto.randomBytes(32).toString('hex');
    q.insertSession.run(sha256(token), u.id, Date.now() + SESSION_MS);
    q.insertLogin.run(u.id);
    ctx.res.setHeader('Set-Cookie', cookie(token, SESSION_MS / 1000));
    return publicUser(u);
  }

  mailer = mailer || createMailer({});
  let reports; // created further down, once nutrition exists
  const twoFactor = createTwoFactor({ db });
  const passkeys = createPasskeys({ db });
  const mail = emailAuth({
    db, HttpError, readBody, requireUser, requireCoach, clientIp, validatePassword, startSession, twoFactor,
    mailer, appUrl,
  });

  const routes = [
    ['POST', /^\/api\/login$/, async (ctx) => {
      const ip = clientIp(ctx.req);
      const { username, password } = await readBody(ctx.req);
      const name = typeof username === 'string' ? username.trim().toLowerCase().slice(0, 254) : '';
      // Limited per address AND per account, so changing addresses does not allow unlimited guessing.
      const keys = [[`ip:${ip}`, LOGIN_MAX_ATTEMPTS], [`user:${name}`, LOGIN_MAX_PER_ACCOUNT], [`day:${name}`, LOGIN_MAX_PER_ACCOUNT_DAY, 864e5]];
      checkLoginRate(keys);
      // username or e-mail address
      const u = name ? mail.findForLogin(username.trim()) : null;
      const valid = typeof password === 'string' && verifyPassword(password, u ? u.password_hash : DUMMY_HASH);
      if (!u || !valid) {
        recordLoginFailure(keys);
        throw new HttpError(401, 'Benutzername/E-Mail oder Passwort falsch');
      }
      // two-factor sign-in: the password was right, now the code from the authenticator app
      if (twoFactor.isEnabled(u.id)) return { twoFactor: true, ticket: twoFactor.ticketFor(u.id, keys) };
      loginAttempts.delete(`ip:${ip}`);
      loginAttempts.delete(`user:${name}`);
      loginAttempts.delete(`day:${name}`);
      return { user: startSession(ctx, u) };
    }],

    ['POST', /^\/api\/login\/2fa$/, async (ctx) => {
      const { ticket, code } = await readBody(ctx.req);
      if (typeof ticket !== 'string' || typeof code !== 'string') throw new HttpError(400, 'Bitte den Code eingeben');
      const r = twoFactor.redeem(ticket, code.slice(0, 40));
      if (r.error === 'expired') throw new HttpError(401, 'Die Anmeldung ist abgelaufen – bitte noch einmal mit Passwort anmelden.');
      if (r.error) {
        recordLoginFailure(r.keys);
        checkLoginRate(r.keys);
        throw new HttpError(401, r.left > 0 ? `Der Code stimmt nicht. Noch ${r.left} ${r.left === 1 ? 'Versuch' : 'Versuche'}.` : 'Zu viele falsche Codes – bitte noch einmal mit Passwort anmelden.');
      }
      for (const [k] of r.keys) loginAttempts.delete(k);
      const u = q.userById.get(r.userId);
      const out = { user: startSession(ctx, u) };
      if (r.how === 'recovery') out.recoveryUsed = twoFactor.status(u.id).recoveryLeft;
      return out;
    }],

    // ---- biometric sign-in (passkeys): Face ID, Touch ID, fingerprint ----
    ['POST', /^\/api\/login\/passkey\/options$/, async (ctx) => {
      const keys = [[`ip:${clientIp(ctx.req)}`, LOGIN_MAX_ATTEMPTS]];
      checkLoginRate(keys);
      const origin = requestOrigin(ctx.req);
      if (!origin) throw new HttpError(400, 'Anmeldung nicht möglich');
      return passkeys.loginOptions(origin);
    }],

    ['POST', /^\/api\/login\/passkey$/, async (ctx) => {
      const keys = [[`ip:${clientIp(ctx.req)}`, LOGIN_MAX_ATTEMPTS]];
      checkLoginRate(keys);
      const body = await readBody(ctx.req);
      let userId;
      try {
        userId = passkeys.login(requestOrigin(ctx.req), body || {});
      } catch {
        recordLoginFailure(keys);
        throw new HttpError(401, 'Die Anmeldung mit Biometrie hat nicht geklappt. Melde dich mit deinem Passwort an.');
      }
      const u = q.userById.get(userId);
      if (!u) throw new HttpError(401, 'Die Anmeldung mit Biometrie hat nicht geklappt. Melde dich mit deinem Passwort an.');
      return { user: startSession(ctx, u) };
    }],

    ['GET', /^\/api\/me\/passkeys$/, async (ctx) => passkeys.status(requireUser(ctx).id)],

    ['POST', /^\/api\/me\/passkeys\/options$/, async (ctx) => {
      const u = requireUser(ctx);
      const { password } = await readBody(ctx.req);
      if (typeof password !== 'string' || !verifyPassword(password, u.password_hash)) throw new HttpError(400, 'Passwort ist falsch');
      const opts = passkeys.registrationOptions(u, requestOrigin(ctx.req));
      if (!opts) throw new HttpError(409, 'Du hast schon 10 Geräte eingerichtet. Entferne zuerst eines.');
      return opts;
    }],

    ['POST', /^\/api\/me\/passkeys$/, async (ctx) => {
      const u = requireUser(ctx);
      const body = await readBody(ctx.req);
      try {
        passkeys.register(u, requestOrigin(ctx.req), body || {});
      } catch {
        throw new HttpError(400, 'Das Gerät konnte nicht eingerichtet werden. Bitte noch einmal versuchen.');
      }
      return passkeys.status(u.id);
    }],

    ['DELETE', /^\/api\/me\/passkeys\/(\d+)$/, async (ctx, [, id]) => {
      const u = requireUser(ctx);
      if (!passkeys.remove(u.id, Number(id))) throw new HttpError(404, 'Nicht gefunden');
      return passkeys.status(u.id);
    }],

    // ---- two-factor sign-in: set up, confirm, recovery codes, switch off ----
    ['GET', /^\/api\/me\/2fa$/, async (ctx) => twoFactor.status(requireUser(ctx).id)],

    ['POST', /^\/api\/me\/2fa\/setup$/, async (ctx) => {
      const u = requireUser(ctx);
      const { password } = await readBody(ctx.req);
      if (typeof password !== 'string' || !verifyPassword(password, u.password_hash)) throw new HttpError(400, 'Passwort ist falsch');
      if (twoFactor.isEnabled(u.id)) throw new HttpError(409, 'Die Zwei-Faktor-Anmeldung ist schon an');
      return twoFactor.begin(u);
    }],

    ['POST', /^\/api\/me\/2fa\/enable$/, async (ctx) => {
      const u = requireUser(ctx);
      const { code } = await readBody(ctx.req);
      const codes = twoFactor.confirm(u.id, typeof code === 'string' ? code : '');
      if (!codes) throw new HttpError(400, 'Der Code stimmt nicht – prüfe, ob die Uhrzeit auf deinem Handy stimmt, und nimm den aktuellen Code.');
      q.deleteUserSessions.run(u.id, u.tokenHash); // other devices sign in again, now with the code
      return { ...twoFactor.status(u.id), recoveryCodes: codes };
    }],

    ['POST', /^\/api\/me\/2fa\/recovery$/, async (ctx) => {
      const u = requireUser(ctx);
      const { password } = await readBody(ctx.req);
      if (typeof password !== 'string' || !verifyPassword(password, u.password_hash)) throw new HttpError(400, 'Passwort ist falsch');
      if (!twoFactor.isEnabled(u.id)) throw new HttpError(409, 'Die Zwei-Faktor-Anmeldung ist aus');
      return { ...twoFactor.status(u.id), recoveryCodes: twoFactor.regenerate(u.id) };
    }],

    ['POST', /^\/api\/me\/2fa\/disable$/, async (ctx) => {
      const u = requireUser(ctx);
      const { password, code } = await readBody(ctx.req);
      if (typeof password !== 'string' || !verifyPassword(password, u.password_hash)) throw new HttpError(400, 'Passwort ist falsch');
      if (!twoFactor.verify(u.id, typeof code === 'string' ? code : '')) throw new HttpError(400, 'Der Code stimmt nicht');
      twoFactor.disable(u.id);
      return twoFactor.status(u.id);
    }],

    ['POST', /^\/api\/logout$/, async (ctx) => {
      if (ctx.user) q.deleteSession.run(ctx.user.tokenHash);
      ctx.res.setHeader('Set-Cookie', cookie('', 0));
      return { ok: true };
    }],

    ['GET', /^\/api\/me$/, async (ctx) => {
      const u = requireUser(ctx);
      return { user: { ...publicUser(u), seenRelease: u.seen_release || null } };
    }],

    // Language, appearance and Liquid Glass – stored per person so they follow to every device
    ['PATCH', /^\/api\/me\/prefs$/, async (ctx) => {
      const u = requireUser(ctx);
      const body = await readBody(ctx.req);
      const next = { ...prefsOf(u) };
      if (body.lang !== undefined) {
        if (!LANGS.includes(body.lang)) throw new HttpError(400, 'Unbekannte Sprache');
        next.lang = body.lang;
      }
      if (body.theme !== undefined) {
        if (!['system', 'light', 'dark'].includes(body.theme)) throw new HttpError(400, 'Unbekanntes Erscheinungsbild');
        next.theme = body.theme;
      }
      if (body.glass !== undefined) {
        if (typeof body.glass !== 'boolean') throw new HttpError(400, 'Liquid Glass: ja oder nein');
        next.glass = body.glass;
      }
      if (body.mailReports !== undefined) {
        if (typeof body.mailReports !== 'boolean') throw new HttpError(400, 'Berichte per E-Mail: ja oder nein');
        next.mailReports = body.mailReports;
      }
      if (body.design !== undefined) {
        if (!DESIGN_CHOICES.includes(body.design)) throw new HttpError(400, 'Unbekanntes Design');
        next.design = body.design;
      }
      if (body.haptics !== undefined) {
        if (typeof body.haptics !== 'boolean') throw new HttpError(400, 'Haptisches Feedback: ja oder nein');
        next.haptics = body.haptics;
      }
      q.setPrefs.run(JSON.stringify(next), u.id);
      return { prefs: next };
    }],

    // "What's new" was dismissed – it does not come back on any device
    ['POST', /^\/api\/me\/release$/, async (ctx) => {
      const u = requireUser(ctx);
      const release = textField((await readBody(ctx.req)).release, { name: 'Version', max: 40 });
      if (!release) throw new HttpError(400, 'Version fehlt');
      q.setSeenRelease.run(release, u.id);
      return { seenRelease: release };
    }],

    ['PATCH', /^\/api\/me$/, async (ctx) => {
      const u = requireUser(ctx);
      const body = await readBody(ctx.req);
      if (body.displayName !== undefined) {
        const name = textField(body.displayName, { name: 'Name', max: 80 });
        if (!name) throw new HttpError(400, 'Name darf nicht leer sein');
        q.setDisplayName.run(name, u.id);
      }
      if (body.username !== undefined) {
        const username = validateUsername(typeof body.username === 'string' ? body.username.trim() : body.username);
        const clash = q.userByName.get(username);
        if (clash && clash.id !== u.id) throw new HttpError(409, 'Dieser Benutzername ist schon vergeben');
        q.setUsername.run(username, u.id);
      }
      return { user: publicUser(q.userById.get(u.id)) };
    }],

    ['PUT', /^\/api\/me\/avatar$/, async (ctx) => {
      const u = requireUser(ctx);
      const { type, bytes } = parseAvatar((await readBody(ctx.req)).image);
      q.setAvatar.run(`data:${type};base64,${bytes.toString('base64')}`, new Date().toISOString(), u.id);
      return { user: publicUser(q.userById.get(u.id)) };
    }],

    ['DELETE', /^\/api\/me\/avatar$/, async (ctx) => {
      const u = requireUser(ctx);
      q.setAvatar.run(null, new Date().toISOString(), u.id);
      return { user: publicUser(q.userById.get(u.id)) };
    }],

    // Profile pictures: own picture, or any picture for the coach.
    ['GET', /^\/api\/avatar\/(\d+)$/, async (ctx, [, id]) => {
      const u = requireUser(ctx);
      const target = q.userById.get(Number(id));
      // own picture, the coach sees all, Head2Head players see each other's
      const peers = u.role === 'client' && u.h2h_visible && target && target.role === 'client' && target.h2h_visible;
      if (u.role !== 'coach' && u.id !== Number(id) && !peers) throw new HttpError(404, 'Nicht gefunden');
      const m = target && target.avatar && target.avatar.match(/^data:(image\/[a-z]+);base64,(.+)$/);
      if (!m) throw new HttpError(404, 'Kein Profilbild');
      ctx.res.writeHead(200, {
        'Content-Type': m[1], 'Cache-Control': 'private, max-age=604800',
        // even if it were opened directly: no scripts, no embedding – it is only ever a picture
        'Content-Security-Policy': "default-src 'none'; sandbox", 'Content-Disposition': 'inline; filename="avatar"',
      });
      ctx.res.end(Buffer.from(m[2], 'base64'));
      return undefined;
    }],

    // first login with a start password: set an own one (the start password was just typed to log in)
    ['POST', /^\/api\/me\/first-password$/, async (ctx) => {
      const u = requireUser(ctx);
      if (!u.must_change_password) throw new HttpError(409, 'Dein Passwort ist schon eingerichtet');
      const { newPassword } = await readBody(ctx.req);
      const pw = validatePassword(newPassword, { username: u.username, displayName: u.display_name });
      if (verifyPassword(pw, u.password_hash)) throw new HttpError(400, 'Bitte ein anderes Passwort als das Startpasswort wählen');
      q.setPassword.run(hashPassword(pw), u.id);
      q.deleteUserSessions.run(u.id, u.tokenHash);
      return { user: publicUser(q.userById.get(u.id)) };
    }],

    ['POST', /^\/api\/me\/onboarded$/, async (ctx) => {
      const u = requireUser(ctx);
      q.setOnboarded.run(u.id);
      return { user: publicUser(q.userById.get(u.id)) };
    }],

    ['POST', /^\/api\/me\/password$/, async (ctx) => {
      const u = requireUser(ctx);
      const { currentPassword, newPassword } = await readBody(ctx.req);
      if (typeof currentPassword !== 'string' || !verifyPassword(currentPassword, u.password_hash)) {
        throw new HttpError(400, 'Aktuelles Passwort ist falsch');
      }
      q.setPassword.run(hashPassword(validatePassword(newPassword, { username: u.username, displayName: u.display_name })), u.id);
      q.deleteUserSessions.run(u.id, u.tokenHash);
      return { ok: true };
    }],

    // ---- Coach: client management ----
    ['GET', /^\/api\/clients$/, async (ctx) => {
      requireCoach(ctx);
      const today = localDate(Date.now(), notifier.timezone);
      return {
        clients: q.clients.all({ today }).map((r) => ({
          id: r.id,
          username: r.username,
          displayName: r.display_name,
          email: r.email || null,
          emailVerified: Boolean(r.email_verified),
          deletionRequestedAt: r.deletion_requested_at || null,
          deletionReason: r.deletion_reason || null,
          archivedAt: r.archived_at || null,
          archiveUntil: r.archive_until || null,
          archiveNote: r.archive_note || null,
          category: r.category,
          createdAt: r.created_at,
          lastEntry: r.last_entry,
          lastWeight: r.last_weight,
          firstWeight: r.first_weight,
          entries7d: r.entries_7d,
          avgSteps7d: r.avg_steps_7d,
          avgSleep7d: r.avg_sleep_7d,
          unreadMessages: r.unread_messages,
          avatar: r.has_avatar ? `/api/avatar/${r.id}?v=${encodeURIComponent(r.avatar_updated || '1')}` : null,
          pushStatus: r.push_status || 'unknown',
          pushDevices: r.push_devices,
          googleLinked: Boolean(r.google_linked),
          googleSyncAt: r.google_sync || null,
          openSwaps: r.open_swaps,
          planRequest: Boolean(r.plan_request),
          weightToday: r.weight_today,
        })),
      };
    }],

    ['POST', /^\/api\/clients$/, async (ctx) => {
      requireCoach(ctx);
      const body = await readBody(ctx.req);
      const username = validateUsername(body.username);
      const displayName = textField(body.displayName, { name: 'Name', max: 80 }) || username;
      const password = validatePassword(body.password, { username, displayName });
      if (q.userByName.get(username)) throw new HttpError(409, 'Benutzername ist bereits vergeben');
      const id = createUser(db, { username, displayName, password, role: 'client' });
      q.mustChange.run(id); // a start password from the coach: the client picks their own at first login
      if (body.email) {
        try {
          mail.setEmail(id, body.email);
        } catch (err) {
          q.deleteUser.run(id);
          throw err;
        }
      }
      ctx.res.statusCode = 201;
      return { client: publicUser(q.userById.get(id)) };
    }],

    ['PATCH', /^\/api\/clients\/(\d+)$/, async (ctx, [, id]) => {
      requireCoach(ctx);
      const c = clientById(id);
      const body = await readBody(ctx.req);
      if (body.displayName !== undefined) {
        const name = textField(body.displayName, { name: 'Name', max: 80 });
        if (!name) throw new HttpError(400, 'Name darf nicht leer sein');
        q.setDisplayName.run(name, c.id);
      }
      if (body.category !== undefined) {
        if (body.category !== null && !(body.category in CATEGORIES)) throw new HttpError(400, 'Ungültige Kategorie');
        q.setCategory.run(body.category, c.id);
      }
      if (body.password !== undefined) {
        q.setPassword.run(hashPassword(validatePassword(body.password)), c.id);
        q.mustChange.run(c.id);
        q.deleteAllUserSessions.run(c.id);
      }
      // archive (a break: holiday, injury, pause) or bring back: { archive: { until?, note? } | null }
      if (body.archive !== undefined) {
        if (body.archive === null || body.archive === false) {
          q.unarchive.run(c.id);
        } else {
          const a = typeof body.archive === 'object' ? body.archive : {};
          const today = localDate(Date.now(), notifier.timezone);
          let until = null;
          if (a.until) {
            if (!isValidDate(a.until)) throw new HttpError(400, 'Ungültiges Datum');
            if (a.until <= today) throw new HttpError(400, 'Das Rückkehrdatum muss in der Zukunft liegen');
            if (a.until > addDaysIso(today, 366)) throw new HttpError(400, 'Bitte höchstens ein Jahr im Voraus');
            until = a.until;
          }
          q.archive.run(until, textField(a.note, { name: 'Notiz', max: 200 }) || null, c.id);
        }
      }
      let verifySent = false;
      let mailError = null;
      if (body.email !== undefined) {
        const r = mail.setEmail(c.id, body.email);
        verifySent = r.verifySent;
        const sent = r.delivery ? await r.delivery : null;
        if (sent && sent.error) mailError = sent.error;
      }
      return { client: publicUser(q.userById.get(c.id)), verifySent, mailError };
    }],

    ['DELETE', /^\/api\/clients\/(\d+)$/, async (ctx, [, id]) => {
      requireCoach(ctx);
      const c = clientById(id);
      q.deleteUser.run(c.id);
      return { ok: true };
    }],

    // ---- Goals ----
    ['GET', /^\/api\/goals$/, async (ctx) => {
      const c = targetClient(ctx);
      return {
        goals: goalsRow(q.goals.get(c.id)),
        history: q.goalHistory.all(c.id).map((h) => ({ ...goalsRow(h), source: h.source, changedAt: h.changed_at })),
      };
    }],

    ['PUT', /^\/api\/goals$/, async (ctx) => {
      requireCoach(ctx);
      const c = targetClient(ctx);
      const body = await readBody(ctx.req);
      const parsed = parsePlan(body);
      const g = {};
      for (const k of Object.keys(PLAN_FIELDS)) g[k] = parsed[k] ?? null;
      saveGoals(c.id, g, 'coach');
      return { goals: g };
    }],

    // ---- Weekly check-ins ----
    ['GET', /^\/api\/checkins\/queue$/, async (ctx) => {
      requireCoach(ctx);
      const periodStart = new Date(checkinPeriodStart(Date.now())).toISOString();
      const dow = new Date(`${localDate(Date.now(), notifier.timezone)}T00:00:00Z`).getUTCDay();
      return {
        isWeekend: dow === 6 || dow === 0,
        periodStart,
        clients: q.clientsBasic.all().map((c) => {
          const last = q.lastCheckin.get(c.id);
          return {
            id: c.id,
            displayName: c.display_name,
            username: c.username,
            category: c.category,
            lastEntry: c.last_entry,
            lastCheckin: last ? checkinRow(last) : null,
            doneThisWeek: Boolean(last && last.created_at >= periodStart),
            skippedThisWeek: Boolean(last && last.created_at >= periodStart && last.kind === 'skipped'),
          };
        }),
      };
    }],

    ['GET', /^\/api\/checkins\/review$/, async (ctx) => {
      requireCoach(ctx);
      const c = targetClient(ctx);
      const goals = q.goals.get(c.id);
      const today = localDate(Date.now(), notifier.timezone);
      const last = q.lastCheckin.get(c.id);
      const since = last ? last.created_at : new Date(Date.now() - 14 * 86400000).toISOString();
      return {
        client: { id: c.id, displayName: c.display_name, username: c.username, category: c.category },
        measurements: metrics.reviewFor(c, today),
        calorieReview: calorieReview(db, c.id, today),
        goals: goalsRow(goals),
        comparison: weekComparison(q.allEntries.all(c.id), today, goals),
        highlights: weekHighlights(weekComparison(q.allEntries.all(c.id), today, goals), goals, c.category),
        checkins: q.checkinsOf.all(c.id, 5).map(checkinRow),
        clientMessages: q.messagesSince
          .all(c.id, since)
          .filter((m) => m.sender_role === 'client')
          .map((m) => ({ id: m.id, body: m.body, createdAt: m.created_at })),
      };
    }],

    ['GET', /^\/api\/checkins$/, async (ctx) => {
      const u = requireUser(ctx);
      const c = targetClient(ctx);
      if (u.role === 'client') q.seenCheckins.run(c.id);
      return { checkins: q.checkinsOf.all(c.id, 10).map(checkinRow) };
    }],

    ['POST', /^\/api\/checkins$/, async (ctx) => {
      const coach = requireCoach(ctx);
      const c = targetClient(ctx);
      const body = await readBody(ctx.req);
      const message = textField(body.message, { name: 'Nachricht', max: 4000 });
      if (!message) throw new HttpError(400, 'Bitte eine Nachricht für den Check-in schreiben');
      const current = goalsRow(q.goals.get(c.id));
      const raw = body.proposal && typeof body.proposal === 'object' ? body.proposal : {};
      const wanted = parsePlan(raw);
      const proposal = {};
      for (const k of ['stepsGoal', 'sleepGoal', 'targetWeight']) {
        if (wanted[k] !== undefined && wanted[k] !== null && wanted[k] !== current[k]) proposal[k] = wanted[k];
      }
      if (
        wanted.caloriesMin !== undefined && wanted.caloriesMin !== null &&
        (wanted.caloriesMin !== current.caloriesMin || wanted.caloriesMax !== current.caloriesMax)
      ) {
        proposal.caloriesMin = wanted.caloriesMin;
        proposal.caloriesMax = wanted.caloriesMax;
      }
      const today = localDate(Date.now(), notifier.timezone);
      const goalsRaw = q.goals.get(c.id);
      const highlights = weekHighlights(weekComparison(q.allEntries.all(c.id), today, goalsRaw), goalsRaw, c.category);
      const id = Number(
        q.insertCheckin.run(c.id, coach.id, message, JSON.stringify(proposal), JSON.stringify(current), JSON.stringify(highlights))
          .lastInsertRowid
      );

      // The check-in itself stays out of the chat; the client gets a push and sees it on the tracker page.
      const changes = describeProposal(current, proposal);
      notifier
        .sendToUsers([c.id], {
          title: 'Dein Check-in ist da 📋',
          body: changes.length ? 'Dein Coach hat Feedback und Anpassungen für deinen Plan.' : 'Dein Coach hat dir Feedback geschickt.',
          url: '/#/',
        })
        .catch((err) => console.error(err));
      // the check-in also goes out by e-mail, with the PDF report (confirmed address, not switched off)
      const mailStatus = reports ? reports.autoCheckinMail(id) : 'disabled';
      ctx.res.statusCode = 201;
      return { checkin: checkinRow(q.checkin.get(id)), mail: mailStatus };
    }],

    // The coach sets this week's check-in aside, e.g. because the client has hardly tracked. The client is told why.
    ['POST', /^\/api\/checkins\/skip$/, async (ctx) => {
      const coach = requireCoach(ctx);
      const c = targetClient(ctx);
      const message = textField((await readBody(ctx.req)).message, { name: 'Nachricht', max: 2000 });
      if (!message) throw new HttpError(400, 'Bitte kurz schreiben, warum es diese Woche keinen Check-in gibt');
      const current = JSON.stringify(goalsRow(q.goals.get(c.id)));
      const id = Number(db.prepare(`INSERT INTO checkins (client_id, coach_id, message, proposal, previous, highlights, status, kind)
        VALUES (?, ?, ?, '{}', ?, '[]', 'accepted', 'skipped')`).run(c.id, coach.id, message, current).lastInsertRowid);
      notifier
        .sendToUsers([c.id], { title: 'Diese Woche kein Check-in', body: 'Dein Coach hat dir geschrieben, warum – und was du tun kannst.', url: '/#/' })
        .catch((err) => console.error(err));
      ctx.res.statusCode = 201;
      return { checkin: checkinRow(q.checkin.get(id)) };
    }],

    // The client has read it and clicks the card away.
    ['POST', /^\/api\/checkins\/(\d+)\/dismiss$/, async (ctx, [, id]) => {
      const u = requireUser(ctx);
      const ci = q.checkin.get(Number(id));
      if (!ci || u.role !== 'client' || ci.client_id !== u.id) throw new HttpError(404, 'Check-in nicht gefunden');
      db.prepare("UPDATE checkins SET dismissed_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now'), seen_at = COALESCE(seen_at, strftime('%Y-%m-%dT%H:%M:%SZ', 'now')) WHERE id = ?").run(ci.id);
      return { checkin: checkinRow(q.checkin.get(ci.id)) };
    }],

    ['POST', /^\/api\/checkins\/(\d+)\/accept$/, async (ctx, [, id]) => {
      const u = requireUser(ctx);
      const ci = q.checkin.get(Number(id));
      if (!ci || u.role !== 'client' || ci.client_id !== u.id) throw new HttpError(404, 'Check-in nicht gefunden');
      if (ci.status === 'accepted') throw new HttpError(409, 'Bereits angenommen');
      const proposal = normalizePlan(JSON.parse(ci.proposal));
      if (!Object.keys(proposal).length) throw new HttpError(400, 'Dieser Check-in enthält keine Anpassungen');
      const goals = { ...goalsRow(q.goals.get(u.id)), ...proposal };
      saveGoals(u.id, goals, 'checkin');
      q.acceptCheckin.run(ci.id);
      notifier
        .sendToUsers(notifier.coachIds(), {
          title: `${u.display_name} hat die Anpassungen angenommen ✅`,
          body: describeProposal(normalizePlan(JSON.parse(ci.previous)), proposal).join(' · '),
          url: `/#/checkin/${u.id}`,
        })
        .catch((err) => console.error(err));
      return { checkin: checkinRow(q.checkin.get(ci.id)), goals };
    }],

    ['POST', /^\/api\/checkins\/(\d+)\/reply$/, async (ctx, [, id]) => {
      const u = requireUser(ctx);
      const ci = q.checkin.get(Number(id));
      if (!ci || u.role !== 'client' || ci.client_id !== u.id) throw new HttpError(404, 'Check-in nicht gefunden');
      const body = textField((await readBody(ctx.req)).body, { name: 'Antwort', max: 2000 });
      if (!body) throw new HttpError(400, 'Antwort darf nicht leer sein');
      const ciDate = new Date(ci.created_at).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', timeZone: notifier.timezone });
      q.insertMessage.run(u.id, u.id, `↩️ Antwort auf den Check-in vom ${ciDate}:\n${body}`);
      q.repliedCheckin.run(ci.id);
      notifier
        .sendToUsers(notifier.coachIds(), {
          title: `${u.display_name} hat auf den Check-in geantwortet`,
          body: body.length > 120 ? `${body.slice(0, 117)}…` : body,
          url: `/#/client/${u.id}/chat`,
        })
        .catch((err) => console.error(err));
      return { checkin: checkinRow(q.checkin.get(ci.id)) };
    }],

    // ---- Messages (one thread per client, between client and coach) ----
    // Coach inbox: every client with the latest message and unread count, newest conversation first.
    ['GET', /^\/api\/messages\/inbox$/, async (ctx) => {
      requireCoach(ctx);
      return {
        conversations: q.inbox.all().map((r) => ({
          clientId: r.id,
          displayName: r.display_name,
          username: r.username,
          category: r.category,
          avatar: r.has_avatar ? `/api/avatar/${r.id}?v=${encodeURIComponent(r.avatar_updated || '1')}` : null,
          unread: r.unread,
          lastMessage: r.last_id
            ? { body: r.last_body.length > 90 ? `${r.last_body.slice(0, 87)}…` : r.last_body, createdAt: r.last_at, fromCoach: r.last_from_coach === 1 }
            : null,
        })),
      };
    }],

    ['GET', /^\/api\/messages\/unread$/, async (ctx) => {
      const u = requireUser(ctx);
      const n = u.role === 'coach' ? q.unreadForCoach.get().n : q.unreadForClient.get(u.id, u.id).n;
      return { unread: n };
    }],

    ['GET', /^\/api\/messages$/, async (ctx) => {
      const u = requireUser(ctx);
      const c = targetClient(ctx);
      const after = Number(ctx.url.searchParams.get('after')) || 0;
      q.markRead.run(c.id, u.id);
      const rows = after > 0 ? q.messages.all(c.id, after) : q.lastMessages.all(c.id);
      return {
        messages: rows.map((m) => ({
          id: m.id,
          body: m.body,
          createdAt: m.created_at,
          readAt: m.read_at,
          fromCoach: m.sender_role === 'coach',
          senderName: m.sender_name,
          mine: m.sender_id === u.id,
        })),
        seen: (() => {
          const last = q.lastMine.get(c.id, u.id);
          return last ? { id: last.id, readAt: last.read_at || null } : null;
        })(),
      };
    }],

    ['POST', /^\/api\/messages$/, async (ctx) => {
      const u = requireUser(ctx);
      const c = targetClient(ctx);
      const body = textField((await readBody(ctx.req)).body, { name: 'Nachricht', max: 2000 });
      if (!body) throw new HttpError(400, 'Nachricht darf nicht leer sein');
      const id = Number(q.insertMessage.run(c.id, u.id, body).lastInsertRowid);
      // Notify the other side; failures must not break sending the message.
      const preview = body.length > 120 ? `${body.slice(0, 117)}…` : body;
      const push =
        u.role === 'coach'
          ? // No message text in the notification – it may show on a locked screen.
            notifier.sendToUsers([c.id], { title: 'StayOnTrack', body: 'Du hast eine neue Nachricht von deinem Coach', url: '/#/chat' })
          : notifier.sendToUsers(notifier.coachIds(), {
              title: `Nachricht von ${c.display_name}`, body: preview, url: `/#/messages/${c.id}`,
            });
      push.catch((err) => console.error(err));
      ctx.res.statusCode = 201;
      return { id };
    }],

    // ---- Push notifications ----
    ['GET', /^\/api\/push\/config$/, async (ctx) => {
      const u = requireUser(ctx);
      const consent = q.consent.get(u.id);
      return {
        publicKey: notifier.publicKey,
        status: consent ? consent.status : 'unknown',
        devices: q.subCount.get(u.id).n,
      };
    }],

    ['POST', /^\/api\/push\/subscribe$/, async (ctx) => {
      const u = requireUser(ctx);
      const { subscription } = await readBody(ctx.req);
      const endpoint = subscription && subscription.endpoint;
      const keys = (subscription && subscription.keys) || {};
      if (typeof endpoint !== 'string' || !isAllowedEndpoint(endpoint)) throw new HttpError(400, 'Unbekannter Push-Dienst');
      if (typeof keys.p256dh !== 'string' || typeof keys.auth !== 'string' || keys.p256dh.length > 200 || keys.auth.length > 100) {
        throw new HttpError(400, 'Ungültige Push-Schlüssel');
      }
      q.upsertSub.run(u.id, endpoint, keys.p256dh, keys.auth, String(ctx.req.headers['user-agent'] || '').slice(0, 300));
      q.setConsent.run(u.id, 'granted');
      notifier.rememberOrigin(requestOrigin(ctx.req));
      return { ok: true };
    }],

    ['POST', /^\/api\/push\/unsubscribe$/, async (ctx) => {
      const u = requireUser(ctx);
      const { endpoint } = await readBody(ctx.req);
      if (typeof endpoint === 'string') q.deleteSubByEndpoint.run(u.id, endpoint);
      return { ok: true };
    }],

    ['POST', /^\/api\/push\/consent$/, async (ctx) => {
      const u = requireUser(ctx);
      const { status } = await readBody(ctx.req);
      if (status !== 'denied') throw new HttpError(400, 'Ungültiger Status');
      q.setConsent.run(u.id, 'denied');
      q.deleteSubsOfUser.run(u.id);
      return { ok: true };
    }],

    ['POST', /^\/api\/push\/test$/, async (ctx) => {
      const u = requireUser(ctx);
      const r = await notifier.sendToUsers([u.id], {
        title: 'StayOnTrack', body: 'Benachrichtigungen sind aktiv 💪', url: '/',
      });
      return r;
    }],

    // ---- Coach: scheduled push notifications ----
    ['GET', /^\/api\/notifications$/, async (ctx) => {
      requireCoach(ctx);
      return {
        timezone: notifier.timezone,
        notifications: q.notifications.all().map(notificationRow),
        automation: reminders.config(),
        weightAutomation: reminders.weightConfig(),
      };
    }],

    ['POST', /^\/api\/notifications$/, async (ctx) => {
      requireCoach(ctx);
      const b = await readBody(ctx.req);
      const title = textField(b.title, { name: 'Titel', max: 60 });
      const text = textField(b.body, { name: 'Text', max: 240 });
      if (!title || !text) throw new HttpError(400, 'Titel und Text sind Pflicht');
      if (!['all', 'some'].includes(b.audience)) throw new HttpError(400, 'Empfänger fehlen');
      let recipients = [];
      if (b.audience === 'some') {
        if (!Array.isArray(b.recipientIds) || !b.recipientIds.length) throw new HttpError(400, 'Bitte mindestens einen Klienten auswählen');
        recipients = [...new Set(b.recipientIds.map(Number))];
        for (const id of recipients) clientById(id);
      }
      if (!['once', 'daily', 'weekly'].includes(b.schedule)) throw new HttpError(400, 'Ungültige Wiederholung');

      let time = null;
      let weekdays = [];
      let nextRun;
      if (b.schedule === 'once') {
        if (b.sendAt) {
          nextRun = Date.parse(b.sendAt);
          if (!Number.isFinite(nextRun)) throw new HttpError(400, 'Ungültiger Zeitpunkt');
          if (nextRun < Date.now() - 60000) throw new HttpError(400, 'Der Zeitpunkt liegt in der Vergangenheit');
        } else {
          nextRun = Date.now();
        }
      } else {
        if (typeof b.time !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(b.time)) throw new HttpError(400, 'Bitte eine Uhrzeit angeben');
        time = b.time;
        if (b.schedule === 'weekly') {
          weekdays = Array.isArray(b.weekdays) ? [...new Set(b.weekdays.map(Number))].filter((d) => d >= 1 && d <= 7).sort() : [];
          if (!weekdays.length) throw new HttpError(400, 'Bitte mindestens einen Wochentag auswählen');
        }
        nextRun = nextRecurringRun({ schedule: b.schedule, time, weekdays }, Date.now(), notifier.timezone);
      }

      const id = Number(
        q.insertNotification.run(title, text, b.audience, JSON.stringify(recipients), b.schedule, time, JSON.stringify(weekdays), nextRun, b.onlyOpen === true ? 1 : 0)
          .lastInsertRowid
      );
      if (b.schedule === 'once' && !b.sendAt) await notifier.runDue();
      ctx.res.statusCode = 201;
      return { notification: notificationRow(q.notification.get(id)) };
    }],

    ['PATCH', /^\/api\/notifications\/(\d+)$/, async (ctx, [, id]) => {
      requireCoach(ctx);
      const n = q.notification.get(Number(id));
      if (!n) throw new HttpError(404, 'Nicht gefunden');
      const { active, onlyOpen } = await readBody(ctx.req);
      if (onlyOpen !== undefined) {
        if (typeof onlyOpen !== 'boolean') throw new HttpError(400, 'Ungültiger Wert');
        db.prepare('UPDATE notifications SET only_open = ? WHERE id = ?').run(onlyOpen ? 1 : 0, n.id);
        if (active === undefined) return { notification: notificationRow(q.notification.get(n.id)) };
      }
      if (typeof active !== 'boolean') throw new HttpError(400, 'Ungültiger Status');
      if (n.schedule === 'once' && active && (!n.next_run_at || n.last_sent_at)) {
        throw new HttpError(400, 'Einmalige Nachrichten können nach dem Senden nicht erneut aktiviert werden');
      }
      const next = active && n.schedule !== 'once'
        ? nextRecurringRun({ schedule: n.schedule, time: n.time, weekdays: JSON.parse(n.weekdays) }, Date.now(), notifier.timezone)
        : n.next_run_at;
      q.setNotificationActive.run(active ? 1 : 0, next, n.id);
      return { notification: notificationRow(q.notification.get(n.id)) };
    }],

    ['POST', /^\/api\/notifications\/(\d+)\/send$/, async (ctx, [, id]) => {
      requireCoach(ctx);
      const r = await notifier.sendNow(Number(id));
      if (!r) throw new HttpError(404, 'Nicht gefunden');
      return { result: r, notification: notificationRow(q.notification.get(Number(id))) };
    }],

    ['DELETE', /^\/api\/notifications\/(\d+)$/, async (ctx, [, id]) => {
      requireCoach(ctx);
      q.deleteNotification.run(Number(id));
      return { ok: true };
    }],

    // ---- Entries ----
    ['GET', /^\/api\/entries$/, async (ctx) => {
      const c = targetClient(ctx);
      const { from, to } = rangeParams(ctx.url);
      return { entries: q.entries.all(c.id, from, to).map(entryRow) };
    }],

    ['GET', /^\/api\/entries\.csv$/, async (ctx) => {
      const c = targetClient(ctx);
      const { from, to } = rangeParams(ctx.url);
      const lines = ['Datum;Gewicht (kg);Schritte;Schlaf (h);Trainingstag;Kalorienplan eingehalten;Gegessene kcal;Notiz'];
      for (const r of q.entries.all(c.id, from, to)) {
        const num = (v) => (v === null ? '' : String(v).replace('.', ','));
        const yn = (v) => (v === null || v === undefined ? '' : v ? 'ja' : 'nein');
        lines.push(
          [r.date, num(r.weight), r.steps ?? '', num(r.sleep), yn(r.training), yn(r.calories_ok), r.calories ?? '', csvCell(r.note)].join(';')
        );
      }
      const safeName = c.username.replace(/[^a-zA-Z0-9._-]/g, '_');
      ctx.res.writeHead(200, {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="tracker-${safeName}.csv"`,
      });
      ctx.res.end('﻿' + lines.join('\r\n') + '\r\n');
      return undefined;
    }],

    ['PUT', /^\/api\/entries\/(\d{4}-\d{2}-\d{2})$/, async (ctx, [, date]) => {
      const u = requireUser(ctx);
      if (u.role !== 'client') throw new HttpError(403, 'Nur Klienten können Einträge erfassen');
      if (!isValidDate(date)) throw new HttpError(400, 'Ungültiges Datum');
      if (date > maxAllowedDate()) throw new HttpError(400, 'Einträge in der Zukunft sind nicht möglich');
      if (date < minClientDate()) throw new HttpError(400, BACKFILL_MSG);
      const body = await readBody(ctx.req);
      const incoming = {
        weight: numberField(body.weight, { name: 'Gewicht', min: 20, max: 400 }),
        steps: numberField(body.steps, { name: 'Schritte', min: 0, max: 200000, integer: true }),
        sleep: numberField(body.sleep, { name: 'Schlaf', min: 0, max: 24 }),
        note: textField(body.note, { name: 'Notiz', max: 500 }),
        calories_ok: boolField(body.caloriesOk, 'Kalorienplan eingehalten'),
        calories: numberField(body.calories, { name: 'Gegessene Kalorien', min: 0, max: 15000, integer: true }),
        training: boolField(body.training, 'Trainingstag'),
      };
      // "Plan eingehalten" makes a separately entered calorie number meaningless.
      if (incoming.calories_ok === 1) incoming.calories = null;
      // Fields left out keep their saved value; null clears them.
      const existing = q.entry.get(u.id, date) || {};
      const merged = {};
      for (const k of Object.keys(incoming)) merged[k] = incoming[k] !== undefined ? incoming[k] : existing[k] ?? null;
      // left open while weights were logged that day: it is a training day (an explicit "Nein" stays)
      if (merged.training === null && db.prepare(
        'SELECT 1 FROM workouts w JOIN workout_sets s ON s.workout_id = w.id WHERE w.client_id = ? AND w.date = ? LIMIT 1'
      ).get(u.id, date)) merged.training = 1;
      if (Object.values(merged).every((v) => v === null)) {
        q.deleteEntry.run(u.id, date);
        return { entry: null, revoked: u.role === 'client' ? shop.reconcileFor(u.id) : [] };
      }
      q.upsertEntry.run(
        u.id, date, merged.weight, merged.steps, merged.sleep, merged.note,
        merged.calories_ok, merged.calories, merged.training
      );
      // steps or sleep changed by hand: from now on Google Health leaves that day's value alone
      const changed = (k) => incoming[k] !== undefined && incoming[k] !== (existing[k] ?? null);
      if (changed('steps')) db.prepare('UPDATE entries SET steps_manual = 1 WHERE user_id = ? AND date = ?').run(u.id, date);
      if (changed('sleep')) db.prepare('UPDATE entries SET sleep_manual = 1 WHERE user_id = ? AND date = ?').run(u.id, date);
      // corrected values can cost medals: take back what was bought with tokens that no longer exist
      return { entry: entryRow(q.entry.get(u.id, date)), revoked: u.role === 'client' ? shop.reconcileFor(u.id) : [] };
    }],

    ['DELETE', /^\/api\/entries\/(\d{4}-\d{2}-\d{2})$/, async (ctx, [, date]) => {
      const u = requireUser(ctx);
      if (u.role !== 'client') throw new HttpError(403, 'Nur Klienten können Einträge löschen');
      q.deleteEntry.run(u.id, date);
      return { ok: true, revoked: u.role === 'client' ? shop.reconcileFor(u.id) : [] };
    }],
  ];

  const deps = {
    db, notifier, reminders, HttpError, readBody, textField, numberField, requireUser, requireCoach, targetClient, clientById,
    isValidDate, maxAllowedDate, minClientDate, BACKFILL_MSG, localDate, aiClient,
    onPlanApplied: (clientId) => reports && reports.autoPlanMail(clientId),
  };
  metrics = metricsModule(deps);
  const achievements = achievementsModule(deps);
  const ai = aiRoutes(deps);
  const nutrition = nutritionRoutes({ ...deps, parseImage: parseAvatar });
  const google = googleHealth({
    ...deps, appUrl, reconcileFor: (id) => shop.reconcileFor(id),
    ...(googleEnv ? { env: googleEnv } : {}), ...(googleFetch ? { fetchImpl: googleFetch } : {}),
  });
  reports = reportRoutes({ ...deps, mailer, appUrl, planOf: nutrition.planOf, describeProposal, goalsRow, prefsOf });
  shop = shopRoutes({ ...deps, achievements });
  // ---- Coach: backups ----
  if (backups) {
    routes.push(
      ['GET', /^\/api\/admin\/backup$/, async (ctx) => {
        requireCoach(ctx);
        return backups.status();
      }],
      ['POST', /^\/api\/admin\/backup$/, async (ctx) => {
        requireCoach(ctx);
        return backups.run('manual');
      }],
      // the newest backup file (encrypted when BACKUP_KEY is set)
      ['GET', /^\/api\/admin\/backup\/latest$/, async (ctx) => {
        requireCoach(ctx);
        const file = backups.latestPath();
        if (!file) throw new HttpError(404, 'Noch keine Sicherung vorhanden');
        const buf = require('node:fs').readFileSync(file);
        ctx.res.writeHead(200, {
          'Content-Type': 'application/octet-stream', 'Content-Length': buf.length,
          'Content-Disposition': `attachment; filename="${require('node:path').basename(file)}"`, 'Cache-Control': 'no-store',
        });
        ctx.res.end(buf);
        return undefined;
      }],
    );
  }
  routes.push(...privacyRoutes({ ...deps, publicUser }), ...attentionRoutes(deps), ...inviteRoutes({
    ...deps, mailer, appUrl, clientIp, validateUsername, validatePassword, startSession, setEmail: mail.setEmail,
  }), ...google.routes, ...reports.routes, ...mail.routes, ...h2hRoutes({ ...deps, publicUser, achievements }), ...foodlogRoutes({ ...deps, catalog, planOf: nutrition.planOf, reconcileFor: shop.reconcileFor, ...(barcodeLookup ? { barcodeLookup } : {}) }), ...achievements.routes, ...shop.routes, ...nutritionRequestRoutes({ ...deps, autoDraft: ai.autoDraft }), ...ai.routes, ...nutrition, ...trainingRoutes(deps), ...recapRoutes(deps), ...feedbackRoutes(deps), ...designVoteRoutes(deps), ...adventRoutes({ ...deps, timezone: notifier.timezone, reconcileFor: shop.reconcileFor }), ...adminRoutes(deps), ...metrics.routes);
  if (telegram) routes.push(...telegram.routes(deps));

  // App usage for the admin tool: one row per day and user, "last seen" at most once a minute.
  const lastSeenWritten = new Map();
  function recordActivity(user) {
    const now = Date.now();
    if (now - (lastSeenWritten.get(user.id) || 0) < 60000) return;
    lastSeenWritten.set(user.id, now);
    q.setLastSeen.run(user.id);
    q.markActiveDay.run(user.id, localDate(now, notifier.timezone));
  }

  const root = path.resolve(publicDir);

  function serveStatic(req, res, pathname) {
    let rel;
    try {
      rel = decodeURIComponent(pathname);
    } catch {
      rel = '/';
    }
    let file = path.resolve(root, '.' + rel);
    if (file !== root && !file.startsWith(root + path.sep)) file = path.join(root, 'index.html');
    let stat = fs.statSync(file, { throwIfNoEntry: false });
    if (!stat || stat.isDirectory()) {
      // Single-page app: unknown paths fall back to index.html.
      file = path.join(root, 'index.html');
      stat = fs.statSync(file);
    }
    const ext = path.extname(file);
    // Always revalidate, so phones pick up a new version right after a deploy; unchanged files answer 304.
    const etag = `"${stat.size.toString(36)}-${Math.floor(stat.mtimeMs).toString(36)}"`;
    if (req.headers['if-none-match'] === etag) {
      res.writeHead(304, { ETag: etag, 'Cache-Control': 'no-cache' });
      return res.end();
    }
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
      ETag: etag,
    });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  }

  const legal = legalHandler(legalEnv || process.env);
  const idem = {
    get: db.prepare('SELECT status, body FROM idempotency WHERE user_id = ? AND key = ?'),
    put: db.prepare('INSERT OR IGNORE INTO idempotency (user_id, key, status, body, created_at) VALUES (?, ?, ?, ?, ?)'),
    prune: db.prepare('DELETE FROM idempotency WHERE created_at < ?'),
  };
  const idemInFlight = new Set();
  return async function handler(req, res) {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'same-origin');
    // camera only for this app (barcode scanner, workout photo); nothing else
    res.setHeader('Permissions-Policy', 'camera=(self), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    if (secureCookies) res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; connect-src 'self' https://world.openfoodfacts.org; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; frame-ancestors 'none'"
    );

    const url = new URL(req.url, 'http://localhost');
    try {
      if (!url.pathname.startsWith('/api/')) {
        if (req.method !== 'GET' && req.method !== 'HEAD') throw new HttpError(405, 'Methode nicht erlaubt');
        if (legal(req, res, url.pathname)) return undefined; // /datenschutz, /impressum
        return serveStatic(req, res, url.pathname);
      }

      // Mutating API calls must be JSON; together with SameSite=Strict cookies this blocks CSRF.
      if (!['GET', 'HEAD'].includes(req.method)) {
        const ct = String(req.headers['content-type'] || '');
        const hasBody = Number(req.headers['content-length'] || 0) > 0 || req.headers['transfer-encoding'];
        if (hasBody && !ct.startsWith('application/json')) throw new HttpError(415, 'Nur JSON erlaubt');
      }

      const ctx = { req, res, url, user: currentUser(req) };
      if (ctx.user) recordActivity(ctx.user);
      // Offline outbox: the same write may arrive twice (answer lost, sent again later). With an Idempotency-Key the
      // first answer is stored and repeated – the entry, food or message is saved only once.
      const idemRaw = req.method !== 'GET' && ctx.user ? String(req.headers['idempotency-key'] || '') : '';
      const idemKey = /^[A-Za-z0-9_-]{8,80}$/.test(idemRaw) ? idemRaw : '';
      if (idemKey) {
        const hit = idem.get.get(ctx.user.id, idemKey);
        if (hit) {
          res.writeHead(hit.status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Idempotent-Replay': 'true' });
          return res.end(hit.body);
        }
        if (idemInFlight.has(`${ctx.user.id}:${idemKey}`)) throw new HttpError(409, 'Wird gerade gespeichert');
        idemInFlight.add(`${ctx.user.id}:${idemKey}`);
      }
      try {
        for (const [method, re, fn] of routes) {
          const m = url.pathname.match(re);
          if (m && method === req.method) {
            const result = await fn(ctx, m);
            if (result !== undefined) {
              const body = JSON.stringify(result);
              const status = res.statusCode || 200;
              if (idemKey && status < 300) {
                if (Math.random() < 0.02) idem.prune.run(Date.now() - 3 * 864e5);
                idem.put.run(ctx.user.id, idemKey, status, body, Date.now());
              }
              res.writeHead(status, {
                'Content-Type': 'application/json; charset=utf-8',
                'Cache-Control': 'no-store',
              });
              res.end(body);
            }
            return;
          }
        }
      } finally {
        if (idemKey) idemInFlight.delete(`${ctx.user.id}:${idemKey}`);
      }
      throw new HttpError(404, 'Nicht gefunden');
    } catch (err) {
      const status = err instanceof HttpError ? err.status : 500;
      if (status === 500) console.error(err);
      if (res.headersSent) return res.end();
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({ error: status === 500 ? 'Interner Fehler' : err.message }));
    }
  };
}

module.exports = { createApp, isValidDate, _test: { validatePassword, csvCell } };
