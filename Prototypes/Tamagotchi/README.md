# Tamagotchi

## Concept
Een digitaal huisdier dat de leerling verzorgt door te lezen. Het huisdier "eet" en groeit wanneer de leerling teksten leest én laat zien dat die begrepen zijn. Zo wordt dagelijks lezen een gewoonte waar de leerling zelf zin in heeft.

## Kernfunctionaliteiten
- Huisdier krijgt voeding/energie door goed beantwoorde begripsvragen (niet door alleen klikken of tijd)
- Huisdier groeit en ontwikkelt zich naarmate de leerling vooruitgaat
- Uiterlijk en accessoires vrij te spelen
- Mild systeem: het huisdier "verdwijnt" nooit, zodat leerlingen niet afhaken na een gemiste dag

## Onderzoeksvraag
Lezen leerlingen vaker en uit zichzelf wanneer hun leesvoortgang gekoppeld is aan de verzorging van een digitaal huisdier?

## Aandachtspunten
- Beloning moet gekoppeld zijn aan begrip, anders gaan leerlingen skimmen.
- Geen schuldgevoel of straf bij niet lezen.

## Wat het doet
Het huisdier heet Pagi, van "pagina". Hij staat als widget bovenop een leesapp.

- Lees je een pagina rustig (minstens 4 seconden), dan krijg je een woordbrokje.
- Heeft Pagi honger, dan gaat hij op de aanbevolen les zitten en wenkt hij.
- Tik je tijdens het lezen op een nieuw woord, dan komt het in zijn woordenboekje.
- Vind je in de speurtocht de zin met het antwoord, dan krijg je een ster. Pagi noemt de tekststructuur (oorzaak en gevolg, tijdvolgorde, vergelijken, probleem en oplossing). Fout kost niets: je krijgt een tip.
- Vind je een tekststructuur 3 keer, dan heb je een leeskracht en krijgt Pagi een voorwerp (vergrootglas, klokje, weegschaal, gereedschapskist).
- Na een les vergelijkt Pagi je alleen met je eigen vorige les.
- Pagi groeit van Bladje naar Boekling na 3 lessen of na je eerste leeskracht.
- Een nieuw soort tekst maakt Pagi nieuwsgierig.
- Klik op Pagi om hem te voeren, te aaien, een woordspel te doen of kleding te kopen met sterren. In het paneel staan ook je leeskrachten, je woorden en hoe Pagi groeit.
- Lees je een tijd niet, dan valt hij in slaap. Eén gelezen pagina maakt hem weer wakker. Hij gaat nooit dood.
- Tijdens een toets is Pagi verborgen.

Elke leerling heeft een eigen Pagi. De app geeft bij het starten een opslag en een profiel mee:

```ts
mountPagi({ storage: createLocalStorage(`pagi-${leerlingId}`), profile: "hulp" });
```

Profielen: `standaard`, `hulp` (tip bij elke vraag), `uitdaging` (de app stelt lastigere vragen) en `verzamelaar` (leeskrachten heten kaarten).

De demo "Leesplein (dummy)" begint met "Wie ben jij?". Daar kies je Sem, Daan, Sanne of Mo. Wissel je van leerling, dan krijg je een andere Pagi; kom je terug, dan staat je eigen Pagi er nog. Bovenaan staat een aparte demobalk met "+1 schooldag", "Opnieuw" en de laatste events.

Pagi leest nooit de inhoud van de pagina. Hij krijgt alleen events en zoekt de elementen met `data-pagi-perch="reading"` (de tekst) en `data-pagi-perch="recommend"` (de aanbevolen les) op om te weten waar hij moet zitten.

## Starten
Nodig: Node.js 22.12 of nieuwer.

```sh
npm install
npm run dev
```

Open daarna http://localhost:5173.

Andere opdrachten:
- `npm test`: tests van de spelregels
- `npm run e2e`: tests in de browser (eenmalig eerst `npx playwright install chromium`)
- `npm run build:widget`: maakt `dist/pagi-widget.js`, dat je met één `<script>`-tag op elke pagina zet

In een React-app kun je ook `mountPagi()` uit `src/pagi` aanroepen.

## Events
Een app praat met Pagi via `window.Pagi.emit(type, payload)`. `structure` is `oorzaak`, `tijd`, `vergelijk` of `probleem`.

| type | payload | wat Pagi doet |
| --- | --- | --- |
| `view_changed` | `{ view: "overview" \| "reading" \| "toets" }` | Kiest zijn plek; wenkt in het overzicht als hij honger heeft |
| `lesson_started` | `{ genre }` | Nieuw soort tekst: nieuwsgierig +25 |
| `page_opened` | – | Start de leestimer |
| `page_read` | – | Binnen 4 seconden: niets. Anders +1 woordbrokje en energie +10, en hij wordt wakker als hij sliep |
| `word_tapped` | `{ word }` | Zet het woord in zijn woordenboekje |
| `structure_question` | `{ question, signal, structure }` | Stelt de vraag; bij profiel `hulp` met een tip |
| `evidence_found` | `{ signal, structure }` | +1 ster, blij +10, telt mee voor de leeskracht |
| `evidence_missed` | `{ signal, structure }` | Geeft een tip; er gaat niets verloren |
| `lesson_finished` | – | +2 sterren, vergelijkt met de vorige les, groeit als het kan |
| `profile_set` | `{ profile }` | Past de manier van helpen aan |
| `quiet` | `{ on: boolean }` | Verbergt zich of komt terug |
| `demo_day` | – | Alleen voor de demo: één schooldag verval |
| `demo_reset` | – | Alleen voor de demo: terug naar het begin |

## Afhankelijkheden
- `react` en `react-dom`: Pagi en de demo zijn in React gemaakt.
- `lucide-react`: het kruisje om het paneel te sluiten en de pictogrammen van de leeskrachten.
- `@fontsource/atkinson-hyperlegible`, `@fontsource/baloo-2` en `@fontsource/nunito`: de lettertypen van de demo, zonder ze van internet te laden.

## Bevindingen
_Nog in te vullen na testen._
