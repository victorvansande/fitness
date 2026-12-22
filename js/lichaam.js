// Het lichaam, van voren en van achteren. Elke spier is een lijst van punten op de rechterhelft (x = afstand tot het midden),
// die gespiegeld wordt. De punten worden een vloeiende gesloten lijn, zodat de figuur dezelfde zachte vormen heeft als de hub.
// De namen zijn die van SPIER in data.js; een lege naam is een stuk dat de hub niet telt.
// Het lichaam zelf (de witte rand) is geen aparte tekening: het zijn dezelfde vormen met een dikke witte lijn eronder.
const ARM = [['onderarm', [57, 160, 63, 163, 70, 182, 77, 210, 74, 214, 66, 196, 59, 178]], ['onderarm', [51, 160, 55, 172, 61, 193, 69, 214, 65, 215, 56, 196, 50, 174]], ['', [68, 220, 77, 218, 83, 232, 80, 247, 73, 246, 69, 234]]];
const HOOFD = ['', [0, 8, 13, 13, 17, 28, 13, 44, 6, 53, 0, 55]];
export const VOOR = [HOOFD,
  ['', [5, 61, 11, 66, 24, 75, 34, 79, 20, 82, 5, 81]],
  ['borst', [3, 87, 17, 85, 29, 88, 33, 100, 33, 112, 24, 122, 11, 124, 3, 120]],
  ['voorschouder', [32, 85, 41, 82, 46, 90, 44, 104, 38, 111, 36, 98]],
  ['zijschouder', [46, 83, 54, 91, 56, 104, 52, 117, 46, 111, 50, 98]],
  ['biceps', [42, 115, 49, 116, 55, 126, 57, 143, 54, 155, 48, 152, 43, 134]], ...ARM,
  ['buik', [3, 129, 15, 128, 16, 142, 3, 143]], ['buik', [3, 147, 16, 146, 16, 160, 3, 161]], ['buik', [3, 165, 16, 164, 15, 179, 3, 180]], ['buik', [3, 184, 15, 183, 12, 199, 6, 212, 3, 213]],
  ['schuin', [21, 128, 32, 119, 32, 138, 28, 158, 28, 175, 20, 184, 20, 156]],
  ['', [18, 192, 28, 182, 31, 193, 24, 203, 13, 216, 14, 204]],
  ['voor', [31, 201, 37, 220, 38, 248, 34, 276, 28, 288, 29, 258, 30, 228]], ['rechtedij', [20, 212, 27, 206, 26, 236, 25, 268, 21, 285, 15, 262, 15, 232]], ['voor', [11, 244, 13, 262, 18, 286, 16, 299, 10, 292, 8, 268]],
  ['adductoren', [4, 222, 10, 218, 11, 232, 8, 246, 5, 238]], ['', [14, 303, 22, 296, 27, 300, 26, 311, 20, 317, 14, 312]],
  ['kuiten', [28, 316, 33, 332, 31, 354, 25, 380, 25, 350]], ['', [18, 321, 24, 321, 22, 350, 20, 384, 16, 384, 16, 350]], ['kuiten', [12, 316, 14, 346, 13, 372, 9, 352, 7, 330]],
  ['', [13, 391, 22, 391, 27, 407, 21, 413, 12, 411]]];
export const ACHTER = [HOOFD,
  ['', [2, 60, 8, 62, 14, 74, 33, 80, 30, 84, 15, 82, 2, 80]], ['bovenrug', [2, 85, 15, 87, 27, 89, 21, 98, 14, 110, 5, 135, 2, 135]],
  ['achterschouder', [38, 82, 46, 84, 49, 95, 49, 109, 45, 107, 32, 93]], ['zijschouder', [50, 87, 56, 100, 53, 117, 52, 108, 53, 98]],
  ['lats', [17, 113, 29, 97, 40, 109, 38, 128, 32, 146, 24, 160, 9, 169, 7, 142]],
  ['triceps', [50, 119, 56, 120, 61, 136, 61, 151, 57, 156, 53, 140]], ['langekop', [43, 113, 46, 118, 50, 140, 52, 157, 47, 153, 42, 134]], ...ARM,
  ['onderrug', [2, 146, 5, 168, 8, 174, 22, 167, 25, 180, 12, 188, 2, 193]],
  ['billen', [3, 199, 13, 193, 27, 187, 35, 202, 34, 221, 21, 230, 7, 229, 3, 219]],
  ['achter', [25, 235, 36, 227, 38, 250, 34, 278, 28, 297, 26, 268]], ['achter', [8, 235, 20, 235, 22, 264, 22, 291, 15, 300, 9, 270]],
  ['kuiten', [23, 304, 31, 312, 34, 332, 29, 354, 23, 358, 22, 332]], ['kuiten', [11, 306, 19, 304, 18, 336, 17, 360, 9, 349, 7, 327]], ['', [13, 366, 25, 364, 22, 389, 15, 389]], ['', [12, 394, 23, 394, 25, 408, 18, 413, 11, 408]]];

