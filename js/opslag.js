// Opslag: eerst op dit toestel (localStorage), daarna in een privé-repo op GitHub.
// Alles is een lijst van losse items met een id en een tijdstempel (t). Zo kunnen twee toestellen
// tegelijk iets toevoegen: samenvoegen houdt van elk item de laatste versie. Wissen is een item met x: 1.
import { PROFIEL, OEF } from './data.js';
const K = 'fitness-data-v1', C = 'fitness-koppeling-v1', V = 'fitness-vuil-v1', N = 'fitness-concept-v1', B = 'fitness-kopie-v1';
export const BESTAND = 'fitness.json';
export const leeg = () => ({ v: 1, profiel: { ...structuredClone(PROFIEL), t: 0 }, tr: [], gw: [], mnd: [], pz: [], sl: {}, slt: 0 });

/* Vult aan wat ontbreekt en laat weg wat de hub niet kan lezen: een beschadigde kopie mag de pagina niet blijvend breken.
   Een oefening die deze versie niet kent, blijft wel staan, want een nieuwere versie op een ander toestel kent ze misschien wel. */
const ding = x => !!x && typeof x === 'object' && !Array.isArray(x), dag = d => /^\d{4}-\d\d-\d\d$/.test(d), cijfer = n => Number.isFinite(n) && n >= 0, cijfers = o => ding(o) && Object.values(o).every(cijfer);
const KLOPT = { tr: x => dag(x.d) && (x.o == null || cijfers(x.o)) && (x.s == null || cijfers(x.s)) && (x.min == null || cijfer(x.min)) && (x.hr == null || cijfer(x.hr)), gw: x => typeof x.o === 'string' && (dag(x.d) || x.oud) && cijfer(x.kg) && cijfer(x.h), mnd: x => /^\d{4}-\d\d$/.test(x.id) && (x.gewicht == null || cijfer(x.gewicht)), pz: x => dag(x.van) && dag(x.tot) };
export function vul(d) {
  const L = leeg(); if (!ding(d)) return L;
  const lijst = k => (Array.isArray(d[k]) ? d[k] : []).filter(x => ding(x) && typeof x.id === 'string' && (x.x || KLOPT[k](x))), P = ding(d.profiel) ? d.profiel : {}, p = { ...L.profiel, ...P, budget: { ...L.profiel.budget, ...(cijfers(P.budget) ? P.budget : {}) } };
  for (const k of ['actief', 'letop', 'mijlpalen', 'soorten']) if (!Array.isArray(p[k])) p[k] = L.profiel[k];
  p.mijlpalen = p.mijlpalen.filter(m => ding(m) && Array.isArray(m.stappen) && m.stappen.length && m.stappen.every(x => ding(x) && cijfer(x.kg) && cijfer(x.h)));
  const doel = n => Number.isInteger(n) && n >= 1 && n <= 7; if (!doel(p.doel)) p.doel = L.profiel.doel;
  if ('doelen' in p) p.doelen = (Array.isArray(p.doelen) ? p.doelen : []).filter(x => ding(x) && dag(x.tot) && doel(x.n)).sort((a, b) => a.tot < b.tot ? -1 : 1);
  if ('tt' in p && !cijfers(p.tt)) delete p.tt;
  return { v: 1, profiel: p, tr: lijst('tr'), gw: lijst('gw'), mnd: lijst('mnd'), pz: lijst('pz'), sl: ding(d.sl) ? Object.fromEntries(Object.entries(d.sl).filter(([k, n]) => dag(k) && cijfer(n))) : {}, slt: cijfer(d.slt) ? d.slt : 0 };
}
/* Het profiel heeft per onderdeel een eigen tijdstempel (tt), zodat een mijlpaal van je gsm blijft staan als je pc intussen je weekplan aanpaste.
   Bij je doel horen ook je vroegere doelen. t is de laatste van allemaal. Staat t later dan elk onderdeel, of is er geen tt, dan schreef een
   oudere versie van de hub het profiel, en telt het als één geheel. */
const DELEN = { doel: ['doel', 'doelen'], budget: ['budget'], actief: ['actief'], mijlpalen: ['mijlpalen'], letop: ['letop'], klacht: ['klacht'], soorten: ['soorten'] };
const tijden = p => { const t = p.t || 0, heel = !p.tt || t > Math.max(...Object.values(p.tt)); return Object.fromEntries(Object.keys(DELEN).map(k => [k, heel ? t : p.tt[k] || 0])); };
// Een nieuwe versie is altijd later dan die ze vervangt, ook als de klok van dit toestel achterloopt.
export const later = oud => Math.max(Date.now(), (oud || 0) + 1);
export function zetProfiel(p, o) {
  const tt = tijden(p); for (const k in DELEN) if (k in o) tt[k] = later(tt[k]);
  return { ...p, ...o, tt, t: Math.max(...Object.values(tt)) };
}
function samenProfiel(a, b) {
  const [oud, nieuw] = (a.t || 0) > (b.t || 0) ? [b, a] : [a, b]; if (!a.tt && !b.tt) return nieuw;
  const O = tijden(oud), N = tijden(nieuw), uit = { ...nieuw, tt: {} };
  for (const k in DELEN) { const w = O[k] > N[k] ? oud : nieuw; uit.tt[k] = Math.max(O[k], N[k]); for (const s of DELEN[k]) if (s in w) uit[s] = w[s]; else delete uit[s]; }
  return { ...uit, t: Math.max(...Object.values(uit.tt)) };
}
export function voegSamen(a, b) {
  const lijst = k => { const m = new Map(); for (const x of [...a[k], ...b[k]]) { const y = m.get(x.id); if (!y || (x.t || 0) > (y.t || 0)) m.set(x.id, x); } return [...m.values()].sort((x, y) => x.id < y.id ? -1 : 1); };
  const [oud, nieuw] = (a.slt || 0) > (b.slt || 0) ? [b, a] : [a, b];
  return { v: 1, profiel: samenProfiel(a.profiel, b.profiel), tr: lijst('tr'), gw: lijst('gw'), mnd: lijst('mnd'), pz: lijst('pz'), sl: { ...oud.sl, ...nieuw.sl }, slt: Math.max(a.slt || 0, b.slt || 0) };
}
// Vaste volgorde van sleutels, zodat twee gelijke toestanden ook gelijke tekst geven.
export const tekst = S => JSON.stringify(S, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a < b ? -1 : 1)) : v, 1);

