// De pagina: tekent alles uit één toestand (S) en schrijft elke wijziging meteen weg.
import { ADRES, GROEPEN, LOS, KLEUR, OEF, SPIER, REDEN, GOED, MIN, PLAFOND, KENNIS, BRONNEN, KNELPUNT } from './data.js';
import * as R from './reken.js';
import * as O from './opslag.js';
import { golf, kalender, lijn, vonk, kort, letter } from './grafiek.js';
import { demo as maakDemo } from './demo.js';
import { VOOR, ACHTER, figuur, kleur } from './lichaam.js';

const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const nl = x => String(Math.round(x * 100) / 100).replace('.', ','), getal = s => { const n = parseFloat(String(s).replace(',', '.')); return isFinite(n) ? n : null; };
const meer = (n, een, veel) => `${n} ${n === 1 ? een : veel}`, WOORD = ['Nul', 'Eén', 'Twee', 'Drie', 'Vier', 'Vijf', 'Zes'];
const lang = d => R.datum(d).toLocaleDateString('nl-BE', { weekday: 'long', day: 'numeric', month: 'long' });
const maandnaam = (id, jaar) => R.datum(id + '-01').toLocaleDateString('nl-BE', { month: 'long', ...(jaar ? { year: 'numeric' } : {}) });
const hoofd = s => s[0].toUpperCase() + s.slice(1);
// Een prestatie zoals je ze in de zaal zegt: 10 × 24 kg.
const prest = (o, kg, h) => OEF[o].lijf && !kg ? `${h}\u00a0herhalingen` : `${h}\u00a0×\u00a0${OEF[o].lijf ? '+' : ''}${nl(kg)}\u00a0kg`;
const KRUIS = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m2 2 12 12M14 2 2 14"/></svg>', VINK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';

const voorproef = 'voorproef' in document.documentElement.dataset, forceerDemo = voorproef || new URLSearchParams(location.search).has('demo');
const verhuisd = !!ADRES && !forceerDemo && location.hostname.endsWith('.github.io');
let S, demo, koppel = null, vd = R.vandaag(), concept = null, stand = '', bezig = false, nogEens = false, timer, vondst = null;

/* ---------- start ---------- */
function begin() {
  koppel = forceerDemo ? null : O.koppeling(); const l = forceerDemo ? null : O.lokaal();
  demo = !koppel && !l; S = demo ? maakDemo(vd) : l || O.leeg(); concept = demo ? null : O.concept();
  document.documentElement.classList.toggle('is-demo', demo); $('#demo-label').hidden = !demo;
  $('#begin').innerHTML = verhuisd ? verhuisTekst() : demo && !forceerDemo ? beginTekst() : ''; if (!demo && !koppel && !O.kopie()) onthoudKopie(0);
  $('#voet').textContent = demo ? 'Alle cijfers op deze pagina zijn verzonnen. Wat je aantikt, wordt niet bewaard.' : koppel ? 'Je gegevens staan enkel op je eigen toestellen en in je privé-repo.' : 'Je gegevens staan enkel op dit toestel.';
}
/* ---------- bewaren en gelijkzetten ---------- */
const DICHT = 'Bewaren lukt niet. De opslag van dit toestel is vol of afgesloten, zoals in een privévenster.';
function bewaar(boodschap, terug) {
  const gelukt = demo || O.bewaarLokaal(S); if (koppel && !demo) { O.vuil(true); clearTimeout(timer); timer = setTimeout(gelijk, 1200); }
  teken(); if (!gelukt) toast(DICHT); else if (boodschap) toast(boodschap, terug);
}
const FOUT = { offline: 'Geen verbinding, je wijzigingen staan klaar', sleutel: 'De sleutel is verlopen of ongeldig', geweigerd: 'GitHub weigert de sleutel', weg: 'De repo is niet gevonden', openbaar: 'Die repo is openbaar', server: 'GitHub antwoordt niet', conflict: 'Gelijkzetten lukt niet, probeer later', bestand: 'Het databestand is beschadigd' };
async function gelijk() {
  if (!koppel || demo) return; if (bezig) { nogEens = true; return; }
  bezig = true; zetStand('Gelijkzetten');
  try { await O.zetGelijk(koppel, () => S, s => { S = s; O.bewaarLokaal(S); if (!document.activeElement?.matches('input,textarea') && !$('#venster').open) teken(); }); O.vuil(false); zetStand('Gelijkgezet om ' + new Date().toLocaleTimeString('nl-BE', { hour: '2-digit', minute: '2-digit' })); }
  catch (e) { zetStand(FOUT[e.soort] || 'Gelijkzetten lukt niet'); }
  bezig = false; if (nogEens) { nogEens = false; gelijk(); }
}
function zetStand(t) { stand = t; $('#stand').textContent = t; const e = $('#i-stand'); if (e) e.textContent = t; }

function toast(t, terug) {
  const e = $('#toast'); e.textContent = t; clearTimeout(e._t);
  if (terug) { const b = document.createElement('button'); b.textContent = 'Ongedaan maken'; b.onclick = () => { e.classList.remove('op'); terug(); }; e.append(b); }
  e.classList.add('op'); e._t = setTimeout(() => e.classList.remove('op'), terug ? 8000 : 4500);
}

/* ---------- wijzigen: elk item krijgt een nieuwe tijdstempel ----------
   Altijd later dan de versie die het vervangt: loopt de klok van dit toestel achter op die van een ander, dan zou de oude versie anders winnen. */
const zet = (k, item) => { const i = S[k].findIndex(x => x.id === item.id), n = { ...item, t: O.later(S[k][i]?.t) }; if (i < 0) S[k].push(n); else S[k][i] = n; };
const wis = (k, id) => zet(k, { id, x: 1 });
const profiel = o => { S.profiel = O.zetProfiel(S.profiel, o); };
const terugNaar = (k, id, oud) => () => { oud ? zet(k, oud) : wis(k, id); bewaar('Teruggezet.'); };
const zoek = (k, id) => S[k].find(x => x.id === id && !x.x);
const training = d => R.trainingen(S).find(t => t.d === d);
const heeft = t => t && (R.somSets(t.s) || R.somSets(t.o)) ? t : null, klaar = d => heeft(training(d)); // een training zonder oefeningen telt voor je week, maar wacht nog op invullen
const klein1 = s => s[0].toLowerCase() + s.slice(1);

/* ---------- de training loggen ----------
   Starten, oefeningen aantikken, eindigen. Per oefening enkel het aantal sets en de beste set. Wat je vorige keer deed, staat al ingevuld,
   dus je past enkel aan wat anders was. Tot je eindigt, staat alles in een concept op dit toestel: Safari herlaadt een pagina die je
   tussen twee sets even verlaat. Hetzelfde formulier dient om een andere dag aan te vullen of een training aan te passen. */
