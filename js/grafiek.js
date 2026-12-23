// Grafieken als svg op ware grootte: de breedte wordt gemeten, zodat tekst op elk scherm 14 px blijft. De maat van het beeld staat in rem, dus bij een
// grotere letter in de browser groeit de hele grafiek mee; wie een breedte meet, deelt ze daarom door letter().
import { GROEPEN } from './data.js';
import { datum, plus, somSets, uur } from './reken.js';
export const letter = () => parseFloat(getComputedStyle(document.documentElement).fontSize) / 16 || 1;
const r1 = x => Math.round(x * 10) / 10, kort = d => datum(d).toLocaleDateString('nl-BE', { day: 'numeric', month: 'short' }).replace('.', '');
const svg = (b, h, in_, label) => `<svg viewBox="0 0 ${b} ${h}" width="${b / 16}rem" height="${h / 16}rem" role="img" aria-label="${label}">${in_}</svg>`;
// Vloeiende lijn die nooit onder de basis duikt (monotone kubische interpolatie).
const helling = p => { const n = p.length, s = p.slice(1).map((q, i) => (q[1] - p[i][1]) / (q[0] - p[i][0])); return p.map((_, i) => i === 0 ? s[0] : i === n - 1 ? s[n - 2] : s[i - 1] * s[i] <= 0 ? 0 : 2 * s[i - 1] * s[i] / (s[i - 1] + s[i])); };
// Het hoogste punt van die lijn tussen twee plaatsen, zodat een label er altijd boven staat.
function hoogst(p, van, tot) {
  const m = helling(p); let top = Infinity;
  for (let i = 1; i < p.length; i++) { const [a, ya] = p[i - 1], [b, yb] = p[i], h = b - a; for (let k = 0; k <= 12; k++) { const u = k / 12, x = a + u * h; if (x >= van && x <= tot) top = Math.min(top, ya * (1 + 2 * u) * (1 - u) ** 2 + yb * u * u * (3 - 2 * u) + h * (m[i - 1] * u * (1 - u) ** 2 + m[i] * u * u * (u - 1))); } }
  return top;
}
function pad(p) {
  const n = p.length; if (n < 2) return n ? `M${p[0]}` : '';
  const m = helling(p);
  return `M${r1(p[0][0])} ${r1(p[0][1])}` + p.slice(1).map((q, i) => { const h = (q[0] - p[i][0]) / 3; return `C${r1(p[i][0] + h)} ${r1(p[i][1] + m[i] * h)} ${r1(q[0] - h)} ${r1(q[1] - m[i + 1] * h)} ${r1(q[0])} ${r1(q[1])}`; }).join('');
}
/* Trendlijntje met net genoeg houvast: een open punt waar je begon, een stippellijn op die hoogte, en een vol punt waar je nu staat.
   De waarden bij die twee punten staan als gewone tekst onder de lijn. l = [dag, waarde][]. Per week telt de beste waarde, zodat
   één mindere dag geen zaagtand geeft; het eindpunt is altijd de laatste meting. */
export function vonk(l) {
  const best = {}, e = l.at(-1), w = [l[0]]; for (const [d, v] of l) { const i = Math.floor(d / 7); best[i] = Math.max(best[i] ?? 0, v); }
  for (const i of Object.keys(best).map(Number)) if (i > 0 && i < Math.floor(e[0] / 7)) w.push([i * 7 + 3.5, best[i]]);
  if (e[0] > 0) w.push(e);
  const B = 148, H = 44, v = w.map(p => p[1]), lo = Math.min(...v), hi = Math.max(...v), sp = Math.max(hi - lo, hi * .02) || 1, eind = w.at(-1)[0] || 1, y = q => hi - lo < 1e-9 ? H / 2 : H - 7 - (q - lo) / sp * (H - 14), p = w.map(([d, q]) => [6 + d / eind * (B - 12), y(q)]);
  return `<svg viewBox="0 0 ${B} ${H}" width="${B / 16}rem" height="${H / 16}rem" aria-hidden="true"><path d="M${w.length > 1 ? 13 : 6} ${r1(p[0][1])}H${B - 1}" class="v-nul"/>${p.length > 1 ? `<path d="${pad(p)}" class="v-lijn"/><circle cx="${r1(p.at(-1)[0])}" cy="${r1(p.at(-1)[1])}" r="4.6" class="v-nu"/>` : ''}<circle cx="6" cy="${r1(p[0][1])}" r="4" class="v-begin"/></svg>`;
}
const weekas = (w, x, y, elke, laatst = 'deze week') => w.map((k, i) => (w.length - 1 - i) % elke || i < w.length - 1 && x(w.length - 1) - x(i) < 104 ? '' : `<text x="${r1(x(i) < 24 ? 0 : x(i))}" y="${y}" text-anchor="${i === w.length - 1 ? 'end' : x(i) < 24 ? 'start' : 'middle'}"${i === w.length - 1 ? ' class="s"' : ''}>${i === w.length - 1 ? laatst : kort(k.van)}</text>`).join('');

