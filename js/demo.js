// Verzonnen gegevens voor de demo: vijftien weken, telkens gerekend vanaf vandaag, altijd dezelfde reeks.
import { leeg } from './opslag.js';
import { GROEPEN, TRAINT } from './data.js';
import { plus, maandag, week, verschil, trainingen, somSets, achter, oefeningen, factor } from './reken.js';
/* Een geloofwaardige training: wat nog openstaat in de week, verdeeld over de trainingen die nog komen.
   Nooit minder dan twee sets per spiergroep (één losse set is een rit naar een toestel voor niets), en
   hoogstens MAX sets: dan vallen de groepen weg die later in de week nog passen. */
const MAX = 20;
function voorstel(S, d) {
  const w = week(S, d), P = S.profiel, n = w.tr.filter(t => t.d !== d).length, over = Math.max(1, P.doel - n), uit = {};
  if (n >= P.doel) { for (const [g] of GROEPEN) uit[g] = 0; return uit; }
  const eerst = verschil(trainingen(S)[0]?.d || d, d) >= 10 ? achter(S, d).slice(0, 3) : []; // wat achterloopt, komt als eerste aan de beurt
  const gisteren = trainingen(S).filter(t => t.d === plus(d, -1));
  for (const [g] of GROEPEN) {
    const rest = Math.max(0, (P.budget[g] || 0) - w.sets[g]);
    let s = Math.min(rest, Math.max(2, Math.round(rest / over)));
    if (eerst.includes(g)) s = Math.min(rest, s + 1);
    if (over > 1 && gisteren.some(t => (t.s?.[g] || 0) >= 4)) s = 0; // spiergroep van gisteren krijgt een dag rust
    uit[g] = s;
  }
  const later = GROEPEN.map(([g]) => g).filter(g => uit[g] && over > 1 && (P.budget[g] - w.sets[g]) <= 2 * (over - 1) && !eerst.includes(g)).reverse();
  while (somSets(uit) > MAX && later.length) uit[later.shift()] = 0;
  return uit;
}
/* Verdeel de sets van een spiergroep: tot drie sets één oefening, daarboven twee. Wat je de laatste twee weken het minst deed, gaat
   voor. Een oefening met een mijlpaal komt dubbel zo vaak terug, want kracht groeit vooral in de oefening die je doet. En wat een spier al
   indirect kreeg, telt mee: je achterkant schouder werkt bij elke rugoefening, dus krijgt je zijkant de meeste eigen sets. */
