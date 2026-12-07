import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Droplet,
  Hourglass,
  Highlighter,
  Search,
  Lock,
  RotateCcw,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { clueParagraph, speurTips } from '../../engine/help'
import { recordRead } from '../../engine/progress'
import { addSkills, buildReadLog, skillGains } from '../../engine/readLog'
import {
  duskLevel,
  INK_PER_PAGE,
  inkLeft,
  markAccuracy,
  paragraphsOf,
  readingTooFast,
  type Mark,
} from '../../engine/reading'
import {
  bestScore,
  collectFlags,
  decisionCount,
  fittingChoice,
  nextAfterChoice,
  pickEnding,
  proofOptions,
  renderText,
  score,
  storyVars,
} from '../../engine/story'
import { demoMode, useDemo } from '../../demo/demoMode'
import { emitPagiEvent } from '../../pagi/bus'
import type { Structure } from '../../pagi/types'
import type { TextStructure } from '../../types/story'
import { ambience, soundscapeFor } from '../../ui/ambience'
import { ScenePicture } from '../../ui/ScenePicture'
import PuzzleView from '../PuzzleView'
import { Balloons } from './Balloons'
import { ChoiceDots, HelpPanel, Notebook, OnTheWay } from './ReadingPageParts'
import { Paragraphs } from './ReadingText'
import { useStoryProgress } from './hooks/useStoryProgress'
import type { OpenWord, ReadingPageProps } from './reading-page.types'
import './reading-page.css'

/** TellTale's text structures, in the words Pagi uses for them. */
const pagiStructure: Record<TextStructure, Structure> = {
  'oorzaak-gevolg': 'oorzaak',
  tijdvolgorde: 'tijd',
  vergelijken: 'vergelijk',
  'probleem-oplossing': 'probleem',
}

