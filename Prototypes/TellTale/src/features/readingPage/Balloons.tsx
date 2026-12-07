import { STRUCTURES, type Skills } from '../../engine/readLog'
import type { TextStructure } from '../../types/story'

/**
 * The child's reading skills as balloons, one per text structure, in the spirit of the balloons in
 * the Estafette leestrainer. A balloon grows every time the child reads a choice of that kind well.
 * Balloons never shrink: they show what the child can do, not what went wrong.
 */
const balloons: Record<TextStructure, { name: string; can: string; color: string }> = {
  'oorzaak-gevolg': { name: 'Waarom', can: 'Je snapt waardoor iets gebeurt.', color: '#e0474f' },
  tijdvolgorde: { name: 'Volgorde', can: 'Je weet wat eerst komt en wat daarna.', color: '#1b95d0' },
  vergelijken: { name: 'Verschil', can: 'Je ziet wat hetzelfde is en wat anders.', color: '#18a374' },
  'probleem-oplossing': { name: 'Oplossen', can: 'Je vindt wat een probleem oplost.', color: '#7a5ccc' },
}

/** Size of a balloon: small and empty at first, full grown after six good reads of that kind. */
function balloonScale(count: number): number {
  return 0.55 + Math.min(count, 6) * 0.075
}

function Balloon({ color, count }: { color: string; count: number }) {
  const scale = balloonScale(count)
  const empty = count === 0
  return (
    <svg className="balloon" viewBox="0 0 80 120" aria-hidden="true">
      <path d="M40 92 Q34 104 42 112 Q48 118 40 120" fill="none" stroke="#9aa4ae" strokeWidth="1.5" />
      <g transform={`translate(40 92) scale(${scale}) translate(-40 -92)`}>
        <ellipse
          cx="40"
          cy="50"
          rx="30"
          ry="38"
          fill={empty ? 'white' : color}
          stroke={color}
          strokeWidth={empty ? 3 : 0}
          strokeDasharray={empty ? '6 5' : undefined}
        />
        {!empty && <ellipse cx="29" cy="34" rx="7" ry="11" fill="white" opacity="0.35" transform="rotate(-20 29 34)" />}
        <path d="M35 88 L45 88 L40 93 Z" fill={empty ? color : color} />
      </g>
    </svg>
  )
}

export function Balloons({ skills, gains }: { skills: Skills; gains: Skills }) {
  return (
    <ul className="balloons">
      {STRUCTURES.map(structure => {
        const info = balloons[structure]
        const count = skills[structure] ?? 0
        const grew = (gains[structure] ?? 0) > 0
        return (
          <li key={structure} className={grew ? 'has-grown' : ''}>
            <Balloon color={info.color} count={count} />
            <strong>{info.name}</strong>
            {grew && <span className="balloon-grew">Gegroeid!</span>}
            <span className="balloon-can">{count === 0 ? 'Deze ballon wacht nog op je.' : info.can}</span>
          </li>
        )
      })}
    </ul>
  )
}
