import { BookOpen, X } from 'lucide-react'
import type { KeyboardEvent } from 'react'
import { splitWords } from '../../engine/puzzle'
import { isSpeechWord, paragraphsOf, speechWordPattern, splitSentences, wordCount } from '../../engine/reading'
import type { Marking, OpenWord, WordHelpProps } from './reading-page.types'

/**
 * Story text is split into markable sentences, and difficult words can be tapped for an explanation.
 */
export function Paragraphs({
  text,
  marking,
  wordHelp,
  revealed = Infinity,
  readWordCount = 0,
  correctWordIndexes = [],
}: {
  text: string
  marking?: Marking
  wordHelp?: WordHelpProps
  revealed?: number
  readWordCount?: number
  correctWordIndexes?: number[]
}) {
  const paragraphs = paragraphsOf(text)
  return (
    <div className={`story-text ${marking?.highlighter ? 'is-highlighting' : ''}`}>
      {paragraphs.slice(0, revealed).map((paragraph, index) => {
        let sentenceWordOffset = wordCount(paragraphs.slice(0, index).join('\n\n'))
        return (
          <div key={index} className="paragraph">
            <p>
              {marking
                ? splitSentences(paragraph).map((sentence, i) => {
                    const wordOffset = sentenceWordOffset
                    sentenceWordOffset += wordCount(sentence)
                    return (
                      <Sentence
                        key={i}
                        text={sentence}
                        marking={marking}
                        wordHelp={wordHelp}
                        paragraph={index}
                        readWordCount={readWordCount}
                        correctWordIndexes={correctWordIndexes}
                        wordOffset={wordOffset}
                      />
                    )
                  })
                : paragraph}
            </p>
            {wordHelp?.open?.paragraph === index && <WordCard word={wordHelp.open} onClose={() => wordHelp.onOpen(null)} />}
          </div>
        )
      })}
    </div>
  )
}

function WordCard({ word, onClose }: { word: OpenWord; onClose: () => void }) {
  return (
    <div className="word-card" role="status">
      <BookOpen size={20} aria-hidden="true" />
      <p>
        <strong>{word.text}</strong>
        {word.help.meaning}
      </p>
      <button type="button" className="word-card-close" onClick={onClose} aria-label="Uitleg sluiten">
        <X size={18} />
      </button>
    </div>
  )
}

function SentenceText({
  text,
  wordHelp,
  paragraph,
  readWordCount,
  correctWordIndexes,
  wordOffset,
}: {
  text: string
  wordHelp?: WordHelpProps
  paragraph: number
  readWordCount: number
  correctWordIndexes: number[]
  wordOffset: number
}) {
  let wordIndex = wordOffset
  return (
    <>
      {splitWords(text, wordHelp?.words ?? []).map((piece, index) => {
        const content = piece.text.split(speechWordPattern).map((part, partIndex) => {
          if (!isSpeechWord(part)) {
            return <span key={partIndex}>{part}</span>
          }
          const currentWordIndex = wordIndex++
          const isCorrect = correctWordIndexes.includes(currentWordIndex)
          return (
            <span
              key={partIndex}
              data-read-word-index={currentWordIndex}
              className={isCorrect ? `read-word ${currentWordIndex === readWordCount - 1 ? 'is-current' : ''}` : undefined}
            >
              {part}
            </span>
          )
        })
        if (!piece.word || !wordHelp) return <span key={index}>{content}</span>
        const isOpen = wordHelp.open?.text === piece.text && wordHelp.open.paragraph === paragraph
        return (
          <button
            type="button"
            key={index}
            className={`word ${isOpen ? 'is-open' : ''}`}
            aria-expanded={isOpen}
            onClick={event => {
              event.stopPropagation()
              wordHelp.onOpen(isOpen ? null : { help: piece.word!, text: piece.text, paragraph })
            }}
            onKeyDown={event => event.stopPropagation()}
          >
            {content}
          </button>
        )
      })}
    </>
  )
}

function Sentence({
  text,
  marking,
  wordHelp,
  paragraph,
  readWordCount,
  correctWordIndexes,
  wordOffset,
}: {
  text: string
  marking: Marking
  wordHelp?: WordHelpProps
  paragraph: number
  readWordCount: number
  correctWordIndexes: number[]
  wordOffset: number
}) {
  const marked = marking.marks.some(mark => mark.nodeId === marking.nodeId && mark.text === text)
  const className = `sentence ${marked ? 'is-marked' : ''}`
  const content = (
    <SentenceText
      text={text}
      wordHelp={wordHelp}
      paragraph={paragraph}
      readWordCount={readWordCount}
      correctWordIndexes={correctWordIndexes}
      wordOffset={wordOffset}
    />
  )
  if (!marking.highlighter) {
    return (
      <>
        <span className={className}>{content}</span>{' '}
      </>
    )
  }
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    marking.onToggle(text)
  }
  return (
    <>
      <span
        className={className}
        role="button"
        tabIndex={0}
        aria-pressed={marked}
        onClick={() => marking.onToggle(text)}
        onKeyDown={onKeyDown}
      >
        {content}
      </span>{' '}
    </>
  )
}
