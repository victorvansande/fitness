# Fitness hub

Een rustige hub voor krachttraining. Per oefening noteer je enkel het aantal sets en je beste set, met daarnaast vijf vragen per maand en advies volgens vaste regels: meer, gelijk of minder.

Wie de pagina opent, krijgt een demo met verzonnen gegevens. Met *Begin op dit toestel* wordt het een persoonlijke hub, zonder account of sleutel.

## Waar de gegevens staan

Deze repo is openbaar en bevat **nooit** persoonlijke gegevens: geen gewichten, geen doelen, geen aandachtspunten, geen export. GitHub Pages kan zelf niets bewaren, dus de gegevens blijven op het toestel (`localStorage`).

- *Kopie bewaren* maakt één bestand met alles erin, *Kopie inladen* of *Kopie terugzetten* leest het. Op een gsm loopt dat via het deelvenster, want een gewone download opent in een app op het beginscherm van een iPhone een voorbeeld zonder weg terug.
- Om de dertig dagen vraagt de hub om een kopie (`#bewaar`), enkel als er iets nieuws in staat. *Volgende week* schuift dat zeven dagen op. Wanneer de laatste kopie gemaakt is, staat onder `fitness-kopie-v1`.
- Op een iPhone wijst de hub in Safari eerst naar het beginscherm: Safari kan de opslag wissen van een pagina die een week dicht blijft, en het icoon op het beginscherm heeft een eigen opslag.

- Wat de hub niet kan lezen in een kopie of in `fitness.json`, laat ze weg (`vul()` in `js/opslag.js`), zodat één beschadigd item de pagina niet blijvend breekt. Loopt het openen toch mis, dan toont ze een knop om de ruwe gegevens als bestand te bewaren.
- Is de opslag vol of afgesloten, dan zegt de hub dat ze niet kan bewaren.

### Extra: gsm en pc gelijk

Wie op twee toestellen hetzelfde wil zien, koppelt in de instellingen een aparte **privé-repo** (`fitness-data`), met alles in één bestand `fitness.json`. De pagina leest en schrijft dat bestand rechtstreeks via de API van GitHub. Wat al op het toestel stond, gaat mee.

- Toegang loopt via een *fine-grained* sleutel die enkel die ene repo mag lezen en schrijven. De eigenaar maakt hem zelf aan. Hij staat enkel in de opslag van de browser.
- De pagina weigert te koppelen met een repo die openbaar is.
- Alles staat eerst op het toestel zelf, dus de hub werkt ook zonder bereik. Daarna volgt het gelijkzetten.
- Elk item heeft een id en een tijdstempel. Bij het samenvoegen wint de laatste versie per item, en wat gewist is, blijft gewist. Een nieuwe versie is altijd later dan de versie die ze vervangt, ook als de klok van dat toestel achterloopt.
- Je instellingen hebben per onderdeel een tijdstempel (`profiel.tt`): weekdoel, weekplan, oefeningen, mijlpalen, aandachtspunten. Zo blijft een mijlpaal van je gsm staan als je pc intussen je weekplan aanpaste. Een nieuw onderdeel van `profiel` komt in `DELEN` (`js/opslag.js`), anders gaat het enkel mee met de nieuwste versie.

## Opbouw

| Bestand | Wat het doet |
|---|---|
| `js/data.js` | spiergroepen, oefeningen, kennisbank en bronnen |
| `js/reken.js` | al het rekenwerk: reeks, advies, records, achterstand (geen pagina, dus te testen) |
| `js/opslag.js` | bewaren, samenvoegen en gelijkzetten met GitHub |
| `js/fitbit.js` | leest de export van Fitbit (Google Takeout), volledig op het toestel |
| `js/grafiek.js` | de grafieken, als svg |
| `js/lichaam.js` | de lichaamskaart: de tekening en de kleurschaal |
| `js/demo.js` | de verzonnen gegevens, met een eenvoudig model van iemand die drie keer per week traint |
| `js/app.js` | de pagina zelf |
| `sw.js` | laat de hub openen zonder verbinding: bewaart bij het eerste bezoek alles uit de lijst `ALLES` (een nieuw bestand komt daar bij, een test bewaakt dat) |

Er is geen bouwstap: wat in de repo staat, staat online.

## Volgorde van de pagina

Een hoofdstuk staat er pas als er iets in kan staan (`tekenHoofdstukken()`): wie begint, ziet enkel *Training* en *Gewichten*.

De pagina volgt een bezoek aan de zaal: eerst de training, dan wat achterloopt, dan wat je de vorige keer haalde, en pas daarna de terugblik.

