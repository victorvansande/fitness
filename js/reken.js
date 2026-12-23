// Het rekenwerk: puur, zonder pagina of opslag, zodat test/reken.test.mjs het kan nakijken.
import { GROEPEN, OEF, TRAINT, SPIER, GOED, PLAFOND } from './data.js';

/* ---------- datums ---------- */
export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const datum = s => { const [j, m, d] = s.split('-').map(Number); return new Date(j, m - 1, d, 12); };
export const plus = (s, n) => { const d = datum(s); d.setDate(d.getDate() + n); return iso(d); };
export const verschil = (a, b) => Math.round((datum(b) - datum(a)) / 864e5);
// Een dag loopt tot 4 uur 's nachts: wie na een late training tikt, hoort nog bij de avond ervoor.
export const vandaag = (nu = new Date()) => iso(new Date(nu.getTime() - 4 * 36e5));
export const maandag = s => plus(s, -((datum(s).getDay() + 6) % 7));

/* ---------- lijsten ---------- */
const leeft = l => (l || []).filter(x => !x.x);
export const trainingen = S => leeft(S.tr).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
export const pauzes = S => leeft(S.pz);
export const maanden = S => leeft(S.mnd).sort((a, b) => a.id < b.id ? -1 : 1);
export const inPauze = (S, d) => pauzes(S).some(p => p.van <= d && d <= p.tot);
export const somSets = s => Object.values(s || {}).reduce((a, b) => a + b, 0);

/* ---------- kracht ---------- */
// Epley: een schatting van het gewicht dat je één keer zou kunnen, enkel om met jezelf te vergelijken.
export const lijfgewicht = S => maanden(S).filter(m => m.gewicht).at(-1)?.gewicht || 70;
export const e1 = (S, o, kg, h) => ((OEF[o]?.lijf ? lijfgewicht(S) : 0) + kg) * (1 + h / 30);
export const metingen = (S, o) => leeft(S.gw).filter(g => g.o === o && !g.oud).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : a.t - b.t);
export const nu = (S, o) => metingen(S, o).at(-1);
export function record(S, o) {
  return leeft(S.gw).filter(g => g.o === o).reduce((m, g) => !m || e1(S, o, g.kg, g.h) > e1(S, o, m.kg, m.h) ? g : m, null);
}
/* Wanneer ging een oefening het laatst vooruit: de laatste keer dat je meer haalde dan je beste van de acht weken ervoor.
   Je mag dus elke training een max invullen, ook als hij gelijk blijft of eens lager ligt. */
export function vooruit(S, o) {
  const l = metingen(S, o), k = l.map(x => e1(S, o, x.kg, x.h)); let d = l[0]?.d, keer = false, j = 0;
  for (let i = 1; i < l.length; i++) { while (j < i - 1 && verschil(l[j].d, l[i].d) > 56) j++; if (k[i] > Math.max(...k.slice(j, i)) + 1e-6) { d = l[i].d; keer = true; } }
  return { d, keer, laatst: l.at(-1)?.d };
}
// Eerst herhalingen erbij, dan pas gewicht (Plotkin et al., 2022: beide werken).
export function volgende(S, o) {
  const g = nu(S, o); if (!g) return null;
  const { stap = 2.5, van = 8, tot = 12 } = OEF[o];
  return g.h >= tot ? { kg: g.kg + stap, h: van, soort: 'gewicht' } : { kg: g.kg, h: g.h + 1, soort: 'herhaling' };
}

/* ---------- de week ---------- */
export function week(S, d) {
  const van = maandag(d), tot = plus(van, 6), tr = trainingen(S).filter(t => t.d >= van && t.d <= tot), sets = {};
  for (const [g] of GROEPEN) sets[g] = tr.reduce((a, t) => a + (t.s?.[g] || 0), 0);
  return { van, tot, tr, n: tr.length, sets };
}

/* ---------- sets per oefening ---------- */
// Eén training bewaart haar sets per oefening (o) en opgeteld per spiergroep (s). Een oudere training met enkel s wordt verdeeld.
const VAST = Object.fromEntries(GROEPEN.map(([g]) => [g, Object.keys(OEF).find(o => OEF[o].g === g)]));
export const oefeningen = (S, g) => { const l = S.profiel.actief.filter(o => OEF[o]?.g === g); return l.length || !VAST[g] ? l : [VAST[g]]; };
export const perGroep = o => Object.fromEntries(GROEPEN.map(([g]) => [g, Object.entries(o).reduce((a, [k, n]) => a + (OEF[k]?.g === g ? n : 0), 0)]));
export const factor = (o, z) => [TRAINT[o]?.[z] ?? 0].flat()[0];
// Zonder oefeningen bij een training weet de hub niet welke het waren: dan krijgt elke gekozen oefening van die groep een gelijk deel.
export function oefSets(S, t) {
  if (t.o) return t.o; const uit = {};
  for (const [g, n] of Object.entries(t.s || {})) { const l = oefeningen(S, g); for (const o of l) if (n) uit[o] = n / l.length; }
  return uit;
}
export const actieveSpieren = S => new Set(GROEPEN.flatMap(([g]) => oefeningen(S, g)).concat(oefeningen(S, 'los')).flatMap(o => Object.keys(TRAINT[o]).filter(z => TRAINT[o][z] === 1)));
export const rechtstreeks = z => Object.keys(TRAINT).filter(o => TRAINT[o][z] === 1);

