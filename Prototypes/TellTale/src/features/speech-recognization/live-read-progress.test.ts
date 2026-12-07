import { describe, expect, it } from 'vitest'
import {
  countHeardWords,
  getRecognizedWordText,
  mergeRecognizedWords,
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
