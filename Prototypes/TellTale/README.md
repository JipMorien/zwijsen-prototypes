# TellTale

## Concept
Interactieve verhalen waarin de leerling keuzes maakt. Bij elke keuze staat in de tekst wat slim is om te doen. Wie goed leest, kiest de keuze die past bij de tekst. Wie dat niet doet, krijgt geen "fout!"-scherm: er gaat iets mis in het verhaal, de hoofdpersoon herstelt zich en het verhaal gaat verder.

Hoe meer keuzes bij de tekst passen, hoe mooier het einde. Alleen wie alle aanwijzingen vindt, krijgt het geheime einde. Zo zit de motivatie in het lezen zelf (feedback van Zwijsen): het verhaal wordt beter doordat je beter leest.

Aan het einde ziet de leerling geen cijfer, maar "Jouw tocht": per keuze wat er in het verhaal gebeurde ("Een spoor!", "Krak!"). Bij keuzes die goed gelezen waren staat "Goed gelezen!". Bij de andere keuzes kan de leerling zelf openklikken wat er in de tekst stond. Er staan alleen positieve berichten bij (beter gelezen dan vorige keer, goed gemarkeerd), nooit een score of wat er misging. Het is geen toets: voor het kind moet het einde motiveren. Scores worden wel bewaard, zodat een leerkrachtoverzicht ze later kan tonen. Elke keuze hoort bij een tekststructuur (oorzaak en gevolg, volgorde, vergelijken, probleem en oplossing); die staat in de data, maar wordt niet aan het kind getoond.

