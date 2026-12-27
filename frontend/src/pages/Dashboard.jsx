import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Flame,
  Code2,
  Trophy,
  Zap,
  Sparkles,
  Clock,
  ArrowRight,
  Bookmark,
  BarChart3,
  Crown,
  Mic,
  Brain,
  AlertCircle,
  RefreshCw,
  TrendingDown,
  Target,
  Calendar,
} from 'lucide-react'
import api from '../api'
import { useAuth } from '../context/AuthContext'
import { VERDICT_STYLES } from '../utils/languages'
import BadgeArtwork from '../components/BadgeArtwork'
import { EmptyStateArt, LanguagePill, TopicGlyph } from '../components/TopicVisuals'

const diffStyle = {
  Easy: 'text-emerald-800 bg-emerald-50 border-emerald-200 dark:text-[#31C48D] dark:bg-[#31C48D]/10 dark:border-[#31C48D]/30',
  Medium: 'text-amber-800 bg-amber-50 border-amber-200 dark:text-[#F5B942] dark:bg-[#F5B942]/10 dark:border-[#F5B942]/30',
  Hard: 'text-rose-800 bg-rose-50 border-rose-200 dark:text-rose-400 dark:bg-rose-500/10 dark:border-rose-500/30',
}

function heatCellClass(count) {
  if (!count || count <= 0) return 'bg-nq-surface border-nq-border'
  if (count === 1) return 'bg-cyan-200 border-cyan-300 dark:bg-[#22D3EE]/25 dark:border-[#22D3EE]/40'
  if (count <= 3) return 'bg-cyan-400 border-cyan-500 dark:bg-[#22D3EE]/55 dark:border-[#22D3EE]/70'
  return 'bg-cyan-600 border-cyan-700 dark:bg-[#22D3EE] dark:border-[#22D3EE]'
}

