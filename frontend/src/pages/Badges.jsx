import { useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import api from '../api'
import { useAuth } from '../context/AuthContext'
import BadgeArtwork, { RARITY_STYLES } from '../components/BadgeArtwork'
import { EmptyStateArt } from '../components/TopicVisuals'
import {
  Award,
  Trophy,
  Sparkles,
  Lock,
  CheckCircle2,
  ShieldCheck,
  Search,
  X,
} from 'lucide-react'

export function BadgeGlyph({ id, className = 'w-6 h-6', unlocked = true }) {
  return <BadgeArtwork id={id} unlocked={unlocked} size={28} className={className} />
}

/**
 * Lightweight, non-interrupting celebration toast when new achievements unlock.
 */
export function notifyUnlockedBadges(newBadges = []) {
  if (!Array.isArray(newBadges) || newBadges.length === 0) return
  for (const b of newBadges.slice(0, 3)) {
    toast.custom(
      (t) => (
        <div
          className={`flex items-center gap-3 px-4 py-3 rounded-[12px] border border-[#8B7CFF]/50 bg-[#151D28] text-[#E2E8F0] shadow-xl transition-all ${
            t.visible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'
          }`}
        >
          <BadgeArtwork id={b.id} rarity={b.rarity} unlocked size={38} />
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#22D3EE]">
              Achievement Unlocked
            </p>
            <p className="text-sm font-bold truncate">{b.name}</p>
          </div>
        </div>
      ),
      { duration: 4500 }
    )
  }
}

const RARITIES = ['All', 'Common', 'Rare', 'Epic', 'Legendary']
const STATUS_FILTERS = ['All', 'Unlocked', 'Locked']

function AchievementModal({ badge, onClose }) {
  useEffect(() => {
    if (!badge) return
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [badge, onClose])

  if (!badge) return null
  const rStyle = RARITY_STYLES[badge.rarity] || RARITY_STYLES.Common

  return (
    <div
      className="fixed inset-0 z-[80] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`${badge.name} achievement details`}
      onClick={onClose}
    >
      <div
        className={`relative w-full max-w-md rounded-[16px] border border-nq-border-strong bg-nq-card p-6 sm:p-7 text-center ${
          badge.unlocked ? rStyle.glow : ''
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close achievement details"
          className="absolute top-4 right-4 p-1.5 rounded-[8px] text-nq-muted hover:text-nq-text hover:bg-nq-elevated"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>

        <div className="flex justify-center mb-4">
          <BadgeArtwork id={badge.id} rarity={badge.rarity} unlocked={badge.unlocked} size={96} />
        </div>

        <div className="flex items-center justify-center gap-2 mb-2">
          <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${rStyle.pill}`}>
            {badge.rarity}
          </span>
          {badge.category && (
            <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full border border-nq-border bg-nq-surface text-nq-muted">
              {badge.category}
            </span>
          )}
        </div>

        <h2 className="text-xl font-extrabold text-nq-text mt-2">{badge.name}</h2>
        <p className="text-xs text-nq-muted mt-1.5 leading-relaxed">{badge.description}</p>

        <div className="mt-5 p-4 rounded-[12px] border border-nq-border bg-nq-surface text-left space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-nq-muted font-medium">Progress</span>
            <span className="font-mono font-bold text-nq-text">
              {badge.current ?? 0} / {badge.target ?? 1} ({badge.progressPct ?? 0}%)
            </span>
          </div>
          <div className="h-2 rounded-full bg-nq-card border border-nq-border overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${badge.progressPct ?? 0}%`,
                background: badge.unlocked
                  ? `linear-gradient(90deg, ${rStyle.from}, ${rStyle.to})`
                  : '#22D3EE',
              }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] pt-1">
            <span className="text-nq-subtle">Status</span>
            {badge.unlocked ? (
              <span className="text-emerald-700 dark:text-[#31C48D] font-semibold inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Unlocked {badge.earnedAt ? new Date(badge.earnedAt).toLocaleDateString() : ''}</span>
              </span>
            ) : (
              <span className="text-nq-subtle inline-flex items-center gap-1">
                <Lock className="w-3 h-3" aria-hidden="true" />
                <span>Locked — keep practicing</span>
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Badges() {
  const { token } = useAuth()
  const [achievements, setAchievements] = useState([])
  const [summary, setSummary] = useState({ unlockedCount: 0, totalCount: 24, completionPct: 0, categories: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const [rarity, setRarity] = useState('All')
  const [status, setStatus] = useState('All')
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    if (!token) {
      setLoading(false)
      return
    }
    api
      .get('/user/badges')
      .then((r) => {
        const list = r.data?.achievements || r.data?.allBadges || []
        setAchievements(list)
        if (r.data?.summary) {
          setSummary(r.data.summary)
        } else {
          const unlockedCount = list.filter((a) => a.unlocked).length
          setSummary({
            unlockedCount,
            totalCount: list.length || 24,
            completionPct: list.length ? Math.round((unlockedCount / list.length) * 100) : 0,
            categories: [...new Set(list.map((a) => a.category).filter(Boolean))],
          })
        }
        if (r.data?.newlyUnlocked?.length) {
          notifyUnlockedBadges(r.data.newlyUnlocked)
        }
      })
      .catch((err) => {
        console.error('Achievements fetch error:', err)
        setError('Unable to load achievements right now.')
      })
      .finally(() => setLoading(false))
  }, [token])

  const categories = useMemo(
    () => ['All', ...(summary.categories?.length ? summary.categories : [...new Set(achievements.map((a) => a.category).filter(Boolean))])],
    [summary.categories, achievements]
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return achievements.filter((a) => {
      if (category !== 'All' && a.category !== category) return false
      if (rarity !== 'All' && a.rarity !== rarity) return false
      if (status === 'Unlocked' && !a.unlocked) return false
      if (status === 'Locked' && a.unlocked) return false
      if (q && !`${a.name} ${a.description} ${a.category}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [achievements, category, rarity, status, query])

  const nextUp = useMemo(
    () =>
      achievements
        .filter((a) => !a.unlocked)
        .sort((a, b) => (b.progressPct || 0) - (a.progressPct || 0))[0] || null,
    [achievements]
  )

  return (
    <div className="pt-16 min-h-screen bg-nq-bg text-nq-text">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
        {/* Heading */}
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-nq-secondary mb-1.5 inline-flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
              <span>NexQode Milestones</span>
            </p>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Your Achievements
            </h1>
            <p className="text-sm text-nq-muted mt-1">
              Every problem solved brings you one step closer.
            </p>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <div className="px-4 py-2.5 rounded-[12px] border border-nq-border bg-nq-card">
              <span className="text-[10px] uppercase tracking-wider text-nq-subtle block">Unlocked</span>
              <span className="text-lg font-extrabold font-mono text-nq-accent-text">
                {summary.unlockedCount} <span className="text-xs font-normal text-nq-subtle">/ {summary.totalCount}</span>
              </span>
            </div>
            <div className="px-4 py-2.5 rounded-[12px] border border-nq-border bg-nq-card">
              <span className="text-[10px] uppercase tracking-wider text-nq-subtle block">Completion</span>
              <span className="text-lg font-extrabold font-mono text-nq-secondary">
                {summary.completionPct}%
              </span>
            </div>
          </div>
        </header>

        {/* Mastery Progress + Closest Unlock */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 relative overflow-hidden p-5 rounded-[14px] border border-nq-border bg-nq-card flex flex-col justify-between">
            <div className="nq-aurora-line absolute top-0 inset-x-0 h-[1.5px]" aria-hidden="true" />
            <div className="flex items-center justify-between text-sm mb-3">
              <span className="font-bold flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-nq-secondary" aria-hidden="true" />
                <span>Overall Achievement Progress</span>
              </span>
              <span className="text-xs font-mono text-nq-muted">
                {summary.unlockedCount} of {summary.totalCount} earned
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-nq-surface border border-nq-border overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${summary.completionPct}%`,
                  background: 'linear-gradient(90deg, #8B7CFF, #22D3EE)',
                }}
              />
            </div>
            <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-nq-subtle">
              <span className="inline-flex items-center gap-1"><Award className="w-3 h-3 text-[#31C48D]" /> Common</span>
              <span className="inline-flex items-center gap-1"><Award className="w-3 h-3 text-[#22D3EE]" /> Rare</span>
              <span className="inline-flex items-center gap-1"><Award className="w-3 h-3 text-[#8B7CFF]" /> Epic</span>
              <span className="inline-flex items-center gap-1"><Award className="w-3 h-3 text-[#F5B942]" /> Legendary</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => nextUp && setSelected(nextUp)}
            className="lg:col-span-5 text-left p-5 rounded-[14px] border border-nq-border bg-nq-card hover:border-nq-border-strong hover:bg-nq-elevated transition-colors flex items-center gap-4"
          >
            {nextUp ? (
              <>
                <BadgeArtwork id={nextUp.id} rarity={nextUp.rarity} unlocked={false} size={56} className="shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-nq-accent-text mb-0.5">
                    Next Achievement
                  </p>
                  <p className="text-sm font-bold text-nq-text truncate">{nextUp.name}</p>
                  <p className="text-[11px] text-nq-muted truncate mb-2">{nextUp.description}</p>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 rounded-full bg-nq-surface overflow-hidden">
                      <div className="h-full rounded-full bg-[#22D3EE]" style={{ width: `${nextUp.progressPct || 0}%` }} />
                    </div>
                    <span className="text-[10px] font-mono text-nq-muted">
                      {nextUp.current}/{nextUp.target}
                    </span>
                  </div>
                </div>
              </>
            ) : (
              <span className="text-xs text-nq-muted">All 24 achievements unlocked!</span>
            )}
          </button>
        </div>

        {/* Filters */}
        <div className="p-4 rounded-[14px] border border-nq-border bg-nq-card space-y-3">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-nq-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search achievements…"
                aria-label="Search achievements"
                className="w-full pl-9 pr-3 py-2 rounded-[10px] border border-nq-border bg-nq-input text-xs text-nq-text placeholder-nq-subtle focus:outline-none focus:border-nq-accent"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto">
              {STATUS_FILTERS.map((st) => (
                <button
                  key={st}
                  type="button"
                  aria-pressed={status === st}
                  onClick={() => setStatus(st)}
                  className={`px-3 py-2 rounded-[10px] text-xs font-semibold border whitespace-nowrap transition-colors ${
                    status === st
                      ? 'bg-nq-elevated border-nq-border-strong text-nq-text'
                      : 'bg-nq-surface border-nq-border text-nq-muted hover:text-nq-text'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <select
              aria-label="Filter by rarity"
              value={rarity}
              onChange={(e) => setRarity(e.target.value)}
              className="px-3 py-2 rounded-[10px] border border-nq-border bg-nq-input text-xs text-nq-text font-medium focus:outline-none focus:border-nq-accent"
            >
              {RARITIES.map((r) => (
                <option key={r} value={r}>Rarity: {r}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pt-2 border-t border-nq-border">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                aria-pressed={category === cat}
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 rounded-[8px] text-[11px] font-semibold border whitespace-nowrap transition-colors ${
                  category === cat
                    ? 'bg-[#8B7CFF]/15 border-[#8B7CFF]/40 text-[#8B7CFF]'
                    : 'bg-nq-surface border-nq-border text-nq-muted hover:text-nq-text'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        {error ? (
          <div className="p-6 rounded-[14px] border border-rose-500/30 bg-rose-500/10 text-xs text-rose-300">
            {error}
          </div>
        ) : loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" aria-busy="true">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="h-56 rounded-[14px] border border-nq-border bg-nq-card animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 rounded-[14px] border border-nq-border bg-nq-card text-center">
            <EmptyStateArt variant="badges" className="w-20 h-20 mb-2" />
            <p className="text-sm font-bold text-nq-text">No achievements match your filters</p>
            <button
              type="button"
              onClick={() => { setQuery(''); setCategory('All'); setRarity('All'); setStatus('All') }}
              className="mt-3 text-xs font-semibold text-nq-accent-text hover:underline"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {filtered.map((b) => {
              const rStyle = RARITY_STYLES[b.rarity] || RARITY_STYLES.Common
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setSelected(b)}
                  className={`group text-center p-5 rounded-[14px] border flex flex-col items-center transition-all duration-200 hover:-translate-y-0.5 ${
                    b.unlocked
                      ? `bg-nq-card border-nq-border-strong ${rStyle.glow}`
                      : 'bg-nq-card/60 border-nq-border opacity-85 hover:opacity-100 hover:border-nq-border-strong'
                  }`}
                >
                  <div className="w-full flex items-center justify-between mb-3">
                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${rStyle.pill}`}>
                      {b.rarity}
                    </span>
                    {b.unlocked ? (
                      <CheckCircle2 className="w-4 h-4 text-[#31C48D]" aria-label="Unlocked" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-nq-subtle" aria-label="Locked" />
                    )}
                  </div>

                  <BadgeArtwork
                    id={b.id}
                    rarity={b.rarity}
                    unlocked={b.unlocked}
                    size={64}
                    className="mb-3 transition-transform duration-200 group-hover:scale-105"
                  />

                  <h3 className="text-sm font-bold text-nq-text mb-1">{b.name}</h3>
                  <p className="text-[11px] text-nq-muted line-clamp-2 mb-4">{b.description}</p>

                  <div className="mt-auto w-full pt-3 border-t border-nq-border space-y-1.5">
                    {b.unlocked ? (
                      <p className="text-[11px] font-medium text-nq-accent-text inline-flex items-center justify-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Unlocked {b.earnedAt ? new Date(b.earnedAt).toLocaleDateString() : ''}</span>
                      </p>
                    ) : (
                      <>
                        <div className="h-1.5 rounded-full bg-nq-surface overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#22D3EE]/80 transition-all duration-500"
                            style={{ width: `${b.progressPct || 0}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[10px] font-mono text-nq-subtle">
                          <span>Locked</span>
                          <span>{b.current}/{b.target}</span>
                        </div>
                      </>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>

      <AchievementModal badge={selected} onClose={() => setSelected(null)} />
    </div>
  )
}