/* Lichaamskaart: gewogen sets per week in de laatste dagen, per spier. Wie net begon, wordt niet afgerekend op dagen van voor
   de start. Vandaag telt pas mee na de training, anders lijkt elke ochtend een achterstand. */
export function kaart(S, d, dagen = 7) {
  const tr = trainingen(S).filter(t => (somSets(t.s) || somSets(t.o)) && t.d <= d), tot = tr.at(-1)?.d === d ? d : plus(d, -1), n = Math.min(dagen, Math.max(7, tr[0] ? verschil(tr[0].d, tot) + 1 : 7)), van = plus(tot, 1 - n), in_ = tr.filter(t => t.d >= van), B = S.profiel.budget, sets = {}, dag = {}, K = {}, G = {};
  for (const t of tr) for (const [o, x] of Object.entries(oefSets(S, t))) if (x) { dag[o] = t.d; if (t.d >= van) sets[o] = (sets[o] || 0) + x * 7 / n; }
  const sinds = l => { const m = l.map(o => dag[o]).filter(Boolean).sort().at(-1); return m ? verschil(m, d) : null; };
  for (const z of Object.keys(SPIER)) {
    const uit = Object.keys(sets).filter(o => factor(o, z)).map(o => ({ o, sets: sets[o], f: factor(o, z), reden: TRAINT[o][z][1], w: sets[o] * factor(o, z) })).sort((a, b) => (b.f === 1) - (a.f === 1) || b.w - a.w);
    const eigen = uit.filter(u => u.f === 1).reduce((a, u) => a + u.w, 0), mee = uit.filter(u => u.f < 1).reduce((a, u) => a + u.w, 0), som = eigen + Math.min(PLAFOND, mee);
    K[z] = { naam: SPIER[z][0], uit, eigen, mee, som, deel: Math.min(1, som / GOED), dagen: sinds(rechtstreeks(z)) };
  }
  for (const [g] of GROEPEN) { const w = in_.reduce((a, t) => a + (t.s?.[g] || 0), 0) * 7 / n, l = tr.filter(t => t.s?.[g]).at(-1); G[g] = { sets: w, doel: B[g] || 0, deel: B[g] ? w / B[g] : 1, dagen: l ? verschil(l.d, d) : null, spieren: Object.keys(SPIER).filter(z => oefeningen(S, g).some(o => TRAINT[o][z] === 1)) }; }
  return { K, G, n, van, tot, leeg: !in_.length, begin: tr[0]?.d, geschat: in_.some(t => !t.o) };
}
// Wat achterloopt op het weekplan: onder 60 % van de geplande sets, het verste eerst. Een spier van gisteren moet nog herstellen en telt niet mee.
export function achter(S, d, dagen = 7) {
  const { G, leeg } = kaart(S, d, dagen); if (leeg) return [];
  return Object.keys(G).filter(g => G[g].doel && G[g].deel < .6 && !(G[g].dagen != null && G[g].dagen < 2 && G[g].sets >= 4)).sort((a, b) => G[a].deel - G[b].deel);
}
/* Je doel kan veranderen, en elke week telt met het doel van toen. `doelen` houdt van elk vroeger doel de laatste week bij waarin het
   gold (haar maandag, oudste eerst), `doel` geldt voor alles daarna. */
export const doel = (S, d) => { const m = maandag(d); return (S.profiel.doelen || []).find(x => x.tot >= m)?.n ?? S.profiel.doel; };
/* Een nieuw doel geldt vanaf deze week. Enkel als die al rond is en de lat hoger gaat, begint het maandag: anders verlies je de schijf die er al
   hangt. Het vertrekt altijd van het doel van vorige week, zodat een paar keer verkeerd tikken niets achterlaat. */
