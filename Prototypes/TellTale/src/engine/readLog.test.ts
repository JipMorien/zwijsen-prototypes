import { describe, expect, it } from 'vitest'
import { stories } from '../prototype-data/stories'
import { clearProgress, loadProgress, MAX_READS, recordRead } from './progress'
import { addSkills, buildReadLog, skillGains, structureSummary, type ReadLog } from './readLog'
import type { Decision } from './story'

const story = stories.find(s => s.available)!
const decisionIds = Object.entries(story.nodes)
  .filter(([, node]) => node.kind === 'decision')
  .map(([id]) => id)

function memory() {
  const data = new Map<string, string>()
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  }
}

function logFor(fits: boolean[], extra: Partial<Decision> = {}): ReadLog {
  const decisions = decisionIds.slice(0, fits.length).map((nodeId, i) => ({ nodeId, choiceIndex: 0, fitsText: fits[i], ...extra }))
  const playthrough = Object.fromEntries(decisionIds.map(id => [id, 0]))
  return buildReadLog(story, { playthrough, decisions, marks: [], rereads: [decisionIds[0]], ending: 'Einde', secretEnding: false })
}

describe('buildReadLog', () => {
  it('keeps per choice the structure, whether it fitted, the help and the re-reads', () => {
    const log = logFor([true, false], { help: 2 })
    expect(log.decisions).toHaveLength(2)
    expect(log.decisions[0]).toMatchObject({ fitsText: true, help: 2, rereads: 1, clueMarked: false })
    expect(log.decisions[0].structure).toBe((story.nodes[decisionIds[0]] as { structure: string }).structure)
    expect(log.score).toBe(1)
    expect(log.rereads).toBe(1)
  })
})

describe('skills', () => {
  it('only grow for choices that fitted the text', () => {
    const log = logFor([true, false, true])
    const gains = skillGains(log)
    const total = Object.values(gains).reduce((a, b) => a + (b ?? 0), 0)
    expect(total).toBe(2)
  })

  it('add up over reads and never go down', () => {
    const first = skillGains(logFor([true, true]))
    const second = skillGains(logFor([false, false]))
    const sum = addSkills(first, second)
    expect(sum).toEqual(first)
  })

  it('summarises per structure for the teacher', () => {
    const summary = structureSummary([logFor([true, false], { help: 1 })])
    const rows = Object.values(summary)
    expect(rows.reduce((a, r) => a + r.tried, 0)).toBe(2)
    expect(rows.reduce((a, r) => a + r.good, 0)).toBe(1)
    expect(rows.reduce((a, r) => a + r.help, 0)).toBe(2)
  })
})

describe('recordRead with a log', () => {
  it('saves the log and the grown skills, and clearProgress removes everything', () => {
    const storage = memory()
    recordRead(story.id, { score: 1, total: 5, secretEnding: false, log: logFor([true]) }, storage)
    recordRead(story.id, { score: 2, total: 5, secretEnding: false, log: logFor([true, true]) }, storage)
    const saved = loadProgress(story.id, storage)!
    expect(saved.reads).toHaveLength(2)
    expect(Object.values(saved.skills ?? {}).reduce((a, b) => a + (b ?? 0), 0)).toBe(3)
    clearProgress(storage)
    expect(loadProgress(story.id, storage)).toBeUndefined()
  })

  it('keeps at most the last reads', () => {
    const storage = memory()
    for (let i = 0; i < MAX_READS + 3; i++) recordRead(story.id, { score: 0, total: 5, secretEnding: false, log: logFor([false]) }, storage)
    expect(loadProgress(story.id, storage)!.reads).toHaveLength(MAX_READS)
  })
})