let meet; const breed = (t, f) => { meet ??= document.createElement('canvas').getContext('2d'); meet.font = f + ' Figtree, system-ui, sans-serif'; return meet.measureText(t).width; };
/* Eén golf per spiergroep, elk op de maat van haar eigen weekplan: de stippellijn staat dus overal even hoog. Raakt de golf die lijn,
   dan haalde je die week je plan. Zo lees je negen golven op dezelfde manier, ook als borst tien sets vraagt en kuiten vier.
   w zijn volle weken, plan de geplande sets per week, gem het gemiddelde van de laatste vier. */
export function golf(b, w, plan, gem) {
  const smal = b < 640, L = smal ? 1 : 172, R = smal ? 1 : 150, rij = smal ? 82 : 66, kop = 34, lijnH = smal ? 32 : 34, top = kop + (smal ? 24 : 0), n = w.length, dak = 1.42;
  const x = i => L + 4 + i * (b - L - R - 8) / Math.max(1, n - 1), basis = j => top + j * rij + lijnH * dak + 2, H = Math.round(basis(GROEPEN.length - 1) + 38), maat = g => plan[g] || 8, h = (g, s) => Math.min(dak, s / maat(g)) * lijnH; let s = '';
  const pz = []; w.forEach((k, i) => { if (k.pauze) { const q = pz.at(-1); q && q[1] === i - 1 ? q[1] = i : pz.push([i, i]); } });
  for (const [a, e] of pz) { const br = Math.max(22, x(e) - x(a) + 22), m = (x(a) + x(e)) / 2; s += `<rect x="${r1(m - br / 2)}" y="${kop - 8}" width="${r1(br)}" height="${r1(basis(GROEPEN.length - 1) - kop + 10)}" rx="11" fill="#fff" fill-opacity=".5"/><text x="${r1(Math.min(b - 2, Math.max(m, 22)))}" y="16" text-anchor="middle">pauze</text>`; }
  GROEPEN.forEach(([g, naam, kl], j) => {
    const y = basis(j), p = w.map((k, i) => [x(i), y - h(g, k.sets[g] || 0)]), haalt = plan[g] && gem[g] >= .9 * plan[g], G = String(Math.round(gem[g])), tx = smal ? b - 1 : b - R + 42, ty = smal ? top + j * rij - 5 : y - 8;
    s += `<path d="${pad(p)}L${r1(x(n - 1))} ${y}L${r1(x(0))} ${y}Z" fill="${kl}" fill-opacity=".8"/><path d="M${r1(x(0))} ${y}H${r1(x(n - 1))}" stroke="${kl}" stroke-width="1.5"/>`;
    if (plan[g]) s += `<path d="M${r1(x(0))} ${r1(y - lijnH)}H${r1(x(n - 1))}" class="g-plan"/>`;
    s += smal ? `<text x="1" y="${ty}" class="s">${naam}</text>` : `<text x="0" y="${ty}" class="s">${naam}</text>`;
    s += `<text x="${tx}" y="${ty}"${smal ? ' text-anchor="end"' : ''}><tspan class="s g-n">${G}</tspan>${plan[g] ? ` van ${plan[g]} sets` : ' sets'}</text>`;
    if (haalt) { const vx = smal ? b - 13 - breed(G, '600 17px') - breed(` van ${plan[g]} sets`, '500 14px') : tx - 14; s += `<path d="m${r1(vx - 5)} ${ty - 5} 3.6 3.6 6.6-7.4" class="g-vink"/>`; }
  });
  s += `<g class="lees" hidden></g>` + weekas(w, x, H - 6, smal ? 5 : 3, 'vorige week');
  return { html: svg(b, H, s, `Sets per spiergroep in ${n} volle weken, telkens tegenover je weekplan. De cijfers staan in de tabel eronder.`), x, wijs: i => { const k = w[i], rechts = x(i) > b - R - 90;
    return `<path d="M${r1(x(i))} ${kop - 6}V${H - 28}" stroke="#3b3144" stroke-opacity=".45"/>` + GROEPEN.map(([g], j) => { const y = basis(j) - h(g, k.sets[g] || 0); return `<circle cx="${r1(x(i))}" cy="${r1(y)}" r="4" fill="#3b3144" stroke="#fdf4ec" stroke-width="2"/><text class="s" x="${r1(x(i) + (rechts ? -10 : 10))}" y="${r1(Math.min(y + 5, basis(j) - 3))}" text-anchor="${rechts ? 'end' : 'start'}" stroke="#fbeee4" stroke-width="4" paint-order="stroke">${k.sets[g] || 0}</text>`; }).join('') + `<text class="s" x="${r1(Math.min(b - 62, Math.max(62, x(i))))}" y="16" text-anchor="middle" stroke="#fbeee4" stroke-width="6" paint-order="stroke">week van ${kort(k.van)}</text>`; } };
}
export function kalender(b, w, tr, vd) {
  const L = 28, stap = Math.min(34, (b - L) / w.length), rij = 27, x = i => L + stap * (i + .5), D = ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'], op = Object.fromEntries(tr.map(t => [t.d, t])); let s = D.map((n, j) => `<text x="0" y="${18 + j * rij}">${n}</text>`).join('');
  w.forEach((k, i) => { if (k.pauze) s += `<rect x="${r1(x(i) - stap / 2 + 1)}" y="0" width="${r1(stap - 2)}" height="${7 * rij}" rx="${r1(stap / 2 - 1)}" fill="rgba(59,49,68,.07)"/>`;
    for (let j = 0; j < 7; j++) { const d = plus(k.van, j), t = op[d]; if (d > vd) continue; const n = t && somSets(t.s);
      s += t ? `<circle cx="${r1(x(i))}" cy="${13 + j * rij}" r="${r1(Math.min(stap / 2 - 1, 5.5 + Math.min(n, 21) / 21 * 6))}" fill="#c4573f"><title>${kort(d)}: ${n} sets</title></circle>` : `<circle cx="${r1(x(i))}" cy="${13 + j * rij}" r="2" fill="#3b3144" fill-opacity=".22"/>`; } });
  return svg(b, 7 * rij + 26, s + weekas(w, x, 7 * rij + 20, Math.ceil(74 / stap)), `Kalender van je trainingen, ${tr.filter(t => t.d >= w[0].van).length} in ${w.length} weken`);
}
export function lijn(b, w, v, { kl, vorm, label, ref }) {
  const L = 4, R = 4, H = 214, on = 178, bo = 34, ok = v.map((y, i) => [i, y]).filter(p => p[1] != null); if (ok.length < 2) return '<p class="what">Hier komt een lijn zodra er twee metingen zijn.</p>';
  const n = w.length, x = i => L + i * (b - L - R) / (n - 1), l = ok.map(p => p[1]).concat(ref ?? []), lo = Math.min(...l), hi = Math.max(...l), sp = hi - lo || 1, y = q => on - 14 - (q - lo) / sp * (on - bo - 22), p = ok.map(([i, q]) => [x(i), y(q)]);
  const e = p.at(-1), f = p[0];
  const boven = hoogst(p, e[0] - 52, e[0]), stijgt = p[1][1] < f[1] - 1 && f[1] + 20 < on, voor = stijgt ? f[1] + 30 : hoogst(p, f[0], f[0] + 48);
  return svg(b, H, `${ref != null ? `<path d="M${L} ${r1(y(ref))}H${b - R}" stroke="#3b3144" stroke-opacity=".28" stroke-dasharray="3 5"/>` : ''}<path d="${pad(p)}L${r1(e[0])} ${on}L${r1(f[0])} ${on}Z" fill="${kl}" fill-opacity=".14"/><path d="${pad(p)}" fill="none" stroke="${kl}" stroke-width="2.6" stroke-linecap="round"/><circle cx="${r1(e[0])}" cy="${r1(e[1])}" r="5.5" fill="${kl}" stroke="#fff" stroke-width="2"/><text class="s" x="${r1(e[0])}" y="${r1(boven - 13)}" text-anchor="end">${vorm(ok.at(-1)[1])}</text><text x="${r1(f[0])}" y="${r1(voor - 12)}">${vorm(ok[0][1])}</text>` + weekas(w, x, H - 6, b < 420 ? 5 : 4), label);
}
export { kort, uur };
