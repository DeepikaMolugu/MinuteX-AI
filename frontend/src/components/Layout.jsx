import React, { useState } from 'react'
import { NavLink, Link, useNavigate } from 'react-router-dom'
import {
  Brain,
  LayoutDashboard,
  Sparkles,
  CheckSquare,
  History,
  BarChart3,
  Settings,
  Sun,
  Moon,
  Menu,
  X,
  LogOut,
  LogIn,
  ShieldCheck,
} from 'lucide-react'
import { useApp } from '../context/AppContext'

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/analyze', label: 'Analyze Meeting', icon: Sparkles },
  { to: '/action-items', label: 'Action Items', icon: CheckSquare },
  { to: '/history', label: 'Meeting History', icon: History },
  { to: '/evaluation', label: 'Evaluation', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export function BrandLogo({ compact = false }) {
  return (
    <Link to="/" className="flex items-center gap-2.5 group">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-600 text-white shadow-glow transition group-hover:scale-105">
        <Brain className="h-5 w-5" />
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
            MinuteX<span className="gradient-text">AI</span>
          </div>
          <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
            Meeting Intelligence
          </div>
        </div>
      )}
    </Link>
  )
}

export default function Layout({ children, title, subtitle, actions }) {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const { darkMode, toggleDarkMode, user, logout, systemStatus } = useApp()
  const navigate = useNavigate()

  const engineLabel =
    systemStatus?.active_llm_engine === 'openai'
      ? `OpenAI (${systemStatus.openai_model})`
      : systemStatus?.active_llm_engine === 'gemini'
      ? `Gemini (${systemStatus.gemini_model})`
      : 'NLP Guarded Mode'

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="mb-7 px-2 pt-1 flex items-center justify-between">
          <BrandLogo />
          <button
            className="lg:hidden rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            onClick={() => setDrawerOpen(false)}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setDrawerOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all duration-150 ${
                  isActive
                    ? 'bg-gradient-to-r from-blue-600/12 via-indigo-600/12 to-purple-600/12 text-indigo-700 border border-indigo-200/70 dark:text-indigo-300 dark:border-indigo-700/50 dark:from-blue-600/20 dark:to-purple-600/20'
                    : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-white'
                }`
              }
            >
              <Icon className="h-4.5 w-4.5 shrink-0" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="mt-6 rounded-xl border border-indigo-100 bg-gradient-to-br from-blue-50/90 to-purple-50/70 p-3.5 dark:border-indigo-900/50 dark:from-indigo-950/50 dark:to-purple-950/30">
          <div className="flex items-center gap-2 text-xs font-bold text-indigo-700 dark:text-indigo-300">
            <ShieldCheck className="h-4 w-4" />
            Grounded Extraction
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
            Engine: <span className="font-semibold text-slate-800 dark:text-slate-200">{engineLabel}</span>
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            DB: {systemStatus?.database_dialect || 'sqlite'} • Whisper:{' '}
            {systemStatus?.whisper?.available ? 'Ready' : 'Not configured'}
          </p>
        </div>
      </div>

      <div className="space-y-2 border-t border-slate-200/80 pt-4 dark:border-slate-800">
        {user ? (
          <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800/60">
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                {user.full_name}
              </p>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                {user.email}
              </p>
            </div>
            <button
              onClick={() => {
                logout()
                navigate('/login')
              }}
              title="Sign out"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <Link
            to="/login"
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <LogIn className="h-3.5 w-3.5" />
            Sign In / Create Account
          </Link>
        )}
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen bg-[#f4f7fc] dark:bg-[#080e1f]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col border-r border-slate-200/80 bg-white dark:border-slate-800 dark:bg-[#0b1224]">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[82vw] bg-white dark:bg-[#0b1224] shadow-2xl">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex flex-1 flex-col lg:pl-64 min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-slate-200/70 bg-white/85 px-4 py-3.5 backdrop-blur-md sm:px-6 dark:border-slate-800/80 dark:bg-[#0b1224]/85">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-lg sm:text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                {title}
              </h1>
              {subtitle && (
                <p className="truncate text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {actions}
            <button
              onClick={toggleDarkMode}
              title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300 dark:hover:border-amber-400/50"
            >
              {darkMode ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  )
}
