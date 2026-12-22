// Doorloopt de hub in Chromium met een nagebootste GitHub. Starten: python3 -m http.server 4390, dan NODE_PATH=$(npm root -g) node test/pagina.cjs
const { chromium, devices } = require('playwright'), assert = require('node:assert/strict');
const URL_ = process.env.HUB || 'http://localhost:4390/index.html', T = 'github_pat_test';
(async () => {
  const b = await chromium.launch(), repo = { tekst: null, sha: 0, prive: true, schrijf: true, puts: 0, tussen: null }, fouten = [];
  const maak = async (o = {}) => { const c = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'nl-BE', timezoneId: 'Europe/Brussels', ...o });
    await c.route('https://api.github.com/**', async r => { const q = r.request(), kop = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }, j = (status, x) => r.fulfill({ status, headers: kop, contentType: 'application/json', body: JSON.stringify(x) });
      if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: kop });
      if (repo.uit) return r.abort(); if (q.headers().authorization !== 'Bearer ' + T) return j(401, {});
      if (!q.url().endsWith('fitness.json')) return j(200, { private: repo.prive, permissions: { push: true } });
      if (q.method() === 'GET') return repo.tekst == null ? j(404, {}) : j(200, { sha: 's' + repo.sha, content: Buffer.from(repo.tekst).toString('base64').replace(/(.{60})/g, '$1\n') });
      if (!repo.schrijf) return j(403, {}); const d = q.postDataJSON(); if (repo.tussen) { repo.tussen(); repo.tussen = null; }
      if (repo.tekst != null && d.sha !== 's' + repo.sha) return j(409, {}); repo.tekst = Buffer.from(d.content, 'base64').toString(); repo.sha++; repo.puts++; return j(200, {}); });
    const p = await c.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', e => fouten.push(e.stack)); p.on('console', m => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && fouten.push(m.text())); return p; };
  const inhoud = () => JSON.parse(repo.tekst), stand = (p, r) => p.waitForFunction(r => new RegExp(r).test(document.querySelector('#stand').textContent), r);
  const train = async p => { await p.click('[data-doe=start]'); await p.click('[data-o=dbpress][data-doe=erbij]'); await p.click('[data-doe=eindig]'); };
  // de delen hebben niets van elkaar nodig en lopen dus tegelijk
  const koppelen = async () => {
  // demo: werkt, bewaart niets
  let p = await maak(); await p.goto(URL_); assert.ok(await p.isVisible('#demo-label')); await train(p); await p.waitForSelector('text=Klaar. '); assert.equal(await p.evaluate(() => localStorage.length), 0);
  await p.click('#toast button'); await p.waitForSelector('#sessie .oefk'); await p.click('[data-doe=annuleer]'); await p.waitForSelector('[data-doe=start]');
  // koppelen: verkeerde sleutel, openbare repo, enkel lezen, en dan goed
  await p.click('.tandwiel'); const koppel = async s => { await p.fill('[name=eigenaar]', 'iemand'); await p.fill('[name=sleutel]', s); await p.click('#i-form .kn'); };
  await koppel('fout'); await p.waitForSelector('#i-fout:not([hidden])'); assert.match(await p.textContent('#i-fout'), /aanvaardt/);
  repo.prive = false; await koppel(T); await p.waitForFunction(() => /openbaar/.test(document.querySelector('#i-fout').textContent)); repo.prive = true;
  repo.schrijf = false; await koppel(T); await p.waitForFunction(() => /schrijven/.test(document.querySelector('#i-fout').textContent)); assert.equal(await p.evaluate(() => localStorage.length), 0); repo.schrijf = true;
  await koppel(T); await stand(p, 'Gelijkgezet'); assert.ok(!(await p.isVisible('#demo-label'))); assert.equal(inhoud().tr.length, 0);
  // een training loggen: herladen halverwege wist niets, een halve max wordt geweigerd, en na Eindig staat alles op GitHub
  await p.click('[data-doe=start]'); await p.click('[data-o=dbpress][data-doe=erbij]'); assert.equal(await p.inputValue('#w1'), ''); await p.fill('#w1', '10'); await p.reload(); assert.equal(await p.inputValue('#w1'), '10');
  await p.click('[data-doe=eindig]'); await p.waitForSelector('text=herhalingen en kg in'); await p.fill('#w2', '24'); await p.click('[data-f="w0+"]'); assert.match(await p.textContent('#v-titel'), /1 oefening, 4 sets/);
  await p.click('[data-o=curl][data-doe=erbij]'); await p.click('[data-o=lateral][data-doe=erbij]'); await p.click('[data-doe=weg]'); await p.click('[data-doe=eindig]'); await p.waitForSelector('text=Klaar. '); assert.match(await p.textContent('#klaar'), /Dumbbell press.*Max 10\s×\s24\skg.*4 sets/); for (let i = 0; i < 60 && !inhoud().tr.length; i++) await p.waitForTimeout(100); await stand(p, 'Gelijkgezet'); assert.equal(inhoud().tr.length, 1); { const [t] = inhoud().tr, som = o => Object.values(o).reduce((a, b) => a + b, 0); assert.deepEqual(t.o, { dbpress: 4, curl: 3 }); assert.equal(som(t.o), som(t.s)); assert.deepEqual(inhoud().gw.map(g => [g.o, g.kg, g.h]), [['dbpress', 24, 10]]); assert.equal(await p.evaluate(() => localStorage['fitness-concept-v1'] ?? null), null); }
  // tweede toestel via de koppelcode uit de QR
  await p.goto(URL_ + '#instellingen'); await p.click('[data-doe=tweede]'); await p.waitForSelector('.qr svg');
  const code = await p.evaluate(async () => (await import('./js/opslag.js')).code(JSON.parse(localStorage['fitness-koppeling-v1'])));
  const g = await maak(devices['Pixel 7']); await g.goto(URL_ + '#' + code); await g.waitForSelector('#k-ja'); assert.ok(!g.url().includes('fh1')); assert.equal(await g.evaluate(() => localStorage.length), 0); await g.click('#k-ja'); await stand(g, 'Gelijkgezet'); await g.waitForSelector('text=Klaar. ');
  // tegelijk wijzigen: het ene toestel schrijft net tussen lezen en schrijven van het andere
  repo.tussen = () => { const d = inhoud(); d.pz.push({ id: 'pX', van: '2026-01-01', tot: '2026-01-08', t: Date.now() }); repo.tekst = JSON.stringify(d); repo.sha++; };
  await g.click('#gw [data-o=dbpress]'); await g.fill('#o-kg', '22,5'); await g.fill('#o-h', '9'); await g.click('#o-ok'); await g.waitForTimeout(2200); assert.equal(inhoud().pz.length, 1); assert.equal(inhoud().gw[0].kg, 22.5);
  // aanpassen en wissen: de training en haar max gaan samen
  await g.click('[data-doe=invullen]'); await g.click('[data-f=open-dbpress]'); assert.equal(await g.inputValue('#w2'), '22,5'); await g.click('[data-doe=annuleer]'); await g.click('[data-doe=tik-weg]'); await g.waitForSelector('[data-doe=start]'); await g.click('#toast button'); await g.waitForSelector('#klaar:not([hidden])'); await g.waitForTimeout(1600); await stand(g, 'Gelijkgezet');
  // zonder verbinding blijft alles werken, daarna komt het goed
  repo.uit = true; await g.click('[data-doe=mnd][data-w=soms]'); await stand(g, 'Geen verbinding'); await g.reload(); assert.equal(await g.getAttribute('[data-doe=mnd][data-w=soms]', 'aria-pressed'), 'true'); repo.uit = false; await g.reload(); await stand(g, 'Gelijkgezet'); assert.equal(inhoud().mnd[0].klacht, 'soms');
  await p.goto(URL_); await stand(p, 'Gelijkgezet'); await p.reload(); assert.match(await p.textContent('#gw [data-o=dbpress]'), /9 × 22,5 kg/);
  const puts = repo.puts; await p.reload(); await stand(p, 'Gelijkgezet'); assert.equal(repo.puts, puts, 'niets nieuws, dus niets schrijven');
  // vreemde inhoud in het databestand wordt nooit html
  { const d = inhoud(); d.profiel.letop = ['<img src=x onerror=alert(1)>']; d.profiel.t = Date.now() + 1e6; repo.tekst = JSON.stringify(d); repo.sha++; await p.reload(); await stand(p, 'Gelijkgezet'); await p.click('[data-doe=tik-weg]'); await p.click('[data-doe=start]'); assert.match(await p.textContent('.tips'), /<img/); assert.equal(await p.locator('.tips img').count(), 0); await p.click('[data-doe=annuleer]'); await train(p); await p.waitForTimeout(1600); await stand(p, 'Gelijkgezet'); }
  // ontkoppelen wist dit toestel, niet de repo
  await p.goto(URL_ + '#instellingen'); await p.click('[data-doe=los]'); await p.click('#l-ja'); await p.waitForSelector('#i-form'); assert.equal(await p.evaluate(() => localStorage.length), 0); assert.equal(inhoud().tr.filter(t => !t.x).length, 1);
  };
  // lichaamskaart en reeks: tikken op een spier toont haar cijfers, en een volle week hangt een schijf bij
  const lichaam = async () => { const q = await maak({ reducedMotion: 'reduce' }); await q.goto(URL_); await q.locator('.spier[data-g=billen] path').first().click(); assert.match(await q.textContent('#l-spier'), /Enkel indirect/); assert.match(await q.textContent('#l-spier'), /Leg press.*telt half \(groei gemeten\)/); assert.equal(await q.inputValue('#l-kies'), 'billen'); await q.selectOption('#l-kies', 'kuiten'); assert.equal(await q.locator('.spier.kies[data-g=kuiten]').count(), 2); await q.click('[data-doe=dagen][data-n="28"]'); assert.match(await q.textContent('#l-spier'), /per week/);
    // wat achterloopt, staat gestippeld bij het kiezen; een andere dag aanvullen kan ook, en op een dag die al vol is, niet per ongeluk
    await q.click('[data-doe=start]'); assert.ok(await q.locator('.knoppen .op').count() > 0); await q.click('[data-doe=annuleer]'); await q.click('[data-doe=dag]'); assert.ok(await q.isVisible('#s-d')); await q.click('[data-doe=annuleer]');
    assert.equal(await q.locator('.reeks .schuif, .reeks .veer').count(), 0); const n = () => q.locator('.reeks .golf').count(), voor = await n(); await q.evaluate(async () => { document.querySelector('[data-doe=doel][data-n="2"]').click(); }); await train(q); assert.match(await q.textContent('.reeks'), /Nog één training/); assert.ok(await n() >= voor); await q.context().close(); };
  // een max die al bij een dag staat, komt mee als je die dag aanvult, en gaat nooit verloren
  const aanvullen = async () => { const q = await maak({ reducedMotion: 'reduce' }); await q.goto(URL_ + '#instellingen'); await q.click('[data-doe=leeg]'); const d = await q.evaluate(async () => { const R = await import('./js/reken.js'), S = JSON.parse(localStorage['fitness-data-v1']), d = R.plus(R.vandaag(), -1); S.tr = [{ id: 't' + d, d, s: {}, min: 44, bron: 'fitbit', t: 1 }]; S.gw = [{ id: 'dbpress-' + d, o: 'dbpress', d, kg: 17, h: 9, t: 1 }]; localStorage['fitness-data-v1'] = JSON.stringify(S); return d; });
    await q.goto(URL_); await q.reload(); await q.click('[data-doe=vul]'); await q.click('[data-o=dbpress][data-doe=erbij]'); assert.equal(await q.inputValue('#w2'), '17'); await q.click('[data-doe=eindig]'); const S = await q.evaluate(() => JSON.parse(localStorage['fitness-data-v1'])); assert.equal(S.gw[0].kg, 17); assert.ok(!S.gw[0].x); assert.deepEqual(S.tr[0].o, { dbpress: 3 }); assert.equal(S.tr[0].min, 44); assert.equal(S.tr[0].d, d); await q.context().close(); };
  // elke maat, elk scherm: geen overloop, raakvlakken groot genoeg
  const maten = [{ viewport: { width: 1280, height: 900 } }, { viewport: { width: 950, height: 800 } }, devices['iPhone SE'], devices['iPhone 13'], devices['Pixel 7'], devices['Galaxy S8']].map(o => async () => { const q = await maak(o); for (const h of ['', '#kennis', '#instellingen']) { await q.goto(URL_ + h); if (h === '') { await meet(q, o, h); await q.click('[data-doe=start]'); await q.click('[data-o=dbpress][data-doe=erbij]'); } await meet(q, o, h); } await q.context().close(); });
  const meet = async (q, o, h) => { const r = await q.evaluate(() => ({ o: document.documentElement.scrollWidth - innerWidth, klein: [...document.querySelectorAll('button,summary,.toc a,input')].filter(e => e.checkVisibility({ visibilityProperty: true })).filter(e => e.getBoundingClientRect().height < 41).map(e => e.outerHTML.slice(0, 80)) })); assert.ok(r.o <= 0, `overloop ${r.o} op ${o.viewport.width}${h}`); assert.deepEqual(r.klein, []); };
  await Promise.all([koppelen, lichaam, aanvullen, ...maten].map(f => f()));
  assert.deepEqual(fouten, []); console.log('alles in orde'); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
