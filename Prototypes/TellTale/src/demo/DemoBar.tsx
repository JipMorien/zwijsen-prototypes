import { Presentation, X } from 'lucide-react'
import { useState } from 'react'
import { emitPagiEvent } from '../pagi/bus'
import type { Story } from '../types/story'
import { chapterStarts, leaveDemo, newChild, useDemo } from './demoMode'
import './demo-bar.css'

/** The presenter's panel, bottom left (Pagi lives bottom right). Folds away into a small pill. */
export function DemoBar({ stories, onJump }: { stories: Story[]; onJump: (storyId: string, nodeId: string) => void }) {
  const [open, setOpen] = useState(false)
  const { hints, setHints } = useDemo()

  if (!open) {
    return (
      <button type="button" className="demo-pill" onClick={() => setOpen(true)} title="Demo-paneel openen">
        <Presentation size={16} aria-hidden="true" />
        Demo
      </button>
    )
  }

  return (
    <aside className="demo-bar" aria-label="Demo-paneel">
      <div className="demo-bar-head">
        <strong>Demo</strong>
        <button type="button" className="demo-close" onClick={() => setOpen(false)} aria-label="Demo-paneel inklappen">
          <X size={16} />
        </button>
      </div>

      <div className="demo-group">
        <span className="demo-label">Begin</span>
        <button type="button" onClick={newChild} title="Wist voortgang, naam en Pagi">
          Nieuw kind
        </button>
      </div>

      {stories.map(story => (
        <div className="demo-group" key={story.id}>
          <span className="demo-label">Spring naar</span>
          <div className="demo-row">
            {chapterStarts(story).map(({ chapter, nodeId }) => (
              <button
                type="button"
                key={nodeId}
                title={`${story.title}: ${chapter}`}
                onClick={() => onJump(story.id, nodeId)}
              >
                {chapter.replace('Hoofdstuk ', 'H')}
              </button>
            ))}
          </div>
        </div>
      ))}

      <div className="demo-group">
        <span className="demo-label">Pagi</span>
        <div className="demo-row">
          <button type="button" onClick={() => emitPagiEvent('demo_day')} title="Pagi krijgt honger en wordt moe; na een paar dagen slaapt hij">
            +1 schooldag
          </button>
          <button type="button" onClick={() => emitPagiEvent('demo_reset')}>
            Opnieuw
          </button>
        </div>
      </div>

      <label className="demo-check">
        <input type="checkbox" checked={hints} onChange={event => setHints(event.target.checked)} />
        Toon het goede antwoord
      </label>

      <button type="button" className="demo-leave" onClick={leaveDemo}>
        Demo-modus uit
      </button>
    </aside>
  )
}