function ReadingPage({ story, reader, sound, startAt, onBack }: ReadingPageProps) {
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
  } = useStoryProgress(story, startAt)
  const [marks, setMarks] = useState<Mark[]>([])
  const [highlighter, setHighlighter] = useState(true)
  /** Set when the child tries to mark a sentence without ink left. */
  const [inkOut, setInkOut] = useState(false)
  const [openWord, setOpenWord] = useState<OpenWord | null>(null)
  const [puzzleSolved, setPuzzleSolved] = useState(false)
  const [showEnding, setShowEnding] = useState(false)
  /** At a decision, the question only appears after reading, and then the text is gone. */
  const [questionOpen, setQuestionOpen] = useState(false)
  /** The decisions the child read again, once per re-read. A small mark on the journey, not a penalty. */
  const [rereads, setRereads] = useState<string[]>([])
  const [revealed, setRevealed] = useState(1)
  /** Help steps opened on this page: the reading tip while reading, two steps at the question. */
  const [readingHelp, setReadingHelp] = useState(0)
  const [questionHelp, setQuestionHelp] = useState(0)
  /** "Hoe weet je dat?": after a choice that fits, the child picks the sentence that proves it. */
  const [proof, setProof] = useState<{ choiceIndex: number; picked: string | null } | null>(null)
  /** Pages finished much faster than they can be read. The gentle nudge shows once per page. */
  const [rushed, setRushed] = useState<string[]>([])
  /** What the child wanted to do when the nudge came up: open the question, or go on. */
  const [nudge, setNudge] = useState<'question' | 'next' | null>(null)
  const pageStart = useRef(0)

  // Opening a story starts a lesson for Pagi (a new kind of text makes him curious); then he greets the reader.
  useEffect(() => {
    emitPagiEvent('lesson_started', { genre: story.category })
    emitPagiEvent('story_started', { name: reader })
  }, [story.category, reader])
  const recorded = useRef(false)

  useEffect(() => {
    pageStart.current = performance.now()
    // Pagi (Tamagotchi) starts its own reading timer: a page read calmly earns him a word bite.
    emitPagiEvent('page_opened')
  }, [currentNodeId])

  const currentNode = story.nodes[currentNodeId]
  const total = decisionCount(story)
  const vars = storyVars(story, playthrough, reader)
  const flags = collectFlags(story, visited)
  const render = (text: string) => renderText(text, vars, flags)
  const points = score(decisions)
  const ending = showEnding ? pickEnding(story, decisions) : null
  const hasSecret = ending ? ending.minScore === bestScore(story) : false
  const dusk = story.dusk ? duskLevel(decisions, total, rereads.length) : 0

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [currentNodeId, showEnding, questionOpen])

  // The scene's soundscape follows the story: forest, water, wind, and crickets when it gets dark.
  const scene = ending?.illustration ?? currentNode?.illustration
  const soundscape = scene ? soundscapeFor(scene, dusk) : 'stil'
  useEffect(() => {
    if (sound) ambience.play(soundscape)
    else ambience.stop()
  }, [sound, soundscape])
  useEffect(() => () => ambience.stop(), [])

  // What happened in this read, for the teacher view and the child's balloons.
  const log = ending
    ? buildReadLog(story, { playthrough, decisions, marks, rereads, rushed, ending: ending.title, secretEnding: hasSecret })
    : null

  useEffect(() => {
    if (!log || recorded.current) return
    recorded.current = true
    // A finished story is a finished lesson for Pagi: stars, a comparison with last time, maybe growth.
    emitPagiEvent('lesson_finished')
    if (hasSecret) emitPagiEvent('secret_ending')
    recordRead(story.id, { score: points, total, secretEnding: hasSecret, variants: playthrough, rereads: rereads.length, log })
  }, [log, points, total, story, playthrough, hasSecret, rereads])

  const goTo = (nodeId: string | undefined) => {
    if (!nodeId || !story.nodes[nodeId]) return
    setCurrentNodeId(nodeId)
    setVisited(previous => [...previous, nodeId])
    setQuestionOpen(false)
    setInkOut(false)
    setOpenWord(null)
    setPuzzleSolved(false)
    setRevealed(1)
    setReadingHelp(0)
    setQuestionHelp(0)
    setProof(null)
    setNudge(null)
  }

  /**
   * Before the question opens or the story goes on: a page finished far faster than it can be read
   * gets one friendly nudge. No timer, no blocking: the child can always say they did read it.
   */
  const finishPage = (next: 'question' | 'next', go: () => void, now: number) => {
    const seconds = (now - pageStart.current) / 1000
    const firstRead = !rereads.includes(currentNodeId)
    // In demo mode the presenter clicks through quickly: no nudge.
    if (!demoMode && currentNode && firstRead && !rushed.includes(currentNodeId) && readingTooFast(render(currentNode.text), seconds)) {
      setRushed(previous => [...previous, currentNodeId])
      setNudge(next)
      return
    }
    go()
  }

  const openQuestion = () => {
    emitPagiEvent('page_read')
    setNudge(null)
    setQuestionOpen(true)
  }

  const goOn = () => {
    if (!currentNode) return
    emitPagiEvent('page_read')
    if (currentNode.kind === 'finale') setShowEnding(true)
    else if (currentNode.kind === 'passage' || currentNode.kind === 'puzzle') goTo(currentNode.next)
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
    emitPagiEvent('page_opened')
    setQuestionOpen(false)
    setRevealed(Infinity)
    setOpenWord(null)
  }

  /** A choice that fits asks for proof first; a choice that does not fit goes straight to its detour. */
  const choose = (choiceIndex: number) => {
    if (currentNode?.kind !== 'decision') return
    if (choiceIndex === fittingChoice(story, currentNodeId, playthrough)) setProof({ choiceIndex, picked: null })
    else commitChoice(choiceIndex, undefined)
  }

  const commitChoice = (choiceIndex: number, evidence: boolean | undefined) => {
    const fitsText = choiceIndex === fittingChoice(story, currentNodeId, playthrough)
    const decision = { nodeId: currentNodeId, choiceIndex, fitsText, help: questionHelp, evidence, rushed: rushed.includes(currentNodeId) }
    setDecisions(previous => [...previous, decision])
    // A choice that does not fit leads to a detour in the story: Pagi only encourages.
    if (!fitsText) emitPagiEvent('story_detour')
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
    setPuzzleSolved(false)
    setRereads([])
    setRushed([])
    setRevealed(1)
    setReadingHelp(0)
    setQuestionHelp(0)
    setProof(null)
    setNudge(null)
    recorded.current = false
  }

  // Demo mode: the right answer marked for the presenter.
  const demoHints = useDemo(state => state.hints)
  const hints = demoMode && demoHints

  const ink = inkLeft(marks, currentNodeId)
  const paragraphCount = currentNode ? paragraphsOf(render(currentNode.text)).length : 0
  const allRevealed = revealed >= paragraphCount
  const rereadingNow = !questionOpen && rereads.includes(currentNodeId)
  const variant = currentNode?.kind === 'decision' ? currentNode.variants[playthrough[currentNodeId] ?? 0] : null
  const proofChoices = variant ? proofOptions(currentNodeId, variant) : []
  const questionHelpSteps = (() => {
    if (currentNode?.kind !== 'decision') return []
    if (!variant) return []
    const paragraph = clueParagraph(render(currentNode.text), variant.clue)
    const steps: { title: string; body: string; quote?: string }[] = [{ title: 'Denk na', body: speurTips[currentNode.structure].question }]
    if (paragraph) steps.push({ title: 'Lees dit stukje nog eens', body: 'Hier staat iets wat je helpt.', quote: paragraph })
    return steps
  })()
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
    const gains = log ? skillGains(log) : {}
    const skills = addSkills(previousRead?.skills, gains)
    return (
      <main className={pageClass} style={pageStyle}>
        <div className="reading-layout">
          <aside className="reading-side">
            <OnTheWay story={story} flags={flags} dusk={dusk} rereads={rereads.length} showEmpty />
          </aside>

          <div className="reading-main">
            <article className="paper">
              <div className="paper-head">
                <div>
                  <span className="paper-chapter">Het einde</span>
                  <h1>{ending.title}</h1>
                </div>
              </div>
              <div className="story-body">
                <Paragraphs text={render(ending.text)} />
                <ScenePicture name={ending.illustration} color={story.color} dusk={dusk} className="story-picture" />
              </div>
            </article>

            {/* For the child: what they can do, as balloons that grow. The details are in the teacher view. */}
            <section className="paper result">
              <div className="result-head">
                <h2>Jouw speurballonnen</h2>
                <p className="result-intro">Elke keer dat je goed leest, groeit een ballon.</p>
              </div>
              <Balloons skills={skills} gains={gains} />
              <div className="result-praise">
                {gained > 0 && (
                  <p className="praise">
                    <TrendingUp size={18} aria-hidden="true" />
                    Je las nog beter dan vorige keer!
                  </p>
                )}
                {accuracy.onClue > 0 && (
                  <p className="praise">
                    <Highlighter size={18} aria-hidden="true" />
                    Knap gekozen met je markeerstift!
                  </p>
                )}
                {hasSecret ? (
                  <p className="praise">
                    <Sparkles size={18} aria-hidden="true" />
                    Je vond het geheime einde!
                  </p>
                ) : (
                  <p className="secret-hint">
                    <Lock size={18} aria-hidden="true" />
                    Er is nog een geheim einde. Lees het verhaal nog eens!
                  </p>
                )}
              </div>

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
              <div>
                <span className="paper-chapter">{currentNode.chapter}</span>
                <h1>{render(currentNode.title)}</h1>
              </div>
              <ChoiceDots made={decisions.length} total={total} />
            </div>
            {!questionOpen && (
              <>
                {rereadingNow && (
                  <p className="reread-hint">
                    <RotateCcw size={18} aria-hidden="true" />
                    Je leest dit stuk nog eens. Dat mag, maar het kost wat tijd: kijk maar naar de lucht.
                  </p>
                )}
                {currentNodeId === story.startNode && marks.length === 0 && !rereadingNow && (
                  <p className="highlight-hint">
                    <Highlighter size={18} aria-hidden="true" />
                    Tik op de {INK_PER_PAGE} zinnen die het belangrijkst zijn.
                  </p>
                )}
                {inkOut && (
                  <p className="ink-message" role="status">
                    <Droplet size={18} aria-hidden="true" />
                    Je inkt is op. Tik op een gemarkeerde zin om hem weg te halen, dan kun je een andere kiezen.
                  </p>
                )}
                <div className="story-body">
                  <div>
                    <Paragraphs
                      text={render(currentNode.text)}
                      marking={{ nodeId: currentNodeId, marks, highlighter, onToggle: toggleMark }}
                      wordHelp={{
                        words: story.words,
                        open: openWord,
                        onOpen: word => {
                          setOpenWord(word)
                          // A word the child looked up goes into Pagi's word book.
                          if (word) emitPagiEvent('word_tapped', { word: word.text })
                        },
                      }}
                      revealed={revealed}
                    />
                    {!allRevealed && (
                      <div className="reveal-more">
                        <button type="button" onClick={revealMore}>
                          Verder lezen
                          <ChevronDown size={18} aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                  <ScenePicture name={currentNode.illustration} color={story.color} dusk={dusk} className="story-picture" />
                </div>
              </>
            )}

            {currentNode.kind === 'decision' && !questionOpen && (
              <HelpPanel
                steps={[{ title: 'Speurtip', body: speurTips[currentNode.structure].reading }]}
                shown={readingHelp}
                onMore={() => setReadingHelp(count => count + 1)}
              />
            )}

            {nudge && (
              <div className="nudge" role="status">
                <Hourglass size={22} aria-hidden="true" />
                <div>
                  <p className="nudge-title">Wacht even, dat ging wel heel snel!</p>
                  <p>Zo snel kan bijna niemand lezen. Lees je het nog een keer rustig? Dan mis je niets.</p>
                  <div className="nudge-buttons">
                    <button
                      type="button"
                      className="button-primary"
                      onClick={() => {
                        setNudge(null)
                        window.scrollTo({ top: 0, behavior: 'smooth' })
                      }}
                    >
                      Ik lees het nog even
                    </button>
                    <button type="button" className="button-secondary" onClick={nudge === 'question' ? openQuestion : goOn}>
                      Ik heb het gelezen
                    </button>
                  </div>
                </div>
              </div>
            )}

            {currentNode.kind === 'decision' && !questionOpen && allRevealed && !nudge && (
              <div className="paper-footer">
                <span className="footer-note">Daarna verdwijnt de tekst.</span>
                <button className="button-primary" onClick={event => finishPage('question', openQuestion, event.timeStamp)}>
                  Klaar met lezen
                  <ChevronRight size={20} aria-hidden="true" />
                </button>
              </div>
            )}

            {currentNode.kind === 'decision' && questionOpen && (
              <section className="decision is-open" aria-labelledby="decision-question">
                <h2 id="decision-question">{currentNode.question}</h2>
                {marks.length > 0 && <Notebook marks={marks} />}
                {proof ? (
                  <ProofStep
                    chosen={currentNode.choices[proof.choiceIndex].text}
                    options={proofChoices}
                    clue={variant?.clue ?? ''}
                    hint={hints}
                    picked={proof.picked}
                    onPick={sentence => {
                      setProof({ ...proof, picked: sentence })
                      // Pagi cheers for real proof; a wrong sentence only gets a tip, nothing is lost.
                      if (currentNode.kind === 'decision') {
                        const structure = pagiStructure[currentNode.structure]
                        emitPagiEvent(sentence === variant?.clue ? 'evidence_found' : 'evidence_missed', { signal: '', structure })
                      }
                    }}
                    onDone={() => commitChoice(proof.choiceIndex, proof.picked === variant?.clue)}
                  />
                ) : (
                <>
                <ul className="choice-list">
                  {currentNode.choices.map((choice, index) => (
                    <li key={`${currentNodeId}-${index}`}>
                      <button
                        className={hints && index === fittingChoice(story, currentNodeId, playthrough) ? 'is-demo-answer' : undefined}
                        onClick={() => choose(index)}
                      >
                        <span>{choice.text}</span>
                        <ChevronRight size={22} aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="question-tools">
                  <button type="button" className="reread-button" onClick={reread}>
                    <BookOpen size={18} aria-hidden="true" />
                    Lees het nog eens
                    <span>Dan wordt het wel wat later.</span>
                  </button>
                  <HelpPanel
                    steps={questionHelpSteps}
                    shown={questionHelp}
                    onMore={() => setQuestionHelp(count => count + 1)}
                  />
                </div>
                </>
                )}
              </section>
            )}

            {currentNode.kind === 'puzzle' && allRevealed && (
              <PuzzleView
                key={currentNodeId}
                puzzle={currentNode.puzzle}
                render={render}
                onSolved={() => {
                  setPuzzleSolved(true)
                  emitPagiEvent('puzzle_solved')
                }}
              />
            )}

            {allRevealed && !nudge &&
              (currentNode.kind === 'passage' || currentNode.kind === 'finale' || (currentNode.kind === 'puzzle' && puzzleSolved)) && (
              <div className="paper-footer">
                <button
                  className="button-primary"
                  onClick={event => (currentNode.kind === 'puzzle' ? goOn() : finishPage('next', goOn, event.timeStamp))}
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

/** Drops quote marks around a sentence, so a line someone says reads as a plain sentence. */
const plain = (sentence: string) => sentence.replace(/^[\s'"‘’“”„]+|[\s'"‘’“”„]+$/g, '')

function ProofStep({
  chosen,
  options,
  clue,
  hint,
  picked,
  onPick,
  onDone,
}: {
  chosen: string
  options: string[]
  clue: string
  /** Demo mode: mark the proving sentence for the presenter. */
  hint: boolean
  picked: string | null
  onPick: (sentence: string) => void
  onDone: () => void
}) {
  const right = picked === clue
  return (
    <div className="proof">
      <p className="proof-chosen">
        Je koos: <strong>{chosen}</strong>
      </p>
      <h3 className="proof-title">
        <Search size={20} aria-hidden="true" />
        Hoe weet je dat?
      </h3>
      <p className="proof-intro">Tik op de zin uit het verhaal die laat zien dat je keuze klopt.</p>
      <ul className="proof-list">
        {options.map(sentence => {
          const state = picked === null ? (hint && sentence === clue ? 'is-demo-answer' : '') : sentence === clue ? 'is-proof' : sentence === picked ? 'is-wrong' : 'is-faded'
          return (
            <li key={sentence}>
              <button type="button" className={state} disabled={picked !== null} onClick={() => onPick(sentence)}>
                {plain(sentence)}
                {picked !== null && sentence === clue && <Check size={20} aria-hidden="true" />}
              </button>
            </li>
          )
        })}
      </ul>
      {picked !== null && (
        <div className={`proof-feedback ${right ? 'is-right' : 'is-wrong'}`} role="status">
          {right ? (
            <p>Goed bewezen! Precies die zin laat zien dat je keuze klopt.</p>
          ) : (
            <p>Je koos goed! Maar die zin bewijst het niet. De groene zin wel. Kijk maar wat daar staat.</p>
          )}
          <button type="button" className="button-primary" onClick={onDone}>
            Lees verder
            <ChevronRight size={20} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  )
}

export default ReadingPage
