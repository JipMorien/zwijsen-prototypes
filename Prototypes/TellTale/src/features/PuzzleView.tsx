import { Check, GripVertical, Puzzle as PuzzleIcon, Sparkles, Undo2 } from 'lucide-react'
import { useRef, useState, type PointerEvent } from 'react'
import { shuffledOrder } from '../engine/puzzle'
import type { Puzzle } from '../types/story'
import './puzzle-view.css'

type PuzzleViewProps = {
  puzzle: Puzzle
  render: (text: string) => string
  onSolved: () => void
}

/**
 * A text-structure puzzle inside the story. There is no score: the child tries until it fits.
 * After a try, the parts that are right stay (green) and the others go back, with a hint.
 */
function PuzzleView({ puzzle, render, onSolved }: PuzzleViewProps) {
  return (
    <section className="puzzle" aria-labelledby="puzzle-prompt">
      <h2 id="puzzle-prompt">
        <PuzzleIcon size={20} aria-hidden="true" />
        {render(puzzle.prompt)}
      </h2>
      {puzzle.type === 'order' ? (
        <OrderPuzzle items={puzzle.items.map(render)} onSolved={onSolved} />
      ) : (
        <MatchPuzzle pairs={puzzle.pairs.map(pair => ({ left: render(pair.left), right: render(pair.right) }))} onSolved={onSolved} />
      )}
    </section>
  )
}

function Feedback({ solved, tried }: { solved: boolean; tried: boolean }) {
  if (solved) {
    return (
      <p className="puzzle-feedback is-solved" role="status">
        <Sparkles size={18} aria-hidden="true" />
        Ja, zo zit het!
      </p>
    )
  }
  if (!tried) return null
  return (
    <p className="puzzle-feedback" role="status">
      Bijna! De groene staan al goed. Denk nog eens na over de andere.
    </p>
  )
}

/** tijdvolgorde: tap the events in the order they happened. Item i belongs in place i. */
function OrderPuzzle({ items, onSolved }: { items: string[]; onSolved: () => void }) {
  const [shuffle] = useState(() => shuffledOrder(items.length))
  const [slots, setSlots] = useState<(number | null)[]>(() => items.map(() => null))
  const [locked, setLocked] = useState<boolean[]>(() => items.map(() => false))
  const [tried, setTried] = useState(false)
  const solved = locked.every(Boolean)

  const place = (item: number) => {
    setSlots(previous => {
      const free = previous.indexOf(null)
      return free === -1 || previous.includes(item) ? previous : previous.map((slot, index) => (index === free ? item : slot))
    })
  }

  const remove = (place: number) => {
    if (locked[place]) return
    setSlots(previous => previous.map((slot, index) => (index === place ? null : slot)))
  }

  const check = () => {
    const right = slots.map((item, place) => item === place)
    setLocked(right)
    setSlots(slots.map((item, place) => (right[place] ? item : null)))
    setTried(true)
    if (right.every(Boolean)) onSolved()
  }

  return (
    <>
      <ol className="order-slots">
        {slots.map((item, place) => (
          <li key={place} className={locked[place] ? 'is-locked' : item === null ? 'is-empty' : ''}>
            <span className="slot-number">{locked[place] ? <Check size={16} strokeWidth={3} /> : place + 1}</span>
            {item === null ? (
              <span className="slot-empty">…</span>
            ) : (
              <button type="button" onClick={() => remove(place)} disabled={locked[place]}>
                {items[item]}
                {!locked[place] && <Undo2 size={16} aria-label="Terugzetten" />}
              </button>
            )}
          </li>
        ))}
      </ol>

      {!solved && (
        <div className="order-pool">
          {shuffle
            .filter(item => !slots.includes(item))
            .map(item => (
              <button type="button" key={item} className="puzzle-chip" onClick={() => place(item)}>
                {items[item]}
              </button>
            ))}
        </div>
      )}

      <Feedback solved={solved} tried={tried} />
      {!solved && (
        <button type="button" className="button-primary" disabled={slots.includes(null)} onClick={check}>
          Is dit de goede volgorde?
        </button>
      )}
    </>
  )
}

/**
 * oorzaak-gevolg: drag every meaning to the trace it belongs to. Each meaning is on screen once,
 * so the child reads four clues and four answers instead of every answer again per row.
 * Dragging works with mouse and touch; tapping a meaning and then a place works too (and with the keyboard).
 */
