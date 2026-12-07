import { ArrowLeft, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { clearProgress, loadAllProgress } from '../../engine/progress'
import { STRUCTURES, structureSummary, type ReadLog } from '../../engine/readLog'
import type { Story, TextStructure } from '../../types/story'
import './teacher.css'

const structureNames: Record<TextStructure, string> = {
  'oorzaak-gevolg': 'Oorzaak-gevolg',
  tijdvolgorde: 'Tijdvolgorde',
  vergelijken: 'Vergelijken',
  'probleem-oplossing': 'Probleem-oplossing',
}

const dateFormat = new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })

/**
 * The teacher's view of one child's reading. The child never sees this: on their end screen they only
 * see their balloons. In the prototype the data lives in this browser; a real version would put it in
 * the teacher environment.
 */
function TeacherPage({ stories, onBack }: { stories: Story[]; onBack: () => void }) {
  const [progress, setProgress] = useState(() => loadAllProgress())
  const read = stories.filter(story => (progress[story.id]?.reads?.length ?? 0) > 0)

  const clear = () => {
    if (!window.confirm('Alle leesgegevens op dit apparaat wissen? Dit kan niet ongedaan worden.')) return
    clearProgress()
    setProgress({})
  }

  return (
    <main className="teacher-page">
      <div className="teacher-head">
        <button type="button" className="button-secondary" onClick={onBack}>
          <ArrowLeft size={18} aria-hidden="true" />
          Terug
        </button>
        <div>
          <h1>Overzicht voor de leerkracht</h1>
          <p>
            Wat het kind deed bij elke keuze in het verhaal. Het kind ziet dit niet: op het eindscherm ziet het alleen zijn
            speurballonnen. In dit prototype staan de gegevens alleen op dit apparaat.
          </p>
        </div>
      </div>

      {read.length === 0 && <p className="teacher-empty">Er is nog geen verhaal uitgelezen.</p>}

      {read.map(story => {
        const storyProgress = progress[story.id]
        const reads = storyProgress.reads ?? []
        return <StoryReport key={story.id} story={story} reads={reads} secretEnding={storyProgress.secretEndingFound} />
      })}

      {read.length > 0 && (
        <button type="button" className="teacher-clear" onClick={clear}>
          <Trash2 size={16} aria-hidden="true" />
          Gegevens wissen
        </button>
      )}
    </main>
  )
}

