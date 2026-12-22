// Fitbit: leest trainingen en slaap uit een export (zip, json of csv). Alles gebeurt op dit toestel, er gaat niets weg.
import { iso } from './reken.js';
const KRACHT = /weight|strength|workout|kracht|gewicht|fitness|circuit|bootcamp|core/i;
export const isKracht = n => KRACHT.test(n);
export const inHetNederlands = n => ({ Weights: 'Gewichten', Weightlifting: 'Gewichtheffen', Workout: 'Training', 'Strength training': 'Krachttraining' })[n] || n;

/* Klein zip-lezertje: enkel de inhoudstafel en de bestanden die ertoe doen worden gelezen, want zo'n export kan groot zijn. */
async function uitZip(f, wil) {
  const eind = new DataView(await f.slice(Math.max(0, f.size - 65557)).arrayBuffer());
  let i = eind.byteLength - 22; while (i >= 0 && eind.getUint32(i, true) !== 0x06054b50) i--;
  if (i < 0) throw new Error('zip');
  const n = eind.getUint16(i + 10, true), maat = eind.getUint32(i + 12, true), start = eind.getUint32(i + 16, true);
  if (start === 0xffffffff) throw new Error('zip64');
  const c = new DataView(await f.slice(start, start + maat).arrayBuffer()), dec = new TextDecoder(), uit = [];
  for (let p = 0, k = 0; k < n && p + 46 <= c.byteLength; k++) {
    const soort = c.getUint16(p + 10, true), klein = c.getUint32(p + 20, true), nl = c.getUint16(p + 28, true), xl = c.getUint16(p + 30, true), cl = c.getUint16(p + 32, true), pos = c.getUint32(p + 42, true);
    const naam = dec.decode(new Uint8Array(c.buffer, p + 46, nl)); p += 46 + nl + xl + cl;
    if (!wil(naam)) continue;
    const h = new DataView(await f.slice(pos, pos + 30).arrayBuffer()), van = pos + 30 + h.getUint16(26, true) + h.getUint16(28, true);
    let s = f.slice(van, van + klein).stream(); if (soort === 8) s = s.pipeThrough(new DecompressionStream('deflate-raw')); else if (soort) continue;
    uit.push({ naam, tekst: await new Response(s).text() });
  }
  return uit;
}
export function csv(t) {
  const r = []; let v = '', rij = [], q = false;
  for (let i = 0; i < t.length; i++) { const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { v += c; i++; } else q = false; } else v += c; }
    else if (c === '"') q = true; else if (c === ',') { rij.push(v); v = ''; } else if (c === '\n') { rij.push(v.replace(/\r$/, '')); r.push(rij); rij = []; v = ''; } else v += c; }
  if (v || rij.length) { rij.push(v); r.push(rij); }
  const k = (r.shift() || []).map(x => x.replace(/^\ufeff/, '').trim().toLowerCase());
  return r.filter(x => x.length > 1).map(x => Object.fromEntries(k.map((n, i) => [n, x[i]])));
}
// Drie schrijfwijzen: "12/21/26 20:14:03" (oude export, al in plaatselijke tijd), een ISO-tijd met een eigen
// kolom voor het tijdsverschil (nieuwe export), of een ISO-tijd zonder. Het resultaat is altijd de klok ter plaatse.
export function tijd(s, verschil) {
  let m = /^(\d\d)\/(\d\d)\/(\d\d) (\d\d):(\d\d):(\d\d)$/.exec(s || ''); if (m) return new Date(2000 + +m[3], m[1] - 1, +m[2], +m[4], +m[5], +m[6]);
  const d = new Date(s); if (isNaN(d)) return null;
  m = /^([+-])(\d{1,2}):(\d{1,2})$/.exec(verschil || ''); if (!m || !/Z$/.test(s)) return d;
  const p = new Date(d.getTime() + (m[1] === '-' ? -1 : 1) * (m[2] * 60 + +m[3]) * 6e4);
  return new Date(p.getUTCFullYear(), p.getUTCMonth(), p.getUTCDate(), p.getUTCHours(), p.getUTCMinutes(), p.getUTCSeconds());
}
const eerste = (o, l) => { for (const k of l) if (o[k] != null && o[k] !== '') return o[k]; };
/* Slaap: Google zet elke nacht er twee keer in, eens met fases (STAGES) en eens zonder (CLASSIC). Die laatste telt ook
   stilliggen mee en komt tot meer dan twee uur hoger uit. Met fases gaat dus voor (rang 2), en daarbinnen de langste slaap van de dag. */
