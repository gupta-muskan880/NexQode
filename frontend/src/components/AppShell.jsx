import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Code2,
  Map,
  Trophy,
  Database,
  Cpu,
  Brain,
  Mic,
  Network,
  BarChart3,
  Award,
  Bookmark,
  Briefcase,
  ClipboardCheck,
  User as UserIcon,
  Crown,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
  Search,
  Menu,
  X,
  GitBranch,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import NexQodeLogo from './NexQodeLogo'
import CommandPalette from './CommandPalette'

const SIDEBAR_STORAGE_KEY = 'nexqode_sidebar_collapsed'

export function buildNavGroups(isAdmin = false) {
  const groups = [
    {
      label: 'Overview',
      items: [
        { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, keywords: 'home streak progress' },
      ],
    },
    {
      label: 'Practice',
      items: [
        { to: '/problems', label: 'Problems', icon: Code2, keywords: 'dsa questions judge' },
        { to: '/roadmaps', label: 'Study Roadmap', icon: Map, keywords: 'tracks plan' },
        { to: '/sql', label: 'SQL Playground', icon: Database, keywords: 'queries sqlite' },
        { to: '/labs', label: 'CS & Aptitude Labs', icon: Cpu, keywords: 'os dbms cn' },
        { to: '/contests', label: 'Contests', icon: Trophy, status: 'Soon', keywords: 'compete' },
      ],
    },
    {
      label: 'AI Intelligence',
      items: [
        { to: '/learning', label: 'AI Mentor & Mistakes', icon: Brain, keywords: 'revision mistake memory' },
        { to: '/interview', label: 'AI Interview', icon: Mic, keywords: 'mock voice alex' },
        { to: '/visualize', label: 'Visualizer', icon: GitBranch, keywords: 'algorithm animation' },
        { to: '/system-design', label: 'System Design', icon: Network, keywords: 'architecture' },
      ],
    },
    {
      label: 'Performance',
      items: [
        { to: '/analytics', label: 'Analytics', icon: BarChart3, keywords: 'topics accuracy heatmap' },
        { to: '/badges', label: 'Achievements', icon: Award, keywords: 'badges trophies' },
        { to: '/leaderboard', label: 'Leaderboard', icon: Trophy, keywords: 'ranks global' },
        { to: '/bookmarks', label: 'Bookmarks', icon: Bookmark, keywords: 'saved' },
      ],
    },
    {
      label: 'Career',
      items: [
        { to: '/career', label: 'Career Hub', icon: Briefcase, keywords: 'internships resume' },
        { to: '/assessments', label: 'Placement Mocks', icon: ClipboardCheck, keywords: 'tests timed' },
      ],
    },
    {
      label: 'Account',
      items: [
        { to: '/profile', label: 'Profile', icon: UserIcon, keywords: 'coding profile public github codeforces' },
        ...(isAdmin ? [{ to: '/admin', label: 'Admin Console', icon: Crown, keywords: 'issues audit' }] : []),
      ],
    },
  ]
  return groups
}

/**
 * Authenticated Linear-inspired collapsible sidebar shell.
 * Keeps every existing route intact; supports mobile drawer, tooltips when
 * collapsed, Ctrl/Cmd+K command palette, and full dark/light themes.
 */
