import React, { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { aiAPI } from '@/service/aiAPI'
import { authAPI } from '@/service/authAPI'

const navItems = [
  { to: '/', label: 'Tap' },
  { to: '/history', label: 'History' },
  { to: '/analytics', label: 'Analytics' },
  { to: '/settings', label: 'Settings' },
]

export default function Layout({ user, onLogout, isOnline = true, pendingSyncCount = 0 }) {
  const navigate = useNavigate()
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState('')
  const [mobileAiOpen, setMobileAiOpen] = useState(false)

  const handleAskAI = async (e) => {
    e.preventDefault()
    const trimmed = question.trim()
    if (!trimmed || aiLoading) return

    if (!isOnline) {
      setAiError('You are offline. AI Analysis requires an internet connection.')
      return
    }

    setAiLoading(true)
    setAiError('')
    try {
      const reply = await aiAPI.ask(trimmed)
      setAnswer(reply)
    } catch (err) {
      setAiError(err?.response?.data?.message || err.message || 'AI request failed')
    } finally {
      setAiLoading(false)
    }
  }

  const handleLogoutClick = async () => {
    try {
      await authAPI.logout()
    } catch {
      // ignore network error on logout
    }
    if (onLogout) onLogout()
    navigate('/login', { replace: true })
  }

  const renderAiPanel = () => (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950/85 p-3 space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
          AI Analysis
        </span>
        {answer && (
          <button
            type="button"
            onClick={() => {
              setAnswer('')
              setQuestion('')
              setAiError('')
            }}
            className="text-[11px] text-zinc-400 hover:text-white cursor-pointer"
          >
            Clear
          </button>
        )}
      </div>

      <form onSubmit={handleAskAI} className="space-y-2">
        <textarea
          rows={2}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              handleAskAI(e)
            }
          }}
          placeholder="Ask e.g. When did I last recharge? or What am I spending most on?"
          className="w-full resize-none rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-zinc-600"
        />
        <button
          type="submit"
          disabled={aiLoading || !question.trim()}
          className="w-full rounded-lg bg-zinc-100 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-white disabled:opacity-50 cursor-pointer"
        >
          {aiLoading ? 'Analyzing...' : 'Ask AI'}
        </button>
      </form>

      {aiError && (
        <p className="rounded-md bg-red-950/60 border border-red-800/50 px-2 py-1.5 text-[11px] text-red-200">
          {aiError}
        </p>
      )}

      {answer && (
        <div className="max-h-52 overflow-y-auto rounded-lg border border-zinc-800 bg-zinc-900/90 p-2.5 text-xs leading-relaxed text-zinc-200 whitespace-pre-line">
          {answer}
        </div>
      )}
    </div>
  )

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col md:flex-row">
      {/* Mobile Top Header */}
      <header className="md:hidden sticky top-0 z-30 border-b border-zinc-800 bg-zinc-950/95 backdrop-blur px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="text-base font-bold tracking-tight text-white">Expense Tracker</h1>
            <div className="flex items-center gap-2 text-[11px] text-zinc-400">
              <span className="truncate">{user?.name || user?.email}</span>
              {!isOnline && (
                <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-amber-300">
                  Offline
                </span>
              )}
              {isOnline && pendingSyncCount > 0 && (
                <span className="rounded bg-blue-500/20 px-1.5 py-0.5 text-blue-300">
                  Syncing {pendingSyncCount}...
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setMobileAiOpen((prev) => !prev)}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                mobileAiOpen
                  ? 'border-white bg-white text-black'
                  : 'border-zinc-700 bg-zinc-900 text-zinc-200'
              }`}
            >
              AI
            </button>
            <button
              type="button"
              onClick={handleLogoutClick}
              className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-300 cursor-pointer"
            >
              Logout
            </button>
          </div>
        </div>

        {/* Collapsible Mobile AI Drawer */}
        {mobileAiOpen && <div className="mt-3">{renderAiPanel()}</div>}
      </header>

      {/* Desktop Left Sidebar */}
      <aside className="hidden md:flex md:w-72 shrink-0 border-r border-zinc-800 bg-zinc-900/70 p-4 flex-col justify-between gap-4">
        <div className="space-y-5">
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white">Expense Tracker</h1>
            {user && (
              <p className="text-xs text-zinc-400 truncate max-w-[200px]">
                {user.name || user.email}
              </p>
            )}
            {!isOnline && (
              <span className="mt-1 inline-block rounded bg-amber-500/20 px-2 py-0.5 text-[11px] text-amber-300">
                Offline mode — saving locally
              </span>
            )}
            {isOnline && pendingSyncCount > 0 && (
              <span className="mt-1 inline-block rounded bg-blue-500/20 px-2 py-0.5 text-[11px] text-blue-300">
                Syncing {pendingSyncCount} offline item(s)...
              </span>
            )}
          </div>

          <nav className="flex flex-col gap-1.5">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `px-3 py-2 rounded-lg text-sm font-medium transition ${
                    isActive
                      ? 'bg-white text-black'
                      : 'text-zinc-300 hover:bg-zinc-800 hover:text-white'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Embedded AI Analysis Panel in Sidebar */}
          {renderAiPanel()}
        </div>

        <button
          type="button"
          onClick={handleLogoutClick}
          className="w-full rounded-lg border border-zinc-700 bg-zinc-800/70 px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800 hover:text-white transition cursor-pointer"
        >
          Logout
        </button>
      </aside>

      {/* Main Content (padded at bottom on mobile for bottom nav) */}
      <main className="flex-1 p-4 pb-24 md:p-6 md:pb-6 overflow-y-auto">
        <Outlet />
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-zinc-800 bg-zinc-950/95 backdrop-blur px-2 py-2 grid grid-cols-4 gap-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              `py-2 rounded-lg text-center text-xs font-semibold transition ${
                isActive
                  ? 'bg-white text-black'
                  : 'text-zinc-400 hover:bg-zinc-900 hover:text-white'
              }`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}