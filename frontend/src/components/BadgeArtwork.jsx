import { useId } from 'react'

/**
 * Original vector achievement emblems mapped strictly to NexQode's 24 real
 * backend achievements (backend/services/achievementService.js) plus legacy IDs
 * for backward compatibility with older earned records.
 */
export const BADGE_META = Object.freeze({
  // Getting Started
  first_quest:          { rarity: 'Common',    metric: 'solved',            target: 1,   category: 'Getting Started' },
  problem_explorer:     { rarity: 'Common',    metric: 'solved',            target: 10,  category: 'Getting Started' },
  rising_coder:         { rarity: 'Rare',      metric: 'solved',            target: 25,  category: 'Getting Started' },
  problem_solver:       { rarity: 'Epic',      metric: 'solved',            target: 50,  category: 'Getting Started' },
  century_coder:        { rarity: 'Legendary', metric: 'solved',            target: 100, category: 'Getting Started' },
  // Consistency
  on_a_roll:            { rarity: 'Common',    metric: 'streak',            target: 3,   category: 'Consistency' },
  week_warrior:         { rarity: 'Rare',      metric: 'streak',            target: 7,   category: 'Consistency' },
  monthly_master:       { rarity: 'Legendary', metric: 'streak',            target: 30,  category: 'Consistency' },
  comeback_coder:       { rarity: 'Rare',      metric: 'comeback',          target: 1,   category: 'Consistency' },
  // DSA Specialization
  array_explorer:       { rarity: 'Common',    metric: 'topic_array',       target: 10,  category: 'DSA Specialization' },
  string_specialist:    { rarity: 'Common',    metric: 'topic_string',      target: 10,  category: 'DSA Specialization' },
  graph_explorer:       { rarity: 'Rare',      metric: 'topic_graph',       target: 10,  category: 'DSA Specialization' },
  dp_strategist:        { rarity: 'Epic',      metric: 'topic_dp',          target: 10,  category: 'DSA Specialization' },
  tree_master:          { rarity: 'Epic',      metric: 'topic_tree',        target: 10,  category: 'DSA Specialization' },
  sql_explorer:         { rarity: 'Rare',      metric: 'sql_solved',        target: 10,  category: 'DSA Specialization' },
  // AI & Learning
  wisdom_seeker:        { rarity: 'Common',    metric: 'ai_sessions',       target: 1,   category: 'AI & Learning' },
  ai_apprentice:        { rarity: 'Rare',      metric: 'ai_sessions',       target: 5,   category: 'AI & Learning' },
  no_hint_needed:       { rarity: 'Rare',      metric: 'no_hint_solved',    target: 5,   category: 'AI & Learning' },
  mistake_master:       { rarity: 'Epic',      metric: 'revisions_done',    target: 5,   category: 'AI & Learning' },
  interview_ready:      { rarity: 'Epic',      metric: 'interviews_done',   target: 5,   category: 'AI & Learning' },
  // Coding Performance
  debug_master:         { rarity: 'Rare',      metric: 'debugged_problems', target: 5,   category: 'Coding Performance' },
  speed_runner:         { rarity: 'Rare',      metric: 'speed_solves',      target: 1,   category: 'Coding Performance' },
  perfect_submission:   { rarity: 'Common',    metric: 'perfect_solves',    target: 1,   category: 'Coding Performance' },
  multi_language_coder: { rarity: 'Epic',      metric: 'languages_used',    target: 3,   category: 'Coding Performance' },
})

export const LEGACY_BADGE_ALIASES = Object.freeze({
  first_solve: 'first_quest',
  easy_5: 'problem_explorer',
  easy_20: 'rising_coder',
  medium_5: 'array_explorer',
  medium_20: 'dp_strategist',
  hard_1: 'speed_runner',
  hard_10: 'century_coder',
  streak_3: 'on_a_roll',
  streak_7: 'week_warrior',
  streak_30: 'monthly_master',
  bookmark_10: 'wisdom_seeker',
  total_50: 'problem_solver',
  total_100: 'century_coder',
})