export default function AppShell({ children }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { dark, toggle } = useTheme()

  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true'
    } catch {
      return false
    }
  })
  const [mobileOpen, setMobileOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)

  const navGroups = useMemo(() => buildNavGroups(user?.role === 'admin'), [user?.role])
  const paletteItems = useMemo(
    () => navGroups.flatMap((g) => g.items.map((item) => ({ ...item, group: g.label }))),
    [navGroups]
  )

  useEffect(() => {
    setMobileOpen(false)
  }, [pathname])

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, String(collapsed))
    } catch {
      // ignore storage failure
    }
  }, [collapsed])

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((v) => !v)
      } else if (e.key === 'Escape') {
        setMobileOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const isActive = (to) => {
    if (to === '/problems') return pathname === '/problems' || pathname.startsWith('/problems/')
    return pathname === to
  }

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  const sidebarContent = (isMobile = false) => {
    const compact = collapsed && !isMobile
    return (
      <div className="flex flex-col h-full">
        {/* Brand Row */}
        <div className={`h-14 flex items-center ${compact ? 'justify-center px-2' : 'justify-between px-4'} border-b border-nq-border shrink-0`}>
          <Link to="/" aria-label="NexQode Home" className="flex items-center overflow-hidden">
            {compact ? (
              <span className="w-8 h-8 rounded-[10px] bg-nq-elevated border border-nq-border flex items-center justify-center font-display font-extrabold text-sm text-nq-accent-text">
                N
              </span>
            ) : (
              <NexQodeLogo size="sm" />
            )}
          </Link>
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close sidebar"
              className="p-1.5 rounded-lg text-nq-muted hover:text-nq-text hover:bg-nq-elevated"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Quick Search Trigger */}
        <div className={`${compact ? 'px-2' : 'px-3'} pt-3 pb-2 shrink-0`}>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false)
              setPaletteOpen(true)
            }}
            title={compact ? 'Quick jump (Ctrl+K)' : undefined}
            aria-label="Open command palette"
            className={`w-full flex items-center ${compact ? 'justify-center p-2' : 'justify-between px-3 py-2'} rounded-[10px] border border-nq-border bg-nq-input text-nq-muted hover:text-nq-text hover:border-nq-border-strong text-xs transition-colors`}
          >
            <span className="flex items-center gap-2">
              <Search className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              {!compact && <span>Quick jump…</span>}
            </span>
            {!compact && (
              <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-nq-surface border border-nq-border text-nq-subtle">
                ⌘K
              </kbd>
            )}
          </button>
        </div>

        {/* Grouped Navigation */}
        <nav aria-label="Workspace sidebar" className="flex-1 overflow-y-auto px-2 py-2 space-y-4">
          {navGroups.map((group) => (
            <div key={group.label}>
              {!compact && (
                <p className="px-2.5 mb-1.5 text-[10px] font-bold uppercase tracking-widest text-nq-subtle">
                  {group.label}
                </p>
              )}
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon
                  const active = isActive(item.to)
                  return (
                    <li key={item.to}>
                      <Link
                        to={item.to}
                        title={compact ? item.label : undefined}
                        aria-current={active ? 'page' : undefined}
                        className={`relative flex items-center ${compact ? 'justify-center px-2 py-2.5' : 'justify-between px-2.5 py-2'} rounded-[10px] text-[13px] font-medium transition-colors ${
                          active
                            ? 'bg-nq-elevated text-nq-text font-semibold'
                            : 'text-nq-muted hover:text-nq-text hover:bg-nq-card'
                        }`}
                      >
                        {active && (
                          <span
                            aria-hidden="true"
                            className="absolute left-0 top-1.5 bottom-1.5 w-[2.5px] rounded-full bg-nq-accent"
                          />
                        )}
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon
                            className={`w-4 h-4 shrink-0 ${active ? 'text-nq-accent-text' : 'text-nq-muted'}`}
                            aria-hidden="true"
                          />
                          {!compact && <span className="truncate">{item.label}</span>}
                        </span>
                        {!compact && item.status && (
                          <span className="text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-nq-surface text-nq-accent-text border border-nq-border">
                            {item.status}
                          </span>
                        )}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Bottom Account & Controls */}
        <div className="p-2.5 border-t border-nq-border space-y-2 shrink-0">
          {!compact && user && (
            <Link
              to="/profile"
              className="flex items-center gap-2.5 px-2.5 py-2 rounded-[10px] bg-nq-card border border-nq-border hover:border-nq-border-strong transition-colors"
            >
              <span className="w-7 h-7 rounded-lg bg-cyan-700 text-white dark:bg-[#22D3EE] dark:text-[#0B1017] flex items-center justify-center font-bold text-xs shrink-0">
                {user.username?.[0]?.toUpperCase() || 'U'}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-nq-text truncate">{user.username}</p>
                <p className="text-[10px] text-nq-subtle truncate">{user.email}</p>
              </div>
            </Link>
          )}
          <div className={`flex items-center ${compact ? 'flex-col gap-1.5' : 'justify-between gap-1'}`}>
            <button
              type="button"
              onClick={toggle}
              title={dark ? 'Light theme' : 'Dark theme'}
              aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
              className="p-2 rounded-[10px] text-nq-muted hover:text-nq-text hover:bg-nq-card transition-colors"
            >
              {dark ? <Sun className="w-4 h-4 text-[#F5B942]" aria-hidden="true" /> : <Moon className="w-4 h-4" aria-hidden="true" />}
            </button>
            {!isMobile && (
              <button
                type="button"
                onClick={() => setCollapsed((c) => !c)}
                title={compact ? 'Expand sidebar' : 'Collapse sidebar'}
                aria-label={compact ? 'Expand sidebar' : 'Collapse sidebar'}
                className="p-2 rounded-[10px] text-nq-muted hover:text-nq-text hover:bg-nq-card transition-colors"
              >
                {compact ? <PanelLeftOpen className="w-4 h-4" aria-hidden="true" /> : <PanelLeftClose className="w-4 h-4" aria-hidden="true" />}
              </button>
            )}
            <button
              type="button"
              onClick={handleLogout}
              title="Log out"
              aria-label="Log out"
              className="p-2 rounded-[10px] text-rose-700 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10 transition-colors"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-nq-bg text-nq-text flex">
      {/* Desktop Sidebar */}
      <aside
        style={{ backgroundColor: 'var(--nq-sidebar-bg)' }}
        className={`hidden lg:flex flex-col fixed inset-y-0 left-0 z-40 border-r border-nq-border transition-[width] duration-200 ease-out ${
          collapsed ? 'w-[68px]' : 'w-[244px]'
        }`}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile Top Bar */}
      <header
        style={{ backgroundColor: 'var(--nq-nav-bg)' }}
        className="lg:hidden fixed top-0 inset-x-0 z-40 h-14 border-b border-nq-border backdrop-blur-md px-4 flex items-center justify-between"
      >
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation sidebar"
            className="p-2 -ml-2 rounded-[10px] text-nq-text hover:bg-nq-card"
          >
            <Menu className="w-4 h-4" aria-hidden="true" />
          </button>
          <Link to="/dashboard" aria-label="NexQode Dashboard">
            <NexQodeLogo size="sm" />
          </Link>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            aria-label="Open command palette"
            className="p-2 rounded-[10px] text-nq-muted hover:text-nq-text hover:bg-nq-card"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={toggle}
            aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="p-2 rounded-[10px] text-nq-muted hover:text-nq-text hover:bg-nq-card"
          >
            {dark ? <Sun className="w-4 h-4 text-[#F5B942]" aria-hidden="true" /> : <Moon className="w-4 h-4" aria-hidden="true" />}
          </button>
        </div>
      </header>

      {/* Mobile Slide-out Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside
            style={{ backgroundColor: 'var(--nq-sidebar-bg)' }}
            className="relative w-[264px] max-w-[82vw] h-full border-r border-nq-border shadow-2xl"
          >
            {sidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content Area (shift for sidebar; pages keep existing pt-16 gracefully) */}
      <div
        className={`flex-1 min-w-0 flex flex-col transition-[padding] duration-200 ease-out ${
          collapsed ? 'lg:pl-[68px]' : 'lg:pl-[244px]'
        }`}
      >
        <div className="pt-14 lg:pt-0 [&>div]:lg:!pt-0 [&>div]:!min-h-screen flex-1">
          {children}
        </div>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} items={paletteItems} />
    </div>
  )
}