1. **Training.** In rust staat *Start training* bovenaan, met de reeks eronder. Tijdens een training telt enkel het logboek: oefening aantikken, sets, max reps en kg bijstellen, en *Eindig training* (op gsm blijft die knop onderaan in beeld). Na het eindigen staat de reeks bovenaan, want dan verandert ze.
2. **Lichaam.** Wat achterloopt. Bij het kiezen van een oefening krijgen diezelfde spiergroepen een stippelrand.
3. **Gewichten en mijlpalen.** Je max per oefening en de volgende stap.
4. **Verloop.** Advies, cijfers, golven, kalender, kracht en slaap.
5. **Maand.** Vijf vragen en Fitbit inladen: dat gebeurt samen, zo'n keer per maand.

## Training loggen

Alles van een lopende training staat in een concept op het toestel (`fitness-concept-v1`), want Safari herlaadt een pagina die je tussen twee sets verlaat. Pas *Eindig training* schrijft weg: de training in `tr` (`o` sets per oefening, `s` per spiergroep) en elke max in `gw` (`oefening-datum`). De vorige keer staat al ingevuld; stond er die dag al een max, dan gaat die voor. Via *Een andere dag invullen of aanpassen* open je elke dag, en daar kun je een training ook wissen: haar max gaat mee weg, en *Ongedaan maken* zet alles terug. Een training zonder oefeningen (uit Fitbit, of met *Enkel meetellen*) telt voor de week en wacht bovenaan op invullen.

Omdat je elke keer een max mag noteren, ook een lagere, kijkt het advies met `vooruit()` naar de laatste keer dat je je beste van de acht weken ervoor overtrof.

Een hoger weekplan raadt het advies pas aan als je het huidige haalt (90 % over vier volle weken, dezelfde maat als het vinkje bij de golven). Staat een spiergroep stil terwijl je haar plan niet haalt, dan zegt het advies dat eerst.

## Grafieken

- **Golven**: elke spiergroep staat op de maat van haar eigen weekplan, dus de stippellijn ligt overal even hoog. Raakt de golf die lijn, dan is het plan gehaald. Enkel volle weken: de lopende week zou anders elke maandag een instorting lijken.
- **Lijntjes per oefening** (`vonk()`): een open punt waar je begon, een stippellijn op die hoogte, een vol punt waar je nu staat, met de waarden als tekst eronder. Geen assen.

## Lichaamskaart

De kaart rekent per oefening. `TRAINT` in `data.js` zegt voor elke oefening welke spier ze traint en voor hoeveel: 1 voor de spier waarvoor je ze doet, een half of een kwart voor wat meehelpt, en niets voor de rest. Elk getal draagt zijn reden: `g` (groei gemeten), `v` (groei gemeten bij een gelijkaardige oefening), `a` (enkel spieractiviteit gemeten) of `s` (schatting). Een schatting is nooit meer dan een kwart; een test bewaakt dat.

| Oefening | Spier die meehelpt | Telt | Waarom |
| --- | --- | --- | --- |
| Bench press | voorkant schouder | ½ | groeide mee in tien weken (Lanza et al., 2024) |
| Bench press | triceps, buitenste kop | ½ | groeide mee (Brandão et al., 2020; Lanza et al., 2024) |
| Bench press | triceps, lange kop | 0 | geen meetbare groei (Brandão et al., 2020) |
| Bench press, fly | zij- en achterkant schouder | 0 | 3 tot 5 % van het maximum (Campos et al., 2020) |
| Fly | voorkant schouder | ¼ | minder activiteit dan bench press (Solstad et al., 2020) |
| Row | biceps | ½ | 5,2 % groei tegenover 11,1 % met een curl (Mannarino et al., 2021) |
| Lat pulldown | biceps | ½ | evenveel groei als met curls bij beginners (Gentil et al., 2015); voorzichtig op de helft gehouden |
| Lat pulldown | bovenrug | ¼ | minder activiteit dan bij een row (Lehman et al., 2004) |
| Pulldown, row | achterkant schouder | ¼ | actief, maar minder dan bij een reverse fly (Franke et al., 2015) |
| Lateral raise | voor- en achterkant schouder | ¼ | actief (Campos et al., 2020) |
| Trekken, curls | onderarmen | ¼ | bij pull-ups actief (Dickie et al., 2017), groei niet gemeten |
| Leg press | billen, binnenkant dij | ½ | 15,4 % en 6,2 % groei (Kinoshita et al., 2026) |
| Leg press | achterkant dij | ¼ | 3,1 % groei, tegenover 9 tot 14 % met leg curl (Kinoshita et al., 2026; Maeo et al., 2021) |
| Leg press | rechte dijspier | 0 | 1,1 % en niet significant, tegenover 13,2 % met leg extension (Kinoshita et al., 2026) |
| Squat | billen | 1 | evenveel groei als met hip thrusts (Plotkin et al., 2023) |
| Squat | achterkant dij | 0 | geen groei (Kubo et al., 2019; Plotkin et al., 2023) |
| Deadlift | onderrug, billen | ½ | hoge activiteit (Martín-Fuentes et al., 2020) |

