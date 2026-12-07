'use strict';

/**
 * Food diary: what a client actually ate, per day and meal, with kcal and macros.
 * Foods come from the database, from a scanned barcode (Open Food Facts, cached) or are typed in.
 * The day's total is written to the tracker entry's calorie field so the rest of the app sees it.
 */

const MEALS = ['fruehstueck', 'mittag', 'abend', 'snack'];
const OFF_FIELDS = 'product_name,product_name_de,brands,nutriments,serving_size,quantity';
const CACHE_DAYS = 30;
const MISS_DAYS = 2; // unknown products are asked again soon – Open Food Facts grows daily

/** Default lookup against Open Food Facts. Returns null when the product is unknown. */
async function offLookup(code) {
  const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=${OFF_FIELDS}`, {
    headers: { 'User-Agent': 'StayOnTrack/1.0 (fitness coaching app)' },
    signal: AbortSignal.timeout(7000),
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Open Food Facts antwortet mit ${res.status}`);
  const data = await res.json();
  if (!data || data.status !== 1 || !data.product) return null;
  return data.product;
}

const round1 = (v) => Math.round(v * 10) / 10;
const numOrNull = (v) => {
  const n = typeof v === 'string' ? Number(v.replace(',', '.')) : v;
  return typeof n === 'number' && Number.isFinite(n) && n >= 0 ? n : null;
};

/** Turns an Open Food Facts product into our per-100 g/ml shape. */
function productFromOff(p) {
  const n = p.nutriments || {};
  let kcal = numOrNull(n['energy-kcal_100g']);
  if (kcal === null && numOrNull(n['energy_100g']) !== null) kcal = n['energy_100g'] / 4.184; // kJ → kcal
  const name = String(p.product_name_de || p.product_name || '').trim().slice(0, 80);
  const quantity = String(p.quantity || '').toLowerCase();
  const unit = /\d\s*(ml|cl|l)\b/.test(quantity) ? 'ml' : 'g';
  return {
    name: name || null,
    brand: String(p.brands || '').split(',')[0].trim().slice(0, 60) || null,
    kcal: kcal === null ? null : Math.round(kcal),
    protein: numOrNull(n.proteins_100g) === null ? null : round1(n.proteins_100g),
    carbs: numOrNull(n.carbohydrates_100g) === null ? null : round1(n.carbohydrates_100g),
    fat: numOrNull(n.fat_100g) === null ? null : round1(n.fat_100g),
    unit,
    serving: String(p.serving_size || '').slice(0, 40) || null,
  };
}