function MatchPuzzle({ pairs, onSolved }: { pairs: { left: string; right: string }[]; onSolved: () => void }) {
  const [shuffle] = useState(() => shuffledOrder(pairs.length))
  const [placed, setPlaced] = useState<(number | null)[]>(() => pairs.map(() => null))
  const [locked, setLocked] = useState<boolean[]>(() => pairs.map(() => false))
  const [selected, setSelected] = useState<number | null>(null)
  const [drag, setDrag] = useState<Drag | null>(null)
  /** The click that follows a drag must not also select the meaning. */
  const justDragged = useRef(false)
  const [tried, setTried] = useState(false)
  const solved = locked.every(Boolean)

  /** Puts a meaning on a trace. A meaning that was somewhere else moves; what was on the trace goes back. */
  const place = (row: number, answer: number) => {
    if (locked[row]) return
    setPlaced(previous => previous.map((value, index) => (index === row ? answer : value === answer && !locked[index] ? null : value)))
    setSelected(null)
  }

  const takeBack = (answer: number) => {
    setPlaced(previous => previous.map((value, index) => (value === answer && !locked[index] ? null : value)))
  }

  const check = () => {
    const right = placed.map((answer, row) => answer === row)
    setLocked(right)
    setPlaced(placed.map((answer, row) => (right[row] ? answer : null)))
    setTried(true)
    setSelected(null)
    if (right.every(Boolean)) onSolved()
  }

  const startDrag = (event: PointerEvent<HTMLButtonElement>, answer: number) => {
    if (event.button !== 0) return
    justDragged.current = false
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // No active pointer (a synthetic event): dragging still works without capture.
    }
    setDrag({ answer, startX: event.clientX, startY: event.clientY, x: event.clientX, y: event.clientY, moved: false })
  }

  const moveDrag = (event: PointerEvent<HTMLButtonElement>) => {
    setDrag(current => {
      if (!current) return current
      const moved = current.moved || Math.hypot(event.clientX - current.startX, event.clientY - current.startY) > 6
      return { ...current, x: event.clientX, y: event.clientY, moved }
    })
  }

  const endDrag = (event: PointerEvent<HTMLButtonElement>) => {
    const current = drag
    setDrag(null)
    if (!current?.moved) return // a tap: the click handler selects the meaning
    justDragged.current = true
    const target = document
      .elementsFromPoint(event.clientX, event.clientY)
      .find(element => element instanceof HTMLElement && (element.dataset.slot !== undefined || element.dataset.pool !== undefined))
    if (!(target instanceof HTMLElement)) return
    if (target.dataset.slot !== undefined) place(Number(target.dataset.slot), current.answer)
    else takeBack(current.answer)
  }

  const chip = (answer: number) => {
    const dragging = drag?.answer === answer && drag.moved
    return (
      <button
        type="button"
        key={answer}
        className={`puzzle-chip drag-chip ${selected === answer ? 'is-picked' : ''} ${dragging ? 'is-dragging' : ''}`}
        aria-pressed={selected === answer}
        style={dragging ? { transform: `translate(${drag.x - drag.startX}px, ${drag.y - drag.startY}px)` } : undefined}
        onPointerDown={event => startDrag(event, answer)}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={() => setDrag(null)}
        onClick={() => {
          if (justDragged.current) {
            justDragged.current = false
            return
          }
          setSelected(current => (current === answer ? null : answer))
        }}
      >
        <GripVertical size={16} aria-hidden="true" />
        {pairs[answer].right}
      </button>
    )
  }

  return (
    <>
      {!solved && (
        <div className="drag-pool" data-pool="" aria-label="Betekenissen">
          {shuffle.filter(answer => !placed.includes(answer)).map(chip)}
          {placed.every(answer => answer !== null) && <span className="drag-pool-empty">Alles ligt op zijn plek.</span>}
        </div>
      )}

      <ul className="match-rows">
        {pairs.map((pair, row) => {
          const answer = placed[row]
          return (
            <li key={row} className={`match-row ${locked[row] ? 'is-locked' : ''}`}>
              <p className="match-left">
                {locked[row] && <Check size={16} strokeWidth={3} aria-hidden="true" />}
                {pair.left}
              </p>
              {locked[row] ? (
                <p className="match-answer">{pair.right}</p>
              ) : answer === null ? (
                <button
                  type="button"
                  className={`drop-slot ${selected !== null ? 'is-ready' : ''}`}
                  data-slot={row}
                  aria-label={`Leg hier de betekenis bij: ${pair.left}`}
                  onClick={() => selected !== null && place(row, selected)}
                >
                  {selected !== null ? 'Tik om hier te leggen' : 'Sleep hierheen'}
                </button>
              ) : (
                <div className="drop-slot is-filled" data-slot={row}>
                  {chip(answer)}
                </div>
              )}
            </li>
          )
        })}
      </ul>

      <Feedback solved={solved} tried={tried} />
      {!solved && (
        <button type="button" className="button-primary" disabled={placed.includes(null)} onClick={check}>
          Klopt dit?
        </button>
      )}
    </>
  )
}

type Drag = { answer: number; startX: number; startY: number; x: number; y: number; moved: boolean }

export default PuzzleView
