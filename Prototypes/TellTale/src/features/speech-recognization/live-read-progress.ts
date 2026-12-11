
function isMessageObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function hasHeardPhone(word: Record<string, unknown>): boolean {
  if (!Array.isArray(word.phones)) return false

  return word.phones.some(phone => {
    if (!isMessageObject(phone) || !isMessageObject(phone.recognized)) {
      return false
    }

    const recognizedPhone = phone.recognized.phone

    return (
      typeof recognizedPhone === 'string' &&
      recognizedPhone.trim() !== '' &&
      recognizedPhone.trim().toLowerCase() !== 'sil'
    )
  })
}

function getWordText(value: unknown): string | null {
  if (typeof value === 'string') return value
  if (!isMessageObject(value)) return null

  for (const key of ['word', 'text', 'spoken', 'recognized']) {
    if (typeof value[key] === 'string') return value[key]
  }
  return null
}

export function countHeardWords(
  words: unknown[],
  allowTextOnly = false,
): number {
  let count = 0
  for (const word of words) {
    const wordText = getWordText(word)
    const heard = typeof word === 'string' ||
      (isMessageObject(word) && (!Array.isArray(word.phones) || allowTextOnly))
      ? Boolean(wordText?.trim())
      : isMessageObject(word) && hasHeardPhone(word)
    if (!heard) break
    count++
  }
  return count
}

export function getCorrectWordIndexes(
  words: unknown[],
  expectedWords: string[],
  allowTextOnly = false,
  expectedOffset = 0,
): number[] {
  const correctIndexes: number[] = []
  let nextExpectedIndex = expectedOffset

  words.forEach((word, wordIndex) => {
    const explicitCorrectness =
      isMessageObject(word) && typeof word.correct === 'boolean'
        ? word.correct
        : null
    if (
      explicitCorrectness === null &&
      allowTextOnly &&
      isMessageObject(word) &&
      Array.isArray(word.phones) &&
      !hasHeardPhone(word)
    ) {
      return
    }

    const wordText = getWordText(word)
    let expectedIndex = -1

    if (wordText) {
      expectedIndex = expectedWords.findIndex((expected, index) =>
        index >= nextExpectedIndex &&
        normalizeWord(expected) === normalizeWord(wordText),
      )
    }

    if (expectedIndex === -1 && explicitCorrectness !== null) {
      const positionalIndex = wordIndex + expectedOffset
      expectedIndex = positionalIndex < expectedWords.length ? positionalIndex : -1
    }
    if (expectedIndex === -1 && explicitCorrectness === null && allowTextOnly) {
      return
    }
    if (expectedIndex === -1) return
    if (explicitCorrectness === null && !allowTextOnly) return

    nextExpectedIndex = expectedIndex + 1
    const recognizedCorrectly =
      explicitCorrectness ??
      (typeof wordText === 'string' &&
        normalizeWord(wordText) === normalizeWord(expectedWords[expectedIndex]))
    if (recognizedCorrectly) correctIndexes.push(expectedIndex)
  })

  return correctIndexes
}

export function getRecognizedWordText(
  words: unknown[],
  allowTextOnly = false,
): string[] {
  return words.flatMap(word => {
    const wordText = getWordText(word)
    if (!wordText?.trim()) return []
    if (isMessageObject(word) && Array.isArray(word.phones) && !allowTextOnly && !hasHeardPhone(word)) return []
    return [wordText]
  })
}

export function getRecognizedWordOffset(
  previous: string[],
  incoming: string[],
): number {
  if (previous.length === 0 || incoming.length === 0) return 0

  const previousNormalized = previous.map(normalizeWord)
  const incomingNormalized = incoming.map(normalizeWord)
  const incomingIsCumulative =
    incomingNormalized.length >= previousNormalized.length &&
    previousNormalized.every((word, index) => word === incomingNormalized[index])
  const incomingIsShorterCumulative =
    incomingNormalized.length <= previousNormalized.length &&
    incomingNormalized.every((word, index) => word === previousNormalized[index])

  if (incomingIsCumulative || incomingIsShorterCumulative) return 0

  let overlap = Math.min(previous.length, incoming.length)
  while (overlap > 0) {
    const matches = previousNormalized
      .slice(-overlap)
      .every((word, index) => word === incomingNormalized[index])
    if (matches) break
    overlap--
  }

  return previous.length - overlap
}

function normalizeWord(word: string): string {
  return word.toLowerCase().replace(/[^\p{L}\p{N}'’-]/gu, '')
}

export const WORD_READ_TOO_LONG_MS = 10_000

export function getWordTakingTooLong(
  words: string[],
  wordIndex: number,
  startedAt: number,
  now: number,
): string | null {
  const word = words[wordIndex]
  if (!word || now - startedAt <= WORD_READ_TOO_LONG_MS) return null
  return word
}

/**
 * Merge a new recognition result with the words already received.
 * Handles cumulative results and common incremental-result patterns.
 */
export function mergeRecognizedWords(
  previous: string[],
  incoming: string[],
): string[] {
  if (incoming.length === 0) return previous
  if (previous.length === 0) return incoming

  const previousNormalized = previous.map(normalizeWord)
  const incomingNormalized = incoming.map(normalizeWord)

  // Novo sent the complete transcript again.
  if (
    incomingNormalized.length >= previousNormalized.length &&
    previousNormalized.every(
      (word, index) => word === incomingNormalized[index],
    )
  ) {
    return incoming
  }

  // Novo sent a shorter cumulative result.
  if (
    incomingNormalized.length <= previousNormalized.length &&
    incomingNormalized.every(
      (word, index) => word === previousNormalized[index],
    )
  ) {
    return previous
  }

  // Find the largest overlap between the end of the previous result
  // and the beginning of the incoming result.
  let overlap = Math.min(previous.length, incoming.length)

  while (overlap > 0) {
    const matches = previousNormalized
      .slice(-overlap)
      .every(
        (word, index) => word === incomingNormalized[index],
      )

    if (matches) break
    overlap--
  }

  return [...previous, ...incoming.slice(overlap)]
}
