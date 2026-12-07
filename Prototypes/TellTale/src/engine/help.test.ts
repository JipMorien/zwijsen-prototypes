import { describe, expect, it } from 'vitest'
import { stories } from '../prototype-data/stories'
import { clueParagraph, speurTips } from './help'
import { renderText, storyVars } from './story'

describe('clueParagraph', () => {
  it('finds the paragraph that holds the clue', () => {
    const text = 'Mila loopt het bos in.\n\nMama zegt: ga niet naar de beek.\n\nDaar staat een bordje.'
    expect(clueParagraph(text, 'ga niet naar de beek')).toBe('Mama zegt: ga niet naar de beek.')
  })

  it('returns nothing when the clue is not in the text', () => {
    expect(clueParagraph('Een korte tekst.', 'iets anders')).toBeUndefined()
  })

  it('finds the clue of every variant of every decision in the stories', () => {
    for (const story of stories.filter(s => s.available)) {
      for (const [id, node] of Object.entries(story.nodes)) {
        if (node.kind !== 'decision') continue
        node.variants.forEach((variant, index) => {
          const text = renderText(node.text, storyVars(story, { [id]: index }), new Set())
          expect(clueParagraph(text, variant.clue), `${story.id}/${id} variant ${index}`).toBeDefined()
        })
      }
    }
  })
})

describe('speurTips', () => {
  it('never names a choice, so a tip cannot give the answer away', () => {
    const tips = Object.values(speurTips).flatMap(tip => [tip.reading, tip.question])
    for (const story of stories) {
      for (const node of Object.values(story.nodes)) {
        if (node.kind !== 'decision') continue
        for (const choice of node.choices) {
          const word = new RegExp(`(^|[^\\p{L}])${choice.keyword}([^\\p{L}]|$)`, 'iu')
          for (const tip of tips) expect(tip, `tip names "${choice.keyword}"`).not.toMatch(word)
        }
      }
    }
  })
})