function verdeel(S, s, d) {
  const tr = trainingen(S).filter(t => t.o && t.d < d && t.d >= plus(d, -14)), doel = new Set((S.profiel.mijlpalen || []).map(m => m.o)), uit = {};
  const mee = z => tr.reduce((a, t) => a + Object.entries(t.o).reduce((b, [o, n]) => b + (factor(o, z) < 1 ? n * factor(o, z) : 0), 0), 0), al = o => Math.min(...Object.keys(TRAINT[o]).filter(z => TRAINT[o][z] === 1).map(mee));
  for (const [g] of GROEPEN) { const n = s[g] || 0; if (!n) continue;
    const l = oefeningen(S, g).map((o, i) => [o, tr.reduce((a, t) => a + (t.o[o] || 0), 0) / (doel.has(o) ? 2 : 1) + al(o), i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).slice(0, n > 3 ? 2 : 1);
    l.forEach(([o], i) => { uit[o] = Math.floor(n / l.length) + (i < n % l.length ? 1 : 0); }); }
  return uit;
}
export function demo(d) {
  let z = 41; const kans = () => (z = z * 16807 % 2147483647) / 2147483647;
  const S = leeg(), m0 = maandag(d); let t = 1;
  S.profiel = { ...S.profiel, t: 1, // geen klacht of aandachtspunten: de demo gebruikt de algemene teksten
    mijlpalen: [{ o: 'dbpress', stappen: [18, 20, 22, 24, 26].map(kg => ({ kg, h: 8 })) }, { o: 'pullup', stappen: [{ kg: 0, h: 5 }, { kg: 0, h: 8 }, { kg: 5, h: 6 }] }], actief: [...S.profiel.actief, 'pullup'] };
  S.pz = [{ id: 'p1', van: plus(m0, -49), tot: plus(m0, -43), t: 1 }];
  for (let w = 14; w >= 0; w--) {
    if (w === 7) continue;
    const dagen = kans() < .5 ? [0, 2, 4] : [1, 3, 5]; if (w === 11) dagen.pop();
    if (kans() < .18) dagen.push(6);
    for (const i of dagen) { const dag = plus(m0, -7 * w + i); if (dag >= d) continue;
      const s = voorstel(S, dag), over = Object.values(s).some(x => x) ? s : { borst: 3, schouders: 3, biceps: 3, triceps: 3 };
      if (i === dagen.at(-1)) { if (kans() < .3) over.kuiten = 0; if (kans() < .25) over.buik = 0; if (kans() < .3) over.voor = Math.max(0, (over.voor || 0) - 2);
      if (kans() < .3) over.borst = (over.borst || 0) + 2; if (kans() < .22) over.rug = Math.max(0, (over.rug || 0) - 2); if (kans() < .25) over.biceps = Math.max(0, (over.biceps || 0) - 2); if (kans() < .25) over.triceps = Math.max(0, (over.triceps || 0) - 1); }
      if (w < 3) { over.kuiten = 0; over.achter = i === dagen[0] ? 2 : 0; over.schouders = Math.min(over.schouders || 0, 1); } // laat in de demo iets achterlopen
      S.tr.push({ id: 't' + dag, d: dag, s: over, o: verdeel(S, over, dag), min: 48 + Math.round(kans() * 18), hr: 104 + Math.round(kans() * 16), t: 1 }); }
  }
  const G = (o, ...l) => l.forEach(([w, kg, h]) => S.gw.push({ id: `${o}${w}`, o, d: plus(m0, -7 * w + 2 > 0 ? 0 : -7 * w + 2), kg, h, t: t++ }));
  G('dbpress', [14, 16, 8], [12, 16, 11], [10, 18, 8], [6, 18, 11], [4, 20, 8], [1, 20, 10]);
  G('chestm', [14, 35, 10], [11, 40, 8], [5, 40, 12], [2, 45, 9]);
  G('lateral', [14, 6, 12], [9, 7, 11], [3, 7, 14]);
  G('pulldown', [14, 40, 10], [12, 42.5, 9], [9, 45, 10], [5, 47.5, 10], [2, 50, 9]);
  G('rowm', [14, 35, 10], [10, 40, 9], [4, 42.5, 11]);
  G('curl', [14, 9, 9], [8, 10, 9], [3, 10, 12]);
  G('triceps', [14, 17.5, 12], [9, 20, 11], [2, 22.5, 11]);
  G('legpress', [14, 80, 10], [10, 90, 10], [3, 100, 10]);
  G('legcurl', [13, 30, 11], [6, 32.5, 12]); G('calf', [13, 60, 12], [5, 65, 13]);
  G('pullup', [14, 0, 4], [8, 0, 6], [2, 0, 7]);
  S.gw.push({ id: 'oud1', o: 'pulldown', d: null, kg: 55, h: 10, oud: 1, t: 1 }, { id: 'oud2', o: 'legpress', d: null, kg: 120, h: 8, oud: 1, t: 1 }, { id: 'oud3', o: 'dbpress', d: null, kg: 22, h: 9, oud: 1, t: 1 });
  // Bij elke training hoort een max: het laatste niveau hierboven, met af en toe een herhaling minder.
  for (const T of S.tr) for (const o of Object.keys(T.o)) { const g = S.gw.filter(x => x.o === o && !x.oud && !x.af && x.d <= T.d).sort((a, b) => a.d < b.d ? -1 : 1).at(-1); if (g && g.d !== T.d) S.gw.push({ id: `${o}-${T.d}`, o, d: T.d, kg: g.kg, h: g.h - (g.h > 4 && kans() < .3 ? 1 : 0), af: 1, t: t++ }); }
  S.gw.forEach(g => delete g.af);
  const mnd = n => { const [j, m] = d.split('-').map(Number), x = new Date(j, m - 1 - n, 1, 12); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}`; };
  S.mnd = [[4, 71.2, 'soms', 'gewoon', 'Te weinig tijd'], [3, 71.6, 'soms', 'veel', 'Niets'], [2, 71.5, 'nooit', 'gewoon', 'Op reis of kamp'], [1, 72.3, 'soms', 'veel', 'Niets']].map(([n, gewicht, klacht, energie, rem], i) => ({ id: mnd(n), gewicht, klacht, energie, rem, foto: i !== 2, t: 1 }));
  for (let i = 1; i < 100; i++) S.sl[plus(d, -i)] = Math.round(432 + 34 * Math.sin(i / 9) + (kans() - .5) * 70);
  S.slt = 1;
  return S;
}
