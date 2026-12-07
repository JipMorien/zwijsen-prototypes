import type { Item, Profile, Score, Stage, Structure, Tab } from "./types";

const structureLabels: Record<Structure, string> = {
  oorzaak: "oorzaak en gevolg",
  tijd: "tijdvolgorde",
  vergelijk: "vergelijken",
  probleem: "probleem en oplossing",
};

const powerNames: Record<Structure, string> = {
  oorzaak: "vergrootglas",
  tijd: "klokje",
  vergelijk: "weegschaal",
  probleem: "gereedschapskist",
};

const itemNames: Record<Item, string> = {
  strik: "Strik",
  muts: "Muts",
  bril: "Bril",
};

const stageNames: Record<Stage, string> = {
  bladje: "Bladje",
  boekling: "Boekling",
};

function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function compareScores(previous: Score | null, current: Score): string {
  if (current.total === 0) return "";
  if (!previous) {
    return ` Je vond ${current.firstTry} van de ${current.total} plekken in één keer.`;
  }
  const better =
    current.firstTry / current.total > previous.firstTry / previous.total;
  return ` Vorige les vond je ${previous.firstTry} van de ${previous.total} plekken in één keer, nu ${current.firstTry} van de ${current.total}. ${better ? "Je wordt beter!" : "Goed bezig!"}`;
}