export const RARITY_STYLES = Object.freeze({
  Common: {
    pill: 'text-emerald-800 bg-emerald-50 border-emerald-200 dark:text-[#31C48D] dark:bg-[#31C48D]/10 dark:border-[#31C48D]/30',
    glow: 'shadow-[0_0_24px_-8px_rgba(49,196,141,0.55)]',
    from: '#31C48D',
    to: '#22D3EE',
  },
  Rare: {
    pill: 'text-cyan-800 bg-cyan-50 border-cyan-200 dark:text-[#22D3EE] dark:bg-[#22D3EE]/10 dark:border-[#22D3EE]/35',
    glow: 'shadow-[0_0_28px_-8px_rgba(34,211,238,0.6)]',
    from: '#22D3EE',
    to: '#8B7CFF',
  },
  Epic: {
    pill: 'text-violet-800 bg-violet-50 border-violet-200 dark:text-[#8B7CFF] dark:bg-[#8B7CFF]/12 dark:border-[#8B7CFF]/40',
    glow: 'shadow-[0_0_30px_-8px_rgba(139,124,255,0.65)]',
    from: '#8B7CFF',
    to: '#22D3EE',
  },
  Legendary: {
    pill: 'text-amber-800 bg-amber-50 border-amber-200 dark:text-[#F5B942] dark:bg-[#F5B942]/12 dark:border-[#F5B942]/40',
    glow: 'shadow-[0_0_32px_-8px_rgba(245,185,66,0.65)]',
    from: '#F5B942',
    to: '#8B7CFF',
  },
})

export function computeBadgeProgress(badgeId, stats = {}) {
  const canonical = LEGACY_BADGE_ALIASES[badgeId] || badgeId
  const meta = BADGE_META[canonical]
  if (!meta) return { current: 0, target: 1, pct: 0, rarity: 'Common' }
  const values = {
    solved: Number(stats.solved) || 0,
    streak: Number(stats.streak) || 0,
    comeback: stats.comebackEarned ? 1 : 0,
  }
  const current = Math.min(meta.target, values[meta.metric] || 0)
  const pct = meta.target > 0 ? Math.round((current / meta.target) * 100) : 0
  return { current, target: meta.target, pct, rarity: meta.rarity }
}