export function nieuwDoel(S, n, d) {
  const m = maandag(d), vorige = plus(m, -7), was = doel(S, vorige), oud = (S.profiel.doelen || []).filter(x => x.tot < vorige);
  return { doel: n, doelen: n === was ? oud : [...oud, { tot: n > was && week(S, m).n >= was ? m : vorige, n: was }] };
}
/* Reeks: weken na elkaar waarin je doel gehaald is. Een week met minstens drie dagen pauze telt niet mee en breekt niets. */
const pauzeWeek = (S, m) => [0, 1, 2, 3, 4, 5, 6].filter(i => inPauze(S, plus(m, i))).length >= 3;
export function reeks(S, d) {
  let m = maandag(d), n = 0;
  if (week(S, m).n >= doel(S, m)) n++;
  for (let i = 0; i < 260; i++) {
    m = plus(m, -7);
    if (week(S, m).n >= doel(S, m)) n++; else if (!pauzeWeek(S, m)) break;
  }
  return n;
}

export function langste(S, d) {
  const tr = trainingen(S); if (!tr.length) return 0;
  let n = 0, top = 0; const eind = maandag(d);
  for (let m = maandag(tr[0].d); m <= eind; m = plus(m, 7)) { if (week(S, m).n >= doel(S, m)) top = Math.max(top, ++n); else if (m !== eind && !pauzeWeek(S, m)) n = 0; }
  return top;
}

/* ---------- slaap ---------- */
export function slaap(S, d) {
  const gem = (van, tot) => { const l = []; for (let i = van; i < tot; i++) { const v = S.sl?.[plus(d, -i)]; if (v) l.push(v); } return l.length >= Math.min(4, tot - van) ? l.reduce((a, b) => a + b, 0) / l.length : null; };
  return { week: gem(0, 7), gewoon: gem(7, 42) };
}

/* ---------- advies: meer, gelijk of minder ----------
   Vaste regels, in volgorde: het eerste wat van toepassing is, bepaalt het advies. */
export const naam = g => GROEPEN.find(x => x[0] === g)?.[1] || g;
const een = x => String(Math.round(x * 10) / 10).replace('.', ',');
const rij = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' en ' + l.at(-1);
export function advies(S, d) {
  const P = S.profiel, tr = trainingen(S), laatste = tr.filter(t => t.d <= d).at(-1);
  if (inPauze(S, d)) return { stand: 'pauze', kop: 'Je staat op pauze.', reden: ['Wat je hebt, blijft bij één training per week al voor het grootste deel behouden. Je reeks loopt gewoon door.'] };
  if (!laatste) return { stand: 'start', kop: 'Begin rustig.', reden: ['Doe in je eerste week ongeveer de helft van je geplande sets, met gewichten waarbij je er nog drie zou kunnen.'] };
  const gat = verschil(laatste.d, d);
  if (verschil(tr[0].d, d) < 7) return { stand: 'start', kop: 'Begin rustig.', reden: ['Dit is je eerste week. Ongeveer de helft van je geplande sets volstaat. Neem gewichten waarbij je er nog drie zou kunnen.'] };
  if (gat >= 10) {
    const p = gat >= 28 ? 80 : 90;
    return { stand: 'minder', kop: 'Herstart met minder.', reden: [`Je laatste training was ${gat} dagen geleden. Neem ongeveer ${p} % van je gewichten en de helft van de sets. Na een week zit je doorgaans weer op je oude schema.`] };
  }
  const m = maanden(S).at(-1), vers = m && verschil(m.id + '-01', d) < 62;
  if (vers && m.klacht === 'vaak') return { stand: 'minder', kop: 'Minder duwen deze maand.', reden: [`Je gaf aan dat je vaak last had${P.klacht ? ` van je ${P.klacht}` : ' van een gewricht'}. Doe daarom ongeveer een derde minder sets voor borst, schouders en triceps, en laat elke oefening vallen die pijn doet.`, 'Blijft het duren, laat er dan een arts of kinesist naar kijken.'] };
  const sl = slaap(S, d);
  if (sl.week && (sl.week < 360 || sl.gewoon && sl.week < sl.gewoon - 45)) return { stand: 'gelijk', kop: 'Hou alles gelijk.', reden: [`Je sliep deze week gemiddeld ${uur(sl.week)}${sl.gewoon ? `, tegenover ${uur(sl.gewoon)} gewoonlijk` : ''}. Train gerust, maar verhoog je gewichten pas als je weer uitgeslapen bent.`] };
  const wk = [1, 2, 3, 4].map(i => week(S, plus(d, -7 * i))).filter(w => !pauzeWeek(S, w.van)), begonnen = tr[0] && verschil(tr[0].d, d) >= 28;
  if (!begonnen) return { stand: 'gelijk', kop: 'Hou het nog even gelijk.', reden: ['Na vier weken zijn er genoeg gegevens om iets over je vooruitgang te zeggen. Tot dan volstaat het om je trainingen te halen.'] };
  const gem = wk.reduce((a, w) => a + w.n, 0) / (wk.length || 1), toen = wk.map(w => doel(S, w.van)), lat = toen.length ? somSets(toen) / toen.length : P.doel;
  if (gem < lat - .75) return { stand: 'gelijk', kop: 'Eerst je ritme.', reden: [`Je trainde de voorbije vier weken gemiddeld ${een(gem)} keer per week, bij een doel van ${new Set(toen).size > 1 ? 'gemiddeld ' : ''}${een(lat)}. Extra sets hebben pas zin als dat ritme er is.`] };
  const stil = {};
  // Stilstand telt enkel waar je onlangs nog een max invulde. Zonder cijfers weet de hub het niet, en dan zegt hij ook niets.
  const V = P.actief.filter(o => OEF[o]).map(o => ({ o, g: OEF[o].g, ...vooruit(S, o) })).filter(v => v.d), recent = v => verschil(v.d, d) < 35;
  for (const v of V) if (P.budget[v.g] && !recent(v) && verschil(v.laatst, d) < 35) (stil[v.g] ??= []).push(OEF[v.o].n);
  const loopt = V.filter(v => v.keer && recent(v)).length, vast = Object.keys(stil).filter(g => !V.some(v => v.g === g && recent(v)));
  if (vast.length) {
    const gw = maanden(S).filter(x => x.gewicht), eerder = gw.filter(x => verschil(x.id + '-01', (gw.at(-1)?.id || x.id) + '-01') >= 55).at(-1);
    if (vast.length >= 3 && eerder && gw.at(-1).gewicht - eerder.gewicht < .5) return { stand: 'gelijk', kop: 'Extra sets helpen hier weinig.', reden: [`Je komt trouw, maar ${rij(vast.map(g => naam(g).toLowerCase()))} staan al vijf weken stil en je gewicht ook. Dan is energie waarschijnlijk de rem.`] };
    // Een hoger weekplan heeft pas zin als je het huidige haalt (zelfde maat als het vinkje bij de golven: 90 %).
    const deed = g => wk.reduce((a, w) => a + w.sets[g], 0) / (wk.length || 1), haalt = g => deed(g) >= .9 * P.budget[g];
    const g = vast.find(x => haalt(x) && P.budget[x] < 16), k = vast.find(x => !haalt(x)), stil_ = g => `Je komt trouw, en toch ${/kuiten|schouders/.test(g) ? 'staan' : 'staat'} ${naam(g).toLowerCase()} al minstens vijf weken stil.`;
    if (g) return { stand: 'meer', kop: `Meer voor ${naam(g).toLowerCase()}.`, reden: [`${stil_(g)} Twee sets per week extra is dan een redelijke stap.`], doe: { g, n: P.budget[g] + 2 } };
    if (k) return { stand: 'gelijk', kop: `Haal eerst je sets voor ${naam(k).toLowerCase()}.`, reden: [`${stil_(k)} Je deed er de voorbije vier weken gemiddeld ${een(deed(k))} van je ${P.budget[k]} geplande sets.`] };
  }
  return { stand: 'gelijk', kop: 'Verander niets.', reden: [loopt ? `Je haalt je trainingen en ${loopt === 1 ? 'één oefening ging' : `${loopt} oefeningen gingen`} de voorbije vijf weken vooruit. Zolang dat zo is, hoeft er niets bij.` : 'Je haalt je trainingen. Vul bij elke training je max in, dan volgt de hub je vooruitgang.'] };
}
export const uur = m => { const t = Math.round(m); return `${Math.floor(t / 60)}u ${String(t % 60).padStart(2, '0')}`; };

