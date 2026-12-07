import type { ReactNode } from 'react'
import type { WordPicture } from '../types/story'

/*
 * Small pictures for concrete words in the word help, so a child sees what a word means.
 * Simple flat drawings, placeholders until real artwork is available.
 */
const pictures: Record<WordPicture, ReactNode> = {
  meel: (
    <>
      <ellipse cx="48" cy="84" rx="34" ry="5" fill="#e7dfd1" />
      <path d="M26 36 Q22 60 26 80 Q48 88 70 80 Q74 60 70 36 Z" fill="#f3ead8" stroke="#c9b48a" strokeWidth="2.5" />
      <path d="M28 36 Q48 28 68 36 Q58 30 48 31 Q38 30 28 36 Z" fill="#fffdf7" stroke="#c9b48a" strokeWidth="2.5" />
      <path d="M36 30 Q48 22 60 30" fill="none" stroke="#b07d00" strokeWidth="3" strokeLinecap="round" />
      <text x="48" y="64" textAnchor="middle" fontSize="13" fontWeight="700" fill="#b07d00" fontFamily="Lexend, sans-serif">MEEL</text>
      <g stroke="#d9a520" strokeWidth="2.5" strokeLinecap="round" fill="#e8bd3f">
        <path d="M84 84 L80 40" fill="none" />
        <ellipse cx="80" cy="44" rx="3" ry="5" />
        <ellipse cx="76" cy="52" rx="3" ry="5" transform="rotate(-30 76 52)" />
        <ellipse cx="85" cy="52" rx="3" ry="5" transform="rotate(30 85 52)" />
      </g>
    </>
  ),
  varens: (
    <>
      <path d="M48 88 Q46 50 70 14" fill="none" stroke="#2f7d4f" strokeWidth="3" strokeLinecap="round" />
      {[0, 1, 2, 3, 4, 5, 6].map(i => {
        const t = i / 7
        const x = 47 + t * 20
        const y = 80 - t * 62
        const size = 20 - i * 2
        return (
          <g key={i} fill="#3fa266">
            <ellipse cx={x - size / 2} cy={y + 2} rx={size / 2} ry="4" transform={`rotate(-20 ${x - size / 2} ${y + 2})`} />
            <ellipse cx={x + size / 2} cy={y - 2} rx={size / 2} ry="4" transform={`rotate(-40 ${x + size / 2} ${y - 2})`} />
          </g>
        )
      })}
    </>
  ),
  stapstenen: (
    <>
      <rect x="4" y="34" width="88" height="44" rx="10" fill="#9fd3ef" />
      <path d="M10 46 q8 -4 16 0 M60 66 q8 -4 16 0 M40 44 q6 -3 12 0" stroke="#e6f3fa" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      {[
        [18, 66],
        [38, 56],
        [58, 64],
        [78, 52],
      ].map(([x, y]) => (
        <g key={x}>
          <ellipse cx={x} cy={y + 3} rx="10" ry="5" fill="#5f6b78" />
          <ellipse cx={x} cy={y} rx="10" ry="5" fill="#a3adb8" />
        </g>
      ))}
    </>
  ),
  moeras: (
    <>
      <rect x="4" y="48" width="88" height="36" rx="10" fill="#7a6a3f" />
      <ellipse cx="34" cy="62" rx="20" ry="6" fill="#5c8f7a" />
      <ellipse cx="66" cy="72" rx="16" ry="5" fill="#5c8f7a" />
      <circle cx="30" cy="61" r="2" fill="#a9d1c2" />
      <circle cx="68" cy="71" r="1.6" fill="#a9d1c2" />
      {[14, 22, 76, 84].map((x, i) => (
        <g key={x}>
          <path d={`M${x} 64 L${x + (i % 2 ? 2 : -2)} ${28 + (i % 2) * 8}`} stroke="#4f7d3a" strokeWidth="2.5" strokeLinecap="round" />
          <rect x={x - 3 + (i % 2 ? 2 : -2)} y={26 + (i % 2) * 8} width="6" height="14" rx="3" fill="#7b4a2a" />
        </g>
      ))}
    </>
  ),
  leuning: (
    <>
      <rect x="4" y="66" width="88" height="14" rx="3" fill="#9fd3ef" />
      <rect x="6" y="56" width="84" height="10" rx="2" fill="#a0703f" />
      {[12, 34, 56, 78].map(x => (
        <rect key={x} x={x} y="28" width="6" height="30" rx="2" fill="#8a5a2e" />
      ))}
      <rect x="6" y="24" width="84" height="8" rx="4" fill="#c18a4f" stroke="#8a5a2e" strokeWidth="2" />
    </>
  ),
  mos: (
    <>
      <path d="M10 80 Q8 50 30 40 Q50 30 70 40 Q90 50 86 80 Z" fill="#9aa4ae" stroke="#6b7580" strokeWidth="2.5" />
      <path
        d="M16 58 q4 -10 10 -6 q4 -10 12 -6 q6 -9 13 -4 q7 -8 13 -2 q8 -4 12 6 q-8 4 -14 2 q-10 6 -18 2 q-10 6 -17 1 q-7 5 -11 7 Z"
        fill="#4f9a3c"
      />
      {[26, 40, 54, 66].map(x => (
        <circle key={x} cx={x} cy="50" r="2" fill="#7cc35f" />
      ))}
    </>
  ),
  braamstruik: (
    <>
      <path d="M12 82 Q4 56 22 46 Q24 24 46 26 Q62 14 76 32 Q94 40 86 62 Q90 80 78 84 Z" fill="#3f8f4e" />
      <path d="M22 70 l-4 -3 M60 40 l3 -4 M78 64 l4 -2 M36 34 l-2 -4" stroke="#1f5a2c" strokeWidth="2.5" strokeLinecap="round" />
      {[
        [34, 52],
        [58, 58],
        [70, 44],
        [46, 70],
      ].map(([x, y]) => (
        <g key={`${x}-${y}`} fill="#3b2459">
          <circle cx={x} cy={y} r="3.4" />
          <circle cx={x + 4} cy={y + 1} r="3.4" />
          <circle cx={x + 2} cy={y + 4.5} r="3.4" />
          <circle cx={x - 2} cy={y + 4} r="3.4" />
        </g>
      ))}
    </>
  ),
  doornen: (
    <>
      <path d="M20 86 Q40 50 78 14" fill="none" stroke="#5a7d3a" strokeWidth="6" strokeLinecap="round" />
      {[
        [32, 64, -1],
        [42, 50, 1],
        [54, 38, -1],
        [66, 26, 1],
      ].map(([x, y, side]) => (
        <path key={x} d={`M${x - 3} ${y} L${x + side * 9} ${y + side * 9 - 4} L${x + 4} ${y + 3} Z`} fill="#3e5a26" />
      ))}
      <path d="M48 46 q14 -6 22 4 q-12 6 -22 -4 Z" fill="#6fae4a" />
    </>
  ),
  onweer: (
    <>
      <path d="M22 50 Q10 50 12 38 Q14 28 26 30 Q30 14 48 16 Q64 16 68 30 Q84 28 84 42 Q84 52 72 52 Z" fill="#5d6675" />
      <path d="M50 50 L38 70 L48 70 L42 88 L62 62 L52 62 L58 50 Z" fill="#ffd84a" stroke="#d9a520" strokeWidth="2" strokeLinejoin="round" />
      <path d="M24 60 l-3 8 M30 66 l-3 8 M72 60 l-3 8 M78 66 l-3 8" stroke="#7fb6d9" strokeWidth="2.5" strokeLinecap="round" />
    </>
  ),
}

export function WordPictureImage({ name, label }: { name: WordPicture; label: string }) {
  return (
    <svg className="word-picture" viewBox="0 0 96 96" role="img" aria-label={label}>
      {pictures[name]}
    </svg>
  )
}
