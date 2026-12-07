import { addSkills, skillGains, type ReadLog, type Skills } from './readLog'

/** What a child has achieved in one story, kept in this browser only. */
export type StoryProgress = {
  bestScore: number
  lastScore: number
  total: number
  timesRead: number
  secretEndingFound: boolean
  /** How many parts the child read again during the last read. For a teacher view later. */
  lastRereads?: number
  /** Variants of the last read, so the next read can use different ones. */
  lastVariants?: Record<string, number>
  /** How often each text structure was read well, over all reads. Shown to the child as balloons. */
  skills?: Skills
  /** Every finished read, newest last, for the teacher view. */
  reads?: ReadLog[]
}

/** Older reads are dropped after this many, to keep storage small. */
export const MAX_READS = 50

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>

const KEY = 'telltale-progress-v1'

function browserStorage(): StorageLike | undefined {
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage
  } catch {
    return undefined
  }
}

export function loadAllProgress(storage = browserStorage()): Record<string, StoryProgress> {
  try {
    const raw = storage?.getItem(KEY)
    return raw ? (JSON.parse(raw) as Record<string, StoryProgress>) : {}
  } catch {
    return {}
  }
}

export function loadProgress(storyId: string, storage = browserStorage()): StoryProgress | undefined {
  return loadAllProgress(storage)[storyId]
}

/** Records a finished read and returns the updated progress. Fails quietly when storage is unavailable. */
export function recordRead(
  storyId: string,
  result: { score: number; total: number; secretEnding: boolean; variants?: Record<string, number>; rereads?: number; log?: ReadLog },
  storage = browserStorage(),
): StoryProgress {
  const all = loadAllProgress(storage)
  const previous = all[storyId]
  const updated: StoryProgress = {
    bestScore: Math.max(previous?.bestScore ?? 0, result.score),
    lastScore: result.score,
    total: result.total,
    timesRead: (previous?.timesRead ?? 0) + 1,
    secretEndingFound: (previous?.secretEndingFound ?? false) || result.secretEnding,
    lastVariants: result.variants,
    ...(result.rereads !== undefined && { lastRereads: result.rereads }),
    skills: result.log ? addSkills(previous?.skills, skillGains(result.log)) : previous?.skills,
    reads: result.log ? [...(previous?.reads ?? []), result.log].slice(-MAX_READS) : previous?.reads,
  }
  try {
    storage?.setItem(KEY, JSON.stringify({ ...all, [storyId]: updated }))
  } catch {
    // Private mode or blocked storage: progress just isn't kept.
  }
  return updated
}

/** Removes all saved progress, e.g. from the teacher view before a new demo. */
export function clearProgress(storage: Pick<Storage, 'removeItem'> | undefined = browserStorage() as Storage | undefined): void {
  try {
    storage?.removeItem(KEY)
  } catch {
    // Nothing to clear when storage is unavailable.
  }
}