/* ---------- verloop ---------- */
export function wekenreeks(S, d, n) { const m = maandag(d); return Array.from({ length: n }, (_, i) => { const w = week(S, plus(m, -7 * (n - 1 - i))); return { ...w, pauze: pauzeWeek(S, w.van) }; }); }
// Kracht als index: elke oefening tegenover haar eerste meting, daarna het gemiddelde. Per week telt de beste waarde, zoals bij de lijntjes per oefening.
export function index(S, weken) {
  const L = S.profiel.actief.map(o => [o, metingen(S, o)]).filter(([, l]) => l.length > 1);
  return weken.map(w => { const v = L.map(([o, l]) => { const g = l.filter(x => x.d <= w.tot), van = g.length && maandag(g.at(-1).d); return van ? 100 * Math.max(...g.filter(x => x.d >= van).map(x => e1(S, o, x.kg, x.h))) / e1(S, o, l[0].kg, l[0].h) : null; }).filter(x => x); return v.length >= Math.max(1, L.length / 2) ? v.reduce((a, b) => a + b, 0) / v.length : null; });
}
export function mijlpaal(S, m) {
  const g = nu(S, m.o), haal = x => g && (g.kg > x.kg || g.kg === x.kg && g.h >= x.h || metingen(S, m.o).some(y => y.kg > x.kg || y.kg === x.kg && y.h >= x.h));
  const s = m.stappen.map(x => ({ ...x, klaar: !!haal(x) }));
  return { ...m, stappen: s, volgende: s.find(x => !x.klaar) };
}
