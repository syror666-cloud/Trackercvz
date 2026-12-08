'use strict';

/**
 * Advent calendar (1–24 December, three extra doors until the 27th).
 *  - Every door gives tokens for the shop; some also put a one-time item into the fridge that can't be bought.
 *  - A door opens from its day on; missed doors can still be opened until the 27th.
 *  - Clients and the coach (to try it out) have their own calendar; the coach's items go into the test fridge.
 *
 *  GET  /api/advent              { active, today, doors[], opened, tokens }
 *  POST /api/advent/:day/open    opens a door: { door, state }
 */

const LAST_DAY = 27;

/** One-time fridge items, only from the calendar. Same shape as the shop's FLAVORS (pixel art by kind). */
const ADVENT_ITEMS = [
  { key: 'advent_nikolaus', name: 'Ultra Nikolaus', price: 0, rarity: 'epic', exclusive: 'Adventskalender 2026', colors: ['#c8102e', '#8e0b20', '#ffffff', '#f2c230'] },
  { key: 'advent_zimtstern', name: 'Zimtstern-Riegel', kind: 'bar', price: 0, rarity: 'rare', exclusive: 'Adventskalender 2026', colors: ['#8a5a32', '#5e3b1f', '#f4e9d8', '#dcc7a3'] },
  { key: 'advent_lebkuchen', name: 'Lebkuchen-Whey', kind: 'tub', price: 0, rarity: 'legendary', exclusive: 'Adventskalender 2026', colors: ['#6b4226', '#4a2c18', '#f4e9d8', '#c8102e'] },
  { key: 'advent_gluehwein', name: 'Kinderpunsch-Becher', kind: 'cup', price: 0, rarity: 'legendary', exclusive: 'Adventskalender 2026', colors: ['#7a1f3d', '#521329', '#f4e9d8', '#dcc7a3'] },
  { key: 'advent_christkind', name: 'Christkind-Shaker', kind: 'shaker', price: 0, rarity: 'cosmic', exclusive: 'Adventskalender 2026', colors: ['#f4f0e6', '#cdbf9f', '#dcc7a3', '#c29a5b'] },
];