Drie dingen zorgen dat opnieuw lezen ook echt lezen is:
- **Varianten:** elke keuze heeft 2 of 3 versies van de aanwijzing. Bij elke leesbeurt kiest de app per keuze een andere versie dan de vorige keer, dus wie de antwoorden onthoudt, zit er de volgende keer naast.
- **Sporen:** fouten komen later terug in het verhaal (een natte schoen, een gescheurde mouw, een moeie vos) en in het einde.
- **Zichtbare sporen:** naast het verhaal staat een kaartje "Onderweg" met wat de leerling meedraagt: een natte schoen, een scheur in de mouw, of juist de vos als nieuwe vriend. De lucht achter het verhaal gaat van ochtend naar avond. Elke keuze kost wat tijd, en een keuze die niet bij de tekst past kost extra. Wie goed leest, is 's middags klaar; wie veel mist, komt in het donker thuis, net als in het einde.
- **Eerst lezen, dan de vraag:** bij een keuze ziet de leerling eerst alleen de tekst. Pas na "Klaar met lezen" verschijnt de vraag, en dan is de tekst weg. Zo weet de leerling niet waar hij naar moet zoeken en moet hij de hele tekst lezen; vooruit scrollen naar de vraag en dan terugzoeken kan niet. Alleen de zinnen die de leerling zelf heeft gemarkeerd blijven zichtbaar in het speurdersboekje.
- **Nog eens lezen:** bij de vraag kan de leerling op "Lees het nog eens" tikken. De tekst komt dan terug, maar het kost wat tijd: de lucht wordt een beetje donkerder. Het telt niet mee voor het einde, maar laat een klein teken achter: "teruggelezen" in "Jouw tocht" en op het kaartje "Onderweg". Het aantal keer wordt bewaard voor een leerkrachtoverzicht later. Zo is de verdwijnende tekst minder streng voor zwakkere lezers, zonder dat het een gratis uitweg wordt.
- **Markeerstift en speurdersboekje:** de leerling kan tijdens het lezen op een zin tikken om hem te markeren, net als de markeerstift in Estafette. De markeerstift heeft 2 strepen per bladzijde (`INK_PER_PAGE`), dus alles markeren kan niet: de leerling moet kiezen wat het belangrijkst is. Een streep weghalen geeft de inkt terug. Gemarkeerde zinnen staan bij elke keuze in het speurdersboekje. Het einde prijst de leerling als de gemarkeerde zinnen echte aanwijzingen waren. "Je had de aanwijzing wel gemarkeerd!" helpt de leerling (en de leerkracht) te zien of het misging bij het vinden of bij het begrijpen van de aanwijzing.
- **Hoe weet je dat?** Kiest de leerling goed, dan vraagt de app om bewijs: de leerling tikt op de zin uit het verhaal die laat zien dat de keuze klopt. Er zijn drie zinnen, die alle drie echt in de tekst stonden: de aanwijzing en twee zinnen die erop lijken maar het niet bewijzen. Er is één poging. Bij een goede zin staat er "Goed bewezen!", bij een andere zin "Je koos goed!" en wordt de juiste zin groen. Alleen een keuze die past én bewezen is telt mee voor het geheime einde en laat een ballon groeien. Zo levert gokken weinig op: wie gokt, weet ook niet welke zin het bewijst. De leerkracht ziet per keuze of er bewijs gevonden is.
- **Rustig lezen zonder tijdslimiet:** er is geen timer. Klikt de leerling veel sneller door dan iemand kan lezen (minder dan een kwart seconde per woord, `RUSH_SECONDS_PER_WORD`), dan verschijnt één keer per bladzijde een vriendelijke vraag: "Wacht even, dat ging wel heel snel!" De leerling kiest zelf: "Ik lees het nog even" of "Ik heb het gelezen". Er wordt niets geblokkeerd. Bij teruglezen en bij korte teksten komt de vraag niet. De leerkracht ziet hoe vaak het gebeurde.
- **Omwegen zijn langer:** een keuze die niet past leidt naar een omweg van een paar alinea's. Gokken kost dus meer leeswerk dan één keer goed lezen.
- **Scanbestendige aanwijzingen:** de tekst noemt altijd álle keuzes, niet alleen de goede. Mama zegt bijvoorbeeld dat Pluis niet van water houdt, muizen met rust laat en het liefst in de zon ligt; het bordje zegt welke plek bij welk ding hoort. Wie alleen zoekt naar een woord dat op een knop staat, vindt dus alle drie. Pas wie de zinnen begrijpt en combineert, weet het antwoord. Woorden als "niet", "maar" en "als laatste" doen ertoe.
- **Woordhulp:** moeilijke woorden (varens, mos, leuning) hebben een stippellijn. Tikt de leerling erop, dan verschijnt een korte uitleg onder de alinea. Zo mist een leerling een aanwijzing niet door één onbekend woord. De uitleg verklapt nooit het antwoord.
- **Puzzels:** twee keer in het verhaal is er een kleine puzzel over een tekststructuur. Bij "Mila speurt" koppelt de leerling wat Mila ziet aan wat het betekent (oorzaak en gevolg). Bij "Mila vertelt" zet de leerling de gebeurtenissen in de goede volgorde (tijdvolgorde). Een puzzel telt niet mee voor het einde: de leerling probeert tot het klopt. Wat goed is wordt groen en blijft staan, de rest gaat terug met een hint.
- **Jouw naam in het verhaal:** op de homepage vult de leerling één keer zijn naam in. De leerling is de helper van Mila: "Help jij me zoeken, Noor?" De uil, de vos en Mila praten met de leerling. Zonder naam heet de leerling "speurder".
- **Tekst stukje voor stukje:** de tekst verschijnt per alinea. Na elke alinea tikt de leerling op "Verder lezen". Pas na de laatste alinea verschijnt "Klaar met lezen". Dat geeft rust en spanning, net als een bladzijde omslaan.
- **Achtergrondgeluid:** met de knop rechtsboven zet de leerling zacht geluid aan dat bij de plek past: wind en vogels in het bos, stromend water bij de beek en de rivier, wind bij de molen, en krekels als het donker wordt. Het geluid staat standaard uit, want in een klas is dat fijner. Het geluid wordt in de browser gemaakt; later kunnen echte opnames het vervangen.
- **Voortgang:** de homepage toont per verhaal hoe vaak het gelezen is en of het geheime einde gevonden is. Het einde zegt het als de leerling beter las dan vorige keer. Scores worden alleen in de browser bewaard.

## Starten
```bash
npm install
npm run dev
```

| Commando | Wat het doet |
|---|---|
| `npm run dev` | Start de app |
| `npm test` | Controleert de verhalen en de logica |
| `npm run build` | Typecheck en productiebuild |

## Demo-modus
Open de app met `?demo` achter het adres (bijvoorbeeld `http://localhost:5173/?demo`). Linksonder staat dan een klein "Demo"-knopje, alleen voor wie presenteert:

- **Nieuw kind**: wist voortgang, naam en Pagi, zodat de demo begint als een nieuw kind.
- **Spring naar H1–H5**: opent het verhaal opnieuw bij dat hoofdstuk.
- **Pagi**: "+1 schooldag" (na een paar dagen valt hij in slaap) en "Opnieuw".
- **Toon het goede antwoord**: een klein geel stipje bij de goede keuze en de bewijszin, zodat je het verhaal niet eerst hoeft te spelen.
- Snel doorklikken mag: geen "dat ging snel"-melding, en Pagi telt elke pagina.

De browser onthoudt de demo-modus. Zet hem uit met "Demo-modus uit" of `?demo=off`.

## Een verhaal toevoegen
Verhalen staan in `src/prototype-data/`. Een verhaal bestaat uit delen (`nodes`) van vier soorten:

- `decision`: tekst met een vraag en keuzes, plus `variants`. Elke variant zegt welke keuze past (`fits`), welke zin de aanwijzing is (`clue`), twee afleiders voor "Hoe weet je dat?" (`decoys`: zinnen uit dezelfde tekst die erop lijken maar de keuze niet bewijzen) en welke woorden in de tekst komen (`vars`). Gaat de leerling naar de passende keuze, dan gaat het verhaal naar `onFit`; anders naar de `miss`-passage van die keuze.
- `passage`: tekst met een knop "Lees verder" naar `next`. Met `sets` zet je een vlag, bijvoorbeeld `natteSchoen`.
- `puzzle`: tekst met een puzzel, daarna naar `next`. `type: 'order'` met `items` in de goede volgorde (tijdvolgorde), of `type: 'match'` met `pairs` van `left` (wat je ziet) en `right` (wat het betekent). De app husselt ze zelf.
- `finale`: het laatste stuk tekst. Daarna kiest de app een einde uit `endings` op basis van hoeveel keuzes bij de tekst pasten (`minScore`).

In alle teksten kun je twee soorten markeringen gebruiken:
- `{plek}`: wordt vervangen door de waarde uit de gekozen variant.
- `{naam}`: de naam van de leerling, of "speurder" als er geen naam is. Schrijf zinnen die met allebei goed lezen, en gebruik de naam niet aan het begin van een zin.
- `[[natteSchoen: Haar schoen soppt.]]`: wordt alleen getoond als die vlag eerder is gezet. Met `[[!natteSchoen: ...]]` juist alleen als hij níet is gezet.

Elke vlag heeft een spoor nodig in `traces`, met een korte tekst, een plaatje en `tone: 'bad'` of `'good'`. Zo verschijnt hij op het kaartje "Onderweg". Zet `dusk: true` als tijd belangrijk is in het verhaal; dan wordt de lucht steeds donkerder.

Elke keuze heeft een `keyword`: het woord waarmee de tekst die keuze noemt (`'molen'`, `'links'`). De test eist dat elke variant álle keywords noemt, zodat scannen naar een knopwoord niet werkt. Schrijf de aanwijzing dus zo dat de leerling moet begrijpen en combineren: noem de foute keuzes met "niet", laat de leerling twee zinnen koppelen, of laat de volgorde de doorslag geven.

Moeilijke woorden zet je in `words`, met alle vormen die in de tekst staan (`['rot', 'rotte']`) en een korte uitleg. De uitleg mag het woord uitleggen, maar nooit zeggen welke keuze past.

Let op: zet het antwoord nooit in de tekst van een keuze. "De stenen brug" is goed, "De stenen brug, die is stevig" verklapt het antwoord.

Voeg het verhaal toe aan `src/prototype-data/stories.ts`. `npm test` controleert of het verhaal klopt: alle verwijzingen bestaan, elke aanwijzing en elke afleider staat letterlijk in de tekst van zijn variant, varianten gebruiken dezelfde woorden, elke gebruikte vlag en variabele bestaat, elke vlag heeft een spoor, elke variant noemt alle keuzes, elk moeilijk woord staat in het verhaal, puzzels hebben genoeg verschillende onderdelen, elke route eindigt, elke route heeft evenveel keuzes en elk einde is bereikbaar. Ook wordt elke combinatie van varianten gecontroleerd op achtergebleven markeringen.

## Bevindingen
_Nog in te vullen na testen._
