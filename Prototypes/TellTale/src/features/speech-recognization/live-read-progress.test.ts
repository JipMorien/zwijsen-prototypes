import { describe, expect, it } from 'vitest'
import {
  countHeardWords,
  getCorrectWordIndexes,
  getRecognizedWordOffset,
  getRecognizedWordText,
  getWordTakingTooLong,
  mergeRecognizedWords,
  WORD_READ_TOO_LONG_MS,
} from './live-read-progress'

describe('countHeardWords', () => {
  it('does not treat expected words with no audible phonemes as read', () => {
    expect(countHeardWords([
      { word: 'Mila', phones: [{ recognized: { phone: 'sil' } }] },
      { word: 'loopt', phones: [] },
    ])).toBe(0)
  })

  it('counts only the consecutive words with recognized phonemes', () => {
    expect(countHeardWords([
      { word: 'Mila', phones: [{ recognized: { phone: 'm' } }] },
      { word: 'loopt', phones: [{ recognized: { phone: 'l' } }] },
      { word: 'naar', phones: [{ recognized: { phone: ' sil ' } }] },
      { word: 'huis', phones: [{ recognized: { phone: 'h' } }] },
    ])).toBe(2)
  })
})

describe('getCorrectWordIndexes', () => {
  it('returns only indexes explicitly marked correct', () => {
    expect(getCorrectWordIndexes([
      { word: 'Mila', correct: true },
      { word: 'loopt', correct: false },
      { word: 'naar' },
      { word: 'huis', correct: true },
    ], ['Mila', 'loopt', 'naar', 'huis'])).toEqual([0, 3])
  })

  it('matches intermediate recognized words against the expected text', () => {
    expect(getCorrectWordIndexes(
      ['Mila', 'loep', { word: 'naar' }],
      ['Mila', 'loopt', 'naar'],
      true,
    )).toEqual([0, 2])
  })

  it('aligns recognized words when an earlier word was missed', () => {
    expect(getCorrectWordIndexes(
      ['Mila', 'naar'],
      ['Mila', 'loopt', 'naar'],
      true,
    )).toEqual([0, 2])
  })

  it('aligns a new recording segment after previously heard words', () => {
    expect(getCorrectWordIndexes(
      ['naar', 'huis'],
      ['Mila', 'loopt', 'naar', 'huis'],
      true,
      2,
    )).toEqual([2, 3])
  })
})

describe('getRecognizedWordOffset', () => {
  it('keeps cumulative results anchored at the start', () => {
    expect(getRecognizedWordOffset(['Mila', 'loopt'], ['Mila', 'loopt', 'naar']))
      .toBe(0)
  })

  it('positions new incremental words after the previous transcript', () => {
    expect(getRecognizedWordOffset(['Mila', 'loopt'], ['loopt', 'naar']))
      .toBe(1)
  })
})

describe('getWordTakingTooLong', () => {
  it('only returns a word after more than ten seconds', () => {
    const startedAt = 1000
    const words = ['Mila', 'loopt']

    expect(getWordTakingTooLong(words, 0, startedAt, startedAt + WORD_READ_TOO_LONG_MS))
      .toBeNull()
    expect(getWordTakingTooLong(words, 1, startedAt, startedAt + WORD_READ_TOO_LONG_MS + 1))
      .toBe('loopt')
  })

  it('returns null when the current index has no word', () => {
    expect(getWordTakingTooLong(['Mila'], 1, 0, WORD_READ_TOO_LONG_MS + 1))
      .toBeNull()
  })
})

describe('getRecognizedWordText', () => {
  it('returns only words with detected phonemes and non-empty text', () => {
    expect(getRecognizedWordText([
      { word: 'Mila', phones: [{ recognized: { phone: 'm' } }] },
      { word: 'loopt', phones: [{ recognized: { phone: 'sil' } }] },
      { word: '  ', phones: [{ recognized: { phone: 'n' } }] },
      { word: 'naar', phones: [{ recognized: { phone: 'n' } }] },
    ])).toEqual(['Mila', 'naar'])
  })
})

describe('mergeRecognizedWords', () => {
  it('accepts a newer cumulative Novo result', () => {
    expect(mergeRecognizedWords(['Mila', 'loopt'], ['Mila', 'loopt', 'naar']))
      .toEqual(['Mila', 'loopt', 'naar'])
  })

  it('joins incremental results using their overlapping word', () => {
    expect(mergeRecognizedWords(['Mila', 'loopt'], ['loopt', 'naar']))
      .toEqual(['Mila', 'loopt', 'naar'])
  })

  it('does not erase recognized words when a result is empty', () => {
    expect(mergeRecognizedWords(['Mila'], [])).toEqual(['Mila'])
  })
})