/** kind: gift, tip, challenge, recipe, item. tokens: shop tokens for opening. */
const DOORS = [
  { day: 1, kind: 'gift', tokens: 2, title: 'Adventsstart', text: 'Schön, dass du dabei bist. Ab heute wartet jeden Tag eine Tür auf dich, verpasste kannst du bis zum 27. nachholen.' },
  { day: 2, kind: 'tip', tokens: 1, title: 'Weihnachtsmarkt-Kompass', text: 'Richtwerte: Glühwein ca. 200 kcal, Bratwurst im Brötchen ca. 350 kcal, 100 g gebrannte Mandeln ca. 500 kcal. Plan sie ein, statt sie zu bereuen.' },
  { day: 3, kind: 'challenge', tokens: 1, title: 'Drei helle Tage', text: 'Schaffe heute, morgen und übermorgen jeweils mindestens 8.000 Schritte.' },
  { day: 4, kind: 'recipe', tokens: 1, title: 'Lebkuchen-Overnight-Oats', text: '50 g Haferflocken, 200 g Skyr, 100 ml Milch, ½ TL Lebkuchengewürz, ein geriebener Apfel. Über Nacht kalt stellen. Rund 400 kcal und 35 g Eiweiß.' },
  { day: 5, kind: 'tip', tokens: 1, title: 'Dunkle Morgen', text: 'Im Dezember hilft Licht am Morgen beim Wachwerden: zehn Minuten draußen oder am Fenster, bevor das Handy dran ist.' },
  { day: 6, kind: 'item', tokens: 2, item: 'advent_nikolaus', title: 'Nikolaus', text: 'Die Ultra Nikolaus gibt es in keinem Shop, nur hinter dieser Tür. Und dazu ein Joker: eine Mahlzeit diese Woche ohne Rechnen.' },
  { day: 7, kind: 'challenge', tokens: 1, title: 'Plank-Leiter', text: 'Heute 30 Sekunden Plank, jeden weiteren Tag 10 Sekunden mehr. Am 24. sind es 3:10 Minuten.' },
  { day: 8, kind: 'tip', tokens: 1, title: 'Feiertage ohne Stress', text: 'Ein, zwei Festessen machen keinen Fortschritt kaputt. Entscheidend sind die Tage dazwischen: normal essen, bewegen, schlafen.' },
  { day: 9, kind: 'recipe', tokens: 1, title: 'Protein-Zimtsterne', text: '150 g gemahlene Mandeln, 30 g Vanille-Whey, 1 Eiweiß, 1 TL Zimt, Süße nach Geschmack. Ausstechen, 10 Minuten bei 150 °C. Ca. 45 kcal pro Stern.' },
  { day: 10, kind: 'challenge', tokens: 1, title: 'Wichtel-Duell', text: 'Fordere jemanden aus dem Studio im Head2Head heraus. Ein gewonnenes Duell bringt dir einen Token extra.' },
  { day: 11, kind: 'tip', tokens: 1, title: 'Alkohol und Fortschritt', text: 'Alkohol stört den Tiefschlaf und damit die Erholung. Wenn, dann eher früh am Abend, mit Wasser dazwischen und nicht am Tag vor dem Beintraining.' },
  { day: 12, kind: 'item', tokens: 1, item: 'advent_zimtstern', title: 'Zimtstern-Riegel', text: 'Ein Riegel für deinen Kühlschrank, den es nur im Adventskalender gibt.' },
  { day: 13, kind: 'gift', tokens: 2, title: 'Dritter Advent', text: 'Zwei Token für deinen Sonntag. Gönn dir was Schönes aus dem Kühlschrank.' },
  { day: 14, kind: 'challenge', tokens: 1, title: 'Drei Liter', text: 'Trink heute drei Liter Wasser oder Tee. Heizungsluft trocknet mehr aus, als man denkt.' },
  { day: 15, kind: 'recipe', tokens: 1, title: 'Bratapfel mit Skyr', text: 'Apfel aushöhlen, mit Haferflocken, Zimt und ein paar Nüssen füllen, 25 Minuten bei 180 °C. Mit 150 g Vanille-Skyr servieren. Ca. 300 kcal.' },
  { day: 16, kind: 'tip', tokens: 1, title: 'Training auf Reisen', text: '20 Minuten reichen: Kniebeugen, Liegestütze, Ausfallschritte, Plank. Vier Runden, je 40 Sekunden Arbeit und 20 Sekunden Pause.' },
  { day: 17, kind: 'challenge', tokens: 1, title: '12 Days Workout', text: 'Eine Übung in Runde 1, zwei in Runde 2, bis zwölf. Ohne Geräte, ungefähr 25 Minuten.' },
  { day: 18, kind: 'item', tokens: 1, item: 'advent_lebkuchen', title: 'Lebkuchen-Whey', text: 'Die Weihnachtssorte für deinen Kühlschrank. Gibt es nur hier und nur einmal.' },
  { day: 19, kind: 'tip', tokens: 1, title: 'Der Festtags-Teller', text: 'Erst Gemüse und Eiweiß auf den Teller, dann die Beilagen. Langsam essen und vor dem Nachschlag zehn Minuten warten.' },
  { day: 20, kind: 'item', tokens: 2, item: 'advent_gluehwein', title: 'Vierter Advent', text: 'Ein Kinderpunsch-Becher für den Kühlschrank und zwei Token dazu.' },
  { day: 21, kind: 'challenge', tokens: 1, title: 'Kürzester Tag', text: 'Heute ist Wintersonnenwende. Geh mindestens 30 Minuten raus, solange es hell ist.' },
  { day: 22, kind: 'recipe', tokens: 1, title: 'Protein-Eierpunsch', text: '300 ml Milch, 1 Ei, 20 g Vanille-Whey, Zimt und Muskat. Unter Rühren erwärmen, nicht kochen. Ca. 280 kcal und 30 g Eiweiß.' },
  { day: 23, kind: 'tip', tokens: 1, title: 'Dein Jahr', text: 'Schau dir unter Mehr deinen Monatsrückblick an und schreib deinem Coach, worauf du dieses Jahr stolz bist.' },
  { day: 24, kind: 'item', tokens: 3, item: 'advent_christkind', title: 'Heiligabend', text: 'Frohe Weihnachten! Der Christkind-Shaker ist das seltenste Stück im Kalender. Heute wird nicht gezählt, genieß den Abend.' },
  { day: 25, kind: 'recipe', tokens: 1, title: 'Reste-Bowl', text: 'Was vom Festessen übrig ist, mit Salat, Reis oder Kartoffeln und einem Joghurt-Dressing als leichte Bowl.' },
  { day: 26, kind: 'challenge', tokens: 1, title: 'Verdauungsspaziergang', text: '10.000 Schritte am zweiten Feiertag, gern mit der Familie.' },
  { day: 27, kind: 'tip', tokens: 1, title: 'Ziele für Januar', text: 'Schreib dir ein Ziel für Januar auf und schick es deinem Coach. Letzte Tür, danach verschwindet der Kalender.' },
];