// De max die al bij die dag staat, gaat voor op die van de vorige keer: anders zou aanvullen een eerder genoteerde max wissen.
const begin_ = (o, d) => zoek('gw', `${o}-${d}`) || vorigeKeer(o, d).g;
function vorigeKeer(o, d) { const t = R.trainingen(S).filter(t => t.d < d && t.o?.[o]).at(-1), g = R.metingen(S, o).filter(x => x.d < d).at(-1); return { n: t?.o[o], g }; }
function vorm(d, extra) {
  const t = klaar(d), l = t ? Object.entries(R.oefSets(S, t)).filter(([o, n]) => n && OEF[o]).map(([o, n]) => { const g = zoek('gw', `${o}-${d}`); return { o, n: Math.max(1, Math.round(n)), h: g ? String(g.h) : '', kg: g ? nl(g.kg) : '' }; }) : [];
  return { d, l, open: null, ...extra };
}
function nieuwConcept(c) { concept = c; hou(); teken(); scrollTo({ top: 0, behavior: 'instant' }); $('#v-titel').focus({ preventScroll: true }); }
const hou = () => { if (!demo) O.concept(concept); };
const som = () => concept.l.reduce((a, x) => a + x.n, 0);
const kort1 = x => `${meer(x.n, 'set', 'sets')}${x.h ? `, ${prest(x.o, getal(x.kg) || 0, x.h)}` : ''}`;
const opwarming = () => `<details class="panel tips"><summary>Opwarming en aandachtspunten</summary><ul class="lijst">${(S.profiel.letop.length ? S.profiel.letop : ['Stop met één tot drie herhalingen over.', 'Eerst herhalingen erbij, dan pas gewicht.', 'Rust ruim een minuut tussen twee zware sets.']).map(l => `<li>${esc(l)}</li>`).join('')}</ul><h3>Opwarmen voor je schouders</h3><ul class="lijst"><li>Eén set van 15 face pulls of reverse flyes, licht.</li><li>Eén set van 10 lateral raises met de helft van je gewicht.</li><li>Van je eerste oefening één set op de helft en één op driekwart van je gewicht.</li></ul><p class="what">Dit is een gangbare opbouw. Dat ze pijn voorkomt, is niet bewezen.</p></details>`;
function tekenSessie() {
  const e = $('#sessie'), c = concept; e.hidden = !c; e.className = c?.l.length ? '' : 'leeg'; if (!c) { e.innerHTML = ''; return; }
  const in_ = new Set(c.l.map(x => x.o)), over = [...GROEPEN, LOS].flatMap(([g]) => S.profiel.actief.filter(o => OEF[o]?.g === g && !in_.has(o))), op = new Set(c.start ? R.achter(S, vd) : []), stippel = over.some(o => op.has(OEF[o].g));
  const stap = (v, label, waarde, wat) => `<div class="stap"><label for="w${v}">${label}</label><div class="pm"><button data-doe="stap" data-v="${v}" data-n="-1" data-f="w${v}-" aria-label="${wat} minder">−</button><input id="w${v}" data-f="w${v}" data-v="${v}" type="text" inputmode="${v === 2 ? 'decimal' : 'numeric'}" autocomplete="off" value="${esc(waarde)}" placeholder="–"><button data-doe="stap" data-v="${v}" data-n="1" data-f="w${v}+" aria-label="${wat} meer">+</button></div></div>`;
  const kaartje = x => { const X = OEF[x.o], v = vorigeKeer(x.o, c.d); return c.open !== x.o
    ? `<li class="oefk" style="--k:${KLEUR[X.g]}"><button data-doe="open" data-o="${x.o}" data-f="open-${x.o}" aria-expanded="false"><span class="nm">${X.n}</span><span class="wat">${kort1(x)}</span></button></li>`
    : `<li class="oefk open" style="--k:${KLEUR[X.g]}"><div class="okop"><button data-doe="open" data-o="${x.o}" data-f="open-${x.o}" aria-expanded="true"><span class="nm">${X.n}</span></button><button class="kruis" data-doe="weg" data-o="${x.o}" aria-label="${X.n} uit deze training halen">${KRUIS}</button></div>${stap(0, 'Sets', x.n, 'Een set')}${stap(1, 'Max reps', x.h, 'Een herhaling')}${stap(2, X.lijf ? 'Extra kg' : X.kant ? 'Kg per hand' : 'Kg', x.kg, `${nl(X.stap)} kg`)}<p class="what">${v.n || v.g ? `Vorige keer: ${[v.n && meer(v.n, 'set', 'sets'), v.g && prest(x.o, v.g.kg, v.g.h)].filter(Boolean).join(', ')}.` : zoek('gw', `${x.o}-${c.d}`) ? 'Deze max noteerde je al op die dag.' : `Je eerste keer. Vul de beste set van ${c.d === vd ? 'vandaag' : 'die dag'} in.`}</p></li>`; };
  e.innerHTML = `<div class="log">${c.anders ? `<div class="datum"><label class="lab" for="s-d">Dag</label><input id="s-d" type="date" max="${vd}" value="${c.d}"></div>` : ''}${c.l.length ? `<ol class="oefl">${c.l.map(kaartje).join('')}</ol>` : ''}${!c.start && training(c.d) ? '<button class="link" data-doe="dag-weg" data-f="dag-weg">Wis deze training</button>' : ''}</div>
  <div class="panel kies"><h2>${c.l.length ? 'Volgende oefening' : c.start ? 'Waarmee begin je?' : 'Wat deed je?'}</h2>${over.length ? `<div class="knoppen">${over.map(o => { const g = begin_(o, c.d); return `<button data-doe="erbij" data-o="${o}" data-f="erbij-${o}" style="--k:${KLEUR[OEF[o].g]}"${op.has(OEF[o].g) ? ' class="op"' : ''}><span class="nm">${OEF[o].n}</span><small>${g ? prest(o, g.kg, g.h) : 'nog geen max'}</small></button>`; }).join('')}</div>` : '<p class="what">Al je oefeningen staan in deze training.</p>'}${stippel ? '<p class="what sleutel"><i aria-hidden="true"></i>Kreeg deze week nog weinig</p>' : ''}<button class="link" data-doe="kies" data-f="kies2">Oefening toevoegen of wegdoen</button></div>
  ${c.start ? opwarming() : ''}<div class="eind">${c.l.length ? `<button class="kn vol groot" data-doe="eindig" data-f="eindig">${c.start ? `${VINK}Eindig training` : 'Bewaren'}</button>` : '<button class="link" data-doe="eindig" data-f="eindig">Enkel meetellen, de oefeningen vul ik later in</button>'}</div>`;
  tekenKop();
}
function tekenKop() {
  const c = concept, n = c.l.length;
  $('#v-over').innerHTML = `${c.start ? `${c.d === vd ? 'Begonnen' : `${hoofd(lang(c.d))}, begonnen`} om ${new Date(c.start).toLocaleTimeString('nl-BE', { hour: '2-digit', minute: '2-digit' })}` : hoofd(lang(c.d))}<button class="link" data-doe="annuleer" data-f="annuleer">Annuleren</button>`;
  $('#v-titel').textContent = n ? `${meer(n, 'oefening', 'oefeningen')}, ${meer(som(), 'set', 'sets')}` : c.start ? 'Je training loopt' : c.anders ? 'Een andere dag invullen' : 'Je training invullen';
}
// Eén waarde bijstellen zonder alles opnieuw te tekenen, anders klapt het toetsenbord op een iPhone dicht.
function bij(v, w) { const x = concept.l.find(x => x.o === concept.open); if (!x) return; if (v === 0) x.n = Math.max(1, Math.min(20, Math.round(getal(w) || 1))); else x[v === 1 ? 'h' : 'kg'] = String(w).trim(); hou(); tekenKop(); }
function eindig() {
  const c = concept, max = {}, fout = x => { c.open = x.o; tekenSessie(); $(getal(x.h) >= 1 ? '#w2' : '#w1').focus(); toast(`Vul bij ${klein1(OEF[x.o].n)} herhalingen en kg in, of laat beide leeg.`); };
  for (const x of c.l) { const lijf = OEF[x.o].lijf, h = getal(x.h), kg = x.kg === '' && lijf ? 0 : getal(x.kg); if (x.h === '' && (x.kg === '' || lijf)) continue; if (!(h >= 1 && h <= 60 && kg != null && kg <= 500 && (lijf ? kg >= 0 : kg > 0))) return fout(x); max[x.o] = { kg, h: Math.round(h) }; }
  const t = training(c.d), id = t?.id || 't' + c.d, o = Object.fromEntries(c.l.map(x => [x.o, x.n])), voor = R.week(S, c.d).n, nieuw = [], terug = [], doel = R.doel(S, vd), deze = R.maandag(c.d) === R.maandag(vd);
  const doe = (k, item) => { const oud = zoek(k, item.id); terug.push(() => oud ? zet(k, oud) : wis(k, item.id)); item.x ? wis(k, item.id) : zet(k, item); };
  for (const k of new Set([...Object.keys(o), ...Object.keys(t?.o || {})])) { const g = `${k}-${c.d}`, m = max[k]; if (m) { const r = R.record({ ...S, gw: S.gw.filter(x => x.id !== g) }, k); if (r && R.e1(S, k, m.kg, m.h) > R.e1(S, k, r.kg, r.h) + 1e-6) nieuw.push(k); doe('gw', { id: g, o: k, d: c.d, ...m }); } else if (zoek('gw', g)) doe('gw', { id: g, x: 1 }); }
  const min = c.start ? Math.round((Date.now() - c.start) / 6e4) : 0;
  doe('tr', { ...(t || { bron: 'tik' }), id, d: c.d, o, s: R.perGroep(o), ...(!t?.min && min >= 15 && min <= 240 ? { min } : {}) });
  const rond = !t && deze && voor + 1 === doel; if (!t && deze) speel = rond ? 'nieuw' : 'deel'; if (navigator.vibrate) navigator.vibrate(12);
  concept = null; hou(); const zin = [nieuw.length ? `Nieuw record: ${nieuw.length > 1 ? opsom(nieuw.map(k => klein1(OEF[k].n))) : `${klein1(OEF[nieuw[0]].n)}, ${prest(nieuw[0], max[nieuw[0]].kg, max[nieuw[0]].h)}`}.` : '', rond ? `Je week is rond, je reeks staat op ${meer(R.reeks(S, vd), 'week', 'weken')}.` : !c.l.length ? 'Geteld voor je week. Je oefeningen vul je later aan.' : nieuw.length ? '' : 'Genoteerd.'].filter(Boolean).join(' ');
  bewaar(zin, () => { terug.reverse().forEach(f => f()); concept = c; hou(); bewaar(); }); scrollTo({ top: 0, behavior: rust.matches ? 'instant' : 'smooth' });
}

// Een training wissen neemt de max van haar oefeningen op die dag mee.
function wisTraining(d) {
  const t = training(d), gw = Object.keys(t.o || {}).map(o => zoek('gw', `${o}-${d}`)).filter(Boolean); wis('tr', t.id); gw.forEach(g => wis('gw', g.id));
  bewaar(d === vd ? 'Gewist.' : `Je training van ${zonderDag(d)} is gewist.`, () => { zet('tr', t); gw.forEach(g => zet('gw', g)); bewaar('Teruggezet.'); });
}

/* ---------- vandaag ----------
   Drie standen. Rust: starten staat bovenaan, met de reeks eronder. Bezig: enkel het logboek telt. Klaar: eerst de reeks, als beloning. */
const rust = matchMedia('(prefers-reduced-motion:reduce)');
function tekenVandaag() {
  const w = R.week(S, vd), t = klaar(vd), open = !t && training(vd), doel = R.doel(S, vd), pauze = R.inPauze(S, vd), over = doel - w.n, a = R.advies(S, vd), nu = concept ? 'bezig' : t ? 'klaar' : 'rust', V = $('#vandaag'), nog = over === 1 ? 'één training' : `${WOORD[over]?.toLowerCase() || over} trainingen`;
  V.dataset.stand = nu; const r = $('#reeks'); if (nu === 'klaar') { if (r !== V.firstElementChild) V.prepend(r); } else if (r.previousElementSibling !== $('#sessie')) $('#sessie').after(r);
  tekenSessie();
  if (!concept) {
    $('#v-over').textContent = hoofd(lang(vd)); const rest = R.verschil(vd, w.tot);
    $('#v-titel').textContent = t ? (over > 0 ? `Klaar. Nog ${nog} deze week.` : 'Klaar. Je week is rond.') : open ? 'Je training staat er al in.' : pauze ? 'Je staat op pauze.' : over > 0 ? (w.n ? `Nog ${nog} deze week.` : `${WOORD[doel] || doel} trainingen deze week.`) : 'Je week is rond.';
    $('#v-lede').textContent = t ? '' : open ? `${open.min ? `Ze duurde ${open.min} minuten. ` : ''}Vul nog aan welke oefeningen je deed.` : pauze ? 'Train je toch, dan telt dat gewoon mee.'
      : over <= 0 ? (w.n > doel ? 'Je deed al meer dan je doel. Rusten kost je niets.' : 'Een extra training is een bonus.')
      : a.stand === 'minder' || a.stand === 'start' ? `${a.kop} ${a.reden[0]}` : over > rest + 1 ? 'Dat lukt deze week niet meer helemaal. Doe wat past, de rest valt gewoon weg.' : '';
    $('#v-doe').innerHTML = t ? '' : `<button class="kn vol groot" data-doe="${open ? 'invullen' : 'start'}" data-f="start">${open ? 'Vul je oefeningen in' : 'Start training'}</button><button class="link" data-doe="dag" data-f="dag">Een andere dag invullen of aanpassen</button>`;
  } else { $('#v-lede').textContent = ''; $('#v-doe').innerHTML = ''; }
  $('#v-lede').hidden = !$('#v-lede').textContent;
  const k = $('#klaar'); k.hidden = nu !== 'klaar';
  if (nu === 'klaar') k.innerHTML = `<h2>Vandaag</h2><ul class="uit">${Object.entries(R.oefSets(S, t)).filter(([o]) => OEF[o]).sort((a, b) => volg(a[0]) - volg(b[0])).map(([o, n]) => { const g = zoek('gw', `${o}-${vd}`), rec = g && R.record(S, o)?.id === g.id && R.metingen(S, o).length > 1; return `<li><span><b>${OEF[o].n}</b>${g ? `<small>Max ${prest(o, g.kg, g.h)}${rec ? ', een record' : ''}</small>` : ''}</span><em>${nl(n)}<small> ${n === 1 ? 'set' : 'sets'}</small></em></li>`; }).join('')}</ul><div class="rijtje"><button class="kn" data-doe="invullen" data-f="aanpassen">Aanpassen</button><button class="kn" data-doe="tik-weg" data-f="weg">Wissen</button><button class="link" data-doe="dag" data-f="dag">Een andere dag invullen of aanpassen</button></div>`;
  const wacht = concept ? [] : R.trainingen(S).filter(t => !heeft(t) && t.d < vd && t.d >= R.plus(vd, -21)).reverse(), W = $('#wacht'); W.hidden = !wacht.length;
  W.innerHTML = `<h2 class="h3">${wacht.length > 1 ? 'Deze trainingen wachten' : 'Deze training wacht'} nog op je oefeningen</h2><ul class="vond">${wacht.map(t => `<li><span>${hoofd(lang(t.d))}${t.min ? `, ${t.min} minuten` : ''}</span><button class="kn" data-doe="vul" data-d="${esc(t.d)}" data-f="vul-${esc(t.d)}">Invullen</button></li>`).join('')}</ul>`;
  tekenReeks();
}
const volg = o => [...GROEPEN, LOS].findIndex(([g]) => g === OEF[o].g) * 100 + Object.keys(OEF).indexOf(o);