function StoryReport({ story, reads, secretEnding }: { story: Story; reads: ReadLog[]; secretEnding: boolean }) {
  const summary = structureSummary(reads)
  const last = reads[reads.length - 1]
  const helpAsked = reads.reduce((sum, r) => sum + r.decisions.filter(d => d.help > 0).length, 0)
  const rereads = reads.reduce((sum, r) => sum + r.rereads, 0)
  const marked = reads.reduce((sum, r) => sum + r.marked, 0)
  const onClue = reads.reduce((sum, r) => sum + r.onClue, 0)
  const rushed = reads.reduce((sum, r) => sum + (r.rushed ?? 0), 0)
  const fitted = STRUCTURES.reduce((sum, s) => sum + summary[s].good, 0)
  const provenTotal = STRUCTURES.reduce((sum, s) => sum + summary[s].proven, 0)
  // Picks well but cannot point to the sentence: that looks like guessing rather than reading.
  const guessing = fitted >= 3 && provenTotal / fitted < 0.5

  // A simple signal: the structure that goes worst, once there is enough to say something.
  const attention = STRUCTURES.filter(s => summary[s].tried >= 2)
    .map(s => ({ s, ratio: summary[s].good / summary[s].tried }))
    .filter(({ ratio }) => ratio < 0.5)
    .sort((a, b) => a.ratio - b.ratio)[0]

  return (
    <section className="teacher-story">
      <h2>{story.title}</h2>

      <dl className="teacher-tiles">
        <div>
          <dt>Keer gelezen</dt>
          <dd>{reads.length}</dd>
        </div>
        <div>
          <dt>Laatste keer passend en bewezen</dt>
          <dd>
            {last.score} van {last.total}
          </dd>
        </div>
        <div>
          <dt>Geheim einde</dt>
          <dd>{secretEnding ? 'Gevonden' : 'Nog niet'}</dd>
        </div>
        <div>
          <dt>Hulp gevraagd</dt>
          <dd>{helpAsked}×</dd>
        </div>
        <div>
          <dt>Teruggelezen</dt>
          <dd>{rereads}×</dd>
        </div>
        <div>
          <dt>Markeerstift op de aanwijzing</dt>
          <dd>
            {onClue} van {marked} strepen
          </dd>
        </div>
        <div>
          <dt>Bewijs gevonden</dt>
          <dd>
            {provenTotal} van {fitted}
          </dd>
        </div>
        <div>
          <dt>Erg snel doorgeklikt</dt>
          <dd>{rushed}×</dd>
        </div>
      </dl>

      {attention && (
        <p className="teacher-attention">
          Aandachtspunt: <strong>{structureNames[attention.s].toLowerCase()}</strong> ({summary[attention.s].good} van{' '}
          {summary[attention.s].tried} keuzes passend).
        </p>
      )}
      {guessing && (
        <p className="teacher-attention">
          Aandachtspunt: het kind kiest vaak goed, maar vindt dan niet de zin die het bewijst ({provenTotal} van {fitted}).
          Misschien gokt het. Vraag eens: "Hoe weet je dat?"
        </p>
      )}
      {rushed >= 2 && (
        <p className="teacher-attention">
          Aandachtspunt: het kind klikte {rushed}× veel sneller door dan iemand kan lezen.
        </p>
      )}

      <h3>Per tekststructuur, alle leesbeurten samen</h3>
      <table className="teacher-table">
        <thead>
          <tr>
            <th>Tekststructuur</th>
            <th>Passend gekozen</th>
            <th>Ook bewezen</th>
            <th>Met hulp</th>
          </tr>
        </thead>
        <tbody>
          {STRUCTURES.map(structure => {
            const row = summary[structure]
            const percent = row.tried ? Math.round((row.good / row.tried) * 100) : 0
            return (
              <tr key={structure}>
                <td>{structureNames[structure]}</td>
                <td>
                  {row.tried === 0 ? (
                    '–'
                  ) : (
                    <span className="teacher-bar">
                      <span style={{ width: `${percent}%` }} />
                      {row.good} van {row.tried}
                    </span>
                  )}
                </td>
                <td>{row.good === 0 ? '–' : `${row.proven} van ${row.good}`}</td>
                <td>{row.tried === 0 ? '–' : row.help}</td>
              </tr>
            )
          })}
        </tbody>
      </table>

      <h3>Per leesbeurt</h3>
      {[...reads].reverse().map((read, index) => (
        <details key={read.date} className="teacher-read" open={index === 0}>
          <summary>
            {dateFormat.format(new Date(read.date))} · {read.ending} · {read.score} van {read.total} passend en bewezen
            {(read.rushed ?? 0) > 0 && ` · ${read.rushed}× erg snel`}
          </summary>
          <table className="teacher-table">
            <thead>
              <tr>
                <th>Keuze</th>
                <th>Tekststructuur</th>
                <th>Past bij de tekst</th>
                <th>Bewijs gevonden</th>
                <th>Aanwijzing gemarkeerd</th>
                <th>Hulp</th>
                <th>Teruggelezen</th>
                <th>Erg snel</th>
              </tr>
            </thead>
            <tbody>
              {read.decisions.map(decision => (
                <tr key={decision.nodeId}>
                  <td>
                    <strong>{decision.chapter}</strong>
                    <span className="teacher-clue">"{decision.clue}"</span>
                  </td>
                  <td>{structureNames[decision.structure]}</td>
                  <td className={decision.fitsText ? 'is-good' : 'is-miss'}>{decision.fitsText ? 'Ja' : 'Nee'}</td>
                  <td className={decision.evidence === true ? 'is-good' : decision.evidence === false ? 'is-miss' : ''}>
                    {decision.evidence === undefined ? '–' : decision.evidence ? 'Ja' : 'Nee'}
                  </td>
                  <td>{decision.clueMarked ? 'Ja' : 'Nee'}</td>
                  <td>{decision.help === 0 ? '–' : `${decision.help} stap${decision.help > 1 ? 'pen' : ''}`}</td>
                  <td>{decision.rereads === 0 ? '–' : `${decision.rereads}×`}</td>
                  <td className={decision.rushed ? 'is-miss' : ''}>{decision.rushed ? 'Ja' : '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      ))}
    </section>
  )
}

export default TeacherPage
