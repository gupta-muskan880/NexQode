import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import {
  Sparkles,
  Bug,
  Lightbulb,
  Zap,
  BookOpen,
  Loader2,
  AlertTriangle,
  RotateCcw,
  PanelRightClose,
  CheckCircle2,
  Send,
} from 'lucide-react'
import api from '../api'
import { getLanguageLabel } from '../utils/languages'
import { notifyUnlockedBadges } from '../pages/Badges'

const AI_TOOLS = [
  {
    id: 'analyze',
    mode: 'review',
    label: 'Analyze Code',
    short: 'Analyze',
    icon: Sparkles,
    prompt: 'Analyze this code for logical errors, potential bugs, edge cases, code behavior, time/space complexity, and actionable improvements.',
    stages: [
      'Reading submitted code',
      'Understanding algorithm structure',
      'Checking syntax and runtime risks',
      'Evaluating time and space complexity',
      'Preparing improvement suggestions',
    ],
  },
  {
    id: 'debug',
    mode: 'debug',
    label: 'Debug Assistant',
    short: 'Debug',
    icon: Bug,
    prompt: 'Explain any compilation, runtime, or logical errors using the latest execution result and identify likely failing cases without rewriting my code.',
    stages: [
      'Inspecting latest execution result',
      'Tracing failing conditions',
      'Isolating likely root cause',
      'Preparing targeted fix guidance',
    ],
  },
  {
    id: 'hint',
    mode: 'hint',
    label: 'AI Hints',
    short: 'Hints',
    icon: Lightbulb,
    prompt: 'Provide a progressive hint without revealing the full working solution.',
    stages: [
      'Reviewing problem constraints',
      'Selecting appropriate hint tier',
      'Preparing spoiler-free guidance',
    ],
  },
  {
    id: 'optimize',
    mode: 'optimize',
    label: 'Code Optimization',
    short: 'Optimize',
    icon: Zap,
    prompt: 'Suggest a more efficient algorithm or data structure with a before/after complexity comparison and explain why it works.',
    stages: [
      'Measuring current algorithmic bottleneck',
      'Evaluating faster data structures',
      'Comparing before/after complexity',
    ],
  },
  {
    id: 'explain',
    mode: 'explain',
    label: 'Code Explanation',
    short: 'Explain',
    icon: BookOpen,
    prompt: 'Explain this code step by step in simple language, highlighting key variables, loops, and invariants.',
    stages: [
      'Parsing control flow and loops',
      'Mapping key state variables',
      'Writing step-by-step walkthrough',
    ],
  },
]

