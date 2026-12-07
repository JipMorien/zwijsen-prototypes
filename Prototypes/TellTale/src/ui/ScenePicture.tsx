import type { Illustration, StoryColor } from '../types/story'
import { IllustrationIcon } from './illustrations'

/*
 * The picture next to the story text: a small landscape that fits the place (forest, water or open
 * field) with the scene's own drawing in the middle. The sky follows the time of day in the story.
 * A placeholder until real artwork is available.
 */
type Landscape = 'forest' | 'water' | 'open'

const landscapes: Partial<Record<Illustration, Landscape>> = {
  stream: 'water',
  swamp: 'water',
  bridge: 'water',
  stones: 'water',
  wetShoe: 'water',
  mill: 'open',
  slope: 'open',
  flowers: 'open',
  detour: 'open',
  home: 'open',
}

/** Mixes two hex colours; t = 0 gives a, t = 1 gives b. */
function mix(a: string, b: string, t: number): string {
  const channel = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16)
  const value = [0, 1, 2].map(i => Math.round(channel(a, i) + (channel(b, i) - channel(a, i)) * t))
  return `#${value.map(v => v.toString(16).padStart(2, '0')).join('')}`
}

function skyColors(dusk: number): [string, string] {
  if (dusk < 0.5) return [mix('#9fd3ef', '#f0b48f', dusk / 0.5), mix('#e6f3fa', '#f8dcc2', dusk / 0.5)]
  const t = Math.min(1, (dusk - 0.5) / 0.5)
  return [mix('#f0b48f', '#2c2858', t), mix('#f8dcc2', '#6a5a8f', t)]
}

const iconColors: Record<StoryColor, string> = {
  red: '#b3181f',
  green: '#0f7e59',
  blue: '#1478a9',
  purple: '#43308f',
}

function Tree({ x, y, scale = 1, round = false }: { x: number; y: number; scale?: number; round?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <rect x="-3" y="-4" width="6" height="16" rx="2" fill="#7a5130" />
      {round ? (
        <circle cx="0" cy="-16" r="15" fill="#3f9a5c" />
      ) : (
        <path d="M0 -40 L16 -2 L-16 -2 Z" fill="#2f7d4f" />
      )}
    </g>
  )
}

export function ScenePicture({
  name,
  color,
  dusk = 0,
  className = '',
}: {
  name: Illustration
  color: StoryColor
  dusk?: number
  className?: string
}) {
  const landscape = landscapes[name] ?? 'forest'
  const [skyTop, skyBottom] = skyColors(dusk)
  const night = dusk >= 0.8
  const sunY = 34 + dusk * 60
  const shade = dusk >= 0.5 ? Math.min(0.45, (dusk - 0.5) * 0.9) : 0
  const gradient = `sky-${name}`

  return (
    <div className={`scene-picture ${className}`} aria-hidden="true">
      <svg viewBox="0 0 200 220" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={skyTop} />
            <stop offset="1" stopColor={skyBottom} />
          </linearGradient>
        </defs>
        <rect width="200" height="220" fill={`url(#${gradient})`} />
        {night ? (
          <>
            <circle cx="152" cy="40" r="14" fill="#f6f1d0" />
            <circle cx="158" cy="35" r="12" fill={skyTop} />
            {[
              [30, 30],
              [60, 18],
              [110, 26],
              [180, 70],
            ].map(([x, y]) => (
              <circle key={x} cx={x} cy={y} r="1.6" fill="#f6f1d0" />
            ))}
          </>
        ) : (
          <circle cx="150" cy={sunY} r="16" fill={dusk > 0.4 ? '#f59e5b' : '#ffd84a'} />
        )}

        <path d="M0 150 Q40 112 90 132 Q140 100 200 128 L200 220 L0 220 Z" fill="#9cc98a" />
        <path d="M0 170 Q60 146 120 162 Q160 152 200 160 L200 220 L0 220 Z" fill="#6fb36b" />

        {landscape === 'water' && (
          <>
            <path d="M0 178 Q50 168 100 180 Q150 192 200 178 L200 220 L0 220 Z" fill="#6cbde6" />
            <path d="M20 196 q10 -4 20 0 M110 204 q10 -4 20 0 M150 190 q8 -3 16 0" stroke="#d6ecf8" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <Tree x={22} y={170} scale={0.8} />
            <Tree x={182} y={166} scale={0.9} round />
          </>
        )}
        {landscape === 'open' && (
          <>
            <Tree x={26} y={166} scale={0.9} round />
            <Tree x={180} y={160} scale={0.7} />
            {[50, 70, 140, 160].map(x => (
              <circle key={x} cx={x} cy={196 + (x % 3) * 4} r="3" fill={x % 20 ? '#f6c2d6' : '#ffd84a'} />
            ))}
          </>
        )}
        {landscape === 'forest' && (
          <>
            <Tree x={18} y={168} scale={1.1} />
            <Tree x={44} y={176} scale={0.8} round />
            <Tree x={160} y={172} scale={0.9} round />
            <Tree x={186} y={170} scale={1.2} />
            <Tree x={100} y={128} scale={0.5} />
            <Tree x={124} y={132} scale={0.45} />
          </>
        )}
        {shade > 0 && <rect width="200" height="220" fill="#1c1840" opacity={shade} />}
      </svg>
      <span className="scene-picture-focus" style={{ color: iconColors[color] }}>
        <IllustrationIcon name={name} size={58} />
      </span>
    </div>
  )
}