/* ---------- advies en cijfers bovenaan Verloop ---------- */
function tekenOverzicht() {
  const P = S.profiel, vier = R.wekenreeks(S, vd, 5).slice(0, 4), n4 = vier.reduce((a, k) => a + k.n, 0), alle = R.trainingen(S).length, sl = R.slaap(S, vd), stijg = P.actief.filter(o => { const v = R.vooruit(S, o); return v.keer && R.verschil(v.d, vd) < 28; }).length;
  $('#tegels').innerHTML = [['Vorige vier weken', n4, `van ${vier.reduce((a, k) => a + R.doel(S, k.van), 0)} trainingen`], ['Gestegen', stijg, `van ${P.actief.length} oefeningen in vier weken`], sl.week ? ['Slaap deze week', R.uur(sl.week).replace('u ', '<small>u</small> '), sl.gewoon ? `gewoonlijk ${R.uur(sl.gewoon)}` : 'gemiddeld per nacht'] : null, ['Trainingen', alle, 'sinds je begon']].filter(Boolean)
    .map(([a, b, c]) => `<div class="tile"><span>${a}</span><b>${b}</b><span>${c}</span></div>`).join('');
  const a = R.advies(S, vd), PIL = { meer: 'Meer', minder: 'Minder', gelijk: 'Gelijk', start: 'Begin', pauze: 'Pauze' };
  $('#advies').innerHTML = `<span class="pil ${a.stand}">${PIL[a.stand]}</span><h3>${esc(a.kop)}</h3>${a.reden.map(r => `<p>${esc(r)}</p>`).join('')}${a.doe ? `<button class="kn" data-doe="meer" data-g="${a.doe.g}" data-n="${a.doe.n}" data-f="meer">Zet ${R.naam(a.doe.g).toLowerCase()} op ${a.doe.n} sets</button>` : ''}`;
}
/* Reeks: een halter waar elke volle week een schijf aan hangt, en elke vierde week een grote. De volgende schijf vult zich per
   training. Bij het openen schuiven de schijven er een voor een op; is een week vol, dan enkel de nieuwe. Daarna staat alles stil. */
let speel = 'alles';
function tekenReeks() {
  const e = $('#reeks'), n = R.reeks(S, vd), top = R.langste(S, vd), w = R.week(S, vd), doel = R.doel(S, vd), vol = w.n >= doel, over = doel - w.n, pauze = R.inPauze(S, vd), hoe = rust.matches ? '' : speel; speel = '';
  const nog = over === 1 ? 'Nog één training' : `Nog ${WOORD[over]?.toLowerCase() || over} trainingen`;
  const zin = pauze && !vol ? (n ? 'Pauze. Je reeks blijft gewoon hangen.' : 'Pauze. Beginnen kan daarna.') : vol ? `Deze week is binnen. Maandag begint week ${n + 1}.` : n ? `${nog} tot week ${n + 1}.` : top ? `${nog} en je hangt er weer aan.` : `${nog} en je eerste schijf hangt eraan.`;
  const extra = n > 1 && n >= top ? 'Dit is je langste reeks tot nu toe.' : top > n ? `Je langste reeks was ${meer(top, 'week', 'weken')}.` : 'Elke volle week geeft een schijf, elke vierde een grote.';
  e.setAttribute('aria-label', `${n ? (n === 1 ? '1 week vol' : `${n} weken op rij`) : '1 Week'} ${zin} ${extra} Speel de animatie opnieuw af.`);
  e.innerHTML = `<span class="r-tekst"><span class="r-n${n ? '' : ' start'}${n < 2 ? ' een' : ''}"><b>${n || 1}</b> <span>${n ? (n === 1 ? 'week vol' : 'weken op rij') : 'Week'}</span></span> <span class="r-zin">${zin}</span> <span class="r-extra">${extra}</span></span><span class="r-halter"></span>`;
  const vak = e.querySelector('.r-halter'), B = vak.clientWidth || 320, H = vak.clientHeight || 150, m = H / 2, stop = B - Math.min(70, B * .12), toon = Math.min(n, 104), extraPlek = vol ? 0 : 1, b = Math.min(H * .2, (stop - 26) / (toon + extraPlek) * .84), g = b * .19, r = Math.min(9, b * .34);
  const x = i => stop - (i + 1) * (b + g), groot = i => (i + 1) % 4 === 0, hoog = i => H * (groot(i) ? .94 : .66), tik = Math.min(95, 1150 / Math.max(1, toon));
  // De oudste schijven zijn violet, de recentste koraal: zo zie je waar je nu zit.
  const kl = i => { const d = toon < 2 ? 1 : i / (toon - 1); return d < .5 ? `color-mix(in oklab,#c76fa2 ${Math.round(d * 200)}%,#8d6cc0)` : `color-mix(in oklab,#f0906b ${Math.round(d * 200 - 100)}%,#c76fa2)`; };
  let s = `<rect x="4" y="${m - 6}" width="${B}" height="12" rx="6" class="staaf"/><rect x="${stop}" y="${m - 19}" width="13" height="38" rx="5" class="kraag"/><rect x="${stop + 13}" y="${m - 9}" width="${B}" height="18" class="kraag"/>`;
  for (let i = 0; i < toon; i++) { const h = hoog(i), v = hoe === 'alles' ? Math.round(i * tik) : hoe === 'nieuw' && i === toon - 1 ? 120 : -1; s += `<g${v >= 0 ? ` class="schuif" style="animation-delay:${v}ms;--van:${Math.round(-x(i) - b - 20)}px"` : ''}><rect class="golf" style="--i:${toon - i}" x="${x(i).toFixed(1)}" y="${(m - h / 2).toFixed(1)}" width="${b.toFixed(1)}" height="${h.toFixed(1)}" rx="${r.toFixed(1)}" fill="${kl(i)}"/></g>`; }
  if (!vol) { const h = hoog(toon), X = x(toon), deel = Math.min(1, w.n / doel), y = m + h / 2 - h * deel; s += `<clipPath id="r-knip"><rect x="${X}" y="${m - h / 2}" width="${b}" height="${h}" rx="${r}"/></clipPath><rect x="${X}" y="${m - h / 2}" width="${b}" height="${h}" rx="${r}" class="leeg"/>${deel ? `<rect clip-path="url(#r-knip)" x="${X}" y="${y}" width="${b}" height="${h * deel}" class="${hoe === 'deel' ? 'groei' : ''}" fill="#f0906b"/>` : ''}<rect x="${X}" y="${m - h / 2}" width="${b}" height="${h}" rx="${r}" class="rand"/>`; }
  vak.innerHTML = `<svg viewBox="0 0 ${B} ${H}" width="${B}" height="${H}" aria-hidden="true"><g class="${hoe === 'nieuw' ? 'klap' : hoe === 'alles' && n ? 'veer' : ''}" style="--na:${hoe === 'nieuw' ? 520 : Math.round(toon * tik + 330)}ms">${s}</g></svg>`;
  clearInterval(e._t); if (hoe === 'alles' && n > 1) { const c = e.querySelector('b'), t0 = performance.now(); c.textContent = 0; e._t = setInterval(() => { const k = Math.min(n, Math.max(0, Math.floor((performance.now() - t0 - 330) / tik * (n / toon)) + 1)); c.textContent = k; if (k >= n) clearInterval(e._t); }, 30); }
}
function tekenFitbit() {
  const e = $('#fitbit'), laat = Object.keys(S.sl).sort().at(-1); let h = `<div class="boven"><div><h3>Fitbit inladen</h3><p class="what">${S.slt && laat ? `Laatste nacht: ${kort(laat)}. ` : ''}Kies je export (zip, json of csv). De hub vult je slaap aan en toont de trainingen die je vergat aan te tikken. Het bestand zelf wordt nergens bewaard.</p></div><button class="kn" data-doe="fitbit" data-f="fitbit">Kies een bestand</button></div>`;
  if (vondst) h += vondst.nieuw.length ? `<ul class="vond">${vondst.nieuw.map(t => `<li><span>${hoofd(lang(t.d))} om ${t.u}<br><small>${esc(t.naam)}, ${t.min} minuten</small></span><button class="kn" data-doe="vond" data-id="${t.id}" data-f="v-${t.id}">Toevoegen</button></li>`).join('')}</ul>` : `<p>${esc(vondst.tekst)}</p>${vondst.soorten?.length ? `<p class="what">Welke activiteit is je krachttraining?</p><div class="chips">${vondst.soorten.map(s => `<button data-doe="soort" data-s="${esc(s)}">${esc(s)}</button>`).join('')}</div>` : ''}`;
  e.innerHTML = h;
}
async function leesFitbit(bestanden) {
  const { laad, isKracht, inHetNederlands } = await import('./fitbit.js'); let f;
  try { f = await laad(bestanden); } catch { vondst = { nieuw: [], tekst: 'Dit bestand is niet te lezen. Kies de zip van Google Takeout, of daaruit UserExercises en UserSleeps.' }; return tekenFitbit(); }
  f.tr = f.tr.map(t => ({ ...t, naam: inHetNederlands(t.soort) }));
  verwerk(f, t => S.profiel.soorten?.length ? S.profiel.soorten.includes(t.soort) : isKracht(t.soort));
  function verwerk(f, telt) {
    const nachten = Object.keys(f.sl).length, kracht = f.tr.filter(t => telt(t) && t.min >= 20);
    if (nachten) { S.sl = { ...S.sl, ...f.sl }; S.slt = Date.now(); }
    const grens = R.plus(vd, -120); let bij = 0; const nieuw = [];
    for (const k of kracht) { const t = training(k.d); if (t) { if (!t.min) { zet('tr', { ...t, min: k.min, ...(k.hr ? { hr: k.hr } : {}) }); bij++; } } else if (k.d >= grens && k.d <= vd && !nieuw.some(x => x.d === k.d)) nieuw.push(k); }
    vondst = { f, nieuw: nieuw.reverse(), tekst: !f.tr.length && !nachten ? 'In dit bestand staan geen trainingen of nachten die de hub herkent.' : kracht.length || !f.tr.length ? `Ingeladen: ${meer(nachten, 'nacht', 'nachten')} en ${meer(kracht.length, 'training', 'trainingen')}. Er ontbreekt niets.` : 'Er staan activiteiten in, maar geen herkenbare krachttraining.', soorten: f.tr.length && !kracht.length ? [...new Set(f.tr.map(t => t.soort))] : null };
    bewaar(nachten || bij ? `${meer(nachten, 'nacht', 'nachten')} ingeladen.` : '');
  }
}

