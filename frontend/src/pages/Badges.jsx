import { useState, useEffect } from 'react'
import api from '../api'
import { useAuth } from '../context/AuthContext'
import BadgeArtwork, { RARITY_STYLES, computeBadgeProgress } from '../components/BadgeArtwork'
import {
  Award,
  Trophy,
  Sparkles,
  Lock,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react'

export function BadgeGlyph({ id, className = 'w-6 h-6', unlocked = true }) {
  return <BadgeArtwork id={id} unlocked={unlocked} size={28} className={className} />
}

const RARITY_FILTERS = ['All', 'Common', 'Rare', 'Epic', 'Legendary']

export default function Badges() {
  const [data, setData] = useState({ badges: [], allBadges: [] })
  const [stats, setStats] = useState({})
  const [rarityFilter, setRarityFilter] = useState('All')
  const [loading, setLoading] = useState(true)
  const { token } = useAuth()

  useEffect(() => {
    if (!token) {
      setLoading(false)
      return
    }
    Promise.all([api.get('/user/badges'), api.get('/user/stats')])
      .then(([bRes, sRes]) => {
        setData(bRes.data || { badges: [], allBadges: [] })
        setStats(sRes.data || {})
      })
      .catch((err) => console.error('Badges fetch error:', err))
      .finally(() => setLoading(false))
  }, [token])

  const earnedMap = new Map((data.badges || []).map((b) => [b.id, b]))
  const allBadges = data.allBadges || []
  const totalCount = allBadges.length || 13
  const earnedCount = data.badges?.length || 0
  const progressPct = totalCount ? Math.round((earnedCount / totalCount) * 100) : 0

  const enriched = allBadges.map((b) => {
    const earned = earnedMap.get(b.id)
    const prog = computeBadgeProgress(b.id, stats)
    return {
      ...b,
      unlocked: Boolean(earned),
      earnedAt: earned?.earnedAt || null,
      ...prog,
    }
  })

  const filtered = enriched.filter((b) => rarityFilter === 'All' || b.rarity === rarityFilter)
  const earnedList = filtered.filter((b) => b.unlocked)
  const lockedList = filtered.filter((b) => !b.unlocked)

  // Next closest locked achievement
  const nextUp = enriched
    .filter((b) => !b.unlocked)
    .sort((a, b) => b.pct - a.pct)[0]

  return (
    <div className="pt-16 min-h-screen bg-nq-bg text-nq-text">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-7">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-nq-accent-text mb-1.5 inline-flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Original Achievement System</span>
            </p>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Badges &amp; Milestones
            </h1>
            <p className="text-sm mt-1 max-w-xl text-nq-muted">
              Every emblem unlocks from verified judging results, real streaks, and saved curation.
            </p>
          </div>

          <div className="px-5 py-3 rounded-[12px] border border-nq-border bg-nq-card flex items-center gap-3">
            <div className="w-10 h-10 rounded-[10px] bg-nq-surface border border-nq-border flex items-center justify-center text-nq-accent-text">
              <Award className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <div className="text-[11px] text-nq-muted font-medium">Unlocked</div>
              <div className="text-lg font-extrabold font-mono">
                {earnedCount} <span className="text-xs text-nq-subtle font-normal">/ {totalCount}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Mastery Progress + Next Milestone */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-8">
          <div className="lg:col-span-7 p-5 rounded-[14px] border border-nq-border bg-nq-card flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 text-sm mb-3">
              <span className="font-bold flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-nq-secondary" aria-hidden="true" />
                <span>Milestone Mastery</span>
              </span>
              <span className="px-2.5 py-0.5 rounded-md text-xs font-mono font-bold bg-cyan-50 text-cyan-800 border border-cyan-200 dark:bg-[#22D3EE]/10 dark:text-[#22D3EE] dark:border-[#22D3EE]/30">
                {progressPct}%
              </span>
            </div>
            <div className="h-2.5 rounded-full overflow-hidden bg-nq-surface border border-nq-border">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${progressPct}%`,
                  background: 'linear-gradient(90deg, #22D3EE, #8B7CFF)',
                }}
              />
            </div>
            <p className="text-[11px] text-nq-muted mt-2.5">
              {earnedCount} of {totalCount} achievements earned
            </p>
          </div>

          <div className="lg:col-span-5 p-5 rounded-[14px] border border-nq-border bg-nq-card flex items-center gap-4">
            {nextUp ? (
              <>
                <BadgeArtwork id={nextUp.id} unlocked={false} size={52} className="shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-nq-accent-text mb-0.5">
                    Closest Unlock
                  </p>
                  <p className="text-sm font-bold text-nq-text truncate">{nextUp.name}</p>
                  <p className="text-[11px] text-nq-muted truncate mb-2">{nextUp.description}</p>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 rounded-full bg-nq-surface overflow-hidden">
                      <div
                        className="h-full rounded-full bg-nq-accent transition-all duration-500"
                        style={{ width: `${nextUp.pct}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-mono text-nq-muted tabular-nums">
                      {nextUp.current}/{nextUp.target}
                    </span>
                  </div>
                </div>
              </>
            ) : (
              <p className="text-xs text-nq-muted">Every achievement unlocked — incredible consistency.</p>
            )}
          </div>
        </div>

        {/* Rarity Filter */}
        <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-1">
          {RARITY_FILTERS.map((r) => {
            const active = rarityFilter === r
            return (
              <button
                key={r}
                type="button"
                aria-pressed={active}
                onClick={() => setRarityFilter(r)}
                className={`px-3.5 py-1.5 rounded-[10px] text-xs font-semibold border transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-nq-elevated border-nq-border-strong text-nq-text'
                    : 'bg-nq-card border-nq-border text-nq-muted hover:text-nq-text'
                }`}
              >
                {r}
              </button>
            )
          })}
        </div>

        {/* Loading Skeletons */}
        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4" aria-busy="true">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="p-6 rounded-[14px] border border-nq-border bg-nq-card animate-pulse h-52" />
            ))}
          </div>
        )}

        {/* Earned Badges */}
        {!loading && earnedList.length > 0 && (
          <div className="mb-10">
            <h2 className="text-base font-bold flex items-center gap-2 mb-4">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-[#31C48D]" aria-hidden="true" />
              <span>Earned</span>
              <span className="text-xs px-2 py-0.5 rounded-full font-mono font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-[#31C48D]/10 dark:text-[#31C48D] dark:border-[#31C48D]/30">
                {earnedList.length}
              </span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {earnedList.map((b) => {
                const rarityStyle = RARITY_STYLES[b.rarity] || RARITY_STYLES.Common
                return (
                  <div
                    key={b.id}
                    className="p-5 rounded-[14px] border border-nq-border-strong bg-nq-card hover:bg-nq-elevated transition-colors flex flex-col items-center text-center"
                  >
                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border mb-3 ${rarityStyle.pill}`}>
                      {b.rarity}
                    </span>
                    <BadgeArtwork id={b.id} unlocked size={58} className="mb-3" />
                    <h3 className="font-bold text-sm text-nq-text mb-1">{b.name}</h3>
                    <p className="text-xs text-nq-muted line-clamp-2">{b.description}</p>
                    <div className="mt-4 pt-3 w-full border-t border-nq-border flex items-center justify-center gap-1.5 text-[11px] font-medium text-nq-accent-text">
                      <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Unlocked {new Date(b.earnedAt || Date.now()).toLocaleDateString()}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Locked Badges */}
        {!loading && lockedList.length > 0 && (
          <div>
            <h2 className="text-base font-bold flex items-center gap-2 text-nq-muted mb-4">
              <Lock className="w-4 h-4" aria-hidden="true" />
              <span>Locked</span>
              <span className="text-xs px-2 py-0.5 rounded-full font-mono font-bold border border-nq-border bg-nq-card text-nq-muted">
                {lockedList.length}
              </span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {lockedList.map((b) => {
                const rarityStyle = RARITY_STYLES[b.rarity] || RARITY_STYLES.Common
                return (
                  <div
                    key={b.id}
                    className="p-5 rounded-[14px] border border-nq-border bg-nq-card/70 flex flex-col items-center text-center"
                  >
                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border mb-3 opacity-80 ${rarityStyle.pill}`}>
                      {b.rarity}
                    </span>
                    <BadgeArtwork id={b.id} unlocked={false} size={56} className="mb-3" />
                    <h3 className="font-bold text-sm text-nq-text mb-1">{b.name}</h3>
                    <p className="text-xs text-nq-muted line-clamp-2 mb-3">{b.description}</p>
                    <div className="mt-auto w-full space-y-1.5 pt-2 border-t border-nq-border">
                      <div className="h-1.5 rounded-full bg-nq-surface overflow-hidden">
                        <div
                          className="h-full rounded-full bg-nq-accent/70 transition-all duration-500"
                          style={{ width: `${b.pct}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[10px] font-mono text-nq-subtle">
                        <span className="inline-flex items-center gap-1">
                          <Lock className="w-2.5 h-2.5" aria-hidden="true" />
                          <span>Locked</span>
                        </span>
                        <span>{b.current} / {b.target}</span>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
