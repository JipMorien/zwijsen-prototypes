import { describe, expect, it } from 'vitest'
import { stories } from '../prototype-data/stories'
import { activeTraces, clueMarked, duskLevel, INK_PER_PAGE, inkLeft, isSpeechWord, markAccuracy, paragraphsOf, splitSentences, wordCount, type Mark } from './reading'
import { correctPlaces, shuffledOrder, splitWords } from './puzzle'
import { renderText, storyVars, type Decision } from './story'

const mark = (text: string, nodeId = 'n'): Mark => ({ nodeId, chapter: '', text })

describe('reading text helpers', () => {
  it('splits paragraphs on blank lines', () => {
    expect(paragraphsOf('Eerste alinea.\n\nTweede alinea.')).toEqual(['Eerste alinea.', 'Tweede alinea.'])
  })

  it('counts Unicode words and groups apostrophes and hyphens', () => {
    expect(wordCount("Mila's grootvader-atlas bevat 1 élan.")).toBe(5)
    expect(wordCount('... — !!!')).toBe(0)
  })

  it('recognizes only complete speech words', () => {
    expect(isSpeechWord('héél')).toBe(true)
    expect(isSpeechWord("d'oren")).toBe(true)
    expect(isSpeechWord('...')).toBe(false)
  })
})

describe('splitSentences', () => {
  it('splits on full stops, question and exclamation marks', () => {
    expect(splitSentences('Mila loopt. Waar is Pluis? Daar!')).toEqual(['Mila loopt.', 'Waar is Pluis?', 'Daar!'])
  })

  it('keeps a quote with the words that follow it', () => {
    expect(splitSentences('"Zoek je een kat?" vraagt hij. "Ik zag hem."')).toEqual([
      '"Zoek je een kat?" vraagt hij.',
      '"Ik zag hem."',
    ])
  })
})

describe('clueMarked', () => {
  const clue = 'Pluis is dol op vis. Misschien is hij naar de beek gelopen.'

  it('counts any sentence of a longer clue, without the quotes around it', () => {
    expect(clueMarked(clue, [mark('"Pluis is dol op vis.')], 'n')).toBe(true)
    expect(clueMarked(clue, [mark('Misschien is hij naar de beek gelopen."')], 'n')).toBe(true)
  })

  it('counts a sentence that holds part of the clue after an introduction', () => {
    expect(clueMarked(clue, [mark('Mama zei vanochtend nog: "Pluis is dol op vis.')], 'n')).toBe(true)
  })

  it('does not count other sentences or marks in another part of the story', () => {
    expect(clueMarked(clue, [mark('Mila loopt het bos in.')], 'n')).toBe(false)
    expect(clueMarked(clue, [mark('Pluis is dol op vis.', 'ander')], 'n')).toBe(false)
  })
})

describe.each(stories.map(story => [story.id, story] as const))('story %s', (_id, story) => {
  it('lets every clue be marked by tapping its sentences', () => {
    const vars = storyVars(story, {})
    for (const [id, node] of Object.entries(story.nodes)) {
      if (node.kind !== 'decision') continue
      node.variants.forEach(variant => {
        const text = renderText(node.text, { ...vars, ...variant.vars }, new Set())
        const sentences = text.split(/\n{2,}/).flatMap(splitSentences)
        const hits = sentences.filter(sentence => clueMarked(variant.clue, [mark(sentence, id)], id))
        expect(hits.length, `${id}: ${variant.clue}`).toBeGreaterThan(0)
      })
    }
  })

  it('shows a trace for every flag', () => {
    const all = new Set(Object.keys(story.traces))
    expect(activeTraces(story, all)).toHaveLength(all.size)
  })
})

describe('duskLevel', () => {
  const decided = (...fits: boolean[]): Decision[] => fits.map(fitsText => ({ nodeId: 'n', choiceIndex: 0, fitsText }))

  it('ends in the afternoon after a perfect read and in the dark after missing everything', () => {
    expect(duskLevel(decided(true, true, true, true, true), 5)).toBeCloseTo(0.35)
    expect(duskLevel(decided(false, false, false, false, false), 5)).toBe(1)
    expect(duskLevel([], 5)).toBe(0)
  })
})

describe('ink', () => {
  it('gives every page its own ink', () => {
    const marks = [mark('Een.', 'a'), mark('Twee.', 'a'), mark('Drie.', 'b')]
    expect(inkLeft(marks, 'a')).toBe(0)
    expect(inkLeft(marks, 'b')).toBe(INK_PER_PAGE - 1)
    expect(inkLeft(marks, 'c')).toBe(INK_PER_PAGE)
  })
})

describe('markAccuracy', () => {
  it('counts which marks were on a clue', () => {
    const story = stories[0]
    const playthrough = { start: 0 }
    const clue = story.nodes.start.kind === 'decision' ? story.nodes.start.variants[0].clue : ''
    const marks = [mark(splitSentences(clue)[0], 'start'), mark('Op een zonnige ochtend loopt Mila het Fluisterbos in.', 'start')]
    expect(markAccuracy(story, playthrough, marks)).toEqual({ marked: 2, onClue: 1 })
  })
})

describe('puzzles', () => {
  it('never starts in the right order', () => {
    for (let i = 0; i < 50; i++) {
      const order = shuffledOrder(4)
      expect([...order].sort()).toEqual([0, 1, 2, 3])
      expect(order).not.toEqual([0, 1, 2, 3])
    }
  })

  it('tells which places are right', () => {
    expect(correctPlaces([0, 2, 1, 3])).toEqual([true, false, false, true])
  })
})

describe('splitWords', () => {
  const words = [{ forms: ['rot', 'rotte'], meaning: 'oud' }, { forms: ['mos'], meaning: 'plantje' }]

  it('finds whole words in any case, and not inside other words', () => {
    const pieces = splitWords('De rotte planken en het Mos. Een rots en mosterd.', words)
    expect(pieces.filter(piece => piece.word).map(piece => piece.text)).toEqual(['rotte', 'Mos'])
    expect(pieces.map(piece => piece.text).join('')).toBe('De rotte planken en het Mos. Een rots en mosterd.')
  })
})