/* ---------- hoofdstukken ----------
   Een hoofdstuk staat er pas als er iets in kan staan. Wie begint, ziet dus enkel zijn training en zijn oefeningen, en geen rij nullen. */
function tekenHoofdstukken() {
  const tr = R.trainingen(S), aan = { lichaam: tr.some(heeft), mijlpalen: tr.length || S.gw.some(g => !g.x) || S.profiel.mijlpalen.length, verloop: tr.length, maand: tr.length || R.maanden(S).length || S.slt || vondst };
  for (const k in aan) { $('#' + k).hidden = !aan[k]; $(`.toc a[href="#${k}"]`).hidden = !aan[k]; }
  $('#straks').hidden = !!tr.length; $('#straks .link').hidden = !!aan.maand;
}

/* ---------- lichaam: wat is getraind, wat loopt achter ----------
   De kleur zegt hoeveel sets een spier echt kreeg, op een vaste maat uit onderzoek. De stippellijn zegt wat achterloopt op je eigen weekplan. */
let dagen = 7, spier = null;
const opsom = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' en ' + l.at(-1), geleden = n => n == null ? 'nog niet getraind' : n < 1 ? 'vandaag getraind' : n === 1 ? 'gisteren getraind' : `${n} dagen geleden getraind`;
function tekenLichaam() {
  const M = R.kaart(S, vd, dagen), { K, G } = M, op = R.achter(S, vd, dagen), oud = M.begin ? R.verschil(M.begin, vd) + 1 : 0, eerste = oud < 7, exact = x => nl(Math.round(x * (M.n > 7 ? 10 : 100)) / (M.n > 7 ? 10 : 100)), sets = x => `${exact(x)} ${x === 1 ? 'set' : 'sets'}`;
  $('#l-dagen').innerHTML = [[7, '7 dagen'], [14, '14 dagen'], [28, '4 weken']].map(([n, t], i) => `<button data-doe="dagen" data-n="${n}" data-f="dagen-${n}" aria-pressed="${dagen === n}"${i && oud <= n / 2 ? ` disabled title="Kan zodra je langer dan ${n / 2} dagen traint"` : ''}>${t}</button>`).join('');
  $('#l-titel').textContent = M.leeg ? 'Je lichaam kleurt mee' : !op.length ? 'Niets loopt achter' : eerste ? 'Je eerste week loopt nog' : op.length > 3 ? `${WOORD[op.length] || op.length} spiergroepen lopen achter` : `${hoofd(opsom(op.map(g => R.naam(g).toLowerCase())))} ${op.length > 1 || /kuiten|schouders/.test(op[0]) ? 'lopen' : 'loopt'} achter`;
  $('#l-lede').textContent = M.leeg ? (oud ? 'In deze periode staan geen sets. Na je volgende training kleurt de kaart weer in.' : 'Zodra je sets genoteerd zijn, zie je hier wat elke spier kreeg, rechtstreeks en via andere oefeningen.') : `Hoe donkerder een spier, hoe meer sets ze kreeg. ${eerste ? 'Na een volle week zegt de kaart pas echt iets.' : 'Tik op een spier en je ziet waar die vandaan komen.'}`;
  const rand = op.slice(0, 3).flatMap(g => G[g].spieren), kies = K[spier] ? spier : rand[0] || 'borst', o = { op: new Set(rand), kies: spier && K[spier] ? spier : null };
  $('#l-fig').innerHTML = figuur(VOOR, 'Voorkant', K, o) + figuur(ACHTER, 'Achterkant', K, o);
  const actief = R.actieveSpieren(S), zonder = Object.keys(K).filter(z => !actief.has(z));
  $('#l-op').innerHTML = `<h3>${op.length ? 'Pik dit op in je volgende training' : M.leeg ? 'Nog geen achterstand' : 'Hou dit ritme aan'}</h3>${op.length ? `<ul class="oppik">${op.slice(0, 3).map(g => `<li><button data-doe="spier" data-g="${G[g].spieren[0]}" data-f="op-${g}"><b>${R.naam(g)}</b><span>${exact(G[g].sets)} van je ${G[g].doel} geplande sets, ${geleden(G[g].dagen)}</span></button></li>`).join('')}</ul><p class="what">In je volgende training staan hun oefeningen gestippeld.</p>` : `<p class="what">${M.leeg ? 'Na je eerste training staat hier wat je de volgende keer best oppikt.' : 'Elke spiergroep zit boven 60 % van je weekplan, of herstelt nog van gisteren.'}</p>`}${zonder.length && !M.leeg ? `<p class="what zonder"><b>Zonder eigen oefening</b> ${hoofd(opsom(zonder.map(z => K[z].naam.toLowerCase())))}. ${zonder.length > 1 ? 'Ze krijgen' : 'Die krijgt'} hoogstens indirect werk en ${zonder.length > 1 ? 'kleuren' : 'kleurt'} dus nooit verder dan de helft.</p>` : ''}`;
  $('#l-sleutel').hidden = !op.length; $('#l-spier').hidden = M.leeg;
  const k = K[kies], TELT = { 1: 'telt volledig', .5: 'telt half', .25: 'telt voor een kwart' }, met = R.rechtstreeks(kies);
  $('#l-kies').innerHTML = Object.keys(K).map(z => `<option value="${z}"${z === kies ? ' selected' : ''}>${K[z].naam}</option>`).join('');
  const cijfers = `<div class="maat" style="--p:${k.deel * 100}%;--m:${MIN / GOED * 100}%;--k:${kleur(k.deel)}"><i></i><u></u></div><p><b>${sets(k.som)}</b>${dagen > 7 ? ' gemiddeld per week' : ' in zeven dagen'}. ${!k.som ? 'Deze spier kreeg niets.' : !k.eigen ? `Enkel indirect${k.som < MIN ? ', en onder het minimum van vier' : ', dus of dat volstaat om te groeien, is onzeker'}.` : k.som >= GOED ? 'Meer dan tien geeft doorgaans weinig extra.' : k.som >= MIN ? 'Genoeg om te groeien. Meer, tot zo’n tien, geeft doorgaans iets extra.' : 'Onder vier sets per week is groei onzeker.'}</p>${k.uit.length ? `<ul class="uit">${k.uit.map(u => `<li><span><b>${OEF[u.o].n}</b><small>${sets(u.sets)}, ${TELT[u.f]}${u.reden ? ` (${REDEN[u.reden]})` : ''}</small></span><em>${exact(u.w)}</em></li>`).join('')}${k.mee > PLAFOND ? `<li><span><small>Indirecte sets tellen samen voor hoogstens ${PLAFOND}</small></span><em>− ${exact(k.mee - PLAFOND)}</em></li>` : ''}</ul>` : ''}${SPIER[kies][1] ? `<p class="what">${SPIER[kies][1]}</p>` : ''}${actief.has(kies) ? '' : `<p class="what">Rechtstreeks trainen kan met ${opsom(met.slice(0, 2).map(x => klein1(OEF[x].n))).replace(' en ', ' of ')}.</p>`}${M.geschat && k.uit.length ? '<p class="what">Bij minstens één training staan geen oefeningen. Daar zijn de sets gelijk verdeeld over je gekozen oefeningen.</p>' : ''}`;
  if (cijfers !== $('#l-cijfers')._was) $('#l-cijfers').innerHTML = $('#l-cijfers')._was = cijfers; // aria-live: enkel voorlezen als er iets verandert
}

