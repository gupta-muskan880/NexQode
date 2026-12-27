import { useId } from 'react'

/**
 * Original vector achievement emblems mapped strictly to the 13 real backend
 * badge IDs in backend/utils/badges.js.
 *
 * Distinct shapes by rarity:
 *  - Common    (Hexagon)
 *  - Rare      (Shield)
 *  - Epic      (Octagon)
 *  - Legendary (Crowned Diamond)
 */
export const BADGE_META = Object.freeze({
  first_solve: { rarity: 'Common',    metric: 'solved',    target: 1 },
  easy_5:      { rarity: 'Common',    metric: 'easy',      target: 5 },
  streak_3:    { rarity: 'Common',    metric: 'streak',    target: 3 },
  bookmark_10: { rarity: 'Common',    metric: 'bookmarks', target: 10 },
  easy_20:     { rarity: 'Rare',      metric: 'easy',      target: 20 },
  medium_5:    { rarity: 'Rare',      metric: 'medium',    target: 5 },
  hard_1:      { rarity: 'Rare',      metric: 'hard',      target: 1 },
  streak_7:    { rarity: 'Rare',      metric: 'streak',    target: 7 },
  medium_20:   { rarity: 'Epic',      metric: 'medium',    target: 20 },
  total_50:    { rarity: 'Epic',      metric: 'solved',    target: 50 },
  hard_10:     { rarity: 'Legendary', metric: 'hard',      target: 10 },
  streak_30:   { rarity: 'Legendary', metric: 'streak',    target: 30 },
  total_100:   { rarity: 'Legendary', metric: 'solved',    target: 100 },
})

export const RARITY_STYLES = Object.freeze({
  Common: {
    pill: 'text-emerald-800 bg-emerald-50 border-emerald-200 dark:text-[#31C48D] dark:bg-[#31C48D]/10 dark:border-[#31C48D]/30',
    from: '#31C48D',
    to: '#22D3EE',
  },
  Rare: {
    pill: 'text-cyan-800 bg-cyan-50 border-cyan-200 dark:text-[#22D3EE] dark:bg-[#22D3EE]/10 dark:border-[#22D3EE]/30',
    from: '#22D3EE',
    to: '#38BDF8',
  },
  Epic: {
    pill: 'text-violet-800 bg-violet-50 border-violet-200 dark:text-[#8B7CFF] dark:bg-[#8B7CFF]/12 dark:border-[#8B7CFF]/35',
    from: '#8B7CFF',
    to: '#22D3EE',
  },
  Legendary: {
    pill: 'text-amber-800 bg-amber-50 border-amber-200 dark:text-[#F5B942] dark:bg-[#F5B942]/12 dark:border-[#F5B942]/35',
    from: '#F5B942',
    to: '#8B7CFF',
  },
})

export function computeBadgeProgress(badgeId, stats = {}) {
  const meta = BADGE_META[badgeId]
  if (!meta) return { current: 0, target: 1, pct: 0, rarity: 'Common' }
  const values = {
    solved: Number(stats.solved) || 0,
    easy: Number(stats.easyCount) || 0,
    medium: Number(stats.mediumCount) || 0,
    hard: Number(stats.hardCount) || 0,
    streak: Number(stats.streak) || 0,
    bookmarks: Number(stats.bookmarks) || 0,
  }
  const current = Math.min(meta.target, values[meta.metric] || 0)
  const pct = meta.target > 0 ? Math.round((current / meta.target) * 100) : 0
  return { current, target: meta.target, pct, rarity: meta.rarity }
}

function getInnerMotif(id) {
  switch (id) {
    case 'first_solve':
      return <path d="M26 14L17 25h7l-2 9 9-11h-7l2-9z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    case 'streak_3':
    case 'streak_7':
    case 'streak_30':
      return <path d="M24 13c2.5 4.2 7 6.3 7 12.2A7 7 0 0 1 17 25.2c0-3 1.7-5.4 3.4-7 .1 2.2 1.2 3.2 2.2 3.2-.6-2.9.2-6 1.4-8.4z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    case 'bookmark_10':
      return <path d="M18 14h12v20l-6-4-6 4V14z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    case 'hard_1':
    case 'hard_10':
      return <path d="M15 28l2.5-10 6.5 4.5L30.5 18 33 28H15z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    case 'total_50':
    case 'total_100':
      return (
        <>
          <circle cx="24" cy="24" r="7.5" stroke="currentColor" strokeWidth="2" />
          <path d="M20.5 24l2.4 2.4 4.8-4.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )
    default:
      return <path d="M24 14l2.9 6 6.6.9-4.8 4.6 1.2 6.5L24 28.9 18.1 32l1.2-6.5-4.8-4.6 6.6-.9L24 14z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
  }
}

export default function BadgeArtwork({ id, unlocked = false, size = 56, className = '' }) {
  const gradId = useId()
  const rarity = BADGE_META[id]?.rarity || 'Common'
  const colors = RARITY_STYLES[rarity] || RARITY_STYLES.Common

  const outerShape =
    rarity === 'Legendary' ? (
      <path d="M24 3l17 17-17 25L7 20 24 3z" />
    ) : rarity === 'Epic' ? (
      <path d="M15 4h18l11 11v18L33 44H15L4 33V15L15 4z" />
    ) : rarity === 'Rare' ? (
      <path d="M24 4l16 6v13c0 10.5-7 17.5-16 21C15 40.5 8 33.5 8 23V10l16-6z" />
    ) : (
      <path d="M24 4l17 10v20L24 44 7 34V14L24 4z" />
    )

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`${unlocked ? 'text-white nq-badge-unlocked' : 'text-nq-subtle opacity-60'} ${className}`}
    >
      <defs>
        <linearGradient id={gradId} x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={colors.from} stopOpacity={unlocked ? '0.95' : '0.25'} />
          <stop offset="100%" stopColor={colors.to} stopOpacity={unlocked ? '0.9' : '0.18'} />
        </linearGradient>
      </defs>
      <g
        fill={unlocked ? `url(#${gradId})` : 'none'}
        stroke={unlocked ? `url(#${gradId})` : 'currentColor'}
        strokeWidth="1.75"
        strokeDasharray={unlocked ? undefined : '3 3'}
      >
        {outerShape}
      </g>
      <g opacity={unlocked ? 0.95 : 0.65}>{getInnerMotif(id)}</g>
    </svg>
  )
}
