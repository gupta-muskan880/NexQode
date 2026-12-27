/**
 * Original lightweight SVG visual primitives & language pills for NexQode.
 * Zero stock imagery, zero emoji clutter — designed for Midnight Aurora.
 */
import {
  Code2,
  GitBranch,
  Layers,
  Database,
  Cpu,
  Binary,
  Workflow,
  Search,
  Sparkles,
  Braces,
} from 'lucide-react'

const TOPIC_ICON_LIST = [
  { match: /graph|tree|bst|trie|dfs|bfs|union/i, Icon: GitBranch },
  { match: /dp|dynamic|greedy|memo/i, Icon: Workflow },
  { match: /array|prefix|sliding|window|two pointer/i, Icon: Layers },
  { match: /hash|map|set|string/i, Icon: Braces },
  { match: /binary search|search|sort/i, Icon: Search },
  { match: /bit|math/i, Icon: Binary },
  { match: /sql|database/i, Icon: Database },
  { match: /heap|stack|queue|linked/i, Icon: Cpu },
]

export function getTopicIcon(topic = '') {
  const entry = TOPIC_ICON_LIST.find((item) => item.match.test(String(topic)))
  return entry ? entry.Icon : Code2
}

export function TopicGlyph({ topic = '', className = 'w-3.5 h-3.5' }) {
  const Icon = getTopicIcon(topic)
  return <Icon className={className} aria-hidden="true" />
}

const LANG_META = {
  javascript: { short: 'JS', color: 'text-amber-700 bg-amber-50 border-amber-200 dark:text-[#F5B942] dark:bg-[#F5B942]/10 dark:border-[#F5B942]/30' },
  python:     { short: 'PY', color: 'text-cyan-800 bg-cyan-50 border-cyan-200 dark:text-[#22D3EE] dark:bg-[#22D3EE]/10 dark:border-[#22D3EE]/30' },
  cpp:        { short: 'C++', color: 'text-violet-800 bg-violet-50 border-violet-200 dark:text-[#8B7CFF] dark:bg-[#8B7CFF]/10 dark:border-[#8B7CFF]/30' },
  java:       { short: 'JAVA', color: 'text-rose-800 bg-rose-50 border-rose-200 dark:text-rose-300 dark:bg-rose-500/10 dark:border-rose-500/30' },
  c:          { short: 'C', color: 'text-slate-700 bg-slate-100 border-slate-200 dark:text-slate-300 dark:bg-slate-400/10 dark:border-slate-400/30' },
}

export function LanguagePill({ language = '', className = '' }) {
  const key = String(language || '').toLowerCase().replace('c++', 'cpp')
  const meta = LANG_META[key] || {
    short: String(language || '?').slice(0, 4).toUpperCase(),
    color: 'text-nq-muted bg-nq-surface border-nq-border',
  }
  return (
    <span className={`inline-flex items-center px-1.5 py-0.5 rounded-md border text-[10px] font-mono font-bold tracking-wide ${meta.color} ${className}`}>
      {meta.short}
    </span>
  )
}

/**
 * Original geometric SVG empty-state artwork (Midnight Aurora palette).
 */
export function EmptyStateArt({ variant = 'default', className = 'w-20 h-20' }) {
  return (
    <svg
      viewBox="0 0 96 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={`nq-empty-${variant}`} x1="12" y1="12" x2="84" y2="84" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#8B7CFF" stopOpacity="0.35" />
        </linearGradient>
      </defs>
      <rect x="14" y="18" width="68" height="60" rx="14" fill="currentColor" fillOpacity="0.05" stroke={`url(#nq-empty-${variant})`} strokeWidth="1.5" strokeDasharray="4 4" />
      <rect x="26" y="34" width="28" height="5" rx="2.5" fill="#22D3EE" fillOpacity="0.45" />
      <rect x="26" y="46" width="44" height="4" rx="2" fill="currentColor" fillOpacity="0.2" />
      <rect x="26" y="56" width="34" height="4" rx="2" fill="currentColor" fillOpacity="0.14" />
      <circle cx="68" cy="36" r="5" fill="#8B7CFF" fillOpacity="0.4" />
      <path d="M66.2 36L67.6 37.4L70.2 34.8" stroke="#E2E8F0" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function AuroraSpark({ className = 'w-3.5 h-3.5' }) {
  return <Sparkles className={className} aria-hidden="true" />
}
