import type { Story, TextStructure } from '../types/story'
import { clueMarked, markAccuracy, type Mark } from './reading'
import { proven, type Decision, type Playthrough } from './story'

/** One choice in a finished read, as the teacher sees it. */
export type DecisionLog = {
  nodeId: string
  chapter: string
  title: string
  structure: TextStructure
  fitsText: boolean
  /** "Hoe weet je dat?": true or false when asked (the choice fitted), undefined otherwise. */
  evidence?: boolean
  /** Finished the page much faster than it can be read. */
  rushed?: boolean
  /** Help steps opened at the question. */
  help: number
  /** Times the child read this part again. */
  rereads: number
  /** Whether the child had marked the sentence with the clue. */
  clueMarked: boolean
  /** The sentence with the clue, so the teacher can see what there was to find. */
  clue: string
}

/** A finished read, kept for the teacher view. */
export type ReadLog = {
  date: string
  score: number
  total: number
  ending: string
  secretEnding: boolean
  rereads: number
  /** Pages (with or without a choice) the child finished much faster than they can be read. */
  rushed?: number
  marked: number
  onClue: number
  decisions: DecisionLog[]
}

/** Reading skills per text structure: how often the child read a choice of that kind well, over all reads. */
export type Skills = Partial<Record<TextStructure, number>>

export const STRUCTURES: TextStructure[] = ['oorzaak-gevolg', 'tijdvolgorde', 'vergelijken', 'probleem-oplossing']

export function buildReadLog(
  story: Story,
  input: {
    playthrough: Playthrough
    decisions: Decision[]
    marks: Mark[]
    rereads: string[]
    rushed?: string[]
    ending: string
    secretEnding: boolean
    date?: Date
  },
): ReadLog {
  const accuracy = markAccuracy(story, input.playthrough, input.marks)
  const decisions = input.decisions.flatMap(decision => {
    const node = story.nodes[decision.nodeId]
    if (node?.kind !== 'decision') return []
    const variant = node.variants[input.playthrough[decision.nodeId] ?? 0]
    return [
      {
        nodeId: decision.nodeId,
        chapter: node.chapter,
        title: node.title,
        structure: node.structure,
        fitsText: decision.fitsText,
        evidence: decision.evidence,
        rushed: decision.rushed ?? false,
        help: decision.help ?? 0,
        rereads: input.rereads.filter(id => id === decision.nodeId).length,
        clueMarked: clueMarked(variant.clue, input.marks, decision.nodeId),
        clue: variant.clue,
      },
    ]
  })
  return {
    date: (input.date ?? new Date()).toISOString(),
    score: decisions.filter(proven).length,
    total: decisions.length,
    ending: input.ending,
    secretEnding: input.secretEnding,
    rereads: input.rereads.length,
    rushed: input.rushed?.length ?? 0,
    marked: accuracy.marked,
    onClue: accuracy.onClue,
    decisions,
  }
}

/** What this read adds to the skills: one per choice that fitted the text and was proven. Skills only grow. */
export function skillGains(log: Pick<ReadLog, 'decisions'>): Skills {
  const gains: Skills = {}
  for (const decision of log.decisions) {
    if (proven(decision)) gains[decision.structure] = (gains[decision.structure] ?? 0) + 1
  }
  return gains
}

export function addSkills(a: Skills = {}, b: Skills = {}): Skills {
  const sum: Skills = { ...a }
  for (const structure of STRUCTURES) {
    if (b[structure]) sum[structure] = (sum[structure] ?? 0) + (b[structure] ?? 0)
  }
  return sum
}

export type StructureRow = {
  tried: number
  /** Fitted the text. */
  good: number
  /** Fitted the text and proven with the right sentence. */
  proven: number
  help: number
}

/** Per text structure over all reads: how many choices there were, how many fitted and how many were proven. */
export function structureSummary(reads: ReadLog[]): Record<TextStructure, StructureRow> {
  const summary = Object.fromEntries(STRUCTURES.map(s => [s, { tried: 0, good: 0, proven: 0, help: 0 }])) as Record<
    TextStructure,
    StructureRow
  >
  for (const read of reads) {
    for (const decision of read.decisions) {
      const row = summary[decision.structure]
      row.tried += 1
      if (decision.fitsText) row.good += 1
      if (proven(decision)) row.proven += 1
      if (decision.help > 0) row.help += 1
    }
  }
  return summary
}