De rest is een schatting op basis van welke gewrichten de oefening beweegt. De kleur is voor elke spier dezelfde maat: 4 gewogen sets per week is het minimum voor groei, 10 een goed doel (Currier et al., 2026; Pelland et al., 2026). Indirecte sets leveren samen hoogstens 5 op (`PLAFOND`, een keuze van de hub), zodat een spier zonder eigen oefening nooit verder dan de helft kleurt.

De stippellijn staat los van die kleur en volgt het eigen weekplan: een spiergroep onder 60 % van haar geplande sets loopt achter en krijgt bij het kiezen van oefeningen een stippelrand.

Een oude training met enkel `s` wordt gelijk verdeeld over de gekozen oefeningen, en de kaart zegt dat erbij.

De nek, handen, voeten en scheenbenen blijven bleek: daarvoor telt de hub niets.

## Reeks

De halter telt de weken waarin het doel gehaald is: elke volle week een schijf, elke vierde een grote. De animatie loopt één keer bij het openen, bij een nieuwe training en bij een tik op de kaart. Wie minder beweging vraagt aan zijn toestel, ziet meteen het eindbeeld. Een pauze breekt de reeks niet.

Elke week telt met het doel dat toen gold. `profiel.doel` is het huidige doel, `profiel.doelen` bewaart de vroegere met de laatste week waarin ze golden (`doel()` en `nieuwDoel()` in `js/reken.js`). Een nieuw doel telt vanaf deze week, behalve als die al rond is en je de lat hoger legt: dan begint het maandag.

## Letters

Lettergroottes staan in `rem` en de breekpunten in `em`, zodat de hele pagina meegroeit met de letter die iemand in zijn browser instelt. De grafieken zijn in px getekend en schalen als geheel mee: wie een breedte meet, deelt ze door `letter()` (`js/grafiek.js`). Op een iPhone verandert de systeemletter hier niets aan.

Het logo is effen koraal. Het verloop is voor het cijfer van de reeks.

## Fitbit

De nieuwe export (Google Health) zet elke nacht er twee keer in: `STAGES` en `CLASSIC`. De tweede telt stilliggen mee en komt soms meer dan twee uur hoger uit, dus `STAGES` gaat voor. Activiteiten die het horloge zelf herkende en die nooit bevestigd zijn, tellen niet mee.

## Nakijken

```bash
npm test
```

```bash
python3 -m http.server 4390
```

```bash
NODE_PATH=$(npm root -g) node test/pagina.cjs
```

De laatste doorloopt de hub in Chromium met een nagebootste GitHub: beginnen zonder sleutel, een kopie bewaren en inladen, een beschadigde kopie, een volle opslag, een training wissen, een verhuizing, een grotere letter in de browser, koppelen, twee toestellen tegelijk (waarvan één met een klok die achterloopt), geen verbinding, en geen overloop op zes schermmaten. De demo hangt af van de dag: met `DAG=2026-12-27` ervoor draait alles op die datum.

## Demo op victorvansande.be

De demo op `victorvansande.be/hub/fitness/` is een kopie van deze app, die in de demo vastzit en geen enkele verbinding mag maken. Na een wijziging hier: draai in de repo `cv`

```bash
node tools/fitness-demo.js ../fitness
```

## Verhuizen naar een eigen adres

De browser bewaart gegevens per adres, dus wie verhuist, neemt ze mee met een kopie. Dat vraagt vier stappen, in deze volgorde:

1. Bij de beheerder van het domein een `CNAME`-regel toevoegen: naam `fitness`, waarde `<naam>.github.io`.
2. Bestaat die regel, zet dan het adres in `ADRES` (`js/data.js`) en in een nieuw bestand `CNAME` in de hoofdmap, samen in één commit. Doe dit niet vroeger: GitHub stuurt het oude adres meteen door.
3. In de instellingen van de repo, onder *Pages*, *Enforce HTTPS* aanzetten zodra het certificaat er is.
4. De hub nog één keer openen via het oude icoon. Ze blijft daar werken uit de bewaarde versie en toont een paneel met drie stappen: kopie bewaren, nieuw adres openen, kopie inladen. Wie twee toestellen koppelde, koppelt op het nieuwe adres opnieuw.

## Afspraken

- Nooit echte gegevens in deze repo, ook niet in een test of een voorbeeld.
- Alle pagina's op hetzelfde adres (`<naam>.github.io`) delen de opslag van de browser, dus ook de sleutel. Zet daar geen code van onbekenden, en geef de sleutel enkel toegang tot de privé-repo.
- De pagina staat op `noindex`.

## Van anderen

Figtree (SIL OFL 1.1, `fonts/OFL.txt`) en `js/qr.js` uit qrcode-generator (MIT, Kazuhiko Arase).