/* ---------- gewichten ---------- */
function tekenGewichten() {
  const iets = S.profiel.actief.some(o => R.nu(S, o)); $('#gew-lede').hidden = !iets; $('#gew-leeg').hidden = iets; $('#gw').innerHTML = [...GROEPEN, LOS].flatMap(([g]) => S.profiel.actief.filter(o => OEF[o]?.g === g)).map(o => {
    const n = R.nu(S, o), v = R.volgende(S, o), l = R.metingen(S, o), X = OEF[o]; if (!n) return `<button class="oef leeg-o" data-doe="oef" data-o="${o}" data-f="oef-${o}" style="--k:${KLEUR[X.g]}"><span class="nm">${X.n}</span><span class="st">Nog geen max</span></button>`;
    const p = Math.round(100 * R.e1(S, o, n.kg, n.h) / R.e1(S, o, l[0].kg, l[0].h) - 100), een = l.length < 2 || l[0].d === n.d;
    return `<button class="oef" data-doe="oef" data-o="${o}" data-f="oef-${o}" style="--k:${KLEUR[X.g]}"><span class="nm">${X.n}</span><span class="li"><span class="w">${X.lijf && !n.kg ? `${n.h}<small> herhalingen</small>` : `${n.h}<small> × </small>${X.lijf ? '+' : ''}${nl(n.kg)}<small> kg</small>`}</span><span class="st">Hierna ${prest(o, v.kg, v.h)}</span></span><span class="tr">${vonk(l.map(x => [R.verschil(l[0].d, x.d), R.e1(S, o, x.kg, x.h)]))}<span class="as"><span>${een ? 'je begin' : prest(o, l[0].kg, l[0].h)}<br>${kort(l[0].d)}</span>${een ? '' : `<span><b>${p > 0 ? '+' : p < 0 ? '−' : ''}\u00a0${Math.abs(p)}\u00a0%</b><br>${n.d === vd ? 'vandaag' : kort(n.d)}</span>`}</span></span></button>`;
  }).join('') + '<button class="oef plus" data-doe="kies" data-f="kies">Oefeningen kiezen</button>';
}
function oefVenster(o) {
  const n = R.nu(S, o), v = R.volgende(S, o), X = OEF[o], l = R.metingen(S, o).slice().reverse(), rec = R.record(S, o); let kg = n?.kg ?? (X.lijf ? 0 : 20), h = n?.h ?? 10;
  venster(X.n, `<div class="stel"><div><label for="o-h">Max reps</label><input id="o-h" type="text" inputmode="numeric" autocomplete="off" value="${h}"><div class="pm"><button data-d="h-" aria-label="Een herhaling minder">−</button><button data-d="h+" aria-label="Een herhaling meer">+</button></div></div><div><label for="o-kg">${X.lijf ? 'Extra kg' : X.kant ? 'Kg per hand' : 'Kg'}</label><input id="o-kg" type="text" inputmode="decimal" autocomplete="off" value="${nl(kg)}"><div class="pm"><button data-d="kg-" aria-label="${nl(X.stap)} kg minder">−</button><button data-d="kg+" aria-label="${nl(X.stap)} kg meer">+</button></div></div></div>
    <button class="kn vol" id="o-ok">Bewaren</button><p class="what">De beste set van vandaag.${v ? ` Hierna komt ${prest(o, v.kg, v.h)}.` : ''}</p>
    <button class="link" id="o-mijl" style="justify-self:start">Maak hier een mijlpaal van</button>
    ${l.length || rec?.oud ? `<div><h3>Tot nu toe</h3><ul class="hist">${l.slice(0, 8).map(x => `<li><span>${prest(o, x.kg, x.h)}${rec?.id === x.id ? ', je record' : ''}</span><span class="rijtje"><small>${kort(x.d)}</small><button class="link" data-weg="${esc(x.id)}" aria-label="Wis ${prest(o, x.kg, x.h)} van ${kort(x.d)}">Wis</button></span></li>`).join('')}${rec?.oud ? `<li><span>${prest(o, rec.kg, rec.h)}, je record</span><small>vroeger</small></li>` : ''}</ul></div>` : ''}`, e => {
    const K = $('#o-kg'), H = $('#o-h'), lees = () => { kg = getal(K.value); h = Math.round(getal(H.value) || 0); };
    e.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { lees(); const d = b.dataset.d; if (d[0] === 'k') { kg = Math.max(0, (kg || 0) + (d[2] === '+' ? X.stap : -X.stap)); K.value = nl(kg); } else { h = Math.max(1, h + (d[1] === '+' ? 1 : -1)); H.value = h; } });
    const goed = () => { lees(); if (kg == null || kg < 0 || kg > 500 || !(h >= 1 && h <= 60)) { toast('Vul een gewicht en een aantal herhalingen in.'); return false; } return true; };
    $('#o-ok').onclick = () => { if (!goed()) return; const id = `${o}-${vd}`, oud = zoek('gw', id), was = R.record(S, o), hoger = !was || R.e1(S, o, kg, h) > R.e1(S, o, was.kg, was.h) + 1e-6; zet('gw', { id, o, d: vd, kg, h }); dicht(); bewaar(was && hoger ? `Nieuw record: ${prest(o, kg, h)}.` : `${X.n} bewaard.`, terugNaar('gw', id, oud)); };
    $('#o-mijl').onclick = () => { if (!goed()) return; profiel({ mijlpalen: [...S.profiel.mijlpalen.filter(m => m.o !== o), { o, stappen: trap(o, kg, h) }] }); dicht(); bewaar('Mijlpaal toegevoegd.'); location.hash = '#mijlpalen'; };
    e.querySelectorAll('[data-weg]').forEach(b => b.onclick = () => { const oud = zoek('gw', b.dataset.weg); wis('gw', oud.id); bewaar(); oefVenster(o); });
  });
}
// Tussenstappen naar een mijlpaal: hoogstens vijf, gelijk verdeeld op de stap van het toestel.
function trap(o, kg, h) {
  const n = R.nu(S, o), st = OEF[o].stap; if (!n || kg <= n.kg) return [{ kg, h }];
  const k = Math.min(5, Math.max(1, Math.round((kg - n.kg) / st))), uit = Array.from({ length: k }, (_, i) => ({ kg: i === k - 1 ? kg : Math.round((n.kg + (kg - n.kg) * (i + 1) / k) / st) * st, h }));
  return uit.filter((x, i) => !i || x.kg > uit[i - 1].kg);
}
function kiesVenster() {
  venster('Oefeningen kiezen', `<p class="what">Kies wat je wil volgen. Een oefening die je uitzet, houdt haar geschiedenis.</p><div class="keuze">${[...GROEPEN, LOS].map(([g, n]) => `<div><span class="lab" id="k-${g}">${n}</span><div class="chips" role="group" aria-labelledby="k-${g}">${Object.keys(OEF).filter(o => OEF[o].g === g).map(o => `<button data-o="${o}" aria-pressed="${S.profiel.actief.includes(o)}">${OEF[o].n}</button>`).join('')}</div></div>`).join('')}</div>`, e => e.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { const o = b.dataset.o, aan = !S.profiel.actief.includes(o); profiel({ actief: aan ? [...S.profiel.actief, o] : S.profiel.actief.filter(x => x !== o) }); b.setAttribute('aria-pressed', aan); bewaar(); }));
}

/* ---------- mijlpalen ---------- */
function tekenMijlpalen() {
  const M = S.profiel.mijlpalen.filter(m => OEF[m.o]).map(m => R.mijlpaal(S, m));
  $('#mijl-l').innerHTML = M.length ? M.map(m => { const v = m.volgende, eind = m.stappen.at(-1), i = m.stappen.indexOf(v), t = x => prest(m.o, x.kg, x.h);
    return `<div class="panel" style="--k:${KLEUR[OEF[m.o].g]}"><h3>${v ? `${OEF[m.o].n}: volgende stap ${t(v)}` : `${OEF[m.o].n}: ${t(eind)} gehaald`}</h3><p class="what">${v && v !== eind ? `Einddoel: ${t(eind)}. ` : ''}${m.tegen ? `Tegen ${esc(m.tegen)}. ` : ''}${m.stappen.filter(x => x.klaar).length} van ${m.stappen.length} gehaald.</p><div class="trap"><div class="sporten">${m.stappen.map((x, j) => `<div class="${x.klaar ? 'klaar' : j === i ? 'nu' : ''}"><i style="--m:${m.stappen.length > 1 ? 46 + 40 * j / (m.stappen.length - 1) : 70}"></i><span>${OEF[m.o].lijf && !x.kg ? x.h : `${x.h} ×<br>${OEF[m.o].lijf ? '+' : ''}${nl(x.kg)}\u00a0kg`}</span></div>`).join('')}</div></div></div>`; }).join('') : '<div class="panel"><h3>Nog geen mijlpaal</h3><p class="what">Open een oefening, vul in waar je naartoe wil en kies “Maak hier een mijlpaal van”. De hub zet er zelf tussenstappen bij.</p></div>';
  $('#mijl-l').classList.toggle('g2', M.length > 1);
}