function foodlogRoutes({ db, HttpError, readBody, textField, numberField, requireUser, targetClient, isValidDate, maxAllowedDate, minClientDate, BACKFILL_MSG, reconcileFor, barcodeLookup = offLookup, catalog = null, planOf = null }) {
  const q = {
    day: db.prepare('SELECT * FROM food_log WHERE client_id = ? AND date = ? ORDER BY id'),
    one: db.prepare('SELECT * FROM food_log WHERE id = ?'),
    insert: db.prepare(`INSERT INTO food_log (client_id, date, meal, name, brand, barcode, food_id, amount, unit, kcal, protein, carbs, fat)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`),
    update: db.prepare('UPDATE food_log SET meal = ?, amount = ? WHERE id = ?'),
    remove: db.prepare('DELETE FROM food_log WHERE id = ?'),
    food: db.prepare('SELECT * FROM foods WHERE id = ?'),
    cached: db.prepare('SELECT * FROM barcode_products WHERE barcode = ?'),
    cache: db.prepare(`INSERT INTO barcode_products (barcode, found, name, brand, kcal, protein, carbs, fat, unit, serving, fetched_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(barcode) DO UPDATE SET found = excluded.found, name = excluded.name, brand = excluded.brand, kcal = excluded.kcal,
        protein = excluded.protein, carbs = excluded.carbs, fat = excluded.fat, unit = excluded.unit, serving = excluded.serving, fetched_at = excluded.fetched_at`),
    goals: db.prepare('SELECT calories_goal, calories_min, calories_max FROM goals WHERE user_id = ?'),
    macroGoals: db.prepare('SELECT protein, carbs, fat FROM macro_goals WHERE user_id = ?'),
    entry: db.prepare('SELECT * FROM entries WHERE user_id = ? AND date = ?'),
    setCalories: db.prepare(`INSERT INTO entries (user_id, date, calories, calories_ok) VALUES (?, ?, ?, NULL)
      ON CONFLICT(user_id, date) DO UPDATE SET calories = excluded.calories, calories_ok = NULL, updated_at = datetime('now')`),
    clearCalories: db.prepare("UPDATE entries SET calories = NULL, updated_at = datetime('now') WHERE user_id = ? AND date = ?"),
    dropEmpty: db.prepare(`DELETE FROM entries WHERE user_id = ? AND date = ? AND weight IS NULL AND steps IS NULL AND sleep IS NULL
      AND note IS NULL AND calories IS NULL AND calories_ok IS NULL AND training IS NULL`),
    favorites: db.prepare('SELECT * FROM food_favorites WHERE client_id = ? ORDER BY name COLLATE NOCASE'),
    favoriteByName: db.prepare('SELECT id FROM food_favorites WHERE client_id = ? AND name = ? AND brand = ?'),
    countFavorites: db.prepare('SELECT COUNT(*) AS n FROM food_favorites WHERE client_id = ?'),
    upsertFavorite: db.prepare(`INSERT INTO food_favorites (client_id, name, brand, barcode, food_id, amount, unit, kcal, protein, carbs, fat)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(client_id, name, brand) DO UPDATE SET barcode = excluded.barcode, food_id = excluded.food_id, amount = excluded.amount,
        unit = excluded.unit, kcal = excluded.kcal, protein = excluded.protein, carbs = excluded.carbs, fat = excluded.fat`),
    deleteFavorite: db.prepare('DELETE FROM food_favorites WHERE id = ? AND client_id = ?'),
    savedMeals: db.prepare('SELECT * FROM saved_meals WHERE client_id = ? ORDER BY name COLLATE NOCASE'),
    savedMeal: db.prepare('SELECT * FROM saved_meals WHERE id = ? AND client_id = ?'),
    countMeals: db.prepare('SELECT COUNT(*) AS n FROM saved_meals WHERE client_id = ?'),
    insertMeal: db.prepare('INSERT INTO saved_meals (client_id, name, items) VALUES (?, ?, ?)'),
    deleteMeal: db.prepare('DELETE FROM saved_meals WHERE id = ? AND client_id = ?'),
  };

  const favRow = (r) => ({
    id: r.id, name: r.name, brand: r.brand || null, barcode: r.barcode, foodId: r.food_id, amount: r.amount, unit: r.unit,
    kcal: r.kcal, protein: r.protein, carbs: r.carbs, fat: r.fat,
  });
  const mealRow = (r) => {
    const items = JSON.parse(r.items);
    const sum = (k) => Math.round(items.reduce((a, i) => a + (i[k] === null || i[k] === undefined ? 0 : (i.amount * i[k]) / 100), 0));
    return { id: r.id, name: r.name, items: items.map((i) => ({ name: i.name, brand: i.brand, amount: i.amount, unit: i.unit })), kcal: sum('kcal'), protein: sum('protein'), carbs: sum('carbs'), fat: sum('fat') };
  };

  const itemTotal = (r, key) => (r[key] === null ? null : round1((r.amount * r[key]) / 100));
  const row = (r) => ({
    id: r.id, date: r.date, meal: r.meal, name: r.name, brand: r.brand, barcode: r.barcode, foodId: r.food_id,
    amount: r.amount, unit: r.unit, per100: { kcal: r.kcal, protein: r.protein, carbs: r.carbs, fat: r.fat },
    kcal: Math.round((r.amount * r.kcal) / 100), protein: itemTotal(r, 'protein'), carbs: itemTotal(r, 'carbs'), fat: itemTotal(r, 'fat'),
  });

  function dayOf(clientId, date) {
    const items = q.day.all(clientId, date).map(row);
    const totals = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
    for (const i of items) for (const k of Object.keys(totals)) totals[k] += i[k] || 0;
    for (const k of Object.keys(totals)) totals[k] = k === 'kcal' ? Math.round(totals[k]) : Math.round(totals[k]);
    const g = q.goals.get(clientId) || {};
    const m = q.macroGoals.get(clientId) || {};
    // What the dashboard shows: the diary – or, with an empty diary, what the daily entry says
    // ("eaten as planned" → the plan's calories and macros; "no, X kcal" → those calories).
    let shown = totals;
    let source = 'diary';
    const e = items.length ? null : q.entry.get(clientId, date);
    if (e && e.calories_ok === 1) {
      const p = plannedDay(clientId, g, m);
      if (p) { shown = p; source = 'plan'; }
    } else if (e && e.calories_ok === 0 && e.calories) {
      shown = { ...totals, kcal: e.calories };
      source = 'entry';
    }
    return {
      date, items, totals, shown, source,
      targets: {
        kcal: g.calories_goal ?? null, kcalMin: g.calories_min ?? null, kcalMax: g.calories_max ?? null,
        protein: m.protein ?? null, carbs: m.carbs ?? null, fat: m.fat ?? null,
      },
    };
  }

  /** A day eaten exactly as planned: the plan's meals, else the calorie goal with the macro goals. */
  function plannedDay(clientId, g, m) {
    const plan = planOf ? planOf(clientId) : null;
    if (plan && plan.totalKcal > 0) {
      return { kcal: Math.round(plan.totalKcal), protein: Math.round(plan.macros.protein), carbs: Math.round(plan.macros.carbs), fat: Math.round(plan.macros.fat) };
    }
    const kcal = g.calories_goal ?? (g.calories_min && g.calories_max ? Math.round((g.calories_min + g.calories_max) / 2) : null);
    if (!kcal) return null;
    return { kcal, protein: m.protein ?? 0, carbs: m.carbs ?? 0, fat: m.fat ?? 0 };
  }

  /** Keeps the tracker's calorie field in step with the diary. */
  function syncCalories(clientId, date) {
    const items = q.day.all(clientId, date);
    if (items.length) {
      q.setCalories.run(clientId, date, Math.round(items.reduce((a, r) => a + (r.amount * r.kcal) / 100, 0)));
    } else if (q.entry.get(clientId, date)) {
      q.clearCalories.run(clientId, date);
      q.dropEmpty.run(clientId, date);
    }
    return reconcileFor ? reconcileFor(clientId) : [];
  }

  function requireClient(ctx) {
    const u = requireUser(ctx);
    if (u.role !== 'client') throw new HttpError(403, 'Nur Klienten führen ein Ernährungstagebuch');
    return u;
  }
  function checkDate(date) {
    if (!isValidDate(date)) throw new HttpError(400, 'Ungültiges Datum');
    if (date > maxAllowedDate()) throw new HttpError(400, 'Einträge in der Zukunft sind nicht möglich');
    if (minClientDate && date < minClientDate()) throw new HttpError(400, BACKFILL_MSG);
  }
  function ownItem(ctx, id) {
    const u = requireClient(ctx);
    const r = q.one.get(id);
    if (!r || r.client_id !== u.id) throw new HttpError(404, 'Eintrag nicht gefunden');
    return { u, r };
  }
  const mealOf = (v, fallback) => {
    if (v === undefined) return fallback;
    if (!MEALS.includes(v)) throw new HttpError(400, 'Unbekannte Mahlzeit');
    return v;
  };
  const amountSpec = { name: 'Menge', min: 1, max: 5000 };
  const per100 = (label, max) => ({ name: `${label} pro 100`, min: 0, max });

  /** The food a request names: from the database (foodId) or typed in / scanned (values per 100 g/ml). */
  function foodFrom(b) {
    if (b.foodId !== undefined && b.foodId !== null) {
      const food = q.food.get(Number(b.foodId));
      if (!food) throw new HttpError(404, 'Lebensmittel nicht gefunden');
      return { name: food.name, brand: null, barcode: null, foodId: food.id, unit: food.unit, kcal: food.kcal, protein: food.protein, carbs: food.carbs, fat: food.fat };
    } else {
      // scanned or typed in: values per 100 g/ml come from the client (prefilled from the barcode lookup, editable)
      const name = textField(b.name, { name: 'Name', max: 80 });
      if (!name) throw new HttpError(400, 'Name fehlt');
      const kcal = numberField(b.kcal, per100('Kalorien', 1000));
      if (kcal === undefined || kcal === null) throw new HttpError(400, 'Kalorien fehlen');
      const barcode = b.barcode === undefined || b.barcode === null || b.barcode === '' ? null : String(b.barcode);
      if (barcode !== null && !/^\d{8,14}$/.test(barcode)) throw new HttpError(400, 'Ungültiger Barcode');
      const unit = b.unit === 'ml' ? 'ml' : 'g';
      const macro = (k, label) => numberField(b[k], per100(label, 100)) ?? null;
      return {
        name, brand: textField(b.brand, { name: 'Marke', max: 60 }) ?? null, barcode, foodId: null, unit, kcal,
        protein: macro('protein', 'Eiweiß'), carbs: macro('carbs', 'Kohlenhydrate'), fat: macro('fat', 'Fett'),
      };
    }
  }

  function cachedProduct(r) {
    return r.found
      ? { found: true, barcode: r.barcode, name: r.name, brand: r.brand, kcal: r.kcal, protein: r.protein, carbs: r.carbs, fat: r.fat, unit: r.unit, serving: r.serving }
      : { found: false, barcode: r.barcode };
  }

  async function lookup(code) {
    // 1. the bundled product database (≈ 320 000 products from DE/AT/CH)
    const hit = catalog && catalog.lookup(code);
    if (hit) return { found: true, source: 'catalog', ...hit };
    // 2. products looked up before or entered by clients
    const c = q.cached.get(code);
    const age = c ? Date.now() - Date.parse(`${c.fetched_at.replace(' ', 'T')}Z`) : Infinity;
    if (c && age < (c.found ? CACHE_DAYS : MISS_DAYS) * 864e5) return cachedProduct(c);
    // 3. live at Open Food Facts
    let p;
    try {
      p = await barcodeLookup(code);
    } catch {
      if (c && c.found) return cachedProduct(c);
      throw new HttpError(502, 'Die Produktdatenbank ist gerade nicht erreichbar. Versuch es gleich nochmal oder trag die Werte selbst ein.');
    }
    const prod = p ? productFromOff(p) : null;
    const ok = Boolean(prod && prod.name && prod.kcal !== null);
    q.cache.run(code, ok ? 1 : 0, prod?.name ?? null, prod?.brand ?? null, prod?.kcal ?? null, prod?.protein ?? null,
      prod?.carbs ?? null, prod?.fat ?? null, prod?.unit ?? 'g', prod?.serving ?? null);
    return cachedProduct(q.cached.get(code));
  }

  return [
    ['GET', /^\/api\/foodlog$/, async (ctx) => {
      const c = targetClient(ctx);
      const date = ctx.url.searchParams.get('date');
      if (!isValidDate(date)) throw new HttpError(400, 'Ungültiges Datum');
      // the day before, per meal – for "wie gestern"
      const prevDate = new Date(Date.parse(`${date}T12:00:00Z`) - 864e5).toISOString().slice(0, 10);
      const prev = {};
      for (const r of q.day.all(c.id, prevDate)) {
        const m = (prev[r.meal] ||= { n: 0, kcal: 0 });
        m.n += 1;
        m.kcal += (r.amount * r.kcal) / 100;
      }
      for (const m of Object.values(prev)) m.kcal = Math.round(m.kcal);
      return { ...dayOf(c.id, date), prev: { date: prevDate, meals: prev } };
    }],

    ['POST', /^\/api\/foodlog$/, async (ctx) => {
      const u = requireClient(ctx);
      const b = await readBody(ctx.req);
      checkDate(b.date);
      const meal = mealOf(b.meal, null);
      if (!meal) throw new HttpError(400, 'Mahlzeit fehlt');
      const amount = numberField(b.amount, amountSpec);
      if (amount === undefined || amount === null) throw new HttpError(400, 'Menge fehlt');
      const f = foodFrom(b);
      // a product typed in for an unknown barcode is remembered, so the next scan finds it
      if (f.barcode && !(catalog && catalog.lookup(f.barcode))) {
        const known = q.cached.get(f.barcode);
        if (!known || !known.found) {
          q.cache.run(f.barcode, 1, f.name, f.brand, f.kcal, f.protein, f.carbs, f.fat, f.unit, known ? known.serving : null);
        }
      }
      const id = Number(q.insert.run(u.id, b.date, meal, f.name, f.brand, f.barcode, f.foodId, amount, f.unit, f.kcal, f.protein, f.carbs, f.fat).lastInsertRowid);
      const revoked = syncCalories(u.id, b.date);
      return { item: row(q.one.get(id)), day: dayOf(u.id, b.date), revoked };
    }],

    ['PATCH', /^\/api\/foodlog\/(\d+)$/, async (ctx, [, id]) => {
      const { u, r } = ownItem(ctx, Number(id));
      const b = await readBody(ctx.req);
      const amount = numberField(b.amount, amountSpec) ?? r.amount;
      q.update.run(mealOf(b.meal, r.meal), amount, r.id);
      const revoked = syncCalories(u.id, r.date);
      return { item: row(q.one.get(r.id)), day: dayOf(u.id, r.date), revoked };
    }],

    ['DELETE', /^\/api\/foodlog\/(\d+)$/, async (ctx, [, id]) => {
      const { u, r } = ownItem(ctx, Number(id));
      q.remove.run(r.id);
      const revoked = syncCalories(u.id, r.date);
      return { day: dayOf(u.id, r.date), revoked };
    }],

    /** Recently eaten foods, for one-tap adding. */
    ['GET', /^\/api\/foodlog\/recent$/, async (ctx) => {
      const u = requireClient(ctx);
      const rows = db.prepare(`SELECT name, brand, barcode, food_id, unit, kcal, protein, carbs, fat, amount, MAX(id) AS last
        FROM food_log WHERE client_id = ? GROUP BY name, COALESCE(brand, '') ORDER BY last DESC LIMIT 12`).all(u.id);
      return {
        recent: rows.map((r) => ({
          name: r.name, brand: r.brand, barcode: r.barcode, foodId: r.food_id, unit: r.unit, amount: r.amount,
          kcal: r.kcal, protein: r.protein, carbs: r.carbs, fat: r.fat,
        })),
      };
    }],

    /** Favourites and own meals, for the add sheet. */
    ['GET', /^\/api\/foodlog\/favorites$/, async (ctx) => {
      const u = requireClient(ctx);
      return {
        favorites: q.favorites.all(u.id).map(favRow),
        meals: q.savedMeals.all(u.id).map(mealRow),
      };
    }],

    /** Mark a food as favourite – from a diary item ({ itemId }) or with its values. Same name + brand updates it. */
    ['POST', /^\/api\/foodlog\/favorites$/, async (ctx) => {
      const u = requireClient(ctx);
      const b = await readBody(ctx.req);
      let f;
      if (b.itemId !== undefined) {
        const r = q.one.get(Number(b.itemId));
        if (!r || r.client_id !== u.id) throw new HttpError(404, 'Eintrag nicht gefunden');
        f = { name: r.name, brand: r.brand, barcode: r.barcode, foodId: r.food_id, amount: r.amount, unit: r.unit, kcal: r.kcal, protein: r.protein, carbs: r.carbs, fat: r.fat };
      } else {
        f = foodFrom(b);
        const amount = numberField(b.amount, amountSpec);
        if (amount === undefined || amount === null) throw new HttpError(400, 'Menge fehlt');
        f.amount = amount;
      }
      if (q.countFavorites.get(u.id).n >= 60 && !q.favoriteByName.get(u.id, f.name, f.brand || '')) {
        throw new HttpError(400, 'Du hast schon 60 Favoriten. Entferne erst einen.');
      }
      q.upsertFavorite.run(u.id, f.name, f.brand || '', f.barcode || null, f.foodId || null, f.amount, f.unit, f.kcal, f.protein ?? null, f.carbs ?? null, f.fat ?? null);
      return { favorites: q.favorites.all(u.id).map(favRow) };
    }],

    ['DELETE', /^\/api\/foodlog\/favorites\/(\d+)$/, async (ctx, [, id]) => {
      const u = requireClient(ctx);
      q.deleteFavorite.run(Number(id), u.id);
      return { favorites: q.favorites.all(u.id).map(favRow) };
    }],

    /** Save what is in one meal of a day as an own meal. */
    ['POST', /^\/api\/foodlog\/meals$/, async (ctx) => {
      const u = requireClient(ctx);
      const b = await readBody(ctx.req);
      if (!isValidDate(b.date)) throw new HttpError(400, 'Ungültiges Datum');
      const meal = mealOf(b.meal, null);
      if (!meal) throw new HttpError(400, 'Mahlzeit fehlt');
      const name = textField(b.name, { name: 'Name', max: 40 });
      if (!name) throw new HttpError(400, 'Bitte gib der Mahlzeit einen Namen.');
      const items = q.day.all(u.id, b.date).filter((r) => r.meal === meal);
      if (!items.length) throw new HttpError(400, 'In dieser Mahlzeit ist noch nichts eingetragen.');
      if (q.countMeals.get(u.id).n >= 30) throw new HttpError(400, 'Du hast schon 30 eigene Mahlzeiten. Entferne erst eine.');
      const data = items.map((r) => ({ name: r.name, brand: r.brand, barcode: r.barcode, foodId: r.food_id, amount: r.amount, unit: r.unit, kcal: r.kcal, protein: r.protein, carbs: r.carbs, fat: r.fat }));
      q.insertMeal.run(u.id, name, JSON.stringify(data));
      return { meals: q.savedMeals.all(u.id).map(mealRow) };
    }],

    ['DELETE', /^\/api\/foodlog\/meals\/(\d+)$/, async (ctx, [, id]) => {
      const u = requireClient(ctx);
      q.deleteMeal.run(Number(id), u.id);
      return { meals: q.savedMeals.all(u.id).map(mealRow) };
    }],

    /**
     * Several foods at once into one meal of a day:
     *  { date, meal, from: { date, meal? } } copies a day (or one meal of it) – "wie gestern";
     *  { date, meal, savedMealId } adds an own meal.
     * With from and no meal, every item keeps its meal; otherwise all land in `meal`.
     */
    ['POST', /^\/api\/foodlog\/copy$/, async (ctx) => {
      const u = requireClient(ctx);
      const b = await readBody(ctx.req);
      checkDate(b.date);
      const meal = mealOf(b.meal, null);
      let items;
      if (b.savedMealId !== undefined) {
        const m = q.savedMeal.get(Number(b.savedMealId), u.id);
        if (!m) throw new HttpError(404, 'Mahlzeit nicht gefunden');
        if (!meal) throw new HttpError(400, 'Mahlzeit fehlt');
        items = JSON.parse(m.items).map((i) => ({ ...i, meal }));
      } else if (b.from && isValidDate(b.from.date)) {
        if (b.from.date === b.date && !meal) throw new HttpError(400, 'Das ist derselbe Tag');
        const fromMeal = mealOf(b.from.meal, null);
        items = q.day.all(u.id, b.from.date)
          .filter((r) => !fromMeal || r.meal === fromMeal)
          .map((r) => ({ name: r.name, brand: r.brand, barcode: r.barcode, foodId: r.food_id, amount: r.amount, unit: r.unit, kcal: r.kcal, protein: r.protein, carbs: r.carbs, fat: r.fat, meal: meal || r.meal }));
      } else {
        throw new HttpError(400, 'Was soll übernommen werden?');
      }
      if (!items.length) throw new HttpError(400, 'Da ist nichts zum Übernehmen.');
      db.exec('BEGIN');
      try {
        for (const i of items.slice(0, 60)) {
          q.insert.run(u.id, b.date, i.meal, i.name, i.brand ?? null, i.barcode ?? null, i.foodId && q.food.get(i.foodId) ? i.foodId : null,
            i.amount, i.unit || 'g', i.kcal, i.protein ?? null, i.carbs ?? null, i.fat ?? null);
        }
        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }
      const revoked = syncCalories(u.id, b.date);
      return { added: Math.min(items.length, 60), day: dayOf(u.id, b.date), revoked };
    }],

    ['GET', /^\/api\/barcode\/(\d{8,14})$/, async (ctx, [, code]) => {
      requireUser(ctx);
      return { product: await lookup(code) };
    }],

    /** Branded products by name (from the bundled product database). */
    ['GET', /^\/api\/products$/, async (ctx) => {
      requireUser(ctx);
      const term = (ctx.url.searchParams.get('q') || '').trim().slice(0, 60);
      if (!catalog || term.length < 2) return { products: [] };
      return { products: catalog.search(term, 25) };
    }],
  ];
}

module.exports = { foodlogRoutes, productFromOff, MEALS };
