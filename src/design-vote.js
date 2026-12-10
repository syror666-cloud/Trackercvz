'use strict';

/**
 * Dashboard helpers for the "club" design (the vote on the design is closed; the votes stay in the
 * database and in the personal data export).
 *
 *  GET   /api/coach-note   client: the coach's latest UNREAD message of the last 7 days (for the dashboard; gone once the chat was opened)
 */

const CHOICES = ['club', 'classic'];

function designVoteRoutes({ db, HttpError, requireUser }) {
  const q = {
    coachNote: db.prepare(`SELECT m.body, m.created_at, s.display_name FROM messages m JOIN users s ON s.id = m.sender_id
      WHERE m.client_id = ? AND s.role = 'coach' AND m.read_at IS NULL
        AND m.created_at >= strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-7 days')
      ORDER BY m.id DESC LIMIT 1`),
  };
  const requireClient = (ctx) => {
    const u = requireUser(ctx);
    if (u.role !== 'client') throw new HttpError(403, 'Nur für Klienten');
    return u;
  };

  return [
    ['GET', /^\/api\/coach-note$/, async (ctx) => {
      const u = requireClient(ctx);
      const m = q.coachNote.get(u.id);
      return { note: m ? { body: m.body.length > 280 ? `${m.body.slice(0, 277)}…` : m.body, createdAt: m.created_at, coachName: m.display_name } : null };
    }],
  ];
}

module.exports = { designVoteRoutes, DESIGN_CHOICES: CHOICES };