/* ---------- verloop ---------- */
let breed = 0;
function tekenVerloop() {
  breed = innerWidth; if ($('#verloop').hidden) return;
  const k1 = letter(), maat = (s, anders) => $(s).clientWidth / k1 || anders, smal = innerWidth / k1 < 640, max = smal ? 12 : 16, tr = R.trainingen(S), w = R.wekenreeks(S, vd, Math.min(max, Math.max(8, tr[0] ? Math.ceil(R.verschil(tr[0].d, vd) / 7) + 2 : 0))), ws = R.wekenreeks(S, vd, max), B = S.profiel.budget;
  // De golven tonen enkel volle weken: de lopende week lijkt anders elke maandag een instorting.
  const vol = R.datum(vd).getDay() ? w.slice(0, -1) : w, vier = vol.filter(k => !k.pauze && tr[0] && k.tot >= tr[0].d).slice(-4), gem = Object.fromEntries(GROEPEN.map(([g]) => [g, vier.length ? vier.reduce((a, k) => a + k.sets[g], 0) / vier.length : 0])), plan = GROEPEN.filter(([g]) => B[g]), haalt = plan.filter(([g]) => gem[g] >= .9 * B[g]).length;
  $('#ver-titel').textContent = !vier.length ? 'Sets per spiergroep' : haalt === plan.length ? 'Elke spiergroep haalt je weekplan' : `${haalt} van je ${plan.length} spiergroepen ${haalt === 1 ? 'haalt' : 'halen'} je weekplan`;
  const e = $('#c-golf'), iets = vol.some(k => R.somSets(k.sets)), G = golf(maat('#c-golf', 340), vol, B, gem);
  $('#ver-lede').hidden = !iets; e.innerHTML = !iets ? '<div class="panel"><p>Na je eerste volle week komen hier negen golven, één per spiergroep.</p></div>' : G.html + `<details><summary>Toon de cijfers als tabel</summary><div style="overflow-x:auto" tabindex="0" role="region" aria-label="Sets per spiergroep, week per week"><table><thead><tr><th scope="col">Week van</th>${GROEPEN.map(g => `<th scope="col">${g[1]}</th>`).join('')}</tr></thead><tbody><tr><th scope="row">Je weekplan</th>${GROEPEN.map(([g]) => `<td>${B[g]}</td>`).join('')}</tr>${w.slice().reverse().map(k => `<tr><th scope="row">${kort(k.van)}</th>${GROEPEN.map(([g]) => `<td>${k.sets[g]}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;
  const s = e.querySelector('svg'), g = s?.querySelector('.lees'); let vorig = -1;
  const wijs = ev => { const r = s.getBoundingClientRect(), px = (ev.clientX - r.left) * (e.clientWidth / k1 / r.width); let b = 0; vol.forEach((_, i) => { if (Math.abs(G.x(i) - px) < Math.abs(G.x(b) - px)) b = i; }); if (b !== vorig) { vorig = b; g.innerHTML = G.wijs(b); } g.removeAttribute('hidden'); };
  if (iets) s.onpointermove = wijs; if (iets) s.onpointerdown = wijs; if (iets) s.onpointerleave = () => { g.innerHTML = ''; vorig = -1; };
  $('#c-kalender').innerHTML = kalender(maat('#c-kalender', 300), w, tr, vd);
  const ix = R.index(S, w), nu = ix.at(-1);
  $('#k-titel').textContent = nu ? (nu >= 100 ? `Je kracht: ${Math.round(nu - 100)} % hoger dan in het begin` : `Je kracht: ${Math.round(100 - nu)} % lager dan in het begin`) : 'Je kracht';
  $('#c-kracht').innerHTML = lijn(maat('#c-kracht', 300), w, ix, { kl: '#6c589f', vorm: x => Math.round(x) + ' %', ref: 100, label: 'Gemiddelde kracht per week, begin is 100 procent' });
  const sl = ws.map(k => { const l = [0, 1, 2, 3, 4, 5, 6].map(i => S.sl[R.plus(k.van, i)]).filter(x => x); return l.length > 2 ? l.reduce((a, b) => a + b, 0) / l.length : null; }), heeft = sl.filter(x => x).length > 1; $('#slaap').hidden = !heeft;
  if (heeft) { const l = sl.filter(x => x), m = l.reduce((a, b) => a + b, 0) / l.length; $('#s-titel').textContent = `Je slaapt gemiddeld ${R.uur(m)} per nacht`; $('#c-slaap').innerHTML = lijn(maat('#c-slaap', 300), ws, sl, { kl: '#8a6bb8', vorm: R.uur, label: 'Gemiddelde slaapduur per week' }); }
}

/* ---------- maand ---------- */
const mid = () => vd.slice(0, 7);
function tekenMaand() {
  const m = zoek('mnd', mid()) || {}, P = S.profiel, V = [['klacht', `Hoe vaak had je last${P.klacht ? ` van je ${P.klacht}` : ' van een gewricht'}?`, [['nooit', 'Nooit'], ['soms', 'Soms'], ['vaak', 'Vaak']]], ['energie', 'Hoeveel energie had je om te trainen?', [['weinig', 'Weinig'], ['gewoon', 'Gewoon'], ['veel', 'Veel']]], ['rem', 'Wat zat het meest in de weg?', KNELPUNT.map(k => [k, k])], ['foto', 'Heb je je maandfoto genomen?', [['ja', 'Ja'], ['nee', 'Niet deze maand']], 'Zelfde plek, zelfde licht, zelfde uur. De foto blijft op je telefoon.']];
  const open = ['gewicht', 'klacht', 'energie', 'rem', 'foto'].filter(k => m[k] == null).length;
  $('#m-titel').textContent = open === 5 ? `Vijf vragen voor ${maandnaam(mid())}` : open ? `Nog ${open === 1 ? 'één vraag' : `${WOORD[open].toLowerCase()} vragen`} voor ${maandnaam(mid())}` : `${hoofd(maandnaam(mid()))} is ingevuld`;
  $('#m-form').innerHTML = `<div><label class="lab" for="m-gew">Hoeveel weeg je?</label><p class="uitleg">Eén keer per maand volstaat, ’s ochtends en voor het ontbijt.</p><div class="veld"><input id="m-gew" data-f="m-gew" type="text" inputmode="decimal" autocomplete="off" value="${m.gewicht ? nl(m.gewicht) : ''}"> kg</div></div>` + V.map(([k, vr, l, u]) => `<fieldset><legend>${esc(vr)}</legend>${u ? `<p class="uitleg">${u}</p>` : ''}<div class="chips">${l.map(([w, t]) => `<button type="button" data-doe="mnd" data-k="${k}" data-w="${esc(w)}" data-f="m-${k}-${esc(w)}" aria-pressed="${(k === 'foto' ? (m.foto === true ? 'ja' : m.foto === false ? 'nee' : '') : m[k]) === w}">${esc(t)}</button>`).join('')}</div></fieldset>`).join('');
  const l = R.maanden(S).slice().reverse(), gw = l.filter(x => x.gewicht), d = gw.length > 1 ? gw[0].gewicht - gw.at(-1).gewicht : 0;
  $('#m-verloop').innerHTML = `<h3>${gw.length > 1 ? `Je gewicht: ${d >= 0 ? '+' : '−'} ${nl(Math.abs(d))} kg sinds ${maandnaam(gw.at(-1).id)}` : 'Je maanden'}</h3><p class="what">Een kilo verschil van dag tot dag is normaal. Kijk dus enkel naar meerdere maanden samen.</p>${l.length ? `<div class="mnd">${l.slice(0, 12).map(x => `<div><b>${hoofd(R.datum(x.id + '-01').toLocaleDateString('nl-BE', { month: 'short', year: '2-digit' }).replace('.', ''))}</b><span>${x.gewicht ? nl(x.gewicht) + ' kg' : ''}</span><span>${[x.klacht && `${x.klacht} last`, x.energie && `${x.energie === 'gewoon' ? 'gewone' : x.energie} energie`, x.foto && 'foto', x.rem && x.rem !== 'Niets' && x.rem.toLowerCase()].filter(Boolean).map(esc).join(', ')}</span></div>`).join('')}</div>` : '<p style="margin-top:14px">Hier komen je maanden onder elkaar.</p>'}`;
}
const zetMaand = o => { zet('mnd', { ...(zoek('mnd', mid()) || {}), id: mid(), ...o }); bewaar(); };

/* ---------- kennis ---------- */
function tekenKennis() {
  $('#kennis-l').innerHTML = KENNIS.map((k, i) => `<details${i ? '' : ' open'}><summary>${k.t}<span>${k.z === 'Eigen regels' ? k.z : `Zekerheid: ${k.z.toLowerCase()}`}</span></summary>${k.p.map(p => `<p>${p}</p>`).join('')}</details>`).join('');
  $('#bronnen').innerHTML = BRONNEN.map(([t, d]) => [t, /^http/.test(d) ? d : `https://doi.org/${d}`]).map(([t, u]) => `<li>${t} <a href="${u}" rel="noopener noreferrer" target="_blank">${u}</a></li>`).join('');
}

/* ---------- instellingen ---------- */
const SLEUTEL = 'https://github.com/settings/personal-access-tokens/new?name=Fitness+hub&description=Leest+en+schrijft+enkel+je+fitnessgegevens&contents=write&expires_in=366';
/* Beginnen kan zonder account of sleutel: alles blijft op het toestel. Op een iPhone hoort dat op het beginscherm te gebeuren, want
   Safari kan de opslag wissen van een pagina die je een week niet opent, en het icoon op het beginscherm heeft een eigen opslag. */
const iosPagina = navigator.standalone === false && navigator.maxTouchPoints > 1;
const beginTekst = () => `<h2 class="h3">Begin je eigen hub</h2>${iosPagina ? `<p>Wat je nu ziet, is een voorbeeld met verzonnen cijfers. Zet de hub eerst op je beginscherm en begin daar.</p><ol><li>Tik op Deel (soms eerst op de drie puntjes) en kies “Zet op beginscherm”.</li><li>Open de hub met het nieuwe icoon.</li></ol><p class="what">Safari kan de gegevens wissen van een pagina die je een week niet opent. Het icoon op je beginscherm houdt ze wel bij, los van Safari.</p><button class="link" data-doe="leeg" style="justify-self:start">Toch hier beginnen</button>`
  : '<p>Wat je nu ziet, is een voorbeeld met verzonnen cijfers. Je eigen trainingen blijven op dit toestel, zonder account of sleutel.</p><div class="rijtje"><button class="kn vol" data-doe="leeg">Begin op dit toestel</button><button class="kn" data-doe="terug">Kopie inladen</button></div><p class="what">Heb je al een bestand van de hub, laad dat dan in.</p>'}`;
const verhuisTekst = () => `<h2 class="h3">De hub is verhuisd</h2><p>Ze staat nu op <b>${ADRES}</b>.${demo ? '' : ' Je gegevens staan nog hier, op het oude adres. Zo neem je ze mee:'}</p>${demo ? '' : `<ol><li>Bewaar een kopie met de knop hieronder.</li><li>Open ${ADRES}${/iP(hone|ad|od)/.test(navigator.userAgent) ? ' in Safari, zet de hub op je beginscherm en open ze daar' : ''}.</li><li>Kies “Kopie inladen” en neem dat bestand.</li></ol>`}<div class="rijtje">${demo ? '' : '<button class="kn vol" data-doe="kopie" data-f="verhuis">Kopie bewaren</button>'}<a class="kn" href="https://${ADRES}/" target="_blank" rel="noopener">Open het nieuwe adres</a></div>${demo ? '' : '<p class="what">Wat je daarna nog op dit oude adres invult, gaat niet mee.</p>'}`;
const zonderDag = d => R.datum(d).toLocaleDateString('nl-BE', { day: 'numeric', month: 'long' });
// Zonder koppeling is er geen tweede plek. De hub vraagt daarom om de dertig dagen een kopie, enkel als er iets nieuws in staat.
const MAAND = 30, onthoudKopie = echt => { O.kopie({ d: vd, ms: Date.now(), echt, na: R.plus(vd, MAAND) }); navigator.storage?.persist?.().catch(() => {}); };
function tekenBewaar() {
  $('#begin').hidden = !(demo || verhuisd) || forceerDemo || !!concept;
  const e = $('#bewaar'), k = O.kopie(), toon = !demo && !koppel && !concept && k && k.na <= vd && [...S.tr, ...S.gw, ...S.mnd].some(x => (x.t || 0) > (k.echt ? k.ms : 0)); e.hidden = !toon;
  if (toon) e.innerHTML = `<h2 class="h3">Bewaar een kopie</h2><p>${k.echt ? `Je laatste kopie is van ${zonderDag(k.d)}.` : 'Je hebt nog geen kopie.'} Alles staat enkel op dit toestel, dus zet het bestand ergens anders, bijvoorbeeld in ${/iP(hone|ad|od)|Mac/.test(navigator.userAgent) ? 'iCloud' : 'Google Drive'}.</p><div class="rijtje"><button class="kn" data-doe="kopie" data-f="bewaar">Kopie bewaren</button><button class="link" data-doe="later" data-f="later">Volgende week</button></div>`;
}
function tekenInst() {
  const P = S.profiel, pz = R.pauzes(S).sort((a, b) => a.van < b.van ? 1 : -1);
  const eig = location.hostname.endsWith('.github.io') ? location.hostname.split('.')[0] : '', open = $('#koppelen')?.open, kp = O.kopie();
  const terugKn = '<button class="kn" data-doe="terug">Kopie terugzetten</button>', wisKn = '<button class="link" data-doe="wis" style="justify-self:start">Wis alles op dit toestel</button>';
  const eerst = koppel ? `<div class="panel inst"><h2 class="h3">Koppelen met GitHub</h2><p>Gekoppeld aan <b>${esc(koppel.eigenaar)}/${esc(koppel.repo)}</b>. <span id="i-stand">${esc(stand)}</span></p><div class="rijtje"><button class="kn" data-doe="gelijk">Nu gelijkzetten</button><button class="kn" data-doe="tweede">Tweede toestel koppelen</button></div><button class="link" data-doe="los" style="justify-self:start">Dit toestel ontkoppelen</button></div>`
    : forceerDemo ? `<div class="panel inst"><h2 class="h3">Je gegevens</h2><p>${voorproef ? 'Dit is een demo: ze bewaart niets. In de echte hub blijven de gegevens op het toestel zelf, en wie op gsm en pc hetzelfde wil zien, koppelt een privé-repo op GitHub.' : 'Je bekijkt de demo. <a href="./">Open de echte hub</a> om zelf te beginnen.'}</p></div>`
    : demo ? `<div class="panel inst">${verhuisd ? verhuisTekst() : beginTekst()}</div>`
    : `<div class="panel inst"><h2 class="h3">Je gegevens</h2><p>Alles staat enkel op dit toestel. ${kp?.echt ? `Je laatste kopie is van ${zonderDag(kp.d)}.` : 'Je hebt nog geen kopie.'}</p><p class="what">Een kopie is één bestand met alles erin. Terugzetten vult aan wat ontbreekt en wist niets.</p><div class="rijtje"><button class="kn vol" data-doe="kopie" data-f="kopie">Kopie bewaren</button>${terugKn}</div>${wisKn}</div>`;
  const laatst = koppel || forceerDemo ? `<div class="panel inst"><h2 class="h3">Reservekopie</h2><p class="what">Eén bestand met alles erin. Terugzetten vult aan wat ontbreekt en wist niets.</p><div class="rijtje"><button class="kn" data-doe="kopie">Kopie bewaren</button>${terugKn}</div>${demo ? '' : wisKn}</div>`
    : `<div class="panel inst"><h2 class="h3">Ook op een tweede toestel</h2><p>Op één toestel heb je dit niet nodig. Wil je op gsm en pc hetzelfde zien, dan bewaart de hub je gegevens in een privé-repo op je eigen GitHub. Daarvoor vraagt GitHub een sleutel.</p><details id="koppelen"${open ? ' open' : ''}><summary>Koppelen met GitHub</summary><ol><li><a href="${SLEUTEL}" target="_blank" rel="noopener noreferrer">Maak een sleutel op GitHub</a>. Kies bij Repository access voor “Only select repositories” en duid enkel <b>fitness-data</b> aan.</li><li>Kopieer de sleutel en plak hem hieronder. Hij blijft op dit toestel.</li></ol><form id="i-form"><label>Je naam op GitHub<input type="text" name="eigenaar" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(eig)}" required></label><label>Privé-repo<input type="text" name="repo" autocomplete="off" autocapitalize="off" spellcheck="false" value="fitness-data" required></label><label>Sleutel<input type="password" name="sleutel" autocomplete="off" required></label><button class="kn vol">Koppelen</button><p class="fout" id="i-fout" role="alert" hidden></p></form></details></div>`;
  $('#inst').innerHTML = `${eerst}
  <div class="panel inst" id="i-week"><h2 class="h3">Je week</h2><div><span class="lab" id="i-doel">Trainingen per week</span><div class="chips" role="group" aria-labelledby="i-doel">${[2, 3, 4].map(n => `<button data-doe="doel" data-n="${n}" data-f="doel-${n}" aria-pressed="${P.doel === n}">${n}</button>`).join('')}</div></div><div><span class="lab">Sets per week: ${R.somSets(P.budget)}</span><div class="bud">${GROEPEN.map(([g, n]) => `<div><span class="n">${n}</span><button class="kruis" style="margin:0;font-size:22px" data-doe="bud" data-g="${g}" data-n="-1" data-f="b-${g}" aria-label="${n}: een set minder">−</button><b>${P.budget[g]}</b><button class="kruis" style="margin:0;font-size:22px" data-doe="bud" data-g="${g}" data-n="1" data-f="b+${g}" aria-label="${n}: een set meer">+</button></div>`).join('')}</div></div></div>
  <div class="panel inst"><h2 class="h3">Kamp, vakantie of ziek</h2><p class="what">Een pauze breekt je reeks niet, en daarna raadt de hub een rustige herstart aan.</p><form id="p-form"><label>Van<input type="date" name="van" value="${vd}" required></label><label>Tot en met<input type="date" name="tot" value="${R.plus(vd, 6)}" required></label><button class="kn">Pauze toevoegen</button></form>${pz.length ? `<ul class="hist">${pz.slice(0, 6).map(p => `<li><span>${kort(p.van)} tot en met ${kort(p.tot)}</span><button class="link" data-doe="pz-weg" data-id="${esc(p.id)}" aria-label="Wis de pauze van ${kort(p.van)} tot en met ${kort(p.tot)}">Wis</button></li>`).join('')}</ul>` : ''}</div>
  ${laatst}`;
}
async function koppelMet(c) {
  await O.controleer(c); let T = demo ? O.lokaal() || O.leeg() : S;
  await O.zetGelijk(c, () => T, s => { T = s; });   // eerst bewijzen dat lezen en schrijven lukt, dan pas onthouden
  S = T; O.zetKoppeling(c); O.bewaarLokaal(S); O.vuil(false); begin(); teken(); gelijk();
}

/* ---------- venster ---------- */
let terugFocus;
function venster(t, in_, na) {
  const v = $('#venster'); if (!v.open) terugFocus = document.activeElement?.dataset?.f;
  $('#venster-in').innerHTML = `<div class="vkop"><h2 id="venster-t" tabindex="-1">${t}</h2><button class="kruis" aria-label="Sluiten">${KRUIS}</button></div>${in_}`;
  $('#venster-in .kruis').onclick = dicht; if (!v.open) v.showModal(); v.scrollTop = 0; $('#venster-t').focus({ preventScroll: true }); na?.(v);
}
const dicht = () => $('#venster').close();
$('#venster').addEventListener('click', e => { if (e.target === e.currentTarget) dicht(); });
$('#venster').addEventListener('close', () => { if (terugFocus) document.querySelector(`[data-f="${CSS.escape(terugFocus)}"]`)?.focus({ preventScroll: true }); });

/* ---------- tekenen ---------- */
function teken() {
  const f = document.activeElement?.dataset?.f;
  tekenHoofdstukken(); tekenVandaag(); tekenLichaam(); tekenGewichten(); tekenMijlpalen(); tekenOverzicht(); tekenFitbit(); if (!$('#w-hub').hidden) tekenVerloop(); tekenMaand(); tekenBewaar(); tekenInst();
  if (f && !$('#venster').open) document.querySelector(`[data-f="${CSS.escape(f)}"]`)?.focus({ preventScroll: true });
}
const BLAD = ['kennis', 'instellingen'];
function route(e) {
  if ($('#venster').open) dicht();
  const c = O.leesCode(location.hash);
  if (c && !forceerDemo) { history.replaceState(null, '', location.pathname + '#vandaag'); vraagKoppel(c); }
  const h = location.hash.slice(1) || 'vandaag', blad = BLAD.includes(h), was = $('#w-hub').hidden;
  if (h === 'records') return location.replace('#mijlpalen'); $('#w-hub').hidden = blad; BLAD.forEach(b => $('#' + b).hidden = b !== h);
  if (blad) scrollTo({ top: 0, behavior: 'instant' }); else if (was) { tekenVerloop(); tekenReeks(); document.getElementById(h)?.scrollIntoView({ behavior: 'instant' }); }
  if (h === 'vandaag' && e) scrollTo({ top: 0, behavior: was ? 'instant' : 'smooth' });
  actief(blad ? h : null);
}
// Een koppelcode uit een link nooit zomaar aannemen: anders kan een vreemde link je gegevens naar een andere repo sturen.
function vraagKoppel(c) {
  venster('Dit toestel koppelen', `<p>Je gegevens worden gelijkgezet met de privé-repo <b>${esc(c.eigenaar)}/${esc(c.repo)}</b>. Doe dit enkel als dat je eigen repo is.</p><p class="fout" id="k-fout" role="alert" hidden></p><div class="rijtje"><button class="kn vol" id="k-ja">Koppelen</button><button class="kn" id="k-nee">Niet doen</button></div>`, () => {
    $('#k-nee').onclick = dicht; $('#k-ja').onclick = async e => { e.target.disabled = true; try { await koppelMet(c); dicht(); toast('Dit toestel is gekoppeld.'); } catch (x) { $('#k-fout').hidden = false; $('#k-fout').textContent = (FOUT[x.soort] || 'Koppelen lukt niet') + '.'; e.target.disabled = false; } }; });
}
function actief(vast) {
  let h = vast; if (!h) { h = 'vandaag'; const l = [...document.querySelectorAll('#w-hub>section:not([hidden])')]; for (const s of l) if (s.getBoundingClientRect().top < innerHeight * .4) h = s.id; if (scrollY > 0 && scrollY + innerHeight > document.documentElement.scrollHeight - 4) h = l.at(-1).id; }
  document.querySelectorAll('.toc a,.tandwiel').forEach(a => { const aan = a.hash === '#' + h; if (aan === a.hasAttribute('aria-current')) return; aan ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); if (aan && a.parentElement.id === 'toc') { const n = a.parentElement; n.scrollTo({ left: a.offsetLeft - n.offsetLeft - n.clientWidth / 2 + a.clientWidth / 2, behavior: 'smooth' }); } });
}
let wacht; addEventListener('scroll', () => { if (!wacht) wacht = requestAnimationFrame(() => { wacht = 0; if (!$('#w-hub').hidden) actief(); }); }, { passive: true });
addEventListener('hashchange', route);
addEventListener('resize', () => { if (innerWidth !== breed && !$('#w-hub').hidden) { tekenVerloop(); tekenReeks(); } });

/* ---------- klikken ---------- */
const kiesBestand = (accept, veel) => new Promise(ok => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.multiple = !!veel; i.onchange = () => ok([...i.files]); i.click(); });
const eigen = echt => { onthoudKopie(echt); begin(); teken(); if (location.hash === '#vandaag' || !location.hash) scrollTo({ top: 0, behavior: 'instant' }); else location.hash = '#vandaag'; };
const DOE = {
  start() { nieuwConcept(vorm(vd, { start: Date.now() })); }, invullen() { nieuwConcept(vorm(vd)); },
  dag() { nieuwConcept(vorm(R.plus(vd, -1), { anders: 1 })); }, vul(b) { nieuwConcept(vorm(b.d, { anders: 1 })); location.hash = '#vandaag'; },
  erbij(b) { const g = begin_(b.o, concept.d); concept.l.push({ o: b.o, n: vorigeKeer(b.o, concept.d).n || 3, h: g ? String(g.h) : '', kg: g ? nl(g.kg) : '' }); concept.open = b.o; hou(); tekenSessie(); const k = $('.oefk.open'), y = k.getBoundingClientRect().top - ($('header.nav').offsetHeight + 24); if (matchMedia('(max-width:56.25em)').matches) scrollBy({ top: y, behavior: rust.matches ? 'instant' : 'smooth' }); k.querySelector('.okop button').focus({ preventScroll: true }); },
  open(b) { concept.open = concept.open === b.o ? null : b.o; hou(); tekenSessie(); document.querySelector(`[data-f="open-${b.o}"]`).focus({ preventScroll: true }); },
  weg(b) { const i = concept.l.findIndex(x => x.o === b.o), [x] = concept.l.splice(i, 1); concept.open = null; hou(); tekenSessie(); toast(`${OEF[x.o].n} is eruit.`, () => { if (concept) { concept.l.splice(i, 0, x); hou(); tekenSessie(); } }); },
  stap(b) { const v = +b.v, x = concept.l.find(x => x.o === concept.open), i = $('#w' + v), st = v === 2 ? OEF[x.o].stap : 1, oud = getal(i.value); let n = oud == null ? (+b.n > 0 ? (v === 2 && OEF[x.o].lijf ? st : 10) : null) : Math.max(v === 2 ? 0 : 1, Math.min(v === 2 ? 500 : v ? 60 : 20, oud + +b.n * st)); i.value = n == null ? '' : nl(n); bij(v, i.value); },
  annuleer() { const c = concept; concept = null; hou(); teken(); if (c.l.length) toast('Niets bewaard.', () => { concept = c; hou(); teken(); }); }, eindig,
  'tik-weg'() { wisTraining(vd); }, 'dag-weg'() { const d = concept.d; concept = null; hou(); wisTraining(d); scrollTo({ top: 0, behavior: 'instant' }); $('#v-titel').focus({ preventScroll: true }); },
  reeks() { speel = 'alles'; tekenReeks(); }, meer(b) { const oud = S.profiel.budget; profiel({ budget: { ...oud, [b.g]: +b.n } }); bewaar(`${R.naam(b.g)} staat op ${b.n} sets per week.`, () => { profiel({ budget: oud }); bewaar(); }); },
  async fitbit() { const f = await kiesBestand('.zip,.json,.csv', true); if (!f.length) return; const weg = $('#maand').hidden; $('#fitbit p').textContent = 'Even lezen.'; await leesFitbit(f); if (weg) { tekenHoofdstukken(); $('#fitbit').scrollIntoView({ block: 'center', behavior: 'instant' }); } },
  vond(b) { const k = vondst.nieuw.find(x => x.id === b.id); vondst.nieuw = vondst.nieuw.filter(x => x !== k); vondst.tekst = 'Alles is aangevuld.'; zet('tr', { id: 't' + k.d, d: k.d, s: {}, min: k.min, ...(k.hr ? { hr: k.hr } : {}), bron: 'fitbit' }); bewaar('Toegevoegd. Vul bovenaan nog je oefeningen in.', terugNaar('tr', 't' + k.d)); },
  soort(b) { profiel({ soorten: [...(S.profiel.soorten || []), b.s] }); const f = vondst.f; const nieuw = f.tr.filter(t => t.soort === b.s && t.min >= 20 && t.d >= R.plus(vd, -120) && !training(t.d)).reverse(); vondst = { f, nieuw, tekst: 'Er ontbreekt niets.' }; bewaar(); },
  spier(b) { spier = b.g; tekenLichaam(); }, dagen(b) { dagen = +b.n; teken(); },
  oef: b => oefVenster(b.o), kies: kiesVenster,
  mnd(b) { zetMaand({ [b.k]: b.k === 'foto' ? b.w === 'ja' : b.w }); },
  doel(b) { const n = +b.n; if (n === S.profiel.doel) return; profiel(R.nieuwDoel(S, n, vd)); bewaar(R.doel(S, vd) === n ? `${WOORD[n]} trainingen vanaf deze week. Je vorige weken houden hun eigen doel.` : `Je week is al rond, dus ${WOORD[n].toLowerCase()} trainingen gelden vanaf maandag.`); }, bud(b) { const B = S.profiel.budget; profiel({ budget: { ...B, [b.g]: Math.max(0, Math.min(24, B[b.g] + +b.n)) } }); bewaar(); },
  gelijk, 'pz-weg'(b) { const o = zoek('pz', b.id); wis('pz', b.id); bewaar('Pauze gewist.', terugNaar('pz', b.id, o)); },
  los() { venster('Ontkoppelen', '<p>Je gegevens blijven in je privé-repo staan. Op dit toestel verdwijnen ze, samen met de sleutel.</p><div class="rijtje"><button class="kn vol" id="l-ja">Ontkoppelen</button><button class="kn" id="l-nee">Annuleren</button></div>', () => { $('#l-nee').onclick = dicht; $('#l-ja').onclick = async () => { if (O.vuil()) { await gelijk(); if (O.vuil()) { dicht(); return toast('Er staan nog wijzigingen klaar die niet verstuurd zijn. Probeer opnieuw met verbinding.'); } } O.wisLokaal(); zetStand(''); dicht(); begin(); teken(); }; }); },
  wis() { venster('Alles wissen', '<p>Alles op dit toestel verdwijnt. Bewaar eerst een kopie als je dit later nog nodig hebt.</p><div class="rijtje"><button class="kn vol" id="l-ja">Wissen</button><button class="kn" id="l-nee">Annuleren</button></div>', () => { $('#l-nee').onclick = dicht; $('#l-ja').onclick = () => { clearTimeout(timer); O.wisLokaal(); zetStand(''); dicht(); begin(); teken(); }; }); },
  leeg() { if (!O.bewaarLokaal(O.leeg())) return toast(DICHT); eigen(0); toast('Je hub is klaar.'); },
  later() { O.kopie({ ...O.kopie(), na: R.plus(vd, 7) }); tekenBewaar(); },
  async kopie() {
    const naam = `fitness-${vd}.json`, tekst = O.tekst(S) + '\n', klaar = () => { if (!demo) onthoudKopie(1); teken(); toast('Je kopie is klaar.'); };
    // Op een gsm opent het deelvenster (Bestanden, iCloud): een gewone download opent in een app op het beginscherm van een iPhone een voorbeeld zonder weg terug.
    const f = new File([tekst], naam, { type: 'application/json' });
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return klaar(); } catch (e) { if (e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = naam; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); klaar();
  },
  async terug() { const [f] = await kiesBestand('.json,application/json'); if (!f) return; let d; try { d = JSON.parse(await f.text()); if (d.v !== 1 || !Array.isArray(d.tr)) throw 0; } catch { return toast('Dit is geen kopie van de Fitness hub.'); } const nieuw = O.vul(d); if (demo && !forceerDemo) { if (!O.bewaarLokaal(nieuw)) return toast(DICHT); eigen(1); return toast('Je gegevens staan erin.'); } S = O.voegSamen(S, nieuw); bewaar('De kopie is teruggezet.'); },
  async tweede() { const { default: qrcode } = await import('./qr.js'), q = qrcode(0, 'L'); q.addData(`${location.origin}${location.pathname}#${O.code(koppel)}`); q.make(); venster('Tweede toestel koppelen', `<p>Scan deze code met de camera van je gsm. Ze bevat je sleutel, dus toon of deel ze met niemand.</p><div class="qr" role="img" aria-label="QR-code om een tweede toestel te koppelen">${q.createSvgTag({ cellSize: 4, margin: 8, scalable: true })}</div><button class="kn" id="t-k">Kopieer de link</button><p class="what">Zet je de hub op het beginscherm van een iPhone, plak de link dan daar bij Instellingen in het veld Sleutel. De app op het beginscherm bewaart haar gegevens apart van Safari.</p>`, () => { $('#t-k').onclick = async () => { try { await navigator.clipboard.writeText(`${location.origin}${location.pathname}#${O.code(koppel)}`); toast('Gekopieerd. Plak de link enkel op je eigen toestel.'); } catch { toast('Kopiëren lukt niet in deze browser.'); } }; }); }
};
$('#l-kies').addEventListener('change', e => { spier = e.target.value; tekenLichaam(); });
document.addEventListener('click', e => { const b = e.target.closest('[data-doe]'); if (b && DOE[b.dataset.doe]) DOE[b.dataset.doe](b.dataset); });
document.addEventListener('input', e => { if (e.target.matches('.stap input')) bij(+e.target.dataset.v, e.target.value); });
document.addEventListener('focusin', e => { if (e.target.matches('.stap input,.stel input')) e.target.select(); });
document.addEventListener('focusout', e => { if (e.target.id === 'w0' && concept) { const x = concept.l.find(x => x.o === concept.open); if (x) e.target.value = x.n; } });
document.addEventListener('change', e => {
  if (e.target.id === 's-d') { const d = e.target.value; if (!d || d > vd) { e.target.value = concept.d; return; } if (klaar(d) && concept.l.length) { e.target.value = concept.d; return toast('Op die dag staat al een training.'); } concept = klaar(d) ? vorm(d, { anders: 1 }) : { ...concept, d, l: concept.l.map(x => { const g = zoek('gw', `${x.o}-${d}`); return g ? { ...x, h: String(g.h), kg: nl(g.kg) } : x; }) }; hou(); return tekenSessie(); }
  if (e.target.id === 'm-gew') { const v = getal(e.target.value); if (e.target.value.trim() && !(v > 25 && v < 300)) return toast('Vul je gewicht in kilogram in.'); zetMaand({ gewicht: v || undefined }); }
});
document.addEventListener('submit', async e => {
  e.preventDefault(); const f = Object.fromEntries(new FormData(e.target));
  if (e.target.id === 'p-form') { if (f.tot < f.van) return toast('De einddag ligt voor de begindag.'); const id = 'p' + Date.now(); zet('pz', { id, van: f.van, tot: f.tot }); return bewaar('Pauze toegevoegd.', terugNaar('pz', id)); }
  if (e.target.id === 'i-form') { const c = O.leesCode(f.sleutel) || { eigenaar: f.eigenaar.trim(), repo: f.repo.trim(), sleutel: f.sleutel.trim() }, k = e.target.querySelector('.kn'), x = $('#i-fout'); k.disabled = true; x.hidden = true; try { await koppelMet(c); toast('Gekoppeld. Je gegevens staan nu ook in je privé-repo.'); location.hash = '#vandaag'; } catch (y) { k.disabled = false; x.hidden = false; x.textContent = { openbaar: 'Die repo is openbaar. Zet hem op GitHub eerst op privé.', weg: 'GitHub vindt die repo niet met deze sleutel. Kijk na of je fitness-data aanduidde.', sleutel: 'GitHub aanvaardt deze sleutel niet. Kopieer hem opnieuw.', geweigerd: 'De sleutel mag niet schrijven. Zet Contents op “Read and write”.' }[y.soort] || (FOUT[y.soort] || 'Koppelen lukt niet') + '.'; } }
});
// Loopt het bij het openen mis, dan staan de gegevens enkel nog op dit toestel: geef ze minstens mee.
function mis() {
  document.documentElement.classList.add('mis'); $('#v-titel').textContent = 'Er ging iets mis.'; $('#v-lede').hidden = false; $('#v-doe').innerHTML = '<button class="kn vol groot">Bewaar je gegevens</button>';
  $('#v-lede').textContent = 'De hub kan je gegevens niet tonen. Ze staan nog op dit toestel. Bewaar ze eerst als bestand en open de pagina dan opnieuw.';
  $('#v-doe button').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([O.ruw()], { type: 'application/json' })); a.download = `fitness-${vd}.json`; a.click(); };
}
function wakker() { const d = R.vandaag(); if (d !== vd) { vd = d; if (demo) S = maakDemo(vd); teken(); } gelijk(); }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') wakker(); else if (koppel && O.vuil()) { clearTimeout(timer); gelijk(); } });
addEventListener('online', gelijk); addEventListener('storage', () => { const l = O.lokaal(); if (!demo && l) { S = O.voegSamen(S, l); teken(); } });

document.documentElement.classList.add('getekend'); // eerst zichtbaar, dan tekenen: de grafieken meten hun breedte
try { begin(); tekenKennis(); teken(); route(); gelijk(); } catch (e) { mis(); console.error(e); }
if (!voorproef && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
