import { LifeBuoy, Moon, NotebookPen, RotateCcw, Sun, Sunset } from 'lucide-react'
import { activeTraces, timeOfDay, type Mark } from '../../engine/reading'
import type { Illustration, Story } from '../../types/story'
import { IllustrationIcon, Scene } from '../../ui/illustrations'

export function Notebook({ marks }: { marks: Mark[] }) {
  return (
    <div className="notebook">
      <h3>
        <NotebookPen size={18} aria-hidden="true" />
        Jouw speurdersboekje
      </h3>
      {marks.length === 0 ? (
        <p className="notebook-empty">Je hebt in dit stuk niets gemarkeerd.</p>
      ) : (
        <ul>
          {marks.map(mark => (
            <li key={`${mark.nodeId}-${mark.text}`}>
              <span className="notebook-chapter">{mark.chapter}</span>
              {mark.text.replace(/["“”]/g, '')}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function OnTheWay({
  story,
  flags,
  dusk,
  rereads,
  showEmpty = false,
}: {
  story: Story
  flags: Set<string>
  dusk: number
  rereads: number
  /** While reading, the card only appears once something happened, to keep the screen calm. */
  showEmpty?: boolean
}) {
  const traces = activeTraces(story, flags)
  if (!showEmpty && traces.length === 0 && rereads === 0) return null
  const SkyIcon = dusk < 0.55 ? Sun : dusk < 0.8 ? Sunset : Moon
  return (
    <section className="on-the-way" aria-label="Onderweg">
      <h3>Onderweg</h3>
      {story.dusk && (
        <p className="sky-time">
          <SkyIcon size={18} aria-hidden="true" />
          {timeOfDay(dusk)}
        </p>
      )}
      {traces.length === 0 ? (
        <p className="trace-empty">Alles gaat nog goed.</p>
      ) : (
        <ul className="trace-list">
          {traces.map(trace => (
            <li key={trace.flag} className={`trace trace-${trace.tone}`}>
              <IllustrationIcon name={trace.illustration} size={18} />
              {trace.label}
            </li>
          ))}
        </ul>
      )}
      {rereads > 0 && (
        <p className="reread-count">
          <RotateCcw size={16} aria-hidden="true" />
          {rereads === 1 ? '1 keer teruggelezen' : `${rereads} keer teruggelezen`}
        </p>
      )}
    </section>
  )
}

export function ChoiceDots({ made, total }: { made: number; total: number }) {
  return (
    <div className="choice-dots" role="img" aria-label={`Keuze ${made} van ${total}`}>
      {Array.from({ length: total }, (_, index) => (
        <span key={index} className={index < made ? 'is-made' : ''} />
      ))}
    </div>
  )
}

export function ChapterCard({ label, illustration, story }: { label: string; illustration: Illustration; story: Story }) {
  return (
    <div className="chapter-card">
      <span className="chapter-name">{label}</span>
      <Scene name={illustration} color={story.color} size="small" />
    </div>
  )
}

/**
 * Help for a child who is stuck. Each tap gives one more step: first a tip on how to look, then
 * (at the question) the paragraph to read again. It never gives the answer.
 */
export function HelpPanel({
  steps,
  shown,
  onMore,
}: {
  steps: { title: string; body: string; quote?: string }[]
  shown: number
  onMore: () => void
}) {
  const visible = steps.slice(0, shown)
  return (
    <div className="help-panel">
      {visible.map(step => (
        <div key={step.title} className="help-step" role="status">
          <LifeBuoy size={20} aria-hidden="true" />
          <div>
            <strong>{step.title}</strong>
            <p>{step.body}</p>
            {step.quote && <blockquote>{step.quote}</blockquote>}
          </div>
        </div>
      ))}
      {shown < steps.length && (
        <button type="button" className="help-button" onClick={onMore}>
          <LifeBuoy size={18} aria-hidden="true" />
          {shown === 0 ? 'Hulp nodig?' : 'Nog een hint'}
        </button>
      )}
    </div>
  )
}