export default function Dashboard() {
  const { user, token } = useAuth()

  const [daily, setDaily] = useState(null)
  const [dailyLoading, setDailyLoading] = useState(true)
  const [timeLeft, setTimeLeft] = useState('')
  const [totals, setTotals] = useState({ total: 0, Easy: 0, Medium: 0, Hard: 0 })
  const [stats, setStats] = useState({
    solved: 0,
    streak: 0,
    easyCount: 0,
    mediumCount: 0,
    hardCount: 0,
    bookmarks: 0,
    badges: [],
  })
  const [analytics, setAnalytics] = useState(null)
  const [recs, setRecs] = useState({ weakTopics: [], recommendedProblems: [], dueRevisions: [] })
  const [recentSubs, setRecentSubs] = useState([])
  const [loading, setLoading] = useState(true)

  // AI Mistake Memory
  const [mistakes, setMistakes] = useState([])
  const [mistakesLoading, setMistakesLoading] = useState(false)
  const [analyzing, setAnalyzing] = useState(false)
  const [mistakesError, setMistakesError] = useState(null)

  useEffect(() => {
    api
      .get('/daily-challenge')
      .then((r) => setDaily(r.data))
      .catch(() => setDaily(null))
      .finally(() => setDailyLoading(false))

    api
      .get('/api/problems/summary')
      .then((r) => {
        const d = r.data?.difficultyCounts || {}
        setTotals({
          total: r.data?.total || 0,
          Easy: d.Easy || 0,
          Medium: d.Medium || 0,
          Hard: d.Hard || 0,
        })
      })
      .catch(() => {})

    if (token) {
      Promise.all([
        api.get('/user/stats'),
        api.get('/api/submissions/me'),
        api.get('/api/analytics').catch(() => ({ data: null })),
        api.get('/api/learning/recommendations').catch(() => ({ data: null })),
      ])
        .then(([statsRes, subsRes, anRes, recRes]) => {
          setStats(statsRes.data || {})
          setRecentSubs(Array.isArray(subsRes.data) ? subsRes.data : [])
          if (anRes?.data) setAnalytics(anRes.data)
          if (recRes?.data) setRecs(recRes.data)
        })
        .catch((err) => console.error('Dashboard data fetch error:', err))
        .finally(() => setLoading(false))

      setMistakesLoading(true)
      api
        .get('/user/mistakes')
        .then((r) => setMistakes(r.data?.patterns || []))
        .catch(() => setMistakes([]))
        .finally(() => setMistakesLoading(false))
    } else {
      setLoading(false)
    }
  }, [token])

  const analyzeMistakes = async () => {
    if (analyzing) return
    setAnalyzing(true)
    setMistakesError(null)
    try {
      const res = await api.post('/ai/mistakes', {})
      if (res.data?.unavailable) {
        setMistakesError(res.data.error || 'AI analysis unavailable right now.')
      }
      const fresh = await api.get('/user/mistakes')
      setMistakes(fresh.data?.patterns || [])
    } catch (err) {
      setMistakesError(
        err.response?.data?.error ||
          err.response?.data?.message ||
          'Could not analyze mistakes. Try again shortly.'
      )
    } finally {
      setAnalyzing(false)
    }
  }

  useEffect(() => {
    const tick = () => {
      const now = new Date()
      const midnight = new Date()
      midnight.setHours(24, 0, 0, 0)
      const diff = midnight - now
      const h = Math.floor(diff / 3600000)
      const m = Math.floor((diff % 3600000) / 60000)
      const s = Math.floor((diff % 60000) / 1000)
      setTimeLeft(`${h}h ${m}m ${s}s`)
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])

  const totalSubmissions = (analytics?.statusBreakdown || []).reduce((acc, s) => acc + (Number(s.value) || 0), 0) || recentSubs.length
  const activityDays = analytics?.dailyActivity || []
  const topicBreakdown = analytics?.topicBreakdown || []
  const weakTopics = analytics?.weakTopics || []

  const kpiCards = [
    {
      label: 'Problems Solved',
      value: stats.solved || 0,
      sub: totals.total ? `of ${totals.total} indexed` : 'verified accepted',
      pct: totals.total ? Math.min(100, Math.round(((stats.solved || 0) / totals.total) * 100)) : 0,
      color: 'text-nq-accent-text',
      bar: 'bg-cyan-700 dark:bg-[#22D3EE]',
      icon: Zap,
    },
    {
      label: 'Active Streak',
      value: `${stats.streak || 0}d`,
      sub: 'consecutive UTC days',
      pct: Math.min(100, Math.round(((stats.streak || 0) / 30) * 100)),
      color: 'text-amber-800 dark:text-[#F5B942]',
      bar: 'bg-amber-600 dark:bg-[#F5B942]',
      icon: Flame,
    },
    {
      label: 'Acceptance Rate',
      value: analytics?.accuracyRate || '—',
      sub: 'judged submissions',
      pct: analytics?.accuracyRate && analytics.accuracyRate !== '—' ? parseInt(analytics.accuracyRate, 10) || 0 : 0,
      color: 'text-emerald-700 dark:text-[#31C48D]',
      bar: 'bg-emerald-600 dark:bg-[#31C48D]',
      icon: Target,
    },
    {
      label: 'Submissions',
      value: totalSubmissions,
      sub: `E ${stats.easyCount || 0} · M ${stats.mediumCount || 0} · H ${stats.hardCount || 0}`,
      pct: Math.min(100, totalSubmissions * 5),
      color: 'text-violet-700 dark:text-[#8B7CFF]',
      bar: 'bg-violet-600 dark:bg-[#8B7CFF]',
      icon: Code2,
    },
  ]

  return (
    <div className="pt-16 min-h-screen bg-nq-bg text-nq-text">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-9 space-y-6">
        {/* Welcome Header */}
        <section className="relative overflow-hidden p-6 rounded-[14px] border border-nq-border bg-nq-card flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="nq-aurora-line absolute top-0 inset-x-0 h-[1.5px]" aria-hidden="true" />
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-[12px] bg-cyan-700 text-white dark:bg-[#22D3EE] dark:text-[#0B1017] flex items-center justify-center font-display font-extrabold text-xl shrink-0">
              {user?.username?.[0]?.toUpperCase() || 'N'}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                  Welcome back, {user?.username || 'Developer'}
                </h1>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-nq-surface text-nq-accent-text font-semibold border border-nq-border inline-flex items-center gap-1">
                  {user?.role === 'admin' ? (
                    <Crown className="w-3 h-3 text-amber-700 dark:text-[#F5B942]" aria-hidden="true" />
                  ) : (
                    <Sparkles className="w-3 h-3 text-nq-secondary" aria-hidden="true" />
                  )}
                  <span>{user?.role === 'admin' ? 'Admin' : 'Builder'}</span>
                </span>
              </div>
              <p className="text-xs mt-1 text-nq-muted">
                {user?.email} · {stats.bookmarks || 0} bookmarks saved
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Link
              to="/problems?judgeable=true"
              className="px-4 py-2.5 text-xs font-bold bg-cyan-700 text-white hover:bg-cyan-800 dark:bg-[#22D3EE] dark:text-[#0B1017] dark:hover:bg-[#38BDF8] rounded-[10px] inline-flex items-center gap-1.5 transition-colors"
            >
              <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Continue Practice</span>
            </Link>
            <Link
              to="/learning"
              className="px-3.5 py-2.5 text-xs font-semibold rounded-[10px] border border-nq-border bg-nq-surface text-nq-text hover:border-nq-border-strong inline-flex items-center gap-1.5 transition-colors"
            >
              <Brain className="w-3.5 h-3.5 text-nq-secondary" aria-hidden="true" />
              <span>AI Mentor</span>
            </Link>
            <Link
              to="/interview"
              className="px-3.5 py-2.5 text-xs font-semibold rounded-[10px] border border-nq-border bg-nq-surface text-nq-text hover:border-nq-border-strong inline-flex items-center gap-1.5 transition-colors"
            >
              <Mic className="w-3.5 h-3.5 text-nq-accent-text" aria-hidden="true" />
              <span>Mock Interview</span>
            </Link>
          </div>
        </section>

        {/* 4 KPI Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Key coding metrics">
          {kpiCards.map((s) => {
            const Icon = s.icon
            return (
              <div key={s.label} className="p-5 rounded-[14px] border border-nq-border bg-nq-card hover:border-nq-border-strong transition-colors">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-nq-muted font-medium">{s.label}</span>
                  <Icon className={`w-4 h-4 ${s.color}`} aria-hidden="true" />
                </div>
                <div className={`text-2xl sm:text-3xl font-extrabold font-mono ${s.color} mb-0.5 tabular-nums`}>
                  {loading ? '—' : s.value}
                </div>
                <span className="text-[11px] text-nq-subtle block mb-3">{s.sub}</span>
                <div className="w-full h-1.5 rounded-full overflow-hidden bg-nq-surface">
                  <div className={`h-full ${s.bar} rounded-full transition-all duration-700`} style={{ width: `${s.pct}%` }} />
                </div>
              </div>
            )
          })}
        </section>

        {/* Row: Activity Heatmap + Daily Challenge */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* 14-day Activity Heatmap */}
          <div className="lg:col-span-6 p-6 rounded-[14px] border border-nq-border bg-nq-card flex flex-col justify-between">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold flex items-center gap-2">
                <Calendar className="w-4 h-4 text-nq-accent-text" aria-hidden="true" />
                <span>14-Day Activity</span>
              </h2>
              <Link to="/analytics" className="text-xs font-semibold text-nq-accent-text hover:underline inline-flex items-center gap-1">
                <span>Full Analytics</span>
                <ArrowRight className="w-3 h-3" aria-hidden="true" />
              </Link>
            </div>
            {activityDays.length > 0 ? (
              <>
                <div className="grid grid-cols-7 gap-2 mb-3">
                  {activityDays.map((d) => (
                    <div
                      key={d.date || d.day}
                      title={`${d.day}: ${d.solved} accepted`}
                      className={`aspect-square rounded-[8px] border flex flex-col items-center justify-center transition-transform hover:scale-105 ${heatCellClass(d.solved)}`}
                    >
                      <span className="text-[10px] font-mono font-bold text-nq-text/90">
                        {d.solved > 0 ? d.solved : ''}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between text-[11px] text-nq-subtle">
                  <span>{activityDays[0]?.day}</span>
                  <span className="inline-flex items-center gap-1">
                    <span>Less</span>
                    <span className="w-2.5 h-2.5 rounded-sm bg-nq-surface border border-nq-border" />
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#22D3EE]/30" />
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#22D3EE]/65" />
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#22D3EE]" />
                    <span>More</span>
                  </span>
                  <span>{activityDays[activityDays.length - 1]?.day}</span>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-4 py-4 text-xs text-nq-muted">
                <EmptyStateArt variant="heat" className="w-16 h-16 shrink-0" />
                <span>Accepted submissions automatically light up your daily consistency grid.</span>
              </div>
            )}
          </div>

          {/* Daily Challenge */}
          <div className="lg:col-span-6 p-6 rounded-[14px] border border-nq-border bg-nq-card flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-nq-surface text-nq-accent-text border border-nq-border inline-flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Daily Challenge</span>
                </span>
                <span className="text-[11px] font-mono text-nq-muted inline-flex items-center gap-1">
                  <Clock className="w-3 h-3 text-nq-accent-text" aria-hidden="true" />
                  <span>Resets in <strong className="text-nq-text">{timeLeft}</strong></span>
                </span>
              </div>

              {dailyLoading ? (
                <div className="animate-pulse space-y-2 py-4">
                  <div className="h-5 bg-nq-surface rounded w-1/2" />
                  <div className="h-4 bg-nq-surface rounded w-3/4" />
                </div>
              ) : daily ? (
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <h2 className="text-lg font-extrabold">{daily.title}</h2>
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded border ${diffStyle[daily.difficulty] || diffStyle.Easy}`}>
                      {daily.difficulty}
                    </span>
                  </div>
                  <p className="text-xs text-nq-muted mb-4">
                    {daily.source || 'NexQode'} · Target: <span className="font-mono text-nq-text">{daily.timeComplexity || 'O(n)'}</span>
                    {daily.judgeAvailable ? ' · Automated judge ready' : ''}
                  </p>
                </div>
              ) : (
                <p className="text-xs text-nq-muted py-4">Daily challenge available in the Problems hub.</p>
              )}
            </div>
            {daily && (
              <div className="pt-4 border-t border-nq-border flex items-center gap-3">
                <Link
                  to={`/problems/${daily._id}`}
                  className="px-4 py-2 text-xs font-bold bg-cyan-700 text-white hover:bg-cyan-800 dark:bg-[#22D3EE] dark:text-[#0B1017] dark:hover:bg-[#38BDF8] rounded-[10px] inline-flex items-center gap-1.5 transition-colors"
                >
                  <span>Solve Challenge</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
                <Link to="/problems" className="text-xs font-semibold text-nq-muted hover:text-nq-accent-text">
                  Browse all
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Row: AI Recommendations + Topic Progress & Weak Topics */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 p-6 rounded-[14px] border border-nq-border bg-nq-card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-nq-secondary" aria-hidden="true" />
                <span>Recommended Next Steps</span>
              </h2>
              <Link to="/problems?judgeable=true" className="text-xs font-semibold text-nq-accent-text hover:underline">
                Judge-ready bank
              </Link>
            </div>
            {recs.recommendedProblems?.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {recs.recommendedProblems.slice(0, 4).map((p) => (
                  <Link
                    key={p._id}
                    to={`/problems/${p.slug || p._id}`}
                    className="p-3.5 rounded-[12px] border border-nq-border bg-nq-surface hover:border-nq-border-strong hover:bg-nq-elevated transition-colors flex flex-col justify-between gap-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-nq-text truncate">{p.title}</span>
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border shrink-0 ${diffStyle[p.difficulty] || diffStyle.Medium}`}>
                        {p.difficulty}
                      </span>
                    </div>
                    <p className="text-[11px] text-nq-muted line-clamp-1">{p.reason}</p>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-4 py-4 text-xs text-nq-muted">
                <EmptyStateArt variant="rec" className="w-16 h-16 shrink-0" />
                <span>Solve a few judge-ready problems to unlock personalized recommendations.</span>
              </div>
            )}
            {recs.dueRevisions?.length > 0 && (
              <div className="mt-4 pt-3 border-t border-nq-border flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-nq-warning font-semibold inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{recs.dueRevisions.length} revision item{recs.dueRevisions.length === 1 ? '' : 's'} due</span>
                </span>
                <Link to="/learning" className="text-nq-accent-text font-semibold hover:underline">
                  Open Revision Queue →
                </Link>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 p-6 rounded-[14px] border border-nq-border bg-nq-card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-nq-accent-text" aria-hidden="true" />
                <span>Topic Mastery</span>
              </h2>
              {weakTopics.length > 0 && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:border-rose-500/30">
                  {weakTopics.length} weak
                </span>
              )}
            </div>
            {topicBreakdown.length > 0 ? (
              <div className="space-y-3">
                {topicBreakdown.slice(0, 5).map((t) => (
                  <div key={t.topic} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-nq-text inline-flex items-center gap-1.5">
                        <TopicGlyph topic={t.topic} className="w-3.5 h-3.5 text-nq-accent-text" />
                        <span>{t.topic}</span>
                      </span>
                      <span className="font-mono text-nq-muted tabular-nums">{t.accuracy}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-nq-surface overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          t.accuracy >= 70 ? 'bg-[#31C48D]' : t.accuracy >= 40 ? 'bg-[#F5B942]' : 'bg-rose-500'
                        }`}
                        style={{ width: `${Math.max(4, t.accuracy)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-6 text-center text-xs text-nq-muted">
                Submit judged problems to see live topic-wise mastery and weak areas.
              </div>
            )}
          </div>
        </div>

        {/* Row: Badges + AI Mistake Memory */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 p-6 rounded-[14px] border border-nq-border bg-nq-card flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-bold flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-[#F5B942]" aria-hidden="true" />
                  <span>Achievements</span>
                </h2>
                <Link to="/badges" className="text-xs font-semibold text-nq-accent-text hover:underline inline-flex items-center gap-1">
                  <span>Gallery ({stats.badges?.length || 0})</span>
                  <ArrowRight className="w-3 h-3" aria-hidden="true" />
                </Link>
              </div>
              {stats.badges?.length > 0 ? (
                <div className="grid grid-cols-2 gap-3">
                  {stats.badges.slice(0, 4).map((b) => (
                    <div key={b.id} className="p-3 rounded-[12px] border border-nq-border bg-nq-surface flex items-center gap-2.5">
                      <BadgeArtwork id={b.id} unlocked size={36} className="shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">{b.name}</p>
                        <p className="text-[10px] text-nq-muted truncate">{b.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex items-center gap-4 py-4">
                  <BadgeArtwork id="first_solve" unlocked={false} size={48} className="shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-nq-text">No badges unlocked yet</p>
                    <p className="text-[11px] text-nq-muted mt-0.5">Solve your first verified problem to unlock First Blood.</p>
                  </div>
                </div>
              )}
            </div>
            <div className="mt-4 pt-3 border-t border-nq-border flex items-center justify-between text-xs text-nq-muted">
              <span className="inline-flex items-center gap-1.5">
                <Bookmark className="w-3.5 h-3.5 text-nq-accent-text" aria-hidden="true" />
                <span>{stats.bookmarks || 0} saved bookmarks</span>
              </span>
              <Link to="/bookmarks" className="font-semibold text-nq-accent-text hover:underline">Manage →</Link>
            </div>
          </div>

          <div className="lg:col-span-7 p-6 rounded-[14px] border border-nq-border bg-nq-card">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="text-sm font-bold flex items-center gap-2">
                <Brain className="w-4 h-4 text-nq-secondary" aria-hidden="true" />
                <span>AI Mistake Memory</span>
              </h2>
              <button
                type="button"
                onClick={analyzeMistakes}
                disabled={analyzing}
                className="px-3 py-1.5 text-[11px] font-bold rounded-[10px] border border-nq-border bg-nq-surface text-nq-text hover:border-nq-border-strong transition-colors disabled:opacity-50 inline-flex items-center gap-1.5"
              >
                {analyzing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" aria-hidden="true" /> : <TrendingDown className="w-3.5 h-3.5 text-nq-secondary" aria-hidden="true" />}
                <span>{mistakes.length > 0 ? 'Re-scan History' : 'Analyze Mistakes'}</span>
              </button>
            </div>

            {mistakesLoading ? (
              <div className="animate-pulse space-y-2.5">
                <div className="h-14 bg-nq-surface rounded-[12px]" />
                <div className="h-14 bg-nq-surface rounded-[12px]" />
              </div>
            ) : mistakesError ? (
              <div className="flex items-start gap-2 rounded-[12px] border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800 dark:border-rose-500/30 dark:bg-rose-900/20 dark:text-rose-300">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{mistakesError}</span>
              </div>
            ) : mistakes.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {mistakes.slice(0, 4).map((m) => (
                  <div key={m._id || m.pattern} className="p-3.5 rounded-[12px] border border-nq-border bg-nq-surface space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-nq-text leading-snug">{m.pattern}</p>
                      <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30 shrink-0">
                        ×{m.count}
                      </span>
                    </div>
                    <p className="text-[11px] text-nq-muted line-clamp-3">{m.aiInsight || 'No insight recorded yet.'}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-5 text-center text-xs text-nq-muted">
                {recentSubs.length >= 3
                  ? 'Click "Analyze Mistakes" to detect recurring algorithmic blind spots.'
                  : 'Submit at least 3 solutions to unlock AI Mistake Memory.'}
              </div>
            )}
          </div>
        </div>

        {/* Recent Submissions */}
        <section className="p-6 rounded-[14px] border border-nq-border bg-nq-card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold flex items-center gap-2">
              <Code2 className="w-4 h-4 text-nq-accent-text" aria-hidden="true" />
              <span>Recent Submissions</span>
            </h2>
            <span className="text-xs text-nq-muted font-mono">{recentSubs.length} shown</span>
          </div>

          {recentSubs.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-nq-border text-nq-subtle">
                    <th scope="col" className="pb-2.5 font-semibold">Problem</th>
                    <th scope="col" className="pb-2.5 font-semibold">Verdict</th>
                    <th scope="col" className="pb-2.5 font-semibold">Lang</th>
                    <th scope="col" className="pb-2.5 font-semibold">Runtime</th>
                    <th scope="col" className="pb-2.5 font-semibold text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-nq-border">
                  {recentSubs.slice(0, 10).map((sub, i) => (
                    <tr key={sub._id || i} className="hover:bg-nq-elevated/60 transition-colors">
                      <td className="py-3 font-semibold">
                        <Link to={`/problems/${sub.problemId?._id || sub.problemId}`} className="hover:text-nq-accent-text">
                          {sub.problemId?.title || sub.problemTitle || 'DSA Problem'}
                        </Link>
                      </td>
                      <td className="py-3">
                        <span className={`px-2 py-0.5 rounded font-semibold text-[11px] border ${VERDICT_STYLES[sub.status] || 'text-slate-400 bg-slate-400/10 border-slate-400/30'}`}>
                          {sub.status || 'Unknown'}
                        </span>
                      </td>
                      <td className="py-3"><LanguagePill language={sub.language} /></td>
                      <td className="py-3 text-nq-accent-text font-mono tabular-nums">{sub.runtime || '—'}</td>
                      <td className="py-3 text-nq-subtle text-right tabular-nums">
                        {sub.createdAt ? new Date(sub.createdAt).toLocaleDateString() : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <EmptyStateArt variant="subs" className="w-20 h-20 mb-2" />
              <p className="text-xs text-nq-muted">No submissions recorded yet.</p>
              <Link
                to="/problems?judgeable=true"
                className="mt-3 px-4 py-2 text-xs font-bold bg-cyan-700 text-white hover:bg-cyan-800 dark:bg-[#22D3EE] dark:text-[#0B1017] rounded-[10px]"
              >
                Solve Your First Problem
              </Link>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
