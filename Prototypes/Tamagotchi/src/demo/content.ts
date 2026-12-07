import type { Profile, Structure } from "../pagi";

export type Sentence = readonly [id: string, text: string];

export interface Question {
  structure: Structure;
  answer: string;
  signal: string;
  easy: string;
  text: string;
  hard: string;
}

export interface Lesson {
  id: string;
  label: string;
  title: string;
  genre: string;
  genreLabel: string;
  avi: string;
  pages: readonly (readonly Sentence[])[];
  questions: readonly Question[];
}

export interface Pupil {
  id: string;
  name: string;
  group: string;
  profile: Profile;
  profileLabel: string;
}

export const lessons: readonly Lesson[] = [
  {
    id: "sleutel",
    label: "Les 12",
    title: "De oude sleutel",
    genre: "verhaal",
    genreLabel: "Verhaal",
    avi: "AVI E5",
    pages: [
      [
        ["s1", "Sam vond een oude sleutel onder de trap."],
        ["s2", "Hij was zwaar en een beetje [[roestig]]."],
        ["s3", "Eerst poetste Sam de sleutel schoon met een doek."],
        ["s4", "Daarna zag hij een letter op het handvat: een O."],
      ],
      [
        ["s5", "‘O van opa!’ riep Sam."],
        [
          "s6",
          "Omdat opa een grote kist op zolder had, dacht Sam dat de sleutel daarvan was.",
        ],
        ["s7", "Samen met zijn zus Noor klom hij de smalle trap op."],
        ["s8", "Het was [[stoffig]] en in de hoek hing een [[spinnenweb]]."],
      ],
      [
        ["s9", "Het slot van de kist zat vast."],
        ["s10", "Daarom deed Noor een druppel olie op de sleutel."],
        ["s11", "Klik! Het deksel ging [[krakend]] open."],
        [
          "s12",
          "Doordat de kist zo lang dicht had gezeten, rook alles naar oud papier.",
        ],
        [
          "s13",
          "In de kist lag een schrift: ‘Mijn grootste [[avontuur]], door opa Kees.’",
        ],
      ],
    ],
    questions: [
      {
        structure: "oorzaak",
        answer: "s6",
        signal: "omdat",
        easy: "Waarom dacht Sam aan de kist op zolder?",
        text: "Waarom dacht Sam dat de sleutel van de kist op zolder was?",
        hard: "Wat bracht Sam op het idee om naar zolder te gaan?",
      },
      {
        structure: "tijd",
        answer: "s3",
        signal: "eerst",
        easy: "Wat deed Sam eerst met de sleutel?",
        text: "Wat deed Sam vóórdat hij de letter op de sleutel zag?",
        hard: "Welke stap kwam als eerste, nog voor de ontdekking van de letter?",
      },
      {
        structure: "probleem",
        answer: "s10",
        signal: "daarom",
        easy: "Het slot zat vast. Wat deed Noor?",
        text: "Het slot zat vast. Hoe losten Sam en Noor dat op?",
        hard: "Welk probleem hadden ze bij de kist, en wat was de oplossing?",
      },
      {
        structure: "oorzaak",
        answer: "s12",
        signal: "doordat",
        easy: "Waarom rook het in de kist naar oud papier?",
        text: "Waardoor rook alles in de kist naar oud papier?",
        hard: "Wat was de oorzaak van de geur in de kist?",
      },
    ],
  },
  {
    id: "vuurtoren",
    label: "Les 13",
    title: "Hoe werkt een vuurtoren?",
    genre: "informatief",
    genreLabel: "Informatief",
    avi: "AVI E5",
    pages: [
      [
        ["v1", "Een vuurtoren staat aan de kust."],
        ["v2", "Schepen kunnen in het donker niet zien waar het land begint."],
        [
          "v3",
          "Daarom brandt er bovenin een sterke lamp die de schepen waarschuwt.",
        ],
        ["v4", "Vroeger woonde er een [[vuurtorenwachter]] in de toren."],
      ],
      [
        ["v5", "Vroeger moest de wachter de lamp elke avond zelf aansteken."],
        [
          "v6",
          "Tegenwoordig gaat de lamp [[automatisch]] aan, net als een lantaarnpaal.",
        ],
        [
          "v7",
          "Elke vuurtoren heeft een eigen [[signaal]], doordat de lampen op een andere manier knipperen.",
        ],
        ["v8", "Zo weet de kapitein precies welke vuurtoren hij ziet."],
      ],
    ],
    questions: [
      {
        structure: "probleem",
        answer: "v3",
        signal: "daarom",
        easy: "Waarom brandt er een lamp in de vuurtoren?",
        text: "Schepen zien in het donker het land niet. Hoe lost een vuurtoren dat op?",
        hard: "Welke oplossing biedt een vuurtoren voor schepen?",
      },
      {
        structure: "vergelijk",
        answer: "v6",
        signal: "net als",
        easy: "Hoe gaat de lamp nu aan?",
        text: "Wat is anders aan de lamp nu dan vroeger? Wijs aan hoe het nu gaat.",
        hard: "Vergelijk de lamp vroeger en nu: wat is het verschil?",
      },
      {
        structure: "oorzaak",
        answer: "v7",
        signal: "doordat",
        easy: "Waarom heeft elke vuurtoren een eigen signaal?",
        text: "Waardoor heeft elke vuurtoren een eigen signaal?",
        hard: "Leg uit wat ervoor zorgt dat vuurtorens van elkaar te onderscheiden zijn.",
      },
    ],
  },
];