export function lees(naam, t) {
  const uit = { tr: [], sl: [] }; let l;
  if (/\.csv$/i.test(naam)) l = csv(t); else { try { l = JSON.parse(t); } catch { return uit; } }
  if (!Array.isArray(l)) l = l?.activities || l?.exercises || l?.sleep || [];
  for (const x of l) {
    if (!x || typeof x !== 'object') continue;
    if (x.dateOfSleep && x.minutesAsleep) { uit.sl.push({ d: x.dateOfSleep, min: +x.minutesAsleep, rang: x.type === 'classic' ? 1 : 2 }); continue; }
    const wakker = eerste(x, ['sleep_end']), slaap = eerste(x, ['minutes_asleep']);
    if (wakker && slaap) { const d = tijd(wakker, x.end_utc_offset); if (d) uit.sl.push({ d: iso(d), min: +slaap, rang: x.sleep_type === 'CLASSIC' ? 1 : 2 }); continue; }
    const start = eerste(x, ['exercise_start', 'startTime', 'start_time']), soort = eerste(x, ['activity_name', 'activityName', 'exercise_type']);
    if (!start || !soort) continue;
    if (x.log_type === 'AUTO_DETECTED' && x.autodetected_confirmed !== 'true') continue; // zelf herkend door het horloge en nooit bevestigd
    const d = tijd(start, x.utc_offset), e = tijd(eerste(x, ['exercise_end', 'end_time']), x.utc_offset); if (!d) continue;
    const ms = +eerste(x, ['activeDuration', 'duration']) || (e ? e - d : 0), hr = +eerste(x, ['summary_avg_heart_rate', 'tracker_avg_heart_rate', 'averageHeartRate']);
    uit.tr.push({ id: 'f' + iso(d) + d.getHours() + d.getMinutes(), d: iso(new Date(d.getTime() - 4 * 36e5)), u: `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`, soort: String(soort), min: Math.round(ms / 6e4), ...(hr ? { hr: Math.round(hr) } : {}) });
  }
  return uit;
}
export function nachten(l) { const b = {}; for (const n of l) { const o = b[n.d]; if (n.min > 0 && (!o || n.rang > o.rang || n.rang === o.rang && n.min > o.min)) b[n.d] = n; } return Object.fromEntries(Object.entries(b).map(([d, n]) => [d, n.min])); }
// Oude export: exercise-0.json, sleep-2026-01-01.json. Nieuwe export: UserExercises_*.csv, UserSleeps_*.csv.
export const wil = n => /(^|\/)(exercise-\d+\.json|sleep-[\d-]+\.json|UserExercises_[^/]*\.csv|UserSleeps_[^/]*\.csv)$/i.test(n);
export async function laad(bestanden) {
  const tr = [], sl = [];
  for (const f of bestanden) {
    const l = /\.zip$/i.test(f.name) ? await uitZip(f, wil) : [{ naam: f.name, tekst: await f.text() }];
    for (const { naam, tekst } of l) { const r = lees(naam, tekst); tr.push(...r.tr); sl.push(...r.sl); }
  }
  const zien = new Set();
  return { tr: tr.filter(t => !zien.has(t.id) && zien.add(t.id)).sort((a, b) => a.d < b.d ? -1 : 1), sl: nachten(sl) };
}
