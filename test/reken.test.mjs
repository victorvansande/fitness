import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as R from '../js/reken.js'; import { leeg, voegSamen, tekst, code, leesCode, vul, zetProfiel } from '../js/opslag.js'; import { demo } from '../js/demo.js'; import { lees, csv, tijd, isKracht, nachten, wil } from '../js/fitbit.js'; import { OEF, GROEPEN, PROFIEL, TRAINT, SPIER, REDEN, BRONNEN, KENNIS } from '../js/data.js'; import { VOOR, ACHTER } from '../js/lichaam.js';
const D = '2026-12-23'; // woensdag
const met = (tr = [], extra = {}) => ({ ...leeg(), tr: tr.map((d, i) => ({ id: 't' + i, t: 1, ...(typeof d === 'string' ? { d, s: { borst: 4, rug: 4 } } : d) })), ...extra });

test('datums', () => {
  assert.equal(R.maandag(D), '2026-12-21'); assert.equal(R.maandag('2026-12-27'), '2026-12-21'); assert.equal(R.plus('2026-12-31', 1), '2027-01-01');
  assert.equal(R.verschil('2026-10-24', '2026-10-26'), 2); // over het winteruur heen
  assert.equal(R.vandaag(new Date(2026, 11, 24, 1, 30)), D); assert.equal(R.vandaag(new Date(2026, 11, 24, 4, 1)), '2026-12-24');
});
test('reeks: pauze breekt niets, een gemiste week wel', () => {
  const w = m => [0, 2, 4].map(i => R.plus(m, i));
  const S = met([...w('2026-12-14'), ...w('2026-11-30')]); assert.equal(R.reeks(S, D), 1);
  S.pz = [{ id: 'p', van: '2026-12-07', tot: '2026-12-13', t: 1 }]; assert.equal(R.reeks(S, D), 2); assert.equal(R.langste(S, D), 2);
  S.tr.push(...w('2026-11-02').map((d, i) => ({ id: 'z' + i, d, s: {}, t: 1 }))); assert.equal(R.langste(S, D), 2); assert.equal(R.langste(met(), D), 0);
});
test('elke week telt met het doel van toen', () => {
  const w = (m, n) => [0, 2, 4, 5].slice(0, n).map(i => R.plus(m, i)), wk = i => R.plus('2026-12-21', -7 * i), zet = (S, n) => ({ ...S, profiel: { ...S.profiel, ...R.nieuwDoel(S, n, D) } });
  const S = met([...w(wk(1), 3), ...w(wk(2), 3), ...w(wk(3), 3)]); assert.equal(R.reeks(S, D), 3); assert.deepEqual(R.nieuwDoel(S, 3, D), { doel: 3, doelen: [] });
  // hoger leggen kost je geen week, en deze week telt al met het nieuwe doel
  const H = zet(S, 4); assert.deepEqual(H.profiel.doelen, [{ tot: wk(1), n: 3 }]); assert.equal(R.reeks(H, D), 3); assert.equal(R.langste(H, D), 3); assert.deepEqual([R.doel(H, wk(1)), R.doel(H, D)], [3, 4]);
  // lager leggen maakt een gemiste week niet alsnog vol
  const L = zet(met([...w(wk(1), 2), ...w(wk(2), 3)]), 2); assert.equal(R.reeks(L, D), 0); L.tr.push(...w(wk(0), 2).map((d, i) => ({ id: 'n' + i, d, s: {}, t: 1 }))); assert.equal(R.reeks(L, D), 1);
  // heen en terug tikken laat niets achter, en een doel van vroeger blijft staan
  assert.deepEqual(zet(zet(H, 2), 3).profiel.doelen, []); { const T = { ...H, profiel: { ...H.profiel, doelen: [{ tot: wk(8), n: 2 }, { tot: wk(1), n: 3 }] } }; assert.deepEqual(zet(T, 3).profiel.doelen, [{ tot: wk(8), n: 2 }]); assert.equal(R.doel(T, wk(9)), 2); }
  // is je week al rond, dan gaat een hoger doel pas maandag in
  const V = zet(met([...w(wk(1), 3), ...w(wk(0), 3)]), 4); assert.equal(R.doel(V, D), 3); assert.equal(R.doel(V, R.plus(D, 7)), 4); assert.equal(R.reeks(V, D), 2);
  // het advies legt je weken naast het doel dat toen gold
  const A = met([1, 2, 3, 4, 5].flatMap(i => w(wk(i), 2))); assert.match(R.advies(A, D).kop, /je ritme/); assert.doesNotMatch(R.advies({ ...A, profiel: { ...A.profiel, doel: 4, doelen: [{ tot: wk(1), n: 2 }] } }, D).kop, /je ritme/);
});
test('instellingen: elk onderdeel heeft zijn eigen tijdstempel', () => {
  const P = { ...leeg().profiel, t: 100 }, met2 = p => ({ ...leeg(), profiel: p }), samen = (a, b) => { const x = voegSamen(met2(a), met2(b)).profiel, y = voegSamen(met2(b), met2(a)).profiel; assert.deepEqual(x, y, 'de volgorde maakt niets uit'); return x; };
  const a = zetProfiel(P, { mijlpalen: [{ o: 'dbpress', kg: 30, h: 8 }] }), b = zetProfiel(P, { doel: 4, doelen: [{ tot: '2026-12-14', n: 3 }] }), s = samen(a, b);
  assert.equal(s.mijlpalen.length, 1); assert.equal(s.doel, 4); assert.equal(s.doelen.length, 1); assert.equal(s.t, Math.max(a.t, b.t)); assert.equal(s.tt.budget, 100);
  // je doel en je vroegere doelen horen bij elkaar
  const c = zetProfiel({ ...s, tt: { ...s.tt, doel: 5 } }, { doel: 3, doelen: [] }); assert.deepEqual(samen(b, { ...c, tt: { ...c.tt, doel: b.tt.doel + 1 } }).doelen, []);
  // een oudere versie van de hub zet enkel t: dan telt haar profiel als geheel, en een profiel zonder tt gaat zoals vroeger
  const oud = { ...s, letop: ['rug'], mijlpalen: [], t: s.t + 50 }; assert.deepEqual([samen(s, oud).letop, samen(s, oud).mijlpalen], [['rug'], []]); assert.deepEqual(samen(P, { ...P, doel: 2, t: 101 }), { ...P, doel: 2, t: 101 });
  // een klok die achterloopt, kost geen wijziging
  const v = { ...P, t: Date.now() + 1e7 }, n = zetProfiel(v, { doel: 2 }); assert.equal(samen(v, n).doel, 2);
  assert.deepEqual(vul({ v: 1, tr: [], profiel: { ...s, doel: 'x', doelen: [null, { tot: 'x', n: 3 }, { tot: '2026-12-14', n: 9 }, { tot: '2026-12-14', n: 3 }], tt: 'x' } }).profiel.doelen, [{ tot: '2026-12-14', n: 3 }]);
});
test('kracht, record en volgende stap', () => {
  const S = met(); S.gw = [{ id: 'a', o: 'dbpress', d: '2026-12-01', kg: 22, h: 10, t: 1 }, { id: 'b', o: 'bench', oud: 1, d: null, kg: 70, h: 5, t: 1 }];
  assert.ok(Math.abs(R.e1(S, 'dbpress', 22, 10) - 29.33) < .01); assert.deepEqual(R.volgende(S, 'dbpress'), { kg: 22, h: 11, soort: 'herhaling' });
  S.gw.push({ id: 'c', o: 'dbpress', d: '2026-12-10', kg: 22, h: 12, t: 2 }); assert.deepEqual(R.volgende(S, 'dbpress'), { kg: 24, h: 8, soort: 'gewicht' });
  assert.equal(R.record(S, 'bench').kg, 70); assert.equal(R.nu(S, 'bench'), undefined);
});
test('advies', () => {
  const a = (S, d = D) => R.advies(S, d).stand + ' ' + R.advies(S, d).kop, wk = n => Array.from({ length: n }, (_, w) => [0, 2, 4].map(i => R.plus('2026-12-14', -7 * w + i))).flat();
  assert.match(a(met()), /start/); assert.match(a(met(['2026-12-10'])), /minder Herstart/); assert.match(a(met(['2026-12-21'])), /start/); assert.match(a(met(['2026-12-14', '2026-12-21'])), /gelijk Hou het nog/);
  const S = met(wk(6)); S.gw = [{ id: '1', o: 'dbpress', d: '2026-11-10', kg: 20, h: 8, t: 1 }, { id: '1b', o: 'dbpress', d: '2026-12-14', kg: 20, h: 8, t: 1 }, { id: '2', o: 'pulldown', d: '2026-12-10', kg: 40, h: 8, t: 1 }, { id: '3', o: 'pulldown', d: '2026-12-15', kg: 40, h: 9, t: 1 }];
  assert.match(a(S), /meer Meer voor borst/); assert.deepEqual(R.advies(S, D).doe, { g: 'borst', n: 12 }); assert.ok(!/borst/.test(a({ ...S, gw: S.gw.filter(g => g.id !== '1b') })), 'zonder recente max geen uitspraak over stilstand');
  { const T = structuredClone(S); T.tr.forEach(t => { t.s = { borst: 2, rug: 4 }; }); assert.match(a(T), /gelijk Haal eerst je sets voor borst/, 'geen hoger plan zolang het huidige niet gehaald is'); assert.match(R.advies(T, D).reden[0], /gemiddeld 6 van je 10/); assert.equal(R.advies(T, D).doe, undefined); }
  S.gw.push({ id: '4', o: 'dbpress', d: '2026-12-16', kg: 20, h: 9, t: 2 }); assert.match(a(S), /Verander niets/); assert.match(R.advies(S, D).reden[0], /2 oefeningen gingen/);
  S.mnd = [{ id: '2026-12', klacht: 'vaak', t: 1 }]; assert.match(a(S), /minder Minder duwen/);
  S.mnd = []; for (let i = 0; i < 40; i++) S.sl[R.plus(D, -i)] = i < 7 ? 380 : 450; assert.match(a(S), /gelijk Hou alles/);
  S.sl = {}; S.pz = [{ id: 'p', van: D, tot: '2027-01-03', t: 1 }]; assert.match(a(S), /pauze/);
  assert.match(a(met(wk(6).filter((_, i) => i % 3 === 0))), /Eerst je ritme/);
});
test('samenvoegen: twee toestellen verliezen niets, wissen blijft gewist', () => {
  const a = met(['2026-12-21']), b = structuredClone(a); a.tr.push({ id: 'pc', d: D, s: {}, t: 5 }); b.tr[0] = { ...b.tr[0], x: 1, t: 9 }; b.sl = { [D]: 400 }; b.slt = 3; b.profiel = { ...b.profiel, doel: 4, t: 7 };
  const c = voegSamen(a, b), d = voegSamen(b, a); assert.equal(tekst(c), tekst(d)); assert.equal(R.trainingen(c).length, 1); assert.equal(c.profiel.doel, 4); assert.equal(c.sl[D], 400); assert.equal(tekst(voegSamen(c, c)), tekst(c)); assert.equal(tekst(vul(JSON.parse(tekst(c)))), tekst(c));
});
test('koppelcode', () => { const c = { eigenaar: 'iemand', repo: 'data', sleutel: 'github_pat_xyz_' + 'A9'.repeat(30) }; assert.deepEqual(leesCode('https://x.y/#' + code(c)), c); assert.equal(leesCode('onzin'), null); assert.equal(leesCode('fh1.abc'), null); });
test('fitbit: oude json, nieuwe csv en slaap', () => {
  const j = lees('exercise-0.json', JSON.stringify([{ activityName: 'Weights', startTime: '12/22/26 20:14:03', duration: 3480000, averageHeartRate: 112 }, { activityName: 'Walk', startTime: '12/23/26 01:14:03', duration: 6e5 }]));
  assert.deepEqual(j.tr[0], { id: j.tr[0].id, d: '2026-12-22', u: '20:14', soort: 'Weights', min: 58, hr: 112 }); assert.equal(j.tr[1].d, '2026-12-22'); assert.ok(isKracht('Weights') && !isKracht('Walk'));
  const kop = 'exercise_id,exercise_start,exercise_end,utc_offset,activity_name,log_type,tracker_avg_heart_rate,autodetected_confirmed\r\n';
  const c = lees('UserExercises_2026.csv', kop + '1,2026-07-22T22:30:00Z,2026-07-22T23:26:00Z,+02:00,"Weights, vrij",TRACKER,118,\r\n2,2026-07-20T22:12:07Z,2026-07-20T22:32:32Z,+02:00,HIIT,AUTO_DETECTED,,false\r\n3,2026-07-21T18:00:00Z,2026-07-21T19:00:00Z,+02:00,Workout,AUTO_DETECTED,,true\r\n');
  assert.equal(c.tr.length, 2); assert.deepEqual(c.tr[0], { id: c.tr[0].id, d: '2026-07-22', u: '00:30', soort: 'Weights, vrij', min: 56, hr: 118 });
  const s = lees('UserSleeps_2026.csv', 'sleep_type,minutes_asleep,end_utc_offset,sleep_end\nCLASSIC,581,+01:00,2026-12-18T11:07:00Z\nSTAGES,426,+01:00,2026-12-18T10:58:00Z\nSTAGES,60,+01:00,2026-12-18T15:58:00Z\nCLASSIC,572,+01:00,2026-12-20T23:53:00Z\n');
  assert.deepEqual(nachten(s.sl), { '2026-12-18': 426, '2026-12-21': 572 });
  assert.deepEqual(nachten(lees('sleep-1.json', JSON.stringify([{ dateOfSleep: '2026-12-22', minutesAsleep: 420 }, { dateOfSleep: '2026-12-22', minutesAsleep: 40 }])).sl), { '2026-12-22': 420 });
  assert.ok(wil('Takeout/Google Health/Health Fitness Data_GoogleData/UserSleeps_2026-03-23.csv') && !wil('x/UserSleepStages_2026.csv') && !wil('x/UserSleeps README.txt') && !wil('x/respiratory_rate_sleep_summary_1.csv'));
  assert.equal(csv('a,b\n"x ""y""",2\n')[0].a, 'x "y"'); assert.equal(tijd('gisteren'), null); assert.deepEqual(lees('exercise.json', 'kapot'), { tr: [], sl: [] });
});
test('lichaamskaart: elke set telt per oefening, met het gewicht uit het onderzoek', () => {
  const S = met([{ d: '2026-12-18', o: { bench: 4, rowv: 2, triceps: 2 }, s: { borst: 4, rug: 2, triceps: 2 } }, { d: '2026-12-21', o: { fly: 2, legpress: 4, pulldown: 2 }, s: { borst: 2, rug: 2, voor: 4 } }]), { K } = R.kaart(S, D);
  const k = Object.fromEntries(Object.entries(K).map(([z, x]) => [z, x.som]));
  assert.deepEqual(k, { borst: 6, voorschouder: 2.5, zijschouder: 0, achterschouder: 1, triceps: 4, langekop: 2, biceps: 2, onderarm: 1, lats: 4, bovenrug: 2.5, onderrug: .5, buik: 0, schuin: 0, billen: 2, adductoren: 2, voor: 4, rechtedij: 0, achter: 1, kuiten: 0 });
  for (const z in K) assert.ok(Math.abs(K[z].uit.reduce((a, u) => a + u.sets * u.f, 0) - K[z].eigen - K[z].mee) < 1e-9, z); assert.equal(K.borst.dagen, 2); assert.equal(K.langekop.dagen, 5); assert.equal(K.kuiten.dagen, null);
  // veertien dagen: per week gerekend, zolang er twee weken geschiedenis zijn
  const T = met([{ d: '2026-12-09', o: { curl: 6 }, s: { biceps: 6 } }, { d: '2026-12-22', o: { curl: 4 }, s: { biceps: 4 } }]); assert.equal(R.kaart(T, D, 14).K.biceps.som, 5); assert.equal(R.kaart(T, D, 7).K.biceps.som, 4);
});
test('lichaamskaart: een spier zonder eigen oefening kleurt nooit verder dan de helft', () => {
  for (const z in SPIER) { const o = Object.fromEntries(Object.keys(OEF).filter(x => TRAINT[x][z] !== 1).map(x => [x, 20])), { K } = R.kaart(met([{ d: '2026-12-21', o, s: R.perGroep(o) }]), D); assert.equal(K[z].eigen, 0); assert.ok(K[z].deel <= .5, z);
    const [x] = R.rechtstreeks(z); assert.ok(x, 'geen oefening voor ' + z); assert.equal(R.kaart(met([{ d: '2026-12-21', o: { [x]: 10 }, s: { borst: 1 } }]), D).K[z].deel, 1); }
});
test('de tabel met oefeningen is volledig', () => {
  assert.deepEqual(Object.keys(TRAINT).sort(), Object.keys(OEF).sort()); const kaart = new Set([...VOOR, ...ACHTER].map(x => x[0]).filter(Boolean)); assert.deepEqual([...kaart].sort(), Object.keys(SPIER).sort());
  for (const [o, m] of Object.entries(TRAINT)) { assert.ok(Object.values(m).includes(1), o); for (const [z, v] of Object.entries(m)) { assert.ok(SPIER[z], z); if (v === 1) continue; assert.ok([.5, .25].includes(v[0]) && REDEN[v[1]], o + z); if (v[1] === 's') assert.equal(v[0], .25, o + z); } }
  const tekst = JSON.stringify([KENNIS, SPIER]); for (const [b] of BRONNEN) { const wie = b.split(',')[0], jaar = b.match(/\((\d{4})/)[1]; assert.match(tekst, new RegExp(`${wie}[^;)]*${jaar}|${wie} et al\\., ${jaar}`), wie); }
  for (const [, wie, jaar] of tekst.matchAll(/([A-ZÀ-Ž][\wÀ-ž’-]+(?: [A-Z][\w-]+)?)(?: et al\.)?, (20\d\d|19\d\d)/g)) assert.ok(BRONNEN.some(([b]) => b.startsWith(wie) && b.includes(`(${jaar})`)), wie + jaar);
});
test('vooruitgang kijkt naar je beste van de laatste acht weken', () => {
  const g = l => ({ ...met(), gw: l.map(([d, kg, h], i) => ({ id: 'g' + i, o: 'dbpress', d, kg, h, t: 1 })) });
  assert.deepEqual(R.vooruit(g([['2026-11-01', 20, 8], ['2026-11-05', 20, 9], ['2026-11-12', 20, 9], ['2026-11-20', 20, 8]]), 'dbpress'), { d: '2026-11-05', keer: true, laatst: '2026-11-20' });
  assert.equal(R.vooruit(g([['2026-11-01', 20, 8], ['2026-11-20', 20, 8]]), 'dbpress').keer, false); assert.equal(R.vooruit(met(), 'dbpress').d, undefined);
  assert.equal(R.vooruit(g([['2026-06-01', 30, 8], ['2026-11-01', 20, 8], ['2026-11-08', 20, 9]]), 'dbpress').d, '2026-11-08', 'na een lange pauze telt een nieuw begin');
});
test('een training zonder oefeningen: gelijk verdeeld over je gekozen oefeningen', () => {
  const S = met(); S.profiel = { ...S.profiel, actief: ['dbpress', 'chestm', 'fly', 'curl'] };
  assert.deepEqual(R.oefSets(S, { s: { borst: 3, biceps: 2 } }), { dbpress: 1, chestm: 1, fly: 1, curl: 2 }); assert.ok(R.kaart(met([{ d: '2026-12-21', s: { borst: 3 } }]), D).geschat);
});
test('achterstand volgt je eigen weekplan, los van de kleur', () => {
  const S = met([{ d: '2026-12-18', s: { borst: 4, rug: 2, triceps: 2 } }, { d: '2026-12-21', s: { borst: 6, rug: 2, kuiten: 4 } }]), a = R.achter(S, D); assert.ok(!a.includes('borst') && !a.includes('kuiten') && a.includes('rug') && a.includes('triceps')); assert.deepEqual(R.achter(met(), D), []);
  S.tr.push({ id: 'g', d: '2026-12-22', s: { achter: 4 }, t: 1 }); S.profiel.budget = { ...S.profiel.budget, achter: 10 }; assert.ok(!R.achter(S, D).includes('achter'), 'gisteren getraind, nog aan het herstellen');
});
test('demo is volledig en geldig', () => { for (const d of ['2026-12-21', D, '2027-01-03', '2027-02-28']) { const S = demo(d); assert.ok(S.tr.length > 35); assert.ok(S.tr.every(t => t.d < d)); assert.ok(S.gw.every(g => OEF[g.o] && (g.oud || g.d <= d)), d); assert.ok(R.reeks(S, d) >= 3, d + ' ' + R.reeks(S, d)); assert.ok(R.advies(S, d).kop); } });
test('een beschadigde kopie: wat niet te lezen is, valt weg, de rest blijft', () => {
  const goed = { id: 'a', d: D, o: { bench: 3 }, s: { borst: 3 }, t: 1 }, S = vul({ v: 1, tr: [null, 'x', {}, goed, { id: 'w', x: 1, t: 2 }, { id: 'b', d: 'gisteren', t: 1 }, { id: 'm', d: D, min: '<img>', t: 1 }], gw: [{ id: 'c', o: 'toekomst', d: D, kg: 10, h: 8, t: 1 }, { id: 'd', o: 'bench', oud: 1, d: null, kg: 70, h: 5, t: 1 }, { id: 'e', o: 'bench', d: D, kg: null, h: 5, t: 1 }], mnd: [{ id: '2026-11', gewicht: '70', t: 1 }], pz: [{ id: 'p' }], sl: { [D]: 400, x: 1 }, profiel: { doel: 'veel', actief: null, mijlpalen: [{ o: 'bench' }] } });
  assert.deepEqual(S.tr.map(x => x.id), ['a', 'w']); assert.deepEqual(S.gw.map(x => x.id), ['c', 'd'], 'een onbekende oefening blijft staan'); assert.deepEqual([S.mnd, S.pz, S.sl], [[], [], { [D]: 400 }]); assert.equal(S.profiel.doel, PROFIEL.doel); assert.deepEqual(S.profiel.actief, PROFIEL.actief); assert.deepEqual(S.profiel.mijlpalen, []); assert.ok(R.advies(S, D).kop); assert.deepEqual(vul(null), leeg());
  assert.equal(tekst(vul(JSON.parse(tekst(demo(D))))), tekst(demo(D)), 'een gezonde kopie blijft helemaal gelijk');
});
test('kracht als index begint op 100 en telt per week de beste waarde', () => { const S = met(); S.gw = [['2026-12-08', 20, 8], ['2026-12-10', 20, 7], ['2026-12-15', 22, 8]].map(([d, kg, h], i) => ({ id: 'g' + i, o: 'dbpress', d, kg, h, t: 1 })); assert.deepEqual(R.index(S, R.wekenreeks(S, D, 4)).map(x => x && Math.round(x)), [null, 100, 110, 110]); });
test('de service worker bewaart precies wat de pagina nodig heeft', () => {
  const map = new URL('../', import.meta.url), lijst = [...fs.readFileSync(new URL('sw.js', map), 'utf8').match(/const ALLES = \[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]), al = d => fs.readdirSync(new URL(d + '/', map)).map(f => `${d}/${f}`);
  assert.deepEqual(lijst.filter(f => /\.(js|css|woff2)$/.test(f)).sort(), [...al('js'), ...al('css'), ...al('fonts').filter(f => /woff2$/.test(f))].sort()); for (const f of lijst) assert.ok(fs.existsSync(new URL(f, map)), f);
});