const lees = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const zet = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); return true; } catch { return false; } };
export const lokaal = () => { const d = lees(K); return d ? vul(d) : null; };
export const ruw = () => { try { return localStorage.getItem(K) || ''; } catch { return ''; } };
export const bewaarLokaal = S => zet(K, tekst(S));
export const wisLokaal = () => [K, C, V, N, B].forEach(k => zet(k, null));
export const koppeling = () => lees(C);
// De training die nog loopt: enkel op dit toestel, tot je ze eindigt.
export const concept = c => { if (c !== undefined) return zet(N, c); const d = lees(N); return d && d.d && Array.isArray(d.l) ? { ...d, l: d.l.filter(x => OEF[x.o]) } : null; };
export const zetKoppeling = c => zet(C, c);
// Wanneer dit toestel het laatst een kopie bewaarde (d, en ms voor wat er sindsdien bijkwam) en vanaf wanneer de hub er weer naar vraagt (na).
export const kopie = k => k === undefined ? lees(B) : zet(B, k);

/* Een koppelcode bevat de eigenaar, de repo en de sleutel. Ze gaat via een QR-code of klembord naar een tweede toestel. */
export const code = c => 'fh1.' + btoa(JSON.stringify([c.eigenaar, c.repo, c.sleutel])).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export function leesCode(s) {
  const m = /fh1\.([\w-]+)/.exec(s || ''); if (!m) return null;
  try { const [eigenaar, repo, sleutel] = JSON.parse(atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))); return eigenaar && repo && sleutel ? { eigenaar, repo, sleutel } : null; } catch { return null; }
}

const b64 = s => { const b = new TextEncoder().encode(s); let r = ''; for (let i = 0; i < b.length; i += 8192) r += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(r); };
const unb64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0)));
class Fout extends Error { constructor(soort) { super(soort); this.soort = soort; } }
async function api(c, opt = {}, pad = `/contents/${BESTAND}`) {
  let r;
  try { r = await fetch(`https://api.github.com/repos/${encodeURIComponent(c.eigenaar)}/${encodeURIComponent(c.repo)}${pad}`, { cache: 'no-store', ...opt, headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${c.sleutel}`, 'X-GitHub-Api-Version': '2022-11-28', ...(opt.body ? { 'Content-Type': 'application/json' } : {}) } }); }
  catch { throw new Fout('offline'); }
  if (r.status === 401) throw new Fout('sleutel');
  if (r.status === 403 || r.status === 429) throw new Fout('geweigerd');
  if (r.status === 409 || r.status === 422 && opt.method === 'PUT') throw new Fout('conflict');
  if (r.status === 404) throw new Fout('weg');
  if (!r.ok) throw new Fout('server');
  return r.json();
}
export async function controleer(c) {
  const r = await api(c, {}, '');
  if (!r.private) throw new Fout('openbaar');       // gezondheidsgegevens nooit in een openbare repo
  if (r.permissions && r.permissions.push === false) throw new Fout('geweigerd');
}
async function haal(c) {
  try { const r = await api(c); return { S: vul(JSON.parse(unb64(r.content))), sha: r.sha }; }
  catch (e) { if (e.soort === 'weg') return { S: null, sha: undefined }; if (e instanceof SyntaxError) throw new Fout('bestand'); throw e; }
}
/* Gelijkzetten: ophalen, samenvoegen, en enkel schrijven als er iets nieuws is. Schrijft een ander toestel er net
   tussen, dan weigert GitHub (409) en begint het opnieuw. */
export async function zetGelijk(c, geef, neem) {
  for (let i = 0; i < 4; i++) {
    const { S: ver, sha } = await haal(c), hier = geef(), samen = ver ? voegSamen(hier, ver) : hier, t = tekst(samen);
    if (t !== tekst(hier)) neem(samen);
    if (ver && t === tekst(ver)) return;
    try { await api(c, { method: 'PUT', body: JSON.stringify({ message: 'Bijgewerkt vanuit de hub', content: b64(t + '\n'), sha }) }); if (tekst(geef()) === t) return; }
    catch (e) { if (e.soort !== 'conflict') throw e; }
  }
  throw new Fout('conflict');
}
export const vuil = v => v === undefined ? !!lees(V) : zet(V, v ? 1 : null);