function getInnerMotif(canonicalId) {
  switch (canonicalId) {
    case 'first_quest':
    case 'speed_runner':
      return <path d="M26 13L17 25h7l-2 10 9-12h-7l2-10z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    case 'problem_explorer':
      return (
        <>
          <circle cx="24" cy="24" r="8" stroke="currentColor" strokeWidth="2" />
          <path d="M28.5 19.5l-3.2 7.2-7.2 3.2 3.2-7.2 7.2-3.2z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        </>
      )
    case 'rising_coder':
      return <path d="M15 30l6-6 4 4 8-10M28 18h5v5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    case 'problem_solver':
      return (
        <>
          <path d="M17 19l-5 5 5 5M31 19l5 5-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M26 16l-4 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </>
      )
    case 'century_coder':
      return (
        <>
          <path d="M15 29l2.5-10 6.5 4.5L30.5 19 33 29H15z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="24" cy="14" r="2" fill="currentColor" />
        </>
      )
    case 'on_a_roll':
    case 'week_warrior':
    case 'monthly_master':
      return <path d="M24 12c2.8 4.4 7.5 6.8 7.5 12.8a7.5 7.5 0 0 1-15 0c0-3.2 1.8-5.7 3.6-7.4.1 2.4 1.3 3.4 2.4 3.4-.7-3.1.2-6.3 1.5-8.8z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    case 'comeback_coder':
      return <path d="M15 24a9 9 0 1 1 2.6 6.4M15 24v-5m0 5h5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    case 'array_explorer':
      return (
        <>
          <rect x="14" y="19" width="5.5" height="10" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
          <rect x="21.2" y="16" width="5.5" height="16" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
          <rect x="28.5" y="21" width="5.5" height="8" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
        </>
      )
    case 'string_specialist':
      return <path d="M14 25c3-6 7 6 10 0s7 6 10 0M16 17h4m8 14h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    case 'graph_explorer':
      return (
        <>
          <circle cx="16" cy="18" r="3" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="32" cy="18" r="3" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="24" cy="31" r="3" stroke="currentColor" strokeWidth="1.8" />
          <path d="M18.8 19.6l3.6 9m10.8-9l-3.6 9M19 18h10" stroke="currentColor" strokeWidth="1.6" />
        </>
      )
    case 'dp_strategist':
      return (
        <>
          <rect x="15" y="15" width="18" height="18" rx="3" stroke="currentColor" strokeWidth="1.8" />
          <path d="M24 15v18M15 24h18" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="19.5" cy="19.5" r="1.5" fill="currentColor" />
          <circle cx="28.5" cy="28.5" r="1.5" fill="currentColor" />
        </>
      )
    case 'tree_master':
      return (
        <>
          <circle cx="24" cy="15" r="3" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="16" cy="30" r="3" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="32" cy="30" r="3" stroke="currentColor" strokeWidth="1.8" />
          <path d="M22.2 17.6L17.6 27.3M25.8 17.6l4.6 9.7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </>
      )
    case 'sql_explorer':
      return (
        <>
          <ellipse cx="24" cy="16" rx="9" ry="3.5" stroke="currentColor" strokeWidth="1.8" />
          <path d="M15 16v15c0 1.9 4 3.5 9 3.5s9-1.6 9-3.5V16M15 23.5c0 1.9 4 3.5 9 3.5s9-1.6 9-3.5" stroke="currentColor" strokeWidth="1.8" />
        </>
      )
    case 'wisdom_seeker':
    case 'ai_apprentice':
      return (
        <>
          <path d="M24 12l2.6 7.4L34 22l-7.4 2.6L24 32l-2.6-7.4L14 22l7.4-2.6L24 12z" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
          <circle cx="32" cy="14" r="1.5" fill="currentColor" />
        </>
      )
    case 'no_hint_needed':
      return <path d="M24 13l10 4v7c0 6-4.2 10-10 12-5.8-2-10-6-10-12v-7l10-4zm-4 11l3 3 5.5-5.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    case 'mistake_master':
      return (
        <>
          <circle cx="24" cy="24" r="9" stroke="currentColor" strokeWidth="1.8" strokeDasharray="3 2" />
          <path d="M19.5 24l3 3 6-6" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )
    case 'interview_ready':
      return (
        <>
          <rect x="20" y="13" width="8" height="14" rx="4" stroke="currentColor" strokeWidth="1.9" />
          <path d="M16 24a8 8 0 0 0 16 0M24 32v4m-4 0h8" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
        </>
      )
    case 'debug_master':
      return (
        <>
          <circle cx="24" cy="25" r="7" stroke="currentColor" strokeWidth="1.8" />
          <path d="M20 18a4 4 0 0 1 8 0M14 22h3m14 0h3M14 28h3m14 0h3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </>
      )
    case 'perfect_submission':
      return (
        <>
          <circle cx="24" cy="24" r="9" stroke="currentColor" strokeWidth="1.9" />
          <path d="M19 24.5l3.5 3.5 6.5-7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )
    case 'multi_language_coder':
      return (
        <>
          <circle cx="24" cy="24" r="9" stroke="currentColor" strokeWidth="1.8" />
          <ellipse cx="24" cy="24" rx="4.2" ry="9" stroke="currentColor" strokeWidth="1.6" />
          <path d="M15.5 24h17" stroke="currentColor" strokeWidth="1.6" />
        </>
      )
    default:
      return <path d="M24 14l2.9 6 6.6.9-4.8 4.6 1.2 6.5L24 28.9 18.1 32l1.2-6.5-4.8-4.6 6.6-.9L24 14z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
  }
}

export default function BadgeArtwork({ id, rarity: rarityProp, unlocked = false, size = 56, className = '' }) {
  const gradId = useId()
  const canonicalId = LEGACY_BADGE_ALIASES[id] || id
  const rarity = rarityProp || BADGE_META[canonicalId]?.rarity || 'Common'
  const colors = RARITY_STYLES[rarity] || RARITY_STYLES.Common

  const outerShape =
    rarity === 'Legendary' ? (
      <path d="M24 2.5L42.5 19.5 24 45.5 5.5 19.5 24 2.5z" />
    ) : rarity === 'Epic' ? (
      <path d="M15 3.5h18L44.5 15v18L33 44.5H15L3.5 33V15L15 3.5z" />
    ) : rarity === 'Rare' ? (
      <path d="M24 3.5l16.5 6.2v13.2c0 10.6-7.2 17.8-16.5 21.6C14.7 40.7 7.5 33.5 7.5 22.9V9.7L24 3.5z" />
    ) : (
      <path d="M24 3.5l17.5 10v21L24 44.5 6.5 34.5v-21L24 3.5z" />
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
        <linearGradient id={gradId} x1="6" y1="3" x2="42" y2="45" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={colors.from} stopOpacity={unlocked ? '0.96' : '0.28'} />
          <stop offset="100%" stopColor={colors.to} stopOpacity={unlocked ? '0.9' : '0.18'} />
        </linearGradient>
      </defs>
      <g
        fill={unlocked ? `url(#${gradId})` : 'none'}
        stroke={unlocked ? `url(#${gradId})` : 'currentColor'}
        strokeWidth="1.7"
        strokeDasharray={unlocked ? undefined : '3 3'}
      >
        {outerShape}
      </g>
      {unlocked && (
        <g opacity="0.22" stroke="#FFFFFF" strokeWidth="1">
          <circle cx="24" cy="24" r="14.5" />
        </g>
      )}
      <g opacity={unlocked ? 0.96 : 0.65}>{getInnerMotif(canonicalId)}</g>
    </svg>
  )
}