export const pupils: readonly Pupil[] = [
  {
    id: "sem",
    name: "Sem",
    group: "groep 5",
    profile: "standaard",
    profileLabel: "Standaard",
  },
  {
    id: "daan",
    name: "Daan",
    group: "groep 5",
    profile: "hulp",
    profileLabel: "Extra hulp",
  },
  {
    id: "sanne",
    name: "Sanne",
    group: "groep 7",
    profile: "uitdaging",
    profileLabel: "Uitdaging",
  },
  {
    id: "mo",
    name: "Mo",
    group: "groep 6",
    profile: "verzamelaar",
    profileLabel: "Verzamelaar",
  },
];

export function questionText(question: Question, profile: Profile): string {
  if (profile === "hulp") return question.easy;
  if (profile === "uitdaging") return question.hard;
  return question.text;
}

export function plainText(text: string): string {
  return text.replace(/\[\[(.+?)\]\]/g, "$1");
}

export const toets = [
  {
    question: "1. Wat is een kapitein?",
    options: ["De baas van een schip", "Een soort vis"],
  },
  {
    question: "2. Wat doet een vuurtoren?",
    options: ["Schepen waarschuwen", "Vis vangen"],
  },
] as const;

export const demoText = {
  brand: "Leesplein",
  brandNote: "dummy leesomgeving",
  nav: ["Mijn lessen", "Boekenkast", "Resultaten"],
  pupil: (pupil: Pupil) => `${pupil.name} · ${pupil.group}`,
  switchPupil: "Andere leerling",
  loginTitle: "Wie ben jij?",
  loginHelp:
    "Kies je naam. Pagi wordt per leerling bewaard, dus op elke tablet krijg je je eigen Pagi terug.",
  loginProfile: (pupil: Pupil) => `${pupil.group} · ${pupil.profileLabel}`,
  greeting: (pupil: Pupil) => `Hoi ${pupil.name}!`,
  lessonMeta: (lesson: Lesson) => `${lesson.label} · ${lesson.avi}`,
  lessonSummary: (lesson: Lesson) =>
    `${lesson.pages.length} pagina's · speurtocht met ${lesson.questions.length} vragen`,
  finished: "Klaar",
  startLesson: "Start les",
  readAgain: "Nog eens lezen",
  toetsMeta: "Toets · Thema Zee",
  toetsTitle: "Woordenschat-toets",
  startToets: "Start toets",
  submitToets: "Toets inleveren",
  backToLessons: "← Mijn lessen",
  pageOf: (page: number, total: number) => `Pagina ${page} van ${total}`,
  wordHelp: "Tik op een oranje woord dat je nieuw vindt.",
  nextPage: "Volgende pagina",
  toSearch: "Naar de speurtocht",
  searchLabel: "Pagi's speurtocht",
  questionOf: (number: number, total: number) => `Vraag ${number} van ${total}`,
  searchHelp: "Tik op de zin waar het antwoord staat.",
  wrongPlace: "Dat is niet de goede plek. Kijk naar de tip van Pagi.",
  nextQuestion: "Volgende vraag",
  finishLesson: "Les afronden",
  devbarLabel: "Demo-bediening",
  nextDay: "+1 schooldag",
  reset: "Opnieuw",
};
