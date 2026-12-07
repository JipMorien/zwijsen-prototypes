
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

export function countHeardWords(
  words: Record<string, unknown>[],
): number {
  let count = 0
  for (const word of words) {
    if (!hasHeardPhone(word)) break
    count++
  }
  return count
}

export function getRecognizedWordText(
  words: Record<string, unknown>[],
): string[] {
  return words
    .filter(hasHeardPhone)
    .map(word => word.word)
    .filter(
      (word): word is string =>
        typeof word === 'string' && word.trim() !== '',
    )
}

function normalizeWord(word: string): string {
  return word.toLowerCase().replace(/[^\p{L}\p{N}'’-]/gu, '')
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
