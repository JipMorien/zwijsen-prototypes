export const copy = {
  hello: "Hoi! Ik ben Pagi. Ik leef van verhalen.",
  tooFast: "Niet zo snel! Ik was nog aan het lezen. Deze pagina telt niet mee.",
  pageRead: "+1 woordbrokje! Lees je nog een pagina?",
  woke: "Gaap... Een pagina! Ik ben weer wakker.",
  question: (q: string) => `${q} Wijs in de tekst aan waar het staat.`,
  // TellTale proves with a whole sentence, not one signal word: it sends an empty signal.
  found: (signal: string) =>
    signal
      ? `Gevonden! Zag je het woord ‘${signal}’? +1 ster.`
      : "Goed bewezen! Jij leest als een echte speurder. +1 ster.",
  missed: (signal: string) =>
    signal
      ? `Bijna! Zoek naar het woord ‘${signal}’.`
      : "Bijna! Kijk goed naar de groene zin, die bewijst het.",
  fed: "Mmm, dat brokje smaakte naar avontuur!",
  full: "Mmm, ik zit vol! Nu wil ik een verhaal.",
  noBrokjes:
    "Mijn brokjes zijn op. Lees een pagina, dan maak jij nieuwe voor me!",
  pet: "Hihi, dat kriebelt!",
  asleep: "Zzz... Pagi slaapt. Lees een pagina om hem wakker te maken.",
  fellAsleep: "Zzz...",
  dayPassed: "Er is een schooldag voorbij. Ik heb zin in een verhaal.",
  storyStarted: (name: string) =>
    `Hoi ${name}! Ik lees met je mee. Ik ben benieuwd hoe het afloopt!`,
  detour: "Oei, een omweg! Geeft niks, het verhaal gaat gewoon verder.",
  puzzleSolved: "Goed gepuzzeld! Dat snap jij echt.",
  ended: "Wat een verhaal! Ik zit er helemaal vol van.",
  secretEnding:
    "Het geheime einde! Dat vind je alleen als je heel goed leest. +1 ster!",
  quietOff: "Daar ben ik weer! Zullen we een verhaal lezen?",
  panel: {
    title: "Pagi",
    brokjes: (n: number) => `${n} woordbrokjes`,
    sterren: (n: number) => `${n} sterren`,
    sleepNote: "Pagi slaapt. Lees een pagina om hem wakker te maken.",
    honger: "Honger",
    energie: "Energie",
    blij: "Blijheid",
    feed: "Voeren",
    pet: "Aaien",
    close: "Paneel sluiten",
    open: "Pagi, open het paneel",
  },
};
