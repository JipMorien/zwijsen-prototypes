import { BookOpen, X } from 'lucide-react'
import type { KeyboardEvent } from 'react'
import { splitWords } from '../../engine/puzzle'
import { paragraphsOf, splitSentences } from '../../engine/reading'
import { WordPictureImage } from '../../ui/wordPictures'
import type { Marking, OpenWord, WordHelpProps } from './reading-page.types'

/**
 * Story text is split into markable sentences, and difficult words can be tapped for an explanation.
 */
export function Paragraphs({
  text,
  marking,
  wordHelp,
  revealed = Infinity,
}: {
  text: string
  marking?: Marking
  wordHelp?: WordHelpProps
  revealed?: number
}) {
  const paragraphs = paragraphsOf(text)
  return (
    <div className={`story-text ${marking?.highlighter ? 'is-highlighting' : ''}`}>
      {paragraphs.slice(0, revealed).map((paragraph, index) => (
        <div key={index} className="paragraph">
          <p>
            {marking
              ? splitSentences(paragraph).map((sentence, i) => (
                  <Sentence key={i} text={sentence} marking={marking} wordHelp={wordHelp} paragraph={index} />
                ))
              : paragraph}
          </p>
          {wordHelp?.open?.paragraph === index && <WordCard word={wordHelp.open} onClose={() => wordHelp.onOpen(null)} />}
        </div>
      ))}
    </div>
  )
}

function WordCard({ word, onClose }: { word: OpenWord; onClose: () => void }) {
  return (
    <div className={`word-card ${word.help.picture ? 'has-picture' : ''}`} role="status">
      {word.help.picture ? (
        <WordPictureImage name={word.help.picture} label={`Plaatje: ${word.text}`} />
      ) : (
        <BookOpen size={20} aria-hidden="true" />
      )}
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

function SentenceText({ text, wordHelp, paragraph }: { text: string; wordHelp?: WordHelpProps; paragraph: number }) {
  return (
    <>
      {splitWords(text, wordHelp?.words ?? []).map((piece, index) => {
        const content = piece.text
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
}: {
  text: string
  marking: Marking
  wordHelp?: WordHelpProps
  paragraph: number
}) {
  const marked = marking.marks.some(mark => mark.nodeId === marking.nodeId && mark.text === text)
  const className = `sentence ${marked ? 'is-marked' : ''}`
  const content = <SentenceText text={text} wordHelp={wordHelp} paragraph={paragraph} />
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
