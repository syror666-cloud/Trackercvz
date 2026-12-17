'use strict';

// Coach decision support only. No writes, no inferred intake from yes/no answers.
const mean = xs => xs.reduce((a,b) => a+b,0)/xs.length;
function calorieReview(db, id, today) {
  const skip = reason => ({reason});
  const g = db.prepare('SELECT * FROM goals WHERE user_id=?').get(id);
  if (!g?.target_weight || !g.calories_min || !g.calories_max) return skip('Zielgewicht und Kalorienziel hinterlegen.');
  const lo = g.calories_min, hi = g.calories_max;
  const start = new Date(Date.parse(today)-21*86400000).toISOString().slice(0,10);
  const last = db.prepare('SELECT status,proposal FROM checkins WHERE client_id=? ORDER BY id DESC LIMIT 1').get(id);
  if (last?.status === 'open' && JSON.parse(last.proposal || '{}').caloriesMin != null)
    return skip('Eine Kalorienänderung wartet noch auf Bestätigung.');
  const changes = db.prepare('SELECT * FROM goal_history WHERE user_id=? AND (changed_at>=? OR id=(SELECT MAX(id) FROM goal_history WHERE user_id=? AND changed_at<?)) ORDER BY id DESC').all(id,start,id,start);
  for (let i=0; i<changes.length && changes[i].changed_at.slice(0,10)>=start; i++) {
    const prev = changes[i+1];
    if (prev?.calories_min !== lo || prev?.calories_max !== hi || prev?.target_weight !== g.target_weight)
      return skip('Nach einer Zieländerung zuerst 21 volle Tage erfassen.');
  }
  const rows = db.prepare(`SELECT date,weight,calories,steps,training FROM entries WHERE user_id=? AND date>=? AND date<? ORDER BY date`).all(id,start,today);
  const sessions = new Set(db.prepare('SELECT DISTINCT date FROM workouts WHERE client_id=? AND date>=? AND date<?').all(id,start,today).map(x=>x.date));
  const weeks = [0,1,2].map(i=>rows.filter(r=>Math.floor((Date.parse(r.date)-Date.parse(start))/604800000)===i));
  const values = (w,k) => w.map(r=>r[k]).filter(Number.isFinite);
  if (weeks.some(w=>values(w,'weight').length<5 || values(w,'calories').length<6 || values(w,'steps').length<5))
    return skip('Pro Woche mindestens 5 Gewichte, 5 Schrittwerte und 6 kcal-Werte eintragen. Ein Ja zum Plan zählt nicht als kcal-Wert.');
  const kcal = values(rows,'calories');
  const adherence = kcal.filter(v=>v>=lo*.95 && v<=hi*1.05).length/kcal.length;
  if (adherence<.85 || mean(kcal)<lo*.95 || mean(kcal)>hi*1.05) return skip('Kalorien weichen häufig oder im Mittel vom Ziel ab. Erst die Einträge prüfen.');
  const steps = weeks.map(w=>mean(values(w,'steps')));
  if (Math.min(...steps)<=0) return skip('Zuerst die Schrittaufzeichnung prüfen.');
  const training = weeks.map((w,i)=> {
    const days = new Set(w.filter(r=>r.training===1).map(r=>r.date));
    for (const date of sessions) if (Math.floor((Date.parse(date)-Date.parse(start))/604800000)===i) days.add(date);
    return days.size;
  });
  if (Math.max(...steps)>1.3*Math.min(...steps) || Math.max(...training)-Math.min(...training)>1)
    return skip('Aktivität schwankt stark. Erst Schritte und Training besprechen.');
  const weights = weeks.map(w=>mean(values(w,'weight')));
  const [a,b,c] = weights;
  const dir = Math.sign(g.target_weight-a);
  if ((g.target_weight-c)*dir<1 || (values(rows,'weight').at(-1)-g.target_weight)*dir>=0)
    return skip('Zielgewicht fast oder bereits erreicht. Ziel gemeinsam prüfen.');
  const trend = (c-a)/2;
  if (Math.max(Math.abs(b-a),Math.abs(c-b))>a*.003)
    return skip('Kein stabiles Plateau über drei Wochen. Verlauf weiter beobachten.');
  if (dir*trend>=a*.0015) return skip('Gewicht entwickelt sich in Zielrichtung.');
  const delta = dir*100;
  if (lo+delta<1600 || hi+delta>5000 || hi-lo>400) return skip('Zielbereich individuell prüfen.');
  return {lo:lo+delta,hi:hi+delta,delta,trend,weights,training,steps:Math.round(mean(values(rows,'steps'))),
    intake:Math.round(mean(kcal)),days:kcal.length,adherence:Math.round(adherence*100)};
}
module.exports = {calorieReview};