/** Today in the studio's time zone (YYYY-MM-DD). ADVENT_TODAY is only for tests. */
function studioToday(timezone) {
  if (process.env.ADVENT_TODAY) return process.env.ADVENT_TODAY;
  return new Intl.DateTimeFormat('sv-SE', { timeZone: timezone || 'Europe/Berlin' }).format(new Date());
}

/** The calendar of a date: { year, day } while it is shown (1–27 December), else null. */
function adventDay(date) {
  const m = /^(\d{4})-12-(\d{2})$/.exec(date);
  if (!m) return null;
  const day = Number(m[2]);
  return day >= 1 && day <= LAST_DAY ? { year: Number(m[1]), day } : null;
}

function adventRoutes({ db, HttpError, requireUser, timezone, reconcileFor }) {
  const q = {
    opened: db.prepare('SELECT day, tokens, item, opened_at FROM advent_doors WHERE user_id = ? AND year = ? ORDER BY day'),
    open: db.prepare('INSERT OR IGNORE INTO advent_doors (user_id, year, day, tokens, item) VALUES (?, ?, ?, ?, ?)'),
    owns: db.prepare('SELECT 1 FROM fridge_items WHERE client_id = ? AND flavor = ? LIMIT 1'),
    giveItem: db.prepare('INSERT INTO fridge_items (client_id, flavor, cost) VALUES (?, ?, 0)'),
  };
  const itemOf = (key) => ADVENT_ITEMS.find((i) => i.key === key) || null;

  function doorView(d, openedRow) {
    if (!openedRow) return { day: d.day, opened: false };
    return { day: d.day, opened: true, kind: d.kind, title: d.title, text: d.text, tokens: openedRow.tokens, item: openedRow.item ? itemOf(openedRow.item) : null };
  }

  function stateOf(user) {
    const now = adventDay(studioToday(timezone));
    if (!now) return { active: false };
    const rows = new Map(q.opened.all(user.id, now.year).map((r) => [r.day, r]));
    return {
      active: true,
      year: now.year,
      today: now.day,
      lastDay: LAST_DAY,
      doors: DOORS.map((d) => ({ ...doorView(d, rows.get(d.day)), available: d.day <= now.day })),
      opened: rows.size,
      tokens: [...rows.values()].reduce((a, r) => a + r.tokens, 0),
    };
  }

  const allowed = (ctx) => {
    const u = requireUser(ctx);
    if (u.role !== 'client' && u.role !== 'coach') throw new HttpError(403, 'Nicht erlaubt');
    return u;
  };

  return [
    ['GET', /^\/api\/advent$/, async (ctx) => stateOf(allowed(ctx))],

    ['POST', /^\/api\/advent\/(\d{1,2})\/open$/, async (ctx, [, dayStr]) => {
      const u = allowed(ctx);
      const now = adventDay(studioToday(timezone));
      if (!now) throw new HttpError(409, 'Der Adventskalender ist gerade nicht da.');
      const door = DOORS.find((d) => d.day === Number(dayStr));
      if (!door) throw new HttpError(404, 'Diese Tür gibt es nicht');
      if (door.day > now.day) {
        const n = door.day - now.day;
        throw new HttpError(409, `Noch ${n} ${n === 1 ? 'Tag' : 'Tage'} bis Tür ${door.day}.`);
      }
      // the item only if it is not in the fridge yet (it exists once per fridge, like everything else)
      const item = door.item && !q.owns.get(u.id, door.item) ? door.item : null;
      db.exec('BEGIN IMMEDIATE');
      try {
        const fresh = q.open.run(u.id, now.year, door.day, door.tokens, item).changes > 0;
        if (fresh && item) q.giveItem.run(u.id, item);
        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }
      if (u.role === 'client' && reconcileFor) reconcileFor(u.id);
      const state = stateOf(u);
      return { door: state.doors.find((d) => d.day === door.day), state };
    }],
  ];
}

module.exports = { adventRoutes, ADVENT_ITEMS, DOORS, adventDay, studioToday };