const r = x => Math.round(x * 10) / 10;
function vorm(l, kant) {
  const p = []; for (let i = 0; i < l.length; i += 2) p.push([l[i] * kant, l[i + 1]]);
  // Hoofd: enkel de rechterhelft staat in de lijst, de linkerkant komt erbij zodat er geen naad door loopt.
  if (l[0] === 0) for (let i = l.length - 4; i > 0; i -= 2) p.push([-l[i] * kant, l[i + 1]]);
  const n = p.length, s = .15; let d = `M${r(p[0][0])} ${r(p[0][1])}`;
  for (let i = 0; i < n; i++) { const a = p[(i - 1 + n) % n], b = p[i], c = p[(i + 1) % n], e = p[(i + 2) % n]; d += `C${r(b[0] + (c[0] - a[0]) * s)} ${r(b[1] + (c[1] - a[1]) * s)} ${r(c[0] - (e[0] - b[0]) * s)} ${r(c[1] - (e[1] - b[1]) * s)} ${r(c[0])} ${r(c[1])}`; }
  return d + 'Z';
}
const paden = l => l.flatMap(([g, p]) => p[0] === 0 ? [[g, vorm(p, 1)]] : [[g, vorm(p, 1)], [g, vorm(p, -1)]]);

/* Kleur: grijs zonder sets, perzik tot het minimum van vier, dan roze naar violet bij tien, voor elke spier dezelfde maat. Gemengd in oklab door de browser zelf. */
const TRAP = [[0, '#fcdcc2'], [.4, '#f2a184'], [.7, '#cd6b93'], [1, '#67498f']];
export function kleur(deel) {
  if (!(deel > .02)) return '#ddd3d5'; if (deel >= 1) return TRAP.at(-1)[1];
  const i = TRAP.findIndex(t => t[0] > deel), [a, ka] = TRAP[i - 1], [b, kb] = TRAP[i]; return `color-mix(in oklab, ${kb} ${Math.round(100 * (deel - a) / (b - a))}%, ${ka})`;
}
export function figuur(l, titel, K, { op, kies }) {
  const P = paden(l), groepen = [...new Set(P.map(p => p[0]))].filter(Boolean);
  return `<figure><svg viewBox="-92 0 184 422" role="img" aria-label="${titel}"><g class="huid">${P.map(p => `<path d="${p[1]}"/>`).join('')}</g><g class="stil">${P.filter(p => !p[0]).map(p => `<path d="${p[1]}"/>`).join('')}</g><g class="raak">${P.filter(p => p[0]).map(p => `<path data-doe="spier" data-g="${p[0]}" d="${p[1]}"/>`).join('')}</g>${groepen.sort((a, b) => (op.has(a) || a === kies) - (op.has(b) || b === kies)).map(g => `<g class="spier${op.has(g) ? ' op' : ''}${g === kies ? ' kies' : ''}" data-doe="spier" data-g="${g}" style="fill:${kleur(K[g].deel)}"><title>${K[g].naam}: ${String(Math.round(K[g].som * 10) / 10).replace('.', ',')} van 10 sets</title>${P.filter(p => p[0] === g).map(p => `<path d="${p[1]}"/>`).join('')}</g>`).join('')}</svg><figcaption>${titel}</figcaption></figure>`;
}
