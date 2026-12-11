import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  Droplet,
  Highlighter,
  Lightbulb,
  Lock,
  RotateCcw,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { recordRead } from '../../engine/progress'
import {
  clueMarked,
  duskLevel,
  INK_PER_PAGE,
  inkLeft,
  markAccuracy,
  paragraphsOf,
  wordCount,
  type Mark,
} from '../../engine/reading'
import {
  bestScore,
  collectFlags,
  decisionCount,
  decisionNode,
  fittingChoice,
  nextAfterChoice,
  pickEnding,
  renderText,
  score,
  storyVars,
} from '../../engine/story'
import { ambience, soundscapeFor } from '../../ui/ambience'
import PuzzleView from '../PuzzleView'
import LiveReadAlong from '../speech-recognization/LiveReadAlong'
import { ChapterCard, ChoiceDots, Notebook, OnTheWay } from './ReadingPageParts'
import { Paragraphs } from './ReadingText'
import { useStoryProgress } from './hooks/useStoryProgress'
import type { OpenWord, ReadingPageProps } from './reading-page.types'
import './reading-page.css'

function ReadingPage({ story, reader, sound, onBack }: ReadingPageProps) {
  const {
    playthrough,
    currentNodeId,
    setCurrentNodeId,
    visited,
    setVisited,
    decisions,
    setDecisions,
    previousRead,
    restart,
  } = useStoryProgress(story)
  const [marks, setMarks] = useState<Mark[]>([])
  const [highlighter, setHighlighter] = useState(true)
  /** Set when the child tries to mark a sentence without ink left. */
  const [inkOut, setInkOut] = useState(false)
  const [openWord, setOpenWord] = useState<OpenWord | null>(null)
  const [readWordCount, setReadWordCount] = useState(0)
  const [correctWordIndexes, setCorrectWordIndexes] = useState<number[]>([])
  const [puzzleSolved, setPuzzleSolved] = useState(false)
  const [showEnding, setShowEnding] = useState(false)
  /** At a decision, the question only appears after reading, and then the text is gone. */
  const [questionOpen, setQuestionOpen] = useState(false)
  /** The decisions the child read again, once per re-read. A small mark on the journey, not a penalty. */
  const [rereads, setRereads] = useState<string[]>([])
  const [revealed, setRevealed] = useState(1)
  const recorded = useRef(false)
  const wordsTakeTooLong = useRef<string[]>([])

  const currentNode = story.nodes[currentNodeId]
  const total = decisionCount(story)
  const vars = storyVars(story, playthrough, reader)
  const flags = collectFlags(story, visited)
  const render = (text: string) => renderText(text, vars, flags)
  const updateReadProgress = (count: number, correctIndexes: number[]) => {
    setCorrectWordIndexes(correctIndexes)
    if (count === 0) {
      setReadWordCount(0)
      return
    }

    setReadWordCount(current => Math.max(current, count))
    if (!currentNode) return

    let wordsBefore = 0
    for (const [index, paragraph] of paragraphsOf(render(currentNode.text)).entries()) {
      const paragraphWords = wordCount(paragraph)
      if (count > wordsBefore && count <= wordsBefore + paragraphWords) {
        setRevealed(current => Math.max(current, index + 1))
        break
      }
      wordsBefore += paragraphWords
    }
  }
  const points = score(decisions)
  const ending = showEnding ? pickEnding(story, decisions) : null
  const hasSecret = ending ? ending.minScore === bestScore(story) : false
  const dusk = story.dusk ? duskLevel(decisions, total, rereads.length) : 0

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [currentNodeId, showEnding, questionOpen])

  useEffect(() => {
    if (questionOpen || readWordCount === 0) return
    const currentWord = document.querySelector<HTMLElement>(`[data-read-word-index="${readWordCount - 1}"]`)
    currentWord?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [currentNodeId, questionOpen, readWordCount, revealed])

  // The scene's soundscape follows the story: forest, water, wind, and crickets when it gets dark.
  const scene = ending?.illustration ?? currentNode?.illustration
  const soundscape = scene ? soundscapeFor(scene, dusk) : 'stil'
  useEffect(() => {
    if (sound) ambience.play(soundscape)
    else ambience.stop()
  }, [sound, soundscape])
  useEffect(() => () => ambience.stop(), [])

  useEffect(() => {
    if (!ending || recorded.current) return
    recorded.current = true
    recordRead(story.id, { score: points, total, secretEnding: hasSecret, variants: playthrough, rereads: rereads.length })
  }, [ending, points, total, story, playthrough, hasSecret, rereads])

  const goTo = (nodeId: string | undefined) => {
    if (!nodeId || !story.nodes[nodeId]) return
    setCurrentNodeId(nodeId)
    setVisited(previous => [...previous, nodeId])
    setQuestionOpen(false)
    setInkOut(false)
    setOpenWord(null)
    setReadWordCount(0)
    setCorrectWordIndexes([])
    setPuzzleSolved(false)
    setRevealed(1)
  }

  /** Shows the next paragraph and scrolls it into view. */
  const revealMore = () => {
    setRevealed(count => count + 1)
    window.setTimeout(() => {
      document.querySelector('.story-text .paragraph:last-child')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }, 50)
  }

  /** The text comes back, all at once, and it gets a little later in the story. */
  const reread = () => {
    setRereads(previous => [...previous, currentNodeId])
    setQuestionOpen(false)
    setRevealed(Infinity)
    setOpenWord(null)
    setReadWordCount(0)
    setCorrectWordIndexes([])
  }

  const choose = (choiceIndex: number) => {
    if (currentNode?.kind !== 'decision') return
    const fitsText = choiceIndex === fittingChoice(story, currentNodeId, playthrough)
    setDecisions(previous => [...previous, { nodeId: currentNodeId, choiceIndex, fitsText }])
    goTo(nextAfterChoice(story, currentNodeId, choiceIndex, playthrough))
  }

  const toggleMark = (text: string) => {
    if (!currentNode) return
    const isThis = (mark: Mark) => mark.nodeId === currentNodeId && mark.text === text
    if (marks.some(isThis)) {
      setMarks(marks.filter(mark => !isThis(mark)))
      setInkOut(false)
    } else if (inkLeft(marks, currentNodeId) === 0) {
      setInkOut(true)
    } else {
      setMarks([...marks, { nodeId: currentNodeId, chapter: currentNode.chapter, text }])
    }
  }

  const restartStory = () => {
    restart()
    setMarks([])
    setShowEnding(false)
    setQuestionOpen(false)
    setInkOut(false)
    setOpenWord(null)
    setReadWordCount(0)
    setCorrectWordIndexes([])
    setPuzzleSolved(false)
    setRereads([])
    setRevealed(1)
    recorded.current = false
  }

  const ink = inkLeft(marks, currentNodeId)
  const paragraphCount = currentNode ? paragraphsOf(render(currentNode.text)).length : 0
  const allRevealed = revealed >= paragraphCount
  const rereadingNow = !questionOpen && rereads.includes(currentNodeId)
  const pageClass = `reading-page ${story.dusk ? 'has-sky' : ''}`
  const pageStyle = { '--dusk': dusk } as CSSProperties

  if (!currentNode) {
    return (
      <main className="reading-page">
        <div className="paper">
          <p>Dit deel van het verhaal kon niet worden gevonden.</p>
          <button className="button-primary" onClick={onBack}>
            Terug naar de verhalen
          </button>
        </div>
      </main>
    )
  }

  if (ending) {
    const gained = previousRead ? points - previousRead.lastScore : 0
    const accuracy = markAccuracy(story, playthrough, marks)
    return (
      <main className={pageClass} style={pageStyle}>
        <div className="reading-layout">
          <aside className="reading-side">
            <ChapterCard label="Einde" illustration={ending.illustration} story={story} />
            <OnTheWay story={story} flags={flags} dusk={dusk} rereads={rereads.length} />
          </aside>

          <div className="reading-main">
            <article className="paper">
              <h1>{ending.title}</h1>
              <Paragraphs text={render(ending.text)} />
            </article>

            <section className="paper result">
              <div className="result-head">
                <h2>Jouw tocht</h2>
                {gained > 0 && (
                  <p className="praise">
                    <TrendingUp size={18} aria-hidden="true" />
                    Je las nog beter dan vorige keer!
                  </p>
                )}
                {accuracy.onClue > 0 && (
                  <p className="praise">
                    <Highlighter size={18} aria-hidden="true" />
                    {accuracy.onClue === accuracy.marked
                      ? 'Knap gekozen met je markeerstift: je markeerde precies de belangrijke zinnen.'
                      : 'Met je markeerstift vond je belangrijke zinnen.'}
                  </p>
                )}
                {!hasSecret && (
                  <p className="secret-hint">
                    <Lock size={18} aria-hidden="true" />
                    Er is nog een geheim einde. Lees opnieuw: de aanwijzingen zijn dan anders.
                  </p>
                )}
              </div>

              {/* The journey: what happened at every choice, told as part of the story, not as right or wrong */}
              <ol className="journey">
                {decisions.map(decision => {
                  const node = decisionNode(story, decision.nodeId)
                  if (!node) return null
                  const variant = node.variants[playthrough[decision.nodeId] ?? 0]
                  const marked = clueMarked(variant.clue, marks, decision.nodeId)
                  // The title of what happened next; if the story went straight on, the chapter's own title
                  const after = story.nodes[visited[visited.indexOf(decision.nodeId) + 1]]
                  const timesReread = rereads.filter(id => id === decision.nodeId).length
                  return (
                    <li key={decision.nodeId} className={decision.fitsText ? 'is-good' : ''}>
                      <span className="journey-stop" aria-hidden="true">
                        {decision.fitsText ? <Sparkles size={14} /> : null}
                      </span>
                      <div>
                        <span className="journey-chapter">{node.chapter}</span>
                        <strong>{render(after && (after.kind === 'passage' || after.kind === 'finale') ? after.title : node.title)}</strong>
                        <p className="journey-choice">
                          Je koos: {node.choices[decision.choiceIndex].text.toLowerCase()}
                          {timesReread > 0 && (
                            <span className="journey-reread" title="Je las dit stuk nog eens">
                              <RotateCcw size={13} aria-hidden="true" />
                              teruggelezen{timesReread > 1 && ` (${timesReread}×)`}
                            </span>
                          )}
                        </p>
                        {decision.fitsText && (
                          <p className="journey-good">
                            Goed gelezen!{marked && ' Je had de aanwijzing ook gemarkeerd.'}
                          </p>
                        )}
                        {!decision.fitsText && (
                          <details className="journey-peek">
                            <summary>Wat stond er in de tekst?</summary>
                            <p>
                              <mark>{variant.clue}</mark>
                            </p>
                            {marked && <p className="journey-peek-note">Die zin had jij gemarkeerd. Lees hem nog eens rustig.</p>}
                          </details>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ol>

              <div className="paper-footer">
                <button className="button-secondary" onClick={onBack}>
                  Ander verhaal
                </button>
                <button className="button-primary" onClick={restartStory}>
                  <RotateCcw size={18} aria-hidden="true" />
                  Opnieuw lezen
                </button>
              </div>
            </section>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className={pageClass} style={pageStyle}>
      <div className="reading-layout">
        <aside className="reading-side">
          <ChapterCard label={currentNode.chapter} illustration={currentNode.illustration} story={story} />
          <button
            className={`tool-button ${highlighter ? 'is-on' : ''}`}
            aria-pressed={highlighter}
            disabled={questionOpen}
            onClick={() => setHighlighter(on => !on)}
          >
            <Highlighter size={20} aria-hidden="true" />
            Markeerstift
            <span className="ink" role="img" aria-label={`Nog ${ink} van ${INK_PER_PAGE} strepen`}>
              {Array.from({ length: INK_PER_PAGE }, (_, index) => (
                <Droplet key={index} size={14} className={index < ink ? 'is-full' : ''} aria-hidden="true" />
              ))}
            </span>
          </button>
          <OnTheWay story={story} flags={flags} dusk={dusk} rereads={rereads.length} />
        </aside>

        <div className="reading-main">
          <article className="paper">
            <div className="paper-head">
              <h1>{render(currentNode.title)}</h1>
              <ChoiceDots made={decisions.length} total={total} />
            </div>
            {!questionOpen && (
              <>
                <LiveReadAlong
                  key={currentNodeId}
                  text={render(currentNode.text)}
                  onReadProgress={updateReadProgress}
                  onWordTookTooLong={word => {
                    wordsTakeTooLong.current.push(word)
                  }}
                />
                {rereadingNow && (
                  <p className="reread-hint">
                    <RotateCcw size={18} aria-hidden="true" />
                    Je leest dit stuk nog eens. Dat mag, maar het kost wat tijd: kijk maar naar de lucht.
                  </p>
                )}
                {currentNodeId === story.startNode && marks.length === 0 && !rereadingNow && (
                  <p className="highlight-hint">
                    <Highlighter size={18} aria-hidden="true" />
                    Let op: als je klaar bent met lezen, verdwijnt de tekst. Je markeerstift heeft {INK_PER_PAGE} strepen
                    per bladzijde. Tik op de zinnen die het belangrijkst zijn, dan bewaar je ze in je speurdersboekje. Ken je
                    een woord met een stippellijn niet? Tik erop voor uitleg.
                  </p>
                )}
                {inkOut && (
                  <p className="ink-message" role="status">
                    <Droplet size={18} aria-hidden="true" />
                    Je inkt is op. Tik op een gemarkeerde zin om hem weg te halen, dan kun je een andere kiezen.
                  </p>
                )}
                <Paragraphs
                  text={render(currentNode.text)}
                  marking={{ nodeId: currentNodeId, marks, highlighter, onToggle: toggleMark }}
                  wordHelp={{ words: story.words, open: openWord, onOpen: setOpenWord }}
                  revealed={revealed}
                  readWordCount={readWordCount}
                  correctWordIndexes={correctWordIndexes}
                />
                {!allRevealed && (
                  <div className="reveal-more">
                    <button type="button" onClick={revealMore}>
                      Verder lezen
                      <ChevronDown size={18} aria-hidden="true" />
                    </button>
                  </div>
                )}
              </>
            )}

            {currentNode.kind === 'decision' && !questionOpen && allRevealed && (
              <div className="paper-footer">
                <button className="button-primary" onClick={() => setQuestionOpen(true)}>
                  Klaar met lezen
                  <ChevronRight size={20} aria-hidden="true" />
                </button>
              </div>
            )}

            {currentNode.kind === 'decision' && questionOpen && (
              <section className="decision is-open" aria-labelledby="decision-question">
                <h2 id="decision-question">{currentNode.question}</h2>
                <p className="decision-tip">
                  <Lightbulb size={18} aria-hidden="true" />
                  De tekst is weg. Wat weet je nog? In je speurdersboekje staan de zinnen die jij hebt gemarkeerd.
                </p>
                <Notebook marks={marks} />
                <button type="button" className="reread-button" onClick={reread}>
                  <BookOpen size={18} aria-hidden="true" />
                  Lees het nog eens
                  <span>Dan wordt het wel wat later.</span>
                </button>
                <ul className="choice-list">
                  {currentNode.choices.map((choice, index) => (
                    <li key={`${currentNodeId}-${index}`}>
                      <button onClick={() => choose(index)}>
                        <span>{choice.text}</span>
                        <ChevronRight size={22} aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {currentNode.kind === 'puzzle' && allRevealed && (
              <PuzzleView
                key={currentNodeId}
                puzzle={currentNode.puzzle}
                render={render}
                onSolved={() => setPuzzleSolved(true)}
              />
            )}

            {allRevealed &&
              (currentNode.kind === 'passage' || currentNode.kind === 'finale' || (currentNode.kind === 'puzzle' && puzzleSolved)) && (
              <div className="paper-footer">
                <button
                  className="button-primary"
                  onClick={() => (currentNode.kind === 'finale' ? setShowEnding(true) : goTo(currentNode.next))}
                >
                  {currentNode.kind === 'finale' ? 'Hoe loopt het af?' : 'Lees verder'}
                  <ChevronRight size={20} aria-hidden="true" />
                </button>
              </div>
            )}
          </article>
        </div>
      </div>
    </main>
  )
}


export default ReadingPage
