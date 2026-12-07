import type { TextStructure } from '../types/story'
import { paragraphsOf } from './reading'

/**
 * Help for a child who gets stuck. It teaches how to look, per text structure, and never names the
 * answer. While reading there is one tip; at the question there are two steps: a thinking tip, then
 * the paragraph where the clue is.
 */
export const speurTips: Record<TextStructure, { reading: string; question: string }> = {
  'oorzaak-gevolg': {
    reading: 'Let op waarom iets gebeurt, en wat daardoor gebeurt. Woorden als omdat, want en daardoor kunnen je helpen.',
    question: 'Wat weet je al? En wat gebeurt er als je dat kiest? Kies wat past bij wat er in de tekst stond.',
  },
  tijdvolgorde: {
    reading: 'Let op de volgorde: wat komt eerst, en wat daarna? Woorden als eerst, dan en daarna kunnen je helpen.',
    question: 'Loop de weg in je hoofd nog eens na, stap voor stap. Waar ben je nu, en wat moest je daar doen?',
  },
  vergelijken: {
    reading: 'Let op wat hetzelfde is en wat anders. Woorden als niet, maar en wel kunnen je helpen.',
    question: 'Wat paste wel en wat niet? Denk aan de woorden niet en maar.',
  },
  'probleem-oplossing': {
    reading: 'Wat is het probleem? Zoek in de tekst wat zou kunnen helpen.',
    question: 'Wat is het probleem? Welke keuze lost het op, en waarom de andere niet?',
  },
}

/** The paragraph of the text that holds the clue, or undefined if the clue is not in one paragraph. */
export function clueParagraph(text: string, clue: string): string | undefined {
  return paragraphsOf(text).find(paragraph => paragraph.includes(clue))
}

/** How many help steps there are at a question. */
export const HELP_STEPS = 2
