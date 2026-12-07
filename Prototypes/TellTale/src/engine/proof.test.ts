import { describe, expect, it } from 'vitest'
import { stories } from '../prototype-data/stories'
import { readingTooFast, wordCount } from './reading'
import { buildReadLog, skillGains, structureSummary } from './readLog'
import { pickEnding, proofOptions, proven, renderText, score, storyVars, type Decision } from './story'

const story = stories.find(s => s.available)!
const decisionEntries = Object.entries(story.nodes).flatMap(([id, node]) => (node.kind === 'decision' ? [[id, node] as const] : []))

describe('"Hoe weet je dat?"', () => {
  it('only counts a choice that fits and was proven', () => {
    expect(proven({ fitsText: true, evidence: true })).toBe(true)
    expect(proven({ fitsText: true })).toBe(true) // reads saved before the proof step
    expect(proven({ fitsText: true, evidence: false })).toBe(false)
    expect(proven({ fitsText: false })).toBe(false)
  })

  it('makes guessing without proof cost the score and the secret ending', () => {
    const all = (evidence: boolean): Decision[] =>
      decisionEntries.map(([nodeId]) => ({ nodeId, choiceIndex: 0, fitsText: true, evidence }))
    expect(score(all(true))).toBe(decisionEntries.length)
    expect(score(all(false))).toBe(0)
    expect(pickEnding(story, all(false)).minScore).toBe(0)
  })

  it('offers the clue and both decoys, the same order every time, not always clue first', () => {
    const firstPlaces = new Set<number>()
    for (const [id, node] of decisionEntries) {
      for (const variant of node.variants) {
        const options = proofOptions(id, variant)
        expect([...options].sort()).toEqual([variant.clue, ...variant.decoys].sort())
        expect(proofOptions(id, variant)).toEqual(options)
        firstPlaces.add(options.indexOf(variant.clue))
      }
    }
    expect(firstPlaces.size).toBeGreaterThan(1)
  })

  it('has decoys that do not give the answer away by naming only the fitting choice', () => {
    const base = storyVars(story, {})
    for (const [id, node] of decisionEntries) {
      node.variants.forEach(variant => {
        const text = renderText(node.text, { ...base, ...variant.vars }, new Set())
        for (const decoy of variant.decoys) expect(text, `${id}: ${decoy}`).toContain(decoy)
      })
    }
  })

  it('logs the proof, grows balloons only for proven choices and counts them per structure', () => {
    const [[firstId], [secondId]] = decisionEntries
    const decisions: Decision[] = [
      { nodeId: firstId, choiceIndex: 0, fitsText: true, evidence: true },
      { nodeId: secondId, choiceIndex: 0, fitsText: true, evidence: false, rushed: true },
    ]
    const playthrough = Object.fromEntries(decisionEntries.map(([id]) => [id, 0]))
    const log = buildReadLog(story, { playthrough, decisions, marks: [], rereads: [], rushed: [secondId], ending: 'x', secretEnding: false })
    expect(log.score).toBe(1)
    expect(log.rushed).toBe(1)
    expect(log.decisions[1]).toMatchObject({ evidence: false, rushed: true })
    const gains = skillGains(log)
    expect(Object.values(gains).reduce((a, b) => a + (b ?? 0), 0)).toBe(1)
    const summary = structureSummary([log])
    const rows = Object.values(summary)
    expect(rows.reduce((a, r) => a + r.good, 0)).toBe(2)
    expect(rows.reduce((a, r) => a + r.proven, 0)).toBe(1)
  })
})

describe('reading too fast', () => {
  const page = Array.from({ length: 100 }, () => 'woord').join(' ')

  it('counts words, not punctuation', () => {
    expect(wordCount('Mila loopt — snel! naar de beek.')).toBe(6)
  })

  it('flags a page finished faster than anyone can read it, not a careful reader', () => {
    expect(readingTooFast(page, 5)).toBe(true)
    expect(readingTooFast(page, 40)).toBe(false)
  })

  it('never flags a short text', () => {
    expect(readingTooFast('Mila loopt naar de beek.', 0)).toBe(false)
  })
})