export const copy = {
  hello: "Hoi! Ik ben Pagi. Ik leef van verhalen.",
  beckon: "Ik heb honger! Lees je een verhaal met me?",
  readAlong: "Ik lees met je mee!",
  newGenre: "Ooh, een nieuw soort tekst! Daar word ik nieuwsgierig van.",
  tooFast: "Niet zo snel! Ik was nog aan het lezen. Deze pagina telt niet mee.",
  pageRead: "+1 woordbrokje! Lees je nog een pagina?",
  woke: "Gaap... Een pagina! Ik ben weer wakker.",
  newWord: (word: string) =>
    `Nieuw woord: ${word}! Dat stop ik in mijn woordenboekje.`,
  knownWord: (word: string) => `${word}? Die ken ik al!`,
  question: (question: string, signal: string, profile: Profile) =>
    profile === "hulp"
      ? `${question} Tip: zoek het woord ‘${signal}’. Wijs in de tekst aan waar het staat.`
      : `${question} Wijs in de tekst aan waar het staat.`,
  // TellTale proves with a whole sentence and sends no signal word.
  found: (signal: string, structure: Structure) =>
    signal
      ? `Gevonden! Dit was ${structureLabels[structure]}. Zag je het woord ‘${signal}’? +1 ster.`
      : `Goed bewezen! Dit was ${structureLabels[structure]}. +1 ster.`,
  missed: (signal: string, structure: Structure) =>
    signal
      ? `Bijna! Dit stuk gaat over ${structureLabels[structure]}. Zoek naar het woord ‘${signal}’.`
      : `Bijna! Dit stuk gaat over ${structureLabels[structure]}. Kijk goed naar de groene zin, die bewijst het.`,
  storyStarted: (name: string) =>
    `Hoi ${name}! Ik lees met je mee. Ik ben benieuwd hoe het afloopt!`,
  detour: "Oei, een omweg! Geeft niks, het verhaal gaat gewoon verder.",
  puzzleSolved: "Goed gepuzzeld! Dat snap jij echt.",
  secretEnding:
    "Het geheime einde! Dat vind je alleen als je heel goed leest. +1 ster!",
  power: (structure: Structure, profile: Profile) =>
    profile === "verzamelaar"
      ? `Nieuwe kaart voor je verzameling: ${structureLabels[structure]}! Ik krijg er een ${powerNames[structure]} bij.`
      : `Leeskracht! Jij kunt nu ${structureLabels[structure]} vinden in een tekst. Daarom krijg ik een ${powerNames[structure]}!`,
  lessonDone: (previous: Score | null, current: Score, grew: boolean) =>
    `Les uit!${grew ? " Kijk, ik groei: ik ben nu een Boekling." : ""}${compareScores(previous, current)}`,
  profile: {
    standaard: "Ik doe weer gewoon.",
    hulp: "Ik geef je bij elke vraag een tip, en we doen het rustig aan.",
    uitdaging: "Jij leest goed! Je krijgt lastigere vragen.",
    verzamelaar: "Jij houdt van verzamelen! Leeskrachten worden nu kaarten.",
  } satisfies Record<Profile, string>,
  fed: "Mmm, dat brokje smaakte naar avontuur!",
  full: "Mmm, ik zit vol! Nu wil ik een verhaal.",
  noBrokjes:
    "Mijn brokjes zijn op. Lees een pagina, dan maak jij nieuwe voor me!",
  pet: "Hihi, dat kriebelt!",
  play: (word: string | null) =>
    word
      ? `Woordspel! Weet jij nog wat ‘${word}’ betekent? Zeg het hardop.`
      : "Woordspel! Ik denk aan iets met bladzijdes en een kaft. Wat is het?",
  tooTired: "Ik ben te moe om te spelen. Eerst een stukje lezen?",
  favouriteWord: (word: string) =>
    `Wist je dat ‘${word}’ mijn lievelingswoord is?`,
  tooExpensive: (item: Item, price: number) =>
    `Een ${itemNames[item].toLowerCase()} kost ${price} sterren. Vind plekken in de tekst, dan sparen we samen!`,
  bought: (item: Item) => `Een ${itemNames[item].toLowerCase()}! Hoe sta ik?`,
  wearing: "Mooi zo!",
  notWearing: "Even zonder.",
  asleep: "Zzz... Pagi slaapt. Lees een pagina om hem wakker te maken.",
  fellAsleep: "Zzz...",
  dayPassed: "Er is een schooldag voorbij. Ik heb zin in een verhaal.",
  quietOff: "Daar ben ik weer! Zullen we een verhaal lezen?",
  panel: {
    title: "Pagi",
    stage: (stage: Stage) => stageNames[stage],
    brokjes: (n: number) => `${n} woordbrokjes`,
    sterren: (n: number) => `${n} sterren`,
    sleepNote: "Pagi slaapt. Lees een pagina om hem wakker te maken.",
    tabs: "Pagi",
    tab: (tab: Tab, profile: Profile) =>
      ({
        zorg: "Zorg",
        krachten: profile === "verzamelaar" ? "Kaarten" : "Krachten",
        kast: "Kast",
        woorden: "Woorden",
        groei: "Groei",
      })[tab],
    honger: "Honger",
    energie: "Energie",
    blij: "Blijheid",
    nieuwsgierig: "Nieuwsgierig",
    feed: "Voeren",
    pet: "Aaien",
    play: "Woordspel",
    close: "Paneel sluiten",
    open: "Pagi, open het paneel",
    structure: (structure: Structure) => capitalise(structureLabels[structure]),
    done: "Klaar",
    skillProgress: (found: number, needed: number) =>
      `${found} van ${needed} keer gevonden`,
    powerUnlocked: (structure: Structure, profile: Profile) =>
      profile === "verzamelaar"
        ? `Kaart verzameld: ${powerNames[structure]}`
        : `Je kunt dit! Pagi kreeg een ${powerNames[structure]}`,
    collection: (count: number, total: number) =>
      `Verzameling: ${count} van ${total} kaarten`,
    scores: (previous: Score | null, current: Score) => {
      const before = previous
        ? `Vorige les vond je ${previous.firstTry} van de ${previous.total} plekken in één keer.`
        : "";
      const now =
        current.total > 0
          ? `Deze les tot nu toe: ${current.firstTry} van de ${current.total}.`
          : "";
      return [before, now].filter(Boolean).join(" ");
    },
    item: (item: Item) => itemNames[item],
    itemState: (worn: boolean, owned: boolean, price: number) =>
      worn ? "Aan" : owned ? "Aantrekken" : `${price} sterren`,
    wardrobeHelp:
      "Kleding koop je met sterren. Sterren verdien je door in de tekst te vinden waar een antwoord staat.",
    noWords:
      "Nog geen woorden. Tik tijdens het lezen op een woord met een stippellijn, dan stopt Pagi het in zijn woordenboekje.",
    wordsHelp: "Tik op een woord, dan gebruikt Pagi het.",
    growthGoal: "Bladje → Boekling",
    growthCount: (done: number, needed: number) => `${done}/${needed} lessen`,
    growthHelp: (lessons: number, powers: number) =>
      `Pagi groeit als je ${lessons} lessen uitleest of je ${powers === 1 ? "eerste leeskracht" : `${powers} leeskrachten`} haalt. Zo groeit hij bij iedere lezer.`,
    grown: "Pagi is gegroeid! Hij heeft nu een sjaal en een extra bladzijde.",
    nextStage: "Volgende: Verteller",
  },
};
