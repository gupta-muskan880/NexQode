import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, ArrowRight, CornerDownLeft } from 'lucide-react'

/**
 * Keyboard-accessible Command Palette (Ctrl/Cmd + K) for instant navigation
 * across existing NexQode routes. Never invents nonexistent routes.
 */
export default function CommandPalette({ open, onClose, items = [] }) {
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef(null)
  const navigate = useNavigate()

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return items
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        (item.group && item.group.toLowerCase().includes(q)) ||
        (item.keywords && item.keywords.toLowerCase().includes(q))
    )
  }, [items, query])

  useEffect(() => {
    if (open) {
      setQuery('')
      setActiveIndex(0)
      requestAnimationFrame(() => inputRef.current?.focus())
    }
  }, [open])

  useEffect(() => {
    setActiveIndex(0)
  }, [query])

  if (!open) return null

  const go = (to) => {
    onClose()
    navigate(to)
  }

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex((i) => (filtered.length ? (i + 1) % filtered.length : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((i) => (filtered.length ? (i - 1 + filtered.length) % filtered.length : 0))
    } else if (e.key === 'Enter' && filtered[activeIndex]) {
      e.preventDefault()
      go(filtered[activeIndex].to)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[80] flex items-start justify-center pt-[14vh] px-4 bg-black/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Quick navigation command palette"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-[14px] border border-nq-border-strong bg-nq-card shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={onKeyDown}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-nq-border">
          <Search className="w-4 h-4 text-nq-muted shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a page or tool…"
            aria-label="Search commands"
            className="flex-1 bg-transparent text-sm text-nq-text placeholder-nq-subtle focus:outline-none"
          />
          <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded border border-nq-border bg-nq-surface text-nq-muted">
            ESC
          </kbd>
        </div>

        <ul className="max-h-72 overflow-y-auto py-2 px-2 space-y-0.5" role="listbox">
          {filtered.length === 0 ? (
            <li className="px-3 py-8 text-center text-xs text-nq-muted">
              No matching pages found.
            </li>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon
              const active = idx === activeIndex
              return (
                <li key={item.to} role="option" aria-selected={active}>
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => go(item.to)}
                    className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-[10px] text-left text-xs transition-colors ${
                      active
                        ? 'bg-nq-elevated text-nq-text'
                        : 'text-nq-muted hover:text-nq-text hover:bg-nq-surface'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-nq-accent-text' : 'text-nq-muted'}`} aria-hidden="true" />
                      <span className="font-semibold truncate">{item.label}</span>
                      {item.group && (
                        <span className="text-[10px] text-nq-subtle hidden sm:inline">
                          {item.group}
                        </span>
                      )}
                    </span>
                    {active ? (
                      <CornerDownLeft className="w-3.5 h-3.5 text-nq-accent-text shrink-0" aria-hidden="true" />
                    ) : (
                      <ArrowRight className="w-3 h-3 text-nq-subtle shrink-0" aria-hidden="true" />
                    )}
                  </button>
                </li>
              )
            })
          )}
        </ul>

        <div className="px-4 py-2 border-t border-nq-border bg-nq-surface flex items-center justify-between text-[10px] text-nq-subtle">
          <span>Use ↑ ↓ arrows to navigate, Enter to open</span>
          <span className="font-mono">Ctrl/⌘ + K</span>
        </div>
      </div>
    </div>
  )
}