export default function AiIntelligencePanel({
  problem,
  problemId,
  language,
  code,
  lastVerdict,
  lastError,
  lastOutput,
  requestedTool,
  onToolRequestHandled,
  onFeedbackUpdate,
  onCollapse,
}) {
  const [activeTool, setActiveTool] = useState('analyze')
  const [hintLevel, setHintLevel] = useState(1)
  const [customPrompt, setCustomPrompt] = useState('')
  const [loadingTool, setLoadingTool] = useState(null)
  const [responses, setResponses] = useState({})
  const [errors, setErrors] = useState({})

  const runTool = async (toolId, { overrideHintLevel, overrideMessage } = {}) => {
    const tool = AI_TOOLS.find((t) => t.id === toolId) || AI_TOOLS[0]
    if (!code?.trim() && tool.id !== 'hint') {
      setErrors((prev) => ({ ...prev, [tool.id]: 'Write some code in the editor first.' }))
      return
    }
    setActiveTool(tool.id)
    setLoadingTool(tool.id)
    setErrors((prev) => ({ ...prev, [tool.id]: null }))

    const level = overrideHintLevel || hintLevel
    try {
      const res = await api.post('/ai/chat', {
        message: (overrideMessage || customPrompt || tool.prompt).trim().slice(0, 2000),
        mode: tool.mode,
        hintLevel: tool.id === 'hint' ? level : undefined,
        problemId,
        problemTitle: problem?.title || '',
        problemDescription: problem?.description?.slice(0, 800) || '',
        userCode: (code || '').slice(0, 3000),
        programmingLanguage: getLanguageLabel(language),
        lastVerdict: lastVerdict || '',
        lastError: lastError || '',
        lastOutput: lastOutput || '',
        language: 'English',
      })
      if (res.data?.unavailable || !res.data?.reply) {
        setErrors((prev) => ({
          ...prev,
          [tool.id]: res.data?.reply || res.data?.error || 'AI provider is currently unavailable.',
        }))
        return
      }
      const entry = {
        reply: res.data.reply,
        toolLabel: tool.id === 'hint' ? `Hint Level ${level}` : tool.label,
        at: new Date().toLocaleTimeString(),
      }
      setResponses((prev) => ({ ...prev, [tool.id]: entry }))
      onFeedbackUpdate?.(entry)
      if (res.data?.newBadges?.length) {
        notifyUnlockedBadges(res.data.newBadges)
      }
      if (tool.id === 'hint') {
        api.post('/user/achievements/hint', { problemId }).catch(() => {})
      }
      if (overrideMessage) setCustomPrompt('')
    } catch (err) {
      const data = err.response?.data
      setErrors((prev) => ({
        ...prev,
        [tool.id]:
          data?.reply ||
          data?.error ||
          data?.message ||
          'AI request failed. Please check provider configuration or retry.',
      }))
    } finally {
      setLoadingTool(null)
    }
  }

  // Trigger Analyze Code cleanly when parent toolbar requests it
  if (requestedTool) {
    const toolToRun = requestedTool
    onToolRequestHandled?.()
    if (!loadingTool) {
      queueMicrotask(() => runTool(toolToRun))
    }
  }

  const currentTool = AI_TOOLS.find((t) => t.id === activeTool) || AI_TOOLS[0]
  const currentRes = responses[activeTool]
  const currentErr = errors[activeTool]
  const isBusy = loadingTool === activeTool

  return (
    <aside
      aria-label="NexQode AI Intelligence"
      className="flex flex-col h-full bg-[#111827] border-l border-[#253244] text-[#E2E8F0] overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-3.5 py-2.5 bg-[#151D28] border-b border-[#253244] shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-6 h-6 rounded-[7px] bg-[#8B7CFF]/15 border border-[#8B7CFF]/35 flex items-center justify-center shrink-0">
            <Sparkles className="w-3.5 h-3.5 text-[#8B7CFF]" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="text-xs font-bold tracking-tight truncate">NexQode AI Intelligence</h2>
            <p className="text-[10px] text-[#94A3B8] truncate">Real-time analysis · no auto-edits</p>
          </div>
        </div>
        {onCollapse && (
          <button
            type="button"
            onClick={onCollapse}
            aria-label="Collapse AI panel"
            title="Collapse AI panel"
            className="p-1.5 rounded-[8px] text-[#94A3B8] hover:text-[#E2E8F0] hover:bg-[#1B2633]"
          >
            <PanelRightClose className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Tool Selector */}
      <div className="p-2.5 border-b border-[#253244] bg-[#0E141D] grid grid-cols-5 gap-1 shrink-0">
        {AI_TOOLS.map((tool) => {
          const Icon = tool.icon
          const active = activeTool === tool.id
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => setActiveTool(tool.id)}
              title={tool.label}
              aria-pressed={active}
              className={`flex flex-col items-center gap-1 py-2 px-1 rounded-[8px] text-[10px] font-semibold border transition-colors ${
                active
                  ? 'bg-[#1B2633] border-[#8B7CFF]/50 text-[#E2E8F0]'
                  : 'border-transparent text-[#94A3B8] hover:text-[#E2E8F0] hover:bg-[#151D28]'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#8B7CFF]' : ''}`} aria-hidden="true" />
              <span className="truncate max-w-full">{tool.short}</span>
            </button>
          )
        })}
      </div>

      {/* Active Tool Header + Action */}
      <div className="px-3.5 py-2.5 border-b border-[#253244] bg-[#151D28]/60 flex items-center justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <p className="text-xs font-bold text-[#E2E8F0] truncate">{currentTool.label}</p>
          {activeTool === 'hint' && (
            <div className="flex items-center gap-1 mt-1">
              {[1, 2, 3, 4].map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setHintLevel(lvl)}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold border ${
                    hintLevel === lvl
                      ? 'bg-[#22D3EE]/15 border-[#22D3EE]/50 text-[#22D3EE]'
                      : 'border-[#253244] text-[#94A3B8] hover:text-[#E2E8F0]'
                  }`}
                >
                  L{lvl}
                </button>
              ))}
            </div>
          )}
        </div>
        <button
          type="button"
          disabled={Boolean(loadingTool)}
          onClick={() => runTool(activeTool)}
          className="px-3 py-1.5 rounded-[8px] text-[11px] font-bold bg-[#8B7CFF] hover:bg-[#7A6BFF] text-white inline-flex items-center gap-1.5 shrink-0 disabled:opacity-50 transition-colors"
        >
          {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
          <span>{currentRes ? 'Re-run' : activeTool === 'hint' ? `Get L${hintLevel} Hint` : 'Run'}</span>
        </button>
      </div>

      {/* Response Body */}
      <div className="flex-1 overflow-y-auto p-3.5 text-xs space-y-3">
        {isBusy && (
          <div className="p-3.5 rounded-[12px] border border-[#8B7CFF]/30 bg-[#151D28] space-y-2.5" aria-live="polite">
            <div className="flex items-center gap-2 text-[#8B7CFF] font-semibold">
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              <span>Analyzing with NexQode AI…</span>
            </div>
            <ul className="space-y-1.5 text-[11px] text-[#94A3B8]">
              {currentTool.stages.map((st) => (
                <li key={st} className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#22D3EE]/70 animate-pulse shrink-0" />
                  <span>{st}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {currentErr && !isBusy && (
          <div className="p-3.5 rounded-[12px] border border-rose-500/35 bg-rose-500/10 text-rose-200 space-y-2.5" role="alert">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
              <p className="leading-relaxed">{currentErr}</p>
            </div>
            <button
              type="button"
              onClick={() => runTool(activeTool)}
              className="px-2.5 py-1 rounded-[7px] border border-rose-400/40 text-[11px] font-semibold hover:bg-rose-500/15 inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {currentRes && !isBusy && (
          <div className="p-3.5 rounded-[12px] border border-[#253244] bg-[#151D28] space-y-2">
            <div className="flex items-center justify-between text-[10px] text-[#94A3B8] pb-2 border-b border-[#253244]">
              <span className="inline-flex items-center gap-1 font-semibold text-[#31C48D]">
                <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                <span>{currentRes.toolLabel}</span>
              </span>
              <span className="font-mono">{currentRes.at}</span>
            </div>
            <div className="prose prose-invert prose-xs max-w-none leading-relaxed text-[#E2E8F0] [&_pre]:bg-[#0B1017] [&_pre]:border [&_pre]:border-[#253244] [&_pre]:rounded-[8px] [&_pre]:p-2.5 [&_code]:text-[#22D3EE] [&_h1]:text-sm [&_h2]:text-xs [&_h3]:text-xs [&_ul]:list-disc [&_ul]:pl-4">
              <ReactMarkdown>{currentRes.reply}</ReactMarkdown>
            </div>
          </div>
        )}

        {!isBusy && !currentErr && !currentRes && (
          <div className="py-8 text-center space-y-2 text-[#94A3B8]">
            <currentTool.icon className="w-8 h-8 mx-auto text-[#8B7CFF]/60" aria-hidden="true" />
            <p className="text-xs font-semibold text-[#E2E8F0]">{currentTool.label}</p>
            <p className="text-[11px] leading-relaxed px-2">
              {currentTool.prompt}
            </p>
            <p className="text-[10px] text-[#64748B] pt-1">
              Click Run above to call the live AI provider. No simulated outputs.
            </p>
          </div>
        )}
      </div>

      {/* Follow-up Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!customPrompt.trim() || loadingTool) return
          runTool(activeTool, { overrideMessage: customPrompt.trim() })
        }}
        className="p-2.5 border-t border-[#253244] bg-[#151D28] flex items-center gap-2 shrink-0"
      >
        <input
          type="text"
          value={customPrompt}
          onChange={(e) => setCustomPrompt(e.target.value)}
          placeholder={`Ask ${currentTool.short.toLowerCase()}…`}
          aria-label="Follow-up prompt for NexQode AI"
          className="flex-1 min-w-0 px-3 py-2 rounded-[8px] bg-[#0B1017] border border-[#253244] text-xs text-[#E2E8F0] placeholder-[#64748B] focus:outline-none focus:border-[#8B7CFF]"
        />
        <button
          type="submit"
          disabled={!customPrompt.trim() || Boolean(loadingTool)}
          aria-label="Send prompt"
          className="p-2 rounded-[8px] bg-[#8B7CFF] hover:bg-[#7A6BFF] text-white disabled:opacity-40 transition-colors"
        >
          <Send className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </form>
    </aside>
  )
}
